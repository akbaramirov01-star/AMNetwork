"""Requests for help: intake + AI review routes, with Supabase and Claude mocked.
Run: python test_review.py"""
import os, time, re, json
os.environ["AI_REVIEW_ENABLED"] = "1"
import api, review

calls = []
def fake_svc(fn, args):
    calls.append((fn, args))
    if fn == "intake_request":
        return [{"id": "11111111-2222-3333-4444-555555555555", "ref": "AMN-2026-0007"}]
    if fn == "claim_review":
        return {"story": "x", "country": "EG"}
    return None
def fake_rpc(fn, args, user_jwt=None):
    if fn == "can_review":
        return user_jwt == "good"
    if fn == "is_admin":
        return False
    return fake_svc(fn, args)
review.svc_rpc = fake_svc
review.rpc = fake_rpc
_real_review_request = review.review_request
review.review_request = lambda data: {"category": "gharimin"}

c = api.app.test_client()
base = {"city": "Alexandria", "country": "EG", "currency": "EGP", "story": "s" * 80,
        "categories": ["debt", "<script>"], "members": "4", "lang": "ar"}

r = c.post("/requests/submit", json={**base, "story": "too short"})
assert r.status_code == 400 and r.json["error"] == "story_too_short", r.json
r = c.post("/requests/submit", json={**base, "currency": ""})
assert r.status_code == 400, r.json
r = c.post("/requests/submit", json=base)
assert r.status_code == 200 and r.json["ref"] == "AMN-2026-0007", r.json
intake = [a for f, a in calls if f == "intake_request"][0]["p"]
assert intake["categories"] == ["debt"] and intake["members"] == 4 and intake["country"] == "EG", intake
time.sleep(0.3)
assert ("save_review", {"p_id": "11111111-2222-3333-4444-555555555555",
        "p_review": {"category": "gharimin"}, "p_ok": True}) in calls, calls
# 3 submissions per hour per client (the 2 rejected ones above did not count toward it? they did not reach the limiter twice)
codes = [c.post("/requests/submit", json=base).status_code for _ in range(4)]
assert 429 in codes, codes

# ── one open request per person (matching-5.sql) and bot filters ──
def fresh():
    api._submit_log.clear()
intake_answer = {"row": None}
_orig_fake = review.svc_rpc
def fake_svc2(fn, args):
    if fn == "intake_request" and intake_answer["row"] is not None:
        calls.append((fn, args))
        return intake_answer["row"]
    return _orig_fake(fn, args)
review.svc_rpc = fake_svc2

fresh(); intake_answer["row"] = [{"id": None, "ref": "AMN-2026-0042", "error": "duplicate_contact"}]
r = c.post("/requests/submit", json=base)
assert r.status_code == 409 and r.json == {"error": "duplicate_contact", "ref": "AMN-2026-••42"}, r.json
fresh(); intake_answer["row"] = [{"id": None, "ref": "<script>", "error": "duplicate_contact"}]
r = c.post("/requests/submit", json=base)
assert r.status_code == 409 and r.json["ref"] is None, r.json
fresh(); intake_answer["row"] = [{"id": None, "ref": None, "error": "daily_cap"}]
r = c.post("/requests/submit", json=base)
assert r.status_code == 503 and r.json["error"] == "intake_busy", r.json
fresh(); intake_answer["row"] = []          # odd answer → 503, never 500
r = c.post("/requests/submit", json=base)
assert r.status_code == 503, r.json
fresh(); intake_answer["row"] = None
def boom(fn, args):
    raise review.ReviewError("intake_request: HTTP 500: x")
review.svc_rpc = boom
r = c.post("/requests/submit", json=base)
assert r.status_code == 503 and r.json["error"] == "intake_unavailable", r.json
review.svc_rpc = fake_svc2

