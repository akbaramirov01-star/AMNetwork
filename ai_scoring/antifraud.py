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
    checked = (NOTICE.get(lang) or NOTICE["en"])["checked"]   # anti-fraud line (founder, 14 Dec 2026)
    text = f"{lead}\n\n{ref}\n\n{keep}\n{status}\n{nopromise}\n{checked}\n\n{money}\n\nAM Network · amnetwork.io"
    html = (f'<div dir="{"rtl" if rtl else "ltr"}" style="font-family:Arial,sans-serif;font-size:15px;'
            f'color:#1b2a22;max-width:480px;margin:0 auto;padding:16px">'
            f"<p>{lead}</p>"
            f'<p style="font-size:24px;font-weight:bold;letter-spacing:2px;margin:16px 0" dir="ltr">{ref}</p>'
            f"<p>{keep}<br>{status}</p><p>{nopromise}</p><p>{checked}</p>"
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


# ── letters to applicants (founder, 14 Dec 2026: "more open communication") ─────────────────────
# Sent by /admin/notify (rejected · listed · connected), and by the reference reminder (a repeated
# request, or "Forgot your reference?" on /status/). Kind, short, no promises; always the
# "never asks for money" line. Signed "AM Network Team".
NOTICE = {
    "en": {
        "hello": "Assalamu alaikum,",
        "rej_s": "Your AM Network request {ref}", "rej_b": "Thank you for trusting us with your request {ref}. We read it carefully, and at this time we are not able to show it to charities. This is not a judgement of you.",
        "rej_reason": "A note from the team:", "rej_contact": "If something has changed, or you think we misunderstood, you may write to contact@amnetwork.io with your reference number. May Allah make things easy for you.",
        "lst_s": "Your request {ref} is now shown to charities", "lst_b": "Your request {ref} is now shown to charities and donors who work with AM Network. Each of them decides for themselves whom to help, so this is not yet a promise of help. A charity that wants to help may contact you to check your situation (documents, a call or a visit).",
        "con_s": "A giver wants to help with your request {ref}", "con_b": "A charity or donor wants to help with your request {ref}. As you agreed, we have passed them your contact details. They will contact you directly and check your situation themselves. Please answer them honestly.",
        "status": "You can check the stage at any time: https://amnetwork.io/status/",
        "money": "AM Network never asks for money. If someone asks for payment in our name, it is a scam.",
        "team": "AM Network Team",
        "rem_s": "Your AM Network reference number", "rem_b": "You asked for the number of your request to AM Network (or a request was sent again with this e-mail). Your reference number:",
        "rem_again": "Please do not send the request again — repeated requests do not speed anything up and may be marked as duplicates. To add information, write to contact@amnetwork.io with this number.",
        "rem_notyou": "If you did not ask for this, you can ignore this e-mail.",
        "checked": "Every request is checked by the charity before any help: documents, a call or a visit. Requests with false information or sent many times from different addresses are found and removed.",
    },
    "ru": {
        "hello": "Ассаляму алейкум!",
        "rej_s": "Ваша заявка {ref} в AM Network", "rej_b": "Спасибо, что доверили нам свою заявку {ref}. Мы внимательно её прочитали, но сейчас не можем показать её фондам. Это не оценка вас как человека.",
        "rej_reason": "Пояснение от команды:", "rej_contact": "Если что-то изменилось или вам кажется, что мы что-то поняли неверно, напишите на contact@amnetwork.io и укажите номер заявки. Пусть Аллах облегчит вам ваши дела.",
        "lst_s": "Ваша заявка {ref} показана фондам", "lst_b": "Ваша заявка {ref} теперь показана фондам и дарителям, которые работают с AM Network. Каждый из них сам решает, кому помочь, поэтому это ещё не обещание помощи. Фонд, который захочет помочь, может связаться с вами, чтобы проверить ситуацию (документы, звонок или визит).",
        "con_s": "Даритель хочет помочь по заявке {ref}", "con_b": "Фонд или даритель хочет помочь по вашей заявке {ref}. Как вы согласились, мы передали ему ваши контакты. Он свяжется с вами напрямую и сам проверит ситуацию. Пожалуйста, отвечайте честно.",
        "status": "Этап заявки можно посмотреть в любое время: https://amnetwork.io/status/",
        "money": "AM Network никогда не просит денег. Если кто-то просит оплату от нашего имени — это обман.",
        "team": "Команда AM Network",
        "rem_s": "Номер вашей заявки в AM Network", "rem_b": "Вы запросили номер своей заявки в AM Network (или заявку отправили повторно с этой почты). Номер заявки:",
        "rem_again": "Пожалуйста, не отправляйте заявку повторно — повторные заявки ничего не ускоряют и могут быть отмечены как дубликаты. Чтобы что-то добавить, напишите на contact@amnetwork.io и укажите этот номер.",
        "rem_notyou": "Если вы этого не запрашивали, просто проигнорируйте письмо.",
        "checked": "Каждую заявку фонд проверяет до любой помощи: документы, звонок или визит. Заявки с ложными сведениями или отправленные много раз с разных адресов обнаруживаются и удаляются.",
    },
    "tj": {
        "hello": "Ассалому алайкум!",
        "rej_s": "Дархости шумо {ref} дар AM Network", "rej_b": "Ташаккур, ки дархости {ref}-ро ба мо бовар кардед. Мо онро бодиққат хондем, вале ҳоло наметавонем онро ба фондҳо нишон диҳем. Ин баҳо ба шахсияти шумо нест.",
        "rej_reason": "Шарҳ аз даста:", "rej_contact": "Агар чизе тағйир ёфта бошад ё ба назаратон мо чизеро нодуруст фаҳмида бошем, ба contact@amnetwork.io бо рақами дархост нависед. Аллоҳ корҳоятонро осон гардонад.",
        "lst_s": "Дархости шумо {ref} ба фондҳо нишон дода шуд", "lst_b": "Дархости шумо {ref} акнун ба фондҳо ва хайрхоҳоне, ки бо AM Network кор мекунанд, нишон дода мешавад. Ҳар кадоми онҳо худаш қарор медиҳад, ки ба кӣ кумак кунад, бинобар ин ин ҳанӯз ваъдаи кумак нест. Фонде, ки кумак кардан мехоҳад, метавонад барои санҷиши вазъ бо шумо тамос гирад (ҳуҷҷатҳо, занг ё ташриф).",
        "con_s": "Хайрхоҳ мехоҳад ба дархости {ref} кумак кунад", "con_b": "Фонд ё хайрхоҳ мехоҳад ба дархости шумо {ref} кумак кунад. Чунон ки шумо розӣ шудед, мо тамоси шуморо ба ӯ додем. Ӯ бевосита бо шумо тамос мегирад ва вазъро худаш месанҷад. Лутфан ростқавлона ҷавоб диҳед.",
        "status": "Марҳилаи дархостро ҳар вақт бинед: https://amnetwork.io/status/",
        "money": "AM Network ҳеҷ гоҳ пул намепурсад. Агар касе аз номи мо пул талабад — ин фиреб аст.",
        "team": "Дастаи AM Network",
        "rem_s": "Рақами дархости шумо дар AM Network", "rem_b": "Шумо рақами дархости худро дар AM Network пурсидед (ё дархост аз ҳамин почта дубора фиристода шуд). Рақами дархост:",
        "rem_again": "Лутфан дархостро дубора нафиристед — дархостҳои такрорӣ ҳеҷ чизро тез намекунанд ва метавонанд ҳамчун такрорӣ қайд шаванд. Барои илова кардани маълумот ба contact@amnetwork.io бо ҳамин рақам нависед.",
        "rem_notyou": "Агар шумо инро напурсида бошед, ин мактубро нодида гиред.",
        "checked": "Ҳар дархостро фонд пеш аз ҳар гуна кумак месанҷад: ҳуҷҷатҳо, занг ё ташриф. Дархостҳое, ки маълумоти дурӯғ доранд ё борҳо аз суроғаҳои гуногун фиристода шудаанд, ошкор ва нест карда мешаванд.",
    },
    "ar": {
        "hello": "السلام عليكم،",
        "rej_s": "طلبكم {ref} في AM Network", "rej_b": "شكرًا لثقتكم بنا في طلبكم {ref}. قرأناه بعناية، ولا نستطيع في الوقت الحالي عرضه على الجمعيات. وهذا ليس حكمًا عليكم.",
        "rej_reason": "ملاحظة من الفريق:", "rej_contact": "إن تغيّر شيء، أو رأيتم أننا لم نفهم وضعكم جيدًا، يمكنكم الكتابة إلى contact@amnetwork.io مع رقم الطلب. يسّر الله أموركم.",
        "lst_s": "طلبكم {ref} معروض الآن على الجمعيات", "lst_b": "طلبكم {ref} معروض الآن على الجمعيات والمحسنين الذين يعملون مع AM Network. كلٌّ منهم يقرّر بنفسه من يساعد، لذلك هذا ليس وعدًا بالمساعدة بعد. قد تتواصل معكم الجمعية التي تريد المساعدة للتحقق من وضعكم (وثائق أو اتصال أو زيارة).",
        "con_s": "محسن يريد المساعدة في طلبكم {ref}", "con_b": "جمعية أو محسن يريد المساعدة في طلبكم {ref}. وكما وافقتم، أرسلنا إليه بيانات التواصل معكم. سيتواصل معكم مباشرة ويتحقق من وضعكم بنفسه. نرجو أن تجيبوه بصدق.",
        "status": "يمكنكم متابعة مرحلة الطلب في أي وقت: https://amnetwork.io/status/",
        "money": "AM Network لا تطلب أي مال أبدًا. إن طلب أحد مالًا باسمنا فهو احتيال.",
        "team": "فريق AM Network",
        "rem_s": "رقم طلبكم في AM Network", "rem_b": "طلبتم رقم طلبكم في AM Network (أو أُرسل الطلب مرة أخرى بهذا البريد). رقم الطلب:",
        "rem_again": "نرجو عدم إرسال الطلب مرة أخرى — فالطلبات المكررة لا تسرّع شيئًا وقد تُعلَّم كطلبات مكررة. لإضافة معلومات اكتبوا إلى contact@amnetwork.io مع هذا الرقم.",
        "rem_notyou": "إن لم تطلبوا ذلك فتجاهلوا هذه الرسالة.",
        "checked": "تتحقق الجمعية من كل طلب قبل أي مساعدة: وثائق أو اتصال أو زيارة. الطلبات التي فيها معلومات غير صحيحة أو التي تُرسل مرات كثيرة من عناوين مختلفة تُكتشف وتُحذف.",
    },
    "id": {
        "hello": "Assalamu'alaikum,",
        "rej_s": "Permohonan AM Network Anda {ref}", "rej_b": "Terima kasih telah memercayakan permohonan {ref} kepada kami. Kami sudah membacanya dengan saksama, namun saat ini kami belum dapat menampilkannya kepada lembaga amal. Ini bukan penilaian atas diri Anda.",
        "rej_reason": "Catatan dari tim:", "rej_contact": "Jika ada yang berubah, atau menurut Anda kami salah memahami, silakan menulis ke contact@amnetwork.io dengan nomor permohonan Anda. Semoga Allah memudahkan urusan Anda.",
        "lst_s": "Permohonan Anda {ref} kini ditampilkan kepada lembaga amal", "lst_b": "Permohonan Anda {ref} kini ditampilkan kepada lembaga amal dan dermawan yang bekerja sama dengan AM Network. Masing-masing memutuskan sendiri siapa yang dibantu, jadi ini belum janji bantuan. Lembaga yang ingin membantu dapat menghubungi Anda untuk memeriksa keadaan Anda (dokumen, telepon, atau kunjungan).",
        "con_s": "Seorang pemberi ingin membantu permohonan {ref}", "con_b": "Sebuah lembaga atau dermawan ingin membantu permohonan Anda {ref}. Sesuai persetujuan Anda, kami telah memberikan kontak Anda kepada mereka. Mereka akan menghubungi Anda langsung dan memeriksa keadaan Anda sendiri. Mohon jawab dengan jujur.",
        "status": "Cek tahap permohonan kapan saja: https://amnetwork.io/status/",
        "money": "AM Network tidak pernah meminta uang. Jika ada yang meminta pembayaran atas nama kami, itu penipuan.",
        "team": "Tim AM Network",
        "rem_s": "Nomor permohonan AM Network Anda", "rem_b": "Anda meminta nomor permohonan Anda di AM Network (atau permohonan dikirim lagi dengan email ini). Nomor permohonan Anda:",
        "rem_again": "Mohon jangan mengirim permohonan lagi — permohonan berulang tidak mempercepat apa pun dan dapat ditandai sebagai duplikat. Untuk menambah informasi, tulis ke contact@amnetwork.io dengan nomor ini.",
        "rem_notyou": "Jika Anda tidak memintanya, abaikan email ini.",
        "checked": "Setiap permohonan diperiksa oleh lembaga amal sebelum bantuan apa pun: dokumen, telepon, atau kunjungan. Permohonan dengan informasi palsu atau yang dikirim berkali-kali dari alamat berbeda akan ditemukan dan dihapus.",
    },
    "tr": {
        "hello": "Esselamü aleyküm,",
        "rej_s": "AM Network talebiniz {ref}", "rej_b": "{ref} numaralı talebinizle bize güvendiğiniz için teşekkür ederiz. Talebinizi dikkatle okuduk; ancak şu anda onu derneklere gösteremiyoruz. Bu, şahsınız hakkında bir yargı değildir.",
        "rej_reason": "Ekipten bir not:", "rej_contact": "Bir şey değiştiyse veya sizi yanlış anladığımızı düşünüyorsanız, talep numaranızla contact@amnetwork.io adresine yazabilirsiniz. Allah işlerinizi kolaylaştırsın.",
        "lst_s": "{ref} numaralı talebiniz artık derneklere gösteriliyor", "lst_b": "{ref} numaralı talebiniz artık AM Network ile çalışan dernek ve hayırseverlere gösteriliyor. Her biri kime yardım edeceğine kendisi karar verir; bu henüz bir yardım vaadi değildir. Yardım etmek isteyen bir dernek durumunuzu kontrol etmek için sizinle iletişime geçebilir (belgeler, bir arama veya ziyaret).",
        "con_s": "Bir hayırsever {ref} numaralı talebinize yardım etmek istiyor", "con_b": "Bir dernek veya hayırsever {ref} numaralı talebinize yardım etmek istiyor. Onay verdiğiniz gibi iletişim bilgilerinizi kendisine ilettik. Sizinle doğrudan iletişime geçecek ve durumunuzu kendisi kontrol edecek. Lütfen dürüstçe cevap verin.",
        "status": "Talebinizin aşamasını istediğiniz zaman görebilirsiniz: https://amnetwork.io/status/",
        "money": "AM Network asla para istemez. Bizim adımıza ödeme isteyen olursa bu dolandırıcılıktır.",
        "team": "AM Network Ekibi",
        "rem_s": "AM Network talep numaranız", "rem_b": "AM Network'teki talebinizin numarasını istediniz (veya bu e-postayla talep tekrar gönderildi). Talep numaranız:",
        "rem_again": "Lütfen talebi tekrar göndermeyin — tekrarlanan talepler hiçbir şeyi hızlandırmaz ve mükerrer olarak işaretlenebilir. Bilgi eklemek için bu numarayla contact@amnetwork.io adresine yazın.",
        "rem_notyou": "Bunu siz istemediyseniz bu e-postayı dikkate almayın.",
        "checked": "Her talep, herhangi bir yardımdan önce dernek tarafından kontrol edilir: belgeler, bir arama veya ziyaret. Yanlış bilgi içeren ya da farklı adreslerden defalarca gönderilen talepler tespit edilir ve kaldırılır.",
    },
    "zh": {
        "hello": "愿您平安（Assalamu alaikum）：",
        "rej_s": "您的 AM Network 申请 {ref}", "rej_b": "感谢您信任我们并提交申请 {ref}。我们已认真阅读，但目前暂时无法将其展示给慈善机构。这并不是对您个人的评判。",
        "rej_reason": "团队说明：", "rej_contact": "如果情况有变化，或您认为我们有所误解，可以写信至 contact@amnetwork.io 并注明申请编号。愿真主使您的事情顺利。",
        "lst_s": "您的申请 {ref} 已展示给慈善机构", "lst_b": "您的申请 {ref} 现已展示给与 AM Network 合作的慈善机构和捐助者。他们各自决定帮助谁，因此这还不是帮助的承诺。愿意帮助的机构可能会联系您，核实您的情况（文件、电话或家访）。",
        "con_s": "有捐助者愿意帮助您的申请 {ref}", "con_b": "有慈善机构或捐助者愿意帮助您的申请 {ref}。按照您的同意，我们已将您的联系方式转交给对方。对方会直接联系您并亲自核实情况。请如实回答。",
        "status": "可随时查看申请进度：https://amnetwork.io/status/",
        "money": "AM Network 从不索要钱款。若有人以我们的名义要求付款，那是诈骗。",
        "team": "AM Network 团队",
        "rem_s": "您的 AM Network 申请编号", "rem_b": "您查询了在 AM Network 的申请编号（或有人用此邮箱再次提交了申请）。您的申请编号：",
        "rem_again": "请不要重复提交申请——重复申请不会加快任何进度，并可能被标记为重复。如需补充信息，请写信至 contact@amnetwork.io 并注明此编号。",
        "rem_notyou": "如果这不是您本人的操作，请忽略此邮件。",
        "checked": "在提供任何帮助之前，慈善机构都会核实每一份申请：文件、电话或家访。含有虚假信息或从不同地址多次发送的申请会被发现并删除。",
    },
    "ms": {
        "hello": "Assalamualaikum,",
        "rej_s": "Permohonan AM Network anda {ref}", "rej_b": "Terima kasih kerana mempercayai kami dengan permohonan {ref}. Kami telah membacanya dengan teliti, tetapi buat masa ini kami belum dapat menunjukkannya kepada badan kebajikan. Ini bukan penilaian terhadap diri anda.",
        "rej_reason": "Nota daripada pasukan:", "rej_contact": "Jika ada perubahan, atau anda rasa kami tersalah faham, anda boleh menulis ke contact@amnetwork.io bersama nombor permohonan anda. Semoga Allah memudahkan urusan anda.",
        "lst_s": "Permohonan anda {ref} kini ditunjukkan kepada badan kebajikan", "lst_b": "Permohonan anda {ref} kini ditunjukkan kepada badan kebajikan dan penderma yang bekerjasama dengan AM Network. Setiap mereka memutuskan sendiri siapa yang dibantu, jadi ini belum lagi janji bantuan. Badan yang ingin membantu mungkin menghubungi anda untuk menyemak keadaan anda (dokumen, panggilan atau lawatan).",
        "con_s": "Seorang pemberi ingin membantu permohonan {ref}", "con_b": "Sebuah badan kebajikan atau penderma ingin membantu permohonan anda {ref}. Seperti yang anda setujui, kami telah memberikan maklumat hubungan anda kepada mereka. Mereka akan menghubungi anda terus dan menyemak keadaan anda sendiri. Sila jawab dengan jujur.",
        "status": "Semak peringkat permohonan bila-bila masa: https://amnetwork.io/status/",
        "money": "AM Network tidak pernah meminta wang. Jika ada yang meminta bayaran atas nama kami, itu penipuan.",
        "team": "Pasukan AM Network",
        "rem_s": "Nombor permohonan AM Network anda", "rem_b": "Anda meminta nombor permohonan anda di AM Network (atau permohonan dihantar sekali lagi dengan e-mel ini). Nombor permohonan anda:",
        "rem_again": "Sila jangan hantar permohonan sekali lagi — permohonan berulang tidak mempercepatkan apa-apa dan mungkin ditanda sebagai pendua. Untuk menambah maklumat, tulis ke contact@amnetwork.io bersama nombor ini.",
        "rem_notyou": "Jika anda tidak memintanya, abaikan e-mel ini.",
        "checked": "Setiap permohonan disemak oleh badan kebajikan sebelum sebarang bantuan: dokumen, panggilan atau lawatan. Permohonan dengan maklumat palsu atau yang dihantar berkali-kali dari alamat berbeza akan dikesan dan dibuang.",
    },
    "fr": {
        "hello": "Assalamu alaikum,",
        "rej_s": "Votre demande AM Network {ref}", "rej_b": "Merci de nous avoir confié votre demande {ref}. Nous l'avons lue attentivement, mais pour le moment nous ne pouvons pas la présenter aux associations. Ce n'est pas un jugement sur vous.",
        "rej_reason": "Un mot de l'équipe :", "rej_contact": "Si quelque chose a changé, ou si vous pensez que nous avons mal compris, vous pouvez écrire à contact@amnetwork.io en indiquant votre numéro de référence. Qu'Allah vous facilite les choses.",
        "lst_s": "Votre demande {ref} est maintenant présentée aux associations", "lst_b": "Votre demande {ref} est maintenant présentée aux associations et donateurs qui travaillent avec AM Network. Chacun décide lui-même qui aider : ce n'est donc pas encore une promesse d'aide. Une association qui souhaite aider peut vous contacter pour vérifier votre situation (documents, appel ou visite).",
        "con_s": "Un donateur souhaite aider pour votre demande {ref}", "con_b": "Une association ou un donateur souhaite aider pour votre demande {ref}. Comme vous l'avez accepté, nous lui avons transmis vos coordonnées. Il vous contactera directement et vérifiera votre situation lui-même. Merci de lui répondre honnêtement.",
        "status": "Suivez l'étape de votre demande à tout moment : https://amnetwork.io/status/",
        "money": "AM Network ne demande jamais d'argent. Si quelqu'un exige un paiement en notre nom, c'est une arnaque.",
        "team": "L'équipe AM Network",
        "rem_s": "Votre numéro de référence AM Network", "rem_b": "Vous avez demandé le numéro de votre demande à AM Network (ou une demande a été renvoyée avec cet e-mail). Votre numéro de référence :",
        "rem_again": "Merci de ne pas renvoyer la demande : les demandes répétées n'accélèrent rien et peuvent être marquées comme doublons. Pour ajouter des informations, écrivez à contact@amnetwork.io avec ce numéro.",
        "rem_notyou": "Si vous n'avez rien demandé, ignorez cet e-mail.",
        "checked": "Chaque demande est vérifiée par l'association avant toute aide : documents, appel ou visite. Les demandes contenant de fausses informations ou envoyées de nombreuses fois depuis différentes adresses sont repérées et supprimées.",
    },
    "de": {
        "hello": "Assalamu alaikum,",
        "rej_s": "Ihre AM-Network-Anfrage {ref}", "rej_b": "Danke, dass Sie uns Ihre Anfrage {ref} anvertraut haben. Wir haben sie sorgfältig gelesen, können sie aber derzeit nicht an Organisationen weitergeben. Das ist kein Urteil über Sie.",
        "rej_reason": "Eine Anmerkung des Teams:", "rej_contact": "Wenn sich etwas geändert hat oder Sie meinen, dass wir etwas falsch verstanden haben, schreiben Sie bitte mit Ihrer Nummer an contact@amnetwork.io. Möge Allah es Ihnen leicht machen.",
        "lst_s": "Ihre Anfrage {ref} wird jetzt Organisationen gezeigt", "lst_b": "Ihre Anfrage {ref} wird jetzt Organisationen und Spendern gezeigt, die mit AM Network arbeiten. Jeder entscheidet selbst, wem er hilft — das ist also noch kein Versprechen von Hilfe. Eine Organisation, die helfen möchte, kann Sie kontaktieren, um Ihre Lage zu prüfen (Unterlagen, ein Anruf oder ein Besuch).",
        "con_s": "Ein Spender möchte bei Ihrer Anfrage {ref} helfen", "con_b": "Eine Organisation oder ein Spender möchte bei Ihrer Anfrage {ref} helfen. Wie von Ihnen erlaubt, haben wir Ihre Kontaktdaten weitergegeben. Man wird Sie direkt kontaktieren und Ihre Lage selbst prüfen. Bitte antworten Sie ehrlich.",
        "status": "Den Stand sehen Sie jederzeit: https://amnetwork.io/status/",
        "money": "AM Network verlangt niemals Geld. Wer in unserem Namen Zahlungen fordert, ist ein Betrüger.",
        "team": "Ihr AM-Network-Team",
        "rem_s": "Ihre AM-Network-Nummer", "rem_b": "Sie haben die Nummer Ihrer Anfrage bei AM Network angefordert (oder eine Anfrage wurde mit dieser E-Mail erneut gesendet). Ihre Nummer:",
        "rem_again": "Bitte senden Sie die Anfrage nicht erneut — wiederholte Anfragen beschleunigen nichts und können als Duplikate markiert werden. Um etwas zu ergänzen, schreiben Sie mit dieser Nummer an contact@amnetwork.io.",
        "rem_notyou": "Wenn Sie das nicht angefordert haben, ignorieren Sie diese E-Mail.",
        "checked": "Jede Anfrage wird vor jeder Hilfe von der Organisation geprüft: Unterlagen, ein Anruf oder ein Besuch. Anfragen mit falschen Angaben oder vielfach von verschiedenen Adressen gesendete Anfragen werden erkannt und entfernt.",
    },
}
NOTICE_KINDS = ("rejected", "listed", "connected", "public_ask")

# May a short text be shown on /family/? (matching-12.sql, part 14): subject, what the page is, how to allow it.
PUBLIC_ASK = {
    "en": ("May we show a short text about your request {ref}?",
           "We have opened a page, “Help one family”, so that more people can see requests: https://amnetwork.io/family/ It shows only a short text: no name, photo, town or contact details.",
           "If you agree, open https://amnetwork.io/status/ , enter your number {ref} and this e-mail address, and allow it. This is optional, and you can take it back at any time. Your request stays valid either way. We cannot promise help."),
    "ru": ("Можно показать короткий текст о вашей заявке {ref}?",
           "Мы открыли страницу «Помоги одной семье», чтобы заявки увидело больше людей: https://amnetwork.io/family/ Там только короткий текст: без имени, фото, города и контактов.",
           "Если вы согласны, откройте https://amnetwork.io/status/ , введите номер {ref} и эту почту и разрешите показ. Это необязательно, и согласие можно отозвать в любой момент. Ваша заявка остаётся в силе в любом случае. Обещать помощь мы не можем."),
    "tj": ("Матни кӯтоҳро дар бораи дархости шумо {ref} нишон додан мумкин аст?",
           "Мо саҳифаи «Ба як оила кумак кун»-ро кушодем, то дархостҳоро одамони бештар бинанд: https://amnetwork.io/family/ Дар он танҳо матни кӯтоҳ ҳаст: бе ном, акс, шаҳр ва тамос.",
           "Агар розӣ бошед, https://amnetwork.io/status/ -ро кушоед, рақами {ref} ва ҳамин почтаро нависед ва иҷозат диҳед. Ин ҳатмӣ нест ва розигиро ҳар вақт бозпас гирифтан мумкин аст. Дархости шумо дар ҳар сурат эътибор дорад. Мо кумакро ваъда дода наметавонем."),
    "ar": ("هل يمكننا عرض نص قصير عن طلبك {ref}؟",
           "فتحنا صفحة «ساعد أسرة واحدة» ليطّلع عدد أكبر من الناس على الطلبات: https://amnetwork.io/family/ وهي تعرض نصًا قصيرًا فقط، دون اسم أو صورة أو مدينة أو وسائل اتصال.",
           "إذا كنت موافقًا فافتح https://amnetwork.io/status/ وأدخل رقمك {ref} وهذا البريد الإلكتروني ثم اسمح بالعرض. هذا اختياري، ويمكنك سحب الموافقة في أي وقت. ويبقى طلبك ساريًا في كل الأحوال. ولا يمكننا أن نعد بالمساعدة."),
    "id": ("Bolehkah kami menampilkan teks singkat tentang permohonan Anda {ref}?",
           "Kami membuka halaman “Bantu satu keluarga” agar lebih banyak orang melihat permohonan: https://amnetwork.io/family/ Halaman itu hanya menampilkan teks singkat: tanpa nama, foto, kota, atau kontak.",
           "Jika Anda setuju, buka https://amnetwork.io/status/ , masukkan nomor {ref} dan alamat email ini, lalu izinkan. Ini tidak wajib dan dapat ditarik kapan saja. Permohonan Anda tetap berlaku. Kami tidak dapat menjanjikan bantuan."),
    "tr": ("{ref} numaralı başvurunuz hakkında kısa bir metin gösterebilir miyiz?",
           "Başvuruları daha çok kişi görsün diye “Bir aileye yardım et” sayfasını açtık: https://amnetwork.io/family/ Orada yalnızca kısa bir metin yer alır: isim, fotoğraf, şehir ve iletişim bilgisi yoktur.",
           "Kabul ediyorsanız https://amnetwork.io/status/ sayfasını açın, {ref} numarasını ve bu e-posta adresini girip izin verin. Bu isteğe bağlıdır ve istediğiniz zaman geri alabilirsiniz. Başvurunuz her durumda geçerli kalır. Yardım sözü veremeyiz."),
    "zh": ("可以展示关于您申请 {ref} 的简短文字吗？",
           "我们开设了“帮助一个家庭”页面，让更多人看到申请：https://amnetwork.io/family/ 页面只显示简短文字，不含姓名、照片、城市或联系方式。",
           "如果您同意，请打开 https://amnetwork.io/status/ ，输入编号 {ref} 和此邮箱地址并允许展示。这不是必需的，您可以随时撤回。无论如何，您的申请都继续有效。我们无法承诺一定会有帮助。"),
    "ms": ("Bolehkah kami memaparkan teks ringkas tentang permohonan anda {ref}?",
           "Kami telah membuka halaman “Bantu satu keluarga” supaya lebih ramai orang melihat permohonan: https://amnetwork.io/family/ Halaman itu hanya memaparkan teks ringkas: tanpa nama, foto, bandar atau maklumat hubungan.",
           "Jika anda bersetuju, buka https://amnetwork.io/status/ , masukkan nombor {ref} dan alamat e-mel ini, kemudian benarkan. Ini tidak wajib dan boleh ditarik balik pada bila-bila masa. Permohonan anda tetap sah. Kami tidak dapat menjanjikan bantuan."),
    "fr": ("Pouvons-nous montrer un court texte sur votre demande {ref} ?",
           "Nous avons ouvert la page « Aider une famille » pour que plus de personnes voient les demandes : https://amnetwork.io/family/ Elle ne montre qu’un court texte : ni nom, ni photo, ni ville, ni coordonnées.",
           "Si vous êtes d’accord, ouvrez https://amnetwork.io/status/ , saisissez votre numéro {ref} et cette adresse e-mail, puis donnez votre accord. C’est facultatif et vous pouvez le retirer à tout moment. Votre demande reste valable dans tous les cas. Nous ne pouvons pas promettre une aide."),
    "de": ("Dürfen wir einen kurzen Text über Ihre Anfrage {ref} zeigen?",
           "Wir haben die Seite „Hilf einer Familie“ geöffnet, damit mehr Menschen die Anfragen sehen: https://amnetwork.io/family/ Dort steht nur ein kurzer Text: ohne Namen, Foto, Ort und Kontaktdaten.",
           "Wenn Sie einverstanden sind, öffnen Sie https://amnetwork.io/status/ , geben Sie Ihre Nummer {ref} und diese E-Mail-Adresse ein und erlauben Sie es. Das ist freiwillig und jederzeit widerrufbar. Ihre Anfrage bleibt in jedem Fall gültig. Hilfe können wir nicht versprechen."),
}
# Replies to this letter should reach people, so it comes from the real mailbox.
ASK_FROM = "AM Network <contact@amnetwork.io>"


def _wrap(lang: str, paras: list[str], big: str | None = None, after_big: int = 1) -> str:
    """Simple HTML: paragraphs (already escaped), with an optional big line (the reference) after `after_big`."""
    rtl = lang == "ar"
    out = []
    for i, p in enumerate(paras):
        out.append(p)
        if big is not None and i + 1 == after_big:
            out.append(f'<span style="display:block;font-size:22px;font-weight:bold;letter-spacing:1px;margin:8px 0" dir="ltr">{big}</span>')
    body = "".join(f"<p>{p}</p>" if not p.startswith("<span") else p for p in out)
    return (f'<div dir="{"rtl" if rtl else "ltr"}" style="font-family:Arial,sans-serif;font-size:15px;'
            f'color:#1b2a22;max-width:520px;margin:0 auto;padding:16px">{body}'
            f'<p style="color:#6b7a72;font-size:12px">AM Network · amnetwork.io</p></div>')


def notice_email(kind: str, ref: str, lang: str, reason: str | None = None) -> dict:
    """Subject, text and HTML of a letter to the applicant: rejected · listed · connected · public_ask."""
    import html as _h
    T = NOTICE.get(lang) or NOTICE["en"]
    if kind == "public_ask":
        subject, what, how = PUBLIC_ASK.get(lang) or PUBLIC_ASK["en"]
        paras = [T["hello"], what, how.format(ref=ref), T["money"], T["team"]]
        esc = [_h.escape(p) for p in paras]
        esc[-2] = f"<b>{esc[-2]}</b>"
        return {"subject": subject.format(ref=ref), "text": "\n\n".join(paras) + "\n\nAM Network · amnetwork.io",
                "html": _wrap(lang, esc), "from": ASK_FROM}
    k = {"rejected": "rej", "listed": "lst", "connected": "con"}[kind]
    paras = [T["hello"], T[k + "_b"].format(ref=ref)]
    reason = " ".join(str(reason or "").split())[:300]
    if kind == "rejected":
        if reason:
            paras.append(T["rej_reason"] + " " + reason)
        paras.append(T["rej_contact"])
    paras += [T["status"], T["money"], T["team"]]
    text = "\n\n".join(paras) + "\n\nAM Network · amnetwork.io"
    esc = [_h.escape(p) for p in paras]
    esc[-2] = f"<b>{esc[-2]}</b>"
    return {"subject": T[k + "_s"].format(ref=ref), "text": text, "html": _wrap(lang, esc)}


def reminder_email(refs: list[str], lang: str) -> dict:
    """The reference number(s) of the requests sent with this e-mail."""
    import html as _h
    T = NOTICE.get(lang) or NOTICE["en"]
    refs = [r for r in refs if isinstance(r, str)][:3]
    paras = [T["hello"], T["rem_b"], T["rem_again"], T["status"], T["rem_notyou"], T["money"], T["team"]]
    text = (f"{paras[0]}\n\n{paras[1]}\n\n" + "\n".join(refs) + "\n\n" + "\n\n".join(paras[2:])
            + "\n\nAM Network · amnetwork.io")
    esc = [_h.escape(p) for p in paras]
    esc[5] = f"<b>{esc[5]}</b>"
    return {"subject": T["rem_s"], "text": text, "html": _wrap(lang, esc, big=_h.escape("  ·  ".join(refs)), after_big=2)}


def _send(to: str, msg: dict) -> None:
    key = os.environ.get("RESEND_API_KEY", "").strip()
    if not key:
        raise MailError("RESEND_API_KEY not configured")
    body = {"from": msg.get("from") or os.environ.get("MAIL_FROM", "").strip() or DEFAULT_FROM, "to": [to],
            "subject": msg["subject"], "text": msg["text"], "html": msg["html"]}
    try:
        r = requests.post(RESEND_URL, json=body, timeout=15,
                          headers={"Authorization": "Bearer " + key, "Content-Type": "application/json"})
    except Exception as e:
        raise MailError(f"resend: {type(e).__name__}") from e
    if r.status_code >= 400:
        raise MailError(f"resend: HTTP {r.status_code}: {r.text[:200]}")


def send_notice(to: str, kind: str, ref: str, lang: str, reason: str | None = None) -> None:
    _send(to, notice_email(kind, ref, lang, reason))


def send_reminder(to: str, refs: list[str], lang: str) -> None:
    _send(to, reminder_email(refs, lang))
