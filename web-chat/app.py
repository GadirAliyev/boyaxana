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
        if args.get("mehsul_adi") not in allowed:
            return {"xeta":"Kataloqdan dəqiq divar boyası adını seçin."}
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

def reply(turns):
    from google import genai
    from google.genai import types
    history=[types.Content(role=("user" if i%2==0 else "model"),
                    parts=[types.Part.from_text(text=t)]) for i,t in enumerate(turns[:-1])]
    config=types.GenerateContentConfig(
        system_instruction=M.SISTEM_TELIMATI + """
Veb çatda yalnız daxili divar üçün hesab ver. Tavan, fasad, nəm otaq və qeyri-müəyyən
rəng barədə mağazadan uyğunluğu dəqiqləşdirməyi tövsiyə et. Rəng sözlərini Azərbaycan
əlifbasında kiçik hərflə, durğu işarəsiz funksiyaya ötür. Daxili rəngli boya üçün
büdcə seçiminin məhdud olduğunu de. Heç bir URL yazma, səbət düyməsini sayt göstərir.
Sadə mətndən istifadə et. Səbət üçün müştərinin açıq razılığı və tonlama üçün onun
verdiyi kod tələb olunur. Kodu təsdiqlənmiş kimi təqdim etmə.""",
        tools=list(M.FUNKSIYALAR.values()),
        automatic_function_calling=types.AutomaticFunctionCallingConfig(disable=True))
    with genai.Client(api_key=key,http_options=types.HttpOptions(timeout=18000)) as client:
        chat=client.chats.create(model=M.MODEL,config=config,history=history)
        content=turns[-1]
        cart=""
        for _ in range(M.MAKS_ADDIM):
            result=chat.send_message(content)
            if not result.function_calls:
                text=(result.text or "").strip()[:2300]
                if not text:
                    raise ValueError()
                return {"answer":text,"cart":cart}
            content=[]
            for call in result.function_calls[:4]:
                data=checked_call(call.name,dict(call.args or {}))
                if call.name=="sebet_linki_hazirla" and data.get('link'):
                    cart=data.pop('link').split('#')[-1]
                    data['duyme_hazirdir']=True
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
