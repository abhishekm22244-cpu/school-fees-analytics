const test=require('node:test');
const assert=require('node:assert/strict');
const {createPostgresStore}=require('./postgres-store');
test('Postgres adapter persists changes and rolls back invalid updates',async()=>{
 let document=null, staged=null, rollbacks=0;
 const client={
  async query(sql,args){
   if(sql==='BEGIN') staged=document?structuredClone(document):null;
   if(sql.startsWith('SELECT document')) return {rows:staged?[{document:structuredClone(staged)}]:[]};
   if(sql.startsWith('INSERT INTO')) staged=JSON.parse(args[0]);
   if(sql==='COMMIT') document=staged;
   if(sql==='ROLLBACK') {staged=null;rollbacks++;}
   return {rows:[]};
  },
  release(){}
 };
 const pool={async connect(){return client;},async end(){}};
 const store=createPostgresStore('unused',pool);
 const initial=await store.snapshot();
 assert.ok(document);
 await store.mutate('students',{name:'Example Student',admission:'EX-999',grade:'Grade 6'});
 const after=await store.snapshot();
 assert.equal(after.students.length,initial.students.length+1);
 await assert.rejects(store.mutate('student-update',{id:'missing',name:'Example',admission:'EX-999',grade:'Grade 6'}));
 assert.equal(rollbacks,1);
 assert.equal((await store.snapshot()).students.length,after.students.length);
});
