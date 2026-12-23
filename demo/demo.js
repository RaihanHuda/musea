// Interactive classroom edition. Only synthetic catalog entries are downloaded.
// All mutations are isolated to this origin in the visitor's own browser.
import {monthDate,pair} from '../public/match.js'
import {totals} from '../public/rental.js'

const today = () => new Date(Date.now()+7*3600000).toISOString().slice(0,10)
const check = (condition,message='Tindakan ini tidak tersedia untuk akunmu.') => {
  if(!condition) throw Object.assign(Error(message),{status:422})
}
const now = () => new Date().toISOString().slice(0,19).replace('T',' ')
const fresh = async () => {
  const r=await fetch('./fixtures.json')
  check(r.ok,'Katalog belum bisa dimuat. Periksa koneksi lalu coba lagi.')
  return r.json()
}
let initial
let memory
let connection
async function openCatalog() {
  if (!initial) initial=fresh().then(seed=>{
    // Local-only identity. Do not publish a pretend buyer in the online catalogue.
    seed.people.push({id:90001,name:'Alya Putri',city:'Bandung',role:'pembeli',demo:1,builtin:true,contact:'',bio:''})
    return seed
  })
  if (!connection) connection=new Promise((resolve,reject)=>{
    const req=indexedDB.open('musea-classroom',1)
    req.onupgradeneeded=()=>req.result.createObjectStore('sessions')
    req.onsuccess=()=>resolve(req.result)
    req.onerror=()=>reject(req.error)
  }).catch(()=>null)
  return Promise.all([initial,connection])
}

function agenda(state) {
  return state.requests.filter(x=>x.state==='diterima').flatMap(p=>
    p.terms.slots.map((s,i)=>({art:s.id,room:p.room,date_from:s.from,date_to:s.to,
      displayed:Number(i===p.current_slot&&p.stage==='kembali')})))
}

function log(p,actor,action,note='',extra={}) {
  p.events.push({at:now(),actor,action,note,slot:p.current_slot,...extra})
}
function cancel(p,note) {
  p.state='dibatalkan'
  p.revision++
  log(p,null,'dibatalkan',note)
}