# bots: honeypot or too fast → looks like success, nothing reaches the database
n_before = len([1 for f, _ in calls if f == "intake_request"])
fresh(); r = c.post("/requests/submit", json={**base, "website": "http://spam"})
assert r.status_code == 200 and r.json["ref"].startswith("AM-"), r.json
fresh(); r = c.post("/requests/submit", json={**base, "fill_ms": 3000})
assert r.status_code == 200 and r.json["ref"].startswith("AM-"), r.json
assert len([1 for f, _ in calls if f == "intake_request"]) == n_before
fresh(); r = c.post("/requests/submit", json={**base, "fill_ms": 90000})
assert r.status_code == 200 and r.json["ref"] == "AMN-2026-0007", r.json
# link-only stories, bad e-mail, non-object body
fresh(); r = c.post("/requests/submit", json={**base, "story": "https://spam.example/aaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaa https://spam.example/bbbbbbbbbbbbbbbbbbbbbbbbbbbbb"})
assert r.status_code == 400 and r.json["error"] == "story_links", r.json
fresh(); r = c.post("/requests/submit", json={**base, "story": "s" * 80 + " a.com b.com c.com d.com"})
assert r.status_code == 400 and r.json["error"] == "story_links", r.json
fresh(); r = c.post("/requests/submit", json={**base, "email": "not an email"})
assert r.status_code == 400 and r.json["error"] == "email_invalid", r.json
fresh(); r = c.post("/requests/submit", json=["x"])
assert r.status_code == 400, r.json
fresh(); r = c.post("/requests/submit", data="{{{", content_type="application/json")
assert r.status_code in (400, 415), r.status_code
# control characters are removed from name and city
fresh(); r = c.post("/requests/submit", json={**base, "name": "Ali\x00\x07 K", "email": " a@b.co "})
last = [a for f, a in calls if f == "intake_request"][-1]["p"]
assert last["name"] == "Ali K" and last["email"] == "a@b.co", last
# can_show: only known evidence keys reach the database, in a fixed order, never duplicated
fresh(); r = c.post("/requests/submit", json={**base, "can_show": ["photos", "<x>", "id_doc", "id_doc", 5]})
last = [a for f, a in calls if f == "intake_request"][-1]["p"]
assert last["can_show"] == ["id_doc", "photos"], last
fresh(); r = c.post("/requests/submit", json={**base, "can_show": "id_doc"})
last = [a for f, a in calls if f == "intake_request"][-1]["p"]
assert last["can_show"] == [], last
# a one-letter name is stored as anonymous instead of failing the database rule (2+ characters)
fresh(); r = c.post("/requests/submit", json={**base, "name": "A"})
last = [a for f, a in calls if f == "intake_request"][-1]["p"]
assert r.status_code == 200 and last["name"] == "", (r.json, last)
# per-client daily cap even when spread over hours
fresh()
api._submit_log["127.0.0.1"] = [time.time() - 7200 - i for i in range(api.SUBMITS_PER_DAY)]
r = c.post("/requests/submit", json=base)
assert r.status_code == 429, r.json
fresh()

app_id = "11111111-2222-3333-4444-555555555555"
assert c.post("/requests/review", json={"id": app_id}).status_code == 400
assert c.post("/requests/review", json={"id": app_id}, headers={"Authorization": "Bearer bad"}).status_code == 403
r = c.post("/requests/review", json={"id": app_id}, headers={"Authorization": "Bearer good"})
assert r.status_code == 200 and r.json["review"] == {"category": "gharimin"}, r.json

review.run_translate = lambda app_id, lang: "перевод"
r = c.post("/requests/translate", json={"id": app_id, "lang": "ru"}, headers={"Authorization": "Bearer good"})
assert r.status_code == 403, r.json   # may_translate is not mocked → None → forbidden
_old = review.rpc
review.rpc = lambda fn, args, user_jwt=None: True if fn == "may_translate" else _old(fn, args, user_jwt)
r = c.post("/requests/translate", json={"id": app_id, "lang": "ru"}, headers={"Authorization": "Bearer good"})
assert r.status_code == 200 and r.json["text"] == "перевод", r.json
assert c.post("/requests/translate", json={"id": app_id, "lang": "xx"}, headers={"Authorization": "Bearer good"}).status_code == 400

# ══ anti-fraud (matching-7.sql): e-mail code, network/device hashes, similar-text red flag ══
import antifraud, hashlib, hmac as _hmac
fresh(); antifraud.reset_limits()
for k in ("EMAIL_VERIFY_ENABLED", "RESEND_API_KEY", "FRAUD_SALT", "AMN_SVC_SECRET", "TRUSTED_PROXY_HOPS"):
    os.environ.pop(k, None)
os.environ["AI_REVIEW_ENABLED"] = ""          # no background review threads below

# flag off: /requests/code says so, /requests/submit works as before (no code needed)
r = c.post("/requests/code", json={"email": "a@b.co", "lang": "ru"})
assert r.status_code == 200 and r.json == {"sent": False, "reason": "disabled"}, r.json
os.environ["EMAIL_VERIFY_ENABLED"] = "1"      # still off without a Resend key
r = c.post("/requests/code", json={"email": "a@b.co"})
assert r.json == {"sent": False, "reason": "disabled"}, r.json
fresh(); r = c.post("/requests/submit", json={**base, "email": "a@b.co"})
assert r.status_code == 200, r.json
last = [a for f, a in calls if f == "intake_request"][-1]["p"]
assert "email_code" not in last and "email_verify" not in last and "net_hash" not in last, last

