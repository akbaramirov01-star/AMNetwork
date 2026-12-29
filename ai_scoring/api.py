"""
AM Network — AI Scoring HTTP API
Rule-based scoring API and rate-limited AI chat / Academy endpoints.
The public website quiz computes locally and never uploads its profile here.

Run locally:   python api.py
Then:          curl -X POST http://localhost:8000/score -H "Content-Type: application/json" -d @sample_request.json
"""

from __future__ import annotations
import json
import os
import re
import sqlite3
from flask import Flask, request, jsonify
from flask_cors import CORS
from security import limited_ai, budget, client_address, _in_flight, cheap_limiter

from scorer import (
    RecipientProfile, HousingStatus, EmploymentStatus,
    MedicalStatus, CrisisType, AssetLevel, score_recipient,
)
from assistant import get_reply
from academy import explain as academy_explain, apply_to_case, translate_chrome, AUDIENCES
from quran_audio import get_reciters as quran_get_reciters, get_chapter_audio, QuranAudioError
from hadith_translate import translate_hadiths, LANG_NAMES as HADITH_TRANSLATE_LANGS
from translate_cache import cache as translation_cache
from push_store import store as push_store, VALID_KINDS as PUSH_KINDS
from push_store import BEDTIME_MAX_TIMES, BEDTIME_HORIZON, BEDTIME_MIN_GAP
import push_send
import review as ai_review
import antifraud

app = Flask(__name__)
ALLOWED_ORIGINS = ["https://amnetwork.io", "https://www.amnetwork.io"]
if os.environ.get("CORS_DEV", "") == "1":  # local development only, never on Render
    ALLOWED_ORIGINS += ["http://localhost:8000", "http://localhost:8101", "http://127.0.0.1:8101"]
CORS(app, origins=ALLOWED_ORIGINS)
MAX_BODY_BYTES = 32 * 1024  # 32KB is generous for these payloads; blocks large-body abuse
app.config["MAX_CONTENT_LENGTH"] = MAX_BODY_BYTES


# Endpoints that are triggered rather than submitted to, and so legitimately
# arrive with no body at all (the reminder cron just POSTs with a header).
BODYLESS_POST_ROUTES = {"/push/dispatch"}


@app.before_request
def validate_json_object():
    if request.method == "POST" and request.path not in BODYLESS_POST_ROUTES:
        payload = request.get_json(force=True, silent=True)
        if not isinstance(payload, dict):
            return jsonify(error="body must be a JSON object"), 400


@app.after_request
def security_headers(response):
    response.headers["Cache-Control"] = "no-store"
    response.headers["X-Content-Type-Options"] = "nosniff"
    return response


@app.errorhandler(413)
def body_too_large(_error):
    return jsonify(error="request body too large"), 413


ENUM_FIELDS = {
    "asset_level": AssetLevel,
    "housing_status": HousingStatus,
    "employment_status": EmploymentStatus,
    "medical_status": MedicalStatus,
    "crisis_type": CrisisType,
}


@app.route("/health", methods=["GET"])
def health():
    return jsonify({"status": "ok", "service": "am-network-ai-scoring", "version": "2.3", "ai_request_limits": True})


@app.route("/quran/reciters", methods=["GET"])
def quran_reciters():
    # Not called by any page today (the live site streams from everyayah.com
    # instead) but kept for whatever uses Quran Foundation's own API next —
    # still needs a floor so an unauthenticated GET can't be hammered.
    if not cheap_limiter.allow(client_address()):
        return jsonify(error="Too many requests. Please try again shortly."), 429
    try:
        return jsonify(quran_get_reciters())
    except QuranAudioError as e:
        app.logger.error("quran_reciters: %s", e)
        return jsonify({"error": "reciters_unavailable"}), 502


@app.route("/quran/audio/<int:reciter_id>/<int:chapter_id>", methods=["GET"])
def quran_audio(reciter_id, chapter_id):
    if not cheap_limiter.allow(client_address()):
        return jsonify(error="Too many requests. Please try again shortly."), 429
    if not (1 <= chapter_id <= 114):
        return jsonify({"error": "invalid_chapter"}), 400
    try:
        return jsonify(get_chapter_audio(reciter_id, chapter_id))
    except QuranAudioError as e:
        app.logger.error("quran_audio: %s", e)
        return jsonify({"error": "audio_unavailable"}), 502


def _has_non_finite(value) -> bool:
    """True if value is (or contains, recursively) a NaN/Infinity float."""
    if isinstance(value, float):
        return value != value or value in (float("inf"), float("-inf"))  # nan != nan
    if isinstance(value, dict):
        return any(_has_non_finite(v) for v in value.values())
    if isinstance(value, list):
        return any(_has_non_finite(v) for v in value)
    return False


@app.route("/score", methods=["POST"])
def score():
    if not cheap_limiter.allow(client_address()):
        return jsonify(error="Too many requests. Please try again shortly."), 429
    payload = request.get_json(force=True, silent=True)
    if not payload or not isinstance(payload, dict):
        return jsonify({"error": "invalid JSON body"}), 400
    if not isinstance(payload.get("country"), str) or not payload["country"].strip():
        return jsonify({"error": "missing or invalid required field: country (must be a non-empty string)"}), 400
    if _has_non_finite(payload):
        return jsonify({"error": "numeric fields must be finite (no NaN/Infinity)"}), 400

    kwargs = dict(payload)
    for field, enum_cls in ENUM_FIELDS.items():
        if field in kwargs:
            try:
                kwargs[field] = enum_cls(kwargs[field])
            except (ValueError, TypeError):
                valid = [e.value for e in enum_cls]
                return jsonify({"error": f"invalid {field}: {kwargs[field]!r}. Valid: {valid}"}), 400

    kwargs.setdefault("name", "Applicant")

    try:
        profile = RecipientProfile(**kwargs)
        breakdown = score_recipient(profile)
    except TypeError as e:
        app.logger.warning("score: rejected malformed input: %s", e)
        return jsonify({"error": "invalid field in request"}), 400
    except (ValueError, AttributeError, ZeroDivisionError) as e:
        app.logger.warning("score: rejected malformed input: %s", e)
        return jsonify({"error": "invalid field value in request"}), 400

    return jsonify({
        "final_score": round(breakdown.final_score, 1),
        "priority_tier": breakdown.priority_tier,
        "recommendation": breakdown.recommendation,
        "confidence_level": breakdown.confidence_level,
        "estimated_monthly_need_usd": breakdown.estimated_monthly_need_usd,
        "asnaf_categories": breakdown.asnaf_categories,
        "recommended_support_types": breakdown.recommended_support_types,
        "fraud_flags": breakdown.fraud_flags,
        "breakdown": {
            "income_score": breakdown.income_score,
            "asset_score": breakdown.asset_score,
            "family_score": breakdown.family_score,
            "housing_score": breakdown.housing_score,
            "employment_score": breakdown.employment_score,
            "health_score": breakdown.health_score,
            "asnaf_score": breakdown.asnaf_score,
            "crisis_score": breakdown.crisis_score,
            "raw_total": breakdown.total,
            "fraud_penalty": breakdown.fraud_penalty,
        },
    })


