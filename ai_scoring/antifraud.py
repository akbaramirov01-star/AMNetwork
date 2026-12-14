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


# ── receipt after a request is saved (founder, 14 Dec 2026: applicants could not tell if it went through) ──
# subject, lead, "keep this number", status line, "no promise", money warning
RECEIPT = {
    "en": ("Your AM Network request {ref} is received", "Your request to AM Network has been received. Your reference number:",
           "Keep this number. There is no need to send the request again.",
           "Check its stage at any time: https://amnetwork.io/status/ (reference + this e-mail).",
           "Charities and donors decide themselves whom to help; we cannot promise help or a date.",
           "AM Network never asks for money. If someone asks for payment in our name, it is a scam."),
    "ru": ("Ваша заявка {ref} в AM Network получена", "Ваша заявка в AM Network получена. Номер заявки:",
           "Сохраните этот номер. Отправлять заявку повторно не нужно.",
           "Этап заявки можно посмотреть в любое время: https://amnetwork.io/status/ (номер + эта почта).",
           "Фонды и дарители сами решают, кому помочь; мы не можем обещать помощь или сроки.",
           "AM Network никогда не просит денег. Если кто-то просит оплату от нашего имени — это обман."),
    "tj": ("Дархости шумо {ref} дар AM Network қабул шуд", "Дархости шумо ба AM Network қабул шуд. Рақами дархост:",
           "Ин рақамро нигоҳ доред. Дархостро дубора фиристодан лозим нест.",
           "Марҳилаи дархостро ҳар вақт бинед: https://amnetwork.io/status/ (рақам + ҳамин почта).",
           "Фондҳо ва хайрхоҳон худашон қарор медиҳанд; мо кумак ё мӯҳлатро ваъда дода наметавонем.",
           "AM Network ҳеҷ гоҳ пул намепурсад. Агар касе аз номи мо пул талабад — ин фиреб аст."),
    "ar": ("تم استلام طلبكم {ref} في AM Network", "تم استلام طلبكم إلى AM Network. رقم الطلب:",
           "احتفظوا بهذا الرقم، ولا حاجة لإرسال الطلب مرة أخرى.",
           "يمكنكم متابعة حالة الطلب في أي وقت: https://amnetwork.io/status/ (الرقم + هذا البريد).",
           "الجمعيات والمحسنون يقرّرون بأنفسهم من يساعدون، ولا نستطيع أن نعد بالمساعدة أو بموعدها.",
           "AM Network لا تطلب أي مال أبدًا. إن طلب أحد مالًا باسمنا فهو احتيال."),
    "id": ("Permohonan AM Network Anda {ref} telah diterima", "Permohonan Anda ke AM Network telah diterima. Nomor permohonan:",
           "Simpan nomor ini. Tidak perlu mengirim permohonan lagi.",
           "Cek tahapnya kapan saja: https://amnetwork.io/status/ (nomor + email ini).",
           "Lembaga dan dermawan memutuskan sendiri siapa yang dibantu; kami tidak bisa menjanjikan bantuan atau waktunya.",
           "AM Network tidak pernah meminta uang. Jika ada yang meminta pembayaran atas nama kami, itu penipuan."),
    "tr": ("AM Network talebiniz {ref} alındı", "AM Network'e talebiniz alındı. Talep numaranız:",
           "Bu numarayı saklayın. Talebi tekrar göndermenize gerek yok.",
           "Durumunu istediğiniz zaman görün: https://amnetwork.io/status/ (numara + bu e-posta).",
           "Dernekler ve hayırseverler kime yardım edeceklerine kendileri karar verir; yardım veya zaman vaat edemeyiz.",
           "AM Network asla para istemez. Bizim adımıza ödeme isteyen olursa bu dolandırıcılıktır."),
    "zh": ("您的 AM Network 申请 {ref} 已收到", "您向 AM Network 提交的申请已收到。申请编号：",
           "请保存此编号，无需重复提交。",
           "可随时查看进度：https://amnetwork.io/status/（编号 + 此邮箱）。",
           "慈善机构和捐助者自行决定帮助谁；我们无法承诺帮助或时间。",
           "AM Network 从不索要钱款。若有人以我们的名义要求付款，那是诈骗。"),
    "ms": ("Permohonan AM Network anda {ref} telah diterima", "Permohonan anda kepada AM Network telah diterima. Nombor permohonan:",
           "Simpan nombor ini. Tidak perlu menghantar permohonan sekali lagi.",
           "Semak peringkatnya bila-bila masa: https://amnetwork.io/status/ (nombor + e-mel ini).",
           "Badan kebajikan dan penderma memutuskan sendiri siapa yang dibantu; kami tidak boleh menjanjikan bantuan atau masa.",
           "AM Network tidak pernah meminta wang. Jika ada yang meminta bayaran atas nama kami, itu penipuan."),
    "fr": ("Votre demande AM Network {ref} est bien reçue", "Votre demande à AM Network est bien reçue. Votre numéro de référence :",
           "Gardez ce numéro. Inutile d'envoyer la demande à nouveau.",
           "Suivez son étape à tout moment : https://amnetwork.io/status/ (numéro + cet e-mail).",
           "Les associations et donateurs décident eux-mêmes qui aider ; nous ne pouvons promettre ni aide ni délai.",
           "AM Network ne demande jamais d'argent. Si quelqu'un exige un paiement en notre nom, c'est une arnaque."),
    "de": ("Ihre AM-Network-Anfrage {ref} ist eingegangen", "Ihre Anfrage an AM Network ist eingegangen. Ihre Nummer:",
           "Bewahren Sie diese Nummer auf. Sie müssen die Anfrage nicht erneut senden.",
           "Den Stand sehen Sie jederzeit: https://amnetwork.io/status/ (Nummer + diese E-Mail).",
           "Organisationen und Spender entscheiden selbst, wem sie helfen; Hilfe oder Termine können wir nicht versprechen.",
           "AM Network verlangt niemals Geld. Wer in unserem Namen Zahlungen fordert, ist ein Betrüger."),
}


