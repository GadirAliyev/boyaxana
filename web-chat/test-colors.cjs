// Run with node web-chat/test-colors.cjs. No API requests or real orders.
const fs=require("node:fs"),vm=require("node:vm"),assert=require("node:assert/strict");
const js=fs.readFileSync("site/index.html","utf8").split("<script>")[1].split("</script>")[0];
function shop(storage={}){
 const elements={};
 const find=id=>elements[id]??={
   value:"",style:{},classList:new Set(),dataset:{},addEventListener(name,fn){this[name]=fn},
   querySelector:find,querySelectorAll:()=>[],focus(){},scrollIntoView(){},remove(){},
   showModal(){this.open=true},close(){this.open=false}
 };
 const ctx={window:{addEventListener(){}},document:{querySelector:find,querySelectorAll:()=>[],addEventListener(){}},
   location:{hash:""},localStorage:{getItem:k=>storage[k],setItem:(k,v)=>storage[k]=v},setTimeout(){}};
 vm.runInNewContext(js.slice(0,js.lastIndexOf("}"))+
    "window.test={sel,tones,productById,orderItems,restoreLine,render};}",ctx);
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
assert.equal(orderItems()[3].qiymet,74);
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
    assert.equal(parseFloat(test.find("#tonePrice").textContent),price);
    test.apply();
    test.card(id,"[data-add]");
    const item=test.orderItems().at(-1);
    assert.equal(item.id,id);
    assert.equal(item.hecm,pack);
    assert.equal(item.reng,shade);
    assert.equal(item.qiymet,price);
    assert.equal(item.coli,-1);
    assert.equal(test.find("#df").innerHTML.includes("tonlama haqqı"),group==="C");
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
assert.match(manual.find("#dl").innerHTML,/\+ tonlama haqqı/);
manual.find("#df").click({target:{id:"toCk"}});
assert.match(manual.find("#df").innerHTML,/İlkin məbləğ/);
for(const id of [14,15,21,22]){
 const test=shop();
 test.card(id,"[data-palette]");
 assert.equal(test.find("#toneWhite").hidden,true);
 assert.equal(test.find("#toneOptions").innerHTML.match(/data-shade/g).length,12);
}
console.log(count,"colour and size combinations OK. Original price, dark fee notice, manual codes, cart, reorder, fixed bases and synthetic paints OK.");
