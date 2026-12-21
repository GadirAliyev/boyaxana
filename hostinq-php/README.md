# Boyaxana.az — saytı hostinqə qoymaq

## Lazım olanlar
- PHP dəstəkli istənilən ucuz hostinq (cPanel, PHP 7.4 və ya daha yeni)
- boyaxana.az domeni
- Telegram botu (@BotFather → /newbot → token)
- Telegram ID-niz (@userinfobot)

## Addımlar
1. **Domeni hostinqə bağlayın.** Domeni aldığınız yerin panelində DNS (nameserver) qeydlərini hostinqin verdiyi nameserverlərlə əvəz edin. Bunun işə düşməsi bir neçə saat çəkə bilər.
2. **Faylları yükləyin.** cPanel → File Manager → `public_html` qovluğu → `boyaxana-sayt.zip` faylını yükləyin → sağ klik → Extract. `index.html` birbaşa `public_html` qovluğunun içində olmalıdır.
3. **Telegram ayarı.** `config.php` faylını açın (Edit) və bunları yazın:
   - `TELEGRAM_TOKEN` — BotFather-in verdiyi token
   - `TELEGRAM_CHAT_ID` — @userinfobot-un verdiyi rəqəm (bir neçə nəfər üçün vergüllə: `123,456`)

   Botunuza Telegram-da əvvəlcədən bir mesaj yazın, yoxsa bot sizə yaza bilməz.
4. **Sayt ayarları.** `config.js` faylında telefonu, WhatsApp nömrəsini, ünvanı və çatdırılma qiymətlərini yazın.
5. **SSL (https).** cPanel → SSL/TLS Status → AutoSSL və ya Let's Encrypt → domen üçün işə salın.
6. **Yoxlama.** Saytda test sifarişi verin. Mesaj Telegram-a gəlməlidir.

## Sifarişlərin ehtiyat nüsxəsi
Bütün sifarişlər `data/orders.csv` faylına da yazılır. File Manager-dən yükləyib Excel-də aça bilərsiniz. Bu qovluq brauzerdən görünmür.

## Qiymətləri və məhsulları dəyişmək
Məhsullar `index.html` faylındakı `const P=[...]` siyahısındadır. Yeni prayslist gələndə onu Claude-a göndərin, faylı yeniləsin.

## Kart ödənişi
Bank e-commerce müqaviləsi və texniki sənədləri (API) verəndə kart ödənişi `order.php` faylına qoşulacaq. O zaman qiymətlər serverdə də yoxlanacaq.