MAX_MESSAGE_LEN = 2000
MAX_HISTORY_ITEMS = 20


def live_ai_gate(fn):
    """Paid model routes are off unless LIVE_AI_ENABLED=1 (October 2026).
    The site now answers from static files: faq-assistant.js for the chat
    widget, academy/content/ for lessons. Old cached copies of the pages may
    still call these routes; this keeps them from spending anything."""
    from functools import wraps
    @wraps(fn)
    def wrapper(*args, **kwargs):
        if os.environ.get("LIVE_AI_ENABLED", "") != "1":
            return jsonify(error="Live AI is disabled on this deployment."), 410
        return fn(*args, **kwargs)
    return wrapper


@app.route("/chat", methods=["POST"])
@live_ai_gate
@limited_ai
def chat():
    payload = request.get_json(force=True, silent=True) or {}
    message = payload.get("message", "")
    if not isinstance(message, str):
        return jsonify({"error": "message must be a string"}), 400
    message = message.strip()
    if not message:
        return jsonify({"error": "missing required field: message"}), 400
    if len(message) > MAX_MESSAGE_LEN:
        return jsonify({"error": f"message too long (max {MAX_MESSAGE_LEN} chars)"}), 400

    history = payload.get("history") or []
    if not isinstance(history, list):
        return jsonify({"error": "history must be a list"}), 400
    history = history[-MAX_HISTORY_ITEMS:]
    for item in history:
        if not isinstance(item, dict) or item.get("role") not in ("user", "assistant") or "content" not in item:
            return jsonify({"error": "invalid history item: expected {role, content}"}), 400
        content = item["content"]
        if not isinstance(content, str) or len(content) > MAX_MESSAGE_LEN:
            return jsonify({"error": f"history item content must be a string up to {MAX_MESSAGE_LEN} chars"}), 400

    try:
        reply = get_reply(message, history)
    except RuntimeError as e:
        app.logger.error("chat: not configured: %s", e)
        return jsonify({"error": "assistant not configured yet"}), 503
    except Exception:
        app.logger.exception("chat: unhandled error calling assistant")
        return jsonify({"error": "assistant temporarily unavailable"}), 502

    return jsonify({"reply": reply})


# ── AM Academy ────────────────────────────────────────────────────────────────
MAX_CORE_LEN = 6000
MAX_SITUATION_LEN = 1200
VALID_LANGS = {"en", "ru", "ar", "tj", "id", "tr", "zh", "ms", "de", "fr"}

# Adapted lessons are deterministic per (lesson, audience, language) for a given
# canonical text, so cache them: the same reader profile shouldn't re-bill a
# fresh Anthropic call on every page view.
_explain_cache: dict[tuple, str] = {}
MAX_CACHE_ENTRIES = 500


def _read_lesson_request():
    """Shared validation for the two academy endpoints."""
    p = request.get_json(force=True, silent=True) or {}
    core = p.get("core")
    if not isinstance(core, str) or not core.strip():
        return None, (jsonify({"error": "missing required field: core"}), 400)
    if len(core) > MAX_CORE_LEN:
        return None, (jsonify({"error": f"core too long (max {MAX_CORE_LEN} chars)"}), 400)

    audience = p.get("audience", "working")
    if not isinstance(audience, str) or audience not in AUDIENCES:
        return None, (jsonify({"error": f"invalid audience. Valid: {sorted(AUDIENCES)}"}), 400)

    lang = p.get("lang", "en")
    if not isinstance(lang, str) or lang not in VALID_LANGS:
        return None, (jsonify({"error": f"invalid lang. Valid: {sorted(VALID_LANGS)}"}), 400)

    sources = p.get("sources") or []
    if not isinstance(sources, list) or len(sources) > 20:
        return None, (jsonify({"error": "sources must be a list of at most 20 items"}), 400)
    for s in sources:
        if not isinstance(s, dict):
            return None, (jsonify({"error": "each source must be an object"}), 400)

    title = p.get("title", "")
    if not isinstance(title, str) or len(title) > 200:
        return None, (jsonify({"error": "invalid title"}), 400)

    return {"core": core, "sources": sources, "audience": audience,
            "lang": lang, "title": title, "raw": p}, None


@app.route("/academy/explain", methods=["POST"])
@live_ai_gate
@limited_ai
def academy_explain_route():
    """Re-voice a fixed lesson for one reader. Facts/sources never change."""
    data, err = _read_lesson_request()
    if err:
        return err

    key = (data["title"], data["audience"], data["lang"], data["core"], json.dumps(data["sources"], sort_keys=True))
    if key in _explain_cache:
        return jsonify({"text": _explain_cache[key], "cached": True})

    try:
        text = academy_explain(
            core=data["core"], sources=data["sources"],
            audience=data["audience"], lang=data["lang"], title=data["title"],
        )
    except RuntimeError as e:
        app.logger.error("academy/explain: not configured: %s", e)
        return jsonify({"error": "tutor not configured yet"}), 503
    except Exception:
        app.logger.exception("academy/explain: unhandled error")
        return jsonify({"error": "tutor temporarily unavailable"}), 502

    if len(_explain_cache) >= MAX_CACHE_ENTRIES:
        _explain_cache.clear()
    _explain_cache[key] = text
    return jsonify({"text": text, "cached": False})


MAX_CHROME_BYTES = 9000
_chrome_cache: dict[tuple, dict] = {}


@app.route("/academy/chrome", methods=["POST"])
@live_ai_gate
@limited_ai
def academy_chrome_route():
    """Translate a lesson's title and visual-card labels.

    The lesson prose is translated by /academy/explain, but the title and the
    visual block are static strings from curriculum.js and were staying Russian
    whichever language the reader picked. This translates them. Cached hard:
    unlike /explain the result depends only on (content, language), not on who
    is reading, so one call serves every audience.
    """
    p = request.get_json(force=True, silent=True) or {}
    lang = p.get("lang")
    if not isinstance(lang, str) or lang not in VALID_LANGS:
        return jsonify({"error": f"invalid lang. Valid: {sorted(VALID_LANGS)}"}), 400

    chrome = p.get("chrome")
    if not isinstance(chrome, dict) or not chrome:
        return jsonify({"error": "missing required field: chrome (object)"}), 400
    try:
        import json as _json
        raw = _json.dumps(chrome, ensure_ascii=False)
    except (TypeError, ValueError):
        return jsonify({"error": "chrome must be JSON-serialisable"}), 400
    if len(raw.encode("utf-8")) > MAX_CHROME_BYTES:
        return jsonify({"error": f"chrome too large (max {MAX_CHROME_BYTES} bytes)"}), 400

    key = (lang, raw)
    if key in _chrome_cache:
        return jsonify({"chrome": _chrome_cache[key], "cached": True})

    try:
        out = translate_chrome(chrome, lang)
    except RuntimeError as e:
        app.logger.error("academy/chrome: not configured: %s", e)
        return jsonify({"error": "translator not configured yet"}), 503
    except Exception:
        app.logger.exception("academy/chrome: unhandled error")
        return jsonify({"error": "translator temporarily unavailable"}), 502

    if not out:
        # Model returned something unparseable. Say so rather than serving junk;
        # the client falls back to the original text.
        return jsonify({"error": "translation unavailable"}), 502

    if len(_chrome_cache) >= MAX_CACHE_ENTRIES:
        _chrome_cache.clear()
    _chrome_cache[key] = out
    return jsonify({"chrome": out, "cached": False})