# flag on
os.environ["RESEND_API_KEY"] = "re_test_key"
sent_mail, code_rpc = [], {"answer": "ok"}
def fake_svc3(fn, args):
    calls.append((fn, args))
    if fn == "amn_code_put":
        return code_rpc["answer"]
    return fake_svc2(fn, args)
review.svc_rpc = fake_svc3
class FakeResp:
    def __init__(self, status, text=""):
        self.status_code, self.text = status, text
resend = {"status": 200}
def fake_post(url, json=None, headers=None, timeout=None):
    sent_mail.append((url, json, headers))
    return FakeResp(resend["status"], '{"message":"domain not verified"}')
antifraud.requests.post = fake_post

r = c.post("/requests/code", json={"email": "not an email"})
assert r.status_code == 400 and r.json["error"] == "email_invalid", r.json
r = c.post("/requests/code", json={"email": "a@b.co,c@d.co"})
assert r.status_code == 400 and r.json["error"] == "email_invalid", r.json
r = c.post("/requests/code", json={"email": "Ali@Example.com", "lang": "tj"},
           headers={"User-Agent": "UA-1"})
assert r.status_code == 200 and r.json == {"sent": True}, r.json
put = [a for f, a in calls if f == "amn_code_put"][-1]
assert put["p_email"] == "Ali@Example.com" and re.fullmatch(r"\d{6}", put["p_code"]), put
assert put["p_ip"] is None    # no FRAUD_SALT and no AMN_SVC_SECRET → no hash at all, never the raw IP
url, body, hdr = sent_mail[-1]
assert url == "https://api.resend.com/emails" and hdr["Authorization"] == "Bearer re_test_key", (url, hdr)
assert body["from"] == "AM Network <no-reply@amnetwork.io>" and body["to"] == ["Ali@Example.com"], body
assert put["p_code"] in body["text"] and put["p_code"] in body["html"] and put["p_code"] in body["subject"], body
assert "Рамз" in body["subject"] and "пул" in body["text"], body           # Tajik text, "never asks for money"
assert "127.0.0.1" not in json.dumps(body), body
for lang, (subj, *_rest) in antifraud.TEXTS.items():   # all 10 languages, each mentions money/никогда etc.
    m = antifraud.code_email("123456", lang)
    assert "123456" in m["subject"] and "123456" in m["text"] and len(_rest) == 4, lang
assert set(antifraud.TEXTS) == {"en", "ru", "tj", "ar", "id", "tr", "zh", "ms", "fr", "de"}
assert 'dir="rtl"' in antifraud.code_email("123456", "ar")["html"]
os.environ["MAIL_FROM"] = "AM Network <codes@amnetwork.io>"
antifraud.reset_limits()
r = c.post("/requests/code", json={"email": "b@b.co", "lang": "xx"})
assert r.status_code == 200 and sent_mail[-1][1]["from"] == "AM Network <codes@amnetwork.io>", r.json
assert sent_mail[-1][1]["subject"].startswith("Your AM Network code"), sent_mail[-1][1]
os.environ.pop("MAIL_FROM")
# per e-mail: 3 in 15 minutes here (the database also counts)
antifraud.reset_limits()
codes = [c.post("/requests/code", json={"email": "same@b.co"}).status_code for _ in range(4)]
assert codes == [200, 200, 200, 429], codes
# per sender: 5 in 15 minutes whatever the e-mail
antifraud.reset_limits()
codes = [c.post("/requests/code", json={"email": f"p{i}@b.co"}).status_code for i in range(6)]
assert codes == [200] * 5 + [429], codes
# database answers
antifraud.reset_limits(); code_rpc["answer"] = "rate_limited"
r = c.post("/requests/code", json={"email": "c@b.co"})
assert r.status_code == 429, r.json
code_rpc["answer"] = "email_invalid"
r = c.post("/requests/code", json={"email": "c@b.co"})
assert r.status_code == 400 and r.json["error"] == "email_invalid", r.json
code_rpc["answer"] = "ok"
# Resend refuses → 502, no secret in the answer
resend["status"] = 403
r = c.post("/requests/code", json={"email": "d@b.co"})
assert r.status_code == 502 and r.json == {"error": "mail_unavailable"}, r.json
resend["status"] = 200
# Supabase down → 503
def boom2(fn, args):
    raise review.ReviewError("amn_code_put: HTTP 404: x")
review.svc_rpc = boom2
r = c.post("/requests/code", json={"email": "e@b.co"})
assert r.status_code == 503 and r.json["error"] == "code_unavailable", r.json
review.svc_rpc = fake_svc3

