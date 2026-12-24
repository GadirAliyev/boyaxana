import sys, unittest
from unittest.mock import patch, MagicMock
from types import SimpleNamespace as Obj
from fastapi.testclient import TestClient
from app import app, checked_call
import app as module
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
        with patch.object(module,"key","fake"), patch.object(module,"reply",lambda _:{"answer":"ok"}):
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
    def test_unsupported_area(self):
        self.assertIn("xeta",checked_call("mehsul_tovsiye_et",{"yer":"tavan"}))
        self.assertIn("xeta",checked_call("boya_hesabla",{"mehsul_adi":"PoliTavan","dosheme_sahesi":20}))
    def test_price(self):
        for args, product, price in [(dict(dosheme_sahesi=120),"PoliPlus B baza",291.2),
                (dict(uzunluq=5,en=4,hundurluk=2.8,qapi_pencere_sayi=2),"Ultra",78.1),
                (dict(uzunluq=5,en=4,hundurluk=2.8,qapi_pencere_sayi=2),"PoliPlus C baza",50.9)]:
            self.assertAlmostEqual(checked_call("boya_hesabla",dict(args,mehsul_adi=product))["umumi_qiymet"],price)
if __name__=="__main__":unittest.main()
