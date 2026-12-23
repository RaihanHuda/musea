import {randomUUID,createHmac} from 'node:crypto'
import sharp from 'sharp'
import {transaction} from '../cloud/db.mjs'
import {catalog,canViewPhoto,change,createProfile,countAttempts} from '../cloud/service.mjs'
import {ensure,validate} from '../cloud/validate.mjs'

const root=process.env.SUPABASE_URL
const apiKey=process.env.SUPABASE_PUBLISHABLE_KEY||process.env.SUPABASE_ANON_KEY
const service=process.env.SUPABASE_SECRET_KEY||process.env.SUPABASE_SERVICE_ROLE_KEY
const accessName='__Host-musea-id',refreshName='__Host-musea-refresh'

const serviceHeaders={apikey:service,...(service?.startsWith('sb_secret_')?{}:{Authorization:'Bearer '+service})}
async function auth(path,body,token){
  const headers={...(path==='admin/users'?serviceHeaders:{apikey:apiKey}),'Content-Type':'application/json'}
  if(token)headers.Authorization='Bearer '+token
  const r=await fetch(root+'/auth/v1/'+path,{method:body?'POST':'GET',headers,body:body?JSON.stringify(body):undefined})
  if(r.status===429)ensure(false,'Terlalu banyak percobaan. Tunggu sebelum mencoba lagi.',429)
  if(r.status>=500)ensure(false,'Layanan akun belum merespons. Coba beberapa saat lagi.',503)
  return {ok:r.ok,data:await r.json().catch(()=>({}))}
}
function cookies(res,s){
  const pack=(name,value,age)=>name+'='+(value||'')+'; Path=/; HttpOnly; Secure; SameSite=Lax; Max-Age='+(value?age:0)
  res.setHeader('Set-Cookie',[pack(accessName,s?.access_token,s?.expires_in||3600),pack(refreshName,s?.refresh_token,1209600)])
}
async function identity(req,res){
  const access=req.cookies[accessName],refresh=req.cookies[refreshName]
  if(access){
    const r=await auth('user',null,access)
    if(r.ok)return r.data.id
  }
  if(refresh){
    const r=await auth('token?grant_type=refresh_token',{refresh_token:refresh})
    if(r.ok){cookies(res,r.data);return r.data.user.id}
  }
  if(access||refresh)cookies(res)
  return null
}
async function signIn(op,body,req,res){
  const signup=op==='register'
  const {email,username,password,...metadata}=validate(op,body)
  const addr=req.headers['x-vercel-forwarded-for']||req.headers['x-real-ip']||req.socket?.remoteAddress||'local'
  const key=createHmac('sha256',service).update(op+'|'+addr).digest('hex')
  const attempts=await transaction(c=>countAttempts(c,key))
  ensure(attempts<=(signup?6:35),'Terlalu banyak percobaan. Coba lagi dalam 15 menit.',429)

  // The alias is only a Supabase Auth identifier. It can never be a user's real contact address.
  const alias=username&&('u-'+username+'@users.musea.invalid')
  if(signup){
    ensure(alias&&!email,'Pilih nama pengguna.')
    const created=await auth('admin/users',{email:alias,password,email_confirm:true,user_metadata:metadata})
    if(!created.ok){
      const code=created.data.error_code
      ensure(!['email_exists','user_already_exists'].includes(code),'Nama pengguna sudah dipakai. Coba nama lain atau masuk.')
      ensure(false,'Akun belum dibuat. Periksa nama pengguna dan gunakan kata sandi yang lebih kuat.')
    }
  }
  const r=await auth('token?grant_type=password',{email:alias||email,password})
  if(!r.ok){
    if(r.data.error_code==='email_not_confirmed')ensure(false,'Konfirmasi emailmu dulu, lalu masuk lagi.')
    ensure(false,signup?'Akun sudah dibuat. Silakan masuk dengan nama pengguna tadi.':'Nama pengguna atau kata sandi tidak sesuai.',401)
  }
  ensure(r.data.user?.id&&r.data.access_token,'Sesi belum tersedia.',401)
  await transaction(c=>createProfile(c,r.data.user))
  cookies(res,r.data)
  return {ok:true}
}

