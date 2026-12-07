"""AM Network — checks against fraud for the public request form (7 Dec 2026, supabase/matching-7.sql).

1) E-mail confirmation code: a 6-digit code e-mailed through Resend's HTTP API. The database keeps
   only a salted hash of it (amn_code_put / amn_code_check, guarded by the shared secret), so a
   redeploy of this free-tier instance can never lose or reset it.
2) Same network / device: a salted HMAC of the sender's IP address (network) and of IP + browser
   (device). The raw IP never leaves this process; the database only sees the hashes.

Env: EMAIL_VERIFY_ENABLED=1 and RESEND_API_KEY turn the code on; MAIL_FROM (optional) is the sender;
FRAUD_SALT (optional) salts the hashes — without it a salt is derived from AMN_SVC_SECRET.
"""

from __future__ import annotations

import hashlib
import hmac
import ipaddress
import os
import secrets
import threading
import time

import requests

DEFAULT_FROM = "AM Network <no-reply@amnetwork.io>"
RESEND_URL = "https://api.resend.com/emails"
CODE_TTL_MIN = 15


class MailError(RuntimeError):
    pass


# ── feature flag ─────────────────────────────────────────────────────────────
def email_verify_on() -> bool:
    return (os.environ.get("EMAIL_VERIFY_ENABLED", "").strip() == "1"
            and bool(os.environ.get("RESEND_API_KEY", "").strip()))


def new_code() -> str:
    return f"{secrets.randbelow(10**6):06d}"


# ── salted hashes of the network / device ────────────────────────────────────
def _salt() -> bytes | None:
    s = os.environ.get("FRAUD_SALT", "").strip()
    if s:
        return s.encode()
    svc = os.environ.get("AMN_SVC_SECRET", "").strip()
    if len(svc) >= 24:
        return hmac.new(svc.encode(), b"amn-fraud-salt-v1", hashlib.sha256).digest()
    return None


def _network(ip: str) -> str:
    """IPv4: the address itself. IPv6: its /64 — one home or phone usually owns a whole /64."""
    try:
        a = ipaddress.ip_address(ip.strip())
    except ValueError:
        return ip.strip()[:64]
    if isinstance(a, ipaddress.IPv6Address):
        if a.ipv4_mapped:
            return str(a.ipv4_mapped)
        return str(ipaddress.ip_network(f"{a}/64", strict=False))
    return str(a)


def origin_hashes(ip: str, user_agent: str) -> tuple[str | None, str | None]:
    """(network hash, device hash) as 64 hex characters, or (None, None) without a salt / an IP."""
    salt = _salt()
    if not salt or not ip or ip == "unknown":
        return None, None
    net = _network(ip)
    ua = " ".join(str(user_agent or "").split())[:400]
    h = lambda msg: hmac.new(salt, msg.encode("utf-8"), hashlib.sha256).hexdigest()
    return h("net:" + net), h("dev:" + net + "\n" + ua)


# ── in-memory first line of rate limiting (the database keeps the durable one) ──
_lock = threading.Lock()
_log: dict[str, list[float]] = {}


def allow(key: str, per_15min: int, per_day: int) -> bool:
    now = time.time()
    with _lock:
        recent = [t for t in _log.get(key, []) if now - t < 86400]
        if len(recent) >= per_day or sum(1 for t in recent if now - t < 900) >= per_15min:
            _log[key] = recent
            return False
        recent.append(now)
        _log[key] = recent
        if len(_log) > 5000:
            for k in list(_log)[:1000]:
                _log.pop(k, None)
        return True


def reset_limits() -> None:  # tests
    with _lock:
        _log.clear()