function makeTerms(f,art,room,state,uid) {
  check(art?.kind==='karya'&&room?.kind==='ruang'&&[art.owner,room.owner].includes(uid))
  const months=+f.months, start=f.start, rate=+f.rate, shipping=+f.shipping
  check(f.consent==='1'&&Number.isInteger(months)&&months>=1&&months<=12&&start>=today()&&rate>0&&shipping>=0,'Periksa persetujuan, tanggal dan biaya.')
  const count=+f.rotate?months:1
  const slots=[]
  for (let i=0;i<count;i++) {
    const a=i?state.items.find(o=>o.id===+f['piece'+i]):art
    const from=monthDate(start,i)
    const to=monthDate(start,count===1?months:i+1,-1)
    check(a?.kind==='karya'&&a.owner===art.owner&&!slots.some(s=>s.id===a.id),'Cek kembali pilihan rotasi.')
    slots.push({id:a.id,title:a.title,price:a.price,photo:a.photo,size:a.w+' × '+a.h+' cm',from,to})
  }
  const {rent,transport}=totals(rate,months,shipping,count,f.payer)
  return {start,end:slots.at(-1).to,slots,months,rate,rent,shipping,transport,payer:f.payer,
    installer:f.installer,delivery:f.delivery,care:f.care,note:f.note||'',commission:+f.commission,
    artist:art.owner,artistName:art.name,cafe:room.owner,cafeName:room.name,city:room.city,wall:room.title}
}
function validate(t,room,state) {
  const bookings=agenda(state)
  for(const s of t.slots){
    const a=state.items.find(o=>o.id===s.id)
    const m=pair(a,room,{today:today(),bookings})
    check(!reserved(state,a.id)&&a.status==='tersedia'&&room.status==='tersedia'&&m.fits&&m.free.some(([from,to])=>from<=s.from&&to>=s.to),'Ukuran atau periode sewa tidak sesuai.')
  }
}
function advance(p,f,uid) {
  check(p.state==='diterima' && f.note?.trim())
  const t=p.terms, act=f.action
  const {artist:a,cafe:c}=t
  const phases=['lokasi','tujuan','bayar','lunas','kirim','terima','pasang','kembali','pulang']
  const actors=[c,a,c,a,a,c,t.installer==='kafe'?c:a,c,a]
  const i=phases.indexOf(p.stage)
  log(p,uid,act,f.note,{tracking:f.tracking||'',image:f.photo||null})
  if(p.incident){
    check(p.incident===uid&&act==='pulih')
    p.incident=null
  } else if(p.cancel_by) {
    check(p.cancel_by!==uid&&['setujubatal','lanjut'].includes(act))
    if(act==='setujubatal')p.state='dibatalkan'
    p.cancel_by=null
  } else if(act==='kendala') p.incident=uid
  else if(act==='mintabatal'&&i>=0&&i<=2) p.cancel_by=uid
  else {
    check(i>=0&&act===p.stage&&actors[i]===uid)
    if(i<phases.length-1)p.stage=phases[i+1]
    else if(p.current_slot+1<t.slots.length) {p.current_slot++;p.stage='kirim'}
    else {p.stage='selesai';p.state='selesai'}
  }
}
// Keep old uploads, saved works and contracts intact when the example gallery grows.
export function mergeGallery(state,seed){
  for(const p of seed.people){
    const existing=state.people.find(x=>x.id===p.id)
    if(existing)existing.builtin=true
    else state.people.push(structuredClone(p))
  }
  state.exhibitions??=[]
  for(const h of seed.exhibitions)if(!state.exhibitions.some(t=>t.sample&&t.art===h.art&&t.room===h.room&&t.installed===h.installed))state.exhibitions.push(structuredClone(h))
  const existing=new Map(state.items.map(o=>[o.id,o]))
  const additions=[]
  for(const sample of seed.items){
    const current=existing.get(sample.id)
    if(current){
      if(sample.sourcePhoto&&current.photo===sample.photo)current.sourcePhoto=sample.sourcePhoto
      if(current.builtin===undefined)current.builtin=sample.id<=11||current.photo===sample.photo
      continue
    }
    const owner=state.people.find(p=>p.id===sample.owner)
    additions.push({...structuredClone(sample),name:owner.name,exampleDates:true})
  }
  state.items.unshift(...additions)
}
// One thread per artwork and buyer. A quote cannot reserve an original until both sides agree.
function reserved(state,id){
  return state.holds?.includes(id)||state.threads?.some(t=>t.art===id&&t.mode==='asli'&&['disepakati','diserahkan'].includes(t.phase))
}
function trade(state,user,f){
  const uid=user.id,art=state.items.find(x=>x.id===+f.art),buyer=+f.buyer
  const seller=art?.owner
  check(art?.kind==='karya'&&seller!==buyer&&[seller,buyer].includes(uid),'Percakapan tidak tersedia.')
  const selling=uid===seller,action=f.action
  state.threads??=[]
  let thread=state.threads.find(t=>t.art===art.id&&t.buyer===buyer)
  const text=(f.text||'').trim()
  check(text.length<=1200,'Pesan maksimal 1.200 karakter.')
  if(!thread){
    check(!selling&&art.status!=='arsip'&&['pesan','minta'].includes(action))
    thread={art:art.id,buyer,seller,title:art.title,buyerName:user.name,sellerName:art.name,
      phase:'chat',revision:0,events:[]}
    state.threads.push(thread)
  }
  const t=thread,phase=t.phase
  check(t.seller===seller)
  if(action!=='pesan')check(t.revision===+f.revision,'Pesanan sudah berubah. Muat ulang percakapan.')
  let summary={}
  if(action==='pesan'){
    check(text,'Tulis pesan terlebih dahulu.')
  }else if(action==='minta'){
    check(!selling&&['chat','batal','ditolak','selesai'].includes(phase),'Selesaikan permintaan sebelumnya dulu.')
    check(art.status==='tersedia'&&['asli','custom'].includes(f.mode)&&['ambil','kirim'].includes(f.method))
    check(f.mode==='asli'||text,'Ceritakan perubahan yang kamu inginkan.')
    check(f.mode!=='asli'||!reserved(state,art.id),'Karya sudah dipesan.')
    summary={mode:f.mode,method:f.method,price:art.price}
    Object.assign(t,summary,{brief:text,amount:0,quote:'',phase:'diminta'})
  }else if(action==='tawar'){
    check(selling&&['diminta','ditawarkan'].includes(phase)&&art.status==='tersedia')
    check(Number.isSafeInteger(+f.amount)&&+f.amount>0&&+f.amount<=99999999999&&text,'Isi harga akhir dan rincian penawaran.')
    summary={amount:+f.amount}
    Object.assign(t,summary,{quote:text,phase:'ditawarkan'})
  }else if(action==='setuju'){
    check(!selling&&phase==='ditawarkan'&&f.consent==='1'&&art.status==='tersedia')
    if(t.mode==='asli'){
      check(!reserved(state,art.id),'Karya sudah dipesan pembeli lain.')
      check(!agenda(state).some(b=>b.art===art.id),'Karya masih terikat sewa. Tunggu sampai pengembalian selesai.')
    }
    t.phase='disepakati'
  }else if(action==='batal'||action==='ditolak'){
    check(['diminta','ditawarkan','disepakati'].includes(phase)&&text)
    check(action==='batal'?!selling||phase==='disepakati':selling&&phase!=='disepakati')
    t.phase=action
  }else if(action==='serah'){
    check(selling&&phase==='disepakati'&&text&&f.consent==='1')
    t.phase='diserahkan'
  }else if(action==='terima'){
    check(!selling&&phase==='diserahkan'&&f.consent==='1')
    if(t.mode==='asli'){
      art.status='terjual'
      for(const p of state.requests)if(p.state==='menunggu'&&p.terms.slots.some(s=>s.id===art.id))cancel(p,'Karya sudah terjual.')
    }
    t.phase='selesai'
  }else check(false)
  if(action!=='pesan')t.revision++
  t.events.push({by:uid,at:new Date().toISOString(),action,text,...summary})
  return {art:t.art,buyer}
}

