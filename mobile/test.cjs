// Run from the repository root with node mobile/test.cjs (Node 20+).
const assert = require('node:assert/strict');
const fs = require('node:fs');
const vm = require('node:vm');
const read = name => fs.readFileSync(require('node:path').join(__dirname, name), 'utf8');
const html = read('index.html');
assert.match(html, /src="catalog.js".*src="demo.js"/);
new vm.Script(html.split('<script>').at(-1).split('</script>')[0]);
const storage = new Map();
const fields = {area:150,kind:'floor',surface:'daxili',color:'Tünd yaşıl',coats:2,budget:500};
const message = '150 m² mənzil, iki qat tünd yaşıl, 500 manat';
const context = vm.createContext({
  AbortSignal,
  localStorage: {getItem:k=>storage.get(k), setItem:(k,v)=>storage.set(k,v)},
  fetch: async (url, opts) => {
    assert.equal(url, 'https://boyaxana-chat.onrender.com/api/pilot');
    assert.equal(opts.method, 'POST');
    assert.deepEqual(JSON.parse(opts.body), {text:message});
    return {ok:true, status:200, json:async()=>fields};
  }
});
vm.runInContext(read('catalog.js')+'\n'+read('demo.js'), context);
async function test() {
  const {api} = context;
  const cases = await api('eval');
  assert.equal(cases.length, 30);
  for (const row of cases) assert.ok(row.ok, row.title);
  const parsed = await api('parse', {text:message});
  assert.deepEqual({...parsed},fields);
  const quote = context.Q = await api('quote', {...parsed,ai:true});
  assert.equal(quote.offers.length,3);
  const pick = quote.offers.find(a=>a.fits);
  assert.equal(pick.price.total,40898);
  assert.equal(pick.price.fee,3718);
  const order = {id:quote.id,product:pick.name,name:'Demo',phone:'0500000000',code:'D1',tint:true};
  const before = await api('state');
  const after = await api('confirm',order);
  assert.equal(after.ai,1);
  assert.equal(after.won,1);
  assert.equal(after.sales[0].code,'D1');
  for (const [sku,n] of Object.entries(pick.price.packs)) {
    assert.equal(after.stock[sku],before.stock[sku]-n);
  }
  await assert.rejects(api('confirm',order));
  assert.equal((await api('state')).sales.length,1);
  console.log('30/30 • Gemini mock, satış, anbar və CRM yoxlamaları keçdi');
}
test().catch(error=>{console.error(error); process.exitCode=1});
