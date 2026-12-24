"""Boya məsləhətçisinin hesablama funksiyaları.

Bu funksiyalar süni intellektdən asılı deyil: eyni girişə həmişə eyni cavab verir.
Gemini yalnız müştəri ilə danışır və lazım olanda bu funksiyaları çağırır.
Qiymət və litr hesablamasını AI özü "təxmin" etmir — hamısı burada hesablanır.
"""

import math
from urllib.parse import quote

from katalog import MEHSULLAR

SAYT = "https://boyaxana.az"
STANDART_SERFIYYAT = 10      # m²/L — sərfiyyatı yazılmayan su əsaslı boyalar üçün
KQ_LITR = 1.4                # su əsaslı boyalarda 1 litr ≈ 1.4 kq
DIVAR_EMSALI = 2.5           # mənzilin döşəmə sahəsi → divar sahəsi (qapı-pəncərə çıxılmış, təxmini)
EHTIYAT = 1.10               # 10% ehtiyat

# Rəng sözləri → hansı baza lazımdır
ACIQ_RENGLER = {"bej", "krem", "fil sümüyü", "fildişi", "süd", "qum", "açıq boz", "açıq mavi", "açıq yaşıl",
                "pudra", "çəhrayı", "şampan", "vanil", "pastel", "açıq"}
TUND_RENGLER = {"tünd", "qırmızı", "göy", "mavi", "yaşıl", "qəhvəyi", "bordo", "qara", "antrasit",
                "narıncı", "sarı", "zeytun", "terrakota"}
AG_SOZLER = {"ağ", "beyaz", "qar ağı"}

# Yerə və büdcəyə görə məhsul seçimi (dictionary içində dictionary)
TOVSIYE_CEDVELI = {
    "daxili": {"ekonom": "PoliPlastic", "orta": "PoliPlus", "premium": "Ultra"},
    "nəm":    {"ekonom": "PoliSutut",   "orta": "PoliSutut", "premium": "Ultra"},
    "tavan":  {"ekonom": "PoliTavan",   "orta": "PoliTavan", "premium": "PoliPlus"},
    "fasad":  {"ekonom": "PoliAkril",   "orta": "PoliAkril", "premium": "Polisilan"},
}
BAZALAR = {
    ("daxili", "B"): "PoliPlus B baza", ("daxili", "C"): "PoliPlus C baza",
    ("fasad", "B"): "PoliAkril B baza", ("fasad", "C"): "PoliAkril C baza",
}


def mehsul_tap(ad: str) -> dict | None:
    """Kataloqdan məhsulu adına görə tapır (böyük-kiçik hərf fərq etmir)."""
    ad = ad.strip().lower()
    for m in MEHSULLAR:
        if m["ad"].lower() == ad:
            return m
    for m in MEHSULLAR:
        if ad in m["ad"].lower():
            return m
    return None


def qab_litri(hecm: str) -> float:
    """'2.5 L' → 2.5, '10 kq' → ~7.1 litr."""
    reqem, vahid = hecm.split()
    reqem = float(reqem)
    return round(reqem / KQ_LITR, 2) if vahid == "kq" else reqem


def reng_bazasi(reng: str) -> str:
    """Rəngə görə hansı boya lazımdır: 'ağ', 'B' (açıq tonlar) və ya 'C' (tünd tonlar).

    Set əməliyyatları: `in` (üzvlük) və `&` (kəsişmə).
    """
    r = reng.strip().lower()
    sozler = set(r.replace(",", " ").split())          # "tünd yaşıl" → {"tünd", "yaşıl"}
    if not r or r in AG_SOZLER:
        return "ağ"
    if r in ACIQ_RENGLER or "açıq" in sozler:
        return "B"
    if sozler & TUND_RENGLER:                           # ortaq söz varsa → tünd rəng
        return "C"
    return "B"   # bej, krem, pastel və digər açıq tonlar


def movcud_rengler() -> set:
    """Kataloqdakı bütün hazır rənglər (təkrarsız) — set comprehension."""
    return {reng for m in MEHSULLAR for reng in m["rengler"]}


def divar_sahesi(dosheme_sahesi: float = 0, uzunluq: float = 0, en: float = 0,
                 hundurluk: float = 2.7, qapi_pencere_sayi: int = 0) -> float:
    """Boyanacaq divar sahəsi (m²).

    Otağın ölçüləri verilibsə dəqiq hesablayır, yalnız mənzilin sahəsi verilibsə təxmin edir.
    """
    if uzunluq > 0 and en > 0:
        sahe = 2 * (uzunluq + en) * hundurluk - qapi_pencere_sayi * 1.8
    else:
        sahe = dosheme_sahesi * DIVAR_EMSALI * (hundurluk / 2.7)
    return round(max(sahe, 0), 1)


def lazim_olan_litr(sahe: float, qat_sayi: int, serfiyyat: float) -> float:
    """Sahə, qat sayı və sərfiyyata görə lazım olan litr (10% ehtiyatla)."""
    return round(sahe * qat_sayi / serfiyyat * EHTIYAT, 1)


