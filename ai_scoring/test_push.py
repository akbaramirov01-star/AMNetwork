"""
Tests for the Friday reminder: who is due, who is not, and who is allowed
to trigger a send.

The parts worth guarding are the ones that would be embarrassing in
production — reminding someone on the wrong day because the server's
Friday is not theirs, sending twice because a cron run retried, or
leaving the dispatch endpoint open so anyone can make the app push to
every subscriber.

Run: python test_push.py
"""
import calendar
import json
import os
import tempfile
import time
import unittest
from unittest.mock import patch

os.environ.setdefault("PUSH_DB_PATH", os.path.join(tempfile.mkdtemp(), "push.sqlite3"))
os.environ.setdefault("SECURITY_DB_PATH", os.path.join(tempfile.mkdtemp(), "limits.sqlite3"))

import api
from push_store import PushStore

FRIDAY_06_UTC = calendar.timegm(time.strptime("2026-09-18 06:00:00", "%Y-%m-%d %H:%M:%S"))


def sub(name):
    return {"endpoint": f"https://updates.push.services.mozilla.com/{name}", "keys": {"p256dh": "x", "auth": "y"}}


class PushStoreTests(unittest.TestCase):
    def setUp(self):
        self.store = PushStore(os.path.join(tempfile.mkdtemp(), "push.sqlite3"))

    def names(self, rows):
        return sorted(r["endpoint"].rsplit("/", 1)[-1] for r in rows)

    def test_local_hour_decides_who_is_due(self):
        self.store.save(sub("dushanbe"), ["jumua"], 300, "tj")   # UTC+5 -> 11:00
        self.store.save(sub("london"), ["jumua"], 60, "en")      # UTC+1 -> 07:00
        self.assertEqual(self.names(self.store.due("jumua", 11, 4, now=FRIDAY_06_UTC)), ["dushanbe"])
        self.assertEqual(self.names(self.store.due("jumua", 7, 4, now=FRIDAY_06_UTC)), ["london"])

    def test_local_friday_not_server_friday(self):
        """Auckland is already on Friday while UTC is still Thursday."""
        self.store.save(sub("auckland"), ["jumua"], 720, "en")   # UTC+12
        thursday_2300_utc = calendar.timegm(time.strptime("2026-09-17 23:00:00", "%Y-%m-%d %H:%M:%S"))
        self.assertEqual(time.gmtime(thursday_2300_utc).tm_wday, 3)  # Thursday in UTC
        self.assertEqual(self.names(self.store.due("jumua", 11, 4, now=thursday_2300_utc)), ["auckland"])

    def test_no_reminder_on_other_days(self):
        self.store.save(sub("a"), ["jumua"], 0, "en")
        self.assertEqual(self.store.due("jumua", 6, 4, now=FRIDAY_06_UTC - 86400), [])

    def test_never_sends_twice_in_one_day(self):
        self.store.save(sub("a"), ["jumua"], 0, "en")
        due = self.store.due("jumua", 6, 4, now=FRIDAY_06_UTC)
        self.assertEqual(len(due), 1)
        self.store.mark_sent([d["endpoint"] for d in due], now=FRIDAY_06_UTC)
        self.assertEqual(self.store.due("jumua", 6, 4, now=FRIDAY_06_UTC + 3600), [])
        # but next week is fine
        self.assertEqual(len(self.store.due("jumua", 6, 4, now=FRIDAY_06_UTC + 7 * 86400)), 1)

    def test_resubscribing_updates_rather_than_duplicates(self):
        self.store.save(sub("a"), ["jumua"], 0, "en")
        self.store.save(sub("a"), ["jumua"], 180, "ru")
        self.assertEqual(self.store.count(), 1)
        self.assertEqual(self.names(self.store.due("jumua", 9, 4, now=FRIDAY_06_UTC)), ["a"])