export function update(state,uid,op,f={}) {
  const {people,items,requests}=state
  const user=people.find(x=>x.id===uid)
  const item=id=>items.find(x=>x.id===+id)
  const mine=p=>p.sender===uid||p.recipient===uid
  const id=+f.id
  const d=today()
  for(const o of items)if(o.exampleDates){
    o.available_from=d
    o.available_to=monthDate(d,12)
  }
  for(const p of requests) if(p.state==='menunggu'&&p.date_from<d) cancel(p,'Tanggal mulai terlewat.')
  if(op==='data') return {me:user||null,people,exhibitions:state.exhibitions||[],items:items.filter(o=>o.status!=='arsip'||o.owner===uid).map(o=>reserved(state,o.id)?{...o,status:'dipesan'}:o),
    threads:(state.threads||[]).filter(t=>uid&&(t.buyer===uid||t.seller===uid)),
    today:d,requests:requests.filter(mine),bookings:agenda(state),saved:state.saved[uid]||[],demo:true}
  if(op==='logout')return {uid:0}
  if(op==='demo') {
    check(people.some(x=>x.id===id))
    return {uid:id}
  }
  if(op==='register') {
    check(f.name?.trim()&&f.city?.trim()&&['seniman','kafe','pembeli'].includes(f.role))
    const newId=1+people.reduce((max,x)=>Math.max(max,x.id),0)
    people.push({id:newId,name:f.name.trim(),city:f.city.trim(),role:f.role,contact:'',bio:'',demo:1})
    return {uid:newId}
  }
  check(user,'Pilih peran demo terlebih dahulu.')
  if(op==='trade')return trade(state,user,f)
  if(user.role==='pembeli')check(['save','profile'].includes(op),'Akun pembeli hanya dapat membeli dan mengobrol.')
  if(op==='save'){
    const saved=new Set(state.saved[uid]||[])
    if(+f.value)saved.add(id)
    else saved.delete(id)
    state.saved[uid]=[...saved]
  } else if(op==='profile'){
    check(f.name.trim()&&f.city.trim(),'Nama dan kota perlu diisi.')
    Object.assign(user,{name:f.name.trim(),city:f.city.trim(),bio:f.bio||''})
    items.filter(o=>o.owner===uid).forEach(o=>o.name=user.name)
  } else if(op==='listing'||op==='status') {
    const old=item(id)
    if(id)check(old?.owner===uid)
    if(id)check(!reserved(state,id),'Selesaikan pesanan pembeli sebelum mengubah karya.')
    const active=requests.filter(p=>['menunggu','diterima'].includes(p.state)&&(p.room===id||p.terms.slots.some(s=>s.id===id)))
    check(!active.some(p=>p.state==='diterima'||op==='listing'),'Selesaikan pengajuan atau sewa sebelum mengubah data ini.')
    if(op==='status'){
      check(old&&['tersedia','terjual','arsip'].includes(f.status))
      old.status=f.status
      if(f.status!=='tersedia')active.forEach(p=>cancel(p,'Karya atau ruang tidak tersedia.'))
    } else {
      const tags=[...new Set(f.tags.split(',').map(s=>s.trim()).filter(Boolean))]
      check(tags.length>=1&&tags.length<=10,'Masukkan 1–10 tag.')
      check(f.start<=f.end&&f.end>=d,'Periode tidak sesuai.')
      const photo=f.photo||old?.photo
      check(photo,'Pilih gambar terlebih dahulu.')
      const o={id:id||state.newListing||1+items.reduce((max,x)=>Math.max(max,x.id),0),owner:uid,name:user.name,kind:user.role==='kafe'?'ruang':'karya',
        title:f.title,category:f.category,city:f.city,w:+f.w,h:+f.h,description:f.description||'',
        tags,price:+f.price||0,commission:+f.commission||0,rent:+f.rent,area:f.area?JSON.parse(f.area):null,
        status:old?.status||'tersedia',photo,available_from:f.start,available_to:f.end,demo:user.demo,exampleDates:false}
      if(old)Object.assign(old,o)
      else items.unshift(o)
      return {id:o.id}
    }
  } else {
    const p=requests.find(x=>x.id===id)
    if(op!=='propose')check(p&&mine(p)&&p.revision===+f.revision,'Muat ulang untuk melihat versi terakhir.')
    if(op==='propose'||op==='counter'){
      const art=item(f.art),room=item(f.room)
      if(op==='counter')check(p.recipient===uid&&p.state==='menunggu'&&p.art===art.id&&p.room===room.id)
      else check(!requests.some(x=>x.art===art.id&&x.room===room.id&&x.state==='menunggu'),'Tawaran sudah ada. Lihat pengajuan di Studio.')
      const terms=makeTerms(f,art,room,state,uid)
      validate(terms,room,state)
      const offer=op==='counter'?p:{id:state.newProposal||requests.length+1,events:[],state:'menunggu',stage:'menunggu',current_slot:0,revision:0}
      Object.assign(offer,{terms,sender:uid,recipient:uid===art.owner?room.owner:art.owner,art:art.id,room:room.id,
        date_from:terms.start,date_to:terms.end,commission:terms.commission,price:art.price,note:terms.note})
      offer.revision++
      log(offer,uid,op==='counter'?'revisi':'diajukan',terms.note,{terms})
      if(op==='propose')requests.unshift(offer)
      return {id:offer.id}
    }
    if(op==='respond'){
      check(p.state==='menunggu'&&(p.sender===uid?f.state==='dibatalkan':['diterima','ditolak'].includes(f.state)))
      if(f.state==='diterima'){
        check(f.consent==='1')
        validate(p.terms,item(p.room),state)
        for(const other of requests){
          if(other===p||other.state!=='menunggu')continue
          const clash=p.terms.slots.some(a=>other.terms.slots.some(b=>
            (p.room===other.room||a.id===b.id)&&a.from<=b.to&&a.to>=b.from))
          if(clash)cancel(other,'Jadwal bertabrakan dengan sewa lain.')
        }
        p.stage='lokasi'
      }
      p.state=f.state
      log(p,uid,f.state,f.note)
    } else if(op==='progress'){
      const seq=p.current_slot
      advance(p,f,uid)
      if(f.action==='pasang'){
        const room=item(p.room),art=item(p.terms.slots[seq].id)
        state.exhibitions??=[]
        state.exhibitions.unshift({art:art.id,room:room.id,venue:room.name,city:room.city,category:room.category,
          title:art.title,artist:art.name,installed:d,removed:null})
      }
      if(f.action==='kembali'){
        const row=state.exhibitions?.find(x=>!x.removed&&x.room===p.room&&x.art===p.terms.slots[seq].id)
        if(row)row.removed=d
      }
    }
    else throw Error('Tindakan tidak dikenali.')
    p.revision++
  }
  return {ok:true}
}