const storage=(key,method='GET',file)=>fetch(root+'/storage/v1/object/musea-media/'+key,{
  headers:{...serviceHeaders,
    ...(file?{'Content-Type':'image/webp'}:{})},method,body:file
})
async function upload(input,op){
  ensure(['progress','listing'].includes(op)&&typeof input==='string'&&input.length<=3900000,'Berkas terlalu besar.')
  const bytes=Buffer.from(input,'base64')
  ensure(bytes[0]===255&&bytes[1]===216,'Gunakan gambar yang valid.')
  let encoded
  try{encoded=await sharp(bytes,{limitInputPixels:4500000}).resize(1560,1560,{fit:'inside',withoutEnlargement:true}).webp({quality:86}).toBuffer()}catch{}
  ensure(encoded?.length&&encoded.length<=3145728,'Gunakan foto yang lebih kecil.')
  const key=(op==='progress'?'proof/':'gallery/')+randomUUID()+'.webp'
  const r=await storage(key,'POST',encoded)
  ensure(r.ok,'Foto belum tersimpan di Supabase. Coba lagi.',503)
  return key
}

export default async function handler(req,res){
  res.setHeader('Cache-Control','private, no-store')
  res.setHeader('X-Content-Type-Options','nosniff')
  res.setHeader('Cross-Origin-Resource-Policy','same-origin')
  try{
    const {media,op}=req.query
    if(req.method==='GET'&&media){
      ensure(typeof media==='string'&&/^(gallery|proof)\/[a-f0-9-]{36}\.webp$/.test(media),'Foto tidak tersedia.',404)
      const open=media.startsWith('gallery/')&&await transaction(c=>canViewPhoto(c,media,null),false)
      if(!open){
        const id=await identity(req,res)
        ensure(id&&await transaction(c=>canViewPhoto(c,media,id),false),'Foto tidak tersedia.',404)
      }
      const r=await storage(media)
      ensure(r.ok,'Foto tidak tersedia.',404)
      res.setHeader('Content-Type','image/webp')
      if(open)res.setHeader('Cache-Control','private, max-age=180')
      return res.end(Buffer.from(await r.arrayBuffer()))
    }
    if(req.method==='GET'&&op==='data'){
      const id=await identity(req,res)
      return res.json(await transaction(c=>catalog(c,id),false))
    }
    ensure(req.method==='POST'&&req.headers['x-musea']==='1'&&req.headers.origin==='https://'+req.headers.host&&
      req.headers['content-type']?.split(';')[0]==='application/json','Buka kembali Musea untuk melanjutkan.',403)
    const body=req.body
    ensure(body&&typeof body==='object'&&!Array.isArray(body))
    if(op==='login'||op==='register')return res.json(await signIn(op,body,req,res))
    if(op==='logout'){
      cookies(res)
      if(req.cookies[accessName])await auth('logout?scope=local',{},req.cookies[accessName]).catch(()=>{})
      return res.json({ok:true})
    }
    const id=await identity(req,res)
    ensure(id,'Masuk untuk melanjutkan.',401)
    const key=body.photo?await upload(body.photo,op):null
    try{
      const result=await transaction(c=>change(c,id,op,body,key?'/api/musea?media='+key:null))
      return res.json(result)
    }catch(e){
      if(key)await storage(key,'DELETE').catch(()=>{})
      throw e
    }
  }catch(e){
    const status=[400,401,403,404,422,429,503].includes(e.status)?e.status:500
    if(status===500)console.error('Musea API',e.code||e.name)
    return res.status(status).json({error:status===500?'Terjadi gangguan server. Coba lagi nanti.':e.message})
  }
}
