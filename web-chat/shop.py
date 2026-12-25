"""Web tools. Only catalogue rows can supply SKUs, colours, sizes or prices."""
import math
from urllib.parse import quote

import hesablamalar as H
from katalog import MEHSULLAR, KATEQORIYALAR

PRODUCTS = {m["ad"]: m for m in MEHSULLAR}
# Global indices in site/index.html, not positions in an individual product's list.
COLORS = ("Ağ", "Qara", "Yaşıl", "Mavi", "Sarı", "Qırmızı", "Boz")
INDEX = "\n".join(f'{KATEQORIYALAR[m["kateqoriya"]]} | {m["ad"]} | {m["tesvir"]}'
                  for m in MEHSULLAR)
# Indices 7–30 follow the swatches in site/index.html. Keep 0–6 for ready paints.
LIGHT = ("Fil sümüyü", "Krem", "Açıq bej", "Qum", "Şaftalı", "Pudra", "Açıq boz", "Duman",
         "Açıq mavi", "Lavanda", "Nanə", "Açıq yaşıl")
DARK = ("Antrasit", "Tünd boz", "Qəhvəyi", "Terrakota", "Bordo", "Qırmızı", "Tünd göy",
        "Mavi", "Petrol", "Tünd yaşıl", "Zeytun", "Oxra")
PALETTE = LIGHT + DARK
TINT_PERCENT = 10


def colour_key(label):
    return label.translate(str.maketrans("əƏıİşŞçÇğĞöÖüÜ", "eEiIsScCgGoOuU")).strip().lower()


SWATCHES = {colour_key(label): label for label in PALETTE}


def painted(m):
    return m["kateqoriya"] in ("int", "ext") and not m["tonlanir"]


def priced(m, color):
    # Never mutate the source catalogue or reprice a previously calculated pack.
    if m["id"] not in (15, 22) and not (painted(m) and color in DARK):
        return m
    packs = []
    for pack in m["qablar"]:
        cents = round(pack["qiymet"] * 100)
        fee = (cents * TINT_PERCENT + 50) // 100
        packs.append(dict(pack, qiymet=(cents + fee) / 100, tonlama=fee / 100))
    return dict(m, qablar=packs, tonlama_faizi=TINT_PERCENT)


ALIASES = {"hamam":"nəm", "mətbəx":"nəm", "nəm otaq":"nəm", "nem":"nəm",
           "xarici":"fasad", "eksteryer":"fasad", "bayır":"fasad", "interyer":"daxili"}
DEFAULTS = {"astar":"Premier Astar", "fasad macunu":"Exterior akril macun",
            "sintetik":"Parlaq Boya", "antipas":"Antipas Boya", "parket":"Parket Lak Parlaq",
            "vernik":"Yat Vernik", "sellülozik":"Sellülozik Boya", "yapışqan":"PoliTutgal"}


def mehsul_melumati(mehsul_adi: str, reng: str = "") -> dict:
    """Seçilmiş məhsulun təsviri, mövcud rəngləri, qabları və qiymətləri."""
    m = PRODUCTS[mehsul_adi]
    info = priced(m, ready_color(m, reng) if reng else "").copy()
    if painted(m):
        info.update(rengler=["Ağ", *PALETTE], tund_tonlar=list(DARK), tund_ton_faizi=TINT_PERCENT)
    return info


def mehsul_tovsiye_et(yer: str, reng: str = "", budce: str = "orta") -> dict:
    """Yer: daxili, fasad, nəm, tavan, astar, fasad macunu, sintetik, antipas, parket, vernik, sellülozik, yapışqan."""
    yer = yer.strip().lower()
    yer = ALIASES.get(yer, yer)
    if yer in DEFAULTS:
        name = DEFAULTS[yer]
    elif yer in H.TOVSIYE_CEDVELI:
        if colour_key(reng) in SWATCHES:
            name = H.TOVSIYE_CEDVELI[yer].get(budce, H.TOVSIYE_CEDVELI[yer]["orta"])
        elif yer in ("tavan", "nəm") and H.reng_bazasi(reng) != "ağ":
            return {"xeta":"Bu səth üçün rəngli bazanı mağaza ilə dəqiqləşdirin."}
        else:
            name = H.mehsul_tovsiye_et(yer, reng, budce)["mehsul"]
    else:
        return {"xeta":"Hansı səth üçün olduğunu dəqiqləşdirin."}
    color = ready_color(PRODUCTS[name], reng)
    return dict(mehsul_melumati(name, color), mehsul=name, reng=color)


