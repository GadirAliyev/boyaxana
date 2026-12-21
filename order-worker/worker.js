// Boyaxana API — Cloudflare Worker (boyana-order)
// Sifarişlər Telegram-a gedir; profil, ünvanlar, sifariş tarixçəsi və usta statusu D1 bazasında saxlanılır.
//
// Lazım olanlar (Worker → Settings):
//   Variables and Secrets: TELEGRAM_TOKEN (Secret), TELEGRAM_CHAT_ID, USTA_ENDIRIM (istəyə görə, faiz; standart 5)
//   Bindings: D1 database, Variable name = DB
// Cədvəllər ilk sorğuda avtomatik yaradılır.

const ALLOWED = ["https://boyaxana.az", "https://www.boyaxana.az"];
const STATUSES = ["Yeni", "Təsdiqləndi", "Yoldadır", "Çatdırıldı", "Ləğv edildi"];
const SESSION_DAYS = 90;
const PBKDF2_ITER = 10000;

const cors = origin => ({
  "Access-Control-Allow-Origin": ALLOWED.includes(origin) || /\.workers\.dev$|\.pages\.dev$|^http:\/\/(localhost|127\.0\.0\.1)(:\d+)?$/.test(origin || "") ? origin : ALLOWED[0],
  "Access-Control-Allow-Methods": "GET, POST, PUT, DELETE, OPTIONS",
  "Access-Control-Allow-Headers": "Content-Type, Authorization",
  "Access-Control-Max-Age": "86400",
  "Vary": "Origin"
});
const t = (v, n = 200) => String(v ?? "").replace(/<[^>]*>/g, "").trim().slice(0, n);
const h = v => String(v).replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;");
const money = n => (Math.round(n * 100) / 100).toFixed(2) + " ₼";
const hex = buf => [...new Uint8Array(buf)].map(b => b.toString(16).padStart(2, "0")).join("");
const rand = n => hex(crypto.getRandomValues(new Uint8Array(n)));
const now = () => Date.now();

// Telefon: 0501234567 / 501234567 / +994 50 123 45 67 → 994501234567
function phone(v) {
  let d = String(v || "").replace(/\D/g, "");
  if (d.length === 10 && d.startsWith("0")) d = "994" + d.slice(1);
  else if (d.length === 9) d = "994" + d;
  return /^994\d{9}$/.test(d) ? d : "";
}
const prettyPhone = d => d ? `+${d.slice(0, 3)} ${d.slice(3, 5)} ${d.slice(5, 8)} ${d.slice(8, 10)} ${d.slice(10)}` : "";

async function hashPass(pass, salt) {
  const key = await crypto.subtle.importKey("raw", new TextEncoder().encode(pass), "PBKDF2", false, ["deriveBits"]);
  const bits = await crypto.subtle.deriveBits({ name: "PBKDF2", hash: "SHA-256", salt: new TextEncoder().encode(salt), iterations: PBKDF2_ITER }, key, 256);
  return hex(bits);
}
function safeEq(a, b) { if (a.length !== b.length) return false; let r = 0; for (let i = 0; i < a.length; i++) r |= a.charCodeAt(i) ^ b.charCodeAt(i); return r === 0; }
async function sign(env, msg) {
  const key = await crypto.subtle.importKey("raw", new TextEncoder().encode("bx-admin:" + (env.TELEGRAM_TOKEN || "")), { name: "HMAC", hash: "SHA-256" }, false, ["sign"]);
  return hex(await crypto.subtle.sign("HMAC", key, new TextEncoder().encode(msg))).slice(0, 32);
}

async function telegram(env, text, buttons) {
  const ids = String(env.TELEGRAM_CHAT_ID || "").split(",").map(s => s.trim()).filter(Boolean);
  let ok = false;
  for (const chat_id of ids) {
    try {
      const body = { chat_id, text, parse_mode: "HTML", disable_web_page_preview: true };
      if (buttons) body.reply_markup = { inline_keyboard: buttons };
      const r = await fetch(`https://api.telegram.org/bot${env.TELEGRAM_TOKEN}/sendMessage`, { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify(body) });
      if ((await r.json()).ok) ok = true;
    } catch {}
  }
  return ok;
}

