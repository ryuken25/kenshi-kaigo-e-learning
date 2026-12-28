// server-lokal.mjs: dist/ + API ASLI di atas Postgres lokal, untuk menguji alur sungguhan tanpa
// menyentuh produksi. Email ditangkap SMTP palsu, Google diganti jawaban palsu.
//   DATABASE_URL=postgres://postgres@localhost:5544/kaigo PORT=4620 node scripts/qa/server-lokal.mjs
//   GET /__surat?ke=<email>  tautan masuk terakhir      POST /__putus {api:true|false}  API dibuat 500
//   Kode Google palsu: base64url({sub,email,name,nonce}) sebagai ?code=
import http from 'node:http';import net from 'node:net';import fs from 'node:fs';import path from 'node:path';
const R=new URL('../../',import.meta.url).pathname,D=R+'dist/',PORT=+process.env.PORT||4620,SMTP=PORT+1;
if(!/@(localhost|127\.0\.0\.1)[:/]/.test(process.env.DATABASE_URL||'')){console.error('Hanya untuk Postgres lokal.');process.exit(2)}
Object.assign(process.env,{APP_URL:`http://localhost:${PORT}`,SMTP_HOST:'127.0.0.1',SMTP_PORT:SMTP,SMTP_USER:'uji',SMTP_PASS:'uji',SMTP_FROM:'Uji <uji@localhost>',GOOGLE_CLIENT_ID:'uji',GOOGLE_CLIENT_SECRET:'uji'});
const surat={};
net.createServer(s=>{let isi='',data=false,ke='';s.write('220 uji\r\n');s.on('error',()=>{});s.on('data',b=>{isi+=b;let i;
  while((i=isi.indexOf(data?'\r\n.\r\n':'\r\n'))>=0){const x=isi.slice(0,i);isi=isi.slice(i+(data?5:2));
    if(data){data=false;surat[ke]=x.replace(/=\r\n/g,'').replace(/=([0-9A-F]{2})/g,(_,h)=>String.fromCharCode(parseInt(h,16)));s.write('250 ok\r\n');continue}
    if(/^EHLO/i.test(x))s.write('250-uji\r\n250 AUTH PLAIN\r\n');else if(/^AUTH/i.test(x))s.write('235 ok\r\n');
    else if(/^RCPT/i.test(x)){ke=/<(.*)>/.exec(x)[1];s.write('250 ok\r\n')}else if(/^DATA/i.test(x)){data=true;s.write('354 mulai\r\n')}
    else if(/^QUIT/i.test(x)){s.end('221 dah\r\n')}else s.write('250 ok\r\n')}})}).listen(SMTP);
const asli=globalThis.fetch;
globalThis.fetch=async(u,o)=>{if(!String(u).startsWith('https://oauth2.googleapis.com/'))return asli(u,o);
  const x=JSON.parse(Buffer.from(o.body.get('code'),'base64url')),t={iss:'https://accounts.google.com',aud:'uji',exp:Date.now()/1000+600,email_verified:true,...x};
  return new Response(JSON.stringify({id_token:`a.${Buffer.from(JSON.stringify(t)).toString('base64url')}.b`}))};
const api={};let putus=false;
const muat=async p=>api[p]??=(await import(R+'api/'+p+'.mjs')).default;
const T={'.html':'text/html','.js':'text/javascript','.css':'text/css','.svg':'image/svg+xml','.png':'image/png','.webp':'image/webp','.mp3':'audio/mpeg','.json':'application/json','.woff2':'font/woff2','.jpg':'image/jpeg','.webmanifest':'application/manifest+json','.txt':'text/plain'};
http.createServer((q,r)=>{const u=new URL(q.url,process.env.APP_URL);let b='';q.on('data',c=>b+=c);q.on('end',async()=>{
  const p=u.pathname,json=(o,s=200)=>{r.writeHead(s,{'content-type':'application/json'});r.end(JSON.stringify(o))};
  if(p==='/__surat')return json({tautan:/https?:\/\/[^"\s<>]*verify\?[^"\s<>]*/.exec(surat[u.searchParams.get('ke')]||'')?.[0].replace(/&amp;/g,'&')||null});
  if(p==='/__putus'){putus=!!JSON.parse(b||'{}').api;return json({putus})}
  if(p.startsWith('/api/')){
    if(putus)return json({error:'putus'},500);
    let m=p.slice(5);const g=/^auth\/google\/(start|callback)$/.exec(m);if(g)m='auth/verify';
    if(m.includes('_')||!fs.existsSync(R+'api/'+m+'.mjs'))return json({error:'tidak ada'},404);
    q.query={...Object.fromEntries(u.searchParams),...(g?{google:g[1]}:{})};try{q.body=b?JSON.parse(b):undefined}catch{return json({error:'json'},400)}
    r.status=s=>{r.statusCode=s;return r};r.json=o=>{r.setHeader('content-type','application/json');r.end(JSON.stringify(o));return r};r.send=s=>{r.end(s);return r};
    return (await muat(m))(q,r);
  }
  let f=path.join(D,p);if(!f.startsWith(D)||!fs.existsSync(f)||fs.statSync(f).isDirectory()){if(p.startsWith('/assets/')||p.startsWith('/suara-soal/')){r.writeHead(404);return r.end()}f=D+'index.html'}
  r.writeHead(200,{'content-type':T[path.extname(f)]||'application/octet-stream'});fs.createReadStream(f).pipe(r);
})}).listen(PORT,()=>console.log('siap',PORT));
