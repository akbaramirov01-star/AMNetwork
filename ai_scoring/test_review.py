"""Requests for help: intake + AI review routes, with Supabase and Claude mocked.
Run: python test_review.py"""
import os, time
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
# per-client daily cap: 6 a day even when spread over hours
fresh()
api._submit_log["127.0.0.1"] = [time.time() - 7200 - i for i in range(6)]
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

os.environ["AI_REVIEW_ENABLED"] = ""
assert c.post("/requests/review", json={"id": app_id}, headers={"Authorization": "Bearer good"}).status_code == 410
print("OK — request intake and AI review routes")