let ready = false;
async function initDb(db) {
  if (ready) return;
  await db.batch([
    db.prepare(`CREATE TABLE IF NOT EXISTS users (id INTEGER PRIMARY KEY AUTOINCREMENT, telefon TEXT UNIQUE NOT NULL, ad TEXT, parol TEXT NOT NULL, salt TEXT NOT NULL,
      email TEXT, dogum_ili INTEGER, cins TEXT, usta INTEGER DEFAULT 0, usta_istek INTEGER DEFAULT 0, usta_info TEXT, fails INTEGER DEFAULT 0, lock_until INTEGER DEFAULT 0, yaradildi TEXT)`),
    db.prepare(`CREATE TABLE IF NOT EXISTS sessions (token TEXT PRIMARY KEY, user_id INTEGER NOT NULL, bitir INTEGER NOT NULL)`),
    db.prepare(`CREATE TABLE IF NOT EXISTS addresses (id INTEGER PRIMARY KEY AUTOINCREMENT, user_id INTEGER NOT NULL, ad TEXT, sheher TEXT, unvan TEXT)`),
    db.prepare(`CREATE TABLE IF NOT EXISTS orders (no TEXT PRIMARY KEY, user_id INTEGER, tarix TEXT, data TEXT, cem REAL, status TEXT DEFAULT 'Yeni')`),
    db.prepare(`CREATE INDEX IF NOT EXISTS orders_user ON orders(user_id)`),
    db.prepare(`CREATE INDEX IF NOT EXISTS addr_user ON addresses(user_id)`)
  ]);
  ready = true;
}

async function currentUser(request, env) {
  if (!env.DB) return null;
  const m = (request.headers.get("Authorization") || "").match(/^Bearer ([a-f0-9]{64})$/);
  if (!m) return null;
  const s = await env.DB.prepare("SELECT user_id, bitir FROM sessions WHERE token=?").bind(m[1]).first();
  if (!s || s.bitir < now()) return null;
  return await env.DB.prepare("SELECT * FROM users WHERE id=?").bind(s.user_id).first();
}
const pct = env => Math.max(0, Math.min(50, parseFloat(env.USTA_ENDIRIM ?? "5") || 0));
const publicUser = (u, env) => ({
  ad: u.ad, telefon: prettyPhone(u.telefon), email: u.email || "", dogum_ili: u.dogum_ili || null, cins: u.cins || "",
  usta: !!u.usta, usta_istek: !!u.usta_istek, endirim: u.usta ? pct(env) : 0
});
async function newSession(env, userId) {
  const token = rand(32);
  await env.DB.prepare("INSERT INTO sessions (token, user_id, bitir) VALUES (?,?,?)").bind(token, userId, now() + SESSION_DAYS * 864e5).run();
  return token;
}

async function ustaRequest(env, base, u, info) {
  const s = await sign(env, "usta|" + u.id);
  await telegram(env, `🧰 <b>Usta statusu üçün müraciət</b>\n👤 ${h(u.ad || "")}\n📞 ${h(prettyPhone(u.telefon))}${info ? "\n📝 " + h(info) : ""}`,
    [[{ text: "✅ Təsdiqlə", url: `${base}/admin?a=usta&u=${u.id}&s=${s}` }, { text: "❌ Rədd et", url: `${base}/admin?a=usta-no&u=${u.id}&s=${await sign(env, "usta-no|" + u.id)}` }]]);
}

function page(title, text, ok = true) {
  return new Response(`<!DOCTYPE html><html lang="az"><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><title>${h(title)}</title>
<body style="font:18px/1.5 system-ui,sans-serif;display:grid;place-items:center;min-height:90vh;margin:0;background:#f2f4fb;color:#0d1233">
<div style="background:#fff;padding:32px 28px;border-radius:18px;max-width:420px;text-align:center;box-shadow:0 8px 30px #0001">
<div style="font-size:44px">${ok ? "✅" : "⚠️"}</div><h1 style="font-size:22px;margin:8px 0">${h(title)}</h1><p style="color:#555c80">${h(text)}</p></div></body></html>`,
    { status: ok ? 200 : 400, headers: { "Content-Type": "text/html; charset=utf-8" } });
}

