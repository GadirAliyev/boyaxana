// node site-tests/i18n.mjs   (npm i playwright; real sifariş, server və Gemini istifadə olunmur)
// Saytı hər dildə gəzir: tərcümə olunmamış mətn qalmamalı, sifariş isə hər dildə eyni Azərbaycanca məlumatla getməlidir.
import assert from "node:assert/strict";
import fs from "node:fs";
import http from "node:http";
import path from "node:path";
import { createRequire } from "node:module";
const { chromium } = createRequire(process.env.PLAYWRIGHT_FROM || import.meta.url)("playwright");
const site = new URL("../site/", import.meta.url).pathname, shots = process.env.SHOTS;
const types = { ".html": "text/html; charset=utf-8", ".js": "text/javascript; charset=utf-8", ".jpg": "image/jpeg", ".png": "image/png" };
const server = http.createServer((q, r) => { const f = path.join(site, q.url.split("?")[0] === "/" ? "index.html" : q.url.split("?")[0]);
  if (!f.startsWith(site) || !fs.existsSync(f)) { r.writeHead(404); return r.end(); } r.writeHead(200, { "Content-Type": types[path.extname(f)] || "text/plain" }); r.end(fs.readFileSync(f)); });
await new Promise(ok => server.listen(0, "127.0.0.1", ok));
const base = `http://127.0.0.1:${server.address().port}/`;
const browser = await chromium.launch();
const user = { ad: "Test User", telefon: "+994 50 000 00 00", email: "", dogum_ili: 1990, cins: "Kişi", usta: false, usta_istek: false, endirim: 0 };
const card = "PoliAkril · Tünd yaşıl\nTəxminən 17,6 L · 2 qat\n2 × 10 kq + 2 × 2,5 L\n86,60 ₼ boya\n+ 8,66 ₼ tonlama (10%)\n= 95,26 ₼\n120 m × 6 m = 720 m² (qapı-pəncərə çıxılmayıb)\nTəxmini sərfiyyat 10 m²/L götürülüb.\nDəqiq tonu operator zəng edəndə birlikdə seçəcəksiniz.\n\nTünd rəng üçün 10% tonlama haqqı yekuna daxildir. Bu rəngdə sifariş vermək istəyirsiniz, yoxsa ağ və ya başqa rəng seçək?";
const NAMES = new Set([...fs.readFileSync(site + "index.html", "utf8").matchAll(/"id": \d+, "n": "([^"]+)"/g)].map(m => m[1]).sort((a, b) => b.length - a.length));
const payloads = {};

async function run(lang, mobile) {
  const ctx = await browser.newContext({ viewport: mobile ? { width: 360, height: 740 } : { width: 1280, height: 800 }, locale: "az" });
  const page = await ctx.newPage(), errors = [], left = new Set(); let logged = false;
  page.on("pageerror", e => errors.push(e.message));
  await page.route(u => !u.href.startsWith(base), async route => {
    const q = route.request(), u = new URL(q.url()), body = q.postData() ? JSON.parse(q.postData()) : {};
    const J = (o, status = 200) => route.fulfill({ status, contentType: "application/json", headers: { "Access-Control-Allow-Origin": "*", "Access-Control-Allow-Headers": "*", "Access-Control-Allow-Methods": "*" }, body: JSON.stringify(o) });
    if (q.method() === "OPTIONS") return J({});
    if (u.pathname === "/api/status") return J({ configured: true, catalog_size: 39 });
    if (u.pathname === "/api/chat") { assert.equal(body.lang, lang); return J({ answer: card, cart: "add=20.1.28.2", can_change_shade: true }); }
    if (u.pathname === "/auth/login") return body.parol === "bad" ? J({ ok: false, error: "Telefon və ya parol səhvdir." }, 401) : (logged = true, J({ ok: true, token: "a", user }));
    if (u.pathname === "/me") return J({ ok: true, user });
    if (u.pathname === "/addresses") return J({ ok: true, addresses: [{ id: 1, ad: "Home", sheher: "Bakı", unvan: "Street 1" }] });
    if (u.pathname === "/orders") return J({ ok: true, orders: ["Yeni", "Təsdiqləndi", "Yoldadır", "Çatdırıldı", "Ləğv edildi"].map((status, i) => ({ no: "BX-" + i, tarix: "2026-12-28T10:00:00Z", status, cem: 28.5, data: { sheher: "Bakı", qeyd: "Cəmə daxil olan tonlama haqqı (10%) 2.35 ₼", mehsullar: [{ id: 9, szi: 0, ad: "Ultra", hecm: "2.5 L", reng: "Bordo", say: 1 }, { id: 8, szi: 0, ad: "Polistar Tiner", hecm: "0.5 L", reng: "", say: 2 }] } })) });
    if (u.hostname.startsWith("boyana-order") && q.method() === "POST") { payloads[lang] = body; return J({ ok: true, no: "BX-12345678", cem: 28.5 }); }
    return route.abort();
  });
  const scan = async where => {
    const found = await page.evaluate(() => { const out = []; const walk = n => { if (n.nodeType === 3) { if (n.data.trim() && !["SCRIPT", "STYLE", "TEXTAREA"].includes(n.parentNode.nodeName)) out.push(n.data.trim()); return; }
      if (n.nodeType === 1) for (const a of ["placeholder", "aria-label", "title", "label"]) if (n.getAttribute(a)) out.push(n.getAttribute(a));
      if (n.shadowRoot) walk(n.shadowRoot); n.childNodes.forEach(walk); }; walk(document.body); out.push(document.title); return out; });
    if (lang !== "az") for (let s of found) { for (const n of NAMES) s = s.split(n).join(""); if (/[əğışçöüƏĞİŞÇÖÜ]|\b(boya|qat|rəng|kod|ton|Sil|Ad|Cins)\b/.test(s)) left.add(where + ": " + s); }
    const wide = await page.evaluate(() => document.documentElement.scrollWidth - innerWidth); assert.ok(wide <= 0, `${lang} ${where}: ${wide}px daşır`);
  };
  const shot = async n => { if (shots) await page.screenshot({ path: `${shots}/${lang}-${mobile ? "m" : "d"}-${n}.png` }); };
  await page.goto(base); await page.selectOption("#lang", lang);
  assert.equal(await page.evaluate(() => document.documentElement.lang), lang);
  await scan("əsas"); await shot("home");
  const head = await page.evaluate(() => { const h = document.querySelector(".hd").getBoundingClientRect(), c = document.querySelector("#openCart").getBoundingClientRect(); return c.right <= h.right && c.right <= innerWidth; }); assert.ok(head, lang + " başlıq sığmır");
  await page.locator("#katalog").scrollIntoViewIfNeeded(); await shot("catalog");
  const word = { az: "fasad", ru: "фасад", en: "exterior" }[lang]; await page.fill("#q", word); assert.ok(await page.locator(".card").count() >= 5, lang + " axtarış"); await page.fill("#q", "zzz"); await scan("boş axtarış"); await page.fill("#q", "");
  const ultra = page.locator('.card[data-id="9"]');
  await ultra.locator("[data-palette]").click(); await scan("palitra"); await shot("palette");
  await page.click('[data-shade="Bordo"]'); await scan("palitra seçilib"); await page.click('[data-mode="code"]'); await scan("palitra kod"); await page.click('[data-mode="samples"]'); await page.click("#toneApply"); await scan("kart rəngli");
  await ultra.locator("[data-add]").click(); await scan("əlavə olundu"); await page.locator('.card[data-id="1"] [data-col="4"]').click(); await page.locator('.card[data-id="1"] [data-add]').click();
  await page.click("#openCart"); await scan("səbət"); await shot("cart"); await page.click("#toCk"); await scan("sifariş");
  await page.click("#place"); await scan("xəta"); await page.fill("#fn", "Test"); await page.fill("#fp", "0500000000"); await page.fill("#fa", "Street 1"); await page.selectOption("#fc", "Sumqayıt"); await scan("sifariş dolu"); await shot("checkout");
  // Sifariş zamanı dil dəyişəndə yazılanlar itmir
  if (lang === "ru") { await page.selectOption("#lang", "en", { force: true }); assert.equal(await page.inputValue("#fc"), "Sumqayıt"); assert.equal(await page.inputValue("#fn"), "Test"); await page.selectOption("#lang", "ru", { force: true }); }
  await page.click("#place"); await page.waitForSelector(".done"); await scan("təşəkkür"); await shot("done"); await page.click("#again");
  await page.click("#openProf"); await scan("giriş"); await page.fill("#lp", "0500000000"); await page.fill("#lw", "bad"); await page.click("#logF .btn"); await page.waitForFunction(() => document.querySelector("#perr").textContent); await scan("giriş xətası");
  await page.click('[data-v="reg"]'); await page.check("#ru"); await scan("qeydiyyat"); await page.click('[data-v="login"]'); await page.fill("#lp", "0500000000"); await page.fill("#lw", "good"); await page.click("#logF .btn");
  await page.waitForSelector("#infF"); await scan("profil"); await shot("profile"); assert.equal(await page.inputValue("#ic"), "Kişi");
  await page.click('[data-tab="addr"]'); await scan("ünvanlar"); await page.click('[data-tab="orders"]'); await page.waitForSelector(".ord"); await scan("sifarişlər"); await shot("orders"); await page.click("#closeProf");
  await page.click("#launch"); await page.waitForSelector("#choices button"); await scan("çat"); await page.click("#choices button >> nth=1"); await page.waitForSelector(".actions .cart"); await scan("çat cavabı"); await shot("chat");
  await page.selectOption("#lang", "az", { force: true }); assert.ok((await page.textContent("h1")).includes("Evinizin")); assert.equal(await page.locator("#log p").last().evaluate(e => e.textContent), card);
  await page.reload(); assert.equal(await page.inputValue("#lang"), "az");
  if (lang !== "az") { await page.goto(base + "?lang=" + lang); assert.equal(await page.inputValue("#lang"), lang); }
  assert.deepEqual(errors, []); await ctx.close();
  return [...left];
}
const missing = [];
for (const lang of ["az", "ru", "en"]) for (const mobile of [false, true]) missing.push(...(await run(lang, mobile)).map(s => lang + " " + s));
await browser.close(); server.close();
const clean = p => { const { no, tarix, qeyd, ...rest } = p; return { ...rest, qeyd: qeyd.replace(/\n?Müştərinin dili: \S+/, "") }; };
assert.deepEqual(clean(payloads.ru), clean(payloads.az)); assert.deepEqual(clean(payloads.en), clean(payloads.az));
assert.match(payloads.ru.qeyd, /Müştərinin dili: rus$/); assert.match(payloads.en.qeyd, /Müştərinin dili: ingilis$/); assert.doesNotMatch(payloads.az.qeyd, /dili/);
if (missing.length) { console.log([...new Set(missing)].join("\n")); process.exit(1); }
console.log("AZ, RU, EN: bütün ekranlar tərcümə olunub, sifariş məlumatı eynidir");
