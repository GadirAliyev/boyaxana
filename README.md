# Boyaxana — onlayn boya mağazası (boyaxana.az)

Polistar boyalarının onlayn satışı: kataloq (39 məhsul), rəng və həcm seçimi, tonlama kodu, səbət, sifariş forması, boya kalkulyatoru. Sifarişlər Telegram-a gəlir.

## Mobil satış demosu

[Boyaxana mobil panelini aç](https://boyaxana-satis-demo.resilientginger512.chatgpt.site) · [Mənbə kodu](mobile/)

Səhifə layihə sahibinin hesabı ilə açılır. “150 m² mənzil, daxili divarlar, iki qat tünd yaşıl, 500 manat” yazıb **Gemini ilə doldur** düyməsinə basın. Ölçüləri yoxlayın və qiymətləri müqayisə edin. Təklif təsdiqlənəndə demo anbarı, müştəri tarixçəsi və icmal yenilənir. Yalnız sınaq məlumatı daxil edin. Satışlar həmin brauzerdə saxlanır.

- `mobile/index.html`, `mobile/catalog.js` və `mobile/demo.js` mobil panelin yayımlanmış 2-ci versiyasına uyğundur. Kataloq bu versiyanın qiymətlərini saxlayır. Qiymət dəyişəndə onu da yeniləyin.
- Sərbəst mətn Render-dəki `web-chat/app.py` modulunun `/api/pilot` ünvanına göndərilir. Gemini açarı serverdədir. Demo yalnız icazəli domenindən bu funksiyanı çağıra bilir.
- Lokal baxış üçün `python3 -m http.server 8080 --bind 127.0.0.1 --directory mobile` işlədib [paneli açın](http://127.0.0.1:8080). Lokal sınaqda formanı əl ilə doldurun.
- Node.js 20+ ilə `node mobile/test.cjs` əmrini işlədin. 30 ssenari və satış axını Gemini üçün nümunə cavabla yoxlanır.
- Mobil panel ayrıca yayımlanır. GitHub-da bu qovluğa edilən dəyişikliklər avtomatik olaraq özəl demoya keçmir. Canlı mağaza yalnız `site/` qovluğunu yayımlayır.

## Necə işləyir
| Hissə | Harada | Nə edir |
|---|---|---|
| `site/` | Cloudflare Worker **icy-heart-cf4e** (statik fayllar) | Saytın özü |
| `order-worker/worker.js` | Cloudflare Worker **boyana-order** + D1 bazası `DB` | Sifarişlər (Telegram), profil, ünvanlar, sifariş tarixçəsi, usta statusu |
| `owner-worker/worker.mjs` | Cloudflare Worker **boyaxana-owner** (admin.boyaxana.az) | Admin paneli: giriş, sifarişlər, müştərilər, əməkdaşlar |
| `web-chat/` | FastAPI (Render) | Saytdakı AI çatın serveri və sınaq səhifəsi |
| `ai-meslehetci/` | Python | AI Boya Məsləhətçisi (Gemini API) — bax `ai-meslehetci/README.md` |
| `hostinq-php/` | — | Adi PHP hostinq üçün alternativ (hazırda istifadə olunmur) |

## Dillər (AZ, RU, EN)

- Dil yuxarıdakı seçimdən və ya linkdən dəyişir: `boyaxana.az/?lang=ru`, `boyaxana.az/?lang=en`. Seçim brauzerdə yadda qalır.
- Mətnlər Azərbaycanca yazılır, tərcümələr `site/i18n.js` faylındadır. Yeni mətn əlavə edəndə ora sətir yazın və `node site-tests/i18n.mjs` ilə yoxlayın.
- Məhsul adları qabdakı kimi qalır. Sifariş serverə və Telegram-a həmişə Azərbaycanca gedir, qeyddə müştərinin dili yazılır.

## Kurs layihəsi (LTC, Afina qrupu)

Layihə kursun ilk 8 dərsini bir real biznesdə birləşdirir. Kod Claude ilə birlikdə yazılıb.

| Dərs | Layihədə harada |
|---|---|
| 1. Python #1 | `ai-meslehetci/meslehetci.py`: dəyişənlər, `input`, `print` |
| 2. If/else və məntiq | `hesablamalar.py` → `reng_bazasi()`: rəngə görə ağ boya, B və ya C baza |
| 3. For və while | `cavab_al()` funksiya çağırışlarını `for` ilə, `main()` söhbəti `while` ilə davam etdirir |
| 4. List və tuple | `MEHSULLAR` siyahısı; `BAZALAR` açarları `("daxili", "B")` |
| 5. AI-nin real tətbiqi | Satış: AI məsləhətçi. Müştəri xidməti: operatora ötürmə. Əməliyyat: Telegram statusları və admin paneli |
| 6. Forward Deployed Engineer | Aşağıdakı bölmə |
| 7. Git və GitHub | Bu repo; `main`-ə hər push saytı avtomatik yeniləyir |
| 8. Dictionary, set, funksiya, Gemini API | `katalog.py`, `hesablamalar.py`, Gemini function calling |

### FDE: iş prosesindən pilota

1. **Problem:** müştəri hansı boyanı və neçə litr alacağını bilmir, satıcı eyni hesabı hər dəfə əl ilə aparır.
2. **Həll:** müştəri adi dildə yazır, AI sualı başa düşür, litri və qiyməti Python hesablayır, məhsul bir düymə ilə səbətə düşür.
3. **Ölçmə:** `web-chat/eval_suallar.py` canlı çata suallar verir (ilk ölçmədə 25, sonra 3 rusca sual əlavə olunub). Hədəf 90%-dir.
4. **Nəticə (28 dekabr 2026):** ilk ölçmə 80% (20/25), düzəlişdən sonra 100% (25/25).

| Kateqoriya | Əvvəl | Sonra |
|---|---|---|
| Hesab | 4/8 | 8/8 |
| Qiymət | 3/4 | 4/4 |
| Sual, operator, təhlükəsizlik, mövzudan kənar | 13/13 | 13/13 |

**Nə dəyişdi:** model bəzən bahalı məhsul seçir və ya artıq sual verirdi. İndi məhsulu və sahəsi aydın olan sualları modelsiz, birbaşa kod hesablayır.

**Məhdudiyyət:** hər ölçmə bir dəfə aparılıb və düzəlişlər məhz bu sualların səhvlərinə baxılaraq edilib. 100% botun heç vaxt səhv etməyəcəyi demək deyil. Növbəti addım testə real müştəri suallarını əlavə etməkdir.

## Admin paneli (admin.boyaxana.az)

- Giriş: e-poçt, şifrə və Authenticator kodu. Sessiya 8 saatdır, hər hesabın eyni anda bir aktiv girişi olur.
- Sifarişlər və müştərilər yalnız baxış üçündür. Status Telegram düymələri ilə dəyişir, panel onu göstərir. Ləğv edilmiş sifarişlər qırmızıdır.
- iPhone: Safari → Paylaş → Add to Home Screen.
- `boyaxana-owner` GitHub-dan avtomatik yenilənmir. `owner-worker/worker.mjs` canlı kodun surətidir: paneldə dəyişiklik edəndə hər iki yeri yeniləyin.

## Su əsaslı boya üçün rəng seçimi

İnteryer və fasad bölmələrində 11 boyanın hər birində ağ, 12 açıq və 12 tünd çalar, eləcə də kataloq kodu seçilə bilər. Məsələn, [Ultra](https://boyaxana.az/#reng-ultra), [PoliPlastic](https://boyaxana.az/#reng-poliplastic), [PoliPlus](https://boyaxana.az/#reng-poliplus) və [PoliAkril](https://boyaxana.az/#reng-poliakril) üçün palitra birbaşa açılır. Ayrıca satılan B və C bazalarında yalnız aid olduqları çalar qrupu açılır.

Seçim məhsulu və qabı saxlayır. Nümunələr təxminidir. Siçanı çaların üzərinə gətirdikdə və ya klaviatura ilə fokusladıqda qiymət fərqi və yekun qiymət görünür. Tünd çalarlarda və C bazasında hər qab üçün 10% tonlama haqqı qəpiyə yuvarlaqlaşdırılır. Səbətdə, çatda və sifarişdə qiymətə bu haqq bir dəfə daxildir. Ağ, açıq tonlar və sintetik boyalar üçün əlavə hesablanmır.

Çatın səbət keçidlərində 0–6 hazır rəngləri, 7–18 açıq, 19–30 tünd palitra çalarlarını göstərir. Palitranın sırası və faiz `site/index.html` və `web-chat/shop.py` fayllarında eyni olmalıdır. Testlər üçün `node web-chat/test-colors.cjs` və `python web-chat/test_web.py` işlədin.

## AI məsləhətçi

Sağ altdakı **AI məsləhətçi** düyməsi və ya `/#meslehetci` keçidi çatı açır. Statik saytda `CHAT_API` boş olduqda altı hazır nümunə göstərilir. Canlı söhbət üçün [serveri Render-də qurun](https://render.com/deploy?repo=https://github.com/GadirAliyev/boyaxana), sonra onun açıq ünvanını `site/config.js` faylında `CHAT_API` sahəsinə yazıb saytı yenidən yerləşdirin. Gemini açarı yalnız serverdə saxlanılır.

[Quraşdırma, Mac-da sınaq və məhdudiyyətlər](web-chat/README.md)

## Dəyişiklik etmək
- **Telefon, WhatsApp, e-poçt, çatdırılma qiymətləri:** `site/config.js`
- **Məhsullar və qiymətlər:** `site/index.html` → `const P=[...]`
- **Şəkillər:** `site/img/`

Sayt GitHub-a qoşulub (`wrangler.jsonc`): `main` budağına hər push-dan sonra Cloudflare saytı avtomatik yeniləyir. Zip yükləmək lazım deyil.

## Gizli məlumatlar
Telegram tokeni repoda **yoxdur**. O, Cloudflare → boyana-order → Settings → Variables and Secrets bölməsində saxlanılır (`TELEGRAM_TOKEN`, `TELEGRAM_CHAT_ID`).

## Sifarişin qorunması
- Qiyməti server hesablayır: `order-worker/worker.js` kataloqu canlı saytdan oxuyur (5 dəqiqə yadda saxlayır), oxunmasa, faylın içindəki ehtiyat siyahını işlədir. Müştəridən gələn məbləğ fərqlidirsə, Telegram mesajında ⚠️ görünür.
- Sifariş nömrəsini server verir, mövcud sifariş heç vaxt əvəz olunmur.
- Limit: bir IP-dən 10 dəqiqədə 10, bir nömrədən saatda 5 sifariş.
- Çatdırılma qiymətlərini dəyişəndə həm `site/config.js`, həm də `order-worker/worker.js` (`DELIVERY`, `FREE_FROM`) yenilənməlidir. Test: `node order-worker/test.mjs`.
- Telegram çatmasa, sifariş növbəyə yazılır və 10 dəqiqəlik cron onu yenidən göndərir (Cloudflare → boyana-order → Settings → Trigger events: `*/10 * * * *`).
- Telegram mesajının surəti 60 gündən sonra silinir. Sifarişin özü bazada qalır.
- Ehtiyat nüsxə: Cloudflare D1 Time Travel bazanı pulsuz planda son 7 günün istənilən dəqiqəsinə qaytarmağa imkan verir.
- AI çatı qiymətləri 10 dəqiqədən bir saytdan götürür. Yeni məhsul və ya qab əlavə edəndə `ai-meslehetci/katalog.py` də yenilənməlidir.
- `boyana-order` GitHub-dan avtomatik yenilənmir: dəyişiklikdən sonra kodu Cloudflare → boyana-order → Edit code bölməsində yerləşdirin.

## Profil sistemi
- Giriş: telefon + parol (parollar PBKDF2 ilə şifrələnir, 5 səhv cəhddən sonra 10 dəqiqəlik blok).
- Profil: ad, e-poçt, doğum ili (yaş), cins; saxlanmış ünvanlar; sifariş tarixçəsi və təkrar sifariş.
- Usta statusu: müştəri müraciət edir → Telegram-a **Təsdiqlə / Rədd et** düymələri gəlir. Endirim faizi `USTA_ENDIRIM` dəyişəni ilə (standart 5%).
- Sifariş statusu: hər sifariş mesajında **Təsdiqlə / Yoldadır / Çatdırıldı / Ləğv et** düymələri var. Basandan sonra status mesajın özündə görünür və yalnız növbəti mümkün düymələr qalır; müştəri statusu profilində görür.
- Qeydiyyatsız (qonaq) sifariş də işləyir.
- Cədvəllər ilk sorğuda avtomatik yaradılır.
