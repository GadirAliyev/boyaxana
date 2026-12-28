# Boyaxana · AI məsləhətçi

Çatı sağ aşağı küncdəki **AI məsləhətçi** düyməsi və ya `/#meslehetci` keçidi açır. Çat kataloqdakı 39 məhsulun seçiminə, qiymətinə və qab sifarişinə kömək edir. Hesablamaları `ai-meslehetci/` qovluğundakı Python funksiyaları aparır. Məhsul yalnız müştəri səbət düyməsini basanda əlavə edilir.

## Sayta qoşulma

1. [Render-də server yarat](https://render.com/deploy?repo=https://github.com/GadirAliyev/boyaxana) keçidini açın. Xidmətin parametrləri [render.yaml](../render.yaml) faylındadır. Planı və mümkün xərcləri təsdiqdən əvvəl yoxlayın.
2. Render-in soruşduğu `GEMINI_API_KEY` sahəsinə mövcud açarı daxil edin. Açarı GitHub-a, sayta və ya çata yazmayın. `GEMINI_MODEL` hesabınızda aktiv olan modelə uyğun dəyişdirilə bilər.
3. Server işə düşəndə onun açıq HTTPS ünvanını açın. Sınaq səhifəsində çatın işlədiyini yoxlayın. “120 m² mənzil, daxili divar, iki qat açıq bej, orta büdcə” yazın. Məhsulun adını, hesablanmış miqdarı və qiyməti yoxlayın. Tonlama kodunu öz kataloqunuzdan seçin. Sınaq səhifəsində profilə giriş və real sifariş göndərilməsi söndürülüb.
4. [site/config.js](../site/config.js) faylında `CHAT_API` sahəsinə həmin xidmətin ünvanını yazın. Məsələn, `CHAT_API: "https://SERVIS-ADI.onrender.com",`. Sonuna `/api` əlavə etməyin. Səhifədə çat üçün skript artıq qoşulub.
5. Cloudflare-də saytın hazırkı versiyasını saxlayın və repo üzrə `icy-heart-cf4e` sayt layihəsinin adını yoxlayın. Yenilənmiş `site/` qovluğunun **bütün məzmununu**, o cümlədən şəkilləri yerləşdirin. Sifariş servisini dəyişməyin.
6. Saytı yeniləyin və [çatı açın](https://boyaxana.az/#meslehetci). Səbətə məhsulu yalnız onun adını, qiymətini və rəng kodunu yoxladıqdan sonra əlavə edin. Çatı yenidən demo rejiminə keçirmək üçün `CHAT_API` sahəsini boşaldıb saytı yenidən yerləşdirin.

Render-də avtomatik yeniləmə söndürülüb. Serverdəki dəyişikliklər üçün yenidən deploy edin. `/api/status` ünvanındakı `configured` sahəsi yalnız açarın təyin olunduğunu bildirir. Canlı bağlantını söhbətdə yoxlayın.

## Mac-da sınaq

Repo qovluğunda Python 3.11 və ya daha yeni versiya ilə aşağıdakı əmri işlədin.

```sh
sh web-chat/local.sh
```

İlk açılışda paketlər ayrıca virtual mühitə yüklənir. Açar soruşulanda demo üçün Enter basın. Canlı sınaq üçün açarı yalnız terminalın gizli sahəsinə daxil edin. [Lokal çatı açın](http://127.0.0.1:8000/#meslehetci). Serveri dayandırmaq üçün Ctrl+C basın.

## Yoxlama

Repo qovluğunda veb serverin Python mühiti, test üçün `httpx` və Node.js ilə işlədin.

```sh
python -m unittest discover -s ai-meslehetci
python web-chat/test_web.py
node web-chat/test-widget.cjs
```

Testlərdə Gemini cavabları və brauzer elementləri təqlid olunur. Real sifariş və ya ödəniş göndərilmir.

## Nümunələr

- “Bağ evini boyayıram” → daxili divar və ya fasad olduğunu dəqiqləşdirir.
- “Fasad, hündürlük 6 m, perimetr 120 m” → 720 m² ümumi sahə. Ağ PoliAkril, iki qat və 10% ehtiyatla 158,4 L, 690,10 ₼.
- “80 m² fasad, iki qat ağ” → PoliAkril, 17,6 L, 86,60 ₼.
- “5 × 4 m tavan, iki qat ağ” → PoliTavan, 4,4 L, 15,40 ₼.
- “12 m² metal qapıya iki qat qara parlaq sintetik boya” → Parlaq Boya, 3,3 L, 44,20 ₼, qara rəng.
- “10 kq Exterior akril macun, 2 qab” → 40,20 ₼.

## Məhdudiyyətlər

- Fasad və divarlar üçün hazır sahə və ya perimetr × hündürlük qəbul olunur. Qapı və pəncərələrin ümumi sahəsi verildikdə çıxılır, əks halda hesab ümumi sahəyə görə aparılır. Tavan üçün uzunluq × en istifadə olunur. Yalnız otağın divarları üçün döşəmə sahəsindən təxmini hesablama mümkündür.
- Hesaba 10% ehtiyat daxildir. Tonlama bazaları və PoliTavan üçün təxmini 10 m²/L norma cavabda göstərilir. Digər məhsullarda m²/L norması yoxdursa, uyğun qab və qiymətlər göstərilir. Həcm və çəki çevrilməsində su əsaslı boya üçün mövcud 1,4 kq/L təxmini əmsalı işlənir.
- Yeni serverin `/api/status` cavabında `catalog_size` göstərilir. Köhnə server yenilənənədək canlı çat yalnız daxili divar nümunəsini göstərir.

- Statik saytda altı nümunə əvvəlcədən hesablanıb. Kataloq dəyişəndə nümunələri də yeniləyin.
- Canlı rejimdə son dörd sual-cavab cütü cari mesajla birlikdə Gemini-yə ötürülür. Şəxsi məlumat daxil etməyin. Səhifə yenilənəndə brauzerdə söhbət silinir.
- Məhsul qiymətinə çatdırılma daxil deyil. Tonlama kodunun kataloqda mövcudluğunu satıcı ilə dəqiqləşdirin.
- Server bir prosesdə IP üzrə dəqiqədə 8, ümumi 40 sorğu qəbul edir. Gündəlik limit bir IP üçün 100, ümumi 1000 mesajdır; operatora bir IP-dən saatda 3 müraciət göndərmək olar. Sayğaclar server yenidən başlayanda sıfırlanır. Boyadan kənar suallara cavab verilmir. Hər sorğu bir neçə model çağırışı edə bilər. İctimai istifadədən əvvəl provayderdə xərcləri, kvotanı, trafik limitlərini və məxfilik bildirişini yoxlayın.

## Operatora ötürmə (Telegram)

Müştəri operator istəyəndə, şikayət, qaytarma və ya sifariş statusu haqqında yazanda çat nömrəsini soruşur, sonra nömrəni və son mesajları Telegram-a göndərir. Nömrə Gemini-yə ötürülmür. Telegram mesajı qəbul etməsə, çat bunu müştəriyə açıq deyir.

Render → boyaxana-chat → Environment bölməsində `TELEGRAM_TOKEN` və `TELEGRAM_CHAT_ID` əlavə edin (`boyana-order` Worker-indəki dəyərlərlə eyni), sonra yenidən deploy edin.

## Pilotun ölçülməsi

`python web-chat/eval_suallar.py https://boyaxana-chat.onrender.com` 25 sual göndərir və düzgün cavab faizini göstərir. Uğur meyarı 90%-dir. İlk nəticə (28 dekabr 2026) 80%, düzəlişdən sonra 100% olub. Hər dəyişiklikdən sonra yenidən ölçün. Mac-da `CERTIFICATE_VERIFY_FAILED` xətası çıxsa, Python qovluğundakı `Install Certificates.command` faylını işə salın.
