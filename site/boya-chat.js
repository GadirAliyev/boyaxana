(()=>{
"use strict";
if(document.getElementById('bx-advisor'))return;
const script=document.currentScript;
const endpoint=script.dataset.api ?? window.CONFIG?.CHAT_API;
const api=(endpoint||'').replace(/\/+$/,'');
const demo=script.hasAttribute('data-demo') || endpoint === '';
const host=document.createElement('div');
host.id='bx-advisor';document.body.append(host);
const root=host.attachShadow({mode:'open'});
root.innerHTML=`<style>
:host{all:initial;font:15px/1.47 system-ui,sans-serif;color:#101c46;--navy:#14248f;--yellow:#ffdb41}
*{box-sizing:border-box}[hidden]{display:none!important}
button,input{font:inherit;color:inherit}button{cursor:pointer;border:0;font-weight:650}
button:focus-visible,input:focus-visible{outline:3px solid #4ea0ff;outline-offset:2px}
button:disabled{cursor:default;opacity:.6}
#launch,section{position:fixed;right:16px;bottom:max(16px,env(safe-area-inset-bottom));z-index:36;box-shadow:0 10px 40px #06124d38}
#launch{border-radius:32px;padding:14px 20px;background:var(--navy);color:white;display:flex;align-items:center;gap:10px;border:2px solid #fff}
section{width:min(390px,calc(100vw - 32px));height:min(555px,calc(100vh - 36px));height:min(555px,calc(100dvh - 36px));background:white;border-radius:23px;overflow:hidden;display:flex;flex-direction:column;border:1px solid #dfe3f3}
header{display:flex;align-items:center;background:var(--navy);padding:16px;color:white;gap:10px}
header b{display:block;font-size:17px}header small{color:#d6e2ff}header button{color:white;background:none;font-size:24px;margin-left:auto;width:40px;height:40px}
#log{padding:16px;overflow:auto;flex:1;background:#f3f5fc;overscroll-behavior:contain}
p{margin:0 0 12px;white-space:pre-wrap;overflow-wrap:anywhere;background:white;padding:12px 14px;border-radius:16px 16px 16px 4px;max-width:95%;width:fit-content}
p.me{margin-left:auto;color:white;background:var(--navy);border-radius:16px 16px 4px 16px}
#choices{display:flex;flex-wrap:wrap;gap:7px;margin-bottom:13px}
#choices button{background:white;color:var(--navy);border:1px solid #cad2f7;border-radius:20px;padding:9px 12px;font-size:14px}
#choices button:hover{background:#e4eaff}
form{display:flex;gap:8px;padding:12px}input{padding:10px 12px;border:1px solid #cdd3e6;border-radius:14px;min-width:0;flex:1;font-size:16px}
form button{position:relative}
form button:disabled{cursor:wait}
.typing{display:flex;gap:5px;align-items:center;padding:14px 16px}
.typing i{width:8px;height:8px;border-radius:50%;background:var(--navy);display:block}
@media(prefers-reduced-motion:no-preference){
 .typing i{animation:dot 1.2s ease-in-out infinite}
 .typing i:nth-child(2){animation-delay:.15s}.typing i:nth-child(3){animation-delay:.3s}
 @keyframes dot{0%,60%,100%{transform:translateY(0);opacity:.45}30%{transform:translateY(-5px);opacity:1}}
}
form button,.cart{background:var(--yellow);padding:10px 14px;border-radius:14px}
.actions{display:flex;flex-wrap:wrap;gap:6px;margin-bottom:13px}
.actions button,.actions select{font:650 14px/1.35 system-ui,sans-serif;padding:11px 10px;border-radius:14px}
.actions button:not(.cart),.actions select{background:white;color:var(--navy);border:1px solid #cad2f7}
.actions button:not(.cart):hover{background:#e4eaff}
.actions select{width:100%}
footer{padding:10px 16px;color:#485472;font-size:12px}
</style>
<button id="launch" aria-expanded="false" aria-controls="panel"><svg width="22" height="22" viewBox="0 0 24 24" fill="none" aria-hidden="true"><path d="M20 14a4 4 0 0 1-4 4H9l-5 4V7a4 4 0 0 1 4-4h8a4 4 0 0 1 4 4z" stroke="#ffdb41" stroke-width="2"/><path d="M8 9h8M8 13h5" stroke="white" stroke-width="2"/></svg>AI məsləhətçi</button>
<section id="panel" role="region" aria-label="Boya məsləhətçisi" hidden>
<header><div><b>Boyaxana AI məsləhətçi</b><small id="status"></small></div><button id="close" aria-label="Bağla">×</button></header>
<div id="log" role="log" aria-live="polite"><p>Salam! Nəyi boyamaq istəyirsiniz? Məhsulun adını da yaza bilərsiniz.</p><div id="choices"></div></div>
<form hidden><input aria-label="Mesaj" maxlength="700" placeholder="Məsələn, 80 m² fasad" required><button aria-label="Göndər">Göndər</button></form>
<footer></footer></section>`;
window.BX_I18N?.watch(root);
const $=s=>root.querySelector(s), log=$('#log'), launch=$('#launch'),panel=$('#panel'),form=$('form'),input=$('input'),choices=$('#choices');
const examples=[
 ['Divar · 120 m²','120 m² mənzilin daxili divarları üçün iki qat açıq bej boya istəyirəm.','PoliPlus B baza\nTəxminən 66 L · 2 qat\n9 × 10 kq + 1 × 2,5 L\n291,20 ₼\nTəxmini sərfiyyat 10 m²/L götürülüb.\nDəqiq tonu operator zəng edəndə birlikdə seçəcəksiniz.'],
 ['Fasad · 80 m²','80 m² fasada iki qat ağ boya lazımdır.','PoliAkril · Ağ\nTəxminən 17,6 L · 2 qat\n2 × 10 kq + 2 × 2,5 L\n86,60 ₼'],
 ['Tavan · 5 × 4 m','5 × 4 m otağın tavanı üçün iki qat ağ boya hesabla.','PoliTavan · Ağ\nTəxminən 4,4 L · 2 qat\n2 × 2,5 L\n15,40 ₼\nTəxmini sərfiyyat 10 m²/L götürülüb.'],
 ['Astar · 40 m²','40 m² divara bir qat Premier Astar hesabla.','Premier Astar\nTəxminən 4 L · 1 qat\n2 × 2,5 L\n27,00 ₼'],
 ['Metal · 12 m²','12 m² metal qapıya iki qat qara parlaq sintetik boya lazımdır.','Parlaq Boya · Qara\nTəxminən 3,3 L · 2 qat\n1 × 2,5 L + 2 × 0,75 L\n44,20 ₼'],
 ['Parket · 20 m²','20 m² parketə iki qat parlaq lak hesabla.','Parket Lak Parlaq\nTəxminən 2,6 L · 2 qat\n1 × 2,5 L + 1 × 0,75 L\n29,20 ₼']
];
let ready=false,live=false,busy=false,turns=[];
function show(on){panel.hidden=!on;launch.hidden=on;launch.setAttribute('aria-expanded',String(on));(on?$('#close'):launch).focus()}
function bubble(text,me=false){const el=document.createElement('p');el.textContent=text;if(me)el.className='me';log.append(el);log.scrollTop=log.scrollHeight;return el}
async function request(path,payload){
 const res=await fetch(api+'/api/'+path,{method:payload?'POST':'GET',credentials:'omit',cache:'no-store',
  headers:payload?{'Content-Type':'application/json'}:{},body:payload?JSON.stringify(payload):undefined,
  signal:AbortSignal.timeout(payload?90000:65000)});
 if(!res.ok)throw Error(String(res.status));return res.json();
}
async function init(){
 if(ready)return;
 ready=true;
 $('#status').textContent='Bağlantı yoxlanılır…';
 $('footer').textContent='İlk açılış bir dəqiqəyədək çəkə bilər.';
 let fail=false, catalog=false;
 if(!demo)try{const status=await request('status');live=status.configured===true;catalog=!!status.catalog_size}catch{fail=true}
 $('#status').textContent=live?'':'Hazır nümunələr';
 if(live&&!catalog)log.querySelector('p').textContent='Salam! Hazırda daxili divar boyasını hesablaya bilirəm.';
 if(!live)log.querySelector('p').textContent='Salam! Boya hesablamasını görmək üçün nümunələrdən birini seçin.';
 $('footer').textContent=live?'Hesab təxminidir, operator zənglə təsdiqləyir. Mesajlar Gemini-yə göndərilir. Operator üçün “operator” yazın.':(fail?'Serverə qoşulmaq olmadı. Səhifəni yeniləyib təkrar sınayın.':'Sərbəst yazışma üçün Gemini bağlantısı lazımdır.');
 form.hidden=!live;
 for(const [title,q,a] of (live&&!catalog?examples.slice(0,1):examples)){
  const btn=document.createElement('button');btn.textContent=title;
  btn.onclick=()=>{if(busy)return;turns=[];if(live)send(q);else{bubble(q,true);bubble(a);log.append(choices);log.scrollTop=log.scrollHeight}};
  choices.append(btn)
 }
}
let lastActions;
function showActions(out){
 const row=document.createElement('div');row.className='actions';
 if(out.cart&&/^add=\d+\.\d+\.(?:[0-9]|[12][0-9]|30)\.\d+(?:\.(?:[a-zA-Z0-9-]|%20)+)?(?:,\d+\.\d+\.(?:[0-9]|[12][0-9]|30)\.\d+(?:\.(?:[a-zA-Z0-9-]|%20)+)?)*$/.test(out.cart)){
  const btn=document.createElement('button');btn.className='cart';btn.textContent='Səbətə əlavə et';
  btn.onclick=()=>{if(busy)return;btn.disabled=true;btn.textContent='Səbətə göndərildi';show(false);location.hash=out.cart};
  row.append(btn);
  if(out.can_change_shade)for(const label of ['Ağ seç','Başqa rəng']){
   const option=document.createElement('button');option.textContent=label;
   option.onclick=()=>send(label);row.append(option);
  }
 }else if(out.palette){
  const menu=document.createElement('select');menu.setAttribute('aria-label','Rəng seç');
  const hint=document.createElement('option');hint.textContent='Rəng seç';hint.value='';hint.disabled=true;hint.selected=true;menu.append(hint);
  for(const [label,shades] of Object.entries(out.palette)){
   const group=document.createElement('optgroup');group.label=label;
   for(const shade of shades){
    const option=document.createElement('option');option.textContent=shade;option.value=shade;group.append(option);
   }
   menu.append(group);
  }
  menu.onchange=()=>{send(menu.value);menu.value=''};row.append(menu);
 }else return;
 lastActions=row;log.append(row);
}
async function send(q){
 if(!live||busy||!q)return;
 const submit=form.querySelector('button');
 busy=true;
 submit.disabled=true;
 submit.setAttribute('aria-label','Cavab gözlənilir');
 input.value='';bubble(q,true);
 const dots=document.createElement('p');
 dots.className='typing';
 dots.setAttribute('role','status');
 dots.setAttribute('aria-label','Məsləhətçi yazır');
 dots.innerHTML='<i></i><i></i><i></i>';
 log.append(dots);
 log.scrollTop=log.scrollHeight;
 try{
  const seq=[...turns.slice(-8),q],out=await request('chat',{turns:seq,lang:window.BX_I18N?.lang||'az'});
  if(!out.answer)throw Error();
  lastActions?.remove();
  bubble(out.answer);turns=[...seq,out.answer];
  showActions(out);
 }catch(e){
  bubble(e.message==='429'?'Bir dəqiqə sonra yenidən cəhd edin.':'Cavab alınmadı. Yenidən cəhd edin.');
  if(!input.value) input.value=q;
 }finally{
  dots.remove();
  busy=false;
  submit.disabled=false;
  submit.setAttribute('aria-label','Göndər');
  log.scrollTop=log.scrollHeight;
 }
}
launch.onclick=()=>{show(true);init()};$('#close').onclick=()=>show(false);
root.addEventListener('keydown',e=>{if(e.key==='Escape'&&!panel.hidden)show(false)});
form.onsubmit=e=>{e.preventDefault();send(input.value.trim())};
// Pulsuz server istifadə olunmayanda yatır: səhifə açılan kimi oyadırıq ki, müştəri çatda az gözləsin.
if(!demo&&location.hash!=='#meslehetci')request('status').catch(()=>{});
if(location.hash==='#meslehetci')launch.click();
})();
