// node order-worker/test.mjs (Node 22+). Real sifariş, Telegram və baza istifadə olunmur.
import assert from "node:assert/strict";
import fs from "node:fs";
import vm from "node:vm";
import { DatabaseSync } from "node:sqlite";
const root = new URL("../", import.meta.url), read = f => fs.readFileSync(new URL(f, root), "utf8");
const src = read("order-worker/worker.js"), html = read("site/index.html");
const load = async (n) => import("data:text/javascript;base64," + Buffer.from(src + "\n//" + n + "\nexport { parseCatalog, FALLBACK, DELIVERY, FREE_FROM };").toString("base64"));

const sql = new DatabaseSync(":memory:");
const st = (q, b = []) => ({ bind: (...x) => st(q, x), first: async () => sql.prepare(q).get(...b) ?? null,
  all: async () => ({ results: sql.prepare(q).all(...b) }),
  run: async () => { const r = sql.prepare(q).run(...b); return { meta: { changes: r.changes, last_row_id: Number(r.lastInsertRowid) } }; } });
const env = { DB: { prepare: q => st(q), batch: async a => { for (const x of a) await x.run(); } }, TELEGRAM_TOKEN: "x", TELEGRAM_CHAT_ID: "1" };
let page = html, tgFails = 0, sent = [], edits = [], bodies = [], editOk = true;
globalThis.fetch = async (url, o) => {
  if (!String(url).includes("telegram")) { if (page === null) throw Error("down"); return { ok: true, text: async () => page }; }
  if (tgFails-- > 0) throw Error("telegram down");
  if (String(url).endsWith("/editMessageText")) { edits.push(JSON.parse(o.body)); return { json: async () => ({ ok: editOk }) }; }
  bodies.push(JSON.parse(o.body)); sent.push(bodies.at(-1).text); return { json: async () => ({ ok: true, result: { message_id: bodies.length } }) };
};
let ip = 0;
const poster = W => async (o, addr = "10.0.0." + ++ip) => {
  const r = await W.default.fetch(new Request("https://t.test/order", { method: "POST", headers: { "CF-Connecting-IP": addr }, body: JSON.stringify(o) }), env);
  return { status: r.status, ...(await r.json()) };
};
let tel = 0;
const order = (item, more = {}) => ({ ad: "Test", telefon: "0500000" + String(++tel).padStart(3, "0"), sheher: "Bakı", unvan: "x", mehsullar: [item].flat(), ...more });
const W = await load("live"), post = poster(W);

// Ehtiyat siyahı və çatdırılma saytla eynidir
const P = W.parseCatalog(html), cfg = { window: {} }; vm.runInNewContext(read("site/config.js"), cfg);
assert.equal(P.length, 39);
assert.deepEqual(W.FALLBACK, P.map(({ id, n, c, sz }) => ({ id, n, c, sz })));
assert.equal(JSON.stringify(W.DELIVERY), JSON.stringify(cfg.window.CONFIG.DELIVERY));
assert.equal(W.FREE_FROM, cfg.window.CONFIG.FREE_FROM);

// Saxta qiymət, ad və çatdırılma qəbul edilmir
let r = await post(order({ id: 9, szi: 2, hecm: "15 L", ad: "Saxta", say: 10, cem: 0.01, reng: "Ağ" }));
assert.equal(r.cem, 1260); assert.match(sent.at(-1), /⚠️/); assert.match(sent.at(-1), /Ultra 15 L/); assert.doesNotMatch(sent.at(-1), /Saxta/);
r = await post(order({ id: 9, szi: 0, hecm: "2.5 L", say: 1, cem: 23.5, reng: "Ağ" }, { catdirilma: -20 }));
assert.equal(r.cem, 28.5); assert.doesNotMatch(sent.at(-1), /⚠️/);