class PushEndpointTests(unittest.TestCase):
    def setUp(self):
        self.client = api.app.test_client()

    def test_subscribe_rejects_junk(self):
        for body in [{}, {"subscription": "nope"}, {"subscription": {"endpoint": "http://insecure/x"},
                                                    "kinds": ["jumua"], "utcOffsetMinutes": 0}]:
            self.assertEqual(self.client.post("/push/subscribe", json=body).status_code, 400)

    def test_subscribe_rejects_unknown_kind_and_silly_offset(self):
        base = {"subscription": sub("a")}
        self.assertEqual(self.client.post("/push/subscribe",
                         json={**base, "kinds": ["spam"], "utcOffsetMinutes": 0}).status_code, 400)
        self.assertEqual(self.client.post("/push/subscribe",
                         json={**base, "kinds": ["jumua"], "utcOffsetMinutes": 99999}).status_code, 400)

    def test_dispatch_requires_the_token(self):
        with patch.dict(os.environ, {"PUSH_DISPATCH_TOKEN": "secret"}):
            self.assertEqual(self.client.post("/push/dispatch").status_code, 403)
            self.assertEqual(self.client.post("/push/dispatch",
                             headers={"X-Dispatch-Token": "wrong"}).status_code, 403)

    def test_dispatch_is_off_until_configured(self):
        with patch.dict(os.environ, {}, clear=False):
            os.environ.pop("PUSH_DISPATCH_TOKEN", None)
            self.assertEqual(self.client.post("/push/dispatch").status_code, 503)

    def test_dropped_subscriptions_are_deleted_not_retried(self):
        """A 410 from the push service means the browser threw the
        subscription away; keeping it would retry it every week forever."""
        with patch.dict(os.environ, {"PUSH_DISPATCH_TOKEN": "secret"}):
            with patch.object(api.push_store, "due", return_value=[
                    {"endpoint": "https://updates.push.services.mozilla.com/gone", "subscription": sub("gone"), "lang": "en"}]), \
                 patch.object(api.push_send, "send", return_value=(False, 410)), \
                 patch.object(api.push_store, "delete") as delete, \
                 patch.object(api.push_store, "mark_sent"):
                r = self.client.post("/push/dispatch", headers={"X-Dispatch-Token": "secret"})
        self.assertEqual(r.status_code, 200)
        self.assertEqual(r.get_json()["dropped"], 1)
        delete.assert_called_once_with("https://updates.push.services.mozilla.com/gone")


NIGHT = calendar.timegm(time.strptime("2026-12-02 15:30:00", "%Y-%m-%d %H:%M:%S"))  # Isha+20 in Dushanbe-ish


class BedtimeStoreTests(unittest.TestCase):
    def setUp(self):
        self.store = PushStore(os.path.join(tempfile.mkdtemp(), "push.sqlite3"))
        self.store.save(sub("a"), ["bedtime"], 300, "ru")
        self.store.set_bedtime(sub("a")["endpoint"], [NIGHT + i * 86400 for i in range(30)], now=NIGHT - 3600)

    def test_due_at_its_time_not_before(self):
        self.assertEqual(self.store.due_bedtime(now=NIGHT - 60), [])
        due = self.store.due_bedtime(now=NIGHT + 120)
        self.assertEqual([d["lang"] for d in due], ["ru"])
        self.assertEqual(due[0]["at"], NIGHT)

    def test_never_twice(self):
        due = self.store.due_bedtime(now=NIGHT + 60)
        self.store.mark_bedtime_sent([d["endpoint"] for d in due], now=NIGHT + 60)
        self.assertEqual(self.store.due_bedtime(now=NIGHT + 600), [])
        # a refresh that sends tonight again (shifted by a minute) cannot bring it back
        self.store.set_bedtime(sub("a")["endpoint"], [NIGHT + 60 + i * 86400 for i in range(30)], now=NIGHT + 700)
        self.assertEqual(self.store.due_bedtime(now=NIGHT + 1200), [])
        # tomorrow night is due as usual
        self.assertEqual(len(self.store.due_bedtime(now=NIGHT + 86400 + 120)), 1)

    def test_skipped_when_more_than_an_hour_late(self):
        self.assertEqual(self.store.due_bedtime(now=NIGHT + 3601), [])
        self.assertEqual(len(self.store.due_bedtime(now=NIGHT + 3599)), 1)

    def test_turning_bedtime_off_forgets_the_times(self):
        self.store.save(sub("a"), ["jumua"], 300, "ru")
        self.assertEqual(self.store.bedtime_times(sub("a")["endpoint"]), [])
        self.store.save(sub("a"), ["jumua", "bedtime"], 300, "ru")
        self.assertEqual(self.store.due_bedtime(now=NIGHT + 60), [])

    def test_unsubscribe_removes_times(self):
        self.store.delete(sub("a")["endpoint"])
        self.assertEqual(self.store.bedtime_times(sub("a")["endpoint"]), [])

    def test_bedtime_does_not_block_friday(self):
        """Separate bookkeeping: a bedtime push must not eat Friday's 12-hour guard."""
        self.store.save(sub("a"), ["jumua", "bedtime"], 0, "en")
        thu_night = FRIDAY_06_UTC - 8 * 3600
        self.store.set_bedtime(sub("a")["endpoint"], [thu_night], now=thu_night - 60)
        due = self.store.due_bedtime(now=thu_night + 60)
        self.store.mark_bedtime_sent([d["endpoint"] for d in due], now=thu_night + 60)
        self.assertEqual(len(self.store.due("jumua", 6, 4, now=FRIDAY_06_UTC)), 1)


