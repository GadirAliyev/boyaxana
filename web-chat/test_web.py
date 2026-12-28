import sys, unittest
from unittest.mock import patch, MagicMock
from types import SimpleNamespace as Obj
from fastapi.testclient import TestClient
from app import app, checked_call
import app as module
import operator_chat as op
class Web(unittest.TestCase):
    def setUp(self):
        self.c=TestClient(app)
        self.header={"Origin":"https://boyaxana.az"}
        module.hits.clear()
    def test_preview(self):
        html=self.c.get("/").text
        self.assertIn("boya-chat.js",html)
        self.assertIn("/preview-only",html)
        self.assertEqual(self.c.get("/boya-chat.js").status_code,200)
        self.assertEqual(self.c.get("/ai-meslehetci/katalog.py").status_code,404)
    def test_no_key(self):
        with patch.object(module,"key",None):
            self.assertFalse(self.c.get("/api/status").json()["configured"])
            self.assertEqual(self.c.post("/api/chat",headers=self.header,json={"turns":["Salam"]}).status_code,503)
    def test_limits(self):
        with patch.object(module,"key","fake"), patch.object(module,"reply",lambda *_:{"answer":"ok"}):
            self.assertEqual(self.c.post("/api/chat",json={}).status_code,403)
            self.assertEqual(self.c.post("/api/chat",headers=self.header,json={"turns":["x"*701]}).status_code,400)
            for n in range(8):
                r=self.c.post("/api/chat",headers=self.header,json={"turns":["Salam"]})
                self.assertEqual(r.status_code,200 if n<7 else 429)
    def test_chat(self):
        def call(name,**args):
            return Obj(function_calls=[Obj(name=name,args=args,id="x")])
        results=iter([call("mehsul_tovsiye_et",yer="daxili",reng="açıq bej"),
            call("boya_hesabla",mehsul_adi="PoliPlus B baza",dosheme_sahesi=120),
            call("sebet_linki_hazirla",mehsul_adi="PoliPlus B baza",lazim_olan_litr=66,reng_kodu="1015-Y10R"),
            Obj(function_calls=None,text="Hazırdır")])
        fake=Obj(Client=MagicMock(),
            types=Obj(Content=Obj,Part=Obj,GenerateContentConfig=Obj,AutomaticFunctionCallingConfig=Obj,HttpOptions=Obj,FunctionResponse=Obj))
        fake.Client.return_value.__enter__.return_value.chats.create.return_value.send_message.side_effect=results
        with patch.object(module,"key","fake"), patch.dict(sys.modules,{"google":Obj(genai=fake),"google.genai":fake}):
            r=self.c.post("/api/chat",headers=self.header,json={"turns":["120 m² açıq bej, kod 1015-Y10R. Səbətə əlavə et."]})
            self.assertEqual(r.json()["cart"],"add=14.0.0.1.1015-Y10R,14.1.0.9.1015-Y10R")
            self.assertEqual(r.headers["access-control-allow-origin"],"https://boyaxana.az")
    def test_white_one_step(self):
        args = dict(mehsul_adi="PoliPlus", uzunluq=8, en=6, hundurluk=2.7)
        call = Obj(name="boya_hesabla", args=args, id="white")
        fake = Obj(Client=MagicMock(), types=Obj(GenerateContentConfig=Obj,
            AutomaticFunctionCallingConfig=Obj, HttpOptions=Obj))
        send = fake.Client.return_value.__enter__.return_value.chats.create.return_value.send_message
        send.return_value = Obj(function_calls=[call])
        message = "8 × 6 m, hündürlük 2,7 m, ağ boya"
        with patch.dict(sys.modules, {"google": Obj(genai=fake), "google.genai": fake}):
            result = module.reply([message])
        self.assertEqual(send.call_count, 1)
        self.assertEqual(result["answer"], "PoliPlus · Ağ\nTəxminən 16,6 L · 2 qat\n2 × 10 kq + 1 × 2,5 L\n92,80 ₼")
        self.assertEqual(result["cart"], "add=13.0.0.1,13.1.0.2")
        follow = module.reply([message, result["answer"], "beli elbette elave et"])
        self.assertEqual(follow["cart"], result["cart"])
        self.assertEqual(follow["answer"], "PoliPlus · Ağ")
        self.assertIsNone(module.cart_followup([message, result["answer"], "Yox, bej olsun"]))
    def test_open_conversation(self):
        old = ("- **Seçilmiş məhsul:** PoliPlus (ağ rəng, orta büdcəli)\n"
               "- **Lazım olan boya:** 16.6 litr (2 qat üçün)\n"
               "Bu məhsulu səbətə əlavə edəkmi?")
        response = module.reply(["Ağ boya",old,"beli elbette elave et"])
        self.assertEqual(response, {"answer":"PoliPlus · Ağ","cart":"add=13.0.0.1,13.1.0.2"})
        retry = module.reply(["Ağ boya",old,"beli elbette elave et",
                              "Zəhmət olmasa bir daha təsdiq edin.", "bəli"])
        self.assertEqual(retry, response)
    def test_tint_code(self):
        quote = checked_call("boya_hesabla", dict(mehsul_adi="PoliPlus B baza",dosheme_sahesi=120))
        # Kod yoxdursa: təkrar soruşmur, rəngin adı ilə səbətə düşür
        response = module.offer(quote["mehsul"],66,quote["qablar"],"120 m² bej",code="1015-Y10R")
        self.assertEqual(response["cart"],"add=14.0.0.1.BEJ-SECILECEK,14.1.0.9.BEJ-SECILECEK")
        self.assertIn("operator",response["answer"])
        self.assertNotIn("?",response["answer"])
        turns = ["120 m² bej",response["answer"]]
        self.assertEqual(module.reply(turns+["bəli"])["cart"],response["cart"])
        self.assertEqual(module.reply(turns+["1015-Y10R"])["cart"],
                         "add=14.0.0.1.1015-Y10R,14.1.0.9.1015-Y10R")
    def test_placeholder_code(self):
        self.assertEqual(module.placeholder_code(["40 kv otaq, 2 tərəfi açıq mavi"]),"ACIQ-MAVI-SECILECEK")
        self.assertEqual(module.placeholder_code(["salam"],"tünd yaşıl"),"TUND-YASIL-SECILECEK")
        self.assertEqual(module.placeholder_code(["40 kv"]),"RENG-SECILECEK")
    def test_delivery_only_on_request(self):
        quote = checked_call("boya_hesabla", dict(mehsul_adi="PoliPlus",uzunluq=8,en=6))
        result = module.offer("PoliPlus",16.6,quote["qablar"],"Bakıya çatdırılma ilə?")
        self.assertIn("5 ₼", result["answer"])
    def test_perimeter_followup(self):
        context = ["bag evi ucun fasad deniz qiragi boya",
                   "Bağ eviniz üçün PoliAkril fasad boyasını təklif edirəm."]
        for question in ["hundurluk 6 metr perimtere 120 m",
                         "hündürlük 6 metr perimetr 120 m",
                         "perimetri 120 m, hündürlüyü 6 m",
                         "6 metr hündürlük və 120 m perimetr"]:
            with self.subTest(question=question):
                reply = module.reply(context + [question])
                self.assertIn("120 m × 6 m = 720 m²", reply["answer"])
                self.assertIn("çıxılmayıb", reply["answer"])
                self.assertIn("158,4 L", reply["answer"])
                self.assertIn("690,10 ₼", reply["answer"])
                self.assertEqual(reply["cart"], "add=20.0.0.1,20.1.0.22")
                self.assertEqual(module.reply(context+[question,reply["answer"],"bəli"])["cart"],reply["cart"])
        self.assertEqual(module.measurements("hündürlük 6,5m perimetr 120m")["hundurluk"],6.5)
        for question in ["perimetr 120 m", "hündürlük 6 m perimetr 120 m²",
                         "hündürlük 6 m perimetr 120 m, 1 qat", "hündürlük 6 sm perimetr 120 m"]:
            self.assertIsNone(module.measurements(question))
        for prior in ["PoliAkril B baza", "PoliAkril, yoxsa Polisilan?", "PoliAkril, 1 qat"]:
            self.assertIsNone(module.dimension_followup([context[0],prior,"hundurluk 6 metr perimetr 120 m"]))

    def test_perimeter_area(self):
        args=dict(mehsul_adi="PoliAkril", perimetr=120, hundurluk=6)
        q=checked_call("boya_hesabla",dict(args,acilis_sahesi_m2=20))
        self.assertEqual((q["sahe_m2"], q["lazim_olan_litr"]), (700,154))
        answer=module.offer(q["mehsul"],154,q["qablar"],"",geometry=q)["answer"]
        self.assertIn("120 m × 6 m − 20 m² = 700 m²",answer)
        wall=checked_call("boya_hesabla",dict(mehsul_adi="PoliPlus", perimetr=18,hundurluk=2.8))
        self.assertEqual(wall["sahe_m2"],50.4)
        self.assertIn("hündürlüyü",checked_call("boya_hesabla",dict(mehsul_adi="PoliAkril",perimetr=120))["xeta"])
        for invalid in [dict(acilis_sahesi_m2=720),dict(acilis_sahesi_m2=-5),dict(hundurluk=-6),
                        dict(sahe_m2=720),dict(en=4,uzunluq=5),dict(perimetr=0),dict(perimetr=float("inf")),
                        dict(mehsul_adi="PoliTavan"),dict(perimetr=500)]:
            self.assertIn("xeta",checked_call("boya_hesabla",dict(args,**invalid)))

    def test_surface_areas(self):
        self.assertEqual(self.c.get("/api/status").json()["catalog_size"], 39)
        self.assertEqual(checked_call("mehsul_tovsiye_et",{"yer":"xarici","reng":"tünd yaşıl"})["mehsul"], "PoliAkril")
        self.assertEqual(checked_call("mehsul_tovsiye_et",{"yer":"hamam"})["mehsul"], "PoliSutut")
        for name, args, area, price in [
            ("PoliTavan",dict(uzunluq=5,en=4),20,15.4),
            ("PoliTavan",dict(dosheme_sahesi=20),20,15.4),
            ("PoliAkril",dict(sahe_m2=80),80,86.6),
            ("PoliPlus",dict(sahe_m2=80),80,107.8),
            ("Premier Astar",dict(sahe_m2=40,qat_sayi=1),40,27),
            ("Parlaq Boya",dict(sahe_m2=12,reng="qara"),12,44.2),
            ("Parket Lak Parlaq",dict(sahe_m2=20),20,29.2)]:
            with self.subTest(name=name):
                result = checked_call("boya_hesabla",dict(mehsul_adi=name, **args))
                self.assertEqual(result["sahe_m2"],area)
                self.assertAlmostEqual(result["umumi_qiymet"],price)

    def test_invalid(self):
        for params in [dict(dosheme_sahesi=20),dict(sahe_m2=15,yer="daxili"),
                       dict(sahe_m2=20,dosheme_sahesi=30),dict(sahe_m2=-1),dict(sahe_m2=True),
                       dict(sahe_m2=float("nan")),dict(sahe_m2=20,qat_sayi=2.5)]:
            self.assertIn("xeta", checked_call("boya_hesabla", dict(mehsul_adi="PoliAkril",**params)))
        for params in [dict(mehsul_adi="Poli",hecm="10 kq"),dict(mehsul_adi="Binder",hecm="1 L"),
                       dict(mehsul_adi="Yol Cizgi Boyası",hecm="15 L",reng="Mavi"),
                       dict(mehsul_adi="Antipas Boya",hecm="15 L",say=0,reng="Qara")]:
            self.assertIn("xeta", checked_call("qab_sec",params))
        self.assertIn("xeta",checked_call("mehsul_tovsiye_et",dict(yer="bağ evi")))

    def test_catalogue_and_cart(self):
        import json
        html=(module.ROOT/"site/index.html").read_text(encoding="utf8")
        rows=json.JSONDecoder().raw_decode(html.split("const P=")[1])[0]
        colors=json.JSONDecoder().raw_decode(html.split("const COLORS=")[1])[0]
        light=json.JSONDecoder().raw_decode(html.split("const tones = {")[1].split("B:")[1])[0]
        dark=json.JSONDecoder().raw_decode(html.split("const tones = {")[1].split("C:")[1])[0]
        self.assertEqual([s[0] for s in light+dark],list(module.PALETTE))
        self.assertEqual(len(rows),len(module.PRODUCTS))
        for row in rows:
            m=checked_call("mehsul_melumati",{"mehsul_adi":row["n"]})
            self.assertEqual((m["id"],m["tonlanir"]),(row["id"],row["tint"]))
            shades = [colors[i][0] for i in row["cols"]]
            if row["c"] in ("int", "ext") and not row["tint"]:
                shades.extend(module.PALETTE)
            self.assertEqual(m["rengler"],shades)
            self.assertEqual(len(row["sz"]),len(m["qablar"]))
            for col in row["cols"] or [0]:
                color=colors[col][0] if row["cols"] else ""
                for i,(size,price) in enumerate(row["sz"]):
                    q=checked_call("qab_sec", dict(mehsul_adi=row["n"],hecm=size,reng=color,say=2))
                    self.assertAlmostEqual(q["umumi_qiymet"],price*2*(1.1 if row["id"] in (15,22) else 1))
                    out=module.offer(row["n"],None,q["qablar"],"2 qab",reng=color)
                    self.assertEqual(out["cart"],f'add={m["id"]}.{i}.{col}.2'+(".RENG-SECILECEK" if row["tint"] else ""))
                    self.assertEqual(module.cart_followup(["2 qab",out["answer"],"əlavə et"])["cart"],out["cart"])

    def test_new_calls(self):
        def send(name, **args):
            fake=Obj(Client=MagicMock(), types=Obj(GenerateContentConfig=Obj,
                AutomaticFunctionCallingConfig=Obj, HttpOptions=Obj))
            model=fake.Client.return_value.__enter__.return_value.chats.create.return_value
            model.send_message.return_value=Obj(function_calls=[Obj(name=name,args=args)])
            with patch.dict(sys.modules, {"google": Obj(genai=fake), "google.genai": fake}):
                return module.reply(["Sınaq"])
        out=send("boya_hesabla",mehsul_adi="Exterior akril macun",sahe_m2=35)
        self.assertEqual(out["cart"],"")
        self.assertIn("10 kq — 20,10 ₼",out["answer"])
        out=send("qab_sec",mehsul_adi="Exterior akril macun",hecm="10 kq",say=2)
        self.assertEqual(out["cart"],"add=26.1.0.2")
        self.assertIn("40,20 ₼",out["answer"])
        self.assertNotIn("Ağ",out["answer"])
        out=send("boya_hesabla",mehsul_adi="PoliAkril C baza",sahe_m2=80,reng="tünd yaşıl")
        self.assertIn("TUND-YASIL-SECILECEK",out["cart"])
        self.assertIn("10 m²/L",out["answer"])
        out=send("boya_hesabla",mehsul_adi="Parlaq Boya",sahe_m2=12,reng="qara")
        self.assertEqual(out["cart"],"add=1.0.1.2,1.1.1.1")
    def test_tint_surcharge(self):
        for name, shade, value, link in [
            ("Ultra", "qirmizi",25.85,"add=9.0.24.1"),
            ("PoliPlus","tünd göy",16.5,"add=13.0.25.1"),
            ("Ultra","Qəhvəyi",25.85,"add=9.0.21.1"),
            ("Ultra","Krem",23.50,"add=9.0.8.1"),
            ("Ultra","Ağ",23.50,"add=9.0.0.1"),
            ("Parlaq Boya","Mavi",25.00,"add=1.1.3.1")]:
            q = checked_call("qab_sec",dict(mehsul_adi=name,hecm="2.5 L",reng=shade))
            self.assertEqual(q["umumi_qiymet"],value)
            out = module.offer(name,None,q["qablar"],"bir qab",reng=q["reng"])
            self.assertEqual(out["cart"],link)
            self.assertEqual(module.cart_followup(["bir qab",out["answer"],"bəli"])["cart"],link)
            self.assertIn(f"{value:.2f}".replace(".",","),out["answer"])
            self.assertEqual("tonlama (10%)" in out["answer"],value in (25.85,16.5))
        q=checked_call("boya_hesabla",dict(mehsul_adi="Ultra",reng="Bordo",sahe_m2=80))
        self.assertEqual(q["umumi_qiymet"],round(sum(module.PRODUCTS["Ultra"]["qablar"][x["olcu_indeksi"]]["qiymet"]*x["say"] for x in q["qablar"])*1.1,2))

    def test_chat_price_breakdown(self):
        for count, expected in [
            (1, "86,00 ₼ boya\n+ 8,60 ₼ tonlama (10%)\n= 94,60 ₼"),
            (2, "172,00 ₼ boya\n+ 17,20 ₼ tonlama (10%)\n= 189,20 ₼"),
        ]:
            q = checked_call("qab_sec", dict(mehsul_adi="PoliPlus", hecm="15 L",
                                            say=count, reng="tünd göy"))
            out = module.offer("PoliPlus", None, q["qablar"], "15 L", reng=q["reng"])
            self.assertEqual(out["answer"], f"PoliPlus · Tünd göy\n{count} × 15 L\n{expected}\n\n{module.DARK_QUESTION}")
            self.assertEqual(module.cart_followup(["15 L", out["answer"], "əlavə et"])["cart"],
                             out["cart"])
        self.assertEqual(module.chat_price(8600, 0), "86,00 ₼")

    def test_named_pack_chat(self):
        expected = "PoliPlus · Tünd göy\n1 × 15 L\n86,00 ₼ boya\n+ 8,60 ₼ tonlama (10%)\n= 94,60 ₼"
        direct = module.reply(["1 qab 15 litr tünd göy PoliPlus neçəyədir?"])
        self.assertEqual(direct, {"answer":expected+"\n\n"+module.DARK_QUESTION,
                                  "cart":"add=13.2.25.1", "can_change_shade":True})
        first = "salam , mene tund goy poliplus"
        question = module.reply([first])
        self.assertIn("15 L", question["answer"])
        self.assertIn("10%", question["answer"])
        self.assertEqual(module.reply([first,question["answer"],"tek 1 dene 15lt lazimdi"]),direct)
        self.assertIn("= 51,70 ₼", module.reply(["2 qab Ultra qırmızı 2,5 L"])["answer"])
        self.assertIn("= 42,79 ₼", module.reply(["PoliPlus tünd göy 10 kq"])["answer"])
        for message in ["PoliPlus tünd göy 15 L yoxsa 2,5 L", "Ultra qırmızı 15 L 80 m²",
                        "PoliPlus C baza tünd göy 15 L", "Qırmızı Ultra 2.5 L və PoliPlus 15 L"]:
            self.assertIsNone(module.named_pack([message]))

    def test_dark_choices(self):
        first = "2 qab 15 L tünd göy PoliPlus"
        quote = module.reply([first])
        turns = [first, quote["answer"]]
        self.assertIn("10% tonlama haqqı yekuna daxildir", quote["answer"])
        self.assertIn("sifariş vermək istəyirsiniz, yoxsa ağ və ya başqa rəng", quote["answer"])
        self.assertEqual(module.reply(turns+["bəli"])["cart"], "add=13.2.25.2")
        for message in ["Ağ seç", "ag olsun", "Yox, ağ rəng istəyirəm"]:
            white = module.reply(turns+[message])
            self.assertEqual(white, {"answer":"PoliPlus · Ağ\n2 × 15 L\n172,00 ₼","cart":"add=13.2.0.2"})
        menu = module.reply(turns+["Başqa rəng"])
        self.assertFalse(menu["cart"])
        self.assertEqual(sum(menu["palette"].values(), []), ["Ağ", *module.PALETTE])
        for shade in module.PALETTE:
            new = module.reply(turns+["Başqa rəng",menu["answer"],shade])
            self.assertEqual(new, module.reply([f"2 qab 15 L {shade} PoliPlus"]))
        self.assertIsNone(module.cart_followup(turns+["ağ yoxsa krem?"]))

    def test_change_shade_preserves_multiple_packs(self):
        data = checked_call("boya_hesabla",dict(mehsul_adi="PoliPlus",reng="Tünd göy",sahe_m2=75.6))
        quote = module.offer("PoliPlus",16.6,data["qablar"],"75,6 m²",reng=data["reng"])
        white = module.reply(["75,6 m²",quote["answer"],"ağ"])
        self.assertEqual(white["cart"],quote["cart"].replace(".25.",".0."))
        self.assertNotIn("tonlama",white["answer"])
        custom = checked_call("qab_sec",dict(mehsul_adi="PoliPlus C baza",hecm="15 L"))
        out = module.offer("PoliPlus C baza",None,custom["qablar"],"1015-Y10R")
        self.assertEqual(module.reply(["1015-Y10R",out["answer"],"Ağ seç"])["cart"],"add=13.2.0.1")

    def test_price(self):
        for args, product, price in [(dict(dosheme_sahesi=120),"PoliPlus B baza",291.2),
                (dict(uzunluq=5,en=4,hundurluk=2.8,qapi_pencere_sayi=2),"Ultra",78.1),
                (dict(uzunluq=5,en=4,hundurluk=2.8,qapi_pencere_sayi=2),"PoliPlus C baza",55.99)]:
            self.assertAlmostEqual(checked_call("boya_hesabla",dict(args,mehsul_adi=product))["umumi_qiymet"],price)

