// Dates are ISO local dates. Bookings include both days.
export function normal(s) {
  return s.toLowerCase().normalize('NFD').replace(/[\u0300-\u036f]/g, '').trim()
}
const aliases = {blue:'biru',green:'hijau',abstract:'abstrak',nature:'alam',landscape:'lanskap',warm:'hangat',minimalist:'minimalis',ocean:'laut',portrait:'potret',white:'putih',red:'merah',calm:'tenang',yellow:'kuning',black:'hitam',orange:'jingga'}
export function tag(t) {
  const key = normal(t)
  return Object.hasOwn(aliases, key) ? aliases[key] : key
}
export function searchText(s) {
  return normal(s).split(/[\s,#]+/).filter(Boolean).map(tag)
}
const dayAfter = (day,n)=>new Date(Date.parse(day)+n*86400000).toISOString().slice(0,10)

export function monthDate(start,months,offset=0) {
  const [year,month,day]=start.split('-').map(Number)
  const last=new Date(Date.UTC(year,month-1+months+1,0)).getUTCDate()
  return new Date(Date.UTC(year,month-1+months,Math.min(day,last)+offset)).toISOString().slice(0,10)
}
export function pair(art,room,data) {
  const fits=art.w<=room.w && art.h<=room.h
  const start=[art.available_from,room.available_from,data.today].sort().at(-1)
  const end=[art.available_to,room.available_to].sort()[0]
  let free=start<=end?[[start,end]]:[]
  for(const b of data.bookings) {
    if(b.art!==art.id && b.room!==room.id)continue
    free=free.flatMap(([a,z])=>{
      if(b.date_from>z || b.date_to<a)return [[a,z]]
      const parts=[]
      if(a<b.date_from)parts.push([a,dayAfter(b.date_from,-1)])
      if(z>b.date_to)parts.push([dayAfter(b.date_to,1),z])
      return parts
    })
  }
  const wanted=[...new Set(room.tags.map(tag))]
  const common=wanted.filter(t=>art.tags.map(tag).includes(t))
  const local=normal(art.city)===normal(room.city)
  const score=Math.round(80*common.length/Math.max(1,wanted.length)+(local?20:0))
  const firstMonth=free.find(([s,e])=>monthDate(s,1,-1)<=e)
  const reason=art.status!=='tersedia'||room.status!=='tersedia'?'Karya atau ruang tidak tersedia':
    !fits?'Karya terlalu besar untuk area ini':!firstMonth?'Belum ada satu bulan penuh yang tersedia':''
  return {score,reason,free,firstMonth,fits,common,local}
}
export function matches(item,data){
  return data.items.filter(other=>other.kind!==item.kind).map(other=>{
    const [a,b]=item.kind==='karya'?[item,other]:[other,item]
    return {other,...pair(a,b,data)}
  }).filter(m=>!m.reason).sort((a,b)=>b.score-a.score||a.other.id-b.other.id)
}
