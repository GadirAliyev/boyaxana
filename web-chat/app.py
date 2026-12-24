"""Small HTTP adapter for the existing Boyaxana CLI. No account/order access."""
import os, sys, json, re, time, threading, math
from pathlib import Path
from collections import defaultdict, deque
from fastapi import FastAPI, Request, HTTPException
from fastapi.responses import HTMLResponse
from fastapi.middleware.cors import CORSMiddleware
from fastapi.staticfiles import StaticFiles
from starlette.concurrency import run_in_threadpool

ROOT = Path(__file__).resolve().parent.parent
sys.path.insert(0, str(ROOT / 'ai-meslehetci'))
os.environ.setdefault("GEMINI_MODEL", "gemini-3.5-flash-lite")
import meslehetci as M
import hesablamalar as H

app = FastAPI(docs_url=None, redoc_url=None, openapi_url=None)
origins = {"https://boyaxana.az", "https://www.boyaxana.az",
           "http://127.0.0.1:8000", "http://localhost:8000"}
if os.getenv("RENDER_EXTERNAL_URL"):
    origins.add(os.environ["RENDER_EXTERNAL_URL"].rstrip("/"))
app.add_middleware(CORSMiddleware,allow_origins=list(origins),allow_methods=["GET","POST"],
                   allow_headers=["Content-Type"])
hits = defaultdict(deque)
lock = threading.Lock()
key = os.getenv("GEMINI_API_KEY") or os.getenv("GOOGLE_API_KEY")
allowed = set(H.TOVSIYE_CEDVELI['daxili'].values()) | {
    product for (area, _), product in H.BAZALAR.items() if area == 'daxili'
}

def limit(req):
    now=time.monotonic()
    ip=req.client.host if req.client else "local"
    with lock:
        for k in list(hits):
            while hits[k] and hits[k][0] <= now-60:
                hits[k].popleft()
            if not hits[k]:
                del hits[k]
        if len(hits[ip]) >= 8 or len(hits["*"]) >= 40:
            raise HTTPException(429)
        for k in (ip,"*"):
            hits[k].append(now)

def checked_call(name, args):
    if name == "mehsul_tovsiye_et" and str(args.get("yer", "")).strip().lower() != "daxili":
        return {"xeta":"Bu çat yalnız daxili divarlar üçündür."}

    if name in ("boya_hesabla","sebet_linki_hazirla"):
        if not isinstance(args.get("mehsul_adi"), str) or args["mehsul_adi"] not in allowed:
            return {"xeta":"Kataloqdan dəqiq divar boyası adını seçin."}
        if name == "sebet_linki_hazirla" and not H.mehsul_tap(args["mehsul_adi"])["tonlanir"]:
            args = dict(args, reng_kodu="")
        for k, cap in dict(dosheme_sahesi=300,uzunluq=25,en=25,hundurluk=5,
                           qapi_pencere_sayi=40,qat_sayi=4,lazim_olan_litr=220).items():
            val=args.get(k,0)
            if type(val) not in (float,int) or not 0<=val<=cap or not math.isfinite(val):
                return {"xeta":"Ölçü həddən kənardır. Mağaza ilə dəqiqləşdirin."}
        if name=="sebet_linki_hazirla" and not args.get("lazim_olan_litr"):
            return {"xeta":"Əvvəlcə boya miqdarını hesablayın."}
        if args.get("reng_kodu") and not re.fullmatch(r"[a-zA-Z0-9 -]{1,30}",args["reng_kodu"]):
            return {"xeta":"Rəng kodunu kataloq üzrə dəqiqləşdirin."}
    return M.funksiyani_icra_et(name,args)

# A quote is a preview. Only the existing site button changes the customer's cart.
WEB_PROMPT = """Sən Boyaxana mağazasının daxili divar boyası üzrə məsləhətçisisən.
Azərbaycan dilində sadə mətnlə, ən çox iki qısa cümlə ilə cavab ver. Ulduz, başlıq,
link və texniki izah yazma. Yalnız verilən suala cavab ver. Çatışmayan vacib
məlumatı bir dəfə soruş. Əvvəl verilmiş məlumatı yenidən istəmə.
Ən çox bir sual ver və yalnız sahə və ya otaq ölçüsü olmadan hesablamaq mümkün
deyilsə soruş. Qalanını özün götür: rəng deyilməyibsə ağ, büdcə deyilməyibsə orta,
qat sayı deyilməyibsə 2, hündürlük deyilməyibsə 2,7 m.
Məhsul seçimi üçün mehsul_tovsiye_et çağır. Rəngi Azərbaycan əlifbasında,
kiçik hərflə və durğu işarəsiz ötür. Tavan, nəm otaq və fasad
üçün hesab vermə. Mənzilin döşəmə sahəsini divar sahəsi ilə qarışdırma.
Miqdar və qiymət üçün həmişə boya_hesabla çağır. Nəticəni sayt özü göstərir.
Səbətə əlavə etməyi soruşma, təkrar təsdiq istəmə. Müştəri əlavə etmək istəyirsə
əvvəlki təkliflə sebet_linki_hazirla çağır. Ağ boya üçün kod boş qalır.
Rəng kodunu soruşma və uydurma: müştəri kodu özü yazıbsa, onu olduğu kimi istifadə et;
yazmayıbsa, dəqiq tonu operator zəng edəndə müştəri ilə birlikdə seçir. Səbətə yalnız müştəri
düyməni basanda məhsul düşür. Səbətə əlavə etdiyini və ya sistemi yenilədiyini
demə. Çatdırılmanı yalnız bu haqda soruşanda izah et. Bakı 5 ₼, Sumqayıt və
Abşeron 8 ₼, 100 ₼ və yuxarı sifarişlərdə pulsuzdur."""

