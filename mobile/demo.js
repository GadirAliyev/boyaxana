const storeKey='boyaxana-demo-v1'
const day=()=>new Date(Date.now()+14400000).toISOString().slice(0,10)
function fresh(){return {stock:Object.fromEntries(Object.keys(C.sku).map((s,i)=>[s,i?18:2])),sales:[],leads:[],serial:0}}
function check(b,t='Məlumatları yoxlayın'){if(!b)throw Error(t)}
function quote(d,stock){
 check(Object.hasOwn(C.table,d.surface)&&C.colors.includes(d.color)&&['wall','floor'].includes(d.kind),'Rəngi və səthi dəqiqləşdirin.')
 check(d.area>=1&&d.area<=(d.kind==='floor'?300:1500),'Döşəmə üçün 1–300, səth üçün 1–1500 m² seçin.')
 check(Number.isInteger(d.coats)&&d.coats>=1&&d.coats<=4&&d.budget>=0&&d.budget<=1e6)
 check(!(d.kind==='floor'&&d.surface==='fasad'),'Fasad üçün boyanan səthi seçin.')
 const area=d.area*(d.kind==='floor'&&d.surface!=='tavan'?2.5:1)
 const rows=[]
 for(const [level,name] of Object.entries(C.table[d.surface])){
 if(rows.some(r=>r.name===name)||name==='PoliTavan'&&d.color!=='Ağ')continue
 const m=C.cat[name],litres=Math.round(area*d.coats*11/(m.rate||10))/10
 check(litres>0&&litres<=220,'Miqdarı operatorla dəqiqləşdirin.')
 let price=null
 function find(i,left,total,fee,packs){
 if(price&&price.total<=total)return
 if(left<=1e-8){price={total,fee,packs};return}
 if(i===m.packs.length)return
 let [key,v,c]=m.packs[i],f=C.dark.includes(d.color)?Math.round(c/10):0
 for(let n=0;n<=Math.min(stock[key]||0,Math.ceil(left/v));n++)find(i+1,left-n*v,total+n*(c+f),fee+n*f,n?{...packs,[key]:n}:packs)
 }
 find(0,litres,0,0,{})
 rows.push({level:({ekonom:'Ekonom',orta:'Standart',premium:'Premium'})[level],name,area,info:m.info,estimate:!m.rate,litres,price,fits:!!price&&(!d.budget||price.total<=Math.round(100*d.budget))})
 }
 return rows
}
function sale(db,q,x){
 check(q&&q.id===x.id&&!db.sales.some(s=>s.id===x.id),'Təklifi yenidən hesablayın.')
 const name=x.name.trim(),phone=x.phone.replace(/[ ()-]/g,''),code=x.code.trim()
 check(name.length>=2&&/^(0|\+994)\d{9}$/.test(phone),'Nümunə üçün 0500000000 yazın.')
 const item=quote(q.request,db.stock).find(a=>a.name===x.product)
 check(item?.fits&&JSON.stringify(item)===JSON.stringify(q.offers.find(a=>a.name===x.product)),'Stok dəyişib. Yenidən hesablayın.')
 check(!item.price.fee||x.tint,'Tonlama haqqını təsdiqləyin.')
 for(const [k,n] of Object.entries(item.price.packs))db.stock[k]-=n
 db.sales.unshift({day:day(),id:x.id,name,phone:'+994'+phone.slice(-9),code,item,request:q.request})
}
async function api(path,x={}){
 if(path==='parse'){
  const response=await fetch('https://boyaxana-chat.onrender.com/api/pilot',{
    method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify({text:x.text}),
    signal:AbortSignal.timeout(30000)
  })
  if(response.status===422)throw Error('Sahəni, səthin növünü və rəngi dəqiqləşdirin.')
  if(response.status===429)throw Error('Sorğu limiti dolub. Bir qədər sonra yenidən yoxlayın.')
  if(!response.ok)throw Error('Gemini cavab vermədi. Formanı əl ilə doldura bilərsiniz.')
  const d=await response.json()
  return {surface:d.surface,kind:d.kind,area:d.area,coats:d.coats,color:d.color,budget:d.budget||''}
 }
 if(path==='eval')return evaluate()
 const db=JSON.parse(localStorage.getItem(storeKey)||'null')||fresh()
 let result
 if(path==='quote'){
 const offers=quote(x,db.stock)
 result={id:++db.serial,request:x,offers};db.leads.push({id:result.id,day:day(),ai:!!x.ai})
 }else if(path==='stock'){
 check(Number.isInteger(x.n)&&x.n>=0&&x.n<=9999,'Qalıq 0–9999 arası tam ədəd olmalıdır.');db.stock[x.sku]=x.n
 }else if(path==='confirm')sale(db,Q,x)
 if(path!=='state')localStorage.setItem(storeKey,JSON.stringify(db))
 const leads=db.leads.filter(l=>l.day===day())
 return result||{...db,today:day(),sku:C.sku,colors:C.colors,leads:leads.length,won:leads.filter(l=>db.sales.some(s=>s.id===l.id)).length,gemini:true,ai:leads.filter(l=>l.ai).length}
}
function evaluate(){
 const db=fresh(),out=[],base={area:50,surface:'daxili',kind:'wall',color:'Ağ',coats:2,budget:0},rows=d=>quote({...base,...d},db.stock)
 function test(title,f,reject=false){let ok;try{ok=!!f()&&!reject}catch(e){ok=reject}out.push({title,ok})}
 for(const [title,d] of [['Mənfi sahə',{area:-1}],['Sıfır sahə',{area:0}],['Sahə həddi',{area:1501}],['Sıfır qat',{coats:0}],['Beş qat',{coats:5}],['Kəsr qat',{coats:1.5}],['Mənfi büdcə',{budget:-1}],['Rəng',{color:'X'}],['Səth',{surface:'X'}],['Ölçü',{kind:'X'}],['Fasad ölçüsü',{surface:'fasad',kind:'floor'}]])test(title,()=>rows(d),true)
 test('Üç seçim',()=>rows().length===3)
 test('Fasad',()=>rows({surface:'fasad'})[0].name==='PoliAkril')
 test('Nəm otaq',()=>rows({surface:'nəm'})[0].name==='PoliSutut')
 test('Tavan',()=>rows({surface:'tavan'})[0].name==='PoliTavan')
 test('Döşəmə',()=>rows({kind:'floor'})[0].area===125)
 test('Ehtiyat',()=>rows()[1].litres===11)
 test('Ağ boya',()=>rows()[2].price.total===7810)
 test('Krem',()=>rows({color:'Krem'})[1].price.fee===0)
 test('Bordo',()=>rows({color:'Bordo'})[2].price.fee===781)
 test('Büdcə',()=>!rows({budget:1}).some(a=>a.fits))
 test('Alternativ qab',()=>quote(base,{'13-2':1})[1].price.total===8600)
 test('Boş anbar',()=>!quote(base,{}).some(a=>a.price))
 const request={...base,color:'Bordo'},q={id:1,request,offers:rows(request)},x={id:1,name:'Demo',phone:'0500000000',code:'A1',product:'Ultra',tint:true}
 test('Naməlum məhsul',()=>sale(db,q,{...x,product:'X'}),true)
 test('Tonlama razılığı',()=>sale(db,q,{...x,tint:false}),true)
 test('Telefon',()=>sale(db,q,{...x,phone:'1'}),true)
 test('Təsdiq',()=>{sale(db,q,x);return db.sales[0].code==='A1'})
 test('Təkrar klik',()=>sale(db,q,x),true)
 test('Stok',()=>db.stock['9-1']===17)
 db.stock['9-1']=0
 test('Qalıq dəyişib',()=>sale(db,{...q,id:2},{...x,id:2}),true)
 return out
}