// Saytın bütün məhsul, qab və çalarları üçün eyni məbləğ, xəbərdarlıqsız
const js = html.split("<script>")[1].split("</script>")[0], els = {};
const el = id => els[id] ??= { value: "", style: {}, classList: new Set(), dataset: {}, addEventListener() {}, querySelector: el, querySelectorAll: () => [], focus() {}, remove() {} };
const ctx = { window: { addEventListener() {} }, document: { querySelector: el, querySelectorAll: () => [], addEventListener() {} }, location: { hash: "" }, history: { replaceState() {} }, localStorage: { getItem: () => null, setItem() {} }, setTimeout() {} };
vm.runInNewContext(js.slice(0, js.lastIndexOf("}")) + "window.t={addLine,orderItems,clear:()=>{cart=[]},cartAmounts,tones,ship,disc};}", ctx);
const s = ctx.window.t; let n = 0;
for (const p of P) for (let sz = 0; sz < p.sz.length; sz++) {
  const variants = [...(p.cols.length ? p.cols : [-1]).map(c => [c, "", ""])];
  if (["int", "ext"].includes(p.c)) variants.push(...[...s.tones.B, ...s.tones.C].map(x => [-1, "", x[0]]), [-1, "1050-Y20R", "Tünd ton"], [-1, "1050-Y20R", "Açıq ton"]);
  for (const [col, kod, shade] of variants) {
    s.clear(); s.addLine(p, sz, col, 3, kod, shade);
    r = await post(order(JSON.parse(JSON.stringify(s.orderItems())), { sheher: "Sumqayıt" }));
    assert.equal(r.cem, Math.round((s.cartAmounts().total + s.ship("Sumqayıt")) * 100) / 100, p.n + shade);
    assert.doesNotMatch(sent.at(-1), /⚠️/); n++;
  }
}

// Müştərinin verdiyi nömrə köhnə sifarişi əvəz etmir
const total = () => sql.prepare("SELECT COUNT(*) n FROM orders").get().n, item = { id: 9, szi: 0, hecm: "2.5 L", say: 1, cem: 23.5 };
const before = total(), a = await post(order(item, { no: "BX-1" })), b = await post(order(item, { no: "BX-1" }));
assert.notEqual(a.no, b.no); assert.equal(total(), before + 2); assert.match(sent.at(-1), new RegExp(b.no));

// Təsadüfi nömrə təkrarlansa da köhnə sifariş qalır
const real = crypto.getRandomValues.bind(crypto); let forced = 1;
crypto.getRandomValues = x => { real(x); if (x instanceof Uint32Array && forced-- > 0) x[0] = +b.no.slice(3); return x; };
const c = await post(order(item)); crypto.getRandomValues = real;
assert.notEqual(c.no, b.no); assert.equal(total(), before + 3);

// Tanınmayan məhsul itmir, amma xəbərdarlıq olur
r = await post(order({ id: 999, ad: "Yeni məhsul", hecm: "1 L", say: 1, cem: 7 }));
assert.equal(r.cem, 12); assert.match(sent.at(-1), /Kataloqda olmayan/);

// Telegram bir dəfə xəta versə, təkrar göndərilir
tgFails = 1; assert.equal((await post(order(item))).telegram, true);

