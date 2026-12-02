"""Web Push subscriptions, stored per device.

Deliberately minimal about what it keeps: the endpoint URL and keys the
browser hands us, which reminders the person asked for, and their UTC
offset so a "Friday afternoon" reminder lands on their Friday afternoon
rather than ours. No account, no name, no location, no history.

Same ephemeral-disk caveat as the rest of this service: point
PUSH_DB_PATH at a Render persistent disk, or subscriptions are lost on
redeploy and people quietly stop receiving what they signed up for.
"""
from __future__ import annotations
import json
import os
import sqlite3
import tempfile
import time
from contextlib import closing

VALID_KINDS = {"jumua", "bedtime"}  # room to grow (ramadan, …) without a schema change

# Bedtime reminder (Dec 2026): the server never computes prayer times. The
# browser sends its own upcoming local Isha times as UTC timestamps, already
# shifted by the person's chosen offset ("Isha + 20 min"), and we just send
# a push at each one. Limits on what we accept:
BEDTIME_MAX_TIMES = 40
BEDTIME_HORIZON = 40 * 86400       # nothing further ahead than 40 days
BEDTIME_MIN_GAP = 12 * 3600        # one per night: Isha is ~24 h apart
BEDTIME_LATE = 3600                # more than an hour late -> skip it, never send stale
BEDTIME_NIGHT_GUARD = 6 * 3600     # never two bedtime pushes within 6 h


