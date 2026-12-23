import {update} from '../demo/demo.js'
import {ensure,validate} from './validate.mjs'

const one=async(c,sql,params)=>(await c.query(sql,params)).rows[0]
export async function countAttempts(c,key){
  const period=Math.floor(Date.now()/900000)
  await c.query('delete from musea.auth_limits where period<$1',[period-1])
  const row=await one(c,`insert into musea.auth_limits(network,period,attempts) values($1,$2,1)
    on conflict(network,period) do update set attempts=musea.auth_limits.attempts+1 returning attempts`,[key,period])
  return row.attempts
}

export async function createProfile(c,user){
  const prior=await one(c,'select id from musea.profiles where auth_id=$1',[user.id])
  if(prior)return prior.id
  const p=validate('onboard',user.user_metadata||{})
  const row=await one(c,`insert into musea.profiles(auth_id,name,city,role,contact)
    values($1,$2,$3,$4,$5) returning id`,[user.id,p.name,p.city,p.role,p.contact])
  return row.id
}

// Read public catalog and projections only. Private event histories stay scoped to partners.
async function snapshot(c,uid,writing){
  const people=(await c.query('select id,name,city,role,bio,contact,sample::int as demo from musea.profiles order by id')).rows
  const items=(await c.query('select details from musea.listings order by created_at desc,id desc')).rows.map(x=>x.details)
  const saved=uid?(await c.query('select listing from musea.bookmarks where profile=$1',[uid])).rows.map(x=>x.listing):[]
  const requests=(await c.query(`select details from musea.rentals
    where (sender=$1 or recipient=$1) or ($2 and state in ('menunggu','diterima')) order by id desc`,[uid,writing])).rows.map(x=>x.details)
  const exhibitions=(await c.query(`select entry from musea.sample_history union all
    select to_jsonb(h) - 'rental' - 'slot' from musea.exhibitions h`)).rows.map(x=>x.entry)
  // Other orders only expose availability. Do not hydrate their terms, participants or chat.
  const threads=uid?(await c.query('select details from musea.threads where buyer=$1 or seller=$1 order by updated_at desc',[uid])).rows.map(x=>x.details):[]
  const holds=(await c.query("select art from musea.threads where held")).rows.map(x=>x.art)
  return {people,items,saved:{[uid]:saved},requests,exhibitions,threads,holds}
}

export async function catalog(c,authId){
  const me=authId&&await one(c,'select id from musea.profiles where auth_id=$1',[authId])
  const uid=me?.id||0
  const state=await snapshot(c,uid,false)
  const data=update(state,uid,'data')
  const published=new Set(data.items.map(x=>x.owner))
  data.people=data.people.filter(p=>published.has(p.id)||uid===p.id||data.requests.some(r=>[r.recipient,r.sender].includes(p.id)))
  data.bookings=(await c.query(`select (s->>'id')::int art,r.room,s->>'from' date_from,s->>'to' date_to,
    (r.details->>'stage'='kembali' and (r.details->>'current_slot')::int=i-1)::int displayed
    from musea.rentals r, jsonb_array_elements(r.details->'terms'->'slots') with ordinality as slots(s,i)
    where state='diterima'`)).rows
  return {...data,demo:false,cloud:true}
}

async function saveRental(c,p){
  await c.query(`insert into musea.rentals(id,sender,recipient,art,room,state,revision,details)
    values($1,$2,$3,$4,$5,$6,$7,$8)
    on conflict(id) do update set sender=excluded.sender,recipient=excluded.recipient,state=excluded.state,
      revision=excluded.revision,details=excluded.details,updated_at=now()`,
    [p.id,p.sender,p.recipient,p.art,p.room,p.state,p.revision,JSON.stringify(p)])
}

