export function ensure(ok,message='Periksa kembali isian.',status=422){
  if(!ok)throw Object.assign(Error(message),{status})
}
export function validate(op,input,role){
  const v={}
  function text(k,max,min=0){
    const s=input[k]??''
    ensure(typeof s==='string'&&!s.includes('\0')&&s.trim().length>=min&&s.length<=max)
    return v[k]=s.trim()
  }
  function number(k,max=2147483647,min=1){
    const s=text(k,15,1),n=Number(s)
    ensure(/^\d+$/.test(s)&&n<=max&&n>=min,'Periksa angka pada formulir.')
    v[k]=s
    return n
  }
  function choice(k,options){
    ensure(options.includes(text(k,30,1)),'Pilihan tidak sesuai.')
  }
  function date(k){
    const s=text(k,10,10)
    ensure(/^(20|21)\d\d-\d\d-\d\d$/.test(s)&&!isNaN(Date.parse(s))&&new Date(s).toISOString().slice(0,10)===s,'Periksa tanggal.')
  }
  if(['login','register'].includes(op)){
    if(op==='login'&&input.email&&!input.username){
      ensure(/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(text('email',150,5)),'Email tidak sesuai.')
    }else{
      const name=text('username',30,1)
      ensure(/^[a-zA-Z0-9_]{4,30}$/.test(name),'Gunakan 4–30 huruf, angka, atau garis bawah untuk nama pengguna.')
      v.username=name.toLowerCase()
    }
    ensure(typeof input.password==='string'&&input.password.length>=8&&input.password.length<=72,'Gunakan 8–72 karakter.')
    v.password=input.password
  }
  if(['profile','register','onboard'].includes(op)){
    text('name',70,1);text('city',60,1)
    if(op!=='profile')choice('role',['kafe','seniman','pembeli'])
    text('bio',600)
    if(text('contact',150))ensure(/^(\+?\d{8,16}|[^\s@]+@[^\s@]+\.[^\s@]+)$/.test(v.contact),'Gunakan nomor WhatsApp atau alamat email.')
  }
  if(['save','status','counter','respond','progress'].includes(op))number('id')
  if(op==='trade'){
    number('art');number('buyer')
    choice('action',['pesan','minta','tawar','setuju','batal','ditolak','serah','terima'])
    text('text',1200)
    if(v.action!=='pesan')number('revision',2147483647,0)
    if(v.action==='tawar')number('amount',99999999999)
    if(v.action==='minta'){choice('mode',['asli','custom']);choice('method',['ambil','kirim'])}
    if(['setuju','serah','terima'].includes(v.action))choice('consent',['1'])
  }
  if(op==='save')choice('value',['0','1'])
  if(op==='status')choice('status',role==='seniman'?['arsip','tersedia','terjual']:['arsip','tersedia'])
  if(op==='listing'){
    number('id',2147483647,0)
    for(const [k,n] of Object.entries({title:80,category:40,city:60,tags:300}))text(k,n,1)
    text('description',1000)
    number('w',2000);number('h',2000);number('rent',999999999)
    date('start');date('end')
    if(role==='kafe'){
      number('commission',100,0)
      let area
      try{area=JSON.parse(text('area',150,1))}catch{}
      ensure(Array.isArray(area)&&area.length===3&&area.every(x=>Number.isFinite(x)&&x>0&&x<=1)&&area[0]>=area[2]/2-.001&&area[0]+area[2]/2<=1.001,'Tandai area dinding pada foto.')
    }else number('price',99999999999,0)
  }
  if(['counter','respond','progress'].includes(op))number('revision')
  if(['propose','counter'].includes(op)){
    number('art');number('room');date('start')
    const n=number('months',12)
    number('rate',999999999);number('shipping',99999999,0);number('commission',100,0)
    choice('rotate',['0','1']);choice('delivery',['kurir','antar','ambil'])
    for(const k of ['installer','payer'])choice(k,['seniman','kafe'])
    choice('consent',['1']);text('care',500,1);text('note',500)
    if(v.rotate==='1')for(let i=1;i<n;i++)number('piece'+i)
  }
  if(op==='respond'){
    choice('state',['diterima','ditolak','dibatalkan'])
    if(v.state==='diterima')choice('consent',['1'])
    else text('note',500,1)
  }
  if(op==='progress'){
    choice('action',['lokasi','tujuan','bayar','lunas','kirim','terima','pasang','kembali','pulang','kendala','pulih','mintabatal','setujubatal','lanjut'])
    text('note',700,1);text('tracking',100)
  }
  return v
}