@app.route("/academy/apply", methods=["POST"])
@live_ai_gate
@limited_ai
def academy_apply_route():
    """Apply a fixed lesson to the reader's own situation. Never cached."""
    data, err = _read_lesson_request()
    if err:
        return err

    situation = data["raw"].get("situation", "")
    if not isinstance(situation, str):
        return jsonify({"error": "situation must be a string"}), 400
    situation = situation.strip()
    if not situation:
        return jsonify({"error": "missing required field: situation"}), 400
    if len(situation) > MAX_SITUATION_LEN:
        return jsonify({"error": f"situation too long (max {MAX_SITUATION_LEN} chars)"}), 400

    try:
        text = apply_to_case(
            core=data["core"], sources=data["sources"], situation=situation,
            audience=data["audience"], lang=data["lang"], title=data["title"],
        )
    except RuntimeError as e:
        app.logger.error("academy/apply: not configured: %s", e)
        return jsonify({"error": "tutor not configured yet"}), 503
    except Exception:
        app.logger.exception("academy/apply: unhandled error")
        return jsonify({"error": "tutor temporarily unavailable"}), 502

    return jsonify({"text": text})


# ── Hadith translation ──────────────────────────────────────────────────────
# The open hadith-api dataset only publishes certified translations for a
# handful of languages, and not the same set for every book (Tirmidhi has no
# Russian or French edition, for instance). For everything else, translate
# on demand and cache the result forever, keyed by the source text — so each
# hadith is only ever paid for once per language, shared across every reader
# and every book/edition it appears in, not re-billed on every page view.
#
# Deliberately NOT wrapped in @limited_ai for the whole route: a request that
# is fully served from cache costs nothing and should never compete with
# /chat's budget for a live person waiting on a reply. The budget/concurrency
# gate below is applied only around the actual paid call, when there's a
# genuine cache miss.
MAX_HADITH_ITEMS = 40
MAX_HADITH_TEXT_LEN = 4000


@app.route("/hadith/translate", methods=["POST"])
def hadith_translate_route():
    # Off by default (October 2026): on Render's ephemeral disk the cache and
    # the daily cap reset on every deploy and spin-down, so this route paid
    # for the same hadiths over and over and drained the API balance. The
    # site now ships translations as static files. Re-enable only with a
    # persistent disk (TRANSLATE_CACHE_DB_PATH, SECURITY_DB_PATH) and a hard
    # spend cap in the Anthropic console.
    if os.environ.get("HADITH_TRANSLATE_ENABLED", "") != "1":
        return jsonify(error="Live hadith translation is disabled."), 410
    # Cache hits skip the paid budget below, but must not be a free way to
    # saturate the single worker and take /chat down with it.
    if not cheap_limiter.allow(client_address()):
        response = jsonify(error="Too many requests. Please try again shortly.", retry_after=60)
        response.status_code = 429
        response.headers["Retry-After"] = "60"
        return response

    payload = request.get_json(force=True, silent=True) or {}
    lang = payload.get("lang")
    if not isinstance(lang, str) or lang not in HADITH_TRANSLATE_LANGS:
        return jsonify({"error": f"invalid lang. Valid: {sorted(HADITH_TRANSLATE_LANGS)}"}), 400

    texts = payload.get("texts")
    if not isinstance(texts, list) or not texts or len(texts) > MAX_HADITH_ITEMS:
        return jsonify({"error": f"texts must be a non-empty list of at most {MAX_HADITH_ITEMS} items"}), 400
    for item in texts:
        if not isinstance(item, str) or not item.strip() or len(item) > MAX_HADITH_TEXT_LEN:
            return jsonify({"error": f"each text must be a non-empty string up to {MAX_HADITH_TEXT_LEN} chars"}), 400

    found = translation_cache.get_many(lang, texts)
    missing = [t for t in dict.fromkeys(texts) if t not in found]  # de-duped, order preserved

    if missing:
        if os.environ.get("AI_ENABLED", "true").lower() != "true":
            return jsonify(error="AI temporarily unavailable"), 503
        if not _in_flight.acquire(blocking=False):
            response = jsonify(error="AI busy. Please try again later.", retry_after=5)
            response.status_code = 429
            response.headers["Retry-After"] = "5"
            return response
        try:
            lease, retry = budget.acquire(client_address())
        except (sqlite3.Error, ValueError):
            _in_flight.release()
            return jsonify(error="AI temporarily unavailable"), 503
        if not lease:
            _in_flight.release()
            response = jsonify(error="Too many requests. Please try again later.", retry_after=retry)
            response.status_code = 429
            response.headers["Retry-After"] = str(retry)
            return response
        try:
            translated = translate_hadiths(missing, lang)
        except Exception:
            app.logger.exception("hadith/translate: unhandled error")
            translated = None
        finally:
            _in_flight.release()
            try:
                budget.release(lease)
            except sqlite3.Error:
                pass
        if translated is None:
            return jsonify({"error": "translation unavailable"}), 502
        new_map = dict(zip(missing, translated))
        translation_cache.set_many(lang, new_map)
        found.update(new_map)

    return jsonify({"translations": [found[t] for t in texts]})


# ── Web Push ────────────────────────────────────────────────────────────────
# Reminders that fire when the site is closed, which the old
# Notification-API version could never do. Free tier sleeps, so the clock
# comes from outside: a GitHub Actions cron calls /push/dispatch every 10
# minutes (see .github/workflows/push-reminders.yml) with PUSH_DISPATCH_TOKEN.
MAX_SUBSCRIPTION_BYTES = 2000
# The browsers' own push services. Anything else is refused: the server POSTs to this address, so
# an open list would let a stranger aim our server at any host they like (SSRF).
PUSH_HOSTS = ("fcm.googleapis.com", "updates.push.services.mozilla.com", "web.push.apple.com")
PUSH_HOST_SUFFIXES = (".push.services.mozilla.com", ".push.apple.com", ".notify.windows.com")


def is_push_endpoint(url: str) -> bool:
    from urllib.parse import urlsplit
    if re.search(r"[\s\\\x00-\x1f]", url):
        return False
    try:
        u = urlsplit(url)
        port = u.port
    except ValueError:
        return False
    host = (u.hostname or "").lower()
    return (u.scheme == "https" and port in (None, 443) and u.username is None and u.password is None
            and (host in PUSH_HOSTS or host.endswith(PUSH_HOST_SUFFIXES)))
BEDTIME_OFFSETS = range(0, 121)  # minutes after Isha; the UI offers 10/20/30/45


