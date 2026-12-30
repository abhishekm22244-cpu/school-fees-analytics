const test=require('node:test');
const assert=require('node:assert/strict');
const fs=require('node:fs');
const os=require('node:os');
const path=require('node:path');
const {createSqliteStore}=require('./sqlite-store');
const {makeBackup,readBackup}=require('./ledger-backup');

test('ledger backup restores data and rejects invalid backups without changing the ledger',t=>{
  const dir=fs.mkdtempSync(path.join(os.tmpdir(),'feepilot-backup-'));
  const store=createSqliteStore(dir);
  t.after(()=>{store.close();fs.rmSync(dir,{recursive:true,force:true});});
  const backup=makeBackup(store.snapshot());
  assert.ok(readBackup(backup).students.length);
  store.mutate('students',{name:'Demo Student',admission:'DEMO-123',grade:'Grade 3'});
  const before=store.snapshot().students.length;
  assert.throws(()=>store.mutate('restore',{...backup,version:99}));
  assert.equal(store.snapshot().students.length,before);
  store.mutate('restore',backup);
  assert.equal(store.snapshot().students.length,backup.ledger.students.length);
  assert.ok(!store.snapshot().students.some(s=>s.admission==='DEMO-123'));
});
