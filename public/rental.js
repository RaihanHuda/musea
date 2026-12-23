import {pair,monthDate} from './match.js'

const methods = [
  ['antar','Seniman antar dan jemput'],
  ['ambil','Pemilik tempat mengambil dan mengembalikan'],
  ['kurir','Kurir dua arah']
]
const roles = [['kafe','Pemilik tempat'],['seniman','Seniman']]
const role = v=>v==='kafe'?'Pemilik tempat':'Seniman'
const amount = n=>'Rp'+Number(n).toLocaleString('id-ID')
const transfer = 'Pemilik tempat membayar sewa penuh langsung ke seniman sebelum karya pertama diserahkan. Ongkir dibayar terpisah oleh penanggungnya.'
const titles = {
  diajukan:'Tawaran dikirim',revisi:'Tawaran baru',diterima:'Disepakati',ditolak:'Ditolak',dibatalkan:'Dibatalkan',
  lokasi:'Titik serah di lokasi',tujuan:'Titik pengembalian',bayar:'Pembayaran dilaporkan',lunas:'Dana diterima',
  kirim:'Karya diserahkan',terima:'Karya diterima pemilik tempat',pasang:'Terpasang',kembali:'Dikirim kembali',pulang:'Diterima seniman',
  kendala:'Kendala dilaporkan',pulih:'Kendala selesai',mintabatal:'Pembatalan diajukan',setujubatal:'Pembatalan disetujui',lanjut:'Sewa dilanjutkan'
}

export {monthDate} from './match.js'
export function totals(rate,months,shipping,cycles,payer) {
  const rent=rate*months,transport=shipping*cycles
  return {rent,transport,pay:rent+(payer==='kafe'?transport:0),earn:rent-(payer==='seniman'?transport:0)}
}

// Export all-day periods. Calendar end dates are exclusive.
export function rentalCalendar(p){
  const clean=value=>String(value).replace(/\\/g,'\\\\').replace(/\r\n?|\n/g,'\\n').replace(/[,;]/g,c=>'\\'+c)
  const date=s=>s.replaceAll('-','')
  const stamp=new Date().toISOString().slice(0,19).replace(/[-:]/g,'')+'Z'
  const lines=['BEGIN:VCALENDAR','VERSION:2.0','PRODID:-//Musea//Sewa Karya//ID','CALSCALE:GREGORIAN']
  const t=p.terms
  for(const s of t.slots){
    const end=new Date(Date.parse(s.to)+86400000).toISOString().slice(0,10)
    lines.push('BEGIN:VEVENT','UID:musea-'+p.id+'-'+s.id+'-'+date(s.from)+'@musea.invalid','DTSTAMP:'+stamp,
      'DTSTART;VALUE=DATE:'+date(s.from),'DTEND;VALUE=DATE:'+date(end),
      'SUMMARY:Musea · '+clean(s.title),'LOCATION:'+clean(t.cafeName),
      'DESCRIPTION:'+clean('Karya '+t.artistName+'. Hari terakhir pajang '+s.to+'. Periksa pengembalian di Studio.'),
      'TRANSP:TRANSPARENT','END:VEVENT')
  }
  lines.push('END:VCALENDAR')
  const encoder=new TextEncoder()
  return lines.map(line=>{
    let result='',size=0
    for(const ch of line){
      const n=encoder.encode(ch).length
      if(size+n>75){result+='\r\n ';size=1}
      result+=ch;size+=n
    }
    return result
  }).join('\r\n')+'\r\n'
}

export function rentalProgress(p){
  const t=p.terms
  const steps=[
    ['lokasi','Titik serah',t.cafe],['tujuan','Alamat kembali',t.artist],
    ['bayar','Pembayaran',t.cafe],['lunas','Dana diterima',t.artist]
  ]
  const repeating=[
    ['kirim','Penyerahan',t.artist],['terima','Pemeriksaan',t.cafe],
    ['pasang','Pemasangan',t.installer==='kafe'?t.cafe:t.artist],
    ['kembali','Pengembalian',t.cafe],['pulang','Penerimaan akhir',t.artist]
  ]
  const current=p.current_slot?repeating:steps.concat(repeating)
  const index=current.findIndex(([key])=>key===p.stage)
  const done=p.current_slot?steps.length+p.current_slot*repeating.length+index:index
  const total=steps.length+repeating.length*t.slots.length
  return {current,index,done,total}
}

