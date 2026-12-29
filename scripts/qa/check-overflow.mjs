// check-overflow.mjs: buka APP ASLI (dist/ lewat mock-server) di semua rute dan ukur:
//   HSCROLL/OUT meluber ke samping, CUT teks terpotong, TAP target sentuh <44px,
//   CR kontras teks di bawah WCAG AA, SMALL huruf <12px, NONAME tombol tanpa nama,
//   NOHOME layar tanpa tombol Beranda, H1 jumlah judul bukan satu, ERR galat di konsol.
// Dulu berkas ini mengukur salinan markup yang ditulis tangan; salinannya basi tiap kali
// JSX berubah. Sekarang yang diukur layar sungguhan.
//   npx vite build && node scripts/qa/check-overflow.mjs [lebar,..] [light,dark] [momo,sora,kurumi] [id,en,ja]
// Butuh Playwright (global atau PLAYWRIGHT_PATH). Exit 2 = tidak bisa mengukur, 1 = ada temuan.
import {spawn,execSync} from 'node:child_process';
import {createRequire} from 'node:module';
import fs from 'node:fs';
const W=(process.argv[2]||'320,390,768,1024,1440').split(',').map(Number),MODE=(process.argv[3]||'light').split(','),CHAR=(process.argv[4]||'momo').split(','),BHS=(process.argv[5]||'id').split(',');
const RUTE='/ /login /privasi /belajar /section/2 /section/13 /section/2/level/4 /section/1/level/1/materi /section/2/level/4/materi /section/2/level/4/quiz /section/2/recap /practice /ujian /ujian/2025 /ujian/2025/bagian/1 /ujian/latihan /glossary /glossary/songen /friends /leaderboard /achievements /tema /profile /profile/ubah'.split(' ');
let chromium;
try{const req=createRequire(import.meta.url);({chromium}=req(process.env.PLAYWRIGHT_PATH||execSync('npm root -g').toString().trim()+'/playwright'))}catch{console.error('Playwright tidak ditemukan.');process.exit(2)}
if(!fs.existsSync('dist/index.html')){console.error('dist/ belum ada, jalankan vite build dulu.');process.exit(2)}
const F=()=>{const out=[];const vw=document.documentElement.clientWidth;if(document.documentElement.scrollWidth>vw+1)out.push('HSCROLL '+document.documentElement.scrollWidth);
const vis=e=>{const r=e.getBoundingClientRect(),c=getComputedStyle(e);return r.width>0&&r.height>0&&c.visibility!=='hidden'&&+c.opacity>.05};
const name=e=>e.tagName.toLowerCase()+'.'+(e.className?.baseVal??e.className??'').toString().split(' ').slice(0,2).join('.');
const lum=c=>{const f=c.map(v=>{v/=255;return v<=.03928?v/12.92:((v+.055)/1.055)**2.4});return .2126*f[0]+.7152*f[1]+.0722*f[2]};
const cv=document.createElement('canvas').getContext('2d',{willReadFrequently:true});const px=s=>{cv.clearRect(0,0,1,1);cv.fillStyle=s;cv.fillRect(0,0,1,1);const d=cv.getImageData(0,0,1,1).data;return [d[0],d[1],d[2],d[3]/255]};
for(const e of document.querySelectorAll('#root *')){if(!vis(e)||e.closest('.sr-only')||e.matches('.fg-ruby')||e.closest('svg')&&e.tagName!=='svg')continue;const r=e.getBoundingClientRect();
 let clip=false;for(let p=e.parentElement;p;p=p.parentElement){const o=getComputedStyle(p).overflowX;if(o!=='visible'){clip=true;break}}
 if(!clip&&(r.right>vw+1.5||r.left<-1.5))out.push('OUT '+name(e)+' '+Math.round(r.left)+'-'+Math.round(r.right));
 if(e.matches('a,button,input,select,[role=button]')&&!e.disabled){const inline=e.closest('p')||getComputedStyle(e).display==='inline';if(!inline&&(r.height<43.5||r.width<43.5)&&!(e.matches('input[type=checkbox]')))out.push('TAP '+name(e)+' '+Math.round(r.width)+'x'+Math.round(r.height));
  if(!(e.innerText||e.getAttribute('aria-label')||document.getElementById(e.getAttribute('aria-labelledby')?.split(' ')[0])||e.labels?.length||e.placeholder||e.querySelector('title')))out.push('NONAME '+name(e));}
 const own=[...e.childNodes].some(n=>n.nodeType===3&&n.textContent.trim());
 if(own){const c=getComputedStyle(e);if(e.scrollWidth>e.clientWidth+2&&c.overflowX==='hidden'&&!e.closest('.tombolBeranda'))out.push('CUT '+name(e)+' '+e.innerText.slice(0,30));
  if(e.closest('[disabled],[aria-disabled=true]'))continue;let bg=null,img=false,op=1;for(let p=e;p;p=p.parentElement){const s=getComputedStyle(p);op*=+s.opacity;const b=px(s.backgroundColor);if(s.backgroundImage!=='none')img=true;if(b[3]>.98){bg=b;break}}
  if(!bg)bg=px(getComputedStyle(document.body).backgroundColor);const f=px(c.color);const a=f[3]*op;const m=f.slice(0,3).map((v,i)=>v*a+bg[i]*(1-a));const l1=lum(m),l2=lum(bg);const k=(Math.max(l1,l2)+.05)/(Math.min(l1,l2)+.05);const fs=parseFloat(c.fontSize);if(k<((fs>=24||fs>=18.7&&+c.fontWeight>=700)?3:4.5)&&!img)out.push('CR '+k.toFixed(2)+' '+name(e)+' "'+e.innerText.slice(0,20)+'"');if(fs<12)out.push('SMALL '+fs+' '+name(e));}
}
if(!['/','/login','/privasi','/onboarding'].includes(location.pathname)&&location.pathname!=='/belajar'&&![...document.querySelectorAll('main a,main button')].some(a=>/beranda|home|ホーム/i.test(a.innerText+(a.getAttribute('aria-label')||''))))out.push('NOHOME');
if(document.querySelectorAll('h1').length!==1)out.push('H1 '+document.querySelectorAll('h1').length);
return [...new Set(out)]};
const temuan=new Map();
const ukur=async(char,port)=>{
  const U='http://localhost:'+port,srv=spawn(process.execPath,['scripts/qa/mock-server.mjs'],{env:{...process.env,PORT:port},stdio:'ignore'});
  const b=await chromium.launch();
  try{
    for(let i=0;i<40;i++){try{await fetch(U+'/__set',{method:'POST',body:JSON.stringify({char})});break}catch{await new Promise(r=>setTimeout(r,150))}}
    for(const bhs of BHS)for(const mode of MODE)for(const w of W){
      const c=await b.newContext({viewport:{width:w,height:+process.env.TINGGI||(w<800?800:900)},hasTouch:w<800,isMobile:w<800});
      await c.addInitScript(([m,b])=>{localStorage.setItem('kk_dark_mode',m==='dark'?'1':'0');localStorage.setItem('kk_bahasa',b)},[mode,bhs]);
      const antre=RUTE.slice();
      await Promise.all([1,2].map(async()=>{
        const p=await c.newPage();let kini;
        const catat=x=>{const k=kini+' | '+x.replace(/ [\d.x-]+$/,'');if(!temuan.has(k))temuan.set(k,[x,new Set()]);temuan.get(k)[1].add(`${char} ${mode} ${w} ${bhs}`)};
        p.on('pageerror',e=>catat('ERR '+e.message));p.on('console',m=>{if(m.type()==='error')catat('ERR '+m.text().slice(0,140))});
        while((kini=antre.shift())){await p.goto(U+kini);await p.waitForTimeout(1300);for(const x of await p.evaluate(F))catat(x)}
      }));
      await c.close();
    }
  }finally{await b.close();srv.kill()}
};
await Promise.all(CHAR.map((c,i)=>ukur(c,+(process.env.PORT0||4700)+i)));
for(const [k,[x,di]] of temuan)console.log(k.split(' | ')[0],'|',x,'|',[...di].slice(0,5).join('; '));
console.log(`${RUTE.length} rute x ${W.length} lebar x ${MODE.length} mode x ${CHAR.length} tema x ${BHS.length} bahasa: ${temuan.size} temuan`);
process.exit(temuan.size?1:0);