def en_ucuz_qablar(mehsul: dict, litr: float) -> list[dict]:
    """Lazım olan litri ən ucuz qiymətə örtən qab kombinasiyasını tapır.

    Bütün mümkün say kombinasiyalarını yoxlayır (məs. 2×15 L + 1×2.5 L).
    """
    qablar = [(q["hecm"], qab_litri(q["hecm"]), q["qiymet"]) for q in mehsul["qablar"]]
    en_yaxsi, en_yaxsi_qiymet = None, math.inf

    # İri qablardan başla, son ölçü üçün yalnız qalan miqdarı örtən say lazımdır.
    sira = sorted(range(len(qablar)), key=lambda i: qablar[i][1], reverse=True)

    def yoxla(i, qalan, secim, qiymet):
        nonlocal en_yaxsi, en_yaxsi_qiymet
        if qiymet >= en_yaxsi_qiymet:
            return
        if qalan <= 0:
            en_yaxsi, en_yaxsi_qiymet = list(secim), qiymet
            return
        if i == len(qablar):
            return
        indeks = sira[i]
        _, litr_qab, q = qablar[indeks]
        maks = math.ceil(round(qalan / litr_qab, 10))
        saylar = [maks] if i == len(qablar) - 1 else range(maks, -1, -1)
        for say in saylar:
            secim.append((indeks, say))
            yoxla(i + 1, round(qalan - say * litr_qab, 10), secim, qiymet + say * q)
            secim.pop()

    yoxla(0, litr, [], 0)
    netice = []
    for i, say in sorted(en_yaxsi or []):
        if say:
            hecm, l, q = qablar[i]
            netice.append({"hecm": hecm, "olcu_indeksi": i, "say": say, "qiymet": q, "cem": round(say * q, 2)})
    return netice


def mehsul_tovsiye_et(yer: str, reng: str = "ağ", budce: str = "orta") -> dict:
    """Yerə (daxili/nəm/tavan/fasad), rəngə və büdcəyə (ekonom/orta/premium) görə boya seçir."""
    yer = yer.strip().lower()
    if yer in ("hamam", "mətbəx", "nem", "nəm otaq", "rütubətli"):
        yer = "nəm"
    if yer in ("xarici", "eksteryer", "bayır", "fasad"):
        yer = "fasad"
    if yer not in TOVSIYE_CEDVELI:
        yer = "daxili"
    budce = budce if budce in ("ekonom", "orta", "premium") else "orta"

    baza = reng_bazasi(reng)
    if baza == "ağ" or yer == "tavan":
        ad = TOVSIYE_CEDVELI[yer][budce]
        sebeb = f"{yer} üçün {budce} seqmentdə ağ boya"
    else:
        ad = BAZALAR[("fasad" if yer == "fasad" else "daxili", baza)]
        sebeb = (f"'{reng}' {'açıq' if baza == 'B' else 'tünd'} rəngdir: {baza} bazası "
                 f"rəng koduna görə maşınla tonlanır")
    m = mehsul_tap(ad)
    return {"mehsul": m["ad"], "id": m["id"], "sebeb": sebeb, "tonlama_lazimdir": m["tonlanir"],
            "serfiyyat_m2_litr": m["serfiyyat_m2_litr"] or STANDART_SERFIYYAT, "tesvir": m["tesvir"]}


def boya_hesabla(mehsul_adi: str, dosheme_sahesi: float = 0, uzunluq: float = 0, en: float = 0,
                 hundurluk: float = 2.7, qapi_pencere_sayi: int = 0, qat_sayi: int = 2) -> dict:
    """Boya miqdarını, qabları və ümumi qiyməti hesablayır."""
    m = mehsul_tap(mehsul_adi)
    if not m:
        return {"xeta": f"'{mehsul_adi}' kataloqda tapılmadı."}
    qat_sayi = max(1, min(int(qat_sayi), 4))
    sahe = divar_sahesi(dosheme_sahesi, uzunluq, en, hundurluk, qapi_pencere_sayi)
    if sahe <= 0:
        return {"xeta": "Sahəni hesablamaq üçün mənzilin sahəsi və ya otağın ölçüləri lazımdır."}
    serfiyyat = m["serfiyyat_m2_litr"] or STANDART_SERFIYYAT
    litr = lazim_olan_litr(sahe, qat_sayi, serfiyyat)
    qablar = en_ucuz_qablar(m, litr)
    return {
        "mehsul": m["ad"], "id": m["id"], "divar_sahesi_m2": sahe,
        "sahe_texminidir": not (uzunluq and en), "qat_sayi": qat_sayi, "serfiyyat_m2_litr": serfiyyat,
        "lazim_olan_litr": litr, "qablar": qablar, "umumi_qiymet": round(sum(q["cem"] for q in qablar), 2),
    }


def sebet_linki(mehsul_adi: str, olcu_indeksi: int, say: int, reng_kodu: str = "") -> str:
    """Saytda məhsulu səbətə atan link: boyaxana.az/#add=ID.ÖLÇÜ.RƏNG.SAY[.KOD]"""
    m = mehsul_tap(mehsul_adi)
    if not m or not (0 <= olcu_indeksi < len(m["qablar"])):
        return ""
    hisse = f"{m['id']}.{olcu_indeksi}.0.{max(1, int(say))}"
    if reng_kodu:
        hisse += "." + quote(reng_kodu.strip(), safe="")
    return f"{SAYT}/#add={hisse}"


def sebete_elave_linki(mehsul_adi: str, qablar: list, reng_kodu: str = "") -> str:
    """boya_hesabla()-nın qaytardığı qabların hamısını bir linkdə səbətə atır."""
    m = mehsul_tap(mehsul_adi)
    if not m:
        return ""
    hisseler = []
    for q in qablar:
        h = f"{m['id']}.{int(q['olcu_indeksi'])}.0.{max(1, int(q['say']))}"
        if reng_kodu:
            h += "." + quote(reng_kodu.strip(), safe="")
        hisseler.append(h)
    return f"{SAYT}/#add=" + ",".join(hisseler)
