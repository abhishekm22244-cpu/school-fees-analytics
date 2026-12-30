const fs=require('node:fs');
const path=require('node:path');
const {DatabaseSync}=require('node:sqlite');
const {createLedger,seed}=require('./store');

function createSqliteStore(dir) {
  fs.mkdirSync(dir,{recursive:true});
  const db=new DatabaseSync(path.join(dir,'feepilot.sqlite'));
  db.exec('CREATE TABLE IF NOT EXISTS ledger (id INTEGER PRIMARY KEY, document TEXT NOT NULL)');
  const read=db.prepare('SELECT document FROM ledger WHERE id = 1');
  const insert=db.prepare('INSERT INTO ledger (id, document) VALUES (1, ?)');
  const update=db.prepare('UPDATE ledger SET document = ? WHERE id = 1');
  function transaction(fn) {
    db.exec('BEGIN IMMEDIATE');
    try {const value=fn();db.exec('COMMIT');return value;}
    catch(error){db.exec('ROLLBACK');throw error;}
  }
  transaction(()=>{
    if(read.get()) return;
    const oldFile=path.join(dir,'ledger.json');
    const initial=fs.existsSync(oldFile)?JSON.parse(fs.readFileSync(oldFile,'utf8')):seed();
    insert.run(JSON.stringify(initial));
  });
  const load=()=>JSON.parse(read.get().document);
  return {
    snapshot:()=>createLedger(load()).snapshot(),
    mutate:(operation,body)=>transaction(()=>{
      const state=load();
      const result=createLedger(state).mutate(operation,body);
      update.run(JSON.stringify(state));
      return result;
    }),
    close:()=>db.close()
  };
}
module.exports={createSqliteStore};
