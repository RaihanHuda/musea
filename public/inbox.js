// One private room per artwork and buyer. Public pages never contain conversation text.
export function inbox({data,me,item,person,esc,icon,btn,img,dims,rupiah,modal,blank,auth,route,save}){
 const threads=data.threads||[]
 const active=t=>['diminta','ditawarkan','disepakati','diserahkan'].includes(t?.phase)
 const phases={chat:'Percakapan',diminta:'Permintaan baru',ditawarkan:'Harga ditawarkan',disepakati:'Disepakati',diserahkan:'Menunggu penerimaan',selesai:'Selesai',batal:'Dibatalkan',ditolak:'Ditolak'}
 const events={minta:'Permintaan pembelian',tawar:'Penawaran seniman',setuju:'Pembeli menyetujui penawaran',serah:'Seniman mengonfirmasi pembayaran dan penyerahan',terima:'Karya diterima · Pembelian selesai',batal:'Pesanan dibatalkan',ditolak:'Permintaan ditolak'}
 const suggestions=[
   ['Ukuran lain','Apakah karya ini bisa dibuat dalam ukuran '],
   ['Ganti warna','Bolehkah saya memesan versi dengan warna dominan '],
   ['Bingkai','Apakah harga sudah termasuk bingkai?'],
   ['Pengiriman','Berapa estimasi ongkir dan waktu pengiriman ke ']
 ]
 const find=(id,buyer)=>threads.find(t=>t.art===+id&&t.buyer===+buyer)
 const threadPath=(art,buyer)=>'pesan/'+art+'/'+buyer
 const subject=t=>me.id===t.seller?t.buyerName:t.sellerName
 const modeName=t=>t.mode==='custom'?'Versi modifikasi':'Karya asli'
 const methodName=t=>t.method==='kirim'?'Dikirim':'Ambil langsung'
 const stamp=v=>new Date(v).toLocaleString('id-ID',{day:'numeric',month:'short',hour:'2-digit',minute:'2-digit'})
 const key=t=>'musea-read-'+(data.cloud?'online':data.token?'php':'demo')+'-'+me.id+'-'+t.art+'-'+t.buyer
 const unread=t=>{
   if(t.events.at(-1)?.by===me.id)return false
   try{return Number(localStorage.getItem(key(t)))<t.events.length}catch{return false}
 }
 const badge=()=>me?threads.filter(unread).length:0
 const sim=()=>data.demo&&!data.cloud
 const saleNote=()=>sim()?'Simulasi di browser ini. Pakai data fiktif dan jangan transfer uang.':'Pembayaran dan pengiriman diatur langsung dengan seniman. Musea tidak memproses transfer.'
 const hidden=(name,v)=>`<input type="hidden" name="${name}" value="${esc(v)}">`
 const identity=(t,action)=>hidden('action',action)+hidden('art',t.art)+hidden('buyer',t.buyer)+hidden('revision',t.revision)
 const photo=o=>o?img(o):`<span class="archiveIcon">${icon('Frame')}</span>`
 function start(id,action){
   const o=item(id)
   if(!o||o.kind!=='karya'||o.status==='arsip')return
   if(data.cloud&&o.demo){
     location.assign('/?demo=1#/karya/'+o.id+'?aksi='+action)
     return
   }
   if(!me)return auth('login',{type:action,value:o.id})
   if(me.id===o.owner)return route('studio/pesan')
   const t=find(o.id,me.id)
   if(action==='chat'||active(t)||o.status!=='tersedia')return route(threadPath(o.id,me.id))
   purchase(o,t)
 }
 function purchase(o,t){
   const booked=data.bookings.some(x=>x.art===o.id)
   const base=t||{art:o.id,buyer:me.id,revision:0}
   modal('Beli karya',`<form data-form="trade" class="stack buyForm">
     ${identity(base,'minta')}
     <div class="orderArt mini">${img(o)}<div><strong>${esc(o.title)}</strong><p>${esc(o.name)} · ${dims(o)}</p><b>${rupiah(o.price)}</b></div></div>
     <fieldset><legend>Pilih versi</legend><div class="orderModes">
      <label><input type="radio" name="mode" value="asli" checked> <span><b>Karya asli</b><small>Sesuai foto dan ukuran di katalog</small></span></label>
      <label><input type="radio" name="mode" value="custom"> <span><b>Pesan modifikasi</b><small>Versi baru dengan ukuran atau warna pilihanmu</small></span></label>
     </div></fieldset>
     ${booked?'<small class="summary">Karya asli sedang disewa. Pembelian bisa disepakati setelah karya dikembalikan.</small>':''}
     <label>Cara menerima karya<select name="method"><option value="kirim">Kirim dengan kurir</option><option value="ambil">Ambil langsung</option></select></label>
     <label><span id="briefLabel">Catatan untuk seniman (opsional)</span><textarea name="text" maxlength="1200" placeholder="Misalnya, berapa ongkir ke Bandung?"></textarea></label>
     <small>Seniman akan mengirim rincian biaya di chat. Kamu bisa meninjau harga akhirnya sebelum setuju. ${saleNote()}</small>
     <button class="btn dark">Kirim permintaan ${icon('ArrowUpRight',17)}</button>
     ${btn('chat','Chat dulu dengan seniman','textBtn centered',o.id)}
   </form>`,'wider')
   const form=document.querySelector('.buyForm'),note=form.elements.text
   form.onchange=()=>{
     const custom=form.elements.mode.value==='custom'
     note.required=custom
     note.placeholder=custom?'Misalnya, ukuran 70 × 90 cm, biru lebih lembut, dan bingkai kayu.':'Misalnya, berapa ongkir ke Bandung?'
     form.querySelector('#briefLabel').textContent=custom?'Perubahan yang diinginkan':'Catatan untuk seniman (opsional)'
   }
 }
 function list(){
   if(!threads.length)return blank('Belum ada percakapan','Pilih karya dan tekan Chat seniman. Permintaan pembelian juga akan muncul di sini.','<a class="btn dark" href="#/karya">Jelajahi karya</a>')
   return `<div class="mailList">${[...threads].sort((a,b)=>b.events.at(-1).at.localeCompare(a.events.at(-1).at)).map(t=>{
     const latest=t.events.at(-1),o=item(t.art)
     return `<a class="mailRow" href="#/${threadPath(t.art,t.buyer)}">
        ${photo(o)}<span class="mailContent"><strong>${esc(subject(t))} ${unread(t)?'<i aria-label="Pesan baru"></i>':''}</strong><span>${esc(t.title)} · ${phases[t.phase]}</span>
        <small>${latest.by===me.id?'Kamu · ':''}${esc(events[latest.action]||latest.text)}</small></span>
        <small>${stamp(latest.at)}</small>${icon('ChevronRight',17)}</a>`
   }).join('')}</div>`
 }
 function orderPanel(t,o){
   const selling=t.seller===me.id,buyer=!selling,phase=t.phase
   const action=(act,label,cls='btn dark')=>btn('tradeStep',label,cls,[t.art,t.buyer,act].join('-'))
   const controls=[]
   let note=''
   if(!active(t)){
     if(buyer&&o?.status==='tersedia')controls.push(btn('beli','Beli karya','btn dark',o.id))
     note=selling?'Pembeli dapat mengajukan permintaan dari halaman ini.':'Tanyakan harga, ketersediaan, atau perubahan yang kamu inginkan.'
   }else if(phase==='diminta'||phase==='ditawarkan'){
     if(selling){
       controls.push(action('tawar',phase==='diminta'?'Buat penawaran':'Ubah penawaran'),action('ditolak','Tolak','textBtn'))
       note=phase==='diminta'?'Cantumkan ongkir dan waktu pengerjaan sebelum mengirim harga.':'Menunggu persetujuan pembeli.'
     }else{
       if(phase==='ditawarkan')controls.push(action('setuju','Tinjau penawaran'))
       controls.push(action('batal','Batalkan permintaan','textBtn'))
       note=phase==='diminta'?'Menunggu penawaran seniman.':'Cek harga dan rincian. Minta revisi lewat chat jika perlu.'
     }
   }else if(phase==='disepakati'){
     if(selling)controls.push(action('serah',t.method==='kirim'?'Konfirmasi pengiriman':'Konfirmasi penyerahan'))
     controls.push(action('batal','Batalkan pembelian','textBtn'))
     note=selling?'Konfirmasi setelah pembayaran diterima dan karya diserahkan atau dikirim.':'Sepakati pembayaran dan penyerahan lewat chat. Tunggu konfirmasi seniman.'
   }else{
     if(buyer)controls.push(action('terima','Konfirmasi diterima'))
     note=buyer?'Periksa kondisi karya sebelum mengonfirmasi penerimaan.':'Menunggu pembeli mengonfirmasi penerimaan.'
   }
   return `<aside class="orderPanel">
     <span class="label">${icon('Frame',16)} ${phases[phase]}</span>
     <div class="orderArt mini">${photo(o)}<div>${o?`<a href="#/karya/${o.id}"><strong>${esc(o.title)} ${icon('ArrowUpRight',15)}</strong></a><p>${dims(o)}</p>`:esc(t.title)}</div></div>
     ${t.mode?`<div class="orderFacts"><strong>${modeName(t)} · ${methodName(t)}</strong>${t.brief?`<p>${esc(t.brief)}</p>`:''}</div>`:''}
     <div class="orderFacts"><small>${t.amount?'Harga akhir':'Harga katalog'}</small><h3>${rupiah(t.amount||t.price||o?.price)}</h3>${t.quote?`<p>${esc(t.quote)}</p>`:''}</div>
     <p class="orderHint">${note}</p><div class="row">${controls.join('')}</div>
   </aside>`
 }
 function page(art,buyer){
   const o=item(art)
   const t=find(art,buyer)||(
    me.id===+buyer&&o?.kind==='karya'&&o.owner!==me.id&&o.status!=='arsip'&&!(data.cloud&&o.demo)
     ?{art:o.id,buyer:me.id,seller:o.owner,buyerName:me.name,sellerName:o.name,title:o.title,phase:'chat',events:[],revision:0}:null)
   if(!t||![t.buyer,t.seller].includes(me.id))return blank('Percakapan tidak tersedia','','<a class="btn dark" href="#/studio/pesan">Buka pesan</a>')
   if(t.events.length)try{localStorage.setItem(key(t),String(t.events.length))}catch{}
   const selling=t.seller===me.id
   const partner=selling?t.buyer:t.seller
   const canSwitch=sim()&&me.demo&&person(partner)?.demo&&t.events.length
   return `<div class="wrap page chatPage">
     <div class="chatNav"><a href="#/studio/pesan" class="back">${icon('ChevronLeft',16)} Pesan & pembelian</a>
     ${canSwitch?btn('tradeSwitch',icon('RefreshCw',15)+' Beralih ke '+esc(subject(t)),'textBtn',[partner,t.art,t.buyer].join('-')):''}</div>
     <div class="correspondence">
      <section class="conversation">
       <header>${photo(o)}<div><h1>${esc(subject(t))}</h1><p>${selling?'Pembeli':'Seniman'} · ${esc(t.title)}</p></div></header>
       <div role="log" aria-label="Isi percakapan" class="messages" tabindex="0">
         ${t.events.length?t.events.map(e=>{
          const mine=e.by===me.id
          return `<article class="bubble${mine?' outgoing':''}${e.action!=='pesan'?' eventBubble':''}">
            ${e.action==='pesan'?'':`<b>${events[e.action]}${e.action==='tawar'?' · '+rupiah(e.amount):e.action==='minta'?' · '+modeName(e)+' · '+methodName(e):''}</b>`}
            ${e.text?`<p>${esc(e.text)}</p>`:''}<small>${mine?'Kamu':esc(subject(t))} · ${stamp(e.at)}</small>
          </article>`
         }).join(''):`<div class="startChat">${icon('Mail',28)}<h3>Mulai percakapan</h3><p>Bahas lukisan ini dengan ${esc(t.sellerName)}. Kamu bisa tanya soal ukuran, warna, atau bingkai.</p></div>`}
       </div>
       <form data-form="trade" class="composer" data-key="${me.id}-${t.art}-${t.buyer}">
        ${identity(t,'pesan')}
        ${selling?'':`<div class="quickNotes">${suggestions.map(([label],i)=>btn('askArt',label,'',i)).join('')}</div>`}
        <div class="typeMessage"><textarea maxlength="1200" name="text" placeholder="Tulis pesan…" rows="2" aria-label="Pesan" required></textarea>
        <button class="btn dark" aria-label="Kirim pesan">${icon('Send',19)}</button></div>
       </form>
      </section>
      ${orderPanel(t,o)}
     </div>
     <small class="tradeNote">${saleNote()}</small>
   </div>`
 }
 function step(value){
   const [art,buyer,action]=value.split('-')
   const t=find(art,buyer)
   if(!t)return
   const titles={tawar:'Buat penawaran',setuju:'Tinjau penawaran',serah:'Konfirmasi penyerahan',terima:'Konfirmasi penerimaan',batal:'Batalkan pesanan',ditolak:'Tolak permintaan'}
   const consent={setuju:'Saya menyetujui harga akhir dan rincian di atas.',terima:'Karya sudah saya terima dan periksa.',serah:'Pembayaran sudah saya terima dan karya sudah dikirim atau diserahkan.'}
   const labels={tawar:'Kirim penawaran',setuju:'Setujui pembelian',terima:'Selesaikan pembelian',serah:'Konfirmasi penyerahan',batal:'Batalkan pesanan',ditolak:'Tolak permintaan'}
   const notes={tawar:'Rincian karya, ongkir, dan waktu pengerjaan',serah:t.method==='kirim'?'Kurir, nomor resi, dan tanggal kirim':'Keterangan serah terima',batal:'Alasan pembatalan',ditolak:'Alasan penolakan'}
   modal(titles[action],`<form data-form="trade" class="stack buyForm">
    ${identity(t,action)}
    <div class="orderFacts"><strong>${esc(t.title)} · ${modeName(t)}</strong><p>${methodName(t)}${t.brief?' · '+esc(t.brief):''}</p>
    ${t.amount&&action!=='tawar'?`<h3>${rupiah(t.amount)}</h3><p>${esc(t.quote)}</p>`:''}</div>
    ${action==='tawar'?`<label>Harga akhir termasuk ongkir (Rp)<input name="amount" type="number" min="1" step="1" max="99999999999" required value="${t.amount||t.price||''}"></label>`:''}
    ${notes[action]?`<label>${notes[action]}<textarea name="text" required maxlength="1200">${action==='tawar'?esc(t.quote):''}</textarea></label>`:''}
    ${action==='batal'&&t.phase==='disepakati'?'<p>Pastikan pembatalan dan pengembalian dana sudah disepakati lewat chat.</p>':''}
    <small>${saleNote()}</small>
    ${consent[action]?`<label class="check"><input type="checkbox" name="consent" value="1" required> ${consent[action]}</label>`:''}
    <button class="btn dark">${labels[action]}</button></form>`)
 }
 function suggest(i){
   const field=document.querySelector('.composer textarea')
   if(!field)return
   const prefix=field.value.trim()?'\n':''
   field.value=(field.value+prefix+suggestions[i][1]).slice(0,1200)
   field.focus()
 }
 function swap(value){
   const [id,art,buyer]=value.split('-')
   if(sim())return save('demo',{id},'Berpindah akun demo',threadPath(art,buyer))
 }
 return {list,page,step,swap,suggest,start,badge}
}
