const test=require('node:test');
const assert=require('node:assert/strict');
const fs=require('node:fs');
const os=require('node:os');
const path=require('node:path');
const {createProfileStore}=require('./profile-store');

test('school profile persists in a separate SQLite database',t=>{
  const dir=fs.mkdtempSync(path.join(os.tmpdir(),'feepilot-profile-'));
  t.after(()=>fs.rmSync(dir,{recursive:true,force:true}));
  let store=createProfileStore(dir);
  assert.equal(store.get(),null);
  store.set({name:'Example Contact',email:'contact@example.com',school:'Example School'});
  assert.throws(()=>store.set({name:'Example',email:'invalid',school:'Example School'}));
  store.close();
  store=createProfileStore(dir);
  assert.equal(store.get().school,'Example School');
  store.set({name:'Updated Contact',email:'contact@example.com',school:'Example School'});
  assert.equal(store.get().name,'Updated Contact');
  store.close();
});
