const vm=require("vm"), assert=require('node:assert/strict'),src=require("fs").readFileSync("site/boya-chat.js","utf8");
async function test(demo,api=""){
 const map={};let shadow;
 function make(){
  return {nodes:[],dataset:{},setAttribute(){},addEventListener(){},append(x){this.nodes.push(x)},remove(){},focus(){},click(){this.onclick()},querySelector(name){return map[name]??=make()},attachShadow(){return shadow=make()}};
 }
 const document={body:make(),currentScript:{dataset:{},hasAttribute:()=>false},getElementById:()=>null,createElement:make};
 const location={hash:''};
 const sent=[];
 vm.runInNewContext(src,{document,location,window:{CONFIG:{CHAT_API:api}},AbortSignal,fetch:async(url,opts)=>{
  assert.ok(!demo && url.startsWith(api+"/api/"));
  if(url.endsWith("status"))return {ok:true,json:async()=>({configured:true,catalog_size:39})};
  const q=JSON.parse(opts.body).turns.at(-1);sent.push(q);
  if(q==="Başqa rəng")return {ok:true,json:async()=>({answer:"Seçin",palette:{"Açıq":["Krem"],"Tünd":["Bordo"]}})};
  return {ok:true,json:async()=>({answer:"Test",cart:q==="Ağ seç"?"add=13.2.0.1":"add=1.0.1.2,1.1.1.1",can_change_shade:q!=="Ağ seç"})};
 }});
 const find=s=>shadow.querySelector(s);
 find('#launch').click(); await new Promise(setImmediate);assert.equal(find('#panel').hidden,false);
 assert.equal(find('#choices').nodes.length,6);
 if(demo){
  for(let i=0;i<6;i++){find('#choices').nodes[i].click();assert(find('#log').nodes.at(-2).textContent.includes(["291,20","86,60","15,40","27,00","44,20","29,20"][i]))}
  find('#close').click();assert.equal(find('#launch').hidden,false)
 }else{
  const actions=()=>find('#log').nodes.at(-1).nodes;
  find('#choices').nodes[0].click();await new Promise(setImmediate);
  assert.deepEqual(actions().map(b=>b.textContent),['Səbətə əlavə et','Ağ seç','Başqa rəng']);
  actions()[2].click();await new Promise(setImmediate);
  const menu=actions()[0];menu.value=menu.nodes[2].nodes[0].value;menu.onchange();await new Promise(setImmediate);
  actions()[1].click();await new Promise(setImmediate);
  assert.deepEqual(sent.slice(-3),["Başqa rəng","Bordo","Ağ seç"]);
  assert.equal(location.hash,"");assert.equal(actions().length,1);
  actions()[0].click();assert.equal(location.hash,"add=13.2.0.1");
  find('#choices').nodes[1].click();await new Promise(setImmediate);
  actions()[0].click();assert.equal(location.hash,'add=1.0.1.2,1.1.1.1')
 }
 console.log('widget OK',demo?'demo':'mock chat')
}
test(true).then(()=>test(false,"https://example.com"))
