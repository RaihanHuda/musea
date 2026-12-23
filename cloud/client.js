async function picture(file){
  if(!file.size)return ''
  if(file.size>6291456||!['image/png','image/jpeg','image/webp'].includes(file.type))throw Error('Pilih foto JPG, PNG, atau WebP maksimal 6 MB.')
  const bmp=await createImageBitmap(file)
  const canvas=document.createElement('canvas')
  const scale=Math.min(1,1560/Math.max(bmp.width,bmp.height))
  canvas.width=Math.max(1,Math.round(bmp.width*scale))
  canvas.height=Math.max(1,Math.round(bmp.height*scale))
  const ctx=canvas.getContext('2d')
  ctx.fillStyle='white'
  ctx.fillRect(0,0,canvas.width,canvas.height)
  ctx.drawImage(bmp,0,0,canvas.width,canvas.height)
  bmp.close()
  return canvas.toDataURL('image/jpeg',.87).split(',')[1]
}
export async function request(op,fields){
  const options={cache:'no-store'}
  if(fields){
    const body=Object.create(null)
    for(const [key,value] of fields instanceof FormData?fields.entries():Object.entries(fields)){
      body[key]=value instanceof File?await picture(value):String(value)
    }
    if(op==='login'&&body.username?.includes('@')){
      body.email=body.username
      delete body.username
    }
    Object.assign(options,{method:'POST',headers:{'Content-Type':'application/json','X-Musea':'1'},body:JSON.stringify(body)})
  }
  const res=await fetch('/api/musea?op='+encodeURIComponent(op),options)
  const result=await res.json().catch(()=>null)
  if(!res.ok||!result)throw Error(result?.error||'Koneksi ke Musea terganggu. Muat ulang untuk mencoba lagi.')
  return result
}