CODE = re.compile(r"(?<![\w.-])(?:[A-Z] )?\d{4}-[A-Z][A-Z0-9]{0,5}(?![\w-])", re.I)
ADD = re.compile(r"(?:(?:bəli|beli|hə|he|əlbəttə|elbette|ok|səbətə|sebete|əlavə et|elave et)[\s,.!?]*)+", re.I)


ASCII = str.maketrans("əƏıİşŞçÇğĞöÖüÜ", "eEiIsScCgGoOuU")
COLOR_WORDS = sorted((H.ACIQ_RENGLER | H.TUND_RENGLER) - {"açıq", "tünd", "pastel"}, key=len, reverse=True)
COLOR = re.compile(r"(?:(açıq|aciq|tünd|tund)\s+)?(" + "|".join(map(re.escape, COLOR_WORDS)) + r")", re.I)


def placeholder_code(turns, reng=""):
    """Kodu olmayan müştəri üçün səbətdə ton qeydi: məs. ACIQ-MAVI-SECILECEK."""
    for text in [reng] + list(reversed((turns or [])[::2])):
        m = COLOR.search(str(text or "").lower())
        if m:
            words = " ".join(w for w in m.groups() if w)
            return (words.translate(ASCII).upper().replace(" ", "-") + "-SECILECEK")[:30]
    return "RENG-SECILECEK"


def local_number(n):
    return f"{n:g}".replace(".", ",")


def valid_code(code, message):
    # Check the input format and provenance, not availability in the tint catalogue.
    code = code.strip().upper() if isinstance(code, str) else ""
    if not re.fullmatch(r"[A-Z0-9][A-Z0-9 -]{0,29}", code) or not re.search(r"\d", code):
        return ""
    if not re.search(r"(?<![\w.-])" + re.escape(code) + r"(?![\w-]|\.\d)", message.upper()):
        return ""
    return code


def offer(product, litres, packs, message, code="", coats=None, turns=None, reng=""):
    tint = H.mehsul_tap(product)["tonlanir"]
    if tint:
        codes = CODE.findall(message)
        code = valid_code(codes[0] if len(codes) == 1 else code, message)
    else:
        code = ""
    price = sum(q["cem"] for q in packs)
    amount = f"{price:.2f}".replace(".", ",")
    title = product if tint else product + " · Ağ"
    if code:
        title += " · " + code
    summary = f"Təxminən {local_number(litres)} L"
    if coats:
        summary += f" · {coats} qat"
    sizes = " + ".join(f'{q["say"]} × {q["hecm"].replace(".", ",")}' for q in reversed(packs))
    lines = [title, summary, sizes, f"{amount} ₼"]
    if re.search(r"çatdır|catdir|dostavka", message, re.I):
        if price >= 100:
            lines.append("Çatdırılma pulsuzdur.")
        elif re.search(r"sumqayıt|sumqayit|abşeron|abseron", message, re.I):
            lines.append("Sumqayıt və Abşerona çatdırılma 8 ₼.")
        elif re.search(r"bakı|baki", message, re.I):
            lines.append("Bakıya çatdırılma 5 ₼.")
        else:
            lines.append("Çatdırılma Bakıda 5 ₼, Sumqayıt və Abşeronda 8 ₼.")
    if tint and not code:
        code = placeholder_code(turns or [message], reng)
        lines.append("Dəqiq tonu operator zəng edəndə birlikdə seçəcəksiniz.")
    cart = H.sebete_elave_linki(product, packs, code).partition("#")[2]
    return {"answer": "\n".join(lines), "cart": cart}