def parse_bedtime(value, now=None):
    """The browser's own upcoming Isha times (UTC seconds) plus the chosen
    offset in minutes. Returns the list of send times, or raises ValueError.
    We never compute prayer times here, so all we can do is refuse anything
    that does not look like one evening per day for the next few weeks."""
    now = int(_time.time() if now is None else now)
    if not isinstance(value, dict):
        raise ValueError("bedtime must be an object")
    times, offset = value.get("times"), value.get("offsetMinutes")
    if isinstance(offset, bool) or not isinstance(offset, int) or offset not in BEDTIME_OFFSETS:
        raise ValueError("invalid bedtime offsetMinutes")
    if not isinstance(times, list) or len(times) > BEDTIME_MAX_TIMES:
        raise ValueError(f"bedtime times must be a list of at most {BEDTIME_MAX_TIMES}")
    out = []
    for x in times:
        if isinstance(x, bool) or not isinstance(x, int):
            raise ValueError("bedtime times must be integers (UTC seconds)")
        at = x + offset * 60
        if not now - 3600 <= x <= now + BEDTIME_HORIZON:
            raise ValueError("bedtime time out of range")
        out.append(at)
    out = sorted(set(out))
    if any(b - a < BEDTIME_MIN_GAP for a, b in zip(out, out[1:])):
        raise ValueError("bedtime times must be at least 12 hours apart")
    return out


# ── Requests for help: public form → Supabase, then an AI hint (24 Nov 2026) ──
# The form posts here instead of writing to Supabase from the browser, so the database only
# trusts our shared secret, and every caller is rate-limited by IP. The AI review is a hint
# for givers (Zakat category under 9:60, what to check); it never decides anything.
import re
import threading
import time as _time

_submit_lock = threading.Lock()
_submit_log: dict[str, list[float]] = {}
# Many honest applicants share one address (mobile networks), so these stay loose; the database
# holds the strict rule (one open request per person, a code per e-mail, a daily ceiling).
SUBMITS_PER_HOUR = 6
MIN_STORY = 60
_ISO2 = re.compile(r"^[A-Za-z]{2}$")
_ISO3 = re.compile(r"^[A-Za-z]{3}$")
_SLUG = re.compile(r"^[a-z_]{2,20}$")
_PHONE = re.compile(r"\+?[0-9][0-9 ()\-]{6,}[0-9]")


SUBMITS_PER_DAY = 20           # per client; the database adds one open request per person
MIN_FILL_MS = 15000            # a person cannot fill five steps faster than this
_URL = re.compile(r"(https?://|www\.)\S+|\b[\w-]+\.(com|net|org|io|ru|xyz|top|info|biz|link|site|online|me|tk|ly)(/\S*)?\b", re.I)
_EMAIL = re.compile(r"^[^@\s]+@[^@\s]+\.[^@\s]+$")
_REF = re.compile(r"^AMN-\d{4}-\d{1,8}$")
_CTRL = re.compile(r"[\x00-\x08\x0b\x0c\x0e-\x1f\x7f]")
_CODE = re.compile(r"^[0-9]{6}$")


def _submit_allowed(client: str) -> bool:
    now = _time.time()
    with _submit_lock:
        recent = [t for t in _submit_log.get(client, []) if now - t < 86400]
        if len(recent) >= SUBMITS_PER_DAY or sum(1 for t in recent if now - t < 3600) >= SUBMITS_PER_HOUR:
            _submit_log[client] = recent
            return False
        recent.append(now)
        _submit_log[client] = recent
        if len(_submit_log) > 5000:  # keep memory bounded
            for k in list(_submit_log)[:1000]:
                _submit_log.pop(k, None)
        return True


def _submit_refund(client: str) -> None:
    """Give back the submit slot taken by an attempt that failed only on the e-mail code."""
    with _submit_lock:
        recent = _submit_log.get(client)
        if recent:
            recent.pop()


def _why(msg: str) -> str:
    """A short, secret-free reason for the founder's diagnosis ("settings", "HTTP 401", ...)."""
    if "settings missing" in msg:
        return "settings_missing"
    m = re.search(r"HTTP (\d{3})", msg)
    if m:
        # The Postgres/PostgREST error code (e.g. 22P02, 23514, PGRST202) is not secret and says
        # exactly which rule failed; the message text itself may contain data, so it stays out.
        c = re.search(r'"code"\s*:\s*"([0-9A-Z]{5}|PGRST\d{3})"', msg)
        return ("supabase_http_" + m.group(1) + (" not_allowed" if "not allowed" in msg else "")
                + (" " + c.group(1) if c else ""))
    return msg.split(": ")[-1][:40]


def _ai_review_on() -> bool:
    return os.environ.get("AI_REVIEW_ENABLED", "") == "1"


def _review_in_background(app_id: str) -> None:
    def work():
        try:
            ai_review.run_review(app_id)
        except Exception:
            app.logger.exception("ai review failed for %s", app_id)
    threading.Thread(target=work, daemon=True).start()


def _num(v, lo=0, hi=10**8):
    if v in (None, ""):
        return None
    try:
        x = float(v)
    except (TypeError, ValueError):
        return None
    return x if lo <= x < hi else None


# matching-6.sql: evidence an applicant can show on request (same list, same order as the database).
CAN_SHOW_KEYS = ("id_doc", "income_proof", "household_proof", "medical", "debt_rent", "local_ref", "photos")
HELPER_RELATIONS = ("neighbour", "relative", "friend", "imam", "social_worker", "other")
CANNOT_APPLY_KEYS = ("very_old", "no_phone", "illness", "cannot_read", "other")


