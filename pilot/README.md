# Boyaxana • Satış pilotu

Mac-da GitHub arxivini açın. Terminalda repo qovluğundan Python 3.11+ ilə başladın.

```sh
python3 pilot/pilot.py
```

[Operator paneli](http://127.0.0.1:8787) brauzerdə açılır. Dayandırmaq üçün Ctrl+C basın. Əlavə paket lazım deyil. Terminal mühitində GEMINI_API_KEY varsa sərbəst mətnlə formanın doldurulması aktivləşir. GEMINI_MODEL dəyişəni ilə modeli seçmək olar. Gemini-yə yalnız sorğu mətni gedir. Şəxsi məlumat yazmayın. Cavabı operator yoxlayır. Açar yoxdursa formanı əl ilə doldurun.

## Təqdimat

1. 150 m² mənzil, daxili divar, iki qat tünd yaşıl, 500 ₼ seçin. Döşəmə sahəsindən divar üçün təxmini 375 m² alınır. Qiymətdə tonlama ayrıca görünür. Ağ rəngi seçib təkrar hesablayın.
2. Təklifi seçin. Nümunə ad, 0500000000 və istəyə görə rəng kodu yazın. Tünd rəng üçün razılığı yoxlayıb satışı təsdiq edin.
3. İcmalda satışa və anbarda qalan qablara baxın. Müştərilər bölməsində əvvəlki sifarişin ölçü və rəngini təkrar istifadə edin. Məhsulu cari təkliflərdən yenidən seçin.
4. Anbarda bir məhsulun bütün qablarını sıfırlayın. Növbəti hesablamada alternativləri yoxlayın. Üç və daha az qab azalan stok sayılır.
5. Sınaqlar bölməsində 30 yoxlamanı başladın.

Təkliflərin sayı hər hesablamanı əhatə edir. Çevrilmə Bakı vaxtı ilə bu gün yaradılmış təkliflərin təsdiqlənən hissəsidir. Yeni müştərilər telefonla fərqləndirilir. Gemini göstəricisi modelin köməyi ilə hazırlanan təklifləri sayır.

## Sərhədlər

Tək operator, lokal SQLite, yalnız sınaq məlumatları. İstifadəçi hesabı yoxdur. Serveri internetə açmayın. Fayl ev qovluğunda .boyaxana-pilot.sqlite3 adlanır. İlk stok demo rəqəmləridir. Saytın D1 bazası, Telegram və real anbarla əlaqə yoxdur. Satışlar və rəng kodları lokal saxlanır. Qalıqlar məhsul və qab üzrədir. Toner ehtiyatı ayrıca izlənmir. Məhsul, qab, normativ və qiymətlər mövcud Python kataloqundan gəlir. Eyni məhsul iki büdcə sinfindədirsə bir dəfə göstərilir. Dəqiq divar ölçüsünü bilirsinizsə “Boyanan səth” seçin.

## Yoxlama

```sh
python3 pilot/scenarios.py
# İstəyə görə, mövcud çat serverinə 30 real sorğu göndərir, API xərci ola bilər
python3 pilot/scenarios.py http://127.0.0.1:8000
```

Birinci əmr lokal qaydaları ölçür. İkinci əmr web-chat/eval_suallar.py faylının 25 sualına 5 sual əlavə edir. Bu, mağaza çatının cavablarını qiymətləndirir. Pilotun Gemini ilə forma doldurması ayrıca əl ilə yoxlanmalıdır.
