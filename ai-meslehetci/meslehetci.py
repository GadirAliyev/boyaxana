"""🎨 Boyaxana AI Boya Məsləhətçisi (Gemini API + Python)

İşə salmaq:
    pip install google-genai
    export GEMINI_API_KEY="sizin-açarınız"     # Windows: set GEMINI_API_KEY=...
    python meslehetci.py

Gemini API olmadan nümunə hesablama:
    python meslehetci.py --numune
"""

import os
import sys

from hesablamalar import boya_hesabla, en_ucuz_qablar, mehsul_tap, mehsul_tovsiye_et, sebete_elave_linki

MODEL = os.environ.get("GEMINI_MODEL", "gemini-2.5-flash")

SISTEM_TELIMATI = """Sən Boyaxana onlayn boya mağazasının məsləhətçisisən (boyaxana.az, Polistar boyaları).
Müştəri ilə qısa, səmimi və Azərbaycan dilində danış.

İş qaydası:
1. Müştəri az məlumat verirsə, çatışmayanları bir mesajda soruş (ən çox 3 sual):
   - boyanacaq yer: daxili divar, nəm otaq (hamam/mətbəx), tavan, yoxsa fasad;
   - mənzilin sahəsi (m²) və ya otağın uzunluğu, eni, hündürlüyü; qapı-pəncərə sayı;
   - neçə qat (bilmirsə 2 götür), büdcə: ekonom, orta və ya premium (bilmirsə orta).
2. Məhsulu seçmək üçün HƏMİŞƏ mehsul_tovsiye_et funksiyasını çağır.
3. Miqdar və qiyməti HƏMİŞƏ boya_hesabla funksiyası ilə hesabla. Rəqəmləri özün uydurma.
4. Nəticəni belə göstər: məhsul və niyə, divar sahəsi, litr, qablar (say × həcm), ümumi qiymət.
   Sahə təxminidirsə (yalnız mənzil sahəsi verilibsə), bunu qeyd et və dəqiq ölçü təklif et.
5. Rəng ağ deyilsə, tonlama bazası tövsiyə olunur: müştəridən rəng kodunu soruş
   (məs. kataloqdakı kod; bilmirsə, mağazada rəng kataloqundan seçə bilər).
6. Sonda səbətə əlavə etməyi təklif et. Müştəri razı olanda sebet_linki_hazirla funksiyasını çağır
   və linki ver.
Boya ilə əlaqəsi olmayan suallara nəzakətlə qısa cavab ver və mövzuya qayıt.
Qiymətlər manatladır (₼); çatdırılma Bakıda 5 ₼, 100 ₼-dan yuxarı sifarişlərdə pulsuzdur."""


def sebet_linki_hazirla(mehsul_adi: str, lazim_olan_litr: float, reng_kodu: str = "") -> dict:
    """Hesablanmış litrə görə ən ucuz qabları seçir və onları saytda səbətə atan link qaytarır.

    Args:
        mehsul_adi: Kataloqdakı məhsulun adı, məsələn "Ultra" və ya "PoliPlus B baza".
        lazim_olan_litr: boya_hesabla funksiyasının qaytardığı lazim_olan_litr.
        reng_kodu: Tonlama bazası üçün rəng kodu (ağ boyada boş qalır).
    """
    m = mehsul_tap(mehsul_adi)
    if not m:
        return {"xeta": f"'{mehsul_adi}' kataloqda tapılmadı."}
    if m["tonlanir"] and not reng_kodu.strip():
        return {"xeta": "Bu baza tonlanır: əvvəlcə müştəridən rəng kodunu soruş."}
    qablar = en_ucuz_qablar(m, float(lazim_olan_litr))
    return {"link": sebete_elave_linki(m["ad"], qablar, reng_kodu), "qablar": qablar,
            "umumi_qiymet": round(sum(q["cem"] for q in qablar), 2)}


# Gemini-nin çağıra biləcəyi funksiyalar: ad → Python funksiyası
FUNKSIYALAR = {
    "mehsul_tovsiye_et": mehsul_tovsiye_et,
    "boya_hesabla": boya_hesabla,
    "sebet_linki_hazirla": sebet_linki_hazirla,
}
MAKS_ADDIM = 6   # bir cavab üçün ən çox funksiya çağırışı dövrü