@app.route("/requests/submit", methods=["POST"])
def requests_submit():
    if not cheap_limiter.allow(client_address()) or not _submit_allowed(client_address()):
        return jsonify(error="Too many requests. Please try again later."), 429
    p = request.get_json(force=True, silent=True)
    if not isinstance(p, dict):
        return jsonify(error="bad_request"), 400
    # Bots: a filled hidden field, or five steps "filled" in a few seconds. They get an answer
    # that looks like success (so they do not retry or adapt) and nothing is stored.
    fill_ms = _num(p.get("fill_ms"), 0, 10**10)
    if str(p.get("website") or "").strip() or (fill_ms is not None and fill_ms < MIN_FILL_MS):
        app.logger.info("requests/submit: bot-like submission dropped")
        return jsonify(ref="AM-" + os.urandom(4).hex().upper(), reviewing=False)
    story = _CTRL.sub("", str(p.get("story") or "")).strip()
    if len(story) < MIN_STORY:
        return jsonify(error="story_too_short"), 400
    if len(story) > 3000:
        return jsonify(error="story_too_long"), 400
    links = _URL.findall(story)
    if len(links) > 3 or len(re.sub(r"\s+", " ", _URL.sub(" ", story)).strip()) < MIN_STORY:
        return jsonify(error="story_links"), 400
    email = str(p.get("email") or "").strip()[:160]
    if email and not _EMAIL.match(email):
        return jsonify(error="email_invalid"), 400
    # matching-7.sql: with EMAIL_VERIFY_ENABLED=1 a request that gives an e-mail needs the code
    # from /requests/code. Phone-only requests need none. A missing or wrong code does not count
    # against the sender's 3-a-day request limit (the database caps tries per code at 5).
    email_code = None
    if email and antifraud.email_verify_on():
        email_code = str(p.get("email_code") or "").strip()
        if not email_code:
            _submit_refund(client_address())
            return jsonify(error="email_code_required"), 400
        if not _CODE.match(email_code):
            _submit_refund(client_address())
            return jsonify(error="email_code_invalid"), 400
    city = _CTRL.sub("", str(p.get("city") or "")).strip()[:80]
    if len(city) < 2:
        return jsonify(error="city_required"), 400
    country = str(p.get("country") or "").strip()
    currency = str(p.get("currency") or "").strip()
    if not _ISO2.match(country) or not _ISO3.match(currency):
        return jsonify(error="country_and_currency_required"), 400
    def slugs(key):
        v = p.get(key) or []
        return [x for x in v if isinstance(x, str) and _SLUG.match(x)][:12] if isinstance(v, list) else []
    # The database wants a name of 2+ characters; a single letter used to fail the whole request.
    name = _CTRL.sub("", str(p.get("name") or "")).strip()[:120]
    payload = {
        "name": name if len(name) >= 2 else "", "email": email,
        "city": city, "country": country.upper(), "currency": currency.upper(),
        "members": _num(p.get("members"), 1, 31), "children": _num(p.get("children"), 0, 31),
        "income": _num(p.get("income")), "expenses": _num(p.get("expenses")),
        "categories": slugs("categories"), "needs": slugs("needs"),
        "months": _num(p.get("months"), 0, 601), "story": story,
        "show_first_name": bool(p.get("show_first_name")),
        "contact_consent": bool(p.get("contact_consent")),
        # matching-8.sql: optional "my story may be shared anonymously after help is given".
        "story_consent": p.get("story_consent") is True,
        "phone": re.sub(r"[^0-9+]", "", str(p.get("phone") or ""))[:20],
        "channel": str(p.get("channel") or "") if p.get("channel") in ("whatsapp", "telegram", "email") else None,
        "lang": str(p.get("lang") or "")[:2].lower() if re.match(r"^[a-z]{2}$", str(p.get("lang") or "")[:2]) else None,
        # What the applicant says they CAN show a giver on request (nothing is uploaded).
        "can_show": [k for k in CAN_SHOW_KEYS
                     if isinstance(p.get("can_show"), list) and k in p.get("can_show")],
    }
    # matching-9.sql: a request a helper sends for someone who cannot apply themselves. The helper's
    # e-mail/phone are the contact; "name" is the person's first name. The AI never sees either name.
    if p.get("on_behalf") is True:
        if not payload["email"] and len(re.sub(r"\D", "", payload["phone"])) < 7:
            return jsonify(error="helper_contact_required"), 400
        if p.get("beneficiary_agrees") is not True:
            return jsonify(error="beneficiary_agrees_required"), 400
        age = _num(p.get("beneficiary_age"), 0, 121)
        payload.update({
            "on_behalf": True, "beneficiary_agrees": True,
            "helper_name": _CTRL.sub("", str(p.get("helper_name") or "")).strip()[:120],
            "helper_relation": p.get("helper_relation") if p.get("helper_relation") in HELPER_RELATIONS else "other",
            "beneficiary_age": str(int(age)) if age is not None else None,
            "cannot_apply_reasons": [k for k in CANNOT_APPLY_KEYS
                                     if isinstance(p.get("cannot_apply_reasons"), list) and k in p.get("cannot_apply_reasons")],
        })
    for k in ("members", "children", "months"):
        if payload[k] is not None:
            payload[k] = int(payload[k])
    if email_code is not None:
        payload["email_verify"] = True
        payload["email_code"] = email_code
    # Same network / device check (matching-7.sql): only salted hashes, never the IP itself.
    net_hash, dev_hash = antifraud.origin_hashes(client_address(), request.headers.get("User-Agent", ""))
    if net_hash:
        payload["net_hash"], payload["dev_hash"] = net_hash, dev_hash
    try:
        rows = ai_review.svc_rpc("intake_request", {"p": payload})
    except ai_review.ReviewError as e:
        app.logger.error("requests/submit: %s", e)
        return jsonify(error="intake_unavailable", why=_why(str(e))), 503
    except Exception as e:
        app.logger.exception("requests/submit: unhandled")
        return jsonify(error="intake_unavailable", why=type(e).__name__), 503
    row = rows[0] if isinstance(rows, list) and rows and isinstance(rows[0], dict) else {}
    err = row.get("error")
    if err == "duplicate_contact":
        # One open request per person (matching-5.sql): only that request's number comes back.
        ref = str(row.get("ref") or "")
        # Only the last two digits are shown: whoever types someone else's e-mail or phone
        # must not learn that person's full reference number.
        masked = (ref[:9] + "••" + ref[-2:]) if _REF.match(ref) else None
        # The full number goes only to the e-mail stored in THAT request (once a day at most,
        # matching-9.sql), so its real owner can recover it; nothing about it is shown here.
        if _REF.match(ref):
            _remind_in_background("ref_remind_claim", {"p_ref": ref})
        return jsonify(error="duplicate_contact", ref=masked), 409
    if err == "helper_limit":
        return jsonify(error="helper_limit"), 409
    if err in ("helper_contact_required", "beneficiary_agrees_required"):
        return jsonify(error=err), 400
    if err == "daily_cap":
        return jsonify(error="intake_busy"), 503
    if err in ("email_code_required", "email_code_invalid"):
        _submit_refund(client_address())
        return jsonify(error=err), 400
    if err or not row.get("id"):
        app.logger.error("requests/submit: unexpected intake answer %r", err)
        return jsonify(error="intake_unavailable", why="unexpected_answer"), 503
    # matching-11.sql: the separate, optional "a short text about me may be shown on the public page".
    # The request itself is already saved; before part 13 is installed this simply does nothing.
    if p.get("public_consent") is True:
        try:
            ai_review.svc_rpc("set_public_consent", {"p_id": row["id"], "p_on": True})
        except Exception as e:  # noqa: BLE001 — never lose a request because of this
            app.logger.warning("requests/submit: public consent not saved: %s", str(e)[:120])
    if _ai_review_on():
        _review_in_background(row["id"])
    # A short receipt with the reference number (only to an e-mail the person typed in; failures are
    # logged and never block the answer). Applicants wrote that they could not tell if it went through.
    if payload.get("email") and row.get("ref") and os.environ.get("RESEND_API_KEY", "").strip():
        def _receipt(to=payload["email"], ref=row["ref"], lang=payload.get("lang") or "en"):
            try:
                antifraud.send_receipt(to, ref, lang)
            except Exception as e:  # noqa: BLE001
                app.logger.warning("requests/submit: receipt not sent: %s", str(e)[:120])
        threading.Thread(target=_receipt, daemon=True).start()
    return jsonify(ref=row.get("ref"), reviewing=_ai_review_on())