def ready_color(m, reng):
    if m["tonlanir"]:
        return ""
    if painted(m) and reng:
        key = colour_key(reng)
        if key in SWATCHES:
            return SWATCHES[key]
        if key == "ag":
            return "Ağ"
        raise ValueError("Palitradan çalar seçin. " + ", ".join(PALETTE))
    choices = m["rengler"]
    if not reng:
        if len(choices) > 1:
            raise ValueError("Rəngi seçin. Mövcud rənglər: " + ", ".join(choices))
        return choices[0] if choices else ""
    for color in choices:
        if color.lower() == reng.strip().lower():
            return color
    raise ValueError("Bu rəng kataloqda yoxdur. " + (", ".join(choices) or "Mağaza ilə dəqiqləşdirin."))


def qab_sec(mehsul_adi: str, hecm: str, say: int = 1, reng: str = "") -> dict:
    """Alıcının seçdiyi konkret qab, məsələn 10 kq və ya 2.5 L. Sərfiyyat hesablamır."""
    m = PRODUCTS[mehsul_adi]
    color = ready_color(m, reng)
    m = priced(m, color)
    size = hecm.replace(",", ".").replace(" ", "").lower()
    for i, q in enumerate(m["qablar"]):
        if size == q["hecm"].replace(" ", "").lower():
            pack = dict(q, olcu_indeksi=i, say=int(say), cem=round(say*q["qiymet"], 2))
            return dict(mehsul=mehsul_adi, qablar=[pack], umumi_qiymet=pack["cem"],
                        reng=color)
    return {"xeta":"Bu qab yoxdur.", "secimler":m["qablar"]}