def receipt_email(ref: str, lang: str) -> dict:
    subj, lead, keep, status, nopromise, money = RECEIPT.get(lang) or RECEIPT["en"]
    rtl = lang == "ar"
    text = f"{lead}\n\n{ref}\n\n{keep}\n{status}\n{nopromise}\n\n{money}\n\nAM Network · amnetwork.io"
    html = (f'<div dir="{"rtl" if rtl else "ltr"}" style="font-family:Arial,sans-serif;font-size:15px;'
            f'color:#1b2a22;max-width:480px;margin:0 auto;padding:16px">'
            f"<p>{lead}</p>"
            f'<p style="font-size:24px;font-weight:bold;letter-spacing:2px;margin:16px 0" dir="ltr">{ref}</p>'
            f"<p>{keep}<br>{status}</p><p>{nopromise}</p>"
            f'<p style="font-weight:bold">{money}</p>'
            f'<p style="color:#6b7a72;font-size:12px">AM Network · amnetwork.io</p></div>')
    return {"subject": subj.format(ref=ref), "text": text, "html": html}


def send_receipt(to: str, ref: str, lang: str) -> None:
    key = os.environ.get("RESEND_API_KEY", "").strip()
    if not key:
        raise MailError("RESEND_API_KEY not configured")
    msg = receipt_email(ref, lang)
    body = {"from": os.environ.get("MAIL_FROM", "").strip() or DEFAULT_FROM, "to": [to],
            "subject": msg["subject"], "text": msg["text"], "html": msg["html"]}
    try:
        r = requests.post(RESEND_URL, json=body, timeout=15,
                          headers={"Authorization": "Bearer " + key, "Content-Type": "application/json"})
    except Exception as e:
        raise MailError(f"resend: {type(e).__name__}") from e
    if r.status_code >= 400:
        raise MailError(f"resend: HTTP {r.status_code}: {r.text[:200]}")