export function rentals({$,main,dialog,esc,range,img,btn,select,modal,icon,item,person,data,me,blank,contactLink}) {
  const find=id=>data.requests.find(p=>p.id===Number(id))
  const hidden=(name,value)=>`<input type="hidden" name="${name}" value="${esc(value)}">`
  const identity=p=>hidden('id',p.id)+hidden('revision',p.revision)
  const check=label=>`<label class="check consent"><input name="consent" type="checkbox" value="1" required> ${label}</label>`
  const heading=(a,r)=>`<div class="mini">${img(a)}<div><strong>${esc(a.title)}</strong><p>${esc(a.name)} · ${esc(r.name)}</p><p>${esc(r.title)} · ${r.w} × ${r.h} cm</p></div></div>`
  const rows=list=>`<dl class="costs">${list.map(([l,v])=>`<div><dt>${l}</dt><dd>${esc(v)}</dd></div>`).join('')}</dl>`
  const expenses=t=>{
    const n=t.slots.length, {rent,transport,pay,earn}=totals(t.rate,t.months,t.shipping,n,t.payer)
    return rows([
      ['Sewa · '+t.months+' × '+amount(t.rate),amount(rent)],
      ['Ongkir PP · '+n+' karya, dibayar '+role(t.payer).toLowerCase(),amount(transport)],
      ['Total biaya penyewa',amount(pay)],
      ['Seniman setelah ongkir',amount(earn)]
    ])
  }
  function proposal(ids,prior=null) {
    const [a,r]=ids.split('-').map(item)
    if(!me||!a||!r||!((me.role==='kafe'&&me.id===r.owner)||(me.role==='seniman'&&me.id===a.owner))||(data.cloud&&(a.demo||r.demo)))
      return modal('Ajukan sewa','<p>Pilih karya atau ruang pamer milikmu untuk melanjutkan.</p>')
    const match=pair(a,r,data)
    if(match.reason)return modal('Jadwal tidak tersedia',`<p>${esc(match.reason)}</p>`)
    const t=prior?.terms
    const start=t?.start||match.firstMonth[0]
    const collection=data.items.filter(x=>x.owner===a.owner&&x.kind==='karya'&&x.status==='tersedia'&&x.id!==a.id&&x.w<=r.w&&x.h<=r.h)
    const rate=t?.rate||a.rent
    const number=(label,k,v,max,min=0)=>`<label>${label}<input type="number" name="${k}" value="${v}" min="${min}" max="${max}" required></label>`
    modal(prior?'Tawar ulang':'Ajukan sewa',`<form data-form="${prior?'counter':'propose'}" class="stack leaseForm">
      ${hidden('art',a.id)}${hidden('room',r.id)}${prior?identity(prior):''}
      ${heading(a,r)}
      <section><h3>Jadwal pajang</h3>
      <small>Karya pertama tersedia pada ${match.free.map(p=>range(...p)).join(' / ')}.</small>
      <div class="fields"><label>Mulai sewa<input type="date" name="start" min="${data.today}" max="${r.available_to}" value="${start}" required></label>
      <label>Durasi${select('months',Array.from({length:12},(_,i)=>[i+1,(i+1)+' bulan']),t?.months||1,'Durasi')}</label></div>
      <label id="rotation">Pilihan karya${select('rotate',[[0,'Karya yang sama sampai selesai'],[1,'Ganti karya tiap bulan']],t?.slots.length>1?1:0,'Rotasi karya')}</label>
      <div id="schedule"></div></section>
      <section><h3>Biaya dan pengiriman</h3>
      <small>Tarif seniman ${amount(a.rent)}/bulan. Anggaran tempat ${amount(r.rent)}/bulan. Tarif bulanan tetap sama saat lukisan diganti.</small>
      <div class="fields">${number('Sewa per bulan (Rp)','rate',rate,999999999,1)}${number('Komisi tempat jika terjual (%)','commission',t?.commission??r.commission,100)}</div>
      <label>Pengiriman pulang-pergi${select('delivery',methods,t?.delivery||'antar','Pengiriman')}</label>
      <div class="fields">${number('Ongkir PP per karya (Rp)','shipping',t?.shipping??0,99999999)}
      <label>Penanggung ongkir${select('payer',roles,t?.payer||'kafe','Penanggung ongkir')}</label></div>
      <label>Penanggung pemasangan dan pelepasan${select('installer',roles,t?.installer||'kafe','Pemasangan')}</label>
      <div id="calculation" class="summary" aria-live="polite"></div>
      <small>${transfer} Isi 0 jika pengiriman tidak memerlukan biaya. Komisi hanya berlaku jika karya terjual melalui tempat tersebut.</small></section>
      <section><h3>Ketentuan</h3>
      <label>Perawatan dan kerusakan<textarea name="care" required maxlength="500">${esc(t?.care||'Pemilik tempat menjaga karya tetap kering dan aman selama dipajang. Kedua pihak mencatat kondisi saat serah terima. Bila ada kerusakan, hentikan proses dan sepakati biaya perbaikan sebelum melanjutkan.')}</textarea></label>
      <label>Catatan tambahan (opsional)<textarea name="note" maxlength="500" placeholder="Misalnya, pemasangan sebelum pukul 09.00.">${esc(t?.note)}</textarea></label>
      <small>Jika penjualan disepakati, penyerahan kepada pembeli menunggu masa sewa berakhir. Pembatalan sebelum pembayaran perlu persetujuan keduanya. Setelah pembayaran, gunakan Lapor kendala untuk berkoordinasi.</small>
      ${check('Saya menyetujui rincian yang saya kirim. Mitra masih bisa menawar atau menolak.')}</section>
      <button type="submit" class="btn dark">${prior?'Kirim tawaran baru':'Kirim penawaran'}</button>
    </form>`,'wider')
    const form=$('form',dialog),el=form.elements
    const value=k=>el.namedItem(k).value
    const val=k=>Number(value(k))
    const choices=(t?.slots||[]).map(x=>x.id)
    let cycles=1
    function updateCosts(){
      $('#calculation').innerHTML=expenses({rate:val('rate'),months:val('months'),shipping:val('shipping'),payer:value('payer'),slots:{length:cycles}})
    }
    function schedule(){
      const months=val('months'),first=value('start')
      $('#rotation').hidden=months===1
      cycles=val('rotate')?months:1
      const submit=$('[type=submit]',form)
      if(!first){submit.disabled=true;$('#schedule').innerHTML='';return}
      const used=new Set()
      let error=''
      const scheduleRows=Array.from({length:cycles},(_,i)=>{
        const from=monthDate(first,i),to=monthDate(first,cycles>1?i+1:months,-1)
        const works=(i===0?[a]:collection).filter(x=>pair(x,r,data).free.some(([s,e])=>s<=from&&to<=e))
        const chosen=works.find(x=>x.id===choices[i])||works.find(x=>!used.has(x.id))||works[0]
        if(!chosen)error=i?'Rotasi perlu karya lain dari seniman ini yang muat dan tersedia. Pilih durasi lebih pendek atau tanpa rotasi.':'Pilih tanggal atau durasi lain. Periode ini tidak tersedia penuh.'
        else if(used.has(chosen.id))error='Gunakan karya berbeda di setiap periode rotasi.'
        if(chosen)used.add(chosen.id)
        choices[i]=chosen?.id
        return `<div class="cycle">${chosen?img(chosen):''}<div><small>${range(from,to)}</small>${i===0?`<strong>${esc(a.title)}</strong>`:works.length?select('piece'+i,works.map(x=>[x.id,x.title]),chosen?.id,'Karya bulan '+(i+1)):'Tidak tersedia'}</div></div>`
      })
      $('#schedule').innerHTML=scheduleRows.join('')+(error?`<p class="warning">${error}</p>`:'')
      submit.disabled=!!error
      updateCosts()
    }
    form.onchange=e=>{
      const name=e.target.name
      if(name.startsWith('piece'))choices[+name.slice(5)]=+e.target.value
      if(['start','rotate','months'].includes(name)||name.startsWith('piece'))schedule()
      else updateCosts()
    }
    form.oninput=e=>{
      if(['rate','shipping','payer'].includes(e.target.name))updateCosts()
      if(e.target.name!=='consent')el.namedItem('consent').checked=false
    }
    schedule()
  }
  function termsView(t) {
    return `<div class="termsBlock"><h3>${t.slots.length>1?'Jadwal rotasi':'Periode sewa'}</h3>
      ${t.slots.map(s=>`<div class="cycle">${img(s)}<div><small>${range(s.from,s.to)}</small><strong>${esc(s.title)}</strong><small>${s.size}${s.price?' · Harga jual '+amount(s.price)+' · Komisi '+amount(Math.round(s.price*t.commission/100)):''}</small></div></div>`).join('')}
      <h3>Rincian biaya</h3>${expenses(t)}
      <p class="hint">${transfer} Komisi tempat ${t.commission}% hanya jika terjual melalui tempat tersebut. Karya diserahkan ke pembeli setelah sewa berakhir.</p>
      <h3>Serah terima</h3>
      ${rows([['Lokasi',t.wall+' · '+t.city],['Pengiriman',methods.find(x=>x[0]===t.delivery)?.[1]],['Pasang dan lepas',role(t.installer)]])}
      <p>${esc(t.care)}</p>${t.note?`<p><b>Catatan</b><br>${esc(t.note)}</p>`:''}
      <p class="hint">Pembatalan sebelum pembayaran perlu persetujuan kedua pihak. Sesudah pembayaran, catat kendala dan bicarakan penyelesaiannya bersama.</p></div>`
  }
  function step(p){
    const t=p.terms
    const s=t.slots[p.current_slot]
    const byCafe=t.cafe,byArt=t.artist
    if(p.incident)return [p.incident,'Catat penyelesaian','Tuliskan penyelesaian yang sudah disepakati dan kondisi terakhir karya.','pulih']
    if(p.cancel_by)return [p.cancel_by===byCafe?byArt:byCafe,'Tinjau pembatalan','Periksa alasan mitra di riwayat.','batal']
    const handover=t.delivery==='kurir'?'Catat jam penyerahan dan kondisi kemasan. Isikan nama kurir serta nomor resi di kolom berikutnya.':'Jam serah terima, nama penerima dan kondisi karya.'
    return ({
      lokasi:[byCafe,'Isi titik serah di lokasi','Alamat tempat, jam penerimaan dan siapa yang menerima.'],
      tujuan:[byArt,'Isi titik pengembalian','Lokasi pengembalian dan waktu penjemputan. Sampaikan rekening pembayaran secara pribadi ke pemilik tempat.'],
      bayar:[byCafe,'Catat pembayaran','Lakukan pembayaran '+amount(t.rent)+' langsung ke seniman. Catat tanggal, nominal dan referensi singkat.'],
      lunas:[byArt,'Konfirmasi dana diterima','Cek dana masuk '+amount(t.rent)+' di rekeningmu. Catat tanggal dan nominal yang benar-benar diterima.'],
      kirim:[byArt,'Catat penyerahan karya',handover],
      terima:[byCafe,'Konfirmasi penerimaan','Periksa kondisi bingkai dan permukaan. Catat hasil pemeriksaan. Jika rusak, pilih Lapor kendala.'],
      pasang:[t.installer==='kafe'?byCafe:byArt,'Konfirmasi pemasangan','Catat letak, waktu dan kondisi setelah dipasang. Letakkan QR di sisi karya.'],
      kembali:[byCafe,'Catat pengembalian','Akhir periode '+range(s.from,s.to)+'. '+handover],
      pulang:[byArt,'Konfirmasi karya kembali','Periksa karya yang kembali dan tuliskan kondisinya. '+(p.current_slot+1<t.slots.length?'Setelah ini masuk ke pengiriman karya berikutnya.':'Langkah ini menutup sewa.')]
    })[p.stage]
  }
  function stateLabel(p){
    if(p.state==='menunggu')return p.recipient===me.id?'Perlu tanggapan':'Menanti mitra'
    if(p.state!=='diterima')return p.state
    if(p.incident)return 'Ada kendala'
    if(p.cancel_by)return 'Permintaan pembatalan'
    if(p.stage==='kembali')return 'Sedang dipajang'
    return step(p)[1]
  }
  function proposalRow(p){
    const t=p.terms
    return `<article class="record">
      <div class="mini">${img(t.slots[0])}<div><strong>${esc(t.slots[0].title)}${t.slots.length>1?' + '+(t.slots.length-1):''} · ${esc(t.cafeName)}</strong>
      <p>${esc(t.artistName)} · ${range(t.start,t.end)}</p><p>${amount(t.rent)} untuk ${t.months} bulan</p><small class="state">${stateLabel(p)}</small></div></div>
      <a class="btn dark small" href="#/kerja/${p.id}">${p.state==='menunggu'?'Tinjau tawaran':'Lihat rincian'} ${icon('ChevronRight',15)}</a></article>`
  }
  function history(p) {
    const t=p.terms
    const label=id=>id===t.cafe?t.cafeName:id===t.artist?t.artistName:'Musea'
    return `<section class="timeline"><h3>Riwayat kerja sama</h3>${p.events.map(e=>{
      const time=new Date(e.at.replace(' ','T')+'Z').toLocaleString('id-ID',{dateStyle:'medium',timeStyle:'short',timeZone:'Asia/Jakarta'})
      return `<article><strong>${titles[e.action]}${['kirim','terima','pasang','kembali','pulang'].includes(e.action)?' · '+esc(t.slots[e.slot].title):''}</strong>
      <small>${esc(label(e.actor))} · ${time} WIB</small>
      ${e.note?`<p>${esc(e.note)}</p>`:''}
      ${e.tracking?`<p><b>Kurir dan resi</b><br>${esc(e.tracking)}</p>`:''}
      ${e.image?`<a href="${esc(e.image)}" target="_blank" rel="noopener"><img class="proof" loading="lazy" src="${esc(e.image)}" alt="Kondisi karya saat ${esc(titles[e.action])}"></a>`:''}
      ${e.terms?`<details><summary>Lihat tawaran ini</summary>${termsView(e.terms)}</details>`:''}</article>`
    }).join('')}</section>`
  }
  const button=(p,act,label,primary=false)=>btn('lease',label,primary?'btn dark':'btn line small',p.id+'-'+act)
  function changes(p){
    const old=p.events.filter(e=>e.terms).at(-2)?.terms
    if(!old||p.state!=='menunggu')return ''
    const fields=t=>[
      ['Periode',range(t.start,t.end)],['Rotasi',t.slots.map(s=>s.title).join(' → ')],
      ['Sewa per bulan',amount(t.rate)],['Ongkir per karya',amount(t.shipping)],['Ongkir dibayar',role(t.payer)],
      ['Metode kirim',methods.find(x=>x[0]===t.delivery)?.[1]],['Pemasangan',role(t.installer)],
      ['Komisi',t.commission+'%'],['Perawatan',t.care],['Catatan',t.note||'Tanpa catatan'],
      ['Total penyewa',amount(t.rent+(t.payer==='kafe'?t.transport:0))],
      ['Seniman setelah ongkir',amount(t.rent-(t.payer==='seniman'?t.transport:0))]
    ]
    const before=fields(old)
    const diff=fields(p.terms).map(([key,value],i)=>{
      const from=before[i][1]
      return from===value?'':`<div><dt>${key}</dt><dd><del>${esc(from)}</del> <strong>${esc(value)}</strong></dd></div>`
    }).join('')
    return diff?`<section class="changes"><strong>Perubahan dari tawaran sebelumnya</strong><dl>${diff}</dl></section>`:''
  }
  function progressView(p){
    const t=p.terms,{current,index,done,total}=rentalProgress(p)
    const label=actor=>esc(actor===t.artist?t.artistName:t.cafeName)
    const next=current[index+1]
    const later=t.slots[p.current_slot+1]
    const upcoming=next?label(next[2])+' · '+next[1]:later?'Pengiriman '+esc(later.title):'Sewa selesai'
    return `<div class="progressView"><div class="whoNext"><strong>${p.incident||p.cancel_by?'Proses dijeda':current[index][2]===me.id?'Giliranmu':'Giliran '+label(current[index][2])}</strong>
      <small>Langkah ${done+1} dari ${total}</small></div>
      <progress max="${total}" value="${done}" aria-label="Tahap selesai"></progress>
      <details><summary>Urutan untuk karya ini ${icon('ChevronDown',16)}</summary>
      <ol>${current.map(([,name,actor],i)=>`<li ${i===index?'aria-current="step"':''}><span>${i<index?icon('Check',14):i+1}</span>${name}<small>${label(actor)}</small></li>`).join('')}</ol></details>
      ${p.incident||p.cancel_by?'':`<p class="hint">Berikutnya · ${upcoming}</p>`}</div>`
  }
  function panel(p) {
    const t=p.terms
    const respond=(act,label,primary)=>button(p,act,label,primary)
    const who=id=>esc(id===t.artist?t.artistName:t.cafeName)
    if(p.state==='menunggu')return `<div class="stepPanel"><span class="label">Penawaran ${p.revision}</span>
      ${changes(p)}
      ${p.recipient===me.id?`<h3>Tinjau tawaran</h3><p>${who(p.sender)} sudah menyetujui rincian ini. Kamu bisa mengubah syarat sebelum menyetujui sewa.</p>
      ${respond('diterima','Setujui sewa',true)}<div class="row">${respond('counter','Tawar ulang') }${respond('ditolak','Tolak')}</div>`:
      `<h3>Menunggu tanggapan</h3><p>Tawaran sudah masuk ke Studio ${who(p.recipient)}. Jadwal baru dikunci saat disetujui.</p>${respond('dibatalkan','Tarik penawaran')}`}</div>`
    if(p.state!=='diterima')return `<div class="stepPanel"><h3>Sewa ${esc(p.state)}</h3><p>Riwayat dan ketentuan tersimpan di Studio.</p></div>`
    const [actor,action,hint,override]=step(p)
    const slot=t.slots[p.current_slot]
    const responsible=actor===me.id
    const cancelable=['lokasi','tujuan','bayar'].includes(p.stage)
    return `<div class="stepPanel">
      <div class="mini">${img(slot)}<div><span class="label">Karya ${p.current_slot+1} dari ${t.slots.length}</span><strong>${esc(slot.title)}</strong><p class="hint">${range(slot.from,slot.to)}</p></div></div>
      ${progressView(p)}
      <h3>${p.incident?'Ada kendala':p.cancel_by?'Permintaan pembatalan':p.stage==='kembali'?'Sedang dipajang':action}</h3>
      <p>${responsible?esc(hint):`Menunggu ${who(actor)} untuk langkah “${action}”.`}</p>
      ${responsible?(p.cancel_by?respond('setujubatal','Setujui pembatalan')+respond('lanjut','Lanjutkan sewa'):respond(override||p.stage,action,true)):''}
      ${!p.incident&&!p.cancel_by?`<div class="row">${respond('kendala','Lapor kendala') }${cancelable?respond('mintabatal','Ajukan batal'):''}</div>`:''}
      <p class="hint">Periksa sendiri setiap serah terima. Musea mencatat konfirmasi kedua pihak tanpa memproses uang atau memesan kurir.</p>
      </div>`
  }
  function page(id) {
    const p=find(id)
    if(!p)return blank('Rincian tidak tersedia','Masuk dengan akun yang terlibat dalam kerja sama.')
    const t=p.terms,s=t.slots[p.current_slot]
    const partner=me.id===p.sender?p.recipient:p.sender
    const peer=person(partner)
    const back=p.state==='menunggu'?(p.recipient===me.id?'masuk':'terkirim'):p.state==='diterima'?'aktif':'riwayat'
    const demoSwitch=me.demo&&peer?.demo&&data.demo?btn('switchDemo','Lihat sebagai '+esc(peer.name),'textBtn',partner+'-'+id):''
    return `<div class="wrap page rentalPage">
      <div class="leaseBar"><a class="textBtn" href="#/studio/${back}">${icon('ChevronLeft',17)} Studio</a>${demoSwitch}</div>
      <div class="leaseIntro"><span class="label">MUSEA / SEWA ${String(p.id).padStart(4,'0')} · ${stateLabel(p)}</span>
      <h1>${esc(t.artistName)} <em>dan</em> ${esc(t.cafeName)}</h1>
      <p>${range(t.start,t.end)} · ${t.months} bulan · ${t.slots.length} karya</p></div>
      ${me.demo||peer?.demo?'<p class="hint demoNote">Akun demo dapat dibuka siapa saja di laptop ini. Gunakan alamat, foto, dan data pembayaran fiktif saat mencoba.</p>':''}
      <div class="leaseLayout">
        <section class="leasePaper">${termsView(t)}</section>
        <aside>${panel(p)}
         <div class="row toolsLine">${contactLink(peer,s)}<a href="#/preview/${s.id}/${p.room}" class="textBtn">Pratinjau</a>
         ${btn('qr',icon('QrCode',17)+' QR karya','textBtn',s.id)}
         ${p.state==='diterima'?btn('lease',icon('CalendarDays',17)+' Unduh jadwal (.ics)','textBtn',p.id+'-calendar'):''}
         ${btn('print','Cetak rincian','textBtn')}</div>
         ${history(p)}
        </aside>
      </div></div>`
  }
  function action(str) {
    const [id,act]=str.split('-'),p=find(id)
    if(!p)return
    const t=p.terms
    if(act==='calendar'&&p.state==='diterima'){
      const link=document.createElement('a')
      link.href=URL.createObjectURL(new Blob([rentalCalendar(p)],{type:'text/calendar;charset=utf-8'}))
      link.download='Musea-sewa-'+p.id+'.ics'
      link.click()
      setTimeout(()=>URL.revokeObjectURL(link.href),30000)
      return
    }
    if(act==='counter')return proposal(p.art+'-'+p.room,p)
    const decision=['diterima','dibatalkan','ditolak'].includes(act)
    const [title,hint]=({
      diterima:['Setujui sewa?','Jadwal seluruh karya dalam tawaran ini akan dikunci. Penawaran lain yang bentrok akan dibatalkan.'],
      dibatalkan:['Tarik penawaran?','Mitra akan melihat alasan penarikan di riwayat.'],
      ditolak:['Tolak pengajuan?','Sampaikan alasan singkat kepada mitra.'],
      kendala:['Laporkan kendala','Catat masalah dan langkah yang diminta. Alur dijeda sampai kamu mencatat penyelesaiannya.'],
      mintabatal:['Ajukan pembatalan','Catat alasan pembatalan. Mitra perlu menyetujui.'],
      setujubatal:['Setujui pembatalan','Pastikan belum ada pembayaran atau pengiriman.'],
      lanjut:['Lanjutkan sewa','Jelaskan kenapa sewa ingin diteruskan.']
    })[act]||step(p).slice(1,3)
    const prompts={
      lokasi:'Nama penerima, titik masuk, alamat dan jam penerimaan',
      tujuan:'Alamat kembali, waktu pengembalian dan kontak penerima',
      bayar:'Tanggal, jumlah sewa dan referensi singkat',
      lunas:'Tanggal penerimaan dan jumlah yang diterima',
      kirim:'Waktu penyerahan, kondisi bingkai dan kemasan',
      terima:'Kondisi saat dibuka, permukaan, sudut bingkai dan kelengkapan',
      pasang:'Lokasi dinding, waktu pemasangan, kestabilan pengait dan posisi QR',
      kembali:'Jam pengembalian, kondisi terakhir dan cara pengemasan',
      pulang:'Kondisi dibandingkan foto awal dan kelengkapan saat kembali',
      kendala:'Kapan terjadi, bagian yang terdampak dan solusi yang kamu minta',
      pulih:'Kesepakatan perbaikan, penanggung biaya dan kondisi terbaru'
    }
    const handoff=['kirim','terima','pasang','kembali','pulang'].includes(act)
    modal(title,`<form class="stack" data-form="${decision?'respond':'progress'}">
      ${identity(p)}${hidden(decision?'state':'action',act)}
      <strong>${esc(t.slots[p.current_slot].title)} · ${esc(t.cafeName)}</strong>
      <p>${esc(hint)}</p>
      ${handoff?`<div class="handoffInfo"><strong>${esc(methods.find(m=>m[0]===t.delivery)?.[1])}</strong>
        <small>Ongkir ditanggung ${role(t.payer).toLowerCase()} · Pemasangan oleh ${role(t.installer).toLowerCase()}</small><p>${esc(t.care)}</p></div>`:''}
      ${act==='diterima'?`${termsView(t)}${check('Saya telah membaca dan menyetujui seluruh rincian sewa di atas.') }`:
        `<label>Catatan untuk mitra<textarea name="note" placeholder="${esc(prompts[act]||'Tulis alasan dan hal yang sudah disepakati.')}" maxlength="${decision?500:700}" required></textarea><small>Hanya kedua pihak yang dapat membaca riwayat. Jangan tulis kata sandi, PIN, OTP atau data kartu.</small></label>`}
      ${['kirim','kembali'].includes(act)&&t.delivery==='kurir'?'<label>Kurir dan nomor resi<input name="tracking" placeholder="Nama kurir dan resi" maxlength="100"></label>':''}
      ${['kirim','terima','pasang','kembali','pulang','kendala','pulih'].includes(act)?'<label>Foto kondisi karya (opsional)<input name="photo" type="file" accept="image/jpeg,image/webp,image/png"><small>JPG, PNG, WebP hingga 6 MB. Hindari label alamat atau wajah. Foto hanya tersedia di riwayat mitra.</small></label>':''}
      <button class="btn dark">${act==='diterima'?'Konfirmasi kesepakatan':'Simpan konfirmasi'}</button></form>`,'wider')
  }
  return {proposal,proposalRow,page,action}
}