# E-mail confirmation code (matching-7.sql). Per sender: 5 codes in 15 minutes, 20 a day here;
# the database adds 3 / 10 per e-mail and 5 / 20 per network, and keeps only a salted hash.
CODE_LANGS = set(antifraud.TEXTS)


@app.route("/requests/code", methods=["POST"])
def requests_code():
    if not antifraud.email_verify_on():
        return jsonify(sent=False, reason="disabled")
    ip = client_address()
    if not cheap_limiter.allow(ip):
        return jsonify(error="Too many requests. Please try again later."), 429
    p = request.get_json(force=True, silent=True) or {}
    email = str(p.get("email") or "").strip()[:160]
    if not email or not _EMAIL.match(email) or _CTRL.search(email) or "," in email or ";" in email:
        return jsonify(error="email_invalid"), 400
    lang = str(p.get("lang") or "")[:2].lower()
    lang = lang if lang in CODE_LANGS else "en"
    if not antifraud.allow("ip:" + ip, 5, 20) or not antifraud.allow("em:" + email.lower(), 3, 10):
        return jsonify(error="too_many_codes"), 429
    code = antifraud.new_code()
    net_hash, _ = antifraud.origin_hashes(ip, request.headers.get("User-Agent", ""))
    try:
        res = ai_review.svc_rpc("amn_code_put", {"p_email": email, "p_code": code, "p_ip": net_hash})
    except ai_review.ReviewError as e:
        app.logger.error("requests/code: %s", e)
        return jsonify(error="code_unavailable", why=_why(str(e))), 503
    if res == "email_invalid":
        return jsonify(error="email_invalid"), 400
    if res == "rate_limited":
        return jsonify(error="too_many_codes"), 429
    if res != "ok":
        app.logger.error("requests/code: unexpected answer %r", res)
        return jsonify(error="code_unavailable", why="unexpected_answer"), 503
    try:
        antifraud.send_code(email, code, lang)
    except antifraud.MailError as e:
        app.logger.error("requests/code: %s", e)
        return jsonify(error="mail_unavailable"), 502
    return jsonify(sent=True)


# Status check for applicants (matching-8.sql, amnetwork.io/status/). The answer is one word —
# received / read / listed / offer / connected / closed — or not_found, the same for a wrong
# number and a wrong e-mail/phone. Per sender: 10 checks in 15 minutes, 40 a day; the database
# adds 10 tries per reference number an hour. Every answer takes at least STATUS_MIN_S, so the
# timing does not tell a real number from a made-up one.
STATUS_STAGES = ("received", "read", "listed", "offer", "connected", "closed")
STATUS_MIN_S = 0.35
_REF_ANY = re.compile(r"^AMN-\d{4}-\d{1,8}$", re.I)


@app.route("/requests/status", methods=["POST"])
def requests_status():
    started = _time.monotonic()

    def answer(body, code=200):
        wait = STATUS_MIN_S - (_time.monotonic() - started)
        if wait > 0:
            _time.sleep(wait)
        return jsonify(body), code

    ip = client_address()
    if not cheap_limiter.allow(ip) or not antifraud.allow("status:" + ip, 10, 40):
        return answer({"error": "too_many"}, 429)
    p = request.get_json(force=True, silent=True) or {}
    ref = _CTRL.sub("", str(p.get("ref") or "")).strip().upper()[:20]
    contact = _CTRL.sub("", str(p.get("contact") or "")).strip()[:160]
    if not _REF_ANY.match(ref) or len(contact) < 5:
        return answer({"stage": "not_found"})
    try:
        res = ai_review.svc_rpc("request_status", {"p_ref": ref, "p_contact": contact})
    except ai_review.ReviewError as e:
        app.logger.error("requests/status: %s", e)
        return answer({"error": "status_unavailable", "why": _why(str(e))}, 503)
    except Exception as e:
        app.logger.exception("requests/status: unhandled")
        return answer({"error": "status_unavailable", "why": type(e).__name__}, 503)
    if res == "rate_limited":
        return answer({"error": "too_many"}, 429)
    return answer({"stage": res if res in STATUS_STAGES else "not_found"})


# ── "Show me on the public page" from /status/ (matching-11.sql): ask, allow or take back ──
@app.route("/requests/public", methods=["POST"])
def requests_public():
    started = _time.monotonic()

    def answer(body, code=200):
        wait = STATUS_MIN_S - (_time.monotonic() - started)
        if wait > 0:
            _time.sleep(wait)
        return jsonify(body), code

    ip = client_address()
    if not cheap_limiter.allow(ip) or not antifraud.allow("status:" + ip, 10, 40):
        return answer({"error": "too_many"}, 429)
    p = request.get_json(force=True, silent=True) or {}
    ref = _CTRL.sub("", str(p.get("ref") or "")).strip().upper()[:20]
    contact = _CTRL.sub("", str(p.get("contact") or "")).strip()[:160]
    on = p.get("on")
    if not _REF_ANY.match(ref) or len(contact) < 5 or on not in (None, True, False):
        return answer({"state": "not_found"})
    try:
        res = ai_review.svc_rpc("request_public", {"p_ref": ref, "p_contact": contact, "p_on": on})
    except Exception as e:  # noqa: BLE001 — also the answer while part 13 is not installed
        app.logger.error("requests/public: %s", str(e)[:160])
        return answer({"error": "unavailable"}, 503)
    if res == "rate_limited":
        return answer({"error": "too_many"}, 429)
    return answer({"state": res if res in ("on", "off", "closed") else "not_found"})


@app.route("/requests/public-translate", methods=["POST"])
def requests_public_translate():
    """Admin only: put the short public text into the other languages, once."""
    if not _ai_review_on():
        return jsonify(error="AI review is disabled on this deployment."), 410
    if not cheap_limiter.allow(client_address()):
        return jsonify(error="Too many requests."), 429
    auth = request.headers.get("Authorization", "")
    jwt = auth[7:].strip() if auth.lower().startswith("bearer ") else ""
    app_id = str((request.get_json(force=True, silent=True) or {}).get("id") or "")
    if not jwt or not re.match(r"^[0-9a-f-]{36}$", app_id):
        return jsonify(error="bad request"), 400
    try:
        if ai_review.rpc("is_admin", {}, user_jwt=jwt) is not True:
            return jsonify(error="forbidden"), 403
        langs = ai_review.run_public_translate(app_id)
    except ai_review.ReviewError as e:
        app.logger.error("requests/public-translate: %s", e)
        return jsonify(error="daily_cap" if "daily cap" in str(e) else "translate_unavailable"), 502
    except Exception:
        app.logger.exception("requests/public-translate: unhandled")
        return jsonify(error="translate_unavailable"), 502
    return jsonify(langs=langs)


