import {readFile, writeFile, mkdir, copyFile, readdir} from 'node:fs/promises'
import {fileURLToPath} from 'node:url'
import process from 'node:process'
process.chdir(fileURLToPath(new URL('../',import.meta.url)))

// Serve only the allow-listed files. Neither PHP nor working data belong in the hosted demo.
const entries = [
  'index.html','inbox.js','showcase.js','icons.js','logo.svg','match.js','rental.css','rental.js','style.css',
  'assets/hero.webp','assets/hero2.webp','assets/hero3.webp','assets/hero4.webp',
  ...Array.from({length:16},(_,i)=>'assets/seni'+(i+1)+'.webp'),
  ...Array.from({length:12},(_,i)=>'assets/ruang'+(i+1)+'.webp'),
  ...['DM-LICENSE.txt','Lucide-LICENSE.txt','QR-LICENSE.txt','Serif-LICENSE.txt','dm.woff2','italic.woff2','serif.woff2','qrcode.js'].map(x=>'vendor/'+x)
]
const allowed=new Set([...entries,'app.js','demo.js','fixtures.json'])
await mkdir('dist/assets',{recursive:true})
await mkdir('dist/vendor',{recursive:true})
async function inspect(folder='') {
  for(const file of await readdir('dist/'+folder,{withFileTypes:true})){
    const path=folder+file.name
    if(file.isDirectory()&&['vendor','assets'].includes(path))await inspect(path+'/')
    else if(!file.isFile()||!allowed.has(path))throw Error('Berkas tak terduga di dist/ '+path)
  }
}
await inspect()
for(const path of entries)await copyFile('public/'+path,'dist/'+path)
await writeFile('dist/demo.js',(await readFile('demo/demo.js','utf8')).replaceAll("from '../public/","from './"))
const seed=JSON.parse(await readFile('demo/fixtures.json','utf8'))
const works=JSON.parse(await readFile('app/collection.json','utf8'))
for(const work of works){
  const {name,city}=seed.people.find(p=>p.id===work.owner)
  seed.items.unshift({...work,name,city,kind:'karya',commission:0,area:null,status:'tersedia',demo:1})
}
const venues=JSON.parse(await readFile('app/venues.json','utf8'))
for(const v of venues){
  seed.people.push({id:v.owner,role:'kafe',name:v.name,city:v.city,bio:v.description,contact:'',demo:1,builtin:true})
  seed.items.unshift({...v,kind:'ruang',price:0,status:'tersedia',demo:1})
}
for(const o of seed.items)o.builtin=true
for(const p of seed.people)p.builtin=true
const records=JSON.parse(await readFile('app/exhibitions.json','utf8'))
seed.exhibitions=records.map(([a,r,installed,removed])=>{
  const art=seed.items.find(x=>x.photo==='assets/seni'+a+'.webp')
  const room=seed.items.find(x=>x.photo==='assets/ruang'+r+'.webp')
  if(!art||!room||art.w>room.w||art.h>room.h)throw Error('Periksa ukuran pameran '+a+'/'+r)
  return {art:art.id,room:room.id,installed,removed,sample:true,venue:room.name,city:room.city,category:room.category,title:art.title,artist:art.name}
})
await writeFile('dist/fixtures.json',JSON.stringify(seed))
let app=await readFile('public/app.js','utf8')
const replaceBlock=(start,end,replacement)=>{
  const i=app.indexOf(start),j=app.indexOf(end,i)
  if(i===-1||j<i)throw Error('Periksa batas modul '+start)
  app=app.slice(0,i)+replacement+'\n'+app.slice(j)
}
replaceBlock('async function request(','async function load(', '')
app="import {request} from './demo.js'\n"+app
replaceBlock('function auth(type,action=null){','function editProfile(){',await readFile('demo/access.txt','utf8'))
replaceBlock(' <label>Kontak publik<input',' <label>Profil singkat<textarea','')
app=app.replace('Mode demo · Profil, tempat, dan karya di sini bersifat fiktif.', 'Demo · Perubahan hanya tersimpan di browser ini.')
  .replace('Akun dibuat','Profil demo dibuat')
  .replace('const label=o?.title||person(path()[1])?.name',`const label=o?.title||person(path()[1])?.name
 if(o?!o.builtin:!person(path()[1])?.builtin)return modal('Tersimpan di browser ini','<p>QR lintas perangkat tersedia untuk karya dan profil bawaan. Unggahan demo hanya tersimpan di browser ini.</p>')`)
  .replace("case 'copy':try{", "case 'copy':if(!item(path()[1])?.builtin)return flash('Unggahan ini hanya tersedia di browser ini.');try{")
if(/api\.php|type="password"/.test(app))throw Error('Demo masih bergantung pada server lokal.')
await writeFile('dist/app.js',app)
const rental=(await readFile('public/rental.js','utf8'))
 .replace('Akun demo dapat dibuka siapa saja di laptop ini. Gunakan alamat, foto, dan data pembayaran fiktif saat mencoba.', 'Demo di browser ini. Gunakan data fiktif dan jangan melakukan pembayaran.')
 .replace('Sampaikan rekening pembayaran secara pribadi ke pemilik tempat.', 'Gunakan lokasi fiktif saat simulasi.')
 .replace('Lakukan pembayaran ', 'Simulasikan pembayaran ')
 .replace('langsung ke seniman. Catat tanggal, nominal dan referensi singkat.', 'ke seniman tanpa transfer sungguhan. Masukkan tanggal dan referensi fiktif.')
 .replace('Cek dana masuk ', 'Simulasikan penerimaan ')
 .replace('di rekeningmu. Catat tanggal dan nominal yang benar-benar diterima.', 'dengan tanggal dan nominal fiktif.')
 .replace('Hanya kedua pihak yang dapat membaca riwayat.','Catatan demo hanya disimpan oleh browser ini.')
await writeFile('dist/rental.js',rental)
const html=(await readFile('public/index.html','utf8')).replace('<meta charset="utf-8">','<meta charset="utf-8">\n <meta name="robots" content="noindex,nofollow">')
await writeFile('dist/index.html',html)
await inspect()
console.log('Musea demo ready in dist/ · '+allowed.size+' public files')