class Operator(unittest.TestCase):
    def setUp(self):
        self.sent=[]
        p=patch.object(op,"telegrama_gonder",lambda t:self.sent.append(t) or True)
        p.start();self.addCleanup(p.stop)
    def test_flow(self):
        first="Şikayətim var, canlı operatorla danışmaq istəyirəm"
        ask=module.reply([first])["answer"]
        self.assertEqual(ask,op.ASK)
        self.assertEqual(module.reply([first,ask,"050 123"])["answer"],op.BAD_PHONE)
        self.assertEqual(self.sent,[])
        self.assertEqual(module.reply([first,ask,"050 123 45 67"])["answer"],op.SENT)
        self.assertEqual(len(self.sent),1)
        self.assertIn("Şikayət",self.sent[0])
        self.assertIn("+994501234567",self.sent[0])
    def test_one_message(self):
        self.assertEqual(module.reply(["Operator mənə zəng etsin +994 (55) 123-45-67"])["answer"],op.SENT)
        self.assertIn("+994551234567",self.sent[0])
    def test_never_claims_when_failed(self):
        with patch.object(op,"telegrama_gonder",lambda t:False):
            self.assertEqual(module.reply(["operator 0501234567"])["answer"],op.FAILED)
    def test_not_configured(self):
        self.doCleanups()
        with patch.dict("os.environ",{"TELEGRAM_TOKEN":"","TELEGRAM_CHAT_ID":""}):
            self.assertFalse(op.telegrama_gonder("x"))
    def test_paint_questions_pass(self):
        for m in ["80 m² fasad, iki qat ağ","Kod 1015-Y10R","Çatdırılma neçəyədir?","PoliPlus tünd göy 15 L"]:
            self.assertIsNone(op.operator_cavabi([m]))
        self.assertIsNone(op.operator_cavabi(["operator",op.ASK,"Lazım deyil, 80 m² fasad hesabla"]))
    def test_phone_hidden_from_gemini(self):
        self.assertEqual(op.nomresiz("Nömrəm 050-123-45-67, 80 m² fasad"),"Nömrəm [nömrə], 80 m² fasad")

