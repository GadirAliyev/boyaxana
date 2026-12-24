// Boyaxana — sayt ayarları. Bu faylı dəyişib saytı yenidən yükləyin.
window.CONFIG = {
  // Çat serverinin açıq HTTPS ünvanı. Boş olduqda hazır nümunələr göstərilir.
  // Gemini açarını yalnız serverdə GEMINI_API_KEY kimi saxlayın.
  CHAT_API: "https://boyaxana-chat.onrender.com",
  // WhatsApp nömrəsi (saytda düymə kimi görünür): ölkə kodu ilə, "+" və boşluqsuz. Nümunə: "994501234567"
  WHATSAPP: "",
  // Saytda göstəriləcək telefon
  PHONE_TEXT: "",
  EMAIL: "gadir.aliyev@gmail.com",
  // Mağaza/anbar ünvanı. Boş qalsa, "Mağazadan götürmə" variantı görünməz.
  ADDRESS: "",
  // Sifarişi Telegram-a göndərən ünvan (dəyişməyin)
  ORDER_URL: "https://boyana-order.boyaxana.workers.dev",
  // Bu məbləğdən yuxarı sifarişlərdə çatdırılma pulsuzdur (₼)
  FREE_FROM: 100,
  // Çatdırılma qiymətləri (₼)
  DELIVERY: { "Bakı": 5, "Sumqayıt": 8, "Abşeron": 8 }
};
