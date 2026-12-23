import {rentals,totals} from './rental.js'
import {inbox} from './inbox.js'
import {bindShowcase} from './showcase.js'
import {icons} from './icons.js'
import {normal, searchText, pair, matches} from './match.js'
const $=(s,inEl=document)=>inEl.querySelector(s)
const $$=(s,inEl=document)=>[...inEl.querySelectorAll(s)]
const main=$('#utama'), dialog=$('#dialog')
const esc=v=>String(v??'').replaceAll('&','&amp;').replaceAll('<','&lt;').replaceAll('>','&gt;').replaceAll('"','&quot;').replaceAll("'",'&#39;')
const rupiah=v=>v?'Rp'+Number(v).toLocaleString('id-ID'):'Harga atas permintaan'
const dt=d=>new Date(d+'T12:00:00').toLocaleDateString('id-ID',{day:'numeric',month:'short',year:'numeric'})
const range=(a,b)=>dt(a)+' – '+dt(b)
const dims=o=>o.w+' × '+o.h+' cm'
const icon=(name,size=20)=>`<svg aria-hidden="true" class="icon" width="${size}" height="${size}" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.75" stroke-linecap="round" stroke-linejoin="round">${(icons[name]||[]).map(([t,attr])=>`<${t} ${Object.entries(attr).map(([k,v])=>k+'="'+v+'"').join(' ')}/>`).join('')}</svg>`
const btn=(act,label,style='btn',id='')=>`<button class="${style}" type="button" data-act="${act}" data-id="${id}">${label}</button>`
const ib=(act,ico,label,id='',style='ib')=>`<button type="button" class="${style}" aria-label="${label}" title="${label}" data-act="${act}" data-id="${id}">${icon(ico)}</button>`
const opts=(values,value)=>values.map(([k,n])=>`<option value="${esc(k)}" ${k==value?'selected':''}>${esc(n)}</option>`).join('')
const select=(name,values,value,aria='')=>`<select name="${name}" aria-label="${esc(aria||name)}">${opts(values,value)}</select>`
const img=(o,cls='')=>`<img class="${cls}" loading="lazy" src="${esc(o.photo)}" alt="${esc(o.title)}">`
const tags=o=>`<div class="tags">${o.tags.map(t=>`<a href="#/${o.kind}?q=${encodeURIComponent(t)}">${esc(t)}</a>`).join('')}</div>`
const logo=`<a class="brand" href="#/" aria-label="Musea, beranda"><img src="logo.svg" alt="">Musea</a>`
const nav=[['','Beranda','Home'],['karya','Karya Seni','Image'],['ruang','Ruang Pamer','Building2'],['match','Match','Sparkles'],['panduan','Cara Kerja','BookOpen']]
let data,me,toastTimer,unbind=()=>{},activeFilter,globalBusy=false,refreshNo=0
const item=id=>data.items.find(x=>x.id===+id)
const person=id=>data.people.find(x=>x.id===+id)
const mine=()=>data.items.filter(x=>x.owner===me?.id)
const items=k=>data.items.filter(x=>x.kind===k&&x.status!=='arsip')
const path=()=>location.hash.slice(2).split('?')[0].split('/')
const params=()=>new URLSearchParams(location.hash.split('?')[1]||'')
const route=url=>{close();if(location.hash==='#/'+url)render();else location.hash='/'+url}
const venueTypes=['Hotel','Restoran','Kafe','Kedai kopi','Ruang kerja bersama','Ruang baca','Kedai teh','Toko roti','Galeri','Kantor','Toko buku','Perpustakaan','Resor','Ruang komunitas']
const roleLabel=role=>role==='pembeli'?'Pembeli':role==='seniman'?'Seniman':'Pemilik tempat'
const chatIcon='<svg class="icon" width="18" height="18" aria-hidden="true" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"><path d="M21 14a5 5 0 0 1-5 5H9l-6 3V8a5 5 0 0 1 5-5h8a5 5 0 0 1 5 5zM8 9h8M8 13h5"/></svg>'
const bagIcon='<svg class="icon" width="18" height="18" aria-hidden="true" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linejoin="round"><path d="M4 7h16l1 14H3zM8 10V6a4 4 0 1 1 8 0v4"/></svg>'
const messages=()=>inbox({data,me,item,person,esc,icon,btn,img,dims,rupiah,modal,blank,auth,route,save})
const canMatch=()=>['seniman','kafe'].includes(me?.role)
const matchSources=()=>canMatch()?mine().filter(o=>o.kind===(me.role==='kafe'?'ruang':'karya')&&o.status==='tersedia'&&o.available_to>=data.today&&(!data.cloud||!o.demo)):[]
const roleForOffer=o=>o?.kind==='ruang'?'seniman':'kafe'
function authRoles(action){
 const offer=action?.type==='offer'
 const shopping=['chat','beli'].includes(action?.type)
 const roles=offer?[roleForOffer(item(action.value))]:action?.type==='match'?['seniman','kafe']:['seniman','kafe','pembeli']
 const selected=shopping?'pembeli':roles[0]
 return `<div class="segments roleChoice" style="grid-template-columns:repeat(${roles.length},minmax(0,1fr))">${roles.map(role=>`<label><input type="radio" name="role" value="${role}" ${role===selected?'checked':''}>${roleLabel(role)}</label>`).join('')}</div>`
}
function authPrompt(action){
 if(!action)return 'Masuk ke Musea'
 if(action.type==='offer')return 'Masuk sebagai '+roleLabel(roleForOffer(item(action.value))).toLowerCase()
 if(action.type==='beli')return 'Masuk untuk membeli'
 if(action.type==='chat')return 'Masuk untuk mengobrol'
 return 'Masuk sebagai mitra'
}
function flash(text) {
  const el=$('#notice');el.textContent=text;el.classList.add('show')
  clearTimeout(toastTimer);toastTimer=setTimeout(()=>el.classList.remove('show'),3200)
}
function close(){if(dialog.open)dialog.close();document.body.classList.remove('locked')}
function modal(title,content,cls=''){
  dialog.className=cls
  dialog.innerHTML=`<div class="modalBody"><div class="modalHeading"><h2 id="modal-title">${esc(title)}</h2>${ib('close','X','Tutup')}</div>${content}<div class="error" role="alert"></div></div>`
  if(!dialog.open)dialog.showModal()
  document.body.classList.add('locked');dialog.scrollTop=0
}
dialog.addEventListener('cancel',()=>document.body.classList.remove('locked'))
dialog.addEventListener('click',e=>{if(e.target===dialog)close()})
async function request(op,fields) {
  let options={cache:'no-store'}
  if(fields){
    const form=fields instanceof FormData?fields:new FormData()
    if(form!==fields)for(const [k,v] of Object.entries(fields))form.set(k,v)
    options={method:'POST',headers:{'X-CSRF':data.token},body:form}
  }
  let r
  try{r=await fetch('api.php?do='+op,options)}catch{throw Error('Tidak terhubung ke server. Periksa koneksi lalu coba lagi.')}
  if(!r.headers.get('Content-Type')?.includes('json'))throw Error('Buka Musea melalui server PHP. Jalankan pintasan di folder proyek.')
  const res=await r.json()
  if(!r.ok)throw Error(res.error||'Permintaan belum berhasil.')
  return res
}
async function load(){
  const seq=++refreshNo
  const fresh=await request('data')
  if(seq===refreshNo){data=fresh;me=data.me}
}
async function save(op,values,message,to){
  if(globalBusy)return
  globalBusy=true
  try{
    const result=await request(op,values)
    if(result.confirm){
      afterAuth=null
      modal('Periksa emailmu',`<div class="stack"><p>Buka email konfirmasi dari Musea atau Supabase. Setelah email aktif, masuk di perangkat mana pun dengan email dan kata sandimu.</p><small>Jika akunmu sudah terdaftar, kamu bisa langsung masuk. Periksa juga folder spam.</small>${btn('login','Masuk ke Musea','btn dark')}</div>`)
      return
    }
    await load();close()
    if(['login','register','demo'].includes(op)&&afterAuth&&me){
      const intent=afterAuth
      afterAuth=null
      render(false)
      if(intent.type==='match')route('match')
      else if(['beli','chat'].includes(intent.type))messages().start(intent.value,intent.type)
      else if(intent.type==='offer')offer(intent.value)
      else{
        const [a,r]=intent.value.split('-').map(item)
        if(a&&r&&(a.owner===me.id||r.owner===me.id))leases().proposal(intent.value)
        else if(a&&r)offer(me.role==='kafe'?a.id:r.id)
      }
      return
    }
    afterAuth=null
    if(op==='trade'&&path()[0]==='pesan'&&+path()[1]===result.art&&+path()[2]===result.buyer)render(false)
    else if(to!==undefined)route(typeof to==='function'?to(result):to)
    else render(false)
    flash(message)
  }finally{globalBusy=false}
}
function problem(e){const error=$('.error',dialog);if(dialog.open&&error){error.textContent=e.message;error.scrollIntoView({block:'nearest'})}else flash(e.message)}
const leases=()=>rentals({$,main,dialog,esc,range,img,btn,select,modal,icon,item,person,data,me,blank,contactLink})
const pageTitle={pesan:'Pesan & pembelian',karya:'Karya seni',ruang:'Ruang pamer',match:'Match',panduan:'Cara kerja',studio:'Studio',simpan:'Tersimpan',profil:'Profil',preview:'Coba di dinding',kerja:'Kerja sama'}
const header=$('#header')
const compactMenu=matchMedia('(max-width: 960px)')
const reduceMotion=matchMedia('(prefers-reduced-motion: reduce)')
function syncHeader(){
  // Separate thresholds keep the bar steady near the top on touch screens.
  if(scrollY>40)header.classList.add('floating')
  else if(scrollY<12)header.classList.remove('floating')
}
window.addEventListener('scroll',syncHeader,{passive:true})
window.addEventListener('pageshow',syncHeader)
function setMenu(open){
  const button=$('.burger',header)
  if(!button||button.getAttribute('aria-expanded')===String(open))return
  $('#nav').classList.toggle('open',open)
  button.setAttribute('aria-expanded',String(open))
  button.setAttribute('aria-label',open?'Tutup navigasi':'Buka navigasi')
  if(open)$('#nav a').focus({preventScroll:true})
}
compactMenu.addEventListener('change',()=>setMenu(false))
document.addEventListener('keydown',e=>{
  if(e.key==='Escape'&&$('#nav.open')){
    setMenu(false)
    $('.burger').focus({preventScroll:true})
  }
})
document.addEventListener('focusin',e=>{if(!header.contains(e.target))setMenu(false)})