# ── the code e-mail, in the 10 site languages ────────────────────────────────
# subject, lead line, "valid 15 minutes", "if it was not you", "never asks for money"
TEXTS = {
    "en": ("Your AM Network code: {code}", "Your code to confirm your e-mail for a request to AM Network:",
           "It is valid for 15 minutes. Type it on the form.",
           "If you did not ask for it, ignore this e-mail.",
           "AM Network never asks for money, card numbers or passwords."),
    "ru": ("Код AM Network: {code}", "Ваш код для подтверждения почты в заявке на AM Network:",
           "Код действует 15 минут. Введите его в форме.",
           "Если вы его не запрашивали, просто проигнорируйте это письмо.",
           "AM Network никогда не просит денег, номеров карт или паролей."),
    "tj": ("Рамзи AM Network: {code}", "Рамзи шумо барои тасдиқи почта дар дархост ба AM Network:",
           "Рамз 15 дақиқа эътибор дорад. Онро дар шакл ворид кунед.",
           "Агар шумо онро напурсида бошед, ин мактубро нодида гиред.",
           "AM Network ҳеҷ гоҳ пул, рақами корт ё парол намепурсад."),
    "ar": ("رمز AM Network: {code}", "رمزك لتأكيد بريدك الإلكتروني في طلب إلى AM Network:",
           "الرمز صالح لمدة 15 دقيقة. اكتبه في النموذج.",
           "إن لم تطلبه فتجاهل هذه الرسالة.",
           "AM Network لا تطلب أبدًا مالًا ولا أرقام بطاقات ولا كلمات مرور."),
    "id": ("Kode AM Network Anda: {code}", "Kode Anda untuk mengonfirmasi email pada permohonan ke AM Network:",
           "Kode berlaku 15 menit. Ketikkan di formulir.",
           "Jika Anda tidak memintanya, abaikan email ini.",
           "AM Network tidak pernah meminta uang, nomor kartu, atau kata sandi."),
    "tr": ("AM Network kodunuz: {code}", "AM Network'e başvurunuzda e-postanızı doğrulamak için kodunuz:",
           "Kod 15 dakika geçerlidir. Formdaki alana yazın.",
           "Bu kodu siz istemediyseniz bu e-postayı dikkate almayın.",
           "AM Network asla para, kart numarası veya şifre istemez."),
    "zh": ("您的 AM Network 验证码：{code}", "您向 AM Network 提交申请时用于确认邮箱的验证码：",
           "验证码 15 分钟内有效，请在表单中输入。",
           "如果这不是您本人的操作，请忽略此邮件。",
           "AM Network 从不索要钱款、银行卡号或密码。"),
    "ms": ("Kod AM Network anda: {code}", "Kod anda untuk mengesahkan e-mel dalam permohonan kepada AM Network:",
           "Kod sah selama 15 minit. Taipkannya dalam borang.",
           "Jika anda tidak memintanya, abaikan e-mel ini.",
           "AM Network tidak pernah meminta wang, nombor kad atau kata laluan."),
    "fr": ("Votre code AM Network : {code}", "Votre code pour confirmer votre e-mail dans une demande à AM Network :",
           "Il est valable 15 minutes. Saisissez-le dans le formulaire.",
           "Si vous ne l'avez pas demandé, ignorez cet e-mail.",
           "AM Network ne demande jamais d'argent, de numéro de carte ni de mot de passe."),
    "de": ("Ihr AM-Network-Code: {code}", "Ihr Code zur Bestätigung Ihrer E-Mail für eine Anfrage an AM Network:",
           "Er ist 15 Minuten gültig. Geben Sie ihn im Formular ein.",
           "Wenn Sie ihn nicht angefordert haben, ignorieren Sie diese E-Mail.",
           "AM Network verlangt niemals Geld, Kartennummern oder Passwörter."),
}


def code_email(code: str, lang: str) -> dict:
    """Subject, plain text and simple HTML for the code e-mail."""
    subj, lead, valid, notyou, money = TEXTS.get(lang) or TEXTS["en"]
    rtl = lang == "ar"
    text = f"{lead}\n\n{code}\n\n{valid}\n{notyou}\n\n{money}\n\nAM Network · amnetwork.io"
    html = (f'<div dir="{"rtl" if rtl else "ltr"}" style="font-family:Arial,sans-serif;font-size:15px;'
            f'color:#1b2a22;max-width:480px;margin:0 auto;padding:16px">'
            f"<p>{lead}</p>"
            f'<p style="font-size:30px;font-weight:bold;letter-spacing:6px;margin:18px 0" dir="ltr">{code}</p>'
            f"<p>{valid}<br>{notyou}</p>"
            f'<p style="font-weight:bold">{money}</p>'
            f'<p style="color:#6b7a72;font-size:12px">AM Network · amnetwork.io</p></div>')
    return {"subject": subj.format(code=code), "text": text, "html": html}


def send_code(to: str, code: str, lang: str) -> None:
    key = os.environ.get("RESEND_API_KEY", "").strip()
    if not key:
        raise MailError("RESEND_API_KEY not configured")
    msg = code_email(code, lang)
    body = {"from": os.environ.get("MAIL_FROM", "").strip() or DEFAULT_FROM, "to": [to],
            "subject": msg["subject"], "text": msg["text"], "html": msg["html"]}
    try:
        r = requests.post(RESEND_URL, json=body, timeout=15,
                          headers={"Authorization": "Bearer " + key, "Content-Type": "application/json"})
    except Exception as e:
        raise MailError(f"resend: {type(e).__name__}") from e
    if r.status_code >= 400:
        # Resend's answer names the problem (unverified domain, bad key); never the key itself.
        raise MailError(f"resend: HTTP {r.status_code}: {r.text[:200]}")
