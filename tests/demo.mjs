// Run after "node demo/build.mjs".
import {readFile} from 'node:fs/promises'
import assert from 'node:assert/strict'
import {update} from '../dist/demo.js'
import {rentalCalendar,rentalProgress,rentals} from '../dist/rental.js'

const seed=JSON.parse(await readFile(new URL('../dist/fixtures.json',import.meta.url),'utf8'))
assert.equal(seed.people.length,16)
assert.equal(seed.items.length,28)
const rooms=seed.items.filter(o=>o.kind==='ruang')
assert.equal(rooms.length,12)
assert.equal(new Set(rooms.map(o=>o.category)).size,8)
assert.deepEqual(rooms.filter(o=>o.category==='Hotel').map(o=>o.name).sort(),['Hotel Niskala','Hotel Tanjung'])
assert.equal(seed.exhibitions.length,21)
assert.ok(seed.items.filter(o=>o.kind==='karya').every(a=>seed.exhibitions.some(h=>h.art===a.id)))
assert.deepEqual(seed.exhibitions.filter(s=>s.art===7).map(s=>s.venue),['Hotel Niskala','Kopi Sela','Meja Merah'])
assert.ok(!/password|@example|token|email|api\.php/.test(JSON.stringify(seed)))
const state={...seed,saved:{},requests:[]}
for(const item of state.items)item.exampleDates=true
const handle=(uid,op='data',args={})=>update(state,uid,op,args)
const d=handle(0)
assert.equal(d.me,null)
assert.equal(handle(0,'demo',{id:5}).uid,5)
const offer={art:7,room:8,start:d.today,months:'2',rotate:'1',piece1:'6',commission:'10',rate:'225000',shipping:'50000',payer:'kafe',installer:'kafe',delivery:'kurir',care:'Terbungkus',consent:'1'}
const {id}=handle(5,'propose',offer)
assert.equal(handle(1).requests[0].terms.rent,450000)
assert.equal(handle(2).requests.length,0)
handle(1,'counter',{...offer,id,rate:'250000',revision:1})
const page=()=>rentals({data:handle(5),me:handle(5).me,person:i=>seed.people.find(p=>p.id===i),
  esc:x=>String(x??''),img:()=>'',btn:(_,label)=>label,icon:()=>'',contactLink:()=>'',range:(a,b)=>a+' '+b}).page(id)
assert.match(page(),/<del>Rp225.000<\/del> <strong>Rp250.000<\/strong>/)
assert.equal(handle(5).requests[0].terms.transport,100000)
handle(5,'respond',{id,revision:2,state:'diterima',consent:'1'})
assert.equal(handle(5).requests[0].terms.rent,500000)
assert.equal(handle(0).bookings.length,2)
const proposal=handle(5).requests[0],calendar=rentalCalendar(proposal)
assert.equal(calendar.match(/BEGIN:VEVENT/g).length,2)
assert.ok(calendar.includes('DTEND;VALUE=DATE:'+proposal.terms.slots[1].from.replaceAll('-','')))
assert.ok(!calendar.includes(proposal.terms.care))
const malicious=structuredClone(proposal)
malicious.terms.cafeName='Kafe, Senja; '+ '雨'.repeat(40)+'\r\nATTENDEE:test'
const folded=rentalCalendar(malicious)
assert.ok(folded.includes('LOCATION:Kafe\\, Senja\\; '))
assert.ok(!folded.includes('\nATTENDEE:'))
assert.ok(folded.split('\r\n').every(line=>Buffer.byteLength(line)<=75))
let revision=3
const move=(uid,action)=>{
  const progress=rentalProgress(handle(5).requests[0])
  assert.equal(progress.total,14)
  assert.equal(progress.done,revision-3)
  assert.deepEqual(progress.current[progress.index].filter((_,i)=>i!==1),[action,uid])
  assert.ok(page().includes('Langkah '+(revision-2)+' dari 14'))
  handle(uid,'progress',{id,revision:revision++,action,note:'Simulasi'})
}
move(5,'lokasi')
move(1,'tujuan')
move(5,'bayar')
move(1,'lunas')
for(let i=0;i<2;i++){
  move(1,'kirim')
  move(5,'terima')
  assert.equal(handle(0).exhibitions.filter(h=>!h.sample).length,i)
  move(5,'pasang')
  const display=handle(0).exhibitions.find(h=>!h.removed)
  assert.equal(display.art,proposal.terms.slots[i].id)
  assert.equal(display.room,proposal.room)
  assert.equal(handle(0).bookings[i].displayed,1)
  move(5,'kembali')
  assert.equal(display.removed,d.today)
  move(1,'pulang')
}
assert.equal(handle(1).requests[0].state,'selesai')
assert.equal(handle(0).bookings.length,0)
const account=handle(0,'register',{role:'seniman',name:'Studio',city:'Bogor'})
assert.equal(handle(account.uid).me.name,'Studio')
console.log('OK · demo roles, schedule, offer, counteroffer, total, approval, two artwork handovers and local profile')
const {mergeGallery}=await import('../dist/demo.js')
const legacy={people:seed.people,items:[{id:12,title:'Unggahan saya'},...seed.items.filter(x=>x.id<=11)]}
mergeGallery(legacy,seed)
mergeGallery(legacy,seed)
assert.equal(legacy.items.length,29)
assert.equal(legacy.items.find(x=>x.id===12).title,'Unggahan saya')
assert.equal(new Set(seed.items.map(x=>x.photo)).size,28)
for(const o of seed.items)await readFile(new URL('../dist/'+o.photo,import.meta.url))
console.log('OK · 16 artworks, 12 venues and existing browser uploads')
