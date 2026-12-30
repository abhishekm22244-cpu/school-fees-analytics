const http = require('node:http');
const fs = require('node:fs');
const path = require('node:path');
const {makeBackup}=require('./ledger-backup');
const envFile=path.join(__dirname,'.env');
if(fs.existsSync(envFile)&&typeof process.loadEnvFile==='function') process.loadEnvFile(envFile);
const storageMode=process.env.DATABASE_URL?'PostgreSQL':'SQLite';
const profiles=require('./profile-store').createProfileStore(process.env.FEE_DATA_DIR || path.join(__dirname,'data'));
const store = process.env.DATABASE_URL
  ? require('./postgres-store').createPostgresStore(process.env.DATABASE_URL)
  : require('./sqlite-store').createSqliteStore(process.env.FEE_DATA_DIR || path.join(__dirname,'data'));
const files = {'/':['welcome.html','text/html'], '/welcome':['welcome.html','text/html'], '/dashboard':['index.html','text/html'], '/profile':['profile.html','text/html'], '/profile.js':['profile.js','text/javascript'], '/app.js':['app.js','text/javascript'], '/style.css':['style.css','text/css']};
const server=http.createServer(async(req,res)=>{
  const url=new URL(req.url,'http://localhost');
  const json=(status,body)=>{res.writeHead(status,{'Content-Type':'application/json'});res.end(JSON.stringify(body));};
  if(req.method==='GET'&&url.pathname==='/api/backup') {
    try {return json(200,makeBackup(await store.snapshot()));}
    catch {return json(500,{error:'Unable to export the fee ledger'});}
  }
  if(url.pathname==='/api/school-profile'&&req.method==='GET') {
    try {return json(200,{profile:profiles.get()});}
    catch {return json(500,{error:'Unable to load school profile'});}
  }
  if(url.pathname==='/api/school-profile'&&req.method==='POST') {
    try {
      let body='';
      for await(const chunk of req) {body+=chunk;if(body.length>16384) throw Error('Request too large');}
      return json(200,{profile:profiles.set(JSON.parse(body))});
    } catch(e) {return json(400,{error:e.message});}
  }
  if(req.method==='GET'&&url.pathname==='/api/state') {
    try {return json(200,{...await store.snapshot(),storageMode});}
    catch {return json(500,{error:'Unable to load the ledger'});}
  }
  if(req.method==='POST'&&url.pathname.startsWith('/api/')) {
    try {
      let body='';
      const limit=url.pathname==='/api/restore'?5*1024*1024:16384;
      for await(const chunk of req) {body+=chunk;if(body.length>limit) throw Error('Request too large');}
      return json(200,{...await store.mutate(url.pathname.slice(5),JSON.parse(body)),storageMode});
    } catch(e) {return json(400,{error:e.message});}
  }
  if(req.method==='GET'&&files[url.pathname]) {
    const [file,type]=files[url.pathname];
    res.writeHead(200,{'Content-Type':type+'; charset=utf-8'});return fs.createReadStream(path.join(__dirname,file)).pipe(res);
  }
  json(404,{error:'Not found'});
});
if(require.main===module) {
  const host=process.env.HOST||(process.env.RENDER?'0.0.0.0':'127.0.0.1');
  server.listen(Number(process.env.PORT||3200),host,()=>console.log('School fee dashboard listening on '+host+':'+server.address().port));
}
module.exports=server;