# submit with the flag on
fresh(); r = c.post("/requests/submit", json={**base, "email": "a@b.co"})
assert r.status_code == 400 and r.json == {"error": "email_code_required"}, r.json
fresh(); r = c.post("/requests/submit", json={**base, "email": "a@b.co", "email_code": "12ab56"})
assert r.status_code == 400 and r.json == {"error": "email_code_invalid"}, r.json
assert api._submit_log.get("127.0.0.1") == [], api._submit_log     # a missing/wrong code costs no slot
fresh(); intake_answer["row"] = [{"id": None, "ref": None, "error": "email_code_invalid"}]
r = c.post("/requests/submit", json={**base, "email": "a@b.co", "email_code": "123456"})
assert r.status_code == 400 and r.json == {"error": "email_code_invalid"}, r.json
assert api._submit_log.get("127.0.0.1") == [], api._submit_log
fresh(); intake_answer["row"] = None
r = c.post("/requests/submit", json={**base, "email": "a@b.co", "email_code": " 123456 "})
assert r.status_code == 200 and r.json["ref"] == "AMN-2026-0007", r.json
last = [a for f, a in calls if f == "intake_request"][-1]["p"]
assert last["email_verify"] is True and last["email_code"] == "123456", last
# phone only: no code needed
fresh(); r = c.post("/requests/submit", json={**base, "phone": "+992 93 123 45 67"})
assert r.status_code == 200, r.json
last = [a for f, a in calls if f == "intake_request"][-1]["p"]
assert "email_code" not in last, last
# duplicate contact still answered with the flag on
fresh(); intake_answer["row"] = [{"id": None, "ref": "AMN-2026-0042", "error": "duplicate_contact"}]
r = c.post("/requests/submit", json={**base, "email": "a@b.co", "email_code": "123456"})
assert r.status_code == 409 and r.json["ref"] == "AMN-2026-••42", r.json
intake_answer["row"] = None

# network / device hashes: salted, never the raw IP; respects TRUSTED_PROXY_HOPS like client_address()
os.environ["FRAUD_SALT"] = "salt-for-tests"
os.environ.pop("EMAIL_VERIFY_ENABLED")
def submit_from(remote, xff=None, ua="UA-1"):
    fresh()
    h = {"User-Agent": ua}
    if xff:
        h["X-Forwarded-For"] = xff
    c.post("/requests/submit", json=base, headers=h, environ_base={"REMOTE_ADDR": remote})
    return [a for f, a in calls if f == "intake_request"][-1]["p"]
p1 = submit_from("203.0.113.5")
exp = _hmac.new(b"salt-for-tests", b"net:203.0.113.5", hashlib.sha256).hexdigest()
assert p1["net_hash"] == exp and re.fullmatch(r"[0-9a-f]{64}", p1["dev_hash"]), p1
assert "203.0.113.5" not in json.dumps(p1), p1
p2 = submit_from("203.0.113.5", ua="UA-2")
assert p2["net_hash"] == p1["net_hash"] and p2["dev_hash"] != p1["dev_hash"], (p1, p2)
p3 = submit_from("10.0.0.1", xff="198.51.100.7")          # hops=0: X-Forwarded-For is ignored
assert p3["net_hash"] == _hmac.new(b"salt-for-tests", b"net:10.0.0.1", hashlib.sha256).hexdigest()
os.environ["TRUSTED_PROXY_HOPS"] = "1"
p4 = submit_from("10.0.0.1", xff="1.2.3.4, 198.51.100.7")  # behind Render: the hop the proxy wrote
assert p4["net_hash"] == _hmac.new(b"salt-for-tests", b"net:198.51.100.7", hashlib.sha256).hexdigest()
os.environ.pop("TRUSTED_PROXY_HOPS")
# IPv6: one /64 = one network
a6 = antifraud.origin_hashes("2001:db8:1:2::1", "x")[0]
assert a6 == antifraud.origin_hashes("2001:db8:1:2:ffff::9", "x")[0] != antifraud.origin_hashes("2001:db8:1:3::1", "x")[0]
# no FRAUD_SALT: derived from AMN_SVC_SECRET (and different from it)
os.environ.pop("FRAUD_SALT"); os.environ["AMN_SVC_SECRET"] = "s" * 32
n1 = antifraud.origin_hashes("203.0.113.5", "x")[0]
assert n1 and n1 != exp, n1
os.environ.pop("AMN_SVC_SECRET")
assert antifraud.origin_hashes("203.0.113.5", "x") == (None, None)