class PushStore:
    def __init__(self, path=None):
        self.path = path or os.environ.get(
            "PUSH_DB_PATH", os.path.join(tempfile.gettempdir(), "amnetwork-push.sqlite3"))
        with closing(self._connect()) as db:
            db.execute("""CREATE TABLE IF NOT EXISTS subscriptions (
                endpoint TEXT PRIMARY KEY,
                subscription TEXT NOT NULL,
                kinds TEXT NOT NULL,
                utc_offset INTEGER NOT NULL,
                lang TEXT NOT NULL DEFAULT 'en',
                created INTEGER NOT NULL,
                last_sent INTEGER NOT NULL DEFAULT 0
            )""")
            cols = {r[1] for r in db.execute("PRAGMA table_info(subscriptions)")}
            if "bedtime_last" not in cols:  # added Dec 2026; older DBs get it on start
                db.execute("ALTER TABLE subscriptions ADD COLUMN bedtime_last INTEGER NOT NULL DEFAULT 0")
            db.execute("""CREATE TABLE IF NOT EXISTS bedtime (
                endpoint TEXT NOT NULL,
                at INTEGER NOT NULL,
                sent INTEGER NOT NULL DEFAULT 0,
                PRIMARY KEY (endpoint, at)
            )""")

    def _connect(self):
        return sqlite3.connect(self.path, timeout=5, isolation_level=None)

    def save(self, subscription: dict, kinds: list[str], utc_offset: int, lang: str) -> None:
        endpoint = subscription.get("endpoint")
        if not endpoint:
            raise ValueError("subscription has no endpoint")
        kinds = sorted({k for k in kinds if k in VALID_KINDS})
        if not kinds:
            raise ValueError("no valid reminder kinds")
        with closing(self._connect()) as db:
            db.execute(
                "INSERT INTO subscriptions (endpoint, subscription, kinds, utc_offset, lang, created)"
                " VALUES (?,?,?,?,?,?)"
                " ON CONFLICT(endpoint) DO UPDATE SET subscription=excluded.subscription,"
                " kinds=excluded.kinds, utc_offset=excluded.utc_offset, lang=excluded.lang",
                (endpoint, json.dumps(subscription), ",".join(kinds), int(utc_offset), lang, int(time.time())),
            )
            if "bedtime" not in kinds:
                db.execute("DELETE FROM bedtime WHERE endpoint = ?", (endpoint,))

    def delete(self, endpoint: str) -> None:
        with closing(self._connect()) as db:
            db.execute("DELETE FROM subscriptions WHERE endpoint = ?", (endpoint,))
            db.execute("DELETE FROM bedtime WHERE endpoint = ?", (endpoint,))

    # ── bedtime ────────────────────────────────────────────────────────────
    def set_bedtime(self, endpoint: str, times: list[int], now: int | None = None) -> int:
        """Replace this device's upcoming (unsent) bedtime times. Times close
        to one already sent are dropped, so a refresh after tonight's push
        can never bring tonight back. Returns how many are stored."""
        now = int(time.time() if now is None else now)
        with closing(self._connect()) as db:
            db.execute("DELETE FROM bedtime WHERE at < ?", (now - 3 * 86400,))
            db.execute("DELETE FROM bedtime WHERE endpoint = ? AND sent = 0", (endpoint,))
            sent = [r[0] for r in db.execute(
                "SELECT at FROM bedtime WHERE endpoint = ? AND sent = 1", (endpoint,))]
            keep = [t for t in times if all(abs(t - s) >= BEDTIME_NIGHT_GUARD for s in sent)]
            db.executemany("INSERT OR IGNORE INTO bedtime (endpoint, at) VALUES (?, ?)",
                           [(endpoint, int(t)) for t in keep])
        return len(keep)

    def bedtime_times(self, endpoint: str) -> list[tuple[int, int]]:
        with closing(self._connect()) as db:
            return db.execute("SELECT at, sent FROM bedtime WHERE endpoint = ? ORDER BY at",
                              (endpoint,)).fetchall()

    def due_bedtime(self, now: int | None = None) -> list[dict]:
        """One row per device whose bedtime time has come within the last
        hour, not yet sent, and with no bedtime push in the last 6 hours."""
        now = int(time.time() if now is None else now)
        with closing(self._connect()) as db:
            rows = db.execute(
                "SELECT b.endpoint, MAX(b.at), s.subscription, s.lang FROM bedtime b"
                " JOIN subscriptions s ON s.endpoint = b.endpoint"
                " WHERE b.sent = 0 AND b.at <= ? AND b.at > ?"
                " AND s.kinds LIKE '%bedtime%' AND s.bedtime_last <= ?"
                " GROUP BY b.endpoint",
                (now, now - BEDTIME_LATE, now - BEDTIME_NIGHT_GUARD),
            ).fetchall()
        return [{"endpoint": e, "at": at, "subscription": json.loads(sub), "lang": lang}
                for e, at, sub, lang in rows]

    def mark_bedtime_sent(self, endpoints: list[str], now: int | None = None) -> None:
        """Marks every past time of these devices as done (a late one that
        was skipped is never picked up again) and starts the 6-hour guard."""
        if not endpoints:
            return
        now = int(time.time() if now is None else now)
        with closing(self._connect()) as db:
            db.executemany("UPDATE bedtime SET sent = 1 WHERE endpoint = ? AND at <= ?",
                           [(e, now) for e in endpoints])
            db.executemany("UPDATE subscriptions SET bedtime_last = ? WHERE endpoint = ?",
                           [(now, e) for e in endpoints])

    def due(self, kind: str, local_hour: int, weekday: int | None, now: int | None = None) -> list[dict]:
        """Subscriptions whose *local* clock is at local_hour right now, and —
        when weekday is given — whose local date falls on that weekday
        (0=Monday, as per time.gmtime's tm_wday). Skips anyone already sent
        to in the last 12 hours so a retried cron run cannot double-send."""
        now = int(time.time() if now is None else now)
        out = []
        with closing(self._connect()) as db:
            rows = db.execute(
                "SELECT endpoint, subscription, utc_offset, lang FROM subscriptions"
                " WHERE kinds LIKE ? AND last_sent < ?",
                (f"%{kind}%", now - 12 * 3600),
            ).fetchall()
        for endpoint, sub, offset, lang in rows:
            local = time.gmtime(now + offset * 60)
            if local.tm_hour != local_hour:
                continue
            if weekday is not None and local.tm_wday != weekday:
                continue
            out.append({"endpoint": endpoint, "subscription": json.loads(sub), "lang": lang})
        return out

    def mark_sent(self, endpoints: list[str], now: int | None = None) -> None:
        if not endpoints:
            return
        now = int(time.time() if now is None else now)
        with closing(self._connect()) as db:
            db.executemany("UPDATE subscriptions SET last_sent = ? WHERE endpoint = ?",
                           [(now, e) for e in endpoints])

    def count(self) -> int:
        with closing(self._connect()) as db:
            return db.execute("SELECT COUNT(*) FROM subscriptions").fetchone()[0]


store = PushStore()