// Status düyməsi həmin Telegram mesajını yeniləyir, basılmış düymələr itir
const press = async (body, i) => (await W.default.fetch(new Request(body.reply_markup.inline_keyboard.flat()[i].url), env)).status;
const d = await post(order(item)), card = bodies.at(-1), mid = bodies.length;
assert.equal(await press(card, 3), 200);
assert.equal(edits.length, 1); assert.equal(edits[0].message_id, mid); assert.equal(edits[0].chat_id, "1");
assert.match(edits[0].text, /^❌ <b>Status: Ləğv edildi<\/b>/); assert.ok(edits[0].text.endsWith(card.text));
const names = e => e.reply_markup.inline_keyboard.flat().map(x => x.text.split(" ").slice(1).join(" "));
assert.deepEqual(names(card), ["Təsdiqlə", "Yoldadır", "Çatdırıldı", "Ləğv et"]); assert.deepEqual(names(edits[0]), ["Geri qaytar"]);
assert.equal(sql.prepare("SELECT status FROM orders WHERE no=?").get(d.no).status, "Ləğv edildi");
assert.equal(await press(edits[0], 0), 200); assert.match(edits.at(-1).text, /Status: Yeni/); assert.deepEqual(names(edits.at(-1)), names(card));
await press(card, 1); assert.deepEqual(names(edits.at(-1)), ["Çatdırıldı", "Ləğv et"]); edits.splice(1);
await press(card, 0); assert.deepEqual(names(edits[1]), ["Yoldadır", "Çatdırıldı", "Ləğv et"]); assert.match(edits[1].text, /Təsdiqləndi/); assert.doesNotMatch(edits[1].text, /Ləğv edildi/); assert.equal(sent.at(-1), card.text);
// Köhnə sifarişin mesajı tanınmır: ayrıca bildiriş gəlir
sql.prepare("DELETE FROM order_msgs WHERE no=?").run(d.no); await press(card, 2);
assert.match(sent.at(-1), new RegExp("Çatdırıldı.*\n.*" + d.no));
// Saxta imza heç nəyi dəyişmir
const bad = edits.length + sent.length; await W.default.fetch(new Request(`https://t.test/admin?a=status&no=${d.no}&st=4&s=0`), env);
assert.equal(edits.length + sent.length, bad); assert.equal(sql.prepare("SELECT status FROM orders WHERE no=?").get(d.no).status, "Çatdırıldı");

// Telegram çatmasa, sifariş növbəyə düşür, cron onu bir dəfə çatdırır
tgFails = 2; const late = await post(order(item)); assert.equal(late.telegram, false); assert.equal(late.ok, true);
tgFails = 2; await W.default.scheduled({}, env); assert.equal(sql.prepare("SELECT COUNT(*) n FROM order_retry").get().n, 1);
tgFails = 0; await W.default.scheduled({}, env); assert.match(sent.at(-1), new RegExp("Gecikmiş bildiriş[\\s\\S]*" + late.no));
const queued = sent.length; await W.default.scheduled({}, env); assert.equal(sent.length, queued);
await press(bodies.at(-1), 3); assert.match(edits.at(-1).text, /Ləğv edildi/);
// Köhnə mesaj surətləri silinir, sifariş qalır
sql.prepare("UPDATE orders SET tarix='2020-01-01T00:00:00.000Z' WHERE no=?").run(late.no); await W.default.scheduled({}, env);
assert.equal(sql.prepare("SELECT COUNT(*) n FROM order_msgs WHERE no=?").get(late.no).n, 0); assert.ok(sql.prepare("SELECT no FROM orders WHERE no=?").get(late.no));

// Limitlər
let codes = []; for (let i = 0; i < 12; i++) codes.push((await post(order(item), "9.9.9.9")).status);
assert.deepEqual(codes, [...Array(10).fill(200), 429, 429]);
codes = []; for (let i = 0; i < 6; i++) codes.push((await post(order(item, { telefon: i % 2 ? "+994 55 111 22 33" : "0551112233" }))).status);
assert.deepEqual(codes, [200, 200, 200, 200, 200, 429]);
assert.equal(sql.prepare("SELECT COUNT(*) n FROM order_limits WHERE k LIKE '%551112233%' OR k LIKE '%9.9.9.9%'").get().n, 0);

// Sayt oxunmasa, ehtiyat siyahı işləyir
page = null; r = await poster(await load("fallback"))(order({ ...item, cem: 1 })); assert.equal(r.cem, 28.5);
console.log(n + " məhsul/qab/çalar variantı, qiymət, nömrə, limit, status və Telegram yoxlamaları OK");
