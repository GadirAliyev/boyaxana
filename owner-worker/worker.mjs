// Dedicated worker: boyaxana-owner. Bind DB to the same D1 as boyana-order.
// Only the owner's private panel holds the signing key. This public key cannot sign.
const pub={"key_ops":["verify"],"ext":true,"kty":"EC","x":"aGHQi62OWYOMxrMZNx2O-Ctkc-iDCDQSfYMyqaespvU","y":"AcuxtU2Ac_5L_IhXmUozBu5bcTrra9gc2nHKjO_7kes","crv":"P-256"};
const headers={'Cache-Control':'private, no-store','Content-Type':'application/json'};
function reply(data,status=200){return Response.json(data,{status,headers})}
export default {
 async fetch(req,env){
  try{
   const u=new URL(req.url),stamp=req.headers.get('X-BX-Time'),sig=req.headers.get('X-BX-Signature');
   if(req.method!=='GET'||u.pathname!=='/v1/report'||!sig||!/^\d{13}$/.test(stamp)||Math.abs(Date.now()-Number(stamp))>30000)return reply({},403);
   const k=await crypto.subtle.importKey('jwk',pub,{name:'ECDSA',namedCurve:'P-256'},false,['verify']);
   const message=new TextEncoder().encode(stamp+'\n'+u.pathname+u.search);
   const valid=await crypto.subtle.verify({name:'ECDSA',hash:'SHA-256'},k,Uint8Array.from(atob(sig),c=>c.charCodeAt(0)),message);
   if(!valid)return reply({},403);
   if(!env.DB)return reply({},503);
   const type=u.searchParams.get('type'),cursor=Number(u.searchParams.get('before')||0);
   if(!['users','orders'].includes(type)||!Number.isSafeInteger(cursor)||cursor<0)return reply({},400);
   const sql=type==='orders'?
     'SELECT rowid AS seq,no,tarix,status,cem,data FROM orders WHERE (?=0 OR rowid<?) ORDER BY rowid DESC LIMIT 101':
     'SELECT id AS seq,ad,telefon,yaradildi FROM users WHERE (?=0 OR id<?) ORDER BY id DESC LIMIT 101';
   const {results}=await env.DB.prepare(sql).bind(cursor,cursor).all();
   const rows=results.slice(0,100).map(r=>{
    if(type==='users')return {name:r.ad,phone:r.telefon,created:r.yaradildi};
    let d;try{d=JSON.parse(r.data)}catch{}
    return {no:r.no,date:r.tarix,status:r.status,amount:r.cem,name:d?.ad,phone:d?.telefon,
     items:(Array.isArray(d?.mehsullar)?d.mehsullar:[]).slice(0,50).map(i=>({name:i?.ad,size:i?.hecm,color:i?.reng,code:i?.kod,n:i?.say}))};
   });
   return reply({rows,next:results.length>100?results[99].seq:0});
  }catch{return reply({},503)}
 }
};
