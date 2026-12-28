"""Çatdan operatora ötürmə: müştərinin nömrəsi və mesajı Telegram-a göndərilir.

Bu hissədə AI yoxdur: istək açar sözlərlə tanınır, nömrə Gemini-yə ötürülmür.
Telegram mesajı qəbul etməyibsə, müştəriyə "ötürüldü" deyilmir.
"""
import json
import os
import re
import urllib.request

ASCII = str.maketrans("əƏıİşŞçÇğĞöÖüÜ", "eEiIsScCgGoOuU")
ASK = "Sizi operatora ötürüm. Telefon nömrənizi yazın, məsələn, 050 123 45 67. Nömrə yalnız operatora göndərilir."
BAD_PHONE = "Nömrə tam deyil. Zəhmət olmasa belə yazın: 050 123 45 67."
SENT = "Mesajınız operatora ötürüldü. Yazdığınız nömrə ilə iş vaxtında (həftə içi 09:00–18:00, şənbə 15:00-a qədər) sizinlə əlaqə saxlayacaq."
FAILED = "Mesajı operatora ötürə bilmədim. Saytın aşağısındakı əlaqə məlumatları ilə bizə yazın."

# (+994 | 994 | 0) + 9 rəqəm; aralarında boşluq, tire və mötərizə ola bilər.
LIMIT = "Müraciətiniz artıq qəbul olunub. Yenisini bir saatdan sonra göndərə bilərsiniz."

RU = {
    ASK: "Передам вас оператору. Напишите номер телефона, например, 050 123 45 67. Номер увидит только оператор.",
    BAD_PHONE: "Номер неполный. Пожалуйста, напишите так: 050 123 45 67.",
    SENT: "Сообщение передано оператору. Он свяжется с вами по указанному номеру в рабочее время (будни 09:00–18:00, суббота до 15:00).",
    FAILED: "Не удалось передать сообщение оператору. Напишите нам по контактам внизу сайта.",
}
GOZLEYIR = {ASK, BAD_PHONE, RU[ASK], RU[BAD_PHONE]}


def rusca(turns):
    """Müştərinin son hərfli mesajı kirillə yazılıbsa, rusca cavab verilir."""
    for text in reversed(turns[::2]):
        if re.search(r"[^\W\d_]{2}", text):
            return bool(re.search(r"[а-яё]{2}", text, re.I))
    return False


PHONE = re.compile(r"(?<!\d)(?:\+?994|0)(?:[\s()-]*\d){9}(?!\d)")
SEBEBLER = {
    "Şikayət": r"sikayet|жалоб|\bcomplain",
    "Qaytarma": r"qaytarmaq iste|geri qaytar|вернуть|возврат|\brefund|\breturn (?:the|my|a|this) ",
    "Sifariş statusu": r"sifaris\w* (?:harada|hardadi|ne vaxt|ne zaman|gelme|gelib|gecik)"
                       r"|(?:где|когда)[^.?!]{0,30}заказ|статус заказа|where is my order|order status",
    "Operator istəyi": r"\boperator|canli (?:insan|adam|destek)|insanla danis|"
                       r"\bоператор|позвоните|живой человек|call me|human agent|speak to (?:a|an) (?:person|human)|"
                       r"mene zeng|zeng ed(?:in|erdiniz)|menimle elaqe",
}


def normal(text):
    return text.translate(ASCII).lower()


def sebeb_tap(text):
    text = normal(text)
    for ad, sablon in SEBEBLER.items():
        if re.search(sablon, text):
            return ad
    return ""


def nomre_tap(text):
    m = PHONE.search(text)
    return "+994" + re.sub(r"\D", "", m[0])[-9:] if m else ""


def nomresiz(text):
    """Gemini-yə gedən mətndən telefon nömrəsini çıxarır."""
    return PHONE.sub("[nömrə]", text)


def telegrama_gonder(text):
    token = os.getenv("TELEGRAM_TOKEN", "").strip()
    ids = [i.strip() for i in os.getenv("TELEGRAM_CHAT_ID", "").split(",") if i.strip()]
    ok = False
    for chat_id in ids if token else []:
        body = json.dumps({"chat_id": chat_id, "text": text[:3500]}).encode()
        req = urllib.request.Request(f"https://api.telegram.org/bot{token}/sendMessage", body,
                                     {"Content-Type": "application/json"})
        try:
            with urllib.request.urlopen(req, timeout=8) as res:
                ok = json.load(res).get("ok") is True or ok
        except Exception as error:
            # Xətanın mətnində token olan ünvan ola bilər: yalnız növünü yazırıq.
            print("Telegram xətası:", type(error).__name__, flush=True)
    return ok


def operator_isi(turns):
    """(Gemini-siz cavablanır?, Telegram-a mesaj gedəcək?)"""
    sebeb, nomre = sebeb_tap(turns[-1]), nomre_tap(turns[-1])
    gozleyir = len(turns) >= 3 and turns[-2] in GOZLEYIR
    gedir = bool(nomre and (sebeb or gozleyir))
    return bool(sebeb) or gedir, gedir


def operator_cavabi(turns):
    out = _operator_cavabi(turns)
    if out and rusca(turns):
        out["answer"] = RU.get(out["answer"], out["answer"])
    return out


def _operator_cavabi(turns):
    """Operator lazımdırsa cavab qaytarır, əks halda None (söhbət adi qaydada davam edir)."""
    message = turns[-1]
    gozleyir = len(turns) >= 3 and turns[-2] in GOZLEYIR
    sebeb, nomre = sebeb_tap(message), nomre_tap(message)
    if not sebeb and not gozleyir:
        return None
    if not nomre:
        if gozleyir and len(re.findall(r"\d", message)) >= 5 and not re.search(r"[^\W\d]{2}", message):
            return {"answer": BAD_PHONE, "cart": ""}
        return {"answer": ASK, "cart": ""} if sebeb else None
    musteri = turns[::2]
    if not sebeb:
        sebeb = next((s for s in map(sebeb_tap, reversed(musteri)) if s), "Operator istəyi")
    text = "\n".join([f"🙋 Çatdan müraciət: {sebeb}", f"📞 {nomre}", "", "Müştərinin mesajları:",
                      *("• " + t.strip() for t in musteri[-4:])])
    return {"answer": SENT if telegrama_gonder(text) else FAILED, "cart": ""}