# ── Reference reminders (matching-9.sql) ──
# The number(s) always go to the e-mail stored in the request, never to an address typed on a page;
# the database allows one reminder per request a day and 3 lookups per address a day.
def _remind_in_background(fn: str, args: dict) -> None:
    if not os.environ.get("RESEND_API_KEY", "").strip():
        return

    def work():
        try:
            res = ai_review.svc_rpc(fn, args)
            if isinstance(res, dict) and res.get("email") and isinstance(res.get("refs"), list) and res["refs"]:
                antifraud.send_reminder(res["email"], res["refs"], str(res.get("lang") or "en"))
        except Exception as e:  # noqa: BLE001 — logged, never shown
            app.logger.warning("reference reminder not sent: %s", str(e)[:160])
    threading.Thread(target=work, daemon=True).start()


@app.route("/requests/remind", methods=["POST"])
def requests_remind():
    """ "Forgot your reference?" on /status/. The answer is the same whether a request exists or not."""
    started = _time.monotonic()
    ip = client_address()
    if not cheap_limiter.allow(ip) or not antifraud.allow("remind:" + ip, 3, 10):
        return jsonify(error="too_many"), 429
    p = request.get_json(force=True, silent=True) or {}
    email = str(p.get("email") or "").strip()[:160]
    if not email or not _EMAIL.match(email) or _CTRL.search(email) or "," in email or ";" in email:
        return jsonify(error="email_invalid"), 400
    if not os.environ.get("RESEND_API_KEY", "").strip():
        return jsonify(error="unavailable"), 503
    _remind_in_background("ref_remind_by_email", {"p_email": email})
    wait = STATUS_MIN_S - (_time.monotonic() - started)
    if wait > 0:
        _time.sleep(wait)
    return jsonify(ok=True)


# ── Letters to applicants when the admin acts (matching-9.sql, founder 14 Dec 2026) ──
# The cabinet calls this with the admin's own login. We check is_admin() with that login, then the
# database (shared secret) gives the applicant's e-mail, language and number for that one request —
# only when the request really is in that state and no letter of that kind was ever sent for it.
NOTIFY_MAX_IDS = 200
_UUID = re.compile(r"^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$")
NOTIFY_GAP_S = 0.6   # Resend allows about 2 e-mails a second


def _notify_one(app_id: str, kind: str, reason: str | None) -> str:
    """'sent', a reason it was skipped (no_email, already, state, not_found), or 'failed'."""
    claim = ai_review.svc_rpc("notify_claim", {"p_id": app_id, "p_kind": kind, "p_reason": reason})
    if not isinstance(claim, dict):
        return "failed"
    if claim.get("skip"):
        return str(claim["skip"])[:20]
    try:
        antifraud.send_notice(str(claim["email"]), kind, str(claim["ref"]), str(claim.get("lang") or "en"),
                              claim.get("reason"))
    except Exception as e:  # noqa: BLE001
        app.logger.warning("admin/notify: %s not sent: %s", kind, str(e)[:160])
        try:
            ai_review.svc_rpc("notify_done", {"p_id": app_id, "p_kind": kind, "p_ok": False})
        except Exception:  # noqa: BLE001
            pass
        return "failed"
    ai_review.svc_rpc("notify_done", {"p_id": app_id, "p_kind": kind, "p_ok": True})
    return "sent"


@app.route("/admin/notify", methods=["POST"])
def admin_notify():
    ip = client_address()
    if not cheap_limiter.allow(ip) or not antifraud.allow("notify:" + ip, 30, 200):
        return jsonify(error="too_many"), 429
    auth = request.headers.get("Authorization", "")
    jwt = auth[7:].strip() if auth.lower().startswith("bearer ") else ""
    p = request.get_json(force=True, silent=True) or {}
    kind = str(p.get("kind") or "")
    ids = p.get("ids") if isinstance(p.get("ids"), list) else [p.get("id")]
    ids = list(dict.fromkeys(str(x).lower() for x in ids if isinstance(x, str)))
    if not jwt or kind not in antifraud.NOTICE_KINDS or not ids or len(ids) > NOTIFY_MAX_IDS \
            or not all(_UUID.match(x) for x in ids):
        return jsonify(error="bad_request"), 400
    reason = (_CTRL.sub("", str(p.get("reason") or "")).strip()[:300] or None) if kind == "rejected" else None
    try:
        if ai_review.rpc("is_admin", {}, user_jwt=jwt) is not True:
            return jsonify(error="forbidden"), 403
    except ai_review.ReviewError as e:
        app.logger.error("admin/notify: %s", e)
        return jsonify(error="unavailable", why=_why(str(e))), 503
    if not os.environ.get("RESEND_API_KEY", "").strip():
        return jsonify(error="mail_off"), 503
    if len(ids) == 1:   # one request card: answer what happened
        try:
            res = _notify_one(ids[0], kind, reason)
        except ai_review.ReviewError as e:
            app.logger.error("admin/notify: %s", e)
            return jsonify(error="unavailable", why=_why(str(e))), 503
        return jsonify(result=res)

    def work(ids=ids):
        n = {}
        for i in ids:
            try:
                r = _notify_one(i, kind, reason)
            except Exception as e:  # noqa: BLE001
                app.logger.warning("admin/notify: %s", str(e)[:160])
                r = "failed"
            n[r] = n.get(r, 0) + 1
            if r == "sent":
                _time.sleep(NOTIFY_GAP_S)
        app.logger.info("admin/notify %s: %s", kind, n)
    threading.Thread(target=work, daemon=True).start()
    return jsonify(queued=len(ids))


@app.route("/requests/review", methods=["POST"])
def requests_review():
    if not _ai_review_on():
        return jsonify(error="AI review is disabled on this deployment."), 410
    if not cheap_limiter.allow(client_address()):
        return jsonify(error="Too many requests."), 429
    auth = request.headers.get("Authorization", "")
    jwt = auth[7:].strip() if auth.lower().startswith("bearer ") else ""
    p = request.get_json(force=True, silent=True) or {}
    app_id = str(p.get("id") or "")
    if not jwt or not re.match(r"^[0-9a-f-]{36}$", app_id):
        return jsonify(error="bad request"), 400
    try:
        if ai_review.rpc("can_review", {"p_id": app_id}, user_jwt=jwt) is not True:
            return jsonify(error="forbidden"), 403
        force = bool(p.get("force")) and ai_review.rpc("is_admin", {}, user_jwt=jwt) is True
        result = ai_review.run_review(app_id, force=force)
    except ai_review.ReviewError as e:
        msg = str(e)
        app.logger.error("requests/review: %s", msg)
        if "daily cap" in msg:
            return jsonify(error="daily_cap"), 429
        return jsonify(error="review_unavailable"), 502
    except Exception:
        app.logger.exception("requests/review: unhandled")
        return jsonify(error="review_unavailable"), 502
    return jsonify(review=result, skipped=result is None)


