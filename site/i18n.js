// Saytın dilləri: AZ (əsas), RU, EN.
// Bütün mətnlər index.html və boya-chat.js-də Azərbaycanca yazılır, bu fayl ekranda görünəni tərcümə edir.
// Səbət, sifariş və serverə gedən məlumat həmişə Azərbaycanca qalır. Məhsul adları qabdakı kimidir, tərcümə olunmur.
// Yeni mətn əlavə edəndə aşağıya sətir yazın və yoxlayın: node site-tests/i18n.mjs
(()=>{
"use strict";
const T=[ // [az, ru, en]
// Başlıq və giriş
["Kataloq","Каталог","Catalogue"],["Kalkulyator","Калькулятор","Calculator"],["Çatdırılma","Доставка","Delivery"],["Şərtlər","Условия","Terms"],
["Profil","Профиль","Profile"],["Daxil ol","Войти","Sign in"],["Səbət","Корзина","Cart"],["Səbəti aç","Открыть корзину","Open cart"],["Dil","Язык","Language"],
["Evinizin rəngi bir kliklə qapınızda","Краска для вашего дома в один клик","The colour of your home, delivered in one click"],
["Polistar interyer, eksteryer, sellülozik və sintetik boyaları: astarlar, laklar, tinerlər. Rəngi və həcmi seçin, Bakı daxilində 24 saata çatdıraq.","Интерьерные, фасадные, целлюлозные и синтетические краски Polistar, а также грунтовки, лаки и растворители. Выберите цвет и объём, доставим по Баку за 24 часа.","Polistar interior, exterior, cellulose and synthetic paints, plus primers, varnishes and thinners. Choose a colour and size and we deliver within Baku in 24 hours."],
["Kataloqa keç","Перейти в каталог","Browse the catalogue"],["Nə qədər boya lazımdır?","Сколько краски нужно?","How much paint do I need?"],
["Polistar məhsulu","товаров Polistar","Polistar products"],["24 saat","24 часа","24 hours"],["Bakıda çatdırılma","доставка по Баку","delivery in Baku"],["100 ₼-dan","от 100 ₼","from 100 ₼"],["pulsuz çatdırılma","бесплатная доставка","free delivery"],
["Boya qabları və fırça zolağı","Банки с краской и мазок кисти","Paint cans and a brush stroke"],["MAT","МАТ","MATT"],["FASAD","ФАСАД","FACADE"],["EMAL","ЭМАЛЬ","ENAMEL"],
// Kataloq
["Hamısı","Все","All"],["İnteryer","Интерьер","Interior"],["Fasad","Фасад","Exterior"],["Astar və macun","Грунтовки и шпатлёвки","Primers and fillers"],["Sintetik","Синтетические","Synthetic"],["Lak və vernik","Лаки","Varnishes"],["Sellülozik","Целлюлозные","Cellulose"],["Yapışqan","Клей","Glue"],
["Məhsul axtar: məs. Ultra, fasad, lak, tiner","Поиск: например, Ultra, фасад, лак","Search: e.g. Ultra, exterior, varnish"],["Sırala","Сортировка","Sort"],["Populyar","Популярные","Popular"],["Ucuzdan bahaya","Сначала дешёвые","Price: low to high"],["Bahadan ucuza","Сначала дорогие","Price: high to low"],
["Qiymətlər manatla göstərilib. Su əsaslı boyalarda tünd rəng seçdikdə qiymətə avtomatik 10% tonlama haqqı əlavə olunur.","Цены указаны в манатах. При выборе тёмного цвета для водных красок к цене автоматически добавляется 10% за колеровку.","Prices are in manats. When you choose a dark shade of a water-based paint, a 10% tinting fee is added automatically."],
["Heç nə tapılmadı. Axtarışı dəyişin.","Ничего не найдено. Измените запрос.","Nothing found. Try a different search."],["Səbətə","В корзину","Add to cart"],["Əlavə olundu ✓","Добавлено ✓","Added ✓"],
// Məhsul təsvirləri
["Parlaq sintetik boya: metal və taxta, daxili və xarici","Глянцевая синтетическая краска: металл и дерево, внутри и снаружи","Gloss synthetic paint for metal and wood, indoors and outdoors"],
["Yüksək parlaq, saralmayan, havaya davamlı","Высокоглянцевая, не желтеет, устойчива к погоде","High gloss, non-yellowing, weather-resistant"],
["Metalı pasdan qoruyan boya","Краска, защищающая металл от ржавчины","Paint that protects metal from rust"],
["Mat sintetik boya, daxili və xarici","Матовая синтетическая краска, для внутренних и наружных работ","Matt synthetic paint, indoor and outdoor"],
["400°C-yə davamlı: radiator, soba, boru, çən","Выдерживает 400°C: радиаторы, печи, трубы, баки","Heat-resistant to 400°C: radiators, stoves, pipes, tanks"],
["400°C-yə davamlı, bürünc parıltı","Выдерживает 400°C, бронзовый блеск","Heat-resistant to 400°C, bronze sheen"],
["Asfalt və beton üzərində nişanlama üçün","Для разметки на асфальте и бетоне","For marking asphalt and concrete"],
["Sintetik boya və laklar üçün durulaşdırıcı, alət təmizləyici","Растворитель для синтетических красок и лаков, очиститель инструмента","Thinner for synthetic paints and varnishes, tool cleaner"],
["Silikonlu dekorativ boya: yuyulan, antibakterial, rütubətə davamlı","Декоративная краска с силиконом: моющаяся, антибактериальная, влагостойкая","Decorative silicone paint: washable, antibacterial, moisture-resistant"],
["Su əsaslı akril mat boya, suya davamlı, iz qoymur","Водная акриловая матовая краска, водостойкая, не оставляет следов","Water-based acrylic matt paint, water-resistant, leaves no marks"],
["100% akril bağlayıcılı ipək mat boya: UV şüalarına, kirlənməyə və karbonlaşmaya davamlı, 2 qat","Шелковисто-матовая краска на 100% акриловом связующем: устойчива к УФ-лучам, загрязнению и карбонизации, 2 слоя","Silk matt paint with 100% acrylic binder: resists UV, dirt and carbonation, 2 coats"],
["İpək mat, yuyulan, iysiz, suya davamlı","Шелковисто-матовая, моющаяся, без запаха, водостойкая","Silk matt, washable, odourless, water-resistant"],
["Su əsaslı akril mat daxili boya, plastik görünüş","Водная акриловая матовая краска для интерьера, пластиковый эффект","Water-based acrylic matt interior paint, plastic look"],
["Tonlama bazası: istədiyiniz rəngə maşınla tonlanır","База под колеровку: колеруется на машине в любой цвет","Tinting base: machine-tinted to any colour you want"],
["Tünd rənglər üçün tonlama bazası","База под колеровку для тёмных цветов","Tinting base for dark colours"],
["Su əsaslı akril mat daxili boya","Водная акриловая матовая краска для интерьера","Water-based acrylic matt interior paint"],
["Tavan üçün su əsaslı boya","Водная краска для потолка","Water-based ceiling paint"],
["Su əsaslı parlaq boya: suvaq, beton, taxta, metal","Водная глянцевая краска: штукатурка, бетон, дерево, металл","Water-based gloss paint: plaster, concrete, wood, metal"],
["Silikonlu akril fasad boyası, 2 qat","Акриловая фасадная краска с силиконом, 2 слоя","Silicone acrylic exterior paint, 2 coats"],
["Su əsaslı akril mat fasad boyası","Водная акриловая матовая фасадная краска","Water-based acrylic matt exterior paint"],
["Fasad üçün tonlama bazası","База под колеровку для фасада","Tinting base for exteriors"],
["Fasad üçün tünd rəng tonlama bazası","База под колеровку для фасада, тёмные цвета","Tinting base for exteriors, dark colours"],
["Hazır akril relyefli fasad örtüyü","Готовое акриловое рельефное покрытие для фасада","Ready-mixed textured acrylic facade coating"],
["Akril-silikon astar, su ilə 1:1","Акрил-силиконовая грунтовка, с водой 1:1","Acrylic-silicone primer, dilute 1:1 with water"],
["Gips suvağın betona yapışması üçün kvarslı astar","Кварцевая грунтовка для сцепления гипсовой штукатурки с бетоном","Quartz primer that bonds gypsum plaster to concrete"],
["Fasad şpaklyovkası: səthi hamarlayır, çatları doldurur","Фасадная шпатлёвка: выравнивает поверхность, заполняет трещины","Exterior filler: smooths the surface and fills cracks"],
["Yapışmanı artıran astar, su ilə 1:7 (daxili), 1:5 (xarici)","Грунтовка для улучшения адгезии, с водой 1:7 (внутри), 1:5 (снаружи)","Adhesion primer, dilute with water 1:7 (indoor), 1:5 (outdoor)"],
["Sərt, suya davamlı parlaq parket lakı","Твёрдый водостойкий глянцевый паркетный лак","Hard, water-resistant gloss parquet varnish"],
["İpək mat parket lakı, aşınmaya davamlı","Шелковисто-матовый паркетный лак, износостойкий","Silk matt parquet varnish, wear-resistant"],
["Mat parket lakı","Матовый паркетный лак","Matt parquet varnish"],
["Taxtanı su və rütubətdən qoruyan sərt lak","Твёрдый лак, защищающий дерево от воды и влаги","Hard varnish that protects wood from water and damp"],
["Taxtaya rəng verən lak","Лак, придающий дереву цвет","Varnish that colours wood"],
["Parlaq; MDF, taxta, metal mebel üçün, püskürtmə","Глянцевая; для мебели из МДФ, дерева и металла, распыление","Gloss; for MDF, wood and metal furniture, spray-applied"],
["Mebel üçün mat ağ sellülozik boya","Матовая белая целлюлозная краска для мебели","Matt white cellulose paint for furniture"],
["Sellülozik boyadan əvvəl astar qatı","Грунтовочный слой под целлюлозную краску","Primer coat for use before cellulose paint"],
["Taxta səthləri doldurub hamarlayan vernik","Лак, заполняющий и выравнивающий деревянные поверхности","Varnish that fills and smooths wood surfaces"],
["Çəkic effektli metal boyası: qapı, darvaza, panel","Краска для металла с молотковым эффектом: двери, ворота, панели","Hammer-effect metal paint: doors, gates, panels"],
["Nitrosellüloz boya, astar və laklar üçün durulaşdırıcı","Растворитель для нитроцеллюлозных красок, грунтовок и лаков","Thinner for nitrocellulose paints, primers and varnishes"],
["Kağız, taxta və mebel üçün yapışqan","Клей для бумаги, дерева и мебели","Glue for paper, wood and furniture"],
// Rənglər
["Ağ","Белый","White"],["Qara","Чёрный","Black"],["Yaşıl","Зелёный","Green"],["Mavi","Синий","Blue"],["Sarı","Жёлтый","Yellow"],["Qırmızı","Красный","Red"],["Boz","Серый","Grey"],
["Fil sümüyü","Слоновая кость","Ivory"],["Krem","Кремовый","Cream"],["Açıq bej","Светло-бежевый","Light beige"],["Qum","Песочный","Sand"],["Şaftalı","Персиковый","Peach"],["Pudra","Пудровый","Powder pink"],["Açıq boz","Светло-серый","Light grey"],["Duman","Туманный","Mist"],["Açıq mavi","Голубой","Light blue"],["Lavanda","Лавандовый","Lavender"],["Nanə","Мятный","Mint"],["Açıq yaşıl","Светло-зелёный","Light green"],
["Antrasit","Антрацит","Anthracite"],["Tünd boz","Тёмно-серый","Dark grey"],["Qəhvəyi","Коричневый","Brown"],["Terrakota","Терракотовый","Terracotta"],["Bordo","Бордовый","Burgundy"],["Tünd göy","Тёмно-синий","Navy blue"],["Petrol","Петроль","Petrol"],["Tünd yaşıl","Тёмно-зелёный","Dark green"],["Zeytun","Оливковый","Olive"],["Oxra","Охра","Ochre"],
// Palitra
["Rəng seç","Выбрать цвет","Choose colour"],["Bağla","Закрыть","Close"],["Palitra","Палитра","Palette"],["Rəng kodu","Код цвета","Colour code"],["Açıq ton","Светлый тон","Light shade"],["Tünd ton","Тёмный тон","Dark shade"],["Açıq tonlar","Светлые тона","Light shades"],["Tünd tonlar","Тёмные тона","Dark shades"],
["Məsələn, 1050-Y20R","Например, 1050-Y20R","For example, 1050-Y20R"],["Kataloqdakı kodu yazın. Operator rəng kodunu təsdiqləyəcək.","Введите код из каталога. Оператор подтвердит код цвета.","Enter the code from the catalogue. The operator will confirm it."],
["Ekrandakı çalarlar təxminidir. Tünd tonların qiymətinə 10% tonlama haqqı daxildir.","Оттенки на экране приблизительные. В цену тёмных тонов включены 10% за колеровку.","On-screen shades are approximate. Dark shades include a 10% tinting fee."],
["Ağ seç","Выбрать белый","Choose white"],["Seçimi tətbiq et","Применить","Apply"],["Tonlama üçün rəng seçin","Выберите цвет для колеровки","Choose a colour for tinting"],["Kodu yazın","Введите код","Enter the code"],["Çalar seçin","Выберите оттенок","Choose a shade"],["Əlavəsiz","Без доплаты","No extra charge"],["Tonlama daxil","Включая колеровку","Tinting included"],
// Kalkulyator
["Boya kalkulyatoru","Калькулятор краски","Paint calculator"],["Otağın uzunluğu, m","Длина комнаты, м","Room length, m"],["Otağın eni, m","Ширина комнаты, м","Room width, m"],["Tavanın hündürlüyü, m","Высота потолка, м","Ceiling height, m"],["Qapı və pəncərə sayı","Количество дверей и окон","Number of doors and windows"],["Qat sayı","Количество слоёв","Number of coats"],["Sizə lazım olan","Вам понадобится","You will need"],
// Məlumat və şərtlər
["Bakı daxilində 24 saat ərzində, 5 ₼. 100 ₼-dan yuxarı sifarişlərdə pulsuz. Sumqayıt və Abşeron — 8 ₼. İş vaxtı: bazar ertəsi–cümə 09:00–18:00, şənbə 09:00–15:00. Bazar günü çatdırılma yoxdur.","По Баку в течение 24 часов, 5 ₼. При заказе от 100 ₼ бесплатно. Сумгаит и Абшерон — 8 ₼. Время работы: понедельник–пятница 09:00–18:00, суббота 09:00–15:00. В воскресенье доставки нет.","Within Baku in 24 hours, 5 ₼. Free for orders from 100 ₼. Sumgait and Absheron — 8 ₼. Working hours: Monday–Friday 09:00–18:00, Saturday 09:00–15:00. No delivery on Sundays."],
["Ödəniş","Оплата","Payment"],["Çatdırılma zamanı nağd və ya kartla. Hüquqi şəxslər üçün köçürmə ilə hesab-faktura.","При получении наличными или картой. Для юридических лиц — счёт-фактура и банковский перевод.","Cash or card on delivery. Companies can pay by bank transfer against an invoice."],
["Rəng qarışdırma","Колеровка","Colour mixing"],["Kataloqda olmayan çalarlığı kodla göndərin — maşınla tonlayıb hazırlayaq.","Отправьте код оттенка, которого нет в каталоге, — заколеруем на машине.","Send us the code of a shade that is not in the catalogue and we will machine-tint it for you."],
["Qaytarma","Возврат","Returns"],["Açılmamış və tonlanmamış qabları 14 gün ərzində qaytarmaq olar.","Невскрытые и неколерованные банки можно вернуть в течение 14 дней.","Unopened, untinted cans can be returned within 14 days."],
["Çatdırılma və qaytarma şərtləri","Условия доставки и возврата","Delivery and return terms"],
["Sifariş operatorumuzun zəngi ilə təsdiqləndikdən sonra hazırlanır. Bakı daxilində çatdırılma 24 saat ərzində, digər yerlərə 1–3 iş günü ərzində həyata keçirilir. İş vaxtı: bazar ertəsi–cümə 09:00–18:00, şənbə 09:00–15:00. Bazar günü çatdırılma yoxdur. Şənbə və bazar günü verilən sifarişlər Bakıda ən geci bazar ertəsi çatdırılır. Məhsulu kuryerin yanında yoxlayın: qab zədəlidirsə, qəbul etməyə bilərsiniz.","Заказ готовится после подтверждения по звонку нашего оператора. Доставка по Баку — в течение 24 часов, в другие места — 1–3 рабочих дня. Время работы: понедельник–пятница 09:00–18:00, суббота 09:00–15:00. В воскресенье доставки нет. Заказы, сделанные в субботу и воскресенье, по Баку доставляем не позднее понедельника. Проверьте товар при курьере: если банка повреждена, вы можете её не принимать.","We prepare the order after our operator confirms it by phone. Delivery takes up to 24 hours within Baku and 1–3 working days elsewhere. Working hours: Monday–Friday 09:00–18:00, Saturday 09:00–15:00. No delivery on Sundays. Orders placed on Saturday or Sunday arrive in Baku by Monday at the latest. Check the goods while the courier is with you: you may refuse a damaged can."],
["Açılmamış, zədələnməmiş və tonlanmamış məhsulları çek ilə 14 gün ərzində qaytara bilərsiniz. Sifarişlə rəng koduna görə tonlanmış boyalar geri qaytarılmır. Qaytarmanın çatdırılma xərci alıcıya aiddir, zavod qüsuru olduqda isə mağazaya.","Невскрытые, неповреждённые и неколерованные товары можно вернуть с чеком в течение 14 дней. Краски, заколерованные на заказ по коду цвета, возврату не подлежат. Доставку при возврате оплачивает покупатель, а при заводском браке — магазин.","You can return unopened, undamaged and untinted goods with the receipt within 14 days. Paints tinted to order by colour code cannot be returned. The buyer pays the return delivery cost, or the shop pays it if there is a factory defect."],
["Məxfilik","Конфиденциальность","Privacy"],
["Sifariş zamanı verdiyiniz ad, telefon və ünvan ancaq sifarişin təsdiqi və çatdırılması üçün istifadə olunur və üçüncü şəxslərə satılmır.","Имя, телефон и адрес, указанные при заказе, используются только для подтверждения и доставки заказа и не продаются третьим лицам.","The name, phone number and address you give when ordering are used only to confirm and deliver the order and are not sold to third parties."],
["AI məsləhətçiyə yazdığınız mesajlar cavab hazırlamaq üçün Google Gemini xidmətinə göndərilir. Operator istədikdə nömrəniz və mesajlarınız Telegram vasitəsilə operatorumuza ötürülür, telefon nömrəsi Gemini-yə göndərilmir.","Сообщения AI-консультанту отправляются в сервис Google Gemini для подготовки ответа. Если вы просите оператора, ваш номер и сообщения передаются ему через Telegram; номер телефона в Gemini не отправляется.","Messages you write to the AI adviser are sent to Google Gemini to prepare a reply. If you ask for an operator, your number and messages are passed to our operator through Telegram; the phone number is not sent to Gemini."],
["— onlayn boya mağazası","— интернет-магазин красок","— online paint shop"],["WhatsApp ilə yazın","Написать в WhatsApp","Message us on WhatsApp"],["Telefon:","Телефон:","Phone:"],["E-poçt:","Эл. почта:","Email:"],
// Səbət və sifariş
["Səbət boşdur.","Корзина пуста.","Your cart is empty."],["Kataloqdan məhsul seçin.","Выберите товар в каталоге.","Choose a product from the catalogue."],["Azalt","Уменьшить","Decrease"],["Artır","Увеличить","Increase"],["Məhsullar","Товары","Products"],["Tonlama haqqı (10%)","Колеровка (10%)","Tinting fee (10%)"],["Cəmi","Итого","Total"],["Cəmi:","Итого:","Total:"],["Çatdırılma pulsuzdur","Доставка бесплатная","Delivery is free"],["Sifarişi rəsmiləşdir","Оформить заказ","Checkout"],["Sifariş","Заказ","Order"],
["Ad, soyad","Имя, фамилия","Full name"],["Telefon: +994 50 123 45 67","Телефон: +994 50 123 45 67","Phone: +994 50 123 45 67"],["Saxlanmış ünvan","Сохранённый адрес","Saved address"],["Yeni ünvan","Новый адрес","New address"],["Bakı","Баку","Baku"],["Sumqayıt","Сумгаит","Sumgait"],["Abşeron","Абшерон","Absheron"],["Mağazadan götürmə","Самовывоз из магазина","Pick up from the shop"],
["Ünvan (küçə, bina, mənzil)","Адрес (улица, дом, квартира)","Address (street, building, flat)"],["Bu ünvanı profilimdə saxla","Сохранить этот адрес в профиле","Save this address to my profile"],["Profiliniz var?","Уже есть профиль?","Already have a profile?"],["Daxil olun","Войдите","Sign in"],[": məlumatlar avtomatik dolacaq.",": данные заполнятся автоматически.",": your details will be filled in automatically."],
["Nağd","Наличные","Cash"],["Kartla (kuryerə)","Картой (курьеру)","Card (to the courier)"],["Qeyd (istəyə görə)","Комментарий (необязательно)","Note (optional)"],["Pulsuz","Бесплатно","Free"],["Sifarişi təsdiqlə","Подтвердить заказ","Place order"],["Səbətə qayıt","Вернуться в корзину","Back to cart"],["Göndərilir…","Отправляем…","Sending…"],
["Adınızı yazın.","Укажите имя.","Please enter your name."],["Düzgün telefon nömrəsi yazın.","Укажите правильный номер телефона.","Please enter a valid phone number."],["Çatdırılma ünvanını yazın.","Укажите адрес доставки.","Please enter the delivery address."],
["Təşəkkürlər","Спасибо","Thank you"],["Sifariş qəbul edildi","Заказ принят","Order received"],["Son addım","Последний шаг","One last step"],["Nömrə:","Номер:","Number:"],
["Sifarişin bizə çatması üçün aşağıdakı düymə ilə onu WhatsApp-da göndərin.","Чтобы заказ дошёл до нас, отправьте его в WhatsApp кнопкой ниже.","To make sure we get the order, send it on WhatsApp with the button below."],["Sifarişi WhatsApp-da göndər","Отправить заказ в WhatsApp","Send the order on WhatsApp"],
["Sifarişin statusunu profilinizdə izləyə bilərsiniz.","Статус заказа можно отслеживать в профиле.","You can follow the order status in your profile."],["Sifarişlərimə bax","Мои заказы","View my orders"],["Profil yaradın: növbəti sifarişdə məlumatlarınız avtomatik dolacaq, sifarişləri izləyə biləcəksiniz.","Создайте профиль: в следующий раз данные заполнятся автоматически, и вы сможете отслеживать заказы.","Create a profile: next time your details will be filled in for you and you can follow your orders."],["Profil yarat","Создать профиль","Create profile"],["Alış-verişə davam et","Продолжить покупки","Continue shopping"],
["Qısa müddətdə çox sifariş göndərilib. Bir az sonra yenidən cəhd edin.","За короткое время отправлено слишком много заказов. Попробуйте чуть позже.","Too many orders in a short time. Please try again a little later."],
// Profil
["Qeydiyyat","Регистрация","Create profile"],["Telefon","Телефон","Phone"],["Parol (ən azı 6 simvol)","Пароль (не менее 6 символов)","Password (at least 6 characters)"],["Parolu təkrarlayın","Повторите пароль","Repeat password"],["Mən boyaqçı ustayam: usta endirimi üçün müraciət edirəm","Я маляр: хочу получить скидку для мастеров","I am a professional painter: I am applying for the trade discount"],["Təcrübəniz (qısa)","Ваш опыт (кратко)","Your experience (briefly)"],["məs. 8 il, mənzil təmiri","напр. 8 лет, ремонт квартир","e.g. 8 years, flat renovation"],["Parol","Пароль","Password"],["Profiliniz yoxdur?","Нет профиля?","No profile yet?"],["Qeydiyyatdan keçin","Зарегистрируйтесь","Create one"],
["Parolu unutmusunuzsa, bizə zəng edin.","Если забыли пароль, позвоните нам.","If you have forgotten your password, call us."],["Parolu unutmusunuzsa, bizə yazın.","Если забыли пароль, напишите нам.","If you have forgotten your password, write to us."],
["Məlumatlar","Данные","Details"],["Ünvanlar","Адреса","Addresses"],["Sifarişlər","Заказы","Orders"],["E-poçt","Эл. почта","Email"],["istəyə görə","необязательно","optional"],["Doğum ili","Год рождения","Year of birth"],["Cins","Пол","Sex"],["Kişi","Мужской","Male"],["Qadın","Женский","Female"],["Parolu dəyiş","Изменить пароль","Change password"],["Köhnə parol","Старый пароль","Old password"],["Yeni parol","Новый пароль","New password"],["Yadda saxla","Сохранить","Save"],["Yadda saxlanıldı ✓","Сохранено ✓","Saved ✓"],
["Usta statusu","Статус мастера","Trade status"],["Aktivdir ✓ Bütün sifarişlərə","Активен ✓ На все заказы действует","Active ✓ You get"],["tətbiq olunur.",".","on every order."],["Müraciətiniz baxılır. Təsdiqlənəndə endirim avtomatik tətbiq olunacaq.","Ваша заявка рассматривается. После одобрения скидка применится автоматически.","Your application is being reviewed. Once approved, the discount applies automatically."],["Boyaqçı ustasınızsa, müraciət edin: təsdiqdən sonra bütün sifarişlərə endirim alacaqsınız.","Если вы маляр, подайте заявку: после одобрения вы получите скидку на все заказы.","If you are a professional painter, apply: once approved, you get a discount on every order."],["Təcrübəniz (qısa), məs. 8 il","Ваш опыт (кратко), напр. 8 лет","Your experience (briefly), e.g. 8 years"],["Usta kimi müraciət et","Подать заявку как мастер","Apply for trade status"],["Çıxış","Выйти","Sign out"],
["Sil","Удалить","Delete"],["Saxlanmış ünvan yoxdur.","Сохранённых адресов нет.","No saved addresses."],["Ad","Название","Name"],["Ev, İş…","Дом, работа…","Home, work…"],["Şəhər","Город","City"],["Ünvan","Адрес","Address"],["Küçə, bina, mənzil","Улица, дом, квартира","Street, building, flat"],["Ünvanı əlavə et","Добавить адрес","Add address"],["Yüklənir…","Загрузка…","Loading…"],["Hələ sifarişiniz yoxdur.","У вас пока нет заказов.","You have no orders yet."],["Təkrar sifariş","Повторить заказ","Order again"],["Səbətə əlavə olundu ✓","Добавлено в корзину ✓","Added to cart ✓"],["Bu məhsullar artıq satılmır","Эти товары больше не продаются","These products are no longer sold"],
["Yeni","Новый","New"],["Təsdiqləndi","Подтверждён","Confirmed"],["Yoldadır","В пути","On its way"],["Çatdırıldı","Доставлен","Delivered"],["Ləğv edildi","Отменён","Cancelled"],
// Server xətaları
["Bağlantı xətası. Bir az sonra yenidən yoxlayın.","Ошибка соединения. Попробуйте чуть позже.","Connection error. Please try again shortly."],["Parollar eyni deyil.","Пароли не совпадают.","The passwords do not match."],["Telefon nömrəsi düzgün deyil.","Неверный номер телефона.","The phone number is not valid."],["Parol ən azı 6 simvol olmalıdır.","Пароль должен содержать не менее 6 символов.","The password must have at least 6 characters."],["Yeni parol ən azı 6 simvol olmalıdır.","Новый пароль должен содержать не менее 6 символов.","The new password must have at least 6 characters."],["Köhnə parol səhvdir.","Старый пароль неверен.","The old password is wrong."],["Bu nömrə ilə profil artıq var. Daxil olun.","Профиль с этим номером уже есть. Войдите.","A profile with this number already exists. Please sign in."],["Çox səhv cəhd oldu. 10 dəqiqə sonra yenidən yoxlayın.","Слишком много неверных попыток. Попробуйте через 10 минут.","Too many failed attempts. Try again in 10 minutes."],["Telefon və ya parol səhvdir.","Неверный телефон или пароль.","Wrong phone number or password."],["Daxil olun.","Войдите.","Please sign in."],["Ünvanı yazın.","Укажите адрес.","Please enter the address."],["Ən çox 10 ünvan saxlamaq olar.","Можно сохранить не более 10 адресов.","You can save up to 10 addresses."],["Server xətası","Ошибка сервера","Server error"],["Profil sistemi hələ qoşulmayıb (DB yoxdur).","Профили временно недоступны.","Profiles are temporarily unavailable."],
// AI məsləhətçi
["AI məsləhətçi","AI-консультант","AI adviser"],["Boyaxana AI məsləhətçi","AI-консультант Boyaxana","Boyaxana AI adviser"],["Boya məsləhətçisi","Консультант по краске","Paint adviser"],["Mesaj","Сообщение","Message"],["Göndər","Отправить","Send"],["Məsələn, 80 m² fasad","Например, фасад 80 м²","E.g. 80 m² exterior"],
["Salam! Nəyi boyamaq istəyirsiniz? Məhsulun adını da yaza bilərsiniz.","Здравствуйте! Что вы хотите покрасить? Можно написать и название товара.","Hello! What would you like to paint? You can also type a product name."],["Salam! Hazırda daxili divar boyasını hesablaya bilirəm.","Здравствуйте! Сейчас я могу рассчитать краску для внутренних стен.","Hello! Right now I can calculate paint for interior walls."],["Salam! Boya hesablamasını görmək üçün nümunələrdən birini seçin.","Здравствуйте! Выберите пример, чтобы увидеть расчёт.","Hello! Choose an example to see a calculation."],
["Bağlantı yoxlanılır…","Проверяем соединение…","Checking connection…"],["İlk açılış bir dəqiqəyədək çəkə bilər.","Первый запуск может занять до минуты.","The first start can take up to a minute."],["Hazır nümunələr","Готовые примеры","Ready-made examples"],
["Hesab təxminidir, operator zənglə təsdiqləyir. Mesajlar Gemini-yə göndərilir. Operator üçün “operator” yazın.","Расчёт приблизительный, оператор подтвердит его по телефону. Сообщения отправляются в Gemini. Чтобы связаться с человеком, напишите «оператор».","Estimates are approximate; the operator confirms them by phone. Messages are sent to Gemini. Type “operator” to reach a person."],
["Serverə qoşulmaq olmadı. Səhifəni yeniləyib təkrar sınayın.","Не удалось подключиться к серверу. Обновите страницу и попробуйте снова.","Could not reach the server. Refresh the page and try again."],["Sərbəst yazışma üçün Gemini bağlantısı lazımdır.","Для свободной переписки нужно подключение к Gemini.","A Gemini connection is needed for free chat."],
["Səbətə əlavə et","Добавить в корзину","Add to cart"],["Səbətə göndərildi","Отправлено в корзину","Sent to cart"],["Başqa rəng","Другой цвет","Another colour"],["Ağ və açıq tonlar","Белый и светлые тона","White and light shades"],["Tünd tonlar (+10%)","Тёмные тона (+10%)","Dark shades (+10%)"],["Cavab gözlənilir","Ожидаем ответ","Waiting for a reply"],["Məsləhətçi yazır","Консультант печатает","The adviser is typing"],["Bir dəqiqə sonra yenidən cəhd edin.","Попробуйте снова через минуту.","Please try again in a minute."],["Cavab alınmadı. Yenidən cəhd edin.","Ответ не получен. Попробуйте ещё раз.","No reply received. Please try again."],
["Divar · 120 m²","Стены · 120 м²","Walls · 120 m²"],["Fasad · 80 m²","Фасад · 80 м²","Exterior · 80 m²"],["Tavan · 5 × 4 m","Потолок · 5 × 4 м","Ceiling · 5 × 4 m"],["Astar · 40 m²","Грунтовка · 40 м²","Primer · 40 m²"],["Metal · 12 m²","Металл · 12 м²","Metal · 12 m²"],["Parket · 20 m²","Паркет · 20 м²","Parquet · 20 m²"],
["120 m² mənzilin daxili divarları üçün iki qat açıq bej boya istəyirəm.","Нужна светло-бежевая краска в два слоя для внутренних стен квартиры 120 м².","I need light beige paint, two coats, for the interior walls of a 120 m² flat."],["80 m² fasada iki qat ağ boya lazımdır.","Нужна белая краска в два слоя для фасада 80 м².","I need white paint, two coats, for an 80 m² exterior."],["5 × 4 m otağın tavanı üçün iki qat ağ boya hesabla.","Рассчитайте белую краску в два слоя для потолка комнаты 5 × 4 м.","Calculate white paint, two coats, for the ceiling of a 5 × 4 m room."],["40 m² divara bir qat Premier Astar hesabla.","Рассчитайте Premier Astar в один слой для стены 40 м².","Calculate one coat of Premier Astar for a 40 m² wall."],["12 m² metal qapıya iki qat qara parlaq sintetik boya lazımdır.","Нужна чёрная глянцевая синтетическая краска в два слоя для металлической двери 12 м².","I need black gloss synthetic paint, two coats, for a 12 m² metal door."],["20 m² parketə iki qat parlaq lak hesabla.","Рассчитайте глянцевый лак в два слоя для паркета 20 м².","Calculate gloss varnish, two coats, for 20 m² of parquet."],
["Dəqiq tonu operator zəng edəndə birlikdə seçəcəksiniz.","Точный тон вы выберете вместе с оператором по телефону.","You will choose the exact shade with the operator by phone."],["Tünd rəng üçün 10% tonlama haqqı yekuna daxildir. Bu rəngdə sifariş vermək istəyirsiniz, yoxsa ağ və ya başqa rəng seçək?","В итог включены 10% за колеровку в тёмный цвет. Заказать этот цвет или выбрать белый либо другой?","The total includes a 10% fee for the dark colour. Would you like to order this colour, or choose white or another one?"],["Hansı rəngi istəyirsiniz? Ağ və açıq tonlar üçün əlavə haqq yoxdur. Tünd tonlara 10% əlavə olunur.","Какой цвет вы хотите? Белый и светлые тона — без доплаты. К тёмным тонам добавляется 10%.","Which colour would you like? White and light shades have no extra charge. Dark shades add 10%."],["Tünd rənglərə 10% əlavə olunur.","К тёмным цветам добавляется 10%.","Dark colours add 10%."],["Sərfiyyatı mağaza ilə dəqiqləşdirin. Hansı qabı istəyirsiniz?","Расход уточните у магазина. Какой объём вам нужен?","Please check coverage with the shop. Which size would you like?"],
["Çatdırılma pulsuzdur.","Доставка бесплатная.","Delivery is free."],["Sumqayıt və Abşerona çatdırılma 8 ₼.","Доставка в Сумгаит и на Абшерон — 8 ₼.","Delivery to Sumgait and Absheron is 8 ₼."],["Bakıya çatdırılma 5 ₼.","Доставка по Баку — 5 ₼.","Delivery in Baku is 5 ₼."],["Çatdırılma Bakıda 5 ₼, Sumqayıt və Abşeronda 8 ₼.","Доставка по Баку — 5 ₼, в Сумгаит и на Абшерон — 8 ₼.","Delivery is 5 ₼ in Baku and 8 ₼ to Sumgait and Absheron."],
["Sizi operatora ötürüm. Telefon nömrənizi yazın, məsələn, 050 123 45 67. Nömrə yalnız operatora göndərilir.","Передам вас оператору. Напишите номер телефона, например, 050 123 45 67. Номер увидит только оператор.","I will pass you to an operator. Type your phone number, for example 050 123 45 67. Only the operator will see it."],["Nömrə tam deyil. Zəhmət olmasa belə yazın: 050 123 45 67.","Номер неполный. Пожалуйста, напишите так: 050 123 45 67.","The number is incomplete. Please write it like this: 050 123 45 67."],["Mesajınız operatora ötürüldü. Yazdığınız nömrə ilə iş vaxtında (həftə içi 09:00–18:00, şənbə 15:00-a qədər) sizinlə əlaqə saxlayacaq.","Сообщение передано оператору. Он свяжется с вами по указанному номеру в рабочее время (будни 09:00–18:00, суббота до 15:00).","Your message has been passed to the operator, who will contact you on the number you gave during working hours (weekdays 09:00–18:00, Saturday until 15:00)."],["Mesajı operatora ötürə bilmədim. Saytın aşağısındakı əlaqə məlumatları ilə bizə yazın.","Не удалось передать сообщение оператору. Напишите нам по контактам внизу сайта.","I could not pass your message to the operator. Please use the contact details at the bottom of the site."],["Müraciətiniz artıq qəbul olunub. Yenisini bir saatdan sonra göndərə bilərsiniz.","Ваше обращение уже принято. Новое можно отправить через час.","Your request has already been received. You can send another in an hour."],
["Mən yalnız boya, rəng, qiymət, çatdırılma və sifariş suallarına cavab verirəm. Nəyi boyamaq istəyirsiniz?","Я отвечаю только на вопросы о краске, цветах, ценах, доставке и заказах. Что вы хотите покрасить?","I only answer questions about paint, colours, prices, delivery and orders. What would you like to paint?"],["Bu günlük mesaj limiti dolub. Kömək lazımdırsa, “operator” yazın və ya sabah yenidən yazın.","Лимит сообщений на сегодня исчерпан. Если нужна помощь, напишите «оператор» или вернитесь завтра.","Today's message limit has been reached. If you need help, type “operator” or come back tomorrow."],
];
const LANGS=["az","ru","en"], META={
 ru:["Boyaxana — интернет-магазин красок Polistar","Интерьерные, фасадные, синтетические и целлюлозные краски Polistar, грунтовки и лаки. Выберите цвет и объём, доставка по Баку за 24 часа. Калькулятор краски."],
 en:["Boyaxana — online shop for Polistar paints","Polistar interior, exterior, synthetic and cellulose paints, primers and varnishes. Choose a colour and size, 24-hour delivery in Baku. Paint calculator."]};
const dict={ru:new Map(T.map(r=>[r[0],r[1]])),en:new Map(T.map(r=>[r[0],r[2]]))};
const pick=(l,ru,en)=>l==="ru"?ru:en;
const plural=(n,one,few,many)=>{n=Math.abs(+n);const a=n%10,b=n%100;return a===1&&b!==11?one:a>1&&a<5&&(b<12||b>14)?few:many};
const units=(s,l)=>l==="ru"?s.replace(/(\d) L\b/g,"$1 л").replace(/(\d) kq\b/g,"$1 кг").replace(/m²/g,"м²").replace(/(\d) m(?![\w²])/g,"$1 м").replace(/м²\/L\b/g,"м²/л").replace(/м²\/kq\b/g,"м²/кг"):s.replace(/(\d) kq\b/g,"$1 kg").replace(/m²\/kq\b/g,"m²/kg");
const coats=(n,l)=>pick(l,n+" "+plural(n,"слой","слоя","слоёв"),n+(+n===1?" coat":" coats"));
// Dəyişən hissəsi (rəqəm, ad, rəng) olan mətnlər
const RULES=[
 [/^Rəng: (.+)$/,(m,l)=>pick(l,"Цвет: ","Colour: ")+tr(m[1],l)],
 [/^Yekun (.+)$/,(m,l)=>pick(l,"Итого ","Total ")+m[1]],
 [/^Boyanacaq sahə ≈ ([\d.]+) m², (\d) qat, Ultra boyasının 12 m²\/L sərfiyyatı ilə\.$/,(m,l)=>pick(l,`Площадь окраски ≈ ${m[1]} м², ${coats(m[2],l)}, при расходе краски Ultra 12 м²/л.`,`Area to paint ≈ ${m[1]} m², ${coats(m[2],l)}, at Ultra's coverage of 12 m²/L.`)],
 [/^Tövsiyə: Ultra — (.+) qab\.$/,(m,l)=>pick(l,"Рекомендуем: Ultra — ","Recommended: Ultra — ")+units(m[1],l)+"."],
 [/^Pulsuz çatdırılmaya (.+) qalıb$/,(m,l)=>pick(l,`До бесплатной доставки осталось ${m[1]}`,`${m[1]} to go for free delivery`)],
 [/^Usta endirimi ([\d.]+)%$/,(m,l)=>pick(l,`Скидка мастера ${m[1]}%`,`Trade discount ${m[1]}%`)],
 [/^([\d.]+)% endirim$/,(m,l)=>pick(l,`скидка ${m[1]}%`,`${m[1]}% off`)],
 [/^Yaş: (\d+)$/,(m,l)=>pick(l,"Возраст: ","Age: ")+m[1]],
 [/^Kod (.+)-SECILECEK$/,(m,l)=>pick(l,"Тон уточнит оператор","Shade to be confirmed by the operator")],
 [/^Kod (.+)$/,(m,l)=>pick(l,"Код ","Code ")+m[1]],
 [/^(.+), operatorumuz təsdiq üçün (.+) nömrəsinə zəng edəcək\.( Sürətli təsdiq üçün sifarişi WhatsApp-a da göndərə bilərsiniz\.)?$/,(m,l)=>pick(l,`${m[1]}, наш оператор позвонит на номер ${m[2]} для подтверждения.${m[3]?" Для быстрого подтверждения заказ можно отправить и в WhatsApp.":""}`,`${m[1]}, our operator will call ${m[2]} to confirm.${m[3]?" You can also send the order on WhatsApp for faster confirmation.":""}`)],
 [/^Sifariş göndərilmədi\. Bir az sonra yenidən cəhd edin(?: və ya bizə (zəng edin|yazın): (.+?))?\.$/,(m,l)=>pick(l,`Заказ не отправлен. Попробуйте чуть позже${m[2]?` или ${m[1]==="yazın"?"напишите":"позвоните"} нам: ${m[2]}`:""}.`,`The order was not sent. Please try again shortly${m[2]?` or ${m[1]==="yazın"?"write to":"call"} us: ${m[2]}`:""}.`)],
 [/^Parolu unutmusunuzsa, bizə (zəng edin|yazın): (.+)\.$/,(m,l)=>pick(l,`Если забыли пароль, ${m[1]==="yazın"?"напишите":"позвоните"} нам: ${m[2]}.`,`If you have forgotten your password, ${m[1]==="yazın"?"write to":"call"} us: ${m[2]}.`)],
 [/^(\d+) məhsul əlavə olundu \((\d+) artıq satılmır\)$/,(m,l)=>pick(l,`Добавлено товаров: ${m[1]} (${m[2]} больше не продаётся)`,`${m[1]} added (${m[2]} no longer sold)`)],
 [/^Cəmə daxil olan tonlama haqqı \(10%\) (.+)$/,(m,l)=>pick(l,"Колеровка (10%), включена в итог: ","Tinting fee (10%) included in the total: ")+m[1]],
 [/^Tünd rəng üçün tonlama haqqı məbləğə daxil deyil(.*)$/,(m,l)=>pick(l,"Колеровка в тёмный цвет не включена в сумму","The dark-colour tinting fee is not included in the amount")],
 [/^(Bakı|Sumqayıt|Abşeron), ([\s\S]+)$/,(m,l)=>tr(m[1],l)+", "+m[2]],
 [/^Ünvan: (.+)$/,(m,l)=>pick(l,"Адрес: ","Address: ")+m[1]],
 [/^(.+?) \(([^()]+)\)( kod (\S+))? × (\d+)$/,(m,l)=>`${sizes(m[1],l)} (${tr(m[2],l)})${m[4]?pick(l," код "," code ")+m[4]:""} × ${m[5]}`],
 [/^(.+ (?:L|kq))( kod (\S+))? × (\d+)$/,(m,l)=>`${sizes(m[1],l)}${m[3]?pick(l," код "," code ")+m[3]:""} × ${m[4]}`],
 // Çatdakı hesab kartı
 [/^Təxminən ([\d.,]+) L$/,(m,l)=>pick(l,`Примерно ${m[1]} л`,`About ${m[1]} L`)],
 [/^(\d) qat$/,(m,l)=>coats(m[1],l)],
 [/^([\d.,]+ ₼) boya$/,(m,l)=>m[1]+pick(l," краска"," paint")],
 [/^\+ ([\d.,]+ ₼) tonlama \((\d+)%\)$/,(m,l)=>`+ ${m[1]} ${pick(l,"колеровка","tinting")} (${m[2]}%)`],
 [/^(.+ = [\d.,]+ m²) \(qapı-pəncərə çıxılmayıb\)$/,(m,l)=>units(m[1],l)+pick(l," (без вычета дверей и окон)"," (doors and windows not deducted)")],
 [/^Təxmini sərfiyyat (\d+) m²\/L götürülüb\.$/,(m,l)=>pick(l,`Принят примерный расход ${m[1]} м²/л.`,`Assumes approximate coverage of ${m[1]} m²/L.`)],
 [/^Hansı qabı istəyirsiniz\? (.+)$/,(m,l)=>pick(l,"Какой объём вам нужен? ","Which size would you like? ")+units(m[1],l)],
 [/^[\d.,–×=+−\s]+(?:L|kq|m²|m)(?:[\d.,–×=+−\s—]|L|kq|m²|m|₼|\/)*$/,(m,l)=>units(m[0],l)],
];
const sizes=(s,l)=>units(s,l);
function tr(s,l){
 if(l==="az"||!s)return s;
 const hit=dict[l].get(s);if(hit!==undefined)return hit;
 for(const [re,fn] of RULES){const m=s.match(re);if(m)return fn(m,l)}
 if(s.includes("\n"))return s.split("\n").map(x=>text(x,l)).join("\n");
 if(s.includes(" · "))return s.split(" · ").map(x=>tr(x,l)).join(" · ");
 return s;
}
// Kənar boşluqları saxla, içdəki sətir keçidi HTML-də boşluqdur
function text(s,l){const m=s.match(/^(\s*)([\s\S]*?)(\s*)$/);return m[2]?m[1]+tr(m[2],l)+m[3]:s}

let lang="az";
const seen=new WeakMap(),ATTRS=["placeholder","aria-label","title","label"],SKIP=new Set(["SCRIPT","STYLE","TEXTAREA"]);
function put(key,store,value,write){
 const rec=store[key],orig=rec&&rec.out===value?rec.orig:value,out=text(orig,lang);
 store[key]={orig,out};if(out!==value)write(out);
}
const storeOf=n=>{let s=seen.get(n);if(!s)seen.set(n,s={});return s};
function visit(n){
 if(n.nodeType===3){
  const p=n.parentNode;if(!p||SKIP.has(p.nodeName)||p.id==="lang"||p.parentNode?.id==="lang")return;
  if(p.nodeName==="OPTION"&&!p.hasAttribute("value"))p.setAttribute("value",p.text);   // dəyər Azərbaycanca qalmalıdır
  put("#",storeOf(n),n.data,v=>{n.data=v});return;
 }
 if(n.nodeType===1){
  if(SKIP.has(n.nodeName)&&n.nodeName!=="TEXTAREA")return;
  for(const a of ATTRS)if(n.hasAttribute(a))put(a,storeOf(n),n.getAttribute(a),v=>n.setAttribute(a,v));
 }
 for(let c=n.firstChild;c;c=c.nextSibling)visit(c);
}
const roots=[document.documentElement];
const obs=new MutationObserver(list=>{for(const m of list){
 if(m.type==="childList")m.addedNodes.forEach(visit);
 else if(m.type==="characterData")visit(m.target);
 else put(m.attributeName,storeOf(m.target),m.target.getAttribute(m.attributeName)??"",v=>m.target.setAttribute(m.attributeName,v));
}});
const OPTS={childList:true,subtree:true,characterData:true,attributes:true,attributeFilter:ATTRS};
const azMeta={};
function head(){
 const d=document.querySelector('meta[name="description"]'),c=document.querySelector('link[rel="canonical"]');
 if(!azMeta.t){azMeta.t=document.title;azMeta.d=d?.content}
 const [t,desc]=META[lang]||[azMeta.t,azMeta.d];
 document.documentElement.lang=lang;document.title=t;if(d)d.content=desc;
 if(c)c.href="https://boyaxana.az/"+(lang==="az"?"":"?lang="+lang);
}
function set(l,save=true){
 if(!LANGS.includes(l))return;
 lang=l;api.lang=l;
 if(save){
  try{localStorage.setItem("bx-lang",l)}catch(e){}
  const u=new URL(location.href);l==="az"?u.searchParams.delete("lang"):u.searchParams.set("lang",l);
  try{history.replaceState(history.state,"",u)}catch(e){}
 }
 head();roots.forEach(visit);
 const s=document.getElementById("lang");if(s)s.value=l;
}
const api=window.BX_I18N={lang,set,
 t:s=>text(s,lang),
 watch(root){roots.push(root);visit(root);obs.observe(root,OPTS)},
 search:s=>lang==="az"?"":tr(s,lang)};
let first="";
try{first=new URLSearchParams(location.search).get("lang")||localStorage.getItem("bx-lang")||""}catch(e){}
if(LANGS.includes(first)){lang=first;api.lang=first;document.documentElement.lang=first}
obs.observe(document.documentElement,OPTS);
document.addEventListener("DOMContentLoaded",()=>{
 set(lang,false);
 document.getElementById("lang")?.addEventListener("change",e=>set(e.target.value));
});
})();
