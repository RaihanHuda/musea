import {PGlite} from '@electric-sql/pglite'
import assert from 'node:assert/strict'
import {readFileSync} from 'node:fs'
import {seedCatalog} from '../cloud/seed.mjs'
import {validate} from '../cloud/validate.mjs'
import {countAttempts,createProfile,catalog,change,canViewPhoto} from '../cloud/service.mjs'
const db=new PGlite()
const ids=['11111111','22222222','33333333'].map(x=>x+'-1000-4000-8000-000000000000')
const [artist,venue,third]=ids
try{
  await db.exec('create schema auth;create table auth.users(id uuid primary key);')
  await db.exec(readFileSync('cloud/schema.sql','utf8'))
  assert.equal(await countAttempts(db,'one'),1)
  assert.equal(await countAttempts(db,'one'),2)
  assert.equal(await countAttempts(db,'two'),1)
  const account={password:'example-pass-1977',role:'seniman',name:'Nala',city:'Malang'}
  assert.throws(()=>validate('register',{...account,email:'test@example.com'}))
  assert.throws(()=>validate('register',{...account,username:'name@host.io'}))
  const checked=validate('register',{...account,username:'Ree_01',email:'test@example.com',app_metadata:{}})
  assert.equal(checked.username,'ree_01')
  assert.ok(!checked.email&&!checked.app_metadata)
  const seed=JSON.parse(readFileSync('dist/fixtures.json','utf8'))
  await seedCatalog(db,seed)
  await seedCatalog(db,seed)
  const page=async(id=null)=>catalog(db,id)
  assert.equal((await page()).items.length,28)
  for(const [i,id] of ids.entries()){
    await db.query('insert into auth.users values($1)',[id])
    await createProfile(db,{id,user_metadata:{role:i===1?'kafe':'seniman',name:'Profil '+i,city:'Bali'}})
  }
  const act=async(uid,op,input,photo=null)=>change(db,uid,op,Object.fromEntries(Object.entries(input).map(([k,v])=>[k,String(v)])),photo)
  const d=(await page()).today
  const image='/api/musea?media=gallery/test.webp'
  const info={id:0,title:'On test',category:'Minyak',price:3100,rent:50000,w:75,h:75,city:'Denpasar',tags:'Merah, Biru',start:d,end:'2031-01-01'}
  const {id:art}=await act(artist,'listing',info,image)
  const {id:room}=await act(venue,'listing',{...info,category:'Hotel',area:'[0.5,0.5,0.3]',commission:'10'},image)
  assert.ok(art>=200001)
  await assert.rejects(act(venue,'status',{id:art,status:'arsip'}))
  await assert.rejects(act(venue,'demo',{id:1}))
  await assert.rejects(act(third,'profile',{name:'',city:'T'}))
  const f={art,room,start:d,months:1,rotate:0,commission:10,rate:350000,shipping:25000,payer:'kafe',installer:'kafe',delivery:'kurir',care:'Rapikan',consent:'1'}
  await assert.rejects(act(third,'propose',f))
  await assert.rejects(act(venue,'propose',{...f,art:1}))
  const {id}=await act(artist,'propose',f)
  assert.equal((await page(venue)).requests[0].id,id)
  await assert.rejects(act(third,'respond',{id,revision:1,state:'diterima',consent:'1'}))
  await act(venue,'respond',{id,revision:1,state:'diterima',consent:'1'})
  await assert.rejects(act(artist,'propose',f))
  const proof='/api/musea?media=proof/test.webp'
  let revision=2
  const progress=async(who,action)=>act(who,'progress',{id,action,revision:revision++,note:'PRIVATE NOTE'},action==='kirim'?proof:null)
  for(const [who,action] of [[venue,'lokasi'],[artist,'tujuan'],[venue,'bayar'],[artist,'lunas'],[artist,'kirim'],[venue,'terima']])await progress(who,action)
  assert.equal((await page()).exhibitions.filter(x=>x.art===art).length,0)
  await progress(venue,'pasang')
  const pub=await page()
  assert.equal(pub.exhibitions.find(x=>x.art===art).venue,'Profil 1')
  assert.equal(pub.bookings.find(x=>x.art===art).displayed,1)
  assert.ok(!JSON.stringify(pub).includes('PRIVATE NOTE'))
  assert.ok(!JSON.stringify(await page(third)).includes('proof/test'))
  assert.equal(await canViewPhoto(db,'proof/test.webp',third),false)
  assert.equal(await canViewPhoto(db,'proof/test.webp',venue),true)
  assert.equal(await canViewPhoto(db,'gallery/test.webp',null),true)
  await progress(venue,'kembali')
  await progress(artist,'pulang')
  assert.equal((await page()).exhibitions.find(x=>x.art===art).removed,d)
  assert.equal((await page()).bookings.length,0)
  // Two separate walls in the same hotel may be used simultaneously, each with its own work.
  const {id:dining}=await act(venue,'listing',{...info,title:'Ruang makan',category:'Hotel',area:'[0.5,0.5,0.3]',commission:'10'},image)
  const {id:another}=await act(artist,'listing',{...info,title:'Karya kedua'},image)
  const {id:first}=await act(venue,'propose',f)
  await act(artist,'respond',{id:first,revision:1,state:'diterima',consent:'1'})
  await assert.rejects(act(venue,'propose',{...f,room:dining}))
  await assert.rejects(act(venue,'propose',{...f,art:another}))
  const {id:second}=await act(venue,'propose',{...f,art:another,room:dining})
  await act(artist,'respond',{id:second,revision:1,state:'diterima',consent:'1'})
  assert.deepEqual((await page()).bookings.map(b=>b.room).sort(),[room,dining])
  assert.equal((await page()).exhibitions.filter(s=>!s.sample).length,1)
  console.log('OK · two hotel walls, independent bookings, double booking prevention')
  console.log('OK · PostgreSQL: two accounts, ownership, booking conflicts, proof privacy, history after return')
}finally{await db.close()}