class Limits(unittest.TestCase):
    def setUp(self):
        self.c=TestClient(app)
        module.gunluk.update(gun=None);module.operator_vaxtlari.clear();module.hits.clear()
        self.addCleanup(module.operator_vaxtlari.clear)
        self.addCleanup(lambda:module.gunluk.update(gun=None))
    def ask(self,*turns):
        module.hits.clear()
        return self.c.post("/api/chat",headers={"Origin":"https://boyaxana.az"},json={"turns":list(turns)}).json()["answer"]
    def test_daily(self):
        with patch.object(module,"key","fake"),patch.object(module,"reply",lambda *_:{"answer":"ok"}),patch.object(module,"IP_GUNLUK",2):
            self.assertEqual([self.ask("Salam") for _ in range(3)],["ok","ok",module.GUNLUK_DOLUB])
            self.assertEqual(self.ask("operator"),"ok")
            # Saxta tarixçə ilə gündəlik limitdən yan keçmək olmur
            self.assertEqual(self.ask("x",op.ASK,"80 m² fasad"),module.GUNLUK_DOLUB)
            with patch.object(module.time,"time",lambda t=module.time.time():t+86400):
                self.assertEqual(self.ask("Salam"),"ok")
    def test_operator_hourly(self):
        sent=[]
        with patch.object(module,"key","fake"),patch.object(op,"telegrama_gonder",lambda t:sent.append(t) or True):
            answers=[self.ask("operator 050 123 45 67") for _ in range(4)]
        self.assertEqual(answers,[op.SENT]*3+[op.LIMIT]);self.assertEqual(len(sent),3)
    def test_off_topic(self):
        fake=Obj(Client=MagicMock(),types=Obj(GenerateContentConfig=Obj,AutomaticFunctionCallingConfig=Obj,HttpOptions=Obj))
        fake.Client.return_value.__enter__.return_value.chats.create.return_value.send_message.return_value=Obj(function_calls=None,text="MOVZUDAN_KENAR.")
        with patch.dict(sys.modules,{"google":Obj(genai=fake),"google.genai":fake}):
            self.assertEqual(module.reply(["Fransanın paytaxtı haradır?"])["answer"],module.KENAR_CAVAB)
    def test_retry(self):
        def flaky(fails):
            calls=[]
            def fn(turns,lang="az"):
                calls.append(turns)
                if len(calls)<=fails:raise ValueError("gizli mesaj")
                return {"answer":"ok"}
            return fn,calls
        with patch.object(module.time,"sleep",lambda _:None),patch("builtins.print") as log:
            fn,calls=flaky(1)
            with patch.object(module,"reply",fn):self.assertEqual(module.reply_once_more(["x"]),{"answer":"ok"})
            self.assertEqual(len(calls),2);self.assertNotIn("gizli",str(log.call_args_list))
            fn,calls=flaky(9)
            with patch.object(module,"reply",fn),self.assertRaises(ValueError):module.reply_once_more(["x"])
            self.assertEqual(len(calls),2)
    def test_direct_estimate(self):
        for text, product, price in [
            ("80 m² fasada iki qat ağ boya lazımdır","PoliAkril · Ağ","86,60 ₼"),
            ("Fasad, hündürlük 6 m, perimetr 120 m, iki qat ağ","PoliAkril · Ağ","690,10 ₼"),
            ("salam, 80 kv.m fasad ucun 2 qat ag boya","PoliAkril · Ağ","86,60 ₼"),
            ("40 m² divara bir qat Premier Astar hesabla","Premier Astar","27,00 ₼"),
            ("premier astar 40m2 lazimdir","Premier Astar","27,00 ₼"),
            ("12 m² metal qapıya iki qat qara Parlaq Boya hesabla","Parlaq Boya · Qara","44,20 ₼"),
            ("20 m² parketə iki qat Parket Lak Parlaq hesabla","Parket Lak Parlaq","29,20 ₼"),
            ("50 m² daxili divara iki qat ağ Ultra hesabla","Ultra · Ağ","78,10 ₼"),
            ("Hamamda 30 m² divara iki qat ağ PoliSutut hesabla","PoliSutut · Ağ","36,40 ₼")]:
            out=module.direct_estimate([text])
            self.assertIsNotNone(out,text)
            self.assertEqual(out["answer"].split("\n")[0],product);self.assertIn(price,out["answer"])
            self.assertTrue(out["cart"].startswith("add="))
            self.assertEqual(module.cart_followup([text,out["answer"],"bəli"])["cart"],out["cart"])
        dark=module.direct_estimate(["80 m² fasada iki qat tünd yaşıl boya"])
        self.assertIn("tonlama (10%)",dark["answer"])
        # Qeyri-müəyyən və ya daha mürəkkəb mesajlar modelə qalır
        for text in ["120 m² mənzil, daxili divar, iki qat açıq bej","80 m² divara boya lazımdır",
                     "50 m² divara mat boya lazımdır","12 m² metal qapıya Parlaq Boya hesabla",
                     "80 m² fasada ucuz boya","80 m² fasada Ultra hesabla","Ultra, yoxsa PoliPlus 50 m² üçün?",
                     "Fasad 80 m², tavan 20 m²","80 m² fasada astar və boya","12 m² metal qapıya boya",
                     "5 × 4 m otağın tavanı üçün iki qat ağ boya hesabla","80 m² fasada duzlu havaya davamlı boya",
                     "0 m² fasada ağ boya","99999 m² fasad","80 m² fasada 50% endirimlə boya"]:
            self.assertIsNone(module.direct_estimate([text]),text)
        self.assertIsNone(module.direct_estimate(["Polisilan istəyirəm","Sahə neçə m²-dir?","80 m² fasad"]))
        self.assertIsNone(module.direct_estimate(["Tünd göy istəyirəm","Sahə neçə m²-dir?","Ultra 50 m²"]))
    def test_price_format(self):
        fake=Obj(Client=MagicMock(),types=Obj(GenerateContentConfig=Obj,AutomaticFunctionCallingConfig=Obj,HttpOptions=Obj))
        say=fake.Client.return_value.__enter__.return_value.chats.create.return_value.send_message
        with patch.dict(sys.modules,{"google":Obj(genai=fake),"google.genai":fake}):
            for raw,want in [("18,4 ₼","18,40 ₼"),("Qiyməti 9.6 ₼-dir","Qiyməti 9,60 ₼-dir"),("8 ₼, 2,5 L, 27,00 ₼","8 ₼, 2,5 L, 27,00 ₼")]:
                say.return_value=Obj(function_calls=None,text=raw)
                self.assertEqual(module.reply(["Antipas Boya qırmızı 2,5 L neçəyədir?"])["answer"],want)
    def test_russian_operator(self):
        first="Хочу поговорить с оператором";ask=op.operator_cavabi([first])["answer"]
        self.assertIn("номер",ask);self.assertEqual(op.operator_isi([first]),(True,False))
        self.assertIn("неполный",op.operator_cavabi([first,ask,"050 123"])["answer"])
        with patch.object(op,"telegrama_gonder",lambda t:True):
            self.assertIn("передано",op.operator_cavabi([first,ask,"050 123 45 67"])["answer"])
        self.assertEqual(op.operator_isi([first,ask,"050 123 45 67"]),(True,True))
        self.assertTrue(op.sebeb_tap("Где мой заказ?"));self.assertTrue(op.sebeb_tap("Хочу вернуть краску"))
        self.assertFalse(op.sebeb_tap("Как сделать заказ?"));self.assertFalse(op.sebeb_tap("Нужна краска для фасада"))
        self.assertEqual(op.operator_cavabi(["operator istəyirəm"])["answer"],op.ASK)
    def test_price_sync(self):
        import copy
        html=(module.ROOT/"site/index.html").read_text(encoding="utf8")
        self.assertEqual(module.sync_prices(html),0)
        packs=module.PRODUCTS["PoliAkril"]["qablar"];saved=copy.deepcopy(packs)
        try:
            self.assertEqual(module.sync_prices(html.replace('["10 kq", 30.8]','["10 kq", 31.8]')),1)
            self.assertIn("88,60 ₼",module.direct_estimate(["80 m² fasada iki qat ağ boya"])["answer"])
        finally:
            for pack,old in zip(packs,saved):pack.update(old)
        with patch("builtins.print"):
            self.assertEqual(module.sync_prices(html.replace('["10 kq", 30.8]','["10 kq", -1]')),0)
            self.assertEqual(module.sync_prices(html.replace('["10 kq", 30.8]','["12 kq", 99]')),0)
        self.assertEqual(module.sync_prices("<html></html>"),0);self.assertEqual(packs,saved)
    def test_russian_reply(self):
        seen=[]
        fake=Obj(Client=MagicMock(),types=Obj(GenerateContentConfig=lambda **k:seen.append(k["system_instruction"]),AutomaticFunctionCallingConfig=Obj,HttpOptions=Obj))
        say=fake.Client.return_value.__enter__.return_value.chats.create.return_value.send_message
        say.return_value=Obj(function_calls=None,text="MOVZUDAN_KENAR")
        with patch.dict(sys.modules,{"google":Obj(genai=fake),"google.genai":fake}):
            self.assertEqual(module.reply(["Какая погода?"])["answer"],module.KENAR_RU)
            self.assertEqual(module.reply(["Hava necədir?"])["answer"],module.KENAR_CAVAB)
        for text,lang,want in [("How much is delivery?","en","en"),("Çatdırılma neçəyədir?","en","az"),("Сколько стоит?","az","ru"),("Ultra 15 L","ru","ru"),("salam","az","az")]:
            self.assertEqual(module.answer_language([text],lang),want)
            prompt=module.prompt_for([text],lang);self.assertEqual(prompt.count(module.ANSWER_IN[want]),2);self.assertNotIn("CAVAB_DILI",prompt)
        self.assertIn("по-русски",seen[0]);self.assertNotIn("по-русски",seen[1])
    def test_language(self):
        seen=[]
        with patch.object(module,"key","fake"),patch.object(module,"reply",lambda turns,lang:seen.append(lang) or {"answer":"ok"}):
            post=lambda body:self.c.post("/api/chat",headers={"origin":"https://boyaxana.az"},json=body).status_code
            self.assertEqual([post({"turns":["x"]}),post({"turns":["x"],"lang":"en"}),post({"turns":["x"],"lang":"de"}),post(["x"])],[200,200,400,400])
        self.assertEqual(seen,["az","en"])
        self.assertTrue(op.sebeb_tap("Where is my order?"));self.assertTrue(op.sebeb_tap("I want a refund"));self.assertFalse(op.sebeb_tap("How do I order paint?"))
if __name__=="__main__":unittest.main()
