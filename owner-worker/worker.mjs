// Dedicated worker: boyaxana-owner. Bind DB to the same D1 as boyana-order.
// Only the owner's private panel holds the signing key. This public key cannot sign.
const pub={"key_ops":["verify"],"ext":true,"kty":"EC","x":"aGHQi62OWYOMxrMZNx2O-Ctkc-iDCDQSfYMyqaespvU","y":"AcuxtU2Ac_5L_IhXmUozBu5bcTrra9gc2nHKjO_7kes","crv":"P-256"};
const headers={'Cache-Control':'private, no-store','Content-Type':'application/json'};
function reply(data,status=200){return Response.json(data,{status,headers})}
export default {
 async fetch(req,env){
  try{
   const u=new URL(req.url),stamp=req.headers.get('X-BX-Time'),sig=req.headers.get('X-BX-Signature');
   if(u.hostname==='admin.boyaxana.az')return await app(req,env,u)
   if(req.method!=='GET'||u.pathname!=='/v1/report'||!sig||!/^\d{13}$/.test(stamp)||Math.abs(Date.now()-Number(stamp))>30000)return reply({},403);
   const k=await crypto.subtle.importKey('jwk',pub,{name:'ECDSA',namedCurve:'P-256'},false,['verify']);
   const message=new TextEncoder().encode(stamp+'\n'+u.pathname+u.search);
   const valid=await crypto.subtle.verify({name:'ECDSA',hash:'SHA-256'},k,Uint8Array.from(atob(sig),c=>c.charCodeAt(0)),message);
   if(!valid)return reply({},403);
   return await report(env,u)
  }catch{return reply({},503)}
 }
};


