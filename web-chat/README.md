# Boyaxana · AI məsləhətçi

Çatı sağ aşağı küncdəki **AI məsləhətçi** düyməsi və ya `/#meslehetci` keçidi açır. Söhbət daxili divar boyaları üçündür. Hesablamaları `ai-meslehetci/` qovluğundakı Python funksiyaları aparır. Məhsul yalnız müştəri səbət düyməsini basanda əlavə edilir.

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

## Məhdudiyyətlər

- Statik saytda üç nümunə əvvəlcədən hesablanıb. Kataloq dəyişəndə nümunələri də yeniləyin.
- Canlı rejimdə son dörd sual-cavab cütü cari mesajla birlikdə Gemini-yə ötürülür. Şəxsi məlumat daxil etməyin. Səhifə yenilənəndə brauzerdə söhbət silinir.
- Məhsul qiymətinə çatdırılma daxil deyil. Tonlama kodunun kataloqda mövcudluğunu satıcı ilə dəqiqləşdirin.
- Server bir prosesdə IP üzrə dəqiqədə 8, ümumi 40 sorğu qəbul edir. Hər sorğu bir neçə model çağırışı edə bilər. İctimai istifadədən əvvəl provayderdə xərcləri, kvotanı, trafik limitlərini və məxfilik bildirişini yoxlayın.