export async function change(c,authId,op,input,photo=null){
  ensure(authId,'Masuk untuk melanjutkan.',401)
  const user=await one(c,'select id,role from musea.profiles where auth_id=$1',[authId])
  ensure(user,'Silakan masuk lagi.',401)
  ensure(['listing','status','profile','save','propose','counter','progress','respond','trade'].includes(op),'Perintah tidak tersedia.',400)
  const f=validate(op,input,user.role)
  const uid=user.id
  const state=await snapshot(c,uid,true)
  const listing=id=>state.items.find(o=>o.id===Number(id))
  const previous=new Map(state.requests.map(p=>[p.id,p.revision]))
  if(op==='trade'){
    const art=listing(f.art)
    ensure(art&&art.kind==='karya'&&!art.demo,'Gunakan mode demo untuk menghubungi seniman ini.')
  }
  if(op==='save'){
    ensure(listing(f.id)&&listing(f.id).status!=='arsip','Entri tidak tersedia.')
    await c.query(f.value==='1'?'insert into musea.bookmarks(profile,listing) values($1,$2) on conflict do nothing':
      'delete from musea.bookmarks where profile=$1 and listing=$2',[uid,f.id])
    return {ok:true}
  }
  if(op==='profile'){
    await c.query('update musea.profiles set name=$2,city=$3,bio=$4,contact=$5 where id=$1',[uid,f.name,f.city,f.bio,f.contact])
    await c.query("update musea.listings set details=jsonb_set(details,'{name}',to_jsonb($2::text)) where owner=$1",[uid,f.name])
    return {ok:true}
  }
  if(op==='listing'&&!Number(f.id)){
    state.newListing=(await one(c,"select nextval(pg_get_serial_sequence('musea.listings','id'))::int as id")).id
  }
  if(op==='propose'||op==='counter'){
    const a=listing(f.art),r=listing(f.room)
    ensure(a&&r&&!a.demo&&!r.demo,'Gunakan mode demo untuk mencoba koleksi ini.')
    ensure(a.kind==='karya'&&r.kind==='ruang'&&[a.owner,r.owner].includes(uid),'Pilih milikmu sendiri.')
    if(op==='propose')state.newProposal=(await one(c,"select nextval(pg_get_serial_sequence('musea.rentals','id'))::int as id")).id
  }
  if(photo)f.photo=photo
  // The same state machine runs in the classroom demo. Here only server data sets identity, price and revision.
  const result=update(state,uid,op,f)
  if(op==='trade'){
    const t=state.threads.find(row=>row.art===+f.art&&row.buyer===+f.buyer)
    const held=t.mode==='asli'&&['disepakati','diserahkan'].includes(t.phase)
    await c.query(`insert into musea.threads(art,buyer,seller,held,details) values($1,$2,$3,$4,$5)
      on conflict (art,buyer) do update set held=excluded.held,details=excluded.details,updated_at=now()`,
      [t.art,t.buyer,t.seller,held,JSON.stringify(t)])
    if(f.action==='terima'&&t.mode==='asli'){
      const art=listing(f.art)
      await c.query('update musea.listings set status=$2,details=$3 where id=$1',[art.id,art.status,JSON.stringify(art)])
    }
  }
  if(op==='listing'||op==='status'){
    const o=listing(result.id||f.id)
    ensure(o.owner===uid&&!o.demo)
    await c.query(`insert into musea.listings(id,owner,kind,status,details) values($1,$2,$3,$4,$5)
      on conflict(id) do update set status=excluded.status,details=excluded.details where musea.listings.owner=excluded.owner`,
      [o.id,uid,o.kind,o.status,JSON.stringify(o)])
  }
  for(const p of state.requests)if(previous.get(p.id)!==p.revision)await saveRental(c,p)
  if(op==='progress'){
    const p=state.requests.find(x=>x.id===+f.id),slot=p.current_slot
    if(f.action==='pasang'){
      const h=state.exhibitions[0]
      await c.query(`insert into musea.exhibitions(rental,slot,art,room,venue,city,category,title,artist,installed)
        values($1,$2,$3,$4,$5,$6,$7,$8,$9,$10)`,[p.id,slot,h.art,h.room,h.venue,h.city,h.category,h.title,h.artist,h.installed])
    }
    if(f.action==='kembali'){
      await c.query("update musea.exhibitions set removed=(now() at time zone 'Asia/Jakarta')::date where rental=$1 and slot=$2",[p.id,slot])
    }
  }
  return result
}

export async function canViewPhoto(c,key,authId){
  const url='/api/musea?media='+key
  if(key.startsWith('gallery/'))return !!await one(c,`select 1 from musea.listings l join musea.profiles p on p.id=l.owner
      where details->>'photo'=$1 and (status<>'arsip' or p.auth_id=$2) limit 1`,[url,authId])
  if(!authId)return false
  return !!await one(c,`select 1 from musea.rentals r join musea.profiles p on p.id in (r.recipient,r.sender)
    where p.auth_id=$1 and r.details->'events' @> $2::jsonb limit 1`,[authId,JSON.stringify([{image:url}])])
}