async function report(env,u){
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
}
const host='https://admin.boyaxana.az', enc=s=>new TextEncoder().encode(s), bin=s=>Uint8Array.from(atob(s),c=>c.charCodeAt(0)), b64=a=>btoa(String.fromCharCode(...new Uint8Array(a))), random=n=>crypto.getRandomValues(new Uint8Array(n)),hash=async s=>b64(await crypto.subtle.digest('SHA-256',enc(s)))
const ownerHash='32wfXZ6vz/8YwBnoVJAo6Coq4NjZSpYCBrSPpD4r+gg='
async function proof(ticket,now){
 const [nonce,t,sig]=ticket.split('.')
 if(!/^[0-9a-f-]{36}$/.test(nonce)||!/^\d{13}$/.test(t)||+t>now+5000||now-t>600000)return false
 const k=await crypto.subtle.importKey('jwk',pub,{name:'ECDSA',namedCurve:'P-256'},false,['verify'])
 return await crypto.subtle.verify({name:'ECDSA',hash:'SHA-256'},k,bin(sig),enc(t+'\n/v1/enrol?nonce='+nonce))?+t:false
}
const alphabet='ABCDEFGHIJKLMNOPQRSTUVWXYZ234567'
async function otp(seed,step){
 let bits=[...seed].map(c=>alphabet.indexOf(c).toString(2).padStart(5,'0')).join('')
 const key=await crypto.subtle.importKey('raw',Uint8Array.from(bits.match(/.{8}/g),s=>parseInt(s,2)),{name:'HMAC',hash:'SHA-1'},false,['sign'])
 const data=new DataView(new ArrayBuffer(8));data.setUint32(4,step)
 const h=new DataView(await crypto.subtle.sign('HMAC',key,data))
 return String((h.getUint32(h.getUint8(19)&15)&2147483647)%1000000).padStart(6,'0')
}
async function app(req,env,u){
 const db=env.AUTH, now=Date.now(),sql=(q,...args)=>db.prepare(q).bind(...args)
 const fail=()=>reply({},403)
 if(u.protocol!=='https:'||u.host!=='admin.boyaxana.az')return fail()
 if(!db)return reply({},503)
 const token=req.headers.get('Cookie')?.match(/(?:^|; *)__Host-bx=([^;]+)/)?.[1]
 const sid=token?await hash(token):''
 const account=sid&&!(u.pathname==='/'&&u.searchParams.has('enrol'))?await sql('SELECT id,role FROM staff WHERE session=? AND until>?',sid,now).first():null
 if(req.method==='GET'&&u.pathname==='/'){
  const html=account?panel.replace('ISOWNER',String(account.role==='owner')):login
  const nonce=b64(random(16))
  return new Response(html.replace('<meta charset="utf-8">',m=>m+'<link rel="icon" type="image/svg+xml" href="https://boyaxana.az/img/icon.svg"><link rel="apple-touch-icon" href="https://boyaxana.az/img/admin-icon.png"><style>.bxlogo{display:inline-flex;align-items:center;gap:10px}.bxlogo img{width:34px;height:34px}</style><meta name="apple-mobile-web-app-title" content="Boyaxana">').replaceAll('<script>','<script nonce="'+nonce+'">'),{headers:{...headers,'Content-Type':'text/html;charset=utf-8','Content-Security-Policy':"default-src 'none'; script-src 'nonce-"+nonce+"'; style-src 'unsafe-inline'; img-src https://boyaxana.az; connect-src 'self'; base-uri 'none'; form-action 'none'; frame-ancestors 'none'","Referrer-Policy":"no-referrer","X-Content-Type-Options":"nosniff"}})
 }
 if(req.headers.get('X-BX-Panel')!=='1')return fail()
 if(req.method==='GET'&&u.pathname==='/api/report'&&account){
  if(account.role!=='owner'&&u.searchParams.get('type')!=='orders')return fail()
  return await report(env,u)
 }
 if(req.method!=='POST'||req.headers.get('Origin')!==host||Number(req.headers.get('Content-Length'))>4096)return fail()
 const path=u.pathname
 const cookie=(t,ttl)=>Response.json({ok:true},{headers:{...headers,'Set-Cookie':'__Host-bx='+t+'; Path=/; Secure; HttpOnly; SameSite=Strict; Max-Age='+ttl}})
 if(path==='/check')return reply({ok:!!account})
 if(path==='/logout'){
  if(account)await sql('UPDATE staff SET session=NULL WHERE session=?',sid).run()
  return cookie('',0)
 }
 const b=await req.json(),email=String(b.email||'').toLowerCase().trim(),id=await hash(email)
 if(account?.role==='owner'){
  if(path==='/team')return reply({rows:(await sql("SELECT email,session IS NOT NULL active FROM staff WHERE role='orders'").all()).results})
  if(path==='/remove'&&id!==ownerHash){await sql("DELETE FROM staff WHERE id=? AND role='orders'",id).run();return reply({ok:true})}
  if(path==='/invite'&&id!==ownerHash&&/^[^\s@]{1,75}@[^\s@]{1,140}$/.test(email)){
   const ticket=b64(random(32))
   await sql("INSERT OR REPLACE INTO staff(id,email,role,invite,expiry) VALUES(?,?,'orders',?,?)",id,email,await hash(ticket),now+600000).run()
   return reply({ticket})
  }
 }
 if(!['/login','/setup'].includes(path)||!/^\d{6}$/.test(b.code)||!(/^[A-Za-z0-9+/]{43}=$/.test(b.key)))return fail()
 const setup=path==='/setup',owner=id===ownerHash
 const record=await sql('SELECT * FROM staff WHERE id=?',id).first()
 let stamp
 if(setup&&owner){
  stamp=await proof(b.ticket,now)
  if(!stamp||stamp<=(record?.stamp||0))return fail()
 }else if(setup){
  if(!record||record.expiry<now||record.invite!==await hash(b.ticket))return fail()
 }else{
  if(!record?.box)return fail()
  const lock=await sql('UPDATE staff SET attempts=CASE WHEN window<? THEN 1 ELSE attempts+1 END,window=CASE WHEN window<? THEN ? ELSE window END WHERE id=? AND (window<? OR attempts<6) RETURNING id',now,now,now+300000,id,now).first()
  if(!lock)return reply({},429)
 }
 const aes=await crypto.subtle.importKey('raw',bin(b.key),'AES-GCM',false,['encrypt','decrypt'])
 let seed=b.seed,iv=setup?random(12):bin(record.iv)
 const opt={name:'AES-GCM',iv,additionalData:enc(id)}
 if(!setup){try{seed=new TextDecoder().decode(await crypto.subtle.decrypt(opt,aes,bin(record.box)))}catch{return fail()}}
 if(!/^[A-Z2-7]{32}$/.test(seed))return fail()
 let step=Math.floor(now/30000)
 if(await otp(seed,step)!==b.code&&await otp(seed,--step)!==b.code)return fail()
 const session=b64(random(32)),digest=await hash(session),until=now+28800000
 let ok
 if(setup){
  const box=b64(await crypto.subtle.encrypt(opt,aes,enc(seed)))
  if(owner)ok=await sql("INSERT INTO staff(id,email,role,box,iv,stamp,session,until,last) VALUES(?,?,'owner',?,?,?,?,?,?) ON CONFLICT(id) DO UPDATE SET box=excluded.box,iv=excluded.iv,stamp=excluded.stamp,session=excluded.session,until=excluded.until,last=excluded.last,attempts=0 WHERE staff.stamp<excluded.stamp RETURNING id",id,email,box,b64(iv),stamp,digest,until,step).first()
  else ok=await sql("UPDATE staff SET box=?,iv=?,session=?,until=?,last=?,invite=NULL WHERE id=? AND invite=? AND expiry>? RETURNING id",box,b64(iv),digest,until,step,id,await hash(b.ticket),now).first()
 }else ok=await sql('UPDATE staff SET session=?,until=?,last=?,attempts=0 WHERE id=? AND last<? AND box=? RETURNING id',digest,until,step,id,step,record.box).first()
 return ok?cookie(session,28800):fail()
}