async function readPhoto(file) {
  if(!file?.size)return null
  check(file.size<=6291456&&['image/png','image/jpeg','image/webp'].includes(file.type),'Gunakan JPEG, PNG atau WebP hingga 6 MB.')
  const bitmap=await createImageBitmap(file)
  const canvas=document.createElement('canvas')
  const scale=Math.min(1,1440/Math.max(bitmap.width,bitmap.height))
  canvas.width=Math.max(1,Math.round(bitmap.width*scale))
  canvas.height=Math.max(1,Math.round(bitmap.height*scale))
  const ctx=canvas.getContext('2d')
  ctx.fillStyle='white'
  ctx.fillRect(0,0,canvas.width,canvas.height)
  ctx.drawImage(bitmap,0,0,canvas.width,canvas.height)
  bitmap.close()
  return canvas.toDataURL('image/jpeg',.84)
}

export async function request(op,fields) {
  const [seed,db]=await openCatalog()
  const f=fields instanceof FormData?Object.fromEntries(fields):{...fields}
  if(f.photo) f.photo=await readPhoto(f.photo)
  const uid=Number(sessionStorage.getItem('musea-actor'))||0
  const create=()=>({...structuredClone(seed),requests:[],saved:{}})
  function run(state) {
    if(!state){
      state=create()
      for(const o of state.items)o.exampleDates=true
    } else mergeGallery(state,seed)
    return {result:update(state,uid,op,f),state}
  }
  let result
  if(!db){
    const out=run(memory&&structuredClone(memory))
    memory=out.state
    result=out.result
  } else {
    result=await new Promise((resolve,reject)=>{
      const tx=db.transaction('sessions',op==='data'?'readonly':'readwrite')
      const store=tx.objectStore('sessions')
      const req=store.get('classroom')
      let out
      req.onsuccess=()=>{
        try{
          out=run(req.result)
          if(op!=='data')store.put(out.state,'classroom')
        }catch(e){reject(e);tx.abort()}
      }
      tx.oncomplete=()=>resolve(out.result)
      tx.onabort=()=>reject(Error('Data tidak dapat disimpan. Periksa kapasitas penyimpanan browser.'))
    })
  }
  if(result.uid!==undefined)sessionStorage.setItem('musea-actor',String(result.uid))
  return result
}
