const http = require('node:http');
const fs = require('node:fs');
const path = require('node:path');
const {createStore} = require('./store');
const store = createStore(process.env.FEE_DATA_DIR || path.join(__dirname,'data'));
const files = {'/':['index.html','text/html'], '/app.js':['app.js','text/javascript'], '/style.css':['style.css','text/css']};
const server=http.createServer(async(req,res)=>{
  const url=new URL(req.url,'http://localhost');
  const json=(status,body)=>{res.writeHead(status,{'Content-Type':'application/json'});res.end(JSON.stringify(body));};
  if(req.method==='GET'&&url.pathname==='/api/state') return json(200,store.snapshot());
  if(req.method==='POST'&&url.pathname.startsWith('/api/')) {
    try {
      let body='';
      for await(const chunk of req) {body+=chunk;if(body.length>16384) throw Error('Request too large');}
      return json(200,store.mutate(url.pathname.slice(5),JSON.parse(body)));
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