const login="<!doctype html><html lang=\"az\"><meta charset=\"utf-8\"><meta name=\"viewport\" content=\"width=device-width,initial-scale=1\"><title>Boyaxana · İdarəetmə</title>\n<style>*{box-sizing:border-box}body{background:#eef3ee;color:#103f36;font:16px/1.5 system-ui;margin:0;padding:6vh 16px}main{margin:auto;max-width:445px;background:white;border-radius:24px;padding:clamp(20px,5vw,38px);box-shadow:0 18px 50px #14392e10}strong{letter-spacing:2px;font-size:13px}h1{font-size:26px;margin:24px 0 14px}label{font-size:14px}input,button{display:block;border:1px solid #c6d8d3;border-radius:10px;font:inherit;padding:12px;width:100%;margin:6px 0 17px}button{background:#0b554a;color:white;cursor:pointer}a{color:#0b554a;font-size:14px}code{display:block;overflow-wrap:anywhere;background:#edf6f5;padding:10px;user-select:all}p{font-size:14px}#msg{color:#9f330f}</style>\n<main><strong class=\"bxlogo\"><img src=\"https://boyaxana.az/img/icon.svg\" alt=\"\">BOYAXANA</strong><h1 id=\"title\">Satış panelinə giriş</h1>\n<form><label>E-poçt<input id=\"email\" type=\"email\" required autocomplete=\"username\"></label><label>Şifrə · ən azı 14 simvol<input id=\"pw\" type=\"password\" required minlength=\"14\" maxlength=\"256\" autocomplete=\"current-password\"></label>\n<div id=\"setup\" hidden><label>Şifrəni təkrarla<input type=\"password\" id=\"repeat\" autocomplete=\"new-password\"></label><p>Telefonunda Authenticator tətbiqini aç. Yeni hesab üçün aşağıdakı açarı əl ilə daxil et. Vaxta əsaslanan kodu seç. Açarı heç kimlə paylaşma.</p><code id=\"seed\"></code></div>\n<label>Authenticator kodu<input id=\"otp\" inputmode=\"numeric\" required pattern=\"[0-9]{6}\" maxlength=\"6\" autocomplete=\"one-time-code\"></label>\n<button>Daxil ol</button><p id=\"msg\" role=\"alert\"></p></form>\n<a href=\"https://boyaxana-satis-demo.resilientginger512.chatgpt.site/admin.html\">Sahib üçün ilk giriş və bərpa</a></main>\n<script>\nconst $=id=>document.getElementById(id),ticket=decodeURIComponent(location.hash.slice(1))\nhistory.replaceState(null,'','/')\nif(ticket){\n $('title').textContent='Yeni giriş məlumatları'\n $('setup').hidden=false;$('pw').autocomplete='new-password'\n $('seed').textContent=Array.from(crypto.getRandomValues(new Uint8Array(32)),v=>'ABCDEFGHIJKLMNOPQRSTUVWXYZ234567'[v%32]).join('')\n document.querySelector('button').textContent='Təsdiqlə və daxil ol'\n}\ndocument.querySelector('form').onsubmit=async e=>{\n e.preventDefault()\n if(ticket&&$('pw').value!==$('repeat').value){$('msg').textContent='Şifrələr uyğun gəlmir.';return}\n let btn=document.querySelector('button');btn.disabled=true;$('msg').textContent='Yoxlanılır…'\n try{\n const enc=s=>new TextEncoder().encode(s),email=$('email').value.trim().toLowerCase()\n const pw=await crypto.subtle.importKey('raw',enc($('pw').value),'PBKDF2',false,['deriveBits'])\n const bytes=await crypto.subtle.deriveBits({name:'PBKDF2',iterations:600000,hash:'SHA-256',salt:enc('admin.boyaxana.az/v1/'+email)},pw,256)\n const key=btoa(String.fromCharCode(...new Uint8Array(bytes)))\n const r=await fetch(ticket?'/setup':'/login',{method:'POST',headers:{'X-BX-Panel':'1','Content-Type':'application/json'},body:JSON.stringify({email,key,code:$('otp').value,seed:$('seed').textContent,ticket})})\n if(r.ok)return location.replace('/')\n $('msg').textContent=r.status===429?'5 dəqiqə sonra yenidən yoxla.':r.status===503?'Xidmət hazır deyil.':'Məlumatları və yeni kodu yoxla. Quraşdırma keçidi 10 dəqiqə qüvvədədir.'\n }catch{$('msg').textContent='Bağlantını yoxla.'}finally{btn.disabled=false}\n}\n</script></html>\n"
const panel="<!doctype html><html lang=\"az\"><meta charset=\"utf-8\"><meta name=\"viewport\" content=\"width=device-width,initial-scale=1\"><title>Boyaxana • Real sifarişlər</title>\n<style>\n*{box-sizing:border-box}body{max-width:1100px;margin:auto;background:#f3f5ef;color:#153832;font:15px/1.5 system-ui;padding:16px}header,nav,.row{display:flex;align-items:center;justify-content:space-between;gap:8px;flex-wrap:wrap}header strong{font-size:24px;letter-spacing:-1px}a{color:#116457}button,select,input{border:1px solid #d7e1d9;background:white;color:inherit;font:inherit;padding:11px;border-radius:12px;min-width:0}button{font-weight:600;cursor:pointer}button[aria-pressed=true],#refresh{background:#106353;color:white}#stats{display:grid;grid-template-columns:repeat(auto-fit,minmax(142px,1fr));gap:10px;margin:16px 0}article,details,section{padding:16px;background:white;border:1px solid #e0e6de;border-radius:16px;overflow-wrap:anywhere}article strong{display:block;font-size:22px}article:first-child{background:#103e35;color:white}details{margin-top:10px}summary{cursor:pointer;font-weight:600}p,small{color:#546d64}h1{margin:23px 0 5px;font-size:28px}nav{justify-content:start;margin:18px 0 10px}input{flex:1;min-width:180px;font-size:16px}#info{font-size:14px}#list{margin:12px 0}#more{width:100%}#time{color:#865129}aside{padding:10px 0;border-bottom:1px solid #eee}strong{font-variant-numeric:tabular-nums}a{padding:8px 0}\n</style>\n<header><strong class=\"bxlogo\"><img src=\"https://boyaxana.az/img/icon.svg\" alt=\"\">Boyaxana</strong><button id=\"logout\">Çıxış</button><button id=\"refresh\">Yenilə</button></header>\n<details id=\"team\" hidden><summary>Əməkdaşlar · yalnız sifarişlər</summary>\n<p>Əməkdaş sifarişdəki ad və telefonları da görəcək. Təkrar dəvət əvvəlki girişi ləğv edir.</p>\n<input id=\"address\" placeholder=\"Əməkdaşın e-poçtu\" type=\"email\"><button id=\"invite\">Dəvət linki yarat</button>\n<p id=\"notice\"></p><input readonly hidden id=\"url\" style=\"width:100%\"><div id=\"members\"></div></details>\n<h1>Real sifarişlər</h1><div id=\"time\" role=\"status\"></div>\n<main hidden id=\"panel\"><div id=\"stats\"></div><p id=\"info\">Məbləğlər “Çatdırıldı” statuslu sifarişlərə əsaslanır. Ödəniş ayrıca təsdiqlənmir. Vaxt Bakı saatı ilə göstərilir.</p>\n<nav><button id=\"orders\">Sifarişlər</button><button id=\"buyers\">Müştərilər</button></nav>\n<div class=\"row\"><input type=\"search\" placeholder=\"Ad, telefon, sifariş, rəng kodu\" aria-label=\"Axtarış\" id=\"q\"><select id=\"filter\" aria-label=\"Filtr\"></select></div>\n<div id=\"list\"></div><button id=\"more\">Daha çox göstər</button></main>\n<script>\nconst isOwner=ISOWNER\n\nconst el=id=>document.getElementById(id), money=c=>(c/100).toFixed(2).replace('.',',')+' ₼'\nconst date=t=>Number.isFinite(Date.parse(t))?new Date(Date.parse(t)+14400000).toISOString().slice(0,16).replace('T',' '):'—'\nfunction put(parent,tag,text){let n=document.createElement(tag);n.textContent=text;parent.append(n);return n}\nfunction phone(s){let p=String(s||'').replace(/\\D/g,'');return p.replace(/^(?:994|0)(\\d{9})$/,'$1')}\nconst delivered=r=>r.status==='Çatdırıldı'\nconst total=arr=>arr.filter(delivered).reduce((n,r)=>n+Math.round(100*Number(r.amount||0)),0)\nfunction prepare(users,orders){\n let contacts=new Map()\n function contact(row,uid){\n  let key=phone(row.phone)\n  if(!/^\\d{9}$/.test(key))key='id'+uid\n  if(!contacts.has(key))contacts.set(key,{name:row.name,phone:row.phone,history:[],registered:false})\n  let c=contacts.get(key)\n  if(!c.name)c.name=row.name\n  return c\n }\n users.forEach((u,i)=>contact(u,'u'+i).registered=true)\n orders.sort((a,b)=>Date.parse(b.date)-Date.parse(a.date))\n orders.forEach(r=>contact(r,'o'+r.no).history.push(r))\n return [...contacts.values()].map(c=>({...c,count:c.history.filter(delivered).length}))\n}\nlet rows=[],people=[],mode='orders',limit=30\nfunction details(order,parent){\n let n=put(parent,'details','')\n if(order.status==='Ləğv edildi'){n.style.background='#fdecec';n.style.borderColor='#e0a3a3';n.style.color='#a12b2b'}put(n,'summary',order.no+' · '+order.status+' · '+(order.name||'—')+' · '+money(Math.round(order.amount*100)))\n put(n,'p',date(order.date)+' · '+order.status+' · '+(order.phone||'—'))\n for(let i of order.items)put(n,'aside',[i.name,i.size,i.color,i.code&&'Kod '+i.code,i.n+' ədəd'].filter(Boolean).join(' · '))\n}\nfunction draw(){\n let orders=mode==='orders',f=el('filter').value,q=el('q').value.trim().toLocaleLowerCase('az'),list=el('list')\n list.replaceChildren()\n const matches=(orders?rows:people).filter(r=>{\n  if(f&&!(orders?r.status===f:f==='Təkrar alış'?r.count>=2:f==='Qeydiyyatlı'?r.registered:!r.registered))return false\n  if(!q)return true\n  return JSON.stringify(r).toLocaleLowerCase('az').includes(q)||(/^[+\\d() -]+$/.test(q)&&phone(q)&&phone(r.phone).includes(phone(q)))\n })\n if(!matches.length)put(list,'section','Uyğun qeyd yoxdur.')\n for(let r of matches.slice(0,limit)){\n  if(orders){details(r,list);continue}\n  let c=put(list,'details','')\n  put(c,'summary',(r.name||'—')+' · '+(r.phone||'—')+' · '+money(total(r.history)))\n  put(c,'p',(r.registered?'Qeydiyyatlı':'Qonaq')+' · '+r.history.length+' sifariş · '+r.count+' çatdırılıb')\n  for(let order of r.history)details(order,c)\n }\n el('more').hidden=matches.length<=limit\n}\nfunction change(m){\n mode=m;limit=30\n for(const k of ['buyers','orders'])el(k).setAttribute('aria-pressed',String(k===mode))\n el('filter').replaceChildren(new Option('Hamısı',''))\n for(let s of mode==='buyers'?['Qeydiyyatlı','Qonaq','Təkrar alış']:['Yeni','Təsdiqləndi','Yoldadır','Çatdırıldı','Ləğv edildi'])el('filter').add(new Option(s,s))\n draw()\n}\nasync function all(type){\n let cursor=0,arr=[]\n do{\n  const res=await fetch('/api/report?type='+type+'&before='+cursor,{cache:'no-store',headers:{'X-BX-Panel':'1'}})\n  if(res.status===403)location.reload();if(!res.ok)throw Error(res.status===403?'Giriş yalnız sahib hesabı üçündür.':'D1 bazasına bağlantı təsdiqlənməyib. Məlumat alınmadı.')\n  let {rows,next}=await res.json()\n  if(!Array.isArray(rows)||next&&cursor&&next>=cursor)throw Error('Siyahı tam alınmadı.')\n  arr.push(...rows);cursor=next\n }while(cursor)\n return arr\n}\nasync function refresh(){\n el('refresh').disabled=true;el('panel').hidden=true;el('time').textContent='Məlumatlar yoxlanılır…'\n try{\n  let [users,orders]=await Promise.all([isOwner?all('users'):[],all('orders')])\n  rows=orders;people=prepare(users,rows)\n  let now=date(new Date().toISOString()),stats=el('stats');stats.replaceChildren()\n  for(let [k,v] of [['Bu gün',money(total(rows.filter(r=>date(r.date).slice(0,10)===now.slice(0,10))))],['Bu ay',money(total(rows.filter(r=>date(r.date).slice(0,7)===now.slice(0,7))))],['Bütün sifarişlər',rows.length],['Qeydiyyatlı hesablar',users.length],['Təkrar alıcılar',people.filter(p=>p.count>=2).length]].slice(0,isOwner?5:3))put(put(stats,'article',k),'strong',v)\n  change(mode);el('panel').hidden=false;el('time').textContent='Son yenilənmə · '+now+' · Yalnız baxış'\n }catch(e){el('time').textContent=e.message}\n finally{el('refresh').disabled=false}\n}\nel('refresh').onclick=refresh;el('q').oninput=el('filter').onchange=()=>{limit=30;draw()}\nel('orders').onclick=()=>change('orders');el('buyers').onclick=()=>change('buyers');el('more').onclick=()=>{limit+=30;draw()}\nwindow.addEventListener('pageshow',e=>{if(e.persisted)location.reload()})\nrefresh()\nel('buyers').hidden=!isOwner\nconst send=async(path,email)=>{\n const r=await fetch('/'+path,{method:'POST',headers:{'X-BX-Panel':'1','Content-Type':'application/json'},body:JSON.stringify({email})})\n if(!r.ok)throw Error()\n return r.json()\n}\nel('logout').onclick=async()=>{try{await send('logout');location.replace('/')}catch{alert('Çıxış alınmadı. Yenidən yoxla.')}}\nasync function team(){\n const {rows}=await send('team')\n el('members').replaceChildren()\n for(let r of rows){\n  const line=put(el('members'),'p',r.email+' ')\n  put(line,'button','Girişi ləğv et').onclick=async()=>{if(confirm(r.email+' hesabı silinsin?')){await send('remove',r.email);el('url').hidden=true;await team()}}\n }\n}\nif(isOwner){\n el('team').hidden=false\n el('team').ontoggle=()=>{if(el('team').open)team().catch(()=>location.reload())}\n el('invite').onclick=async()=>{\n  const email=el('address').value.trim()\n  el('url').hidden=true\n  if(!email||!el('address').checkValidity()||!confirm(email+' üçün 10 dəqiqəlik keçid yaradılsın? Əvvəlki giriş ləğv olunacaq.'))return\n  try{const {ticket}=await send('invite',email)\n  el('notice').textContent='Yalnız həmin əməkdaşa göndər. 10 dəqiqə qüvvədədir.'\n  el('url').value=location.origin+'/?enrol#'+encodeURIComponent(ticket);el('url').hidden=false;el('url').select();await team()\n  }catch{el('notice').textContent='Dəvət yaradılmadı. Ünvanı yoxla.'}\n }\n}\nwindow.addEventListener('pagehide',()=>document.body.replaceChildren())\nsetInterval(async()=>{try{if(!(await send('check')).ok)location.reload()}catch{location.reload()}},90000)\n</script></html>\n"