# AI review: a fixed red flag when the story matches another request (percentage only)
assert review._match_flag({"story_very_similar_to_another_request_percent": 87})["en"].startswith("The text is 87% similar")
assert "уже был" in review._match_flag({"same_story_already_sent_as": "AMN-2026-0001"})["ru"]
assert review._match_flag({"story_very_similar_to_another_request_percent": None}) is None
assert review._match_flag({"story_very_similar_to_another_request_percent": True}) is None
assert review._match_flag({}) is None
import types
class _Msgs:
    def __init__(self, payload): self.payload = payload
    def create(self, **kw):
        self.kw = kw
        return types.SimpleNamespace(stop_reason="end_turn", model="m",
            content=[types.SimpleNamespace(type="text", text=json.dumps(self.payload))])
_payload = {"category": "fuqara", "red_flags": [{"en": "a", "ru": "б"}] * 5, "verify": [], "also_possible": [], "ask_applicant": []}
_fake_client = types.SimpleNamespace(beta=types.SimpleNamespace(messages=_Msgs(_payload)), messages=_Msgs(_payload))
_orig_client = review._client
review._client = lambda: _fake_client
out = _real_review_request({"story": "x", "story_very_similar_to_another_request_percent": 91})
assert out["red_flags"][0]["en"].startswith("The text is 91% similar") and len(out["red_flags"]) == 5, out["red_flags"]
sent = json.loads(_fake_client.beta.messages.kw["messages"][0]["content"].split("\n", 1)[1])
assert sent == {"story": "x", "story_very_similar_to_another_request_percent": 91}, sent
out = _real_review_request({"story": "x"})
assert out["red_flags"] == [{"en": "a", "ru": "б"}] * 5, out["red_flags"]
review._client = _orig_client
print("OK — anti-fraud: e-mail code, network/device hashes, similar-text red flag")

# ══ matching-8.sql: story consent + status check ══
fresh(); antifraud.reset_limits(); api.cheap_limiter._buckets.clear()
r = c.post("/requests/submit", json={**base, "story_consent": True})
assert [a for f, a in calls if f == "intake_request"][-1]["p"]["story_consent"] is True
for v in ("yes", 1, None, "true"):
    fresh(); c.post("/requests/submit", json={**base, "story_consent": v})
    assert [a for f, a in calls if f == "intake_request"][-1]["p"]["story_consent"] is False, v
fresh(); c.post("/requests/submit", json=base)
assert [a for f, a in calls if f == "intake_request"][-1]["p"]["story_consent"] is False

status_answer = {"v": "listed"}
_prev_svc = review.svc_rpc
def fake_svc_status(fn, args):
    if fn == "request_status":
        calls.append((fn, args))
        if isinstance(status_answer["v"], Exception):
            raise status_answer["v"]
        return status_answer["v"]
    return _prev_svc(fn, args)
review.svc_rpc = fake_svc_status
api.STATUS_MIN_S = 0.05
t0 = time.monotonic()
r = c.post("/requests/status", json={"ref": " amn-2026-0007 ", "contact": "a@b.co"})
assert r.status_code == 200 and r.json == {"stage": "listed"}, r.json
assert time.monotonic() - t0 >= 0.05
assert calls[-1] == ("request_status", {"p_ref": "AMN-2026-0007", "p_contact": "a@b.co"}), calls[-1]
for bad in ({"ref": "AMN-2026-0007", "contact": ""}, {"ref": "AM-1234", "contact": "a@b.co"}, {"ref": "<x>", "contact": "a@b.co"}, {}):
    n = len(calls); r = c.post("/requests/status", json=bad)
    assert r.status_code == 200 and r.json == {"stage": "not_found"} and len(calls) == n, (bad, r.json)
antifraud.reset_limits()
for v in ("not_found", "secret stuff", None, {"stage": "x"}):
    status_answer["v"] = v
    r = c.post("/requests/status", json={"ref": "AMN-2026-0007", "contact": "a@b.co"})
    assert r.json == {"stage": "not_found"}, (v, r.json)
antifraud.reset_limits()
for v in ("received", "read", "offer", "connected", "closed"):
    status_answer["v"] = v
    assert c.post("/requests/status", json={"ref": "AMN-2026-0007", "contact": "+992 90 111 22 33"}).json == {"stage": v}