class BedtimeEndpointTests(unittest.TestCase):
    def setUp(self):
        self.client = api.app.test_client()
        self.now = int(time.time())
        self.isha = [self.now + 3600 + i * 86400 for i in range(30)]

    def post(self, bedtime, name="bt"):
        return self.client.post("/push/subscribe", json={
            "subscription": sub(name), "kinds": ["jumua", "bedtime"], "utcOffsetMinutes": 300,
            "lang": "tj", "bedtime": bedtime})

    def test_accepts_thirty_nights(self):
        r = self.post({"times": self.isha, "offsetMinutes": 20})
        self.assertEqual(r.status_code, 200, r.get_json())
        self.assertEqual(r.get_json()["bedtime"], 30)
        stored = api.push_store.bedtime_times(sub("bt")["endpoint"])
        self.assertEqual(stored[0][0], self.isha[0] + 20 * 60)

    def test_rejects_bad_payloads(self):
        bad = [
            {"times": self.isha, "offsetMinutes": 999},
            {"times": self.isha, "offsetMinutes": "20"},
            {"times": [self.now + i * 86400 for i in range(41)], "offsetMinutes": 20},   # too many
            {"times": [self.now + 50 * 86400], "offsetMinutes": 20},                       # too far ahead
            {"times": [self.now - 2 * 86400], "offsetMinutes": 20},                        # in the past
            {"times": [self.now + 3600, self.now + 7200], "offsetMinutes": 20},            # two in one night
            {"times": ["tonight"], "offsetMinutes": 20},
            {"times": [1.5e9], "offsetMinutes": 20},
            "nope",
        ]
        for b in bad:
            self.assertEqual(self.post(b, "bad").status_code, 400, b)

    def test_dispatch_sends_bedtime_once_in_subscriber_language(self):
        name = "disp"
        self.assertEqual(self.post({"times": [self.now - 600 + i * 86400 for i in range(3)],
                                    "offsetMinutes": 0}, name).status_code, 200)
        sent = []
        with patch.dict(os.environ, {"PUSH_DISPATCH_TOKEN": "secret"}), \
             patch.object(api.push_store, "due", return_value=[]), \
             patch.object(api.push_send, "send", side_effect=lambda s, p: (sent.append((s["endpoint"], json.loads(p))), (True, 201))[1]):
            r1 = self.client.post("/push/dispatch", headers={"X-Dispatch-Token": "secret"})
            r2 = self.client.post("/push/dispatch", headers={"X-Dispatch-Token": "secret"})
        self.assertEqual(r1.status_code, 200)
        mine = [p for e, p in sent if e.endswith("/" + name)]
        self.assertEqual(len(mine), 1)
        self.assertEqual(mine[0]["url"], "/today/")
        self.assertEqual(mine[0]["tag"], "bedtime")
        self.assertIn("Бисмика", mine[0]["body"])  # Tajik Cyrillic transliteration
        self.assertEqual(r2.get_json()["bedtime"]["sent"], 0)


if __name__ == "__main__":
    unittest.main()
