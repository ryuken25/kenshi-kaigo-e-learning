import http from 'http';import fs from 'fs';import path from 'path';
// mock-server.mjs: menyajikan dist/ dengan API palsu, supaya semua layar di balik login bisa
// dilihat dan diukur tanpa database. Data contoh, tidak menyentuh produksi.
//   npx vite build && PORT=4600 node scripts/qa/mock-server.mjs
//   SUARA_SOAL=<folder berisi cewek/ dan cowok/> untuk ikut menguji pembaca soal
//   POST /__set {char:'momo|sora|kurumi',guest,ob:'gender|handle|done',done:{bab:level},xp}
const R=new URL('../../',import.meta.url).pathname,D=R+'dist/';
const {SECTION_LEVELS}=await import('../../api/_sections.mjs');
const seed=fs.readFileSync(R+'scripts/007_social_features.sql','utf8');
const ach=[...seed.matchAll(/\(\s*'([a-z0-9-]+)'\s*,\s*'((?:[^']|'')*)'\s*,\s*'((?:[^']|'')*)'\s*,\s*'(\w+)'\s*,\s*'([^']*)'\s*,\s*(\d+)\s*,\s*(\d+)/g)].map((m,i)=>({id:m[1],nameId:m[2].replace(/''/g,"'"),descId:m[3].replace(/''/g,"'"),category:m[4],icon:m[5],xpReward:+m[6],tier:+m[7],unlocked:i%4===0}));
const st={guest:false,char:'momo',ob:'done',done:{1:12,2:3},xp:486,fresh:false};
const LV=Array.isArray(SECTION_LEVELS)?Object.fromEntries(SECTION_LEVELS.map((n,i)=>[i+1,n])):SECTION_LEVELS;
const day=n=>{const d=new Date(Date.now()-n*864e5);return d.toLocaleDateString('en-CA',{timeZone:'Asia/Tokyo'})};
const prog=()=>({userId:'u',totalXp:st.xp,streak:{current:6,longest:11},recentActivity:[0,1,2,3,5].map((n,i)=>({date:day(n),xpGained:[18,42,25,60,12][i],levelsCompleted:[1,2,1,3,1][i]})),sections:Object.entries(LV).map(([id,n])=>{id=+id;const d=st.done[id]||0,p=st.done[id-1]||0;const off=id===1||p*5>=LV[id-1]*4;return {sectionId:id,sectionUnlockedOfficially:off,completedLevels:d,totalLevels:n,levels:Array.from({length:n},(_,i)=>({levelId:i+1,status:i<d?'completed':'available',levelUnlocked:off&&i<=d}))}})});
const user=()=>({id:'u',email:'uji@example.com',name:'Rani',displayName:'Rani',handle:st.ob==='done'?'rani_kaigo':null,gender:st.ob==='gender'?null:'female',onboardedStep:st.ob,characterId:st.char,theme:{momo:'kitty',sora:'sora',kurumi:'yozora'}[st.char],charactersUnlocked:['momo','sora','kurumi'],avatarFrame:'bronze',totalXp:st.xp,visibility:'public'});
const P=(h,n,c,f,x,s)=>({handle:h,displayName:n,characterId:c,avatarFrame:f,totalXp:x,streak:s,weeklyXp:x>>2});
const fr=[P('putu_eka','Putu','sora','silver',1240,15),P('dewi_ja','Dewi','kurumi','bronze',880,4),P('made_care','Made Ariana Kusumawardani','momo','none',210,0)];
const fin={};
http.createServer((q,r)=>{const u=new URL(q.url,'http://x');let b='';q.on('data',c=>b+=c);q.on('end',()=>{const J=(o,s=200)=>{r.writeHead(s,{'content-type':'application/json'});r.end(JSON.stringify(o))};const B=b?JSON.parse(b):{};const p=u.pathname;
if(p==='/__set'){Object.assign(st,B);return J(st)}
if(p.startsWith('/api/')){
 if(p==='/api/auth/session')return q.method==='DELETE'?(st.guest=true,J({ok:1})):J({user:st.guest?null:user()});
 if(p==='/api/auth/magic-link')return J({ok:true});
 if(p==='/api/progress'){if(q.method==='POST'){const ok=B.score>=60;if(ok)st.done[B.sectionId]=Math.max(st.done[B.sectionId]||0,B.levelId);st.xp+=28;return J({xpDelta:28,isPreview:false,newAchievements:ok?[ach[1]]:[],newCharacters:[]})}return J(prog())}
 if(p==='/api/profile'){if(q.method==='PATCH'){if(B.characterId)st.char=B.characterId;if(B.onboardedStep)st.ob=B.onboardedStep}return J({profile:user(),handleCooldownEndsAt:null,newAchievements:[]})}
 if(p==='/api/friends')return q.method==='POST'?J({ok:true,newAchievements:[]}):J(u.searchParams.get('q')?{result:{...fr[0],relationship:'none'}}:{friends:fr,incoming:[fr[1]],outgoing:[]});
 if(p==='/api/leaderboard'){const rows=[...fr,{...P('rani_kaigo','Rani','momo','bronze',st.xp,6),isMe:true}].sort((a,b)=>b.weeklyXp-a.weeklyXp).map((x,i)=>({...x,rank:i+1}));return J({rows,me:u.searchParams.get('scope')==='global'?{rank:3,delta:2,weeklyXp:121,inTop:true,handle:'rani_kaigo'}:null,newAchievements:[]})}
 if(p==='/api/achievements')return J({achievements:ach,unlockedCount:ach.filter(a=>a.unlocked).length,currentFrame:'bronze',frameTiers:[['bronze',5],['silver',12],['gold',20],['sakura',30],['rainbow',35]].map(([frame,min])=>({frame,min}))});
 if(p==='/api/final'){if(q.method==='POST'){const e={best:17,answered:25,answers:B.answers,mode:B.mode,review:Array.from({length:25},(_,i)=>({no:(B.part-1)*25+i+1,chosen:i%6==5?null:'2',correct:i%3!==0&&i%6!==5}))};(fin[B.year]??={})[B.part]=e;return J(e)}return J({progress:{2026:{1:{best:19,answered:25,answers:{},review:[]}},...fin},prefMode:'practice'})}
 return J({ok:true})}
if(p.startsWith('/suara-soal/v1/')){const m=path.join(process.env.SUARA_SOAL||'/tidak-ada',path.normalize(p.slice(14)));if(!fs.existsSync(m)){r.writeHead(404);return r.end()}r.writeHead(200,{'content-type':'audio/mpeg','content-length':fs.statSync(m).size});return fs.createReadStream(m).pipe(r)}
let f=path.join(D,p);if(!f.startsWith(D)||!fs.existsSync(f)||fs.statSync(f).isDirectory()){if(p.startsWith('/assets/')){r.writeHead(404);return r.end()}f=D+'index.html'}
const T={'.html':'text/html','.js':'text/javascript','.css':'text/css','.svg':'image/svg+xml','.png':'image/png','.webp':'image/webp','.mp3':'audio/mpeg','.json':'application/json','.woff2':'font/woff2','.jpg':'image/jpeg','.webmanifest':'application/manifest+json'};
r.writeHead(200,{'content-type':T[path.extname(f)]||'application/octet-stream'});fs.createReadStream(f).pipe(r)})}).listen(+process.env.PORT||4600,()=>console.log('up',ach.length));
