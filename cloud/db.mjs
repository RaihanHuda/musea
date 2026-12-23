import {readFileSync} from 'node:fs'
import pg from 'pg'

let pool
export function database(){
  if(!pool){
    const url=new URL(process.env.POSTGRES_URL)
    if(!url.hostname.endsWith('.pooler.supabase.com'))throw Error('Use the Supabase transaction pooler')
    url.search=''
    pool=new pg.Pool({connectionString:url.href,ssl:{rejectUnauthorized:true,ca:readFileSync(new URL('./supabase-ca.crt',import.meta.url),'utf8')},
      max:3,idleTimeoutMillis:10000,connectionTimeoutMillis:13000,allowExitOnIdle:true})
    pool.on('error',e=>console.error('Database',e.code))
  }
  return pool
}

export async function transaction(fn,write=true){
  const c=await database().connect()
  try{
    await c.query(write?'BEGIN':'BEGIN ISOLATION LEVEL REPEATABLE READ READ ONLY')
    if(write)await c.query('SELECT pg_advisory_xact_lock(767348)')
    const result=await fn(c)
    await c.query('COMMIT')
    return result
  }catch(e){await c.query('ROLLBACK').catch(()=>{});throw e}
  finally{c.release()}
}
