export async function seedCatalog(db,seed){
  await db.query(`insert into musea.profiles(id,name,city,role,bio,sample)
    select id,name,city,role,bio,true from jsonb_to_recordset($1) as p(id int,name text,city text,role text,bio text)
    on conflict(id) do nothing`,[JSON.stringify(seed.people)])
  await db.query(`insert into musea.listings(id,owner,kind,status,details)
    select (o->>'id')::int,(o->>'owner')::int,o->>'kind',o->>'status',o from jsonb_array_elements($1) as o
    on conflict(id) do nothing`,[JSON.stringify(seed.items.map(o=>({...o,exampleDates:true})))])
  await db.query(`insert into musea.sample_history(id,entry)
    select seq,entry from jsonb_array_elements($1) with ordinality as x(entry,seq)
    on conflict(id) do update set entry=excluded.entry`,[JSON.stringify(seed.exhibitions)])
}
