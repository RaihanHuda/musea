import {readFile,writeFile,cp,rename,rm} from 'node:fs/promises'
import {transaction,database} from './db.mjs'
import {seedCatalog} from './seed.mjs'

// Offline and online builds use different output folders. Never copy private working data.
await import('../demo/build.mjs')
const read=path=>readFile(path,'utf8')
const seed=JSON.parse(await read('dist/fixtures.json'))
if(process.env.POSTGRES_URL){
  try{
    const sql=await read('cloud/schema.sql')
    await transaction(async c=>{await c.query(sql);await seedCatalog(c,seed)})
    console.log('Postgres ready · catalog synchronized')
  }catch(e){
    console.error('Database setup failed',e.code||e.name)
    process.exitCode=1
  }finally{await database().end()}
}else if(process.env.VERCEL_ENV==='production')throw Error('Connect Supabase before production deployment')
const temp='web-build'
await rm(temp,{recursive:true,force:true})
await cp('dist',temp,{recursive:true})
await rename(temp+'/app.js',temp+'/classroom.js')
await cp('cloud/client.js',temp+'/client.js')
const source=await read('public/app.js')
const app="import {request} from './client.js'\n"+source.slice(0,source.indexOf('async function request('))+source.slice(source.indexOf('async function load('))
await writeFile(temp+'/app.js',app)
await writeFile(temp+'/rental.js',await read('public/rental.js'))
await writeFile(temp+'/index.html',(await read('dist/index.html')).replace('src="app.js"','src="start.js"'))
await writeFile(temp+'/start.js',`const demo=new URLSearchParams(location.search).get('demo')==='1'
const verified=location.hash.includes('access_token=')
const expired=location.hash.includes('error_description=')
if(verified||expired)history.replaceState(null,'',location.pathname+location.search+'#/')
if(demo){
  const a=document.createElement('a')
  a.className='leaveDemo'
  a.href='/'
  a.textContent='Mode demo · Kembali ke situs utama'
  document.body.prepend(a)
  await import('./classroom.js')
}else{
  await import('./app.js')
  if(verified||expired){
    const info=document.createElement('div')
    info.className='leaveDemo'
    info.setAttribute('role','status')
    info.textContent=verified?'Email dikonfirmasi. Silakan masuk dengan akunmu.':'Tautan tidak berlaku. Coba masuk atau minta tautan baru.'
    document.body.prepend(info)
  }
}`)
