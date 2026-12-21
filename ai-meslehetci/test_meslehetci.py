"""Testlər: python -m unittest -v   (internet və API açarı lazım deyil)"""

import unittest
from types import SimpleNamespace

import meslehetci as M
from hesablamalar import (boya_hesabla, movcud_rengler, divar_sahesi, en_ucuz_qablar, lazim_olan_litr, mehsul_tap,
                          mehsul_tovsiye_et, qab_litri, reng_bazasi, sebet_linki)


class Hesablamalar(unittest.TestCase):
    def test_reng_bazasi(self):
        self.assertEqual(reng_bazasi("ağ"), "ağ")
        self.assertEqual(reng_bazasi("açıq bej"), "B")
        self.assertEqual(reng_bazasi("krem"), "B")
        self.assertEqual(reng_bazasi("açıq mavi"), "B")
        self.assertEqual(reng_bazasi("tünd yaşıl"), "C")
        self.assertEqual(reng_bazasi("bordo"), "C")
        self.assertEqual(reng_bazasi("tünd boz"), "C")

    def test_set(self):
        r = movcud_rengler()
        self.assertIsInstance(r, set)
        self.assertTrue({"Ağ", "Qara", "Boz"} <= r)                          # alt çoxluq
        self.assertEqual(len(r), len(set(r)))

    def test_qab_litri(self):
        self.assertEqual(qab_litri("2.5 L"), 2.5)
        self.assertAlmostEqual(qab_litri("10 kq"), 7.14, places=2)

    def test_divar_sahesi(self):
        self.assertEqual(divar_sahesi(dosheme_sahesi=120), 300.0)           # təxmini: 120 × 2.5
        self.assertEqual(divar_sahesi(uzunluq=5, en=4, hundurluk=2.8, qapi_pencere_sayi=2), 46.8)

    def test_litr(self):
        self.assertEqual(lazim_olan_litr(100, 2, 10), 22.0)                  # 20 L + 10% ehtiyat

    def test_en_ucuz_qablar_ortur_ve_ucuzdur(self):
        m = mehsul_tap("Ultra")
        for litr in (2, 7, 16, 33.3, 66):
            q = en_ucuz_qablar(m, litr)
            self.assertGreaterEqual(sum(qab_litri(x["hecm"]) * x["say"] for x in q), litr)
            # yalnız ən böyük qabla almaqdan baha olmamalıdır
            boyuk = m["qablar"][-1]
            import math
            self.assertLessEqual(sum(x["cem"] for x in q), math.ceil(litr / qab_litri(boyuk["hecm"])) * boyuk["qiymet"] + 1e-9)

    def test_tovsiye(self):
        self.assertEqual(mehsul_tovsiye_et("daxili", "açıq bej")["mehsul"], "PoliPlus B baza")
        self.assertEqual(mehsul_tovsiye_et("hamam", "ağ", "premium")["mehsul"], "Ultra")
        self.assertEqual(mehsul_tovsiye_et("fasad", "ağ", "premium")["mehsul"], "Polisilan")
        self.assertEqual(mehsul_tovsiye_et("fasad", "terrakota")["mehsul"], "PoliAkril C baza")
        self.assertEqual(mehsul_tovsiye_et("daxili", "ağ", "ekonom")["mehsul"], "PoliPlastic")
        self.assertTrue(mehsul_tovsiye_et("daxili", "krem")["tonlama_lazimdir"])

    def test_120m2_bej(self):
        h = boya_hesabla("PoliPlus B baza", dosheme_sahesi=120, qat_sayi=2)
        self.assertEqual(h["divar_sahesi_m2"], 300.0)
        self.assertEqual(h["lazim_olan_litr"], 66.0)                         # 300×2/10×1.1
        self.assertTrue(h["sahe_texminidir"])
        self.assertAlmostEqual(h["umumi_qiymet"], sum(q["cem"] for q in h["qablar"]))
        self.assertGreaterEqual(sum(qab_litri(q["hecm"]) * q["say"] for q in h["qablar"]), 66.0)

    def test_xetalar(self):
        self.assertIn("xeta", boya_hesabla("Yoxdur boya", dosheme_sahesi=50))
        self.assertIn("xeta", boya_hesabla("Ultra"))
        self.assertIn("xeta", M.sebet_linki_hazirla("PoliPlus B baza", 10))   # rəng kodu tələb olunur

    def test_link(self):
        self.assertEqual(sebet_linki("Ultra", 2, 3), "https://boyaxana.az/#add=9.2.0.3")
        s = M.sebet_linki_hazirla("PoliPlus B baza", 66, "1015-Y10R")
        self.assertTrue(s["link"].startswith("https://boyaxana.az/#add=14."))
        self.assertIn(".1015-Y10R", s["link"])


# ---- Gemini-ni təqlid edən saxta müştəri: funksiya çağırışı dövrünü yoxlayır ----
class SaxtaTypes:
    class Part:
        @staticmethod
        def from_function_response(name, response):
            return ("funksiya_cavabi", name, response)


class SaxtaChat:
    """1-ci cavab: mehsul_tovsiye_et istəyir; 2-ci: boya_hesabla; 3-cü: mətn."""
    def __init__(self):
        self.gonderilen = []

    def send_message(self, mesaj):
        self.gonderilen.append(mesaj)
        n = len(self.gonderilen)
        if n == 1:
            return SimpleNamespace(function_calls=[SimpleNamespace(name="mehsul_tovsiye_et", args={"yer": "daxili", "reng": "açıq bej"})], text=None)
        if n == 2:
            mehsul = mesaj[0][2]["netice"]["mehsul"]
            return SimpleNamespace(function_calls=[SimpleNamespace(name="boya_hesabla", args={"mehsul_adi": mehsul, "dosheme_sahesi": 120.0, "qat_sayi": 2.0})], text=None)
        netice = mesaj[0][2]["netice"]
        return SimpleNamespace(function_calls=None, text=f"{netice['mehsul']}: {netice['lazim_olan_litr']} L, {netice['umumi_qiymet']} ₼")


class GeminiDovru(unittest.TestCase):
    def test_funksiya_dovru(self):
        chat = SaxtaChat()
        cavab = M.cavab_al(chat, SaxtaTypes, "120 m² mənzil, açıq bej")
        self.assertTrue(cavab.startswith("PoliPlus B baza: 66.0 L"))
        self.assertEqual(len(chat.gonderilen), 3)

    def test_namelum_funksiya(self):
        self.assertIn("xeta", M.funksiyani_icra_et("sil_her_seyi", {}))
        self.assertIn("xeta", M.funksiyani_icra_et("boya_hesabla", {"yanlis": 1}))


if __name__ == "__main__":
    unittest.main()