def boya_hesabla(mehsul_adi: str, sahe_m2: float = 0, yer: str = "", reng: str = "",
                 dosheme_sahesi: float = 0, uzunluq: float = 0, en: float = 0,
                 hundurluk: float = 0, qapi_pencere_sayi: int = 0, qat_sayi: int = 2,
                 perimetr: float = 0, acilis_sahesi_m2: float = 0) -> dict:
    """sahe_m2 birbaşa boyanacaq sahədir. dosheme_sahesi yalnız mənzilin döşəməsidir.
    yer: daxili, nəm, fasad, tavan, səth. Fasad və divar üçün sahe_m2 əvəzinə
    perimetr və hundurluk (metrlə), varsa acilis_sahesi_m2 (qapı və pəncərələrin ümumi sahəsi) ver.
    Otağın uzunluğu və eni divarlar üçün perimetrə, tavan üçün sahəyə çevrilir.
    """
    m = PRODUCTS[mehsul_adi]
    cat = m["kateqoriya"]
    yer = yer.strip().lower()
    default = "tavan" if mehsul_adi == "PoliTavan" else {"int":"daxili", "ext":"fasad"}.get(cat, "səth")
    yer = ALIASES.get(yer, yer) or default
    if yer not in ("səth", "daxili", "nəm", "tavan", "fasad"):
        return {"xeta":"Səthi dəqiqləşdirin."}
    if ((cat == "int" and yer == "fasad") or (cat == "ext" and yer in ("daxili","tavan","nəm"))
            or (mehsul_adi == "PoliTavan" and yer != "tavan")):
        return {"xeta":"Bu məhsul verilən səthə uyğun deyil."}
    color = ready_color(m, reng)
    m = priced(m, color)
    rate = m["serfiyyat_m2_litr"]
    # Use the existing water-based estimate only for tint bases and ceiling paint.
    if not rate and not (m["tonlanir"] or mehsul_adi == "PoliTavan"):
        return {"mehsul":mehsul_adi, "secimler":m["qablar"], "serfiyyat_yoxdur":True}
    if sum(map(bool,(sahe_m2, dosheme_sahesi, uzunluq or en, perimetr))) != 1 or bool(uzunluq) != bool(en):
        return {"xeta":"Boyanacaq sahəni m² ilə dəqiqləşdirin."}
    if acilis_sahesi_m2 and not perimetr:
        return {"xeta":"Açılışları yalnız perimetr hesabında ayrıca göstərin."}
    if perimetr:
        if yer not in ("fasad", "daxili", "nəm"):
            return {"xeta":"Perimetr hesabı divar və fasad üçündür."}
        if hundurluk <= 0:
            return {"xeta":"Divarın hündürlüyü neçə metrdir?"}
        gross = round(perimetr * hundurluk, 4)
        if not 0 <= acilis_sahesi_m2 < gross:
            return {"xeta":"Qapı-pəncərə sahəsi ümumi sahədən az olmalıdır."}
        area = round(gross - acilis_sahesi_m2, 4)
        if area > CAPS["sahe_m2"]:
            return {"xeta":"Böyük sahə üçün miqdarı mağaza ilə dəqiqləşdirin."}
    elif sahe_m2:
        area = sahe_m2
    elif yer == "tavan":
        area = dosheme_sahesi or uzunluq * en
    elif yer in ("daxili","nəm") and cat == "int":
        area = H.divar_sahesi(dosheme_sahesi, uzunluq, en, hundurluk or 2.7, qapi_pencere_sayi)
    else:
        return {"xeta":"Birbaşa örtüləcək səthin sahəsini m² ilə soruşun."}
    rate = rate or H.STANDART_SERFIYYAT
    litres = H.lazim_olan_litr(area, qat_sayi, rate)
    if not 0 < litres <= 220:
        return {"xeta":"Sahəni və miqdarı mağaza ilə dəqiqləşdirin."}
    packs = H.en_ucuz_qablar(m, litres)
    return dict(mehsul=mehsul_adi, reng=color, sahe_m2=area, qat_sayi=int(qat_sayi),
                lazim_olan_litr=litres, qablar=packs, umumi_qiymet=round(sum(q["cem"] for q in packs),2),
                texmini_norma=not m["serfiyyat_m2_litr"], perimetr=perimetr,
                hundurluk=hundurluk, acilis_sahesi_m2=acilis_sahesi_m2)


TOOLS = {fn.__name__:fn for fn in (mehsul_tovsiye_et, mehsul_melumati, boya_hesabla, qab_sec)}
CAPS = dict(sahe_m2=1500, dosheme_sahesi=300, uzunluq=25, en=25, hundurluk=100,
            perimetr=1500, acilis_sahesi_m2=1500,
            qapi_pencere_sayi=40, qat_sayi=4, say=999)


def checked_call(name, args):
    if name not in TOOLS or not isinstance(args, dict):
        return {"xeta":"Funksiya tapılmadı."}
    for k, v in args.items():
        if k in CAPS:
            if (type(v) not in (float,int) or not 0 <= v <= CAPS[k] or not math.isfinite(v)
                    or (k in ("say","qat_sayi","qapi_pencere_sayi") and int(v) != v)
                    or (k in ("say","qat_sayi","hundurluk") and v == 0)):
                return {"xeta":"Ölçü və ya say həddən kənardır."}
        elif not isinstance(v, str) or len(v) > 100:
            return {"xeta":"Məhsul məlumatını dəqiqləşdirin."}
    if name != "mehsul_tovsiye_et" and args.get("mehsul_adi") not in PRODUCTS:
        return {"xeta":"Məhsulun kataloqdakı tam adını seçin."}
    try:
        return TOOLS[name](**args)
    except ValueError as error:
        return {"xeta":str(error)}
    except TypeError:
        return {"xeta":"Funksiyanın parametrlərini yoxlayın."}


def cart_hash(m, packs, color, code):
    if painted(m) and color in PALETTE:
        index = len(COLORS) + PALETTE.index(color)
    else:
        index = COLORS.index(color) if color else 0
    suffix = "." + quote(code, safe="") if code else ""
    return "add=" + ",".join(f'{m["id"]}.{q["olcu_indeksi"]}.{index}.{q["say"]}{suffix}' for q in packs)