@app.route("/requests/translate", methods=["POST"])
def requests_translate():
    """Translate a request's (masked) story for the admin or an approved giver; cached per language."""
    if not _ai_review_on():
        return jsonify(error="AI review is disabled on this deployment."), 410
    if not cheap_limiter.allow(client_address()):
        return jsonify(error="Too many requests."), 429
    auth = request.headers.get("Authorization", "")
    jwt = auth[7:].strip() if auth.lower().startswith("bearer ") else ""
    p = request.get_json(force=True, silent=True) or {}
    app_id, lang = str(p.get("id") or ""), str(p.get("lang") or "")
    if not jwt or not re.match(r"^[0-9a-f-]{36}$", app_id) or lang not in ai_review.LANG_NAMES:
        return jsonify(error="bad request"), 400
    try:
        if ai_review.rpc("may_translate", {"p_id": app_id}, user_jwt=jwt) is not True:
            return jsonify(error="forbidden"), 403
        text = ai_review.run_translate(app_id, lang)
    except ai_review.ReviewError as e:
        app.logger.error("requests/translate: %s", e)
        return jsonify(error="daily_cap" if "daily cap" in str(e) else "translate_unavailable"), 502
    except Exception:
        app.logger.exception("requests/translate: unhandled")
        return jsonify(error="translate_unavailable"), 502
    return jsonify(text=text)


@app.route("/push/public-key", methods=["GET"])
def push_public_key():
    key = os.environ.get("VAPID_PUBLIC_KEY", "")
    if not key:
        return jsonify({"error": "push not configured"}), 503
    return jsonify({"publicKey": key})


@app.route("/push/subscribe", methods=["POST"])
def push_subscribe():
    if not cheap_limiter.allow(client_address()):
        return jsonify(error="Too many requests. Please try again shortly."), 429
    p = request.get_json(force=True, silent=True) or {}

    subscription = p.get("subscription")
    if not isinstance(subscription, dict) or not isinstance(subscription.get("endpoint"), str):
        return jsonify({"error": "invalid subscription"}), 400
    if len(json.dumps(subscription)) > MAX_SUBSCRIPTION_BYTES:
        return jsonify({"error": "subscription too large"}), 400
    # Only ever talk to a real push service, never an arbitrary URL we are
    # handed — this endpoint would otherwise make the server fetch anything.
    if not is_push_endpoint(subscription["endpoint"]):
        return jsonify({"error": "invalid endpoint"}), 400

    kinds = p.get("kinds")
    if not isinstance(kinds, list) or not set(kinds) & PUSH_KINDS:
        return jsonify({"error": f"kinds must include one of {sorted(PUSH_KINDS)}"}), 400

    offset = p.get("utcOffsetMinutes")
    if not isinstance(offset, int) or not -14 * 60 <= offset <= 14 * 60:
        return jsonify({"error": "invalid utcOffsetMinutes"}), 400

    lang = p.get("lang") if isinstance(p.get("lang"), str) else "en"

    # Optional: the next ~30 local Isha times for the bedtime reminder. Sent
    # on opt-in and again whenever the page refreshes its prayer times.
    bedtime = None
    if "bedtime" in kinds and p.get("bedtime") is not None:
        try:
            bedtime = parse_bedtime(p.get("bedtime"))
        except ValueError as e:
            return jsonify({"error": str(e)}), 400

    try:
        push_store.save(subscription, kinds, offset, lang[:5])
        stored = push_store.set_bedtime(subscription["endpoint"], bedtime) if bedtime is not None else None
    except (ValueError, sqlite3.Error) as e:
        app.logger.warning("push/subscribe rejected: %s", e)
        return jsonify({"error": "could not save subscription"}), 400
    out = {"ok": True}
    if stored is not None:
        out["bedtime"] = stored
    return jsonify(out)


@app.route("/push/unsubscribe", methods=["POST"])
def push_unsubscribe():
    if not cheap_limiter.allow(client_address()):
        return jsonify(error="Too many requests. Please try again shortly."), 429
    p = request.get_json(force=True, silent=True) or {}
    endpoint = p.get("endpoint")
    if not isinstance(endpoint, str) or not endpoint:
        return jsonify({"error": "missing endpoint"}), 400
    try:
        push_store.delete(endpoint)
    except sqlite3.Error:
        return jsonify({"error": "could not remove subscription"}), 500
    return jsonify({"ok": True})


@app.route("/push/dispatch", methods=["POST"])
def push_dispatch():
    expected = os.environ.get("PUSH_DISPATCH_TOKEN")
    if not expected:
        return jsonify({"error": "dispatch not configured"}), 503
    # hmac.compare_digest: constant-time, so the token can't be guessed by
    # timing the response.
    import hmac
    provided = request.headers.get("X-Dispatch-Token", "")
    if not hmac.compare_digest(provided.encode("utf-8", "replace"), expected.encode("utf-8")):
        return jsonify({"error": "forbidden"}), 403

    hour = int(os.environ.get("JUMUA_LOCAL_HOUR", "10"))  # local time on Friday
    try:
        due = push_store.due("jumua", local_hour=hour, weekday=4)  # 4 = Friday
    except sqlite3.Error:
        return jsonify({"error": "store unavailable"}), 503

    sent, dropped, failed = [], 0, 0
    for row in due:
        try:
            ok, status = push_send.send(row["subscription"], push_send.build_payload("jumua", row["lang"]))
        except RuntimeError as e:
            app.logger.error("push/dispatch: %s", e)
            return jsonify({"error": "push not configured"}), 503
        except Exception:
            app.logger.exception("push/dispatch: send failed")
            failed += 1
            continue
        if ok:
            sent.append(row["endpoint"])
        elif status in (404, 410):
            # The browser dropped this subscription; stop trying forever.
            push_store.delete(row["endpoint"])
            dropped += 1
        else:
            failed += 1
    push_store.mark_sent(sent)

    # Bedtime: each device's own "Isha + N min" times, sent once each, and
    # skipped (never sent late) once more than an hour has passed.
    try:
        due_bt = push_store.due_bedtime()
    except sqlite3.Error:
        due_bt = []
    bt_sent, bt_dropped, bt_failed = [], 0, 0
    for row in due_bt:
        try:
            ok, status = push_send.send(row["subscription"], push_send.build_payload("bedtime", row["lang"]))
        except RuntimeError as e:
            app.logger.error("push/dispatch: %s", e)
            return jsonify({"error": "push not configured"}), 503
        except Exception:
            app.logger.exception("push/dispatch: bedtime send failed")
            bt_failed += 1
            continue
        if ok:
            bt_sent.append(row["endpoint"])
        elif status in (404, 410):
            push_store.delete(row["endpoint"])
            bt_dropped += 1
        else:
            bt_failed += 1
    try:
        push_store.mark_bedtime_sent(bt_sent)
    except sqlite3.Error:
        app.logger.exception("push/dispatch: could not mark bedtime sent")
    return jsonify({"considered": len(due), "sent": len(sent), "dropped": dropped, "failed": failed,
                    "bedtime": {"considered": len(due_bt), "sent": len(bt_sent),
                                "dropped": bt_dropped, "failed": bt_failed}})


if __name__ == "__main__":
    # threaded=True: the Anthropic call in /chat (with web search) can take many
    # seconds; without this, Werkzeug's dev server is single-threaded and one
    # slow /chat request blocks every other visitor's /score, /chat, /health.
    app.run(host="0.0.0.0", port=8000, debug=False, threaded=True)