status_answer["v"] = "rate_limited"
assert c.post("/requests/status", json={"ref": "AMN-2026-0007", "contact": "a@b.co"}).status_code == 429
status_answer["v"] = review.ReviewError("request_status: HTTP 404: x")
r = c.post("/requests/status", json={"ref": "AMN-2026-0007", "contact": "a@b.co"})
assert r.status_code == 503 and r.json["error"] == "status_unavailable" and "x" not in r.json["why"], r.json
# per sender: 10 in 15 minutes
antifraud.reset_limits(); api.cheap_limiter._buckets.clear(); status_answer["v"] = "read"
codes = [c.post("/requests/status", json={"ref": "AMN-2026-0007", "contact": "a@b.co"}, environ_base={"REMOTE_ADDR": "198.51.100.9"}).status_code for _ in range(12)]
assert codes[:10] == [200] * 10 and codes[10:] == [429, 429], codes
assert c.post("/requests/status", json={"ref": "AMN-2026-0007", "contact": "a@b.co"}, environ_base={"REMOTE_ADDR": "198.51.100.10"}).status_code == 200
review.svc_rpc = _prev_svc
antifraud.reset_limits()
print("OK — story consent and status check")

# ── part 11: letters to applicants, reference reminders, requests on behalf of someone else ──
fresh(); antifraud.reset_limits(); api.cheap_limiter._buckets.clear()
os.environ["RESEND_API_KEY"] = "re_test_key"
sent_mail = []
def fake_post11(url, json=None, headers=None, timeout=None):
    sent_mail.append(json)
    class R: status_code = 200; text = "{}"
    return R()
antifraud.requests.post = fake_post11
api.NOTIFY_GAP_S = 0
calls11 = []
notices = {}
admin_ok = {"v": True}
A1, A2, A3 = "11111111-2222-3333-4444-555555555501", "11111111-2222-3333-4444-555555555502", "11111111-2222-3333-4444-555555555503"
def svc11(fn, args):
    calls11.append((fn, args))
    if fn == "intake_request":
        p = args["p"]
        if p.get("story", "").startswith("dup"):
            return [{"id": None, "ref": "AMN-2026-0042", "error": "duplicate_contact"}]
        if p.get("story", "").startswith("lim"):
            return [{"id": None, "ref": None, "error": "helper_limit"}]
        return [{"id": "11111111-2222-3333-4444-555555555555", "ref": "AMN-2026-0043"}]
    if fn == "notify_claim":
        k = (args["p_id"], args["p_kind"])
        if args["p_id"] == A3: return {"skip": "no_email"}
        if k in notices: return {"skip": "already"}
        notices[k] = "sending"
        return {"email": "fa@x.test", "lang": "ar", "ref": "AMN-2026-0012", "reason": args.get("p_reason")}
    if fn == "notify_done":
        k = (args["p_id"], args["p_kind"])
        if args["p_ok"]: notices[k] = "sent"
        else: notices.pop(k, None)
        return True
    if fn == "ref_remind_claim":
        return {"email": "stored@x.test", "lang": "ru", "refs": [args["p_ref"]]}
    if fn == "ref_remind_by_email":
        return {"email": "Stored@X.test", "lang": "tj", "refs": ["AMN-2026-0012", "AMN-2026-0013"]} if args["p_email"] == "me@x.test" else None
    return None
def rpc11(fn, args, user_jwt=None):
    if fn == "is_admin":
        return user_jwt == "adm" and admin_ok["v"]
    return svc11(fn, args)
review.svc_rpc = svc11; review.rpc = rpc11
def wait_for(pred, t=3.0):
    end = time.time() + t
    while time.time() < end and not pred(): time.sleep(0.02)
    return pred()
H = {"Authorization": "Bearer adm"}
# admin check, bad input
assert c.post("/admin/notify", json={"id": A1, "kind": "listed"}).status_code == 400
assert c.post("/admin/notify", json={"id": A1, "kind": "listed"}, headers={"Authorization": "Bearer nope"}).status_code == 403
assert c.post("/admin/notify", json={"id": A1, "kind": "paid"}, headers=H).status_code == 400
assert c.post("/admin/notify", json={"id": "1; drop", "kind": "listed"}, headers=H).status_code == 400
assert c.post("/admin/notify", json={"ids": [A1] * 0, "kind": "listed"}, headers=H).status_code == 400
assert not [f for f, _ in calls11 if f == "notify_claim"]
# one card: sent, then never twice
r = c.post("/admin/notify", json={"id": A1, "kind": "rejected", "reason": " We could not reach you.\x07 "}, headers=H)
assert r.status_code == 200 and r.json == {"result": "sent"}, r.json
assert ("notify_claim", {"p_id": A1, "p_kind": "rejected", "p_reason": "We could not reach you."}) in calls11, calls11
m = sent_mail[-1]
assert m["to"] == ["fa@x.test"] and "AMN-2026-0012" in m["subject"] and "We could not reach you." in m["text"] and 'dir="rtl"' in m["html"], m
assert "AM Network" in m["text"] and "contact@amnetwork.io" in m["text"]
assert c.post("/admin/notify", json={"id": A1, "kind": "rejected"}, headers=H).json == {"result": "already"}
assert c.post("/admin/notify", json={"id": A3, "kind": "listed"}, headers=H).json == {"result": "no_email"}
# a failed send frees the slot
def bad_post(url, json=None, headers=None, timeout=None):
    class R: status_code = 500; text = "down"
    return R()
