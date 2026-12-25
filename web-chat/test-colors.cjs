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
assert.equal(orderItems()[0].cem,62.2);
assert.equal(orderItems()[0].reng,"Açıq bej");
assert.equal(orderItems()[0].kod,"");
assert.match(find("#dl").innerHTML,/Açıq bej/);
card(13,"[data-palette]");find("#toneWhite").click();card(13,"[data-add]");
assert.equal(orderItems()[2].id,13);
assert.equal(orderItems()[2].reng,"Ağ");
card(20,"[data-sz]",{sz:"2"});
choose(20,"C","Tünd yaşıl");
assert.equal(orderItems()[3].id,22);
assert.equal(orderItems()[3].qiymet,57.8);
card(21,"[data-add]");assert.equal(find("#palette").open,true);
assert.equal(find("#toneApply").disabled,true);
pick({mode:"code"});find("#toneCode").value="1050-Y20R";find("#toneCode").input();apply();card(21,"[data-add]");
assert.equal(orderItems()[4].kod,"1050-Y20R");
assert.equal(orderItems()[4].reng,"");
card(9,"[data-palette]");assert.match(find("#toneAlternative").textContent,/PoliPlus/);
pick({group:"C",shade:"Bordo"});apply();
card(9,"[data-add]");card(13,"[data-add]");
assert.equal(orderItems()[5].id,9);assert.equal(orderItems()[6].id,15);
card(1,"[data-col]",{col:"4"});card(1,"[data-add]");
assert.equal(orderItems()[7].reng,"Sarı");
const fresh=shop(storage),reorder=shop();
assert.equal(JSON.stringify(fresh.orderItems()),JSON.stringify(orderItems()));
for(const row of orderItems())assert.equal(reorder.restoreLine(row),true);
assert.equal(JSON.stringify(reorder.orderItems()),JSON.stringify(orderItems()));
assert.equal(reorder.restoreLine({id:14,szi:0,reng:"?"}),false);
const all=shop();
for(const id of [13,20]){
 for(const base of ["B","C"]){
  for(const [shade] of tones[base]){
   all.card(id,"[data-palette]");all.pick({group:base,shade});all.apply();all.card(id,"[data-add]");
   const item=all.orderItems().at(-1);
   assert.equal(item.id,id+(base==="B"?1:2));
   assert.equal(item.reng,shade);
   assert.equal(item.qiymet,all.productById(item.id).sz[0][1]);
  }
 }
}
assert.equal(all.orderItems().length,48);
console.log("48 tints, white, sizes, price, manual code, separate lines, fallback product, synthetic colour, reload and reorder OK");
