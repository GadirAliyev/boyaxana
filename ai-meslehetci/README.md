# 🎨 AI Boya Məsləhətçisi (Python + Gemini API)

Müştəri adi dildə yazır: *"120 m² mənzilim var, divarları açıq bej rəngə boyamaq istəyirəm. Hansı boyanı alım?"*
Məsləhətçi çatışmayan məlumatı soruşur, kataloqdan uyğun boyanı seçir, sərfiyyatı və ən ucuz qab kombinasiyasını hesablayır, ümumi qiyməti göstərir və saytda **səbətə əlavə edən link** verir.

## İşə salmaq
```bash
pip install -r requirements.txt
export GEMINI_API_KEY="açarınız"          # Windows: set GEMINI_API_KEY=açarınız
python meslehetci.py                     # söhbət
python meslehetci.py --log               # Gemini-nin hansı funksiyanı çağırdığını da göstərir
python meslehetci.py --numune            # API olmadan nümunə hesablama
python -m unittest -v                    # testlər (API lazım deyil)
```
API açarı: https://aistudio.google.com/apikey · Model: `GEMINI_MODEL` dəyişəni ilə dəyişmək olar (standart `gemini-3.5-flash`).

## Necə işləyir
1. `meslehetci.py` müştərinin mesajını Gemini-yə göndərir.
2. Gemini cavab yazmaq əvəzinə **funksiya çağırmağı** istəyə bilər (function calling).
3. Python həmin funksiyanı icra edir (`hesablamalar.py`) və nəticəni Gemini-yə qaytarır.
4. Gemini nəticəyə əsasən müştəriyə cavab yazır.

Qiymət və litr hesabını AI uydurmur: hamısı Python funksiyalarında hesablanır, testlərlə yoxlanılır.

## Fayllar
| Fayl | Nə var |
|---|---|
| `katalog.py` | 39 məhsul — hər biri **dictionary** (ad, sərfiyyat, qablar, qiymətlər) |
| `hesablamalar.py` | **Funksiyalar**: rəng → baza, divar sahəsi, litr, ən ucuz qablar, səbət linki |
| `meslehetci.py` | **Gemini API**, sistem təlimatı, funksiya çağırışı dövrü, söhbət |
| `test_meslehetci.py` | 12 test (`unittest`), saxta Gemini ilə dövr testi |

## Kursda keçilən mövzular
| Mövzu | Harada |
|---|---|
| Funksiyalar, arqumentlər, default dəyərlər | `boya_hesabla(mehsul_adi, dosheme_sahesi=0, ..., qat_sayi=2)` |
| Dictionary, list | `MEHSULLAR`, `TOVSIYE_CEDVELI` (dictionary içində dictionary), `FUNKSIYALAR` |
| Set | `ACIQ_RENGLER`, `TUND_RENGLER`; `reng_bazasi()`-da kəsişmə `&`, `movcud_rengler()` — set comprehension |
| Tuple | `BAZALAR` dictionary-sinin açarları: `("daxili", "B")` |
| Şərt operatorları | `reng_bazasi()`: ağ → ağ boya, açıq → B baza, tünd → C baza |
| `for`, rekursiya | `en_ucuz_qablar()`: bütün qab kombinasiyalarını yoxlayır |
| `while` | `main()`: müştəri "çıx" yazana qədər söhbət davam edir |
| Xəta idarəsi | `try/except` funksiya çağırışında və API-də |
| API | `google-genai`: `Client`, `chats.create`, function calling |
| Test | `unittest` |

## Qaydalar və fərziyyələr
- Mənzilin yalnız döşəmə sahəsi verilibsə, divar sahəsi ≈ sahə × 2.5 (qapı-pəncərə çıxılmış) — təxmini.
- 10% ehtiyat əlavə olunur; 1 L su əsaslı boya ≈ 1.4 kq.
- Sərfiyyatı yazılmayan su əsaslı boyalar üçün 10 m²/L götürülür.
- Səbət linki: `boyaxana.az/#add=ID.ÖLÇÜ.RƏNG.SAY[.KOD]` — sayt bunu oxuyub məhsulları səbətə atır.
