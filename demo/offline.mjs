// Generate one portable demo from the same public assets as the Vercel build.
import './build.mjs'
import {readFileSync, writeFileSync} from 'node:fs'
import {createHash} from 'node:crypto'
import {Script} from 'node:vm'

const read=path=>readFileSync('dist/'+path,'utf8')
const uri=path=>{
  if(!/^(?:logo\.svg|assets\/\w+\.webp|vendor\/\w+\.woff2)$/.test(path))throw Error(path)
  const mime=path.endsWith('svg')?'image/svg+xml':path.endsWith('woff2')?'font/woff2':'image/webp'
  return 'data:'+mime+';base64,'+readFileSync('dist/'+path).toString('base64')
}
function moduleSource(name) {
  return read(name+'.js').replace(/^(?:import .*|export \{.*)\n/gm,'').replace(/^export /gm,'')
}
const catalog=JSON.parse(read('fixtures.json'))
for(const item of catalog.items){item.sourcePhoto=item.photo;item.photo=uri(item.photo)}
const demo=moduleSource('demo')
  .replace(/const fresh = async [\s\S]*?let initial/,()=> 'const fresh = async () => ('+JSON.stringify(catalog)+')\nlet initial')
  .replace("indexedDB.open('musea-classroom'", "indexedDB.open('musea-offline-v1'")
const app=moduleSource('app')
  .replace('src="logo.svg"', 'src="'+uri('logo.svg')+'"')
  .replace(/function qr\(id\)\{[\s\S]*?let afterAuth/, `function qr(){
    modal('Demo offline','<p>Kode QR dan tautan karya tersedia setelah Musea punya alamat web publik. Untuk menunjukkan demo ini, bagikan file MUSEA.html.</p>')
  }
  let afterAuth`)
  .replace(/^  case 'copy':.*$/m,"  case 'copy':qr();break")
  .replace('Demo · Perubahan hanya tersimpan di browser ini.', 'Demo offline · Gunakan data fiktif. Perubahan hanya ada di browser ini.')
const storage=`function availableStorage(key){
  try{const s=window[key];s.getItem('musea-actor');return s}catch{
    const m=new Map()
    return {getItem:k=>m.get(k)??null,setItem:(k,v)=>m.set(k,String(v))}
  }
}
const sessionStorage=availableStorage('sessionStorage'),localStorage=availableStorage('localStorage')`
const js=['(()=>{',"'use strict'",storage,moduleSource('icons'),moduleSource('match'),moduleSource('showcase'),moduleSource('inbox'),
  'const {totals,rentals}=(()=>{'+moduleSource('rental')+'\nreturn {totals,rentals}})()',
  'const request=(()=>{'+demo+'\nreturn request})()',app,'})()'].join('\n;\n').replace(/\r\n?/g,'\n')
new Script(js)
if(/<\/script|\bfetch\(|location\.href|api\.php|navigator\.clipboard/i.test(js))throw Error('Periksa paket offline')
const css=(read('style.css')+'\n'+read('rental.css')).replace(/url\(((?:assets|vendor)\/\w+\.(?:webp|woff2))\)/g,
  (_,path)=>'url('+uri(path)+')')
const digest=createHash('sha256').update(js).digest('base64')
const html=read('index.html')
  .replace(/ <link rel="preload"[\s\S]*?<\/head>/,()=>'<style>'+css+'</style>\n</head>')
  .replace('href="logo.svg"','href="'+uri('logo.svg')+'"')
  .replace("default-src 'self'; connect-src 'self'; font-src 'self';","default-src 'none'; connect-src 'none'; font-src data:;")
  .replace("script-src 'self'", "script-src 'sha256-"+digest+"'")
  .replace('</body>',()=>'<script>'+js+'</script>\n</body>')
  .replace('<title>Musea ·','<title>Musea offline ·')
writeFileSync('MUSEA.html',html)
console.log('MUSEA.html siap dibuka langsung dari browser')