antifraud.requests.post = bad_post
assert c.post("/admin/notify", json={"id": A2, "kind": "listed"}, headers=H).json == {"result": "failed"}
assert (A2, "listed") not in notices
antifraud.requests.post = fake_post11
# listed letters carry no reason; bulk goes to the background
assert c.post("/admin/notify", json={"id": A1, "kind": "public_ask"}, headers=H).json == {"result": "sent"}
assert sent_mail[-1]["from"] == "AM Network <contact@amnetwork.io>" and "amnetwork.io/family/" in sent_mail[-1]["text"]
for _l in antifraud.NOTICE:
    _m = antifraud.notice_email("public_ask", "AMN-2026-0012", _l)
    assert "AMN-2026-0012" in _m["subject"] and "AMN-2026-0012" in _m["text"] and "/status/" in _m["text"] and "{" not in _m["text"], _l
n0 = len(sent_mail)
r = c.post("/admin/notify", json={"ids": [A1, A2, A2.upper(), A3], "kind": "listed", "reason": "ignored"}, headers=H)
assert r.status_code == 200 and r.json == {"queued": 3}, r.json
assert wait_for(lambda: notices.get((A2, "listed")) == "sent" and notices.get((A1, "listed")) == "sent")
assert len(sent_mail) == n0 + 2 and all("ignored" not in x["text"] for x in sent_mail[n0:])
assert all(a.get("p_reason") is None for f, a in calls11 if f == "notify_claim" and a["p_kind"] == "listed")
assert c.post("/admin/notify", json={"ids": [A1] * 1 + ["11111111-2222-3333-4444-5555555555%02d" % i for i in range(200)], "kind": "listed"}, headers=H).status_code == 400
os.environ.pop("RESEND_API_KEY")
assert c.post("/admin/notify", json={"id": A1, "kind": "connected"}, headers=H).json["error"] == "mail_off"
os.environ["RESEND_API_KEY"] = "re_test_key"
# every language has every text; the letters never promise help and always carry the money warning
for lang in antifraud.NOTICE:
    assert set(antifraud.NOTICE[lang]) == set(antifraud.NOTICE["en"]), lang
    for k in antifraud.NOTICE_KINDS:
        e = antifraud.notice_email(k, "AMN-2026-0001", lang, "<script>x</script>")
        assert "AMN-2026-0001" in e["subject"] and "amnetwork.io/status/" in e["text"] and "<script>" not in e["html"], (lang, k)
    assert antifraud.NOTICE[lang]["checked"] in antifraud.receipt_email("AMN-2026-0001", lang)["text"]
assert "<script>" not in antifraud.notice_email("listed", "AMN-2026-0001", "en", "<script>")["text"]
# duplicate → masked on screen, full number e-mailed to the stored address
n0 = len(sent_mail)
r = c.post("/requests/submit", json={**base, "story": "dup " + "s" * 80, "email": "typed@x.test"})
assert r.status_code == 409 and r.json == {"error": "duplicate_contact", "ref": "AMN-2026-••42"}, r.json
assert wait_for(lambda: len(sent_mail) == n0 + 1)
assert sent_mail[-1]["to"] == ["stored@x.test"] and "AMN-2026-0042" in sent_mail[-1]["text"], sent_mail[-1]
assert ("ref_remind_claim", {"p_ref": "AMN-2026-0042"}) in calls11
# forgot reference: same answer for known and unknown addresses, sent to the stored address
fresh(); api.cheap_limiter._buckets.clear()
n0 = len(sent_mail)
r1 = c.post("/requests/remind", json={"email": "me@x.test"}); r2 = c.post("/requests/remind", json={"email": "nobody@x.test"})
assert r1.status_code == r2.status_code == 200 and r1.json == r2.json == {"ok": True}
assert wait_for(lambda: len(sent_mail) == n0 + 1)
assert sent_mail[-1]["to"] == ["Stored@X.test"] and "AMN-2026-0013" in sent_mail[-1]["text"]
assert c.post("/requests/remind", json={"email": "bad"}).status_code == 400
assert c.post("/requests/remind", json={"email": "me@x.test"}).status_code == 429   # 3 per 15 min per sender
# on behalf of someone else
fresh(); antifraud.reset_limits(); api.cheap_limiter._buckets.clear(); calls11.clear()
ob = {**base, "on_behalf": True, "name": "Bibi", "helper_name": "Karim", "helper_relation": "imam",
      "beneficiary_age": "84", "cannot_apply_reasons": ["very_old", "no_phone", "<x>"], "beneficiary_agrees": True}