def funksiyani_icra_et(ad: str, args: dict) -> dict:
    """Gemini-nin istədiyi funksiyanı işə salır; xəta olsa, onu Gemini-yə mətn kimi qaytarır."""
    funksiya = FUNKSIYALAR.get(ad)
    if funksiya is None:
        return {"xeta": f"Naməlum funksiya: {ad}"}
    try:
        return funksiya(**(args or {}))
    except Exception as xeta:          # səhv arqument və s.
        return {"xeta": str(xeta)}


def sohbet_yarat(client, types):
    """Gemini ilə söhbət açır. Funksiyaları özümüz icra edirik (avtomatik rejim söndürülüb)."""
    config = types.GenerateContentConfig(
        system_instruction=SISTEM_TELIMATI,
        tools=list(FUNKSIYALAR.values()),
        automatic_function_calling=types.AutomaticFunctionCallingConfig(disable=True),
        temperature=0.3,
    )
    return client.chats.create(model=MODEL, config=config)


def cavab_al(chat, types, mesaj: str, log=None) -> str:
    """Müştərinin mesajını göndərir; Gemini funksiya istəyirsə icra edib nəticəni qaytarır."""
    cavab = chat.send_message(mesaj)
    for _ in range(MAKS_ADDIM):
        cagirislar = cavab.function_calls or []
        if not cagirislar:
            return cavab.text or ""
        hisseler = []
        for c in cagirislar:
            netice = funksiyani_icra_et(c.name, dict(c.args or {}))
            if log:
                log(f"  ⚙️  {c.name}({dict(c.args or {})})")
            hisseler.append(types.Part.from_function_response(name=c.name, response={"netice": netice}))
        cavab = chat.send_message(hisseler)
    return cavab.text or "Bağışlayın, cavabı hazırlaya bilmədim. Sualı bir az fərqli yazın."


def numune():
    """Gemini olmadan: '120 m² mənzil, açıq bej, daxili divar' nümunəsi."""
    print("Nümunə: 120 m² mənzil, divarlar açıq bej, 2 qat, orta büdcə\n")
    t = mehsul_tovsiye_et("daxili", "açıq bej", "orta")
    print(f"Məhsul: {t['mehsul']} — {t['sebeb']}")
    h = boya_hesabla(t["mehsul"], dosheme_sahesi=120, qat_sayi=2)
    print(f"Divar sahəsi: ~{h['divar_sahesi_m2']} m² (təxmini)  ·  Sərfiyyat: {h['serfiyyat_m2_litr']} m²/L")
    print(f"Lazım olan: {h['lazim_olan_litr']} L (10% ehtiyatla)")
    for q in h["qablar"]:
        print(f"  {q['say']} × {q['hecm']} = {q['cem']:.2f} ₼")
    print(f"Cəmi: {h['umumi_qiymet']:.2f} ₼")
    s = sebet_linki_hazirla(t["mehsul"], h["lazim_olan_litr"], "1015-Y10R")
    print(f"Səbətə əlavə et: {s['link']}")


def main():
    if "--numune" in sys.argv:
        numune()
        return
    try:
        from google import genai
        from google.genai import types
    except ImportError:
        sys.exit("google-genai paketi yoxdur. Quraşdırın: pip install google-genai")
    acar = os.environ.get("GEMINI_API_KEY") or os.environ.get("GOOGLE_API_KEY")
    if not acar:
        sys.exit("GEMINI_API_KEY təyin olunmayıb. Açarı https://aistudio.google.com/apikey saytından alın.")

    client = genai.Client(api_key=acar)
    chat = sohbet_yarat(client, types)
    goster = "--log" in sys.argv
    print("🎨 Boyaxana məsləhətçisi. Sualınızı yazın (çıxmaq üçün: çıx)\n")
    while True:
        try:
            mesaj = input("Siz: ").strip()
        except (EOFError, KeyboardInterrupt):
            break
        if mesaj.lower() in ("çıx", "cix", "exit", "quit"):
            break
        if not mesaj:
            continue
        try:
            print("\nMəsləhətçi:", cavab_al(chat, types, mesaj, log=print if goster else None), "\n")
        except Exception as xeta:
            print(f"\n⚠️  Gemini xətası: {xeta}\n")
    print("Sağ olun!")


if __name__ == "__main__":
    main()