def cart_followup(turns):
    """Handle a short confirmation or tint code without another model round trip."""
    if len(turns) < 3:
        return None
    previous, message = turns[-2].replace("**", ""), turns[-1].strip()
    # One redundant prompt may already be on screen during migration.
    if len(turns) >= 5 and ADD.fullmatch(message) and "bir daha təsdiq" in previous.lower():
        previous = turns[-4].replace("**", "")
    match = re.match(r"^(.+?)\nTəxminən (\d+(?:[.,]\d+)?) L\b", previous)
    if match:
        title, volume = match.groups()
        product = title.split(" · ")[0]
    else:
        # A customer may still have an earlier version's white-paint quote open.
        legacy = re.search(r"Seçilmiş məhsul:\s*(\w+)\s*\(ağ\b", previous, re.I)
        qty = re.search(r"Lazım olan boya:\s*(\d+(?:[.,]\d+)?)\s*litr", previous, re.I)
        if not legacy or not qty:
            return None
        product, volume = legacy[1], qty[1]
    if product not in allowed:
        return None
    tint = H.mehsul_tap(product)["tonlanir"]
    if not ADD.fullmatch(message) and not (tint and CODE.fullmatch(message)):
        return None
    litres = float(volume.replace(",", "."))
    if not 0 < litres <= 220:
        return None
    packs = H.en_ucuz_qablar(H.mehsul_tap(product), litres)
    code = ""
    if tint:
        if CODE.fullmatch(message):
            code = message.upper()
        elif match and " · " in title:
            code = valid_code(title.split(" · ")[-1], " ".join(turns[::2]))
        if not code:
            code = placeholder_code(turns)
    cart = H.sebete_elave_linki(product, packs, code).partition("#")[2]
    return {"answer": product + (" · " + code if code else " · Ağ"), "cart": cart}


def reply(turns):
    shortcut = cart_followup(turns)
    if shortcut:
        return shortcut
    from google import genai
    from google.genai import types
    history=[types.Content(role=("user" if i%2==0 else "model"),
                    parts=[types.Part.from_text(text=t)]) for i,t in enumerate(turns[:-1])]
    config=types.GenerateContentConfig(
        system_instruction=WEB_PROMPT,
        tools=list(M.FUNKSIYALAR.values()),
        automatic_function_calling=types.AutomaticFunctionCallingConfig(disable=True))
    with genai.Client(api_key=key,http_options=types.HttpOptions(timeout=18000)) as client:
        chat=client.chats.create(model=M.MODEL,config=config,history=history)
        content=turns[-1]
        color=""
        for _ in range(M.MAKS_ADDIM):
            result=chat.send_message(content)
            if not result.function_calls:
                text=(result.text or "").replace("**","").strip()[:2300]
                if not text:
                    raise ValueError()
                return {"answer":text,"cart":""}
            content=[]
            for call in result.function_calls[:4]:
                args = dict(call.args or {})
                if call.name == "mehsul_tovsiye_et":
                    color = str(args.get("reng", ""))
                data = checked_call(call.name, args)
                if call.name == "boya_hesabla" and data.get("qablar"):
                    return offer(data["mehsul"], data["lazim_olan_litr"], data["qablar"],
                                 turns[-1], coats=data["qat_sayi"], turns=turns, reng=color)
                if call.name == "sebet_linki_hazirla" and data.get("qablar"):
                    return offer(args["mehsul_adi"], args["lazim_olan_litr"], data["qablar"],
                                 turns[-1], code=args.get("reng_kodu", ""), turns=turns, reng=color)
                opts=dict(name=call.name,response={'netice':data})
                if getattr(call,"id",None):
                    opts["id"]=call.id
                content.append(types.Part(function_response=types.FunctionResponse(**opts)))
        raise ValueError()

@app.get("/api/status")
def status():
    return {"configured":bool(key)}

@app.post("/api/chat")
async def chat(req:Request):
    if req.headers.get("origin") not in origins:
        raise HTTPException(403)
    if not key:
        raise HTTPException(503)
    if req.headers.get("content-type","").split(";")[0]!="application/json":
        raise HTTPException(415)
    limit(req)
    raw=bytearray()
    async for chunk in req.stream():
        raw.extend(chunk)
        if len(raw)>24000:
            raise HTTPException(413)
    try:
        turns=json.loads(raw)["turns"]
        assert_valid=(type(turns)==list and 1<=len(turns)<=9 and len(turns)%2==1
                      and all(isinstance(t,str) and 0<len(t.strip())<=
                              (2300 if i%2 else 700) for i,t in enumerate(turns)))
        if not assert_valid:
            raise ValueError()
    except (TypeError,ValueError,KeyError):
        raise HTTPException(400)
    try:
        return await run_in_threadpool(reply,turns)
    except Exception:
        raise HTTPException(502) from None

@app.get("/")
@app.get("/index.html")
def preview():
    html=(ROOT/"site/index.html").read_text(encoding="utf8")
    # Preview must never send orders or login requests to the production server.
    html=html.replace('<script src="config.js" charset="utf-8"></script>',
                      '<script>window.CONFIG={ORDER_URL:"/preview-only"}</script>')
    return HTMLResponse(html,headers={"X-Robots-Tag":"noindex","Cache-Control":"no-store",
        "Content-Security-Policy":"connect-src 'self'; form-action 'none'; base-uri 'self'"})

app.mount("/",StaticFiles(directory=ROOT/"site"),name="assets")
