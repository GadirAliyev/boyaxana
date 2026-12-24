const vm=require("vm"), assert=require('node:assert/strict'),src=require("fs").readFileSync("site/boya-chat.js","utf8");
async function test(demo,api=""){
 const map={};let shadow;
 function make(){
  return {nodes:[],dataset:{},setAttribute(){},addEventListener(){},append(x){this.nodes.push(x)},remove(){},focus(){},click(){this.onclick()},querySelector(name){return map[name]??=make()},attachShadow(){return shadow=make()}};
 }
 const document={body:make(),currentScript:{dataset:{},hasAttribute:()=>false},getElementById:()=>null,createElement:make};
 const location={hash:''};
 vm.runInNewContext(src,{document,location,window:{CONFIG:{CHAT_API:api}},AbortSignal,fetch:async(url,opts)=>{assert.ok(!demo && url.startsWith(api+"/api/"));return {ok:true,json:async()=>url.endsWith("status")?{configured:true}:{answer:"Test",cart:"add=14.0.0.1.1015-Y10R,14.1.0.9.1015-Y10R"}}}});
 const find=s=>shadow.querySelector(s);
 find('#launch').click(); await new Promise(setImmediate);assert.equal(find('#panel').hidden,false);
 assert.equal(find('#choices').nodes.length,3);
 if(demo){
  for(let i=0;i<3;i++){find('#choices').nodes[i].click();assert(find('#log').nodes.at(-2).textContent.includes(["291,20","50,90","78,10"][i]))}
  find('#close').click();assert.equal(find('#launch').hidden,false)
 }else{
  find('#choices').nodes[0].click();await new Promise(setImmediate);find('#log').nodes.at(-1).click();
  assert.equal(location.hash,'add=14.0.0.1.1015-Y10R,14.1.0.9.1015-Y10R')
 }
 console.log('widget OK',demo?'demo':'mock chat')
}
test(true).then(()=>test(false,"https://example.com"))
