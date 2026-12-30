const fs=require('node:fs');
const path=require('node:path');
const {DatabaseSync}=require('node:sqlite');

function createProfileStore(dir) {
  fs.mkdirSync(dir,{recursive:true});
  const db=new DatabaseSync(path.join(dir,'school-profiles.sqlite'));
  db.exec('CREATE TABLE IF NOT EXISTS school_profiles (id INTEGER PRIMARY KEY CHECK (id = 1), name TEXT NOT NULL, email TEXT NOT NULL, school TEXT NOT NULL, updated_at TEXT NOT NULL)');
  const read=db.prepare('SELECT name, email, school, updated_at AS updatedAt FROM school_profiles WHERE id = 1');
  const save=db.prepare('INSERT INTO school_profiles (id, name, email, school, updated_at) VALUES (1, ?, ?, ?, ?) ON CONFLICT(id) DO UPDATE SET name=excluded.name, email=excluded.email, school=excluded.school, updated_at=excluded.updated_at');
  return {
    get:()=>read.get()||null,
    set:body=>{
      const field=(key)=>{
        if(typeof body?.[key]!=='string'||!body[key].trim()||body[key].trim().length>120) throw Error('Enter a valid '+key);
        return body[key].trim();
      };
      const name=field('name'), email=field('email'), school=field('school');
      if(!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) throw Error('Enter a valid email');
      save.run(name,email,school,new Date().toISOString());
      return read.get();
    },
    close:()=>db.close()
  };
}
module.exports={createProfileStore};