assert c.post("/requests/submit", json=ob).json["error"] == "helper_contact_required"
assert c.post("/requests/submit", json={**ob, "phone": "+992 90 111 22 33", "beneficiary_agrees": "yes"}).json["error"] == "beneficiary_agrees_required"
r = c.post("/requests/submit", json={**ob, "phone": "+992 90 111 22 33", "helper_relation": "boss"})
assert r.status_code == 200, r.json
p = [a for f, a in calls11 if f == "intake_request"][-1]["p"]
assert p["on_behalf"] is True and p["helper_relation"] == "other" and p["beneficiary_age"] == "84" \
    and p["cannot_apply_reasons"] == ["very_old", "no_phone"] and p["helper_name"] == "Karim" and p["name"] == "Bibi", p
fresh()
r = c.post("/requests/submit", json={**ob, "phone": "+992901112233", "story": "lim " + "s" * 80})
assert r.status_code == 409 and r.json == {"error": "helper_limit"}, r.json
r = c.post("/requests/submit", json={**base, "on_behalf": "true", "helper_name": "X"})
p = [a for f, a in calls11 if f == "intake_request"][-1]["p"]
assert "on_behalf" not in p and "helper_name" not in p, p
review.svc_rpc = fake_svc; review.rpc = fake_rpc
print("OK — letters to applicants, reference reminders, requests on behalf")

# public page (matching-11.sql)
os.environ["AI_REVIEW_ENABLED"] = "1"
fresh(); antifraud.reset_limits(); api.cheap_limiter._buckets.clear()
calls13 = []
def svc13(fn, args):
    calls13.append((fn, args))
    if fn == "intake_request": return [{"id": app_id, "ref": "AMN-2027-0001"}]
    if fn == "set_public_consent": raise review.ReviewError("no such function")   # part 13 not installed yet
    if fn == "request_public": return {None: "on", False: "off", True: "on"}[args["p_on"]] if args["p_contact"] == "me@x.test" else "not_found"
    if fn == "public_text_source": return {"en": "A family of five.", "ru": "Семья из пяти человек."}
    if fn == "claim_review": return None
review.svc_rpc = svc13
r = c.post("/requests/submit", json={**base, "public_consent": True})
assert r.status_code == 200 and ("set_public_consent", {"p_id": app_id, "p_on": True}) in calls13, r.json
calls13.clear(); api.cheap_limiter._buckets.clear(); fresh()
r = c.post("/requests/submit", json={**base, "public_consent": "yes", "story": "other " + "s" * 80})
assert r.status_code == 200 and not [1 for f, a in calls13 if f == "set_public_consent"], calls13
q = lambda **k: c.post("/requests/public", json={"ref": "amn-2027-0001", "contact": "me@x.test", **k})
assert q().json == {"state": "on"} and q(on=False).json == {"state": "off"} and q(on="1").json == {"state": "not_found"}
assert q(contact="other@x.test").json == {"state": "not_found"}
class _Msg:
    stop_reason = "end_turn"
    def __init__(s, t): s.content = [type("B", (), {"type": "text", "text": t})()]
asked = {}
class _Cl:
    class messages:
        @staticmethod
        def create(**k): asked.update(k); return _Msg(json.dumps({x: "t " + x for x in k["output_config"]["format"]["schema"]["required"]}))
_oldc, review._client = review._client, lambda: _Cl
review.rpc = lambda fn, args, user_jwt=None: user_jwt == "admin" if fn == "is_admin" else None
api.cheap_limiter._buckets.clear()
tr = lambda j: c.post("/requests/public-translate", json={"id": app_id}, headers={"Authorization": "Bearer " + j})
_g = tr("giver"); assert _g.status_code == 403, (_g.status_code, _g.json)
r = tr("admin"); assert r.status_code == 200 and r.json["langs"] == ["ar", "de", "fr", "id", "ms", "tj", "tr", "zh"], r.json
saved = [a for f, a in calls13 if f == "save_public_text"][0]
assert saved["p_en"] == "A family of five." and "ru" not in saved["p_text"] and asked["messages"][0]["content"] == "A family of five."
review._client = _oldc; review.svc_rpc = fake_svc; review.rpc = fake_rpc
print("OK — public page: consent, taking it back, translations")

os.environ["AI_REVIEW_ENABLED"] = ""
assert c.post("/requests/review", json={"id": app_id}, headers={"Authorization": "Bearer good"}).status_code == 410
print("OK — request intake and AI review routes")