async function admin(url, env) {
  const a = url.searchParams.get("a"), s = url.searchParams.get("s") || "";
  if (!env.DB) return page("Baza qoşulmayıb", "Worker-ə D1 bazası (DB) qoşulmalıdır.", false);
  await initDb(env.DB);
  if (a === "usta" || a === "usta-no") {
    const id = parseInt(url.searchParams.get("u"));
    if (!safeEq(s, await sign(env, a + "|" + id))) return page("Link etibarsızdır", "Bu link dəyişdirilib və ya səhvdir.", false);
    const u = await env.DB.prepare("SELECT ad, telefon FROM users WHERE id=?").bind(id).first();
    if (!u) return page("Tapılmadı", "Belə istifadəçi yoxdur.", false);
    await env.DB.prepare("UPDATE users SET usta=?, usta_istek=0 WHERE id=?").bind(a === "usta" ? 1 : 0, id).run();
    return page(a === "usta" ? "Usta statusu verildi" : "Müraciət rədd edildi", `${u.ad || ""} · ${prettyPhone(u.telefon)}`);
  }
  if (a === "status") {
    const no = t(url.searchParams.get("no"), 20), st = parseInt(url.searchParams.get("st"));
    if (!STATUSES[st] || !safeEq(s, await sign(env, `status|${no}|${st}`))) return page("Link etibarsızdır", "Bu link dəyişdirilib və ya səhvdir.", false);
    const r = await env.DB.prepare("UPDATE orders SET status=? WHERE no=?").bind(STATUSES[st], no).run();
    if (!r.meta.changes) return page("Sifariş tapılmadı", no, false);
    return page(`Status: ${STATUSES[st]}`, `Sifariş ${no} yeniləndi. Müştəri bunu profilində görəcək.`);
  }
  return page("Naməlum əməliyyat", "", false);
}

async function placeOrder(request, env, base, J) {
  let o; try { o = await request.json(); } catch { return J({ ok: false, error: "bad" }, 400); }
  if (!o || !t(o.ad) || !t(o.telefon) || !Array.isArray(o.mehsullar) || !o.mehsullar.length) return J({ ok: false, error: "bad" }, 400);
  const u = await currentUser(request, env);
  let sum = 0;
  const items = o.mehsullar.slice(0, 50).map(i => {
    const q = Math.max(1, Math.min(999, parseInt(i.say) || 1)), c = Math.round((+i.cem || 0) * 100) / 100; sum += c;
    return { id: parseInt(i.id) || 0, szi: parseInt(i.szi) || 0, coli: Number.isInteger(i.coli) ? i.coli : -1,
      ad: t(i.ad, 60), hecm: t(i.hecm, 15), reng: t(i.reng, 20), kod: t(i.kod, 30), say: q, cem: c };
  });
  const ship = Math.max(0, Math.round((+o.catdirilma || 0) * 100) / 100);
  const endirimFaiz = u && u.usta ? pct(env) : 0;
  const endirim = Math.round(sum * endirimFaiz) / 100;
  const total = Math.round((sum - endirim + ship) * 100) / 100;
  const no = t(o.no, 20).toUpperCase().replace(/[^A-Z0-9-]/g, "") || "BX-" + String(now()).slice(-6);
  const lines = items.map(i => "• " + h(i.ad) + " " + h(i.hecm) + (i.reng ? " (" + h(i.reng) + ")" : "") + (i.kod ? " kod <b>" + h(i.kod) + "</b>" : "") + ` × ${i.say} = ${money(i.cem)}`);
  const msg = `🛒 <b>Yeni sifariş ${no}</b>${u ? (u.usta ? " · 🧰 usta" : " · 👤 profil") : " · qonaq"}\n${lines.join("\n")}`
    + (endirim ? `\nUsta endirimi ${endirimFaiz}%: −${money(endirim)}` : "")
    + `\nÇatdırılma: ${ship ? money(ship) : "pulsuz"}\n<b>Cəmi: ${money(total)}</b>`
    + `\n\n👤 ${h(t(o.ad, 80))}\n📞 ${h(t(o.telefon, 30))}\n📍 ${h(t(o.sheher, 40))}${o.unvan ? ", " + h(t(o.unvan)) : ""}`
    + `\n💳 ${h(t(o.odenis, 20))}${o.qeyd ? "\n📝 " + h(t(o.qeyd, 300)) : ""}`;

  let saved = false, buttons;
  if (env.DB) {
    try {
      await initDb(env.DB);
      const data = { ad: t(o.ad, 80), telefon: t(o.telefon, 30), sheher: t(o.sheher, 40), unvan: t(o.unvan), odenis: t(o.odenis, 20), qeyd: t(o.qeyd, 300),
        mehsullar: items, catdirilma: ship, endirim, endirim_faiz: endirimFaiz, ara_cem: Math.round(sum * 100) / 100 };
      await env.DB.prepare("INSERT OR REPLACE INTO orders (no, user_id, tarix, data, cem, status) VALUES (?,?,?,?,?, 'Yeni')")
        .bind(no, u ? u.id : null, new Date().toISOString(), JSON.stringify(data), total).run();
      if (u && o.yadda_saxla && t(o.unvan)) {
        await env.DB.prepare("INSERT INTO addresses (user_id, ad, sheher, unvan) VALUES (?,?,?,?)").bind(u.id, "Ünvan", t(o.sheher, 40), t(o.unvan)).run();
      }
      saved = true;
      const b = async st => ({ text: ["", "✅ Təsdiqlə", "🚚 Yoldadır", "📦 Çatdırıldı", "❌ Ləğv et"][st], url: `${base}/admin?a=status&no=${no}&st=${st}&s=${await sign(env, `status|${no}|${st}`)}` });
      buttons = [[await b(1), await b(2)], [await b(3), await b(4)]];
    } catch {}
  }
  const ok = await telegram(env, msg, buttons);
  return J({ ok: ok || saved, telegram: ok, no, cem: total, endirim }, ok || saved ? 200 : 502);
}

