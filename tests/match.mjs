import assert from 'node:assert/strict'
import {pair, matches, searchText} from '../public/match.js'
import {monthDate, totals} from '../public/rental.js'

const now='2027-01-01'
const a={kind:'karya',id:1,status:'tersedia',w:90,h:70,city:'Jakarta',available_from:now,available_to:'2027-12-31',tags:['blue','Abstrak']}
const r={...a,id:2,kind:'ruang',w:100,h:90,tags:['biru','abstrak','langit','pagi']}
const data={today:now,items:[a,r],bookings:[]}
assert.deepEqual(searchText(' #blue, Abstract  '),['biru','abstrak'])
assert.deepEqual(searchText('constructor __proto__'),['constructor','__proto__'])
assert.equal(pair(a,r,data).score,60)
assert.equal(pair(a,{...r,city:'Bandung'},data).score,40)
assert.equal(pair(a,{...r,w:80},data).fits,false)
assert.equal(matches(r,data)[0].other.id,1)
assert.equal(matches({...r,available_to:'2027-01-30'},data).length,0)
assert.equal(matches({...r,available_to:'2027-01-31'},data).length,1)
assert.equal(matches(a,data)[0].other.id,2)
assert.equal(matches({...a,status:'terjual'},data).length,0)
data.bookings=[{art:1,room:5,date_from:'2027-02-01',date_to:'2027-02-28'},{art:4,room:2,date_from:'2027-08-01',date_to:'2027-12-31'}]
assert.deepEqual(pair(a,r,data).free,[[now,'2027-01-31'],['2027-03-01','2027-07-31']])
assert.equal(monthDate('2027-01-31',1),'2027-02-28')
assert.equal(monthDate('2028-01-31',1),'2028-02-29')
assert.equal(monthDate('2027-12-05',2,-1),'2028-02-04')
assert.deepEqual(totals(250000,2,50000,2,'kafe'),{rent:500000,transport:100000,pay:600000,earn:500000})
assert.deepEqual(totals(250000,2,50000,1,'seniman'),{rent:500000,transport:50000,pay:500000,earn:450000})
console.log('OK - tags, ranking, dates, sizes, schedule, rotation and costs')