// Content stays readable even when animations or observers are unavailable.
let revealObserver
function revealHome(){
  if(reduceMotion.matches||!window.IntersectionObserver)return
  revealObserver=new IntersectionObserver((entries,observer)=>{
    for(const {isIntersecting,target} of entries){
      if(!isIntersecting)continue
      observer.unobserve(target)
      if(!reduceMotion.matches)target.classList.add('arrive')
    }
  },{rootMargin:'0px 0px 24px'})
  $$('.sectionTop,.tile,.tryHeading,.tryLayout,.footTop').forEach(el=>revealObserver.observe(el))
}
// Keep the glass highlight mounted across routes so it can travel between links.
function placeGlass(move=false){
 const navBar=$('#nav'),pill=$('.navGlass',navBar),link=$('a[aria-current]',navBar)
 if(!link||compactMenu.matches){pill.hidden=true;return}
 const from=pill.hidden?null:pill.getBoundingClientRect()
 pill.getAnimations().forEach(a=>a.cancel())
 pill.hidden=false
 const x=link.offsetLeft,w=link.offsetWidth
 Object.assign(pill.style,{transform:'translateX('+x+'px)',width:w+'px',height:link.offsetHeight+'px'})
 if(!move||!from||reduceMotion.matches)return
 const left=from.left-navBar.getBoundingClientRect().left
 if(Math.abs(x-left)<1)return
 const stretch=Math.min(22,Math.abs(x-left)*.12)
 const key=(pos,width,height=1)=>({transform:'translateX('+pos+'px) scaleY('+height+')',width:width+'px'})
 pill.animate([key(left,from.width),{...key((x+left-stretch)*.5,(w+from.width)*.5+stretch,.93),offset:.32},
   {...key(x+Math.sign(x-left)*2,w,1.03),offset:.78},key(x,w)],{duration:465,easing:'cubic-bezier(.22,.67,.3,1)'})
}
const glassObserver=window.ResizeObserver&&new ResizeObserver(()=>placeGlass())
window.addEventListener('resize',()=>{if($('#nav'))placeGlass()})
function chrome(active){
  const pending=messages().badge()+data.requests.filter(x=>x.state==='menunggu'&&x.recipient===me?.id).length
 if(!$('#nav')){
   header.innerHTML=`<div class="head">${logo}<nav id="nav" aria-label="Navigasi utama"><span class="navGlass" aria-hidden="true" hidden></span>${nav.map(([link,n,symbol])=>`<a href="#/${link}">${icon(symbol,17)}${n}</a>`).join('')}</nav><div class="tools"></div></div>`
   glassObserver?.observe($('#nav'))
 }
 setMenu(false)
 const selected=active==='preview'?'match':active
 $$('#nav a').forEach((link,i)=>{
   link.hidden=nav[i][0]==='match'&&!canMatch()
   if(!link.hidden&&nav[i][0]===selected)link.setAttribute('aria-current','page')
   else link.removeAttribute('aria-current')
 })
 $('.tools',header).innerHTML=`${ib('search','Search','Cari di Musea')}<a class="ib" href="#/simpan" aria-label="Tersimpan" title="Tersimpan">${icon('Heart')}</a><span class="divider"></span>
   ${me?`<a href="#/studio" class="btn small dark">${icon('PanelsTopLeft',17)} Studio${pending?' ('+pending+')':''}</a>`:btn('login','Masuk','btn small dark')}
   <button class="ib burger" data-act="menu" aria-label="Buka navigasi" aria-expanded="false" aria-controls="nav">${icon('Menu',23)}${icon('X',22)}</button>
  `
 placeGlass(true)
  $('#footer').classList.toggle('homeFoot',!active)
  $('#footer').innerHTML=`<div class="wrap"><div class="footTop">${logo}<div class="row">${nav.slice(1).filter(([link])=>link!=='match'||canMatch()).map(([link,n])=>`<a href="#/${link}">${n}</a>`).join('')}</div>${active?'':btn('top','Kembali ke atas '+icon('ArrowUpRight',18),'backTop')}</div>
    <div class="footBottom"><span>© ${new Date().getFullYear()} Musea</span>${data.cloud?'<a href="/?demo=1">Coba mode demo ↗</a>':data.people.some(p=>p.demo)?'<span>Mode demo · Profil, tempat, dan karya di sini bersifat fiktif.</span>':''}</div></div>`
}
function favorite(id) {
  try{return me?data.saved.includes(id):JSON.parse(localStorage.getItem('musea-saved')||'[]').includes(id)}catch{return false}
}
function heart(id){
  const on=favorite(id)
  return `<button type="button" class="heart ib" data-act="heart" data-id="${id}" aria-pressed="${on}" aria-label="${on?'Hapus dari simpanan':'Simpan'} ${esc(item(id).title)}">${icon('Heart',18)}</button>`
}
async function saveHeart(id){
  const wanted=!favorite(id)
  if(me){
    await request('save',{id,value:+wanted})
    data.saved=data.saved.filter(n=>n!==id)
    if(wanted)data.saved.push(id)
  }else{
    const ids=data.items.filter(x=>x.id!==id&&favorite(x.id)).map(o=>o.id)
    if(wanted)ids.push(id)
    localStorage.setItem('musea-saved',JSON.stringify(ids))
  }
  if(path()[0]==='simpan')render(false)
  else $$('.heart[data-id="'+id+'"]').forEach(b=>{
    b.setAttribute('aria-pressed',String(wanted))
    b.setAttribute('aria-label',(wanted?'Hapus dari simpanan':'Simpan')+' '+item(id).title)
    b.classList.toggle('savedNow',wanted)
  })
  flash(wanted?'Ditambahkan ke Tersimpan':'Dihapus dari Tersimpan')
}
function card(o,extra=''){
  const room=o.kind==='ruang'
 const shows=exhibitions(o)
 const badge=o.status==='dipesan'?'Sudah dipesan':o.status==='terjual'?'Terjual':o.available_to<data.today?'Periode berakhir':shows.some(h=>!h.removed)?'Sedang dipajang':''
  return `<article class="tile ${room?'room':''}"><div class="cover"><a href="#/${o.kind}/${o.id}" aria-label="${esc(o.title)}">${img(o)}</a>${heart(o.id)}${badge?`<span class="badge">${badge}</span>`:''}</div>
  <div class="tileText">${room?'<span class="placeKind">'+esc(o.category)+'</span>':''}<h3><a href="#/${o.kind}/${o.id}">${esc(room?o.name:o.title)}</a></h3>
  <p>${room?icon('MapPin',15)+' '+esc(o.city):esc(o.name)} <span>·</span> ${room?esc(o.title):esc(o.category)}</p>
  <div class="tileInfo">${room?dims(o):rupiah(o.rent)+'/bln'}<span>${room?'Anggaran '+rupiah(o.rent)+'/bln':dims(o)}</span></div></div>${extra}</article>`
}
const grid=(list,cls='')=>`<div class="gallery ${cls}">${list.map(x=>card(x)).join('')}</div>`
const blank=(title,sub='',cta='')=>`<div class="blank">${icon('Frame',30)}<h2>${esc(title)}</h2><p>${esc(sub)}</p>${cta}</div>`
function highlights(){
 const list=items('karya').filter(o=>o.status==='tersedia'&&o.available_to>=data.today)
 const picks=[1,13,14,11].map(n=>list.find(o=>(o.sourcePhoto||o.photo)==='assets/seni'+n+'.webp')).filter(Boolean)
 return [...picks,...list.filter(o=>!picks.includes(o))]
}
function roomHighlights(){
 const open=items('ruang').filter(x=>x.status==='tersedia'&&x.available_to>=data.today)
 const featured=[5,8,6,7,9,11,10,12].map(n=>open.find(x=>x.demo&&(x.sourcePhoto||x.photo)==='assets/ruang'+n+'.webp')).filter(Boolean)
 return [...open.filter(o=>!o.demo),...featured,...open.filter(o=>o.demo&&!featured.includes(o))]
}
const narrowRooms=matchMedia('(max-width:830px)')
// Narrow screens show a continuous row. Keep the arrows in sync with a finger swipe.
function bindRoomRail(){
 const wall=$('#walls'),count=$('#wallPage')
 if(!count)return ()=>{}
 let rail
 function mount(){
   rail?.removeEventListener('scroll',sync)
   const rooms=roomHighlights()
   if(!narrowRooms.matches){
     if(rail){
       wall.dataset.page=0
       wall.innerHTML=grid(rooms.slice(0,3),'three')
       count.textContent='1 / '+Math.ceil(rooms.length/3)
     }
     rail=null
     return
   }
   wall.innerHTML=grid(rooms,'three')
   rail=$('.gallery',wall)
   rail.addEventListener('scroll',sync,{passive:true})
   sync()
 }
 function sync(){
   if(!rail)return
   const {children,scrollLeft,scrollWidth,clientWidth}=rail
   const step=children[1].offsetLeft-children[0].offsetLeft
   const active=scrollWidth-clientWidth-scrollLeft<2?children.length-1:Math.round(scrollLeft/step)
   wall.dataset.page=Math.max(0,active)
   count.textContent=(Number(wall.dataset.page)+1)+' / '+children.length
 }
 mount()
 narrowRooms.addEventListener('change',mount)
 window.addEventListener('resize',sync)
 return ()=>{
   rail?.removeEventListener('scroll',sync)
   window.removeEventListener('resize',sync)
   narrowRooms.removeEventListener('change',mount)
 }
}
function turnCollection(step,room=false){
 if(room&&narrowRooms.matches){
   const rail=$('#walls .gallery'),slides=rail.children
   const index=(Number($('#walls').dataset.page)+step+slides.length)%slides.length
   rail.scrollTo({left:slides[index].offsetLeft-slides[0].offsetLeft,behavior:reduceMotion.matches?'auto':'smooth'})
   return
 }
 const list=room?roomHighlights():highlights(),size=room?3:4
 const pages=Math.ceil(list.length/size),panel=$(room?'#walls':'#picks')
 const page=(Number(panel.dataset.page)+step+pages)%pages
 panel.dataset.page=page
 panel.innerHTML=grid(list.slice(page*size,page*size+size),room?'three':'')
 $(room?'#wallPage':'#pickPage').textContent=(page+1)+' / '+pages
 if(!reduceMotion.matches)$('.gallery',panel).animate([
   {opacity:.35,transform:'translateX('+step*12+'px)'},{opacity:1,transform:'none'}
 ],{duration:380,easing:'ease-out'})
}
// Match the artwork in each photograph by its source. IDs can differ on PHP and Supabase.
function samplePhoto(kind,n){
 const source='assets/'+(kind==='ruang'?'ruang':'seni')+n+'.webp'
 return items(kind).find(o=>o.demo&&o.status==='tersedia'&&(o.sourcePhoto||o.photo)===source)
}
function heroGallery(){
 const scenes=[[7,1],[2,7],[3,6],[15,10]].map(([a,r],i)=>({
   art:samplePhoto('karya',a),room:samplePhoto('ruang',r),scene:i+1
 })).filter(s=>s.art&&s.room)
 if(!scenes.length)scenes.push({scene:1})
 return `<section class="hero" aria-label="Karya di ruang pamer" aria-roledescription="karusel">
   ${scenes.map(({art,room,scene},i)=>`<div class="scene scene${scene}${i?'':' current'}" aria-hidden="true"
     data-art="${art?.id||''}" data-room="${room?.id||''}" data-title="${esc(art?.title)}" data-by="${esc(art?.name)}" data-place="${esc(room?.name)}"></div>`).join('')}
   <div class="wrap heroInside"><div class="heroText"><h1><span>Temukan ruang</span> <span>untuk <em>karyamu.</em></span></h1>
   <p>Sewakan karyamu ke hotel, kafe, dan ruang publik. Atau pilih lukisan baru untuk tempatmu setiap bulan.</p>
   <div class="row"><a class="btn ivory" href="#/karya">Jelajahi Karya ${icon('ArrowUpRight',18)}</a><a class="btn glass" href="#/ruang">Cari Ruang Pamer</a></div></div>
   ${scenes[0].art?`<a class="spot"><span></span><i><b></b> ${icon('ArrowUpRight',15)}</i></a>
   <div class="heroCredit">
     <a class="caption"><strong></strong><span></span></a>
     <a class="previewLink">${icon('ScanLine',19)}Coba di Dinding</a>
   </div>`:''}
   </div>
 </section>`
}
function galleryHeading(title,kind,total){
 const room=kind==='ruang',pages=Math.ceil(total/(room?3:4))
 const action=room?'wallTurn':'turn',what=room?'Ruang':'Karya'
 return `<div class="sectionTop"><h2>${title}</h2>
   <a href="#/${kind}">Lihat semua ${icon('ArrowUpRight',17)}</a>
   ${pages>1?`<div class="row pages">${ib(action,'ChevronLeft',what+' sebelumnya',-1)}<span id="${room?'wallPage':'pickPage'}" aria-live="polite">1 / ${pages}</span>${ib(action,'ChevronRight',what+' berikutnya',1)}</div>`:''}</div>`
}
function wallShowcase(){
 const options=[5,3,6,7,10].map(n=>samplePhoto('ruang',n)).filter(r=>r?.area)
 const walls=options.map(room=>({room,works:matches(room,data).slice(0,3).map(m=>m.other)})).filter(o=>o.works.length===3)
 if(!walls.length)return ''
 return `<section class="tryWall" aria-labelledby="wallTitle"><div class="wrap">
   <div class="tryHeading"><div><span class="label">${icon('ScanLine',17)} Coba di Dinding</span>
     <h2 id="wallTitle">Satu ruang, <em>tiga suasana.</em></h2></div>
     <p>Pilih lukisan untuk melihatnya di dinding. Ketiganya muat dan tersedia setidaknya sebulan.</p>
   </div>
   <div class="tryLayout">
     <div class="tryStage">
       ${walls.map(({room,works},i)=>{
         const [cx,cy,w]=room.area
         return `<div class="tryScene" ${i?'hidden':''} data-room="${room.id}">
           ${img(room,'interior')}
           ${works.map((a,j)=>`<a class="hung${j?'':' chosenArt'}" href="#/karya/${a.id}" aria-label="Lihat ${esc(a.title)}" style="left:${cx*100}%;top:${cy*100}%;width:${w*a.w/room.w*100}%;aspect-ratio:${a.w}/${a.h}">${img(a)}</a>`).join('')}
         </div>`
       }).join('')}
       <button type="button" class="compare" aria-pressed="false">${icon('EyeOff',17)}${icon('Eye',17)}<span>Tanpa karya</span></button>
       <div class="roomBar">
        <div aria-live="polite">${walls.map(({room},i)=>`<a href="#/ruang/${room.id}" ${i?'hidden':''}>${icon('MapPin',17)} <span>${esc(room.name)} · ${esc(room.city)}</span>${icon('ArrowUpRight',15)}</a>`).join('')}</div>
        ${walls.length>1?`<button type="button" aria-label="Dinding sebelumnya">${icon('ChevronLeft',18)}</button><button type="button" aria-label="Dinding berikutnya">${icon('ChevronRight',18)}</button>`:''}
       </div>
     </div>
     <div class="tryList">
       ${walls.map(({room,works},i)=>`<div role="group" aria-label="Pilih lukisan di ${esc(room.name)}" ${i?'hidden':''}>
         ${works.map((a,j)=>`<button class="choice" type="button" data-art="${a.id}" aria-pressed="${!j}">
           <span class="choiceNo" aria-hidden="true">0${j+1}</span><img loading="lazy" src="${esc(a.photo)}" alt="">
           <span><strong>${esc(a.title)}</strong><small>${esc(a.name)} · ${dims(a)}</small></span>
           <span class="pickMark">${icon('Check',16)}</span>
         </button>`).join('')}
       </div>`).join('')}
       <div class="tryActions row">
         <a class="btn dark" href="#/preview/${walls[0].works[0].id}/${walls[0].room.id}">${icon('Move',17)} Atur posisi</a>
         <a class="textBtn" href="#/karya/${walls[0].works[0].id}">Lihat karya ${icon('ArrowUpRight',16)}</a>
       </div>
     </div>
   </div>
 </div></section>`
}
function home(){
 const featured=highlights(),walls=roomHighlights()
 return `${heroGallery()}
 <div class="wrap"><section class="section collection">${galleryHeading('Karya pilihan','karya',featured.length)}
 <div id="picks" data-page="0">${featured.length?grid(featured.slice(0,4)):blank('Belum ada karya','Jadilah seniman pertama yang mengunggah karya.',btn(me?'studio':'register','Mulai','btn dark'))}</div>
 </section>
 <section class="section separated collection">${galleryHeading('Ruang pamer','ruang',walls.length)}
 <div id="walls" data-page="0">${walls.length?grid(walls.slice(0,3),'three'):blank('Belum ada ruang pamer','Daftarkan dinding yang tersedia di tempatmu.',btn(me?'studio':'register','Mulai','btn dark'))}</div>
 </section></div>${wallShowcase()}`
}
function catalog(kind){
 const isArt=kind==='karya',all=items(kind),q=params().get('q')||''
 const unique=f=>[...new Set(all.map(x=>x[f]))].sort().map(v=>[v,v])
 const name=isArt?'Karya seni':'Ruang pamer'
 const cats=unique('category')
 const types=new Set(cats.map(([v])=>v))
 const choices=[...new Set([...venueTypes,...types])].filter(t=>types.has(t))
 let venue=!isArt&&types.has(params().get('jenis'))?params().get('jenis'):''
 const categoryBar=()=>`<div class="venueTabs" role="group" aria-label="Jenis tempat">
   ${['',...choices].map(t=>`<button type="button" data-type="${esc(t)}" aria-pressed="${t===venue}">${esc(t||'Semua')} <span>${all.filter(o=>!t||o.category===t).length}</span></button>`).join('')}
 </div>`
 main.innerHTML=`<div class="wrap page"><h1>${name}</h1>
 ${isArt?'':categoryBar()}
 <div class="filters${isArt?'':' roomFilter'}"><label class="search">${icon('Search')}<input type="search" id="q" placeholder="${isArt?'Cari judul, seniman, atau tag':'Cari tempat, kota, atau tag'}" aria-label="Cari" value="${esc(q)}"></label>
 ${select('city',[['','Semua kota'],...unique('city')],'','Kota')}
 ${isArt?select('category',[['','Semua medium'],...cats],'','Kategori'):''}
 ${select('sort',[['recent','Terbaru'],['az','Nama A–Z'],['low',isArt?'Sewa terendah':'Anggaran terendah'],['high',isArt?'Sewa tertinggi':'Anggaran tertinggi']],'','Urutkan')}</div>
 ${isArt?`<div class="row suggestions">${[...new Set(all.flatMap(x=>x.tags))].slice(0,9).map(t=>btn('tag',esc(t),'chip',esc(t))).join('')}</div>`:''}

 <div id="found" aria-live="polite"></div></div>`
 const input=$('#q')
 const tabs=$$('.venueTabs button')
 tabs.forEach(tab=>tab.onclick=()=>{
   venue=tab.dataset.type
   activeFilter()
   tab.scrollIntoView({block:'nearest',inline:'nearest',behavior:reduceMotion.matches?'instant':'smooth'})
 })
 activeFilter=(event)=>{
  if(event==='reset')venue=''
  if(!isArt){
    const url=new URLSearchParams()
    if(venue)url.set('jenis',venue)
    if(input.value.trim())url.set('q',input.value)
    const hash='#/ruang'+(url.size?'?'+url.toString():'')
    if(location.hash!==hash)history.replaceState(null,'',hash)
  }
  const f=k=>$('[name="'+k+'"]').value
  const terms=searchText(input.value)
  const matchType=isArt?f('category'):venue
  const possible=all.filter(o=>{
    const hay=searchText([o.title,o.city,o.name,o.category,o.description,...o.tags].join(' ')).join(' ')
    return terms.every(term=>hay.includes(term))&&(!f('city')||f('city')===o.city)
  })
  tabs.forEach(tab=>{
    const t=tab.dataset.type
    tab.setAttribute('aria-pressed',String(t===venue))
    $('span',tab).textContent=possible.filter(o=>!t||t===o.category).length
  })
  const list=possible.filter(o=>!matchType||matchType===o.category)
  const prop='rent',key=isArt?'title':'name'
  if(f('sort')==='az')list.sort((a,b)=>a[key].localeCompare(b[key],'id'))
  if(['low','high'].includes(f('sort')))list.sort((a,b)=>(a[prop]-b[prop])*(f('sort')==='low'?1:-1))
  $$('.suggestions button').forEach(b=>b.setAttribute('aria-pressed',terms.includes(normal(b.dataset.id))))
  $('#found').innerHTML=`<p class="count">${list.length} ${isArt?'karya':'ruang pamer'}</p>`+(list.length?grid(list,isArt?'':'three'):blank('Belum ada yang cocok','Coba kurangi tag atau ubah filter.',btn('reset','Hapus filter','btn line')))
 }
 input.oninput=activeFilter;$$('.filters select').forEach(el=>el.onchange=activeFilter);activeFilter()
 if(venue)$('.venueTabs [aria-pressed=true]')?.scrollIntoView({block:'nearest',inline:'nearest'})
}
function searchModal(kind='karya'){
  modal('Pencarian',`<form data-form="search" class="stack">
  <div class="segments"><label><input type="radio" name="type" value="karya" ${kind==='karya'?'checked':''}>Karya seni</label><label><input type="radio" name="type" value="ruang" ${kind==='ruang'?'checked':''}>Ruang pamer</label></div>
  <label class="search">${icon('Search')}<input autofocus name="q" type="search" placeholder="Judul, nama, kota, atau tag" aria-label="Kata kunci"></label>
  <button class="btn dark">Cari</button></form>`)
}
function exhibitions(o){
 const field=o.kind==='karya'?'art':'room'
 return (data.exhibitions||[]).filter(x=>x[field]===o.id)
   .sort((a,b)=>Number(!b.removed)-Number(!a.removed)||b.installed.localeCompare(a.installed))
}
function exhibitionList(o){
 const art=o.kind==='karya',list=exhibitions(o)
 const rows=list.map(h=>{
   const partner=item(art?h.room:h.art),visible=partner&&partner.status!=='arsip'
   const heading=art?h.venue:h.title
   const sub=art?[h.category,h.city]:[h.artist]
   const dates=h.removed?(h.installed===h.removed?dt(h.installed):range(h.installed,h.removed)):'Sejak '+dt(h.installed)
   const tag=visible?'a':'div'
   return `<li><${tag} ${visible?'href="#/'+partner.kind+'/'+partner.id+'"':''}>
     ${visible?img(partner):'<span class="archiveIcon">'+icon(art?'Store':'Frame')+'</span>'}
     <div><strong>${esc(heading)}</strong><p>${esc(sub.join(' · '))}</p><small>${h.removed?'':'<b>Sedang dipajang · </b>'}${dates}</small></div>
     ${visible?icon('ArrowUpRight',17):''}</${tag}></li>`
 })
 return `<section class="showHistory"><h2>${art?'Riwayat':'Karya yang pernah dipajang'} ${rows.length?'<span>'+rows.length+'</span>':''}</h2>
   ${rows.length?`<ol>${rows.slice(0,3).join('')}</ol>${rows.length>3?`<details><summary>Lihat ${rows.length-3} pameran lain</summary><ol>${rows.slice(3).join('')}</ol></details>`:''}`:
   '<p class="hint">Belum ada riwayat. Pameran tercatat setelah pemasangan dikonfirmasi.</p>'}</section>`
}
function listingActions(o,a,avail,mine){
 const held=o.status==='dipesan'
 const actions=[]
 if(!avail)actions.push(`<strong>${o.status==='terjual'?'Terjual':held?'Sudah dipesan':'Belum tersedia untuk sewa'}</strong>`)
 else if(mine||!me||me.role===roleForOffer(o))actions.push(btn('offer','Ajukan sewa','btn dark',o.id))
 const preview=`<a class="btn line" href="#/preview/${a?o.id+'/0':'0/'+o.id}">${icon('ScanLine',18)} Coba di Dinding</a>`
 if(!a)return `<div class="row actions">${actions.join('')}${preview}</div>`
 const t=data.threads?.find(t=>t.art===o.id&&t.buyer===me?.id)
 const open=t&&['diminta','ditawarkan','disepakati','diserahkan'].includes(t.phase)
 if(!mine&&(open||o.status==='tersedia'))actions.push(btn('beli',bagIcon+(open?'Lihat pesanan':'Beli karya'),actions.length&&avail?'btn line':'btn dark',o.id))
 const chat=mine?`<a class="btn line" href="#/studio/pesan">${chatIcon} Pesan pembeli</a>`:
   o.status==='arsip'?'':btn('chat',chatIcon+'Chat seniman','btn line',o.id)
 return `<div class="actions artActions"><div class="row">${actions.join('')}</div><div class="row">${chat}${preview}</div></div>`
}
function related(o){
 if(o.owner===me?.id&&matchSources().includes(o))return `<section class="section"><div class="sectionTop"><h2>${o.kind==='karya'?'Ruang yang cocok':'Karya yang cocok'}</h2><a href="#/match/${o.id}">Lihat Match</a></div>${matchCards(o,3)}</section>`
 const other=items(o.kind).filter(x=>x.id!==o.id&&x.owner===o.owner&&x.status==='tersedia')
 if(!other.length)return ''
 return `<section class="section"><div class="sectionTop"><h2>${o.kind==='karya'?'Karya':'Ruang'} lain dari ${esc(o.name)}</h2></div>${grid(other.slice(0,4))}</section>`
}
function detail(o){
 const a=o.kind==='karya', owner=person(o.owner),mine=o.owner===me?.id,heading=a?o.title:o.name
 const facts=[[a?'Medium':'Ruang',a?o.category:o.title],['Ukuran',dims(o)],['Lokasi',o.city],[a?'Tarif sewa':'Anggaran',rupiah(o.rent)+'/bulan'],[a?'Harga jual':'Komisi jika terjual',a?rupiah(o.price):o.commission+'%'],['Periode',range(o.available_from,o.available_to)]]
 const avail=o.status==='tersedia'&&o.available_to>=data.today
 const booked=data.bookings.filter(b=>b.art===o.id||b.room===o.id)
 const shown=booked.find(b=>b.displayed)
 const partner=shown&&item(a?shown.room:shown.art)
 return `<div class="wrap page"><a class="back" href="#/${o.kind}">${icon('ChevronLeft',16)} Semua ${a?'karya':'ruang pamer'}</a>
 <div class="detail"><div class="detailVisual"><div class="detailImg"><button class="enlarge" data-act="enlarge" data-id="${o.id}" aria-label="Perbesar gambar">${img(o)}<span>${icon('Expand',18)}</span></button>${heart(o.id)}</div>
 ${exhibitionList(o)}</div>
 <section><div class="label">${esc(o.category)}</div><h1>${esc(heading)}</h1>
 <a class="author" href="#/profil/${o.owner}">${icon('User',17)}${esc(o.name)}${icon('ChevronRight',15)}</a>
 <p class="desc">${esc(o.description)}</p>${tags(o)}
 <dl>${facts.map(([k,v])=>`<div><dt>${k}</dt><dd>${esc(v)}</dd></div>`).join('')}</dl>
 ${partner?`<p class="summary displayed">${a?'Sedang dipajang di':'Sedang memajang'} <a href="#/${partner.kind}/${partner.id}">${esc(a?partner.name:partner.title)}</a> · hingga ${dt(shown.date_to)}</p>`:''}
 ${booked.filter(b=>!b.displayed).map(b=>`<p class="hint">Dipesan untuk ${range(b.date_from,b.date_to)}</p>`).join('')}
 ${listingActions(o,a,avail,mine)}
 <div class="row toolsLine">${avail?btn('estimate',icon('CalendarDays',17)+' Hitung sewa','textBtn',o.id):''}${btn('qr',icon('QrCode',17)+' Kode QR','textBtn',o.id)}${btn('copy',icon('Share2',17)+' Bagikan','textBtn') }${a&&!o.demo&&o.status!=='terjual'?contactLink(owner,o):''}</div>
 </section></div>
 ${related(o)}</div>`
}
function contactLink(p,o){
 if(!me||!p?.contact)return ''
 const venue=o?.kind==='karya'&&item(data.bookings.find(b=>b.art===o.id&&b.displayed)?.room)
 const value=p.contact,msg='Halo '+p.name+', saya tertarik dengan '+(o?.title||'karya Anda')+' yang saya lihat di '+(venue?.name||'Musea')+'.'
 const href=value.includes('@')?'mailto:'+encodeURIComponent(value).replace('%40','@')+'?body='+encodeURIComponent(msg):'https://wa.me/'+value.replace(/^\+/,'').replace(/^0/,'62')+'?text='+encodeURIComponent(msg)
 return `<a class="textBtn" href="${esc(href)}" target="_blank" rel="noopener noreferrer">${icon('Mail',17)} Hubungi ${p.role==='kafe'?'tempat':'seniman'}</a>`
}
function profile(p){
 const list=data.items.filter(o=>o.owner===p.id&&o.status!=='arsip')
 return `<div class="wrap page"><div class="label">${roleLabel(p.role)}</div><h1>${esc(p.name)}</h1><p class="author">${icon('MapPin',16)} ${esc(p.city)}</p><p class="desc">${esc(p.bio)}</p><div class="row">${contactLink(p)}${btn('qr',icon('QrCode',17)+' QR profil','textBtn',0)}</div><section class="section">${list.length?grid(list):blank('Belum ada unggahan')}</section></div>`
}
function matchCards(o,max=100){
  const list=matches(o,data).filter(m=>!data.cloud||!m.other.demo).slice(0,max)
  if(!list.length)return blank('Belum ada pasangan yang tersedia','Cek ukuran karya dan periode yang ditawarkan.')
  return `<div class="gallery three">${list.map(m=>{
    const a=o.kind==='karya'?o:m.other,r=o.kind==='ruang'?o:m.other
    return card(m.other,`<div class="matchBox"><div class="row"><b>${m.score}% cocok</b>${m.local?'<span>Satu kota</span>':''}</div><p>${esc(m.common.join(' · ')||'Tidak ada tag yang sama')}</p><p>${range(...m.firstMonth)}</p><div class="row">${btn('pair','Ajukan sewa','textBtn',a.id+'-'+r.id)}<a class="textBtn" href="#/preview/${a.id}/${r.id}">${icon('ScanLine',17)} Coba di Dinding</a></div></div>`)
  }).join('')}</div>`
}
function picker(k,value,ownFirst=true){
 const list=items(k).filter(o=>o.status==='tersedia'||o.id===value)
 if(ownFirst)list.sort((a,b)=>Number(b.owner===me?.id)-Number(a.owner===me?.id))
 return select(k,list.map(o=>[o.id,(o.owner===me?.id?'Milikmu · ':'')+(k==='ruang'?o.name+' / ':'')+o.title]),value,k==='karya'?'Pilih karya':'Pilih ruang')
}
function matchPage(id){
 if(!me){
   main.innerHTML=blank('Masuk untuk memakai Match','Match mencarikan pasangan untuk karya atau ruang pamer milikmu.',btn('matchLogin','Masuk sebagai mitra','btn dark'))
   return
 }
 if(!canMatch()){
   main.innerHTML=blank('Jelajahi karya','Akun pembeli bisa mencoba lukisan di dinding dan mengobrol dengan seniman.','<a href="#/karya" class="btn dark">Lihat karya</a>')
   return
 }
 const sources=matchSources(),isRoom=me.role==='kafe'
 const active=sources.find(o=>o.id===+id)||sources[0]
 if(!active){
   const name=isRoom?'ruang pamer':'karya'
   main.innerHTML=blank('Tambahkan '+name+' dulu','Match memakai ukuran, tag, lokasi, dan jadwal dari '+name+' milikmu yang tersedia.',btn('new','Tambah '+name,'btn dark')+' <a class="btn line" href="#/studio">Buka Studio</a>')
   return
 }
 main.innerHTML=`<div class="wrap page"><div class="label">${icon('Sparkles',18)} MUSEA MATCH</div><h1>${isRoom?'Pilih karya untuk ruangmu':'Cari tempat untuk karyamu'}</h1>
 <div class="matchPanel">${img(active)}<div>
 <label>${isRoom?'Ruang pamer milikmu':'Karya milikmu'}
 ${select(active.kind,sources.map(o=>[o.id,o.title]),active.id,isRoom?'Ruang pamer milikmu':'Karya milikmu')}</label>
 <p class="hint">${dims(active)} · ${esc(active.city)} · ${esc(active.tags.join(', '))}</p></div></div>
 <details class="explain"><summary>Bagaimana Musea mengurutkan hasilnya?</summary><p>Musea menyaring karya yang muat dan tersedia setidaknya sebulan penuh pada jadwal ruang. Kecocokan tag menyumbang hingga 80 poin. Lokasi di kota yang sama menambah 20 poin. Persetujuan tetap di tangan seniman dan pemilik tempat.</p></details>
 ${matchCards(active)}</div>`
 $('.matchPanel select').onchange=e=>route('match/'+e.target.value)
}
function previewActions(a,r,m){
 if(me?.role==='pembeli')return btn('chat',chatIcon+'Chat seniman','btn dark',a.id)
 if(!me)return btn('offerRole','Ajukan sewa','btn dark',a.id+'-'+r.id)
 const owned=a.owner===me.id||r.owner===me.id
 if(data.cloud&&(a.demo||r.demo)&&!(a.demo&&r.demo))return '<small>Pilih dua unggahan asli untuk mengajukan sewa.</small>'
 if(!owned)return btn('offer','Ajukan sewa','btn dark',me.role==='kafe'?a.id:r.id)
 return m.reason?'':btn('pair','Ajukan sewa','btn dark',a.id+'-'+r.id)
}
function preview(artId,roomId){
 const pick=(kind,id,exampleId)=>{
   const list=items(kind)
   return list.find(o=>o.id===+id)||list.find(o=>o.owner===me?.id&&o.status==='tersedia')||
     list.find(o=>o.demo&&o.id===exampleId&&o.status==='tersedia')||list.find(o=>o.status==='tersedia')||list[0]
 }
 const a=pick('karya',artId,1)
 const r=pick('ruang',roomId,8)
 if(!a||!r||!r.area||a.kind!=='karya'){main.innerHTML=blank('Belum ada pasangan untuk dicoba','Perlu satu karya dan satu ruang pamer.');return}
 const m=pair(a,r,data)
 const personal=canMatch()&&(me.id===a.owner||me.id===r.owner)
 main.innerHTML=`<div class="wrap page"><h1>Coba di dinding</h1>
 <div class="wallPage"><section><div class="stage"><img class="behind" alt="${esc(r.title)}" src="${esc(r.photo)}"><div class="zone"><button class="piece" aria-label="Geser lukisan atau gunakan tombol panah"><img alt="${esc(a.title)}" src="${esc(a.photo)}" draggable="false"></button></div></div>
 <div class="wallControls"><label class="check"><input type="checkbox" checked id="boundary"> Batas ruang</label>
 ${btn('center',icon('AlignCenterHorizontal',17)+' Tengah','textBtn') }${btn('hideArt',icon('EyeOff',17)+' Tanpa karya','textBtn')}</div></section>
 <section class="stack side">
 <label>Ruang pamer${picker('ruang',r.id)}<small>${dims(r)} · ${esc(r.city)}</small></label>
 <label>Karya seni${picker('karya',a.id)}<small>${dims(a)} · ${esc(a.name)}</small></label>
 <div class="summary ${m.reason?'warning':''}"><strong>${!m.fits?'Ukuran melebihi dinding':personal?m.reason||(m.score+'% cocok · Muat di dinding'):'Muat di dinding'}</strong><p id="spacing">${m.fits?'Geser karya untuk mengatur posisi.':'Pilih karya yang lebih kecil atau ruang lain.'}</p></div>
 ${previewActions(a,r,m)}
 <small>Sewa ${rupiah(a.rent)}/bulan · Anggaran ${rupiah(r.rent)}/bulan</small>
 <small>Simulasi 2D mengikuti ukuran yang dimasukkan. Periksa ukuran asli sebelum pemasangan.</small>
 </section></div></div>`
 const stage=$('.stage'),zone=$('.zone'),piece=$('.piece'),wall=$('.behind')
 const [x,y,w]=r.area
 let centerX=.5,centerY=.5
 const rw=a.w/r.w,rh=a.h/r.h
 const limit=(v,size)=>Math.min(1-size/2,Math.max(size/2,v))
 function position(mx,my){
   if(!m.fits)return
   centerX=limit(mx,rw);centerY=limit(my,rh)
   piece.style.left=centerX*100+'%';piece.style.top=centerY*100+'%'
   $('#spacing').textContent=`Sisa kiri ${Math.round((centerX-rw/2)*r.w)} cm dan kanan ${Math.round((1-centerX-rw/2)*r.w)} cm. Geser untuk mengatur posisi.`
 }
 function draw(){
   if(!wall.naturalWidth)return
   Object.assign(zone.style,{left:x*100+'%',top:y*100+'%',width:w*100+'%',height:w*wall.naturalWidth/wall.naturalHeight*r.h/r.w*100+'%'})
   Object.assign(piece.style,{width:rw*100+'%',height:rh*100+'%'})
   if(!m.fits)zone.classList.add('over')
 }
 wall.onload=draw;draw()
 drag(piece,(dx,dy)=>{const b=zone.getBoundingClientRect();position(centerX+dx/b.width,centerY+dy/b.height)})
 piece.onkeydown=e=>arrows(e,(x,y)=>position(centerX+x/r.w,centerY+y/r.h))
 $('#boundary').onchange=e=>zone.classList.toggle('clear',!e.target.checked)
 $('[data-act="center"]').onclick=()=>position(.5,.5)
 $('[data-act="hideArt"]').onclick=e=>{
   piece.hidden=!piece.hidden
   e.currentTarget.innerHTML=piece.hidden?icon('Eye',17)+' Dengan karya':icon('EyeOff',17)+' Tanpa karya'
 }
 $$('select',main).forEach(s=>s.onchange=()=>route('preview/'+$('[name="karya"]').value+'/'+$('[name="ruang"]').value))
}
function drag(el,fn){
 let hold
 el.onpointerdown=e=>{if(e.button!==0)return;el.setPointerCapture(e.pointerId);hold=e}
 el.onpointermove=e=>{if(hold&&hold.pointerId===e.pointerId){fn(e.clientX-hold.clientX,e.clientY-hold.clientY);hold=e}}
 el.onlostpointercapture=()=>hold=null
}
function arrows(e,fn){
 const d={ArrowLeft:[-1,0],ArrowRight:[1,0],ArrowUp:[0,-1],ArrowDown:[0,1]}[e.key]
 if(d){e.preventDefault();fn(...d)}
}
function offer(id){
 const o=item(id)
 if(!o||o.status!=='tersedia')return flash('Karya atau ruang belum tersedia.')
 if(data.cloud&&o.demo){
   location.assign('/?demo=1#/'+o.kind+'/'+id+'?aksi=offer')
   return
 }
 const intent={type:'offer',value:id}
 if(!me)return auth('login',intent)
 const mine=me.id===o.owner
 if(!canMatch()||(!mine&&me.role!==roleForOffer(o))){
   if(data.demo)return auth('login',intent)
   return modal('Peran tidak sesuai',`<p>Pengajuan ini perlu akun ${roleLabel(roleForOffer(o)).toLowerCase()}. Kamu masuk sebagai ${roleLabel(me.role).toLowerCase()}.</p><a class="btn dark" href="#/studio">Buka Studio</a>`)
 }
 const art=o.kind==='karya'
 const options=mine
   ? matches(o,data).map(m=>m.other).filter(x=>x.owner!==me.id&&(!data.cloud||!x.demo))
   : matchSources().sort((a,b)=>a.id-b.id)
 if(!options.length){
   if(mine)return modal('Ajukan sewa',`<div class="stack"><p>Belum ada ${art?'ruang pamer':'karya'} dengan ukuran dan jadwal yang sesuai untuk ${esc(o.title)}.</p><a class="btn dark" href="#/${art?'ruang':'karya'}">Jelajahi ${art?'ruang pamer':'karya'}</a></div>`)
   const kind=art?'ruang pamer':'karya'
   return modal('Ajukan sewa',`<div class="stack"><p>Tambahkan ${kind} milikmu yang tersedia untuk mengirim pengajuan.</p>${btn('new','Tambah '+kind,'btn dark')}</div>`)
 }
 const label=mine?(art?'Pilih ruang pamer':'Pilih karya'):(art?'Ruang milikmu':'Karya milikmu')
 const choices=options.map(x=>[x.id,(mine?x.name+' · ':'')+x.title])
 const listing=x=>`<div class="mini orderArt">${img(x)}<div><strong>${esc(x.title)}</strong><p>${esc(x.name)} · ${esc(x.city)}</p><small>${dims(x)} · ${x.kind==='ruang'?'Anggaran ':''}${rupiah(x.rent)}/bulan</small></div></div>`
 modal('Ajukan sewa',`<div class="stack">${listing(o)}
   <label>${label}${select('partner',choices,options[0].id,label)}</label>
   <div id="next" aria-live="polite"></div></div>`)
 const s=$('select',dialog)
 s.onchange=()=>{
   const other=item(s.value),a=art?o:other,r=art?other:o,m=pair(a,r,data)
   $('#next').innerHTML=`<div class="stack">${listing(other)}
     ${m.reason?`<p class="warning">${esc(m.reason)}</p>`:`<small>Jadwal tersedia mulai ${dt(m.firstMonth[0])}. Kedua pihak perlu menyetujui pengajuan.</small>${btn('pair','Atur sewa','btn dark',a.id+'-'+r.id)}`}
     <a class="btn line" href="#/preview/${a.id}/${r.id}">Coba di Dinding</a></div>`
 }
 s.onchange()
}
const plusDays=(s,n)=>new Date(Date.parse(s)+n*86400000).toISOString().slice(0,10)
function qr(id){
 const o=id?item(id):null
 const link=new URL(location.href)
 if(o)link.hash='/'+o.kind+'/'+o.id
 const label=o?.title||person(path()[1])?.name
 const qr=window.qrcode(0,'M');qr.addData(link.href);qr.make()
 const n=qr.getModuleCount(),c=document.createElement('canvas')
 c.width=c.height=(n+8)*12
 const ctx=c.getContext('2d');ctx.fillStyle='white';ctx.fillRect(0,0,c.width,c.height);ctx.fillStyle='#142e20'
 for(let i=0;i<n;i++)for(let j=0;j<n;j++)if(qr.isDark(i,j))ctx.fillRect((j+4)*12,(i+4)*12,12,12)
 const png=c.toDataURL()
 const local=['127.0.0.1','localhost','[::1]'].includes(location.hostname)
 modal('Kode QR',`<div class="stack qr"><strong>${esc(label)}</strong><img alt="Kode QR untuk ${esc(label)}" src="${png}"><small>${esc(link.href)}</small>
 ${local?'<p class="summary">Alamat ini hanya bisa dibuka di laptop ini. Untuk uji dengan HP, buka Musea lewat alamat jaringan yang bisa diakses HP, lalu buat ulang QR.</p>':''}
 <a class="btn dark" href="${png}" download="musea-${o?o.kind+'-'+id:'profil-'+Number(path()[1])}.png">${icon('Download',18)} Unduh PNG</a></div>`)
}
let afterAuth
function auth(type,action=null){
 afterAuth=action
 const reg=type==='register'
 modal(reg?'Daftar di Musea':authPrompt(action),`<form class="stack" data-form="${type}">
  ${reg?`${authRoles(action)}
  <label>Nama tampilan<input name="name" required maxlength="70" autocomplete="name"></label>
  <label>Kota<input name="city" required maxlength="60" placeholder="Jakarta Barat"></label>
  <label>Kontak publik (opsional)<input name="contact" placeholder="WhatsApp atau email" maxlength="150"></label>`:''}
  ${data.cloud?`<label>${reg?'Nama pengguna':'Nama pengguna atau email akun'}<input name="username" autocomplete="username" autocapitalize="none" spellcheck="false" required ${reg?'minlength="4" maxlength="30" pattern="[a-zA-Z0-9_]{4,30}"':'maxlength="150"'} placeholder="ruangnala">${reg?'<small>4–30 huruf, angka, atau garis bawah. Gunakan nama ini saat masuk.</small>':''}</label>`:'<label>Email akun<input name="email" type="email" autocomplete="username" required maxlength="150"></label>'}
  <label>Kata sandi<input name="password" type="password" minlength="8" maxlength="72" autocomplete="${reg?'new':'current'}-password" placeholder="Minimal 8 karakter" required></label>
  <button class="btn dark">${reg?'Buat akun':'Masuk'}</button>
  ${btn(reg?'login':'register',reg?'Sudah punya akun? Masuk':'Belum punya akun? Daftar','textBtn centered')}
  ${!reg&&data.demo?`<div class="demo"><small>Pilih akun demo lokal</small><div class="fields">${btn('demo','Seniman','btn line',1)}${btn('demo','Pemilik tempat','btn line',5)}${btn('demo','Pembeli','btn line',90001)}</div></div>`:''}
  ${data.cloud?(reg?'<small>Simpan nama pengguna dan kata sandimu. Pemulihan lewat email belum tersedia. Nama tampilan, kota, dan kontak publik akan terlihat di profil.</small>':'<a class="btn line" href="/?demo=1">Coba mode demo tanpa akun</a>'):''}</form>`)
}
function editProfile(){
 modal('Edit profil',`<form data-form="profile" class="stack"><label>Nama tampilan<input name="name" required maxlength="70" value="${esc(me.name)}"></label><label>Kota<input name="city" required maxlength="60" value="${esc(me.city)}"></label>
 <label>Kontak publik<input name="contact" maxlength="150" value="${esc(me.contact)}" placeholder="Email atau WhatsApp"><small>Tampil di profil agar pengunjung bisa menghubungimu.</small></label>
 <label>Profil singkat<textarea name="bio" maxlength="600">${esc(me.bio)}</textarea></label><button class="btn dark">Simpan profil</button></form>`)
}
function editListing(id){
 const o=mine().find(x=>x.id===id)||{},art=me.role==='seniman'
 const field=(label,k,v,other='')=>`<label>${label}<input name="${k}" value="${esc(v)}" ${other} required></label>`
 modal((id?'Edit ':'Tambah ')+(art?'karya':'ruang pamer'),`<form class="stack" data-form="listing" enctype="multipart/form-data">
 <input type="hidden" name="id" value="${o.id||0}">
 <label>${art?'Foto karya, tanpa latar':'Foto dinding dari depan'}<input name="photo" type="file" accept="image/png,image/jpeg,image/webp" ${id?'':'required'}><small>JPG, PNG, atau WebP hingga 6 MB.</small></label>
 <div class="fields">${field(art?'Judul karya':'Nama ruang','title',o.title,art?'maxlength="80"':'maxlength="80" placeholder="Lobi utama"')}${art?field('Medium','category',o.category,'maxlength="40" placeholder="Cat minyak"'):`<label>Jenis tempat<input name="category" list="venueTypes" value="${esc(o.category)}" placeholder="Hotel, restoran, galeri…" required maxlength="40"><datalist id="venueTypes">${venueTypes.map(t=>'<option value="'+esc(t)+'"></option>').join('')}</datalist></label>`}</div>
 ${art?'':'<small>Pilih jenis tempat atau ketik sendiri. Daftarkan setiap dinding secara terpisah, misalnya lobi dan ruang makan hotel.</small>'}
 <div class="fields">${field('Lebar (cm)','w',o.w|| (art?80:200),'type="number" min="1" max="2000"') }${field('Tinggi (cm)','h',o.h||(art?80:120),'type="number" min="1" max="2000"')}</div>
 <div class="calibration" hidden><div class="stage"><img alt="Foto yang akan diunggah" class="behind" id="sample">${art?'':'<button type="button" class="zone edit" aria-label="Geser area dinding">Area pamer</button>'}</div>
 ${art?'':'<label>Lebar area pada foto<input type="range" min="1" max="99" value="65"><small>Geser kotak untuk menandai bidang yang diukur. Sesuaikan lebarnya dengan penggeser.</small></label>'}</div>
 <input name="area" type="hidden">
 <div class="fields">${field('Kota','city',o.city||me.city,'maxlength="60"')}${art?field('Harga jual (Rp)','price',o.price??0,'type="number" min="0" max="99999999999"'):field('Komisi tempat (%)','commission',o.commission??10,'type="number" min="0" max="100"')}</div>
 ${field(art?'Sewa per bulan (Rp)':'Anggaran sewa per bulan (Rp)','rent',o.rent??200000,'type="number" min="1" max="999999999"')}
 <small>${art?'Isi harga jual 0 jika ingin membahasnya langsung. Tarif sewa bisa dinegosiasikan.':'Anggaran membantu seniman mengajukan harga. Komisi hanya berlaku bila pemilik tempat membantu penjualan.'}</small>
 <label>${art?'Tag karya':'Tag karya yang dicari'}<input name="tags" value="${esc(o.tags?.join(', '))}" maxlength="300" required placeholder="Hijau, Alam, Lanskap"><small>Pisahkan dengan koma. Maksimal 10 tag.</small></label>
 <div class="fields">${field('Tersedia mulai','start',o.available_from||data.today,'type="date"')}${field('Sampai','end',o.available_to||plusDays(data.today,180),'type="date"')}</div>
 <label>${art?'Cerita di balik karya':'Keterangan dan syarat pemasangan'}<textarea name="description" maxlength="1000">${esc(o.description)}</textarea></label>
 <button class="btn dark">${id?'Simpan perubahan':art?'Terbitkan karya':'Terbitkan ruang pamer'}</button></form>`,'wider')
 const form=$('form',dialog),photo=$('#sample'),box=$('.zone.edit'),slider=$('[type="range"]',form)
 let [x,y,w]=o.area||[.5,.36,.65]
 function place(){
   if(!box||!photo.naturalWidth)return
   const factor=(+form.elements.h.value||1)/(+form.elements.w.value||1)*photo.naturalWidth/photo.naturalHeight
   w=Math.min(+slider.value/100,.995/factor)
   const h=w*factor
   x=Math.max(w/2,Math.min(1-w/2,x));y=Math.max(h/2,Math.min(1-h/2,y))
   Object.assign(box.style,{left:x*100+'%',top:y*100+'%',width:w*100+'%',height:h*100+'%'})
   form.elements.area.value=JSON.stringify([x,y,w])
 }
 if(box){
   slider.value=w*100
   drag(box,(dx,dy)=>{x+=dx/photo.width;y+=dy/photo.height;place()})
   box.onkeydown=e=>arrows(e,(dx,dy)=>{x+=dx*.01;y+=dy*.01;place()})
   slider.oninput=form.elements.w.oninput=form.elements.h.oninput=place
 }
 photo.onload=()=>{
   $('.calibration').hidden=false
   photo.parentElement.style.maxWidth=Math.min(460,innerHeight*.55*photo.naturalWidth/photo.naturalHeight)+'px'
   place()
   if(photo.src.startsWith('blob:'))URL.revokeObjectURL(photo.src)
 }
 photo.onerror=()=>{$('.error',dialog).textContent='Foto tidak bisa dibuka.'}
 if(o.photo)photo.src=o.photo
 form.elements.photo.onchange=e=>{
   const file=e.target.files[0];if(!file)return
   if(file.size>6291456){$('.error',dialog).textContent='Foto maksimal 6 MB.';e.target.value='';return}
   $('.error',dialog).textContent=''
   photo.src=URL.createObjectURL(file)
 }
}
function studio(tab='koleksi'){
 const artist=me.role==='seniman',buyer=me.role==='pembeli',own=mine()
 if(buyer)tab='pesan'
 const group=p=>p.state==='menunggu'?(p.recipient===me.id?'masuk':'terkirim'):p.state==='diterima'?'aktif':'riwayat'
 const choices=buyer?[]:[['koleksi',artist?'Karyaku':'Ruangku'],['masuk','Masuk'],['terkirim','Terkirim'],['aktif','Sewa aktif'],['riwayat','Riwayat']]
 choices.push(['pesan','Pesan & pembelian'])
 const filtered=data.requests.filter(x=>group(x)===tab)
 const add=buyer?'<a class="btn dark" href="#/karya">Jelajahi karya</a>':btn('new',icon('Plus',19)+(artist?'Tambah karya':'Tambah ruang'),'btn dark')
 return `<div class="wrap page"><div class="studioTop"><div><div class="label">STUDIO · ${roleLabel(me.role)}</div><h1>${esc(me.name)}</h1>
 <div class="row toolsLine">${buyer?'':`<a class="textBtn" href="#/profil/${me.id}">Profil publik</a>`}${btn('profile','Edit profil','textBtn') }${btn('logout',icon('LogOut',16)+' Keluar','textBtn')}</div></div>${add}</div>
 <nav class="dashnav">${choices.map(([id,n])=>`<a class="${tab===id?'current':''}" href="#/studio/${id}">${n} (${id==='koleksi'?own.length:id==='pesan'?(data.threads||[]).length:data.requests.filter(p=>group(p)===id).length})</a>`).join('')}</nav>
 ${tab==='pesan'?messages().list():tab==='koleksi'?own.length?own.map(o=>`<div class="record"><div class="mini">${img(o)}<div><strong>${esc(o.title)}</strong><p>${dims(o)} · ${esc(o.status)}</p><small>${range(o.available_from,o.available_to)}</small></div></div>
 <div class="row">${o.status==='tersedia'?`<a class="textBtn" href="#/match/${o.id}">${icon('Sparkles',16)}Match</a>`:''}
 <a href="#/${o.kind}/${o.id}" class="textBtn">Lihat</a>
 ${artist?btn('qr',icon('QrCode',16)+' QR','textBtn',o.id):''}
 ${btn('edit','Edit','textBtn',o.id)}
 ${btn('manage','Status','textBtn',o.id)}</div></div>`).join(''):blank(artist?'Belum ada karya':'Belum ada ruang','Lengkapi unggahan pertama untuk menggunakan Match.'):
 filtered.length?filtered.map(leases().proposalRow).join(''):blank('Belum ada '+({masuk:'pengajuan masuk',terkirim:'pengajuan terkirim',aktif:'pameran',riwayat:'riwayat'}[tab]),'Lihat rekomendasi untuk unggahanmu.',`<a href="#/match" class="btn line">Buka Match</a>`)}</div>`
}
function manage(o){
 modal('Status '+o.title,`<form data-form="status" class="stack"><input type="hidden" name="id" value="${o.id}">${select('status',[['tersedia','Tersedia'],...(o.kind==='karya'?[['terjual','Terjual']]:[]),['arsip','Arsipkan']],o.status,'Status')}<p class="hint">Mengarsipkan atau menandai terjual membatalkan pengajuan yang masih menunggu. Entri arsip hanya terlihat di studio dan riwayat terkait.</p><button class="btn dark">Perbarui status</button></form>`)
}
function estimate(o){
 const art=o?.kind==='karya'
 const value=o?.rent||225000
 modal('Simulasi sewa',`<div class="stack" id="estimate">
   ${o?`<div class="mini">${img(o)}<div><strong>${esc(o.title)}</strong><p>${esc(o.name)} · ${art?'Tarif':'Anggaran'} ${rupiah(value)}/bulan</p></div></div>`:''}
   <div class="fields"><label>Durasi${select('duration',Array.from({length:12},(_,i)=>[i+1,i+1+' bulan']),2,'Durasi')}</label>
   <label>Sewa per bulan (Rp)<input type="number" name="fee" min="1" max="999999999" value="${value}" required></label></div>
   <label class="check"><input type="checkbox" name="change" checked> Ganti karya tiap bulan</label>
   <div class="fields"><label>Ongkir PP per karya (Rp)<input type="number" name="shipping" min="0" max="99999999" value="50000" required></label>
   <label>Ongkir dibayar${select('payer',[['kafe','Pemilik tempat'],['seniman','Seniman']],'kafe','Penanggung ongkir')}</label></div>
   <div class="estimateTotal" aria-live="polite"></div>
   <small>Ongkir mencakup antar dan kembali. Rotasi memakai karya berbeda dari satu seniman. Simulasi ini belum memeriksa jadwal atau mengirim tawaran.</small>
   ${canMatch()?'<a href="#/match" class="btn dark">Buka Match</a>':o?`<a href="#/preview/${art?o.id+'/0':'0/'+o.id}" class="btn dark">Coba di Dinding</a>`:'<a href="#/karya" class="btn dark">Jelajahi karya</a>'}
 </div>`,'wider')
 const panel=$('#estimate'),field=name=>$('[name="'+name+'"]',panel)
 function calculate(){
   const months=+field('duration').value,rotate=field('change'),out=$('.estimateTotal',panel)
   rotate.disabled=months===1
   rotate.closest('label').hidden=rotate.disabled
   if(!field('fee').validity.valid||!field('shipping').validity.valid){
     out.textContent='Masukkan sewa dan ongkir dalam rupiah penuh. Isi 0 untuk pengiriman gratis.'
     return
   }
   const cycles=rotate.checked?months:1
   const sum=totals(+field('fee').value,months,+field('shipping').value,cycles,field('payer').value)
   const lines=[['Sewa '+months+' bulan',sum.rent],['Ongkir PP untuk '+cycles+' karya',sum.transport],['Total biaya penyewa',sum.pay],['Seniman setelah ongkir',sum.earn]]
   out.innerHTML='<dl>'+lines.map(([label,n])=>`<div><dt>${label}</dt><dd>Rp${n.toLocaleString('id-ID')}</dd></div>`).join('')+'</dl>'+(sum.earn<0?'<small>Ongkir melebihi nilai sewa. Seniman perlu menutup selisihnya.</small>':'')
 }
 panel.oninput=calculate
 calculate()
}
function guide(){
 const Q=[
 ['Bagaimana cara ikut pameran?','Buat akun seniman. Tambahkan foto, ukuran termasuk bingkai, tag, tarif sewa, harga jual dan tanggal ketersediaan di Studio. Pilih ruang lewat Match, lalu klik Ajukan sewa. Pemilik tempat juga bisa mengundangmu.'],
 ['Apa yang perlu disiapkan pemilik tempat?','Foto dinding dari depan dan ukur area yang bisa dipakai. Tambah ruang di Studio. Tandai area pada foto, tentukan tanggal, anggaran bulanan dan komisi jika terjual. Daftarkan setiap posisi pajang secara terpisah.'],
 ['Tempat apa saja yang bisa bergabung?','Hotel, restoran, kafe, perpustakaan, toko buku, kantor, dan ruang komunitas bisa bergabung. Saat mendaftar, pilih Pemilik tempat. Di Studio, tambahkan foto dan ukuran setiap dinding yang tersedia.'],
 ['Kapan riwayat pajang muncul?','Saat pemasangan dikonfirmasi, nama tempat, kota, dan tanggal tampil di halaman karya. Halaman tempat menampilkan karya dan senimannya. Tanggal akhir dicatat saat karya dikirim kembali. Nominal, alamat serah terima, dan foto kondisi hanya tersedia bagi kedua pihak.'],
 ['Apa beda pencarian dan Match?','Pencarian memakai kata yang kamu ketik. Match memeriksa ukuran dan tanggal, lalu mengurutkan pasangan yang tersedia berdasarkan tag dan kota. Setelah masuk, seniman memilih karyanya sendiri dan pemilik tempat memilih ruangnya sendiri.'],
 ['Apa manfaatnya bagi kedua pihak?','Pemilik tempat bisa memperbarui suasana tanpa membeli setiap lukisan. Seniman menerima uang sewa meski karyanya tidak terjual. Dua bulan dengan tarif Rp200.000 per bulan menghasilkan sewa Rp400.000. Ongkir dibahas terpisah.'],
 ['Bagaimana kalau harganya belum cocok?','Buka Studio, pilih Masuk, lalu Tinjau tawaran. Pilih Tawar ulang untuk mengubah tarif, periode, biaya kirim, pemasangan dan ketentuan. Hanya versi terakhir yang bisa disetujui. Kedua pihak dapat mencetak kesepakatan.'],
 ['Bisakah lukisan diganti setiap bulan?','Pilih durasi minimal dua bulan dan Ganti karya tiap bulan. Tentukan lukisan berbeda dari seniman yang sama untuk setiap bulan. Satu harga bulanan berlaku untuk seluruh paket. Biaya pengiriman pulang-pergi dihitung per lukisan. Untuk seniman berbeda, buat sewa berikutnya di tanggal yang kosong.'],
 ['Siapa yang mengantar dan memasang?','Sepakati sejak awal apakah seniman mengantar, pemilik tempat mengambil atau keduanya memakai kurir. Setelah sepakat, catat alamat serah terima dan pengembalian di rincian privat. Pemilik tempat membayar langsung. Seniman mengonfirmasi dana dan penyerahan. Pemilik tempat memeriksa kondisi, lalu penanggung pemasangan mencatat bahwa karya sudah dipajang.'],
 ['Bagaimana jika karya rusak atau sewa berakhir?','Gunakan Lapor kendala untuk menjeda proses dan mencatat masalah. Pelapor dapat mencatat penyelesaian setelah kedua pihak sepakat. Ketika masa pajang habis, pemilik tempat mencatat pengiriman kembali. Seniman memeriksa kondisi dan mengonfirmasi penerimaan. Setelah itu rotasi berikutnya dimulai atau sewa ditutup.'],
 ['Bagaimana pengunjung bisa membeli?','Pindai kode QR untuk melihat karya, harga, dan riwayat tanpa perlu masuk. Pilih Chat seniman atau Beli karya, lalu masuk. Akun pembeli bisa memesan karya asli atau meminta versi modifikasi. Tinjau biaya dan waktu pengerjaan di chat sebelum setuju. Pembayaran dilakukan langsung ke seniman.'],
 ['Bagaimana komisi dihitung?','Jika lukisan seharga Rp1.000.000 terjual dengan komisi 10%, pemilik tempat menerima Rp100.000 dan seniman Rp900.000. Musea hanya mencatat kesepakatan dan tidak menangani dana.']]
 const steps=[
   ['Siapkan profil','Unggah foto karya dari depan. Cantumkan medium, ukuran termasuk bingkai, kota, harga sewa per bulan, dan tanggal kosong. Tambahkan beberapa karya bila ingin menawarkan rotasi.','Pilih jenis tempat, misalnya hotel atau restoran. Foto dinding dari depan dan tandai area pajang. Ukur lebar dan tinggi bidang kosong, lalu isi anggaran, jadwal, dan komisi penjualan. Daftarkan tiap bidang sebagai ruang terpisah.','Nala punya dua lukisan. Kopi Sela menyediakan dinding 200 × 115 cm untuk satu lukisan sekaligus.'],
   ['Coba di dinding','Pilih karya di Match untuk melihat tempat yang muat dan punya setidaknya satu bulan kosong. Bandingkan tag dan kota, lalu geser lukisan di foto dinding.','Pilih ruang di Match. Bandingkan harga dan kecocokan tag, lalu periksa jarak lukisan dari meja atau lampu di Coba di Dinding. Pastikan ukuran aslinya sebelum memasang.','Menjelang Pulang berukuran 150 × 80 cm. Jika dipasang di tengah, tersisa 25 cm di setiap sisi.'],
   ['Kirim penawaran','Buka ruang pamer lalu pilih Ajukan sewa. Tentukan tanggal mulai, durasi dan tarif. Untuk rotasi, pilih karya berbeda milikmu pada tiap bulan. Periksa ongkir sebelum mengirim.','Pilih Ajukan sewa di halaman karya, lalu pilih dinding milikmu. Tentukan durasi, ganti karya tiap bulan bila perlu, dan isi biaya kirim pulang-pergi untuk setiap lukisan.','Kopi Sela menawarkan dua bulan dengan tarif Rp225.000 per bulan dan pergantian lukisan setelah bulan pertama.'],
   ['Tawar dan sepakati','Buka Studio dan tinjau tawaran masuk. Periksa nominal yang kamu terima, metode pengiriman, komisi jika terjual, pemasangan, dan tanggung jawab kerusakan. Gunakan Tawar ulang untuk mengubah syarat.','Bandingkan versi terbaru dengan tawaran sebelumnya. Periksa biaya sewa dan ongkir, penanggung pemasangan serta ketentuan perawatan. Persetujuan mengunci jadwal dan membatalkan tawaran yang bentrok.','Nala menawar Rp250.000 per bulan. Dengan ongkir Rp50.000 per karya ditanggung Kopi Sela, total biaya sewa dan pengiriman Rp600.000 dan Nala menerima Rp500.000.'],
   ['Alamat dan pembayaran','Tunggu pemilik tempat mencatat titik penerimaan. Masukkan alamat pengembalian dan koordinasikan pembayaran langsung. Konfirmasi dana setelah memeriksa nominal yang diterima.','Masukkan titik serah, jam penerimaan, dan penerima di rincian kerja sama. Setelah seniman mengisi tujuan pengembalian, bayar sewa langsung ke seniman dan catat referensinya. Ongkir terpisah.','Kopi Sela mencatat pembayaran sewa dua bulan di awal. Musea mencatat konfirmasi kedua pihak. Pada mode demo gunakan data fiktif tanpa transfer.'],
   ['Antar dan periksa','Lindungi sudut bingkai, foto kondisi karya sebelum dibungkus, lalu serahkan sesuai metode yang disepakati. Catat waktu dan penerima atau nama kurir serta resi.','Periksa kemasan, permukaan lukisan dan sudut bingkai saat tiba. Simpan foto kondisi. Bila ada kerusakan, laporkan kendala sebelum melanjutkan ke pemasangan.','Seniman mengirim lukisan pertama dengan kurir. Riwayat mencatat waktu penyerahan dan kondisi saat Kopi Sela menerima paket.'],
   ['Pajang dan pasang QR','Jika kamu bertugas memasang, konfirmasi lokasi dan foto hasilnya. Riwayat pajang akan muncul di halaman karya dan tempat. Bagikan QR agar pengunjung bisa membaca cerita dan menghubungimu tanpa login.','Pasang sesuai kesepakatan, catat kondisi, dan letakkan QR di samping karya. Bila terjual, gunakan persentase komisi yang disepakati. Pembeli menerima karya setelah masa sewa selesai.','Dengan harga jual Rp3.750.000 dan komisi 10%, Kopi Sela mendapat Rp375.000 jika lukisan terjual melalui tempat tersebut.'],
   ['Kembalikan atau rotasi','Periksa kondisi karya yang dikembalikan sebelum menutup periode. Jika ada kendala, catat dan sepakati solusinya. Setelah penerimaan dikonfirmasi, lanjutkan pengiriman berikutnya atau tutup sewa.','Di akhir periode, dokumentasikan kondisi, kemas ulang dan kembalikan sesuai metode yang disepakati. Catat bukti penyerahan dan ganti QR ketika lukisan berikutnya dipasang.','Setelah Nala mengonfirmasi Menjelang Pulang kembali, Pasang Sore dikirim untuk bulan kedua. Sewa selesai saat karya terakhir diterima kembali.']
 ]
 const cafe=me?.role==='kafe'
 return `<div class="wrap page"><div class="guideLead"><h1>Cara kerja Musea</h1><div class="row">${btn('estimate','Hitung sewa','btn line')}${canMatch()?'<a href="#/match" class="btn dark">Coba Match</a>':'<a href="#/karya" class="btn dark">Jelajahi karya</a>'}</div></div>
 <div class="guideTour">
 <section><div class="segments" role="group" aria-label="Panduan untuk">
 ${['Seniman','Pemilik tempat'].map((role,i)=>`<button type="button" data-act="guideRole" data-id="${i}" aria-pressed="${Boolean(i)===cafe}">${icon(i?'Store':'Brush',18)} ${role}</button>`).join('')}</div>
 <ol class="journey">${steps.map(([name,artist,venue,example],i)=>`<li><details name="stages" ${i===0?'open':''}><summary><span>0${i+1}</span>${name}${icon('ChevronDown',18)}</summary>
 <div class="instructions"><p data-for="0" ${cafe?'hidden':''}>${artist}</p><p data-for="1" ${cafe?'':'hidden'}>${venue}</p>
 <p class="example">${example}</p></div></details></li>`).join('')}</ol></section>
 <aside class="guideScene"><div class="guideStill"></div><div class="guideNote"><span class="label">Rotasi · 2 bulan</span><h2>Satu dinding, <em>dua lukisan.</em></h2>
 ${[7,6].map((id,i)=>`<div class="exampleArt"><div class="sampleArt"></div><div><small>Bulan ${i+1}</small><strong>${i?'Pasang Sore':'Menjelang Pulang'}</strong></div>${item(id)?.demo&&item(8)?.demo?`<a href="#/preview/${id}/8" aria-label="Pratinjau bulan ${i+1}">${icon('ArrowUpRight',20)}</a>`:''}</div>`).join('')}
 </div></aside></div>
 <div class="guide"><h2>Pertanyaan umum</h2><section>${Q.map(([q,a],i)=>`<details ${!i?'open':''}><summary>${q}${icon('Plus',18)}</summary><p>${a}</p></details>`).join('')}</section></div></div>`
}
function render(scroll=true){
 close();unbind();unbind=()=>{}
 revealObserver?.disconnect()
 let [k,id,id2]=path()
 if(k==='utama')k=''
 chrome(k)
 const o=item(id)
 document.title=(o&&['ruang','karya'].includes(k)?o.title:pageTitle[k]||'Karya seni dan ruang pamer')+' · Musea'
 if(!k)main.innerHTML=home()
 else if(k==='karya'||k==='ruang'){
   if(id)main.innerHTML=o?.kind===k?detail(o):blank('Entri tidak tersedia')
   else catalog(k)
 }else if(k==='match')matchPage(id)
 else if(k==='preview')preview(id,id2)
 else if(k==='profil'){
   const p=data.people.find(p=>p.id===+id);main.innerHTML=p?profile(p):blank('Profil tidak ditemukan')
 }else if(k==='simpan'){
   const list=data.items.filter(o=>favorite(o.id)&&o.status!=='arsip')
   main.innerHTML=`<div class="wrap page"><h1>Tersimpan</h1><p class="desc">${me?'Koleksi favorit di akunmu.':'Simpanan di browser ini. Setiap akun memiliki daftar sendiri.'}</p>${list.length?grid(list):blank('Belum ada simpanan','Tekan ikon hati pada karya atau ruang pilihanmu.',`<a class="btn dark" href="#/karya">Jelajahi Karya</a>`)}</div>`
 }else if(k==='pesan'){
   if(!me){main.innerHTML=blank('Masuk untuk membuka pesan','','<button class="btn dark" data-act="login">Masuk</button>');auth('login')}
   else{
     main.innerHTML=messages().page(id,id2)
     const log=$('.messages')
     if(log)log.scrollTop=log.scrollHeight
     const field=$('.composer textarea')
     if(field)field.onkeydown=e=>{
       if(e.key==='Enter'&&!e.shiftKey&&!e.isComposing&&matchMedia('(pointer:fine)').matches){
         e.preventDefault();field.form.requestSubmit()
       }
     }
     chrome(k)
   }
 }else if(k==='studio'){
   if(me)main.innerHTML=studio(id)
   else{main.innerHTML=blank('Studio','Masuk untuk mengelola karya, ruang, dan kerja sama.',btn('login','Masuk','btn dark'));auth('login')}
 }else if(k==='kerja'){
   if(me) main.innerHTML=leases().page(id)
   else{main.innerHTML=blank('Kesepakatan sewa','Masuk untuk melihat rinciannya.',btn('login','Masuk','btn dark'));auth('login')}
 }else if(k==='panduan')main.innerHTML=guide()
 else main.innerHTML=blank('Halaman tidak ditemukan','',`<a class="btn dark" href="#/">Beranda</a>`)
 if(scroll)window.scrollTo(0,0)
 syncHeader()
 main.classList.toggle('enter',scroll&&!!k)
 if(['karya','ruang'].includes(k)&&id&&!data.cloud&&['beli','chat','offer'].includes(params().get('aksi'))){
   const next=params().get('aksi')
   history.replaceState(null,'','#/'+k+'/'+id)
   if(item(id))auth('login',{type:next,value:+id})
 }
 if(!k){
   const stopRail=bindRoomRail(),stopShowcase=bindShowcase(main,dialog,reduceMotion)
   if(scroll)revealHome()
   unbind=()=>{stopRail();stopShowcase()}
 }
}
async function act(b){
 const v=b.dataset.id,id=+v
 switch(b.dataset.act){
  case 'top':main.focus({preventScroll:true});window.scrollTo({top:0,behavior:reduceMotion.matches?'instant':'smooth'});break
  case 'guideRole':
    $$('[data-act="guideRole"]').forEach(el=>el.setAttribute('aria-pressed',String(el===b)))
    $$('.instructions [data-for]').forEach(el=>el.hidden=el.dataset.for!==v)
    if(!$('.journey details[open]'))$('.journey details').open=true
    break
  case 'turn':turnCollection(id);break
  case 'wallTurn':turnCollection(id,true);break
  case 'estimate':estimate(item(id));break
  case 'enlarge':modal(item(id).title,img(item(id)),'lightbox');break
  case 'login':case 'register':auth(b.dataset.act,dialog.open?afterAuth:null);break
  case 'matchLogin':auth('login',{type:'match'});break
  case 'studio':route('studio');break
  case 'logout':await save('logout',{},'Kamu sudah keluar','');break
  case 'demo':await save('demo',{id},'Akun demo aktif','studio');break
  case 'profile':editProfile();break
  case 'manage':manage(item(id));break
  case 'new':case 'edit':editListing(id);break
  case 'pair':if(!me)auth('login',{type:'pair',value:v});else if(canMatch())leases().proposal(v);break
  case 'offerRole':{
    const [a,r]=v.split('-').map(item)
    modal('Ajukan sewa',`<div class="stack"><p>Pilih peranmu untuk melanjutkan.</p>
      ${btn('offer','Pemilik tempat','btn dark',a.id)}
      <small>Sewa “${esc(a.title)}” untuk ruang milikmu.</small>
      ${btn('offer','Seniman','btn line',r.id)}
      <small>Tawarkan karyamu ke ${esc(r.name)}.</small></div>`)
    break
  }
  case 'offer':offer(id);break
  case 'beli':case 'chat':messages().start(id,b.dataset.act);break
  case 'askArt':messages().suggest(id);break
  case 'tradeSwitch':await messages().swap(v);break
  case 'tradeStep':messages().step(v);break
  case 'lease':leases().action(v);break
  case 'print':window.print();break
  case 'switchDemo':{
    const [id,deal]=v.split('-')
    await save('demo',{id},'Akun demo diganti','kerja/'+deal)
    break
  }
  case 'qr':qr(id);break
  case 'copy':try{await navigator.clipboard.writeText(location.href);flash('Tautan disalin')}catch{modal('Tautan',`<input readonly value="${esc(location.href)}">`);$('input',dialog).select()}break
  case 'close':close();break

  case 'menu':setMenu(b.getAttribute('aria-expanded')!=='true');break
  case 'search':searchModal(path()[0]==='ruang'?'ruang':'karya');break
  case 'heart':await saveHeart(id);break
  case 'reset':$('#q').value='';$$('.filters select').forEach(s=>s.selectedIndex=0);activeFilter('reset');break
  case 'tag':{
    const input=$('#q'),q=input.value.split(/[\s,#]+/).filter(Boolean)
    input.value=(q.some(t=>normal(t)===normal(v))?q.filter(t=>normal(t)!==normal(v)):[...q,v]).join(' ')
    activeFilter();break
  }
 }
}
document.addEventListener('click',e=>{
 const b=e.target.closest('[data-act]')
 if(!e.target.closest('.burger'))setMenu(false)
 if(b)act(b).catch(problem)
 const link=e.target.closest('a')
 if(link&&link.getAttribute('href')===location.hash){
   close()
   if(header.contains(link))window.scrollTo({top:0,behavior:reduceMotion.matches?'instant':'smooth'})
 }
})
document.addEventListener('submit',async e=>{
 const f=e.target;if(!f.dataset.form)return;e.preventDefault()
 const op=f.dataset.form,fields=new FormData(f)
 if(op==='listing'&&me?.role==='kafe'){
   const label=String(fields.get('category')||'').trim()
   fields.set('category',venueTypes.find(t=>normal(t)===normal(label))||label)
 }
 if(op==='search')return route(fields.get('type')+'?q='+encodeURIComponent(fields.get('q')))
 const configs={
   trade:[fields.get('action')==='pesan'?'Pesan terkirim':'Pesanan diperbarui',r=>'pesan/'+r.art+'/'+r.buyer],
   login:['Berhasil masuk','studio'],register:['Akun dibuat','studio'],listing:['Unggahan disimpan','studio'],
   respond:['Status kerja sama diperbarui','kerja/'+fields.get('id')],
   progress:['Konfirmasi tersimpan','kerja/'+fields.get('id')],
   counter:['Tawaran baru dikirim',r=>'kerja/'+r.id],
   propose:['Tawaran sewa dikirim',r=>'kerja/'+r.id],profile:['Profil diperbarui','studio'],status:['Status diperbarui','studio']
 }
 const submit=e.submitter||$('button[type="submit"],button:not([type])',f)
 if(globalBusy)return
 const composing=f.classList.contains('composer')
 if(composing&& !fields.get('text')?.trim())return flash('Tulis pesan terlebih dahulu.')
 if(submit)submit.disabled=true
 try{
   await save(op,fields,...configs[op])
   if(composing){
     const next=$('.composer textarea')
     if(next&&next.form.dataset.key===f.dataset.key){
       if(f.elements.text.value!==fields.get('text'))next.value=f.elements.text.value
       next.focus({preventScroll:true})
     }
   }
 }catch(error){problem(error)}finally{if(submit)submit.disabled=false}
})
window.addEventListener('hashchange',()=>{if(data)render()})
let busyRefresh=false
async function refresh(){
 if(!data||globalBusy||busyRefresh||dialog.open||document.hidden)return
 busyRefresh=true
 try{
   const prev=JSON.stringify(data)
   await load()
   if(!dialog.open&&prev!==JSON.stringify(data)){
     const field=$('.composer textarea'),log=$('.messages')
     const focused=field&&document.activeElement===field
     const reading=log&&log.scrollHeight-log.scrollTop-log.clientHeight>75
     render(false)
     const next=$('.composer textarea')
     if(field&&next&&field.form.dataset.key===next.form.dataset.key){
       next.value=field.value
       if(focused){next.focus({preventScroll:true});next.setSelectionRange(field.selectionStart,field.selectionEnd)}
       if(reading)$('.messages').scrollTop=log.scrollTop
     }
   }
 }catch{}finally{busyRefresh=false}
}
window.addEventListener('focus',refresh)
setInterval(()=>{if(path()[0]==='pesan'&&me)refresh()},5500)
setInterval(()=>{if(['studio','kerja'].includes(path()[0]))refresh()},12000)
load().then(()=>render()).catch(e=>{
 main.innerHTML=blank('Galeri belum bisa dibuka',e.message,`<button class="btn dark" id="retry">Coba lagi</button>`)
 $('#retry').onclick=()=>location.reload()
 console.error(e)
})