async function api(request, env, url, J) {
  const db = env.DB;
  if (!db) return J({ ok: false, error: "Profil sistemi hələ qoşulmayıb (DB yoxdur)." }, 503);
  await initDb(db);
  const path = url.pathname.replace(/\/+$/, ""), M = request.method;
  const body = async () => { try { return await request.json(); } catch { return {}; } };

  if (path === "/auth/register" && M === "POST") {
    const b = await body(), tel = phone(b.telefon), ad = t(b.ad, 80), pass = String(b.parol || "");
    if (!ad) return J({ ok: false, error: "Adınızı yazın." }, 400);
    if (!tel) return J({ ok: false, error: "Telefon nömrəsi düzgün deyil." }, 400);
    if (pass.length < 6) return J({ ok: false, error: "Parol ən azı 6 simvol olmalıdır." }, 400);
    if (await db.prepare("SELECT id FROM users WHERE telefon=?").bind(tel).first()) return J({ ok: false, error: "Bu nömrə ilə profil artıq var. Daxil olun." }, 409);
    const salt = rand(16);
    const r = await db.prepare("INSERT INTO users (telefon, ad, parol, salt, usta_istek, usta_info, yaradildi) VALUES (?,?,?,?,?,?,?)")
      .bind(tel, ad, await hashPass(pass, salt), salt, b.usta ? 1 : 0, t(b.usta_info, 200), new Date().toISOString()).run();
    const u = await db.prepare("SELECT * FROM users WHERE id=?").bind(r.meta.last_row_id).first();
    if (b.usta) await ustaRequest(env, url.origin, u, t(b.usta_info, 200));
    return J({ ok: true, token: await newSession(env, u.id), user: publicUser(u, env) });
  }
  if (path === "/auth/login" && M === "POST") {
    const b = await body(), tel = phone(b.telefon), pass = String(b.parol || "");
    const u = tel && await db.prepare("SELECT * FROM users WHERE telefon=?").bind(tel).first();
    if (u && u.lock_until > now()) return J({ ok: false, error: "Çox səhv cəhd oldu. 10 dəqiqə sonra yenidən yoxlayın." }, 429);
    if (!u || !safeEq(await hashPass(pass, u.salt), u.parol)) {
      if (u) {
        const f = (u.fails || 0) + 1;
        await db.prepare("UPDATE users SET fails=?, lock_until=? WHERE id=?").bind(f >= 5 ? 0 : f, f >= 5 ? now() + 6e5 : 0, u.id).run();
      }
      return J({ ok: false, error: "Telefon və ya parol səhvdir." }, 401);
    }
    await db.prepare("UPDATE users SET fails=0, lock_until=0 WHERE id=?").bind(u.id).run();
    await db.prepare("DELETE FROM sessions WHERE bitir<?").bind(now()).run();
    return J({ ok: true, token: await newSession(env, u.id), user: publicUser(u, env) });
  }

  const u = await currentUser(request, env);
  if (!u) return J({ ok: false, error: "Daxil olun." }, 401);

  if (path === "/auth/logout" && M === "POST") {
    const tok = (request.headers.get("Authorization") || "").slice(7);
    await db.prepare("DELETE FROM sessions WHERE token=?").bind(tok).run();
    return J({ ok: true });
  }
  if (path === "/me" && M === "GET") return J({ ok: true, user: publicUser(u, env) });
  if (path === "/me" && M === "PUT") {
    const b = await body(), y = parseInt(b.dogum_ili), thisYear = new Date().getFullYear();
    const cins = ["Kişi", "Qadın"].includes(b.cins) ? b.cins : null;
    const email = /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(String(b.email || "")) ? t(b.email, 120) : null;
    const ad = t(b.ad, 80) || u.ad;
    await db.prepare("UPDATE users SET ad=?, email=?, dogum_ili=?, cins=? WHERE id=?")
      .bind(ad, email, y >= thisYear - 100 && y <= thisYear - 14 ? y : null, cins, u.id).run();
    if (b.parol_yeni) {
      if (String(b.parol_yeni).length < 6) return J({ ok: false, error: "Yeni parol ən azı 6 simvol olmalıdır." }, 400);
      if (!safeEq(await hashPass(String(b.parol_kohne || ""), u.salt), u.parol)) return J({ ok: false, error: "Köhnə parol səhvdir." }, 400);
      const salt = rand(16);
      await db.prepare("UPDATE users SET parol=?, salt=? WHERE id=?").bind(await hashPass(String(b.parol_yeni), salt), salt, u.id).run();
    }
    return J({ ok: true, user: publicUser(await db.prepare("SELECT * FROM users WHERE id=?").bind(u.id).first(), env) });
  }
  if (path === "/usta" && M === "POST") {
    if (u.usta) return J({ ok: true, user: publicUser(u, env) });
    const b = await body();
    await db.prepare("UPDATE users SET usta_istek=1, usta_info=? WHERE id=?").bind(t(b.usta_info, 200), u.id).run();
    await ustaRequest(env, url.origin, u, t(b.usta_info, 200));
    return J({ ok: true, user: publicUser({ ...u, usta_istek: 1 }, env) });
  }
  if (path === "/addresses" && M === "GET") {
    const r = await db.prepare("SELECT id, ad, sheher, unvan FROM addresses WHERE user_id=? ORDER BY id DESC").bind(u.id).all();
    return J({ ok: true, addresses: r.results });
  }
  if (path === "/addresses" && M === "POST") {
    const b = await body();
    if (!t(b.unvan)) return J({ ok: false, error: "Ünvanı yazın." }, 400);
    const c = await db.prepare("SELECT COUNT(*) n FROM addresses WHERE user_id=?").bind(u.id).first();
    if (c.n >= 10) return J({ ok: false, error: "Ən çox 10 ünvan saxlamaq olar." }, 400);
    await db.prepare("INSERT INTO addresses (user_id, ad, sheher, unvan) VALUES (?,?,?,?)").bind(u.id, t(b.ad, 30) || "Ünvan", t(b.sheher, 40), t(b.unvan)).run();
    return J({ ok: true });
  }
  const del = path.match(/^\/addresses\/(\d+)$/);
  if (del && M === "DELETE") {
    await db.prepare("DELETE FROM addresses WHERE id=? AND user_id=?").bind(parseInt(del[1]), u.id).run();
    return J({ ok: true });
  }
  if (path === "/orders" && M === "GET") {
    const r = await db.prepare("SELECT no, tarix, data, cem, status FROM orders WHERE user_id=? ORDER BY tarix DESC LIMIT 50").bind(u.id).all();
    return J({ ok: true, orders: r.results.map(x => ({ ...x, data: JSON.parse(x.data || "{}") })) });
  }
  return J({ ok: false, error: "not found" }, 404);
}

export default {
  async fetch(request, env) {
    const url = new URL(request.url), origin = request.headers.get("Origin");
    const J = (o, s = 200) => new Response(JSON.stringify(o), { status: s, headers: { "Content-Type": "application/json; charset=utf-8", ...cors(origin) } });
    if (request.method === "OPTIONS") return new Response(null, { status: 204, headers: cors(origin) });
    try {
      if (url.pathname === "/admin") return await admin(url, env);
      if (url.pathname === "/" || url.pathname === "/order") {
        if (request.method === "POST") return await placeOrder(request, env, url.origin, J);
        return J({ ok: true, service: "boyaxana-order", db: !!env.DB });
      }
      return await api(request, env, url, J);
    } catch (e) {
      return J({ ok: false, error: "Server xətası" }, 500);
    }
  }
};
