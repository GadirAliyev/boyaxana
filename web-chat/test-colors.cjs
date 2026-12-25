// Run with node web-chat/test-colors.cjs. No API requests or real orders.
const fs=require("node:fs"),vm=require("node:vm"),assert=require("node:assert/strict");
const js=fs.readFileSync("site/index.html","utf8").split("<script>")[1].split("</script>")[0];
function shop(storage={},hash="",orders=[]){
 const elements={};
 const find=id=>elements[id]??={
   value:"",style:{},classList:new Set(),dataset:{},addEventListener(name,fn){this[name]=fn},
   querySelector:find,querySelectorAll:()=>[],focus(){},scrollIntoView(){},remove(){},
   showModal(){this.open=true},close(){this.open=false}
 };
 const ctx={window:{addEventListener(){}},document:{querySelector:find,querySelectorAll:()=>[],addEventListener(){}},
   location:{hash},history:{replaceState(){}},fetch:async(url,opts)=>{orders.push(JSON.parse(opts.body));return {json:async()=>({ok:true})}},localStorage:{getItem:k=>storage[k],setItem:(k,v)=>storage[k]=v},setTimeout(){}};
 vm.runInNewContext(js.slice(0,js.lastIndexOf("}"))+
    "window.test={sel,tones,productById,orderItems,restoreLine,render,cartAmounts,ship};}",ctx);
 function card(id,selector,dataset={}){
   const el={dataset,closest:s=>s===".card"?{dataset:{id}}:s===selector?el:null};
   find("#grid").click({target:el});
 }
 function pick(dataset){find("#palette").click({target:{dataset}})}
 const apply=()=>{assert.equal(find("#toneApply").disabled,false);find("#toneApply").click()};
 return {find,card,pick,apply,...ctx.window.test};
}
const storage={};
const {find,card,pick,apply,orderItems,tones}=shop(storage);
assert.equal((find("#grid").innerHTML.match(/data-palette/g)||[]).length,15);
const choose=(id,group,shade)=>{card(id,"[data-palette]");pick({group,shade});apply();card(id,"[data-add]")};
card(13,"[data-sz]",{sz:"1"});
choose(13,"B","Açıq bej");choose(13,"B","Krem");choose(13,"B","Açıq bej");
assert.equal(orderItems().length,2);
assert.equal(orderItems()[0].say,2);
assert.equal(orderItems()[0].cem,77.8);
assert.equal(orderItems()[0].reng,"Açıq bej");
assert.equal(orderItems()[0].kod,"");
assert.match(find("#dl").innerHTML,/Açıq bej/);
card(13,"[data-palette]");find("#toneWhite").click();card(13,"[data-add]");
assert.equal(orderItems()[2].id,13);
assert.equal(orderItems()[2].reng,"Ağ");
card(20,"[data-sz]",{sz:"2"});
choose(20,"C","Tünd yaşıl");
assert.equal(orderItems()[3].id,20);
assert.equal(orderItems()[3].qiymet,81.4);
card(21,"[data-add]");assert.equal(find("#palette").open,true);
assert.equal(find("#toneApply").disabled,true);
pick({mode:"code"});find("#toneCode").value="1050-Y20R";find("#toneCode").input();apply();card(21,"[data-add]");
assert.equal(orderItems()[4].kod,"1050-Y20R");
assert.equal(orderItems()[4].reng,"");
card(9,"[data-palette]");assert.match(find("#toneTitle").textContent,/Ultra/);
pick({group:"C",shade:"Bordo"});apply();
card(9,"[data-add]");card(13,"[data-add]");
assert.equal(orderItems()[5].id,9);assert.equal(orderItems()[5].reng,"Bordo");
assert.equal(orderItems()[2].say,2); // PoliPlus stayed white
card(1,"[data-col]",{col:"4"});card(1,"[data-add]");
assert.equal(orderItems()[6].reng,"Sarı");
const fresh=shop(storage),reorder=shop();
assert.equal(JSON.stringify(fresh.orderItems()),JSON.stringify(orderItems()));
for(const row of orderItems())assert.equal(reorder.restoreLine(row),true);
assert.equal(JSON.stringify(reorder.orderItems()),JSON.stringify(orderItems()));
assert.equal(reorder.restoreLine({id:14,szi:0,reng:"?"}),false);
assert.doesNotMatch(find("#grid").innerHTML,/Rəngli alternativ/);
let count=0;
for(const id of [9,10,11,12,13,16,17,18,19,20,23]){
 const p=fresh.productById(id);
 for(const [index,[pack,price]] of p.sz.entries()){
  const test=shop();
  test.card(id,"[data-sz]",{sz:String(index)});
  for(const group of ["B","C"]){
   for(const [shade] of tones[group]){
    test.card(id,"[data-palette]");
    test.pick({group,shade});
    assert.equal(test.find("#toneProduct").textContent,p.n+" · "+pack);
    assert.equal(test.find("#toneFee").hidden,group!=="C");
    const expected=group==="C"?Number((price*1.1).toFixed(2)):price;
    assert.equal(parseFloat(test.find("#tonePrice").textContent),expected);
    test.apply();
    test.card(id,"[data-add]");
    const item=test.orderItems().at(-1);
    assert.equal(item.id,id);
    assert.equal(item.hecm,pack);
    assert.equal(item.reng,shade);
    assert.equal(item.qiymet,expected);
    assert.equal(item.coli,-1);
    assert.equal(test.find("#df").innerHTML.includes("Tonlama haqqı"),group==="C");
    count++;
   }
  }
  assert.equal(test.orderItems().length,24);
  test.card(id,"[data-palette]");test.find("#toneWhite").click();test.card(id,"[data-add]");
  assert.equal(test.orderItems().at(-1).reng,"Ağ");
 }
}
const manual=shop();
for(const code of ["1050-Y20R","1051-Y20R"]){
 manual.card(18,"[data-palette]");manual.pick({mode:"code"});manual.pick({base:"C"});
 manual.find("#toneCode").value=code;manual.find("#toneCode").input();manual.apply();manual.card(18,"[data-add]");
}
assert.equal(manual.orderItems().length,2);
assert.equal(manual.orderItems()[0].reng,"Tünd ton");
assert.equal(manual.orderItems()[0].kod,"1050-Y20R");
const again=shop();
for(const item of manual.orderItems())again.restoreLine(item);
assert.equal(JSON.stringify(again.orderItems()),JSON.stringify(manual.orderItems()));
assert.match(manual.find("#dl").innerHTML,/Tonlama daxil/);
manual.find("#df").click({target:{id:"toCk"}});
assert.match(manual.find("#df").innerHTML,/Tonlama haqqı/);
for(const id of [14,15,21,22]){
 const test=shop();
 test.card(id,"[data-palette]");
 assert.equal(test.find("#toneWhite").hidden,true);
 assert.equal(test.find("#toneOptions").innerHTML.match(/data-shade/g).length,12);
}
const saved={},orders=[];
const ex=shop(saved,"#add=9.0.24.1,13.0.25.1",orders);
assert.equal(ex.orderItems()[0].reng,"Qırmızı");
assert.equal(ex.orderItems()[1].reng,"Tünd göy");
assert.equal(ex.cartAmounts().subtotal,38.50);
assert.equal(ex.cartAmounts().fee,3.85);
assert.equal(ex.cartAmounts().total,42.35);
assert.equal(shop(saved).cartAmounts().total,42.35);
ex.card(9,"[data-palette]");
assert.match(ex.find("#toneOptions").innerHTML,/Qəhvəyi <strong>\+2.35 ₼<\/strong><small>Yekun 25.85 ₼/);
ex.pick({shade:"Qəhvəyi",group:"C"});ex.apply();
ex.card(9,"[data-sz]",{sz:"1"});ex.card(9,"[data-palette]");
assert.match(ex.find("#toneOptions").innerHTML,/Qəhvəyi <strong>\+5.46 ₼/);
const large=shop({},"#add=9.0.24.4");
assert.equal(large.cartAmounts().total,103.40);
assert.equal(large.ship("Bakı"),0);
async function checkOrder(){
 await ex.find("#df").click({target:{id:"toCk"}});
 for(const [name,value] of Object.entries({fn:"Test",fp:"000000000",fc:"Bakı",fa:"Test"}))ex.find("#"+name).value=value;
 ex.find("#fc").change();
 assert.match(ex.find("#df").innerHTML,/47.35 ₼/);
 await ex.find("#df").click({target:{id:"place"}});
 assert.equal(orders[0].cem,47.35);
 assert.equal(orders[0].mehsullar[0].cem,25.85);
 assert.equal(orders[0].mehsullar[1].cem,16.5);
 assert.match(orders[0].qeyd,/3.85 ₼/);
 console.log(count,"swatch/pack combinations, tooltip, chat links, shipping and checkout OK");
}
checkOrder().catch(e=>{console.error(e);process.exitCode=1});
