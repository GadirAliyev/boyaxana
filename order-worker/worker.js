// Boyaxana — sifarişi Telegram-a göndərən Worker (boyaxana-order)
// Settings → Variables and Secrets: TELEGRAM_TOKEN (Secret), TELEGRAM_CHAT_ID
const ALLOWED = ["https://boyaxana.az", "https://www.boyaxana.az"];
const cors = origin => ({
  "Access-Control-Allow-Origin": ALLOWED.includes(origin) || /\.workers\.dev$|\.pages\.dev$/.test(origin || "") ? origin : ALLOWED[0],
  "Access-Control-Allow-Methods": "POST, OPTIONS",
  "Access-Control-Allow-Headers": "Content-Type",
  "Vary": "Origin"
});
const t = (v, n = 200) => String(v ?? "").replace(/<[^>]*>/g, "").trim().slice(0, n);
const h = v => v.replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;");
const money = n => (Math.round(n * 100) / 100).toFixed(2) + " ₼";

export default {
  async fetch(request, env) {
    const origin = request.headers.get("Origin");
    const J = (o, s = 200) => new Response(JSON.stringify(o), { status: s, headers: { "Content-Type": "application/json; charset=utf-8", ...cors(origin) } });
    if (request.method === "OPTIONS") return new Response(null, { status: 204, headers: cors(origin) });
    if (request.method !== "POST") return J({ ok: true, service: "boyaxana-order" });

    let o; try { o = await request.json(); } catch { return J({ ok: false, error: "bad" }, 400); }
    if (!o || !t(o.ad) || !t(o.telefon) || !Array.isArray(o.mehsullar) || !o.mehsullar.length) return J({ ok: false, error: "bad" }, 400);
    let sum = 0;
    const lines = o.mehsullar.slice(0, 50).map(i => {
      const q = Math.max(1, parseInt(i.say) || 1), c = Math.round((+i.cem || 0) * 100) / 100; sum += c;
      return "• " + h(t(i.ad, 60)) + " " + h(t(i.hecm, 15)) + (i.reng ? " (" + h(t(i.reng, 20)) + ")" : "")
        + (i.kod ? " kod <b>" + h(t(i.kod, 30)) + "</b>" : "") + ` × ${q} = ${money(c)}`;
    });
    const ship = Math.round((+o.catdirilma || 0) * 100) / 100;
    const no = t(o.no, 20).toUpperCase().replace(/[^A-Z0-9-]/g, "");
    const msg = `🛒 <b>Yeni sifariş ${no}</b>\n${lines.join("\n")}\nÇatdırılma: ${ship ? money(ship) : "pulsuz"}\n<b>Cəmi: ${money(sum + ship)}</b>`
      + `\n\n👤 ${h(t(o.ad, 80))}\n📞 ${h(t(o.telefon, 30))}\n📍 ${h(t(o.sheher, 40))}${o.unvan ? ", " + h(t(o.unvan)) : ""}`
      + `\n💳 ${h(t(o.odenis, 20))}${o.qeyd ? "\n📝 " + h(t(o.qeyd, 300)) : ""}`;
    let ok = false;
    for (const chat_id of String(env.TELEGRAM_CHAT_ID || "").split(",").map(s => s.trim()).filter(Boolean)) {
      try {
        const r = await fetch(`https://api.telegram.org/bot${env.TELEGRAM_TOKEN}/sendMessage`, {
          method: "POST", headers: { "Content-Type": "application/json" },
          body: JSON.stringify({ chat_id, text: msg, parse_mode: "HTML" })
        });
        if ((await r.json()).ok) ok = true;
      } catch {}
    }
    return J({ ok }, ok ? 200 : 502);
  }
};
