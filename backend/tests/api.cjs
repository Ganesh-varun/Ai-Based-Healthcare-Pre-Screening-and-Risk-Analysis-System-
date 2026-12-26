const test=require('node:test');
const assert=require('node:assert/strict');
const {randomUUID}=require('node:crypto');
const {Client}=require('pg');
test('Local PostgreSQL integration',async t=>{
 const url=new URL(process.env.TEST_DATABASE_URL);
 assert.ok(['localhost','127.0.0.1'].includes(url.hostname));
 assert.ok([...url.searchParams].every(([k,v])=>k==='host' && v.startsWith('/tmp/')));
 const schema='qa_'+randomUUID().replaceAll('-','');
 const client=new Client({connectionString:url.href});
 await client.connect();
 await client.query('CREATE SCHEMA '+schema);
 url.searchParams.set('options','-c search_path='+schema);
 process.env.DATABASE_URL=url.href;
 process.env.ADMIN_EMAIL='admin@example.invalid';
 process.env.ADMIN_PASSWORD=randomUUID();
 process.env.NODE_ENV='test';
 const {initialize,app}=require('../dist/server');
 const pool=require('../dist/db').default;
 let server;
 t.after(async()=>{
  server?.close();
  await pool.end();
  await client.query('DROP SCHEMA '+schema+' CASCADE');
  await client.end();
 });
 assert.equal((await pool.query('SELECT current_schema() s')).rows[0].s,schema);
 await initialize();
 await pool.query(`CREATE TABLE diseases(name text,symptoms_text text,search_vector tsvector);
 INSERT INTO diseases VALUES ('Dummy','fever',to_tsvector('english','fever'));
 CREATE TABLE hospitals(id serial,name text,category text,address text,state text,district text,specialties text,facilities text,emergency_num text,mobile text,telephone text);
 INSERT INTO hospitals(name,state,district) VALUES ('Example','Test','City');`);
 server=app.listen(0,'127.0.0.1');
 await new Promise(resolve=>server.once('listening',resolve));
 const base='http://127.0.0.1:'+server.address().port+'/api/';
 let token='';
 async function check(path,status=200,body,extra={}){
  const headers={...extra};
  if(token)headers.Authorization='Bearer '+token;
  if(body && !(body instanceof FormData)){headers['Content-Type']='application/json';body=JSON.stringify(body)}
  const r=await fetch(base+path,{headers,body,method:body?'POST':'GET'});
  assert.equal(r.status,status,path+' returned '+r.status);
  assert.equal(r.headers.has('x-powered-by'),false);
  assert.equal(r.headers.get('x-content-type-options'),'nosniff');
  if(extra.Origin)assert.equal(r.headers.get('access-control-allow-origin'),extra.Origin.includes('localhost')?extra.Origin:null);
  return status===204?null:r.json();
 }
 const admin={email:process.env.ADMIN_EMAIL,password:process.env.ADMIN_PASSWORD};
 const user={name:'Dummy',email:'user@example.invalid',password:randomUUID(),role:'admin'};
 await t.test('authorization, login, signup and CORS',async()=>{
  await check('dataset/summary',401,null,{Origin:'https://example.invalid'});
  await check('auth/signup',201,user);
  await check('auth/signup',409,{...admin,name:'Demo'});
  await check('auth/login',401,{...user,password:randomUUID()});
  token=(await check('auth/login',200,user)).token;
  await check('dataset/records',403);
  token=(await check('auth/login',200,admin)).token;
  await check('auth/admin',200,null,{Origin:'http://localhost:3000'});
 });
 function csv(text,status,name='demo.csv'){
  const file=new FormData();file.set('dataset',new Blob([text],{type:'text/csv'}),name);
  return check('dataset/upload',status,file);
 }
 await t.test('UTF-8 BOM, blank rows and quoted fields',async()=>{
  assert.equal((await csv('\uFEFF\r\n  \r\nname,note\r\nDummy,"a,b"\r\nTest,100%',200)).count,2);
  assert.equal((await check('dataset/records?page=2&limit=1')).records[0].data.note,'a,b');
 });
 await t.test('bad uploads leave count unchanged',async()=>{
  for(const text of ['','a,b','a,,b\n1,2,3','a,A\n1,2','a,b\n1,2\n3','a,b\n1,"x','a,b\n,',new Uint8Array([255])])await csv(text,400);
  await csv('x\n1',400,'demo.txt');
  await csv('x'.repeat(10485761),413);
  await pool.query("ALTER TABLE health_records ADD CHECK(data->>'name' <> 'Rejected')");
  await csv('name\nAccepted\nRejected',500);
  assert.equal(Number((await check('dataset/summary'))[0].count),2);
 });
 await t.test('search and pagination',async()=>{
  for(const path of ['dataset/records','hospitals/search'])
   for(const q of ['page=-1','page=1&page=2','limit=101','page=2.1','page=1e2','page=9007199254740991&limit=4','limit=0'])await check(path+'?'+q,400);
  for(const q of ['','%20','a&q=b','a'.repeat(121)])await check('dataset/search?q='+q,400);
  assert.equal((await check('dataset/search?q=%25')).length,1);
  assert.equal((await check('dataset/search?q=dummy')).length,1);
 });
 await t.test('hospital search, details, locations and CSV fallback',async()=>{
  assert.equal((await check('hospitals/search?q=Example')).pagination.total,1);
  assert.equal((await check('hospitals/1')).name,'Example');
  assert.deepEqual((await check('hospitals/locations')).Test,['City']);
  await check('hospitals/2',404);
  await pool.query('ALTER TABLE hospitals RENAME TO empty_test');
  const h=(await check('hospitals/search?limit=1')).hospitals[0];
  assert.equal((await check('hospitals/'+h._id)).name,h.name);
 });
 await t.test('symptom scoring and errors',async()=>{
  await check('risk/analyze',400,{symptoms:[]});
  await check('risk/analyze',422,{symptoms:'xyzzy'});
  assert.equal((await check('risk/analyze',200,{symptoms:'chest pain'})).riskLevel,'emergency');
  assert.equal((await check('risk/analyze',200,{symptoms:'fever'})).suspectedConditions[0].name,'Dummy');
  await pool.query('ALTER TABLE diseases RENAME TO hidden_diseases');
  assert.equal((await check('risk/analyze',200,{symptoms:'chest pain'})).mode,'rules-only');
  await check('hospitals/invalid',400);
  await check('missing',404);
 });
 await t.test('simulation, logout and throttling',async()=>{
  assert.equal((await check('sos/send',201,{})).delivered,false);
  await check('auth/logout',204,{});
  await check('dataset/summary',401);
  for(let i=0;i<9;i++)await check('sos/send',201,{});
  await check('sos/send',429,{});
 });
});
