import React,{useState,useEffect,useRef} from 'react';
import {Link,useNavigate,useParams} from 'react-router-dom';
import {ChevronRight,ChevronLeft,Menu,Shuffle} from 'lucide-react';
import {META,isCorrectAnswer,muatTahun,soalTahun} from './content/final/tahun.js';
import {useAuth} from './context/AuthContext.jsx';
import {MaskotAktif,useLangMode,useAchToast} from './lib/social.jsx';
import {useTermSheet} from './lib/termSheet.jsx';
import {sfx} from './lib/sfx.js';
import {bicara} from './lib/suara.js';
import {T,Tj,tanggal} from './lib/bahasa.js';
import {Atas,BarFokus,LangSwitch,Lembar,Memuat,GagalMuat} from './Kerangka.jsx';
import {Soal,Pilihan,Pembahasan,KakiKuis,IsiKuis,useTombolKuis} from './Kuis.jsx';

const parts=[1,2,3,4,5],years=[2026,2025,2024,2023,2022,2021],key='kk_final_progress';
const readProgress=()=>{try{return JSON.parse(localStorage.getItem(key)||'{}')}catch{return {}}};
const saveProgress=x=>{try{localStorage.setItem(key,JSON.stringify(x))}catch{}};
/* UUID attemptId: pola sama Quiz di main.jsx — crypto.randomUUID + fallback
   getRandomValues supaya versi lama tetap menghasilkan UUID valid (server 400 kalau bukan). */
const uuid=()=>crypto.randomUUID?crypto.randomUUID():([1e7]+-1e3+-4e3+-8e3+-1e11).replace(/[018]/g,c=>(c^crypto.getRandomValues(new Uint8Array(1))[0]&15>>c/4).toString(16));
/* Progress ujian sekarang SERVER-FIRST (api/final.mjs). localStorage jadi dua hal:
   (1) fallback offline — entri ditandai saved:false dan direplay FinalResult /
   submit berikutnya lewat /api/final/local-merge (upsert idempoten, tanpa XP retroaktif);
   (2) sumber merge data lama era-guest, dikirim sekali (flag kk_final_merged).
   `cache` meniru bentuk lama {year:{part:{best,answered,answers,mode,saved}}}
   supaya komponen layar tidak perlu tahu dari mana datanya datang. */
/* Cache punya UMUR dan penggabung request. Sebelumnya ensureProgress() SELALU
   memanggil /api/final: cache-nya cuma dipakai loadPart, sementara FinalHome dan
   FinalYear memanggilnya di tiap mount. Jadi /ujian -> /ujian/2026 -> balik = tiga
   GET untuk data yang sama, dan tiap GET itu tiga query DB berurutan.
   FRESH_MS 60 detik: progress ujian cuma berubah kalau USER INI submit, dan jalur
   submit sudah menulis langsung ke cache, jadi data basi bukan risiko nyata di
   sini — yang dijaga cuma kalau tab lain ikut mengubahnya.
   inflight menggabungkan pemanggil bersamaan jadi satu request: tanpa itu dua
   komponen yang mount berbarengan (atau StrictMode) menembak dua kali. */
let cache={},cacheAt=0,inflight=null;
const FRESH_MS=60000;
function ensureProgress(force){
  if(!force&&cacheAt&&Date.now()-cacheAt<FRESH_MS)return Promise.resolve();
  if(inflight)return inflight;
  inflight=fetchProgress().finally(()=>{inflight=null});
  return inflight;
}
async function fetchProgress(){try{const r=await fetch('/api/final',{credentials:'same-origin'});if(!r.ok)return;const d=await r.json();cache={};for(const [y,ps] of Object.entries(d.progress||{}))cache[Number(y)]=Object.fromEntries(Object.entries(ps).map(([n,e])=>[Number(n),{...e,saved:true}]));const loc=readProgress();for(const [y,ps] of Object.entries(loc)){cache[Number(y)]=cache[Number(y)]||{};for(const [n,e] of Object.entries(ps)){const s=cache[Number(y)][Number(n)];if(!s||!s.saved)cache[Number(y)][Number(n)]={...e,saved:false};}}cacheAt=Date.now();mergeLocalToServer();}catch{cache=readProgress();for(const y of Object.keys(cache))for(const n of Object.keys(cache[y]))cache[y][n]={...cache[y][n],saved:false}}}
const getProgress=()=>cache;
async function loadPart(y,n){if(!Object.keys(cache).length)await ensureProgress();const s=cache[y]?.[n];if(s)return s;const loc=readProgress()[y]?.[n];return loc?{...loc,saved:false}:{}}
/* Kirim semua entri lokal yang belum diakui server. Fire-and-forget; upsert server
   tidak menaikkan attempts saat konflik, jadi aman dipanggil berulang-ulang. */
function mergeLocalToServer(){const loc=readProgress(),kirim=JSON.stringify(loc),entries=[];for(const [y,ps] of Object.entries(loc))for(const [n,e] of Object.entries(ps))entries.push({year:Number(y),part:Number(n),best:Number(e.best)||0,answered:Number(e.answered)||0,answers:e.answers||{},mode:e.mode});if(!entries.length)return;fetch('/api/final/local-merge',{method:'POST',credentials:'same-origin',headers:{'Content-Type':'application/json'},body:JSON.stringify({entries})}).then(r=>{/* Sudah diterima server: salinan lokalnya dibuang, kecuali ada yang berubah selama dikirim. */if(r.ok&&JSON.stringify(readProgress())===kirim)try{localStorage.removeItem(key)}catch{}}).catch(()=>{});}
function savePart(y,n,e){const all=readProgress();all[y]={...(all[y]||{}),[n]:{best:Math.max(all[y]?.[n]?.best||0,e.best||0),answered:e.answered||0,answers:e.answers||{},mode:e.mode}};saveProgress(all);cache[y]={...(cache[y]||{}),[n]:{...all[y][n],saved:false}};mergeLocalToServer();}
/* Jawaban yang belum dikirim disimpan di perangkat (satu bagian terakhir saja), jadi menutup
   aplikasi, telepon masuk, atau memuat ulang halaman tidak menghapus 25 soal yang sudah diisi. */
const DRAF='kk_ujian_draf';
const bacaDraf=(y,n,mode)=>{try{const d=JSON.parse(localStorage.getItem(DRAF)||'null');if(d?.y!==y||d.n!==n||d.mode!==mode||!d.answers||typeof d.answers!=='object'||!Object.keys(d.answers).length)return null;return {answers:d.answers,qi:Number.isInteger(d.qi)&&d.qi>=0&&d.qi<25?d.qi:0}}catch{return null}};
const simpanDraf=d=>{try{localStorage.setItem(DRAF,JSON.stringify(d))}catch{}},hapusDraf=()=>{try{localStorage.removeItem(DRAF)}catch{}};
/* Catatan: `mode` di FinalQuiz itu practice/exam, bukan bahasa — makanya bahasa
   dipegang state `lang` yang terpisah. */
const jumlahBenar=p=>Object.values(p).reduce((a,x)=>a+(x.best||0),0),selesaiBagian=p=>parts.filter(n=>p[n]).length;
const namaUjian=y=>T('Ujian ke-{n}',{n:META[y].kai});
/* Tunggu soal satu tahun selesai diunduh sebelum layarnya digambar. */
function TungguSoal({y,children}){const [,gambar]=useState(0),[gagal,setGagal]=useState(false);const muat=()=>{setGagal(false);muatTahun(y).then(()=>gambar(x=>x+1),()=>setGagal(true))};useEffect(()=>{if(!soalTahun(y))muat()},[y]);if(soalTahun(y))return children(soalTahun(y));return <main className="page">{gagal?<><Atas ke="/ujian" label={T('Ujian')}/><GagalMuat onUlang={muat}/></>:<Memuat label={T('Menyiapkan soal…')}/>}</main>}
const gambarSoal=q=>q.image?`/assets/final/${q.image}`:null,opsiSoal=q=>q.options.map(o=>({ja:o.text.ja,id:o.text.id}));
/* Achievement unlimited-100: hitungan jawaban persist di localStorage, dilaporkan
   ke server (whitelist CLIENT_REPORTABLE) tepat saat menyentuh 100. */
const UNLIM_KEY='kk_unlimited_count';
const readUnlim=()=>{try{return Number(localStorage.getItem(UNLIM_KEY))||0}catch{return 0}};
/* Kolam latihan = SELURUH 750 soal enam sesi. Mulai dari satu tahun acak supaya soal pertama
   cepat tampil; lima tahun lainnya menyusul diunduh dan dikocok ke soal yang belum keluar.
   Math.random boleh di sini: murni tampilan, tidak pernah dinilai server. */
const kocok=a=>{for(let i=a.length-1;i>0;i--){const j=Math.floor(Math.random()*(i+1));[a[i],a[j]]=[a[j],a[i]]}return a};
const kolam=y=>soalTahun(y).map(q=>({...q,year:y}));
export function UnlimitedFinal(){const [acak]=useState(()=>kocok(years.slice()));return <TungguSoal y={acak[0]}>{()=><SoalBebas acak={acak}/>}</TungguSoal>}
function SoalBebas({acak}){const [urutan,setUrutan]=useState(()=>kocok(kolam(acak[0])));const [q,setQ]=useState(1),posisi=useRef(1);posisi.current=q;
useEffect(()=>{let hidup=true;(async()=>{for(const y of acak.slice(1)){try{await muatTahun(y)}catch{continue}if(!hidup)return;setUrutan(a=>[...a.slice(0,posisi.current),...kocok([...a.slice(posisi.current),...kolam(y)])])}})();return ()=>{hidup=false}},[]);
const [selected,setSelected]=useState(null),[lang,setLang]=useLangMode(),[count,setCount]=useState(readUnlim);const toast=useAchToast();const {glossary:gloss,openTerm,sheet:termSheetEl}=useTermSheet(lang);const item=urutan[(q-1)%urutan.length];
const choose=k=>{if(selected!==null)return;setSelected(k);sfx(isCorrectAnswer(item,k)?'correct':'wrong');const c=count+1;setCount(c);try{localStorage.setItem(UNLIM_KEY,String(c))}catch{}if(c===100)fetch('/api/achievements',{method:'POST',credentials:'same-origin',headers:{'Content-Type':'application/json'},body:JSON.stringify({ids:['unlimited-100']})}).then(r=>r.json()).then(d=>toast(d.newAchievements)).catch(()=>{});};
const benar=selected?isCorrectAnswer(item,selected):null,lanjut=()=>{if(!selected)return;setQ(q+1);setSelected(null);window.scrollTo(0,0)};
useTombolKuis({jumlah:item.options.length,onPilih:i=>choose(item.options[i].key),onLanjut:lanjut});
return <main className="fokus kuis">{termSheetEl}
  <BarFokus keluar="/ujian" maju={Math.min(1,count/100)} teks={count>=100?T('{n} soal',{n:count}):`${count}/100`}/>
  <div className="fokusAlat"><LangSwitch mode={lang} setMode={setLang}/></div>
  <IsiKuis key={q}><Soal opsi={opsiSoal(item)} ja={item.prompt.ja} id={item.prompt.id} mode={lang} glossary={gloss} onTerm={openTerm} gambar={gambarSoal(item)} info={T('Ujian {y}, soal {n}',{y:item.year,n:item.no})}/>
    <div className="kuisKanan"><Pilihan opsi={opsiSoal(item)} pilih={selected?item.options.findIndex(o=>o.key===selected):null} nilai={benar} kunciTerkunci={selected!==null} onPilih={i=>choose(item.options[i].key)} mode={lang} glossary={gloss} onTerm={openTerm}/>
      <KakiKuis>{selected&&<Pembahasan benar={benar} urut={q}><p>{item.explanation.id}</p></Pembahasan>}<div className="kakiTombol"><button type="button" className="primary big tap" disabled={!selected} onClick={lanjut}>{selected?T('Soal berikutnya'):T('Pilih satu jawaban')} {selected&&<ChevronRight/>}</button></div></KakiKuis></div></IsiKuis>
</main>}
/* Beranda ujian: enam tahun sebagai baris, latihan bebas sebagai satu ajakan di atasnya. */
export function FinalHome(){const [prog,setProg]=useState(getProgress);useEffect(()=>{ensureProgress().then(()=>{setProg({...getProgress()});if(!localStorage.getItem('kk_final_merged')){mergeLocalToServer();try{localStorage.setItem('kk_final_merged','1')}catch{}}});},[]);
  return <main className="page ujianPage"><Atas/>
    <h1>{T('Ujian asli')}</h1><p className="muted">{Tj('Soal asli dari ujian nasional {ujian}. Satu tahun ada 125 soal, dibagi jadi 5 bagian.',{ujian:<span lang="ja">介護福祉士</span>})}</p>
    <Link className="ujianBebas tap" to="/ujian/latihan"><Shuffle size={26}/><span><b>{T('Latihan soal acak')}</b><small>{T('Soal diambil acak dari semua tahun. Tidak dinilai.')}</small></span><ChevronRight size={22}/></Link>
    <h2>{T('Pilih tahun')}</h2>
    <ol className="daftar">{years.map(y=>{const p=prog[y]||{},n=selesaiBagian(p);return <li key={y}><Link className="tahun tap" to={`/ujian/${y}`}><b className="tahunAngka">{y}</b><span className="tahunTeks"><b>{namaUjian(y)}</b><small>{n?T('{a} dari {n} benar',{a:jumlahBenar(p),n:125}):T('Belum dikerjakan')}</small></span><span className="tahunBagian" role="img" aria-label={T('{n} dari 5 bagian selesai',{n})}>{parts.map(x=><i key={x} className={p[x]?'isi':''}/>)}</span><ChevronRight size={20}/></Link></li>})}</ol></main>}
/* Mode dipilih DI SINI, sebelum mengerjakan — bukan lagi lewat <select> kecil di dalam
   quiz yang baru ketahuan setelah soal pertama tampil. Pilihannya disimpan lokal
   (kk_final_mode) DAN dikirim ke server (pref_final_mode) supaya ikut di perangkat lain. */
export function FinalYear(){const {year}=useParams(),y=Number(year),d=META[y];const [p,setP]=useState(()=>getProgress()[y]||{});const [mode,setMode]=useState(()=>{try{return localStorage.getItem('kk_final_mode')||'practice'}catch{return 'practice'}});useEffect(()=>{ensureProgress().then(()=>setP({...(getProgress()[y]||{})}));},[y]);
  const pilihMode=m=>{setMode(m);try{localStorage.setItem('kk_final_mode',m)}catch{};fetch('/api/final',{method:'PATCH',credentials:'same-origin',headers:{'Content-Type':'application/json'},body:JSON.stringify({mode:m})}).catch(()=>{})};
  if(!d)return <main className="page"><Atas ke="/ujian" label={T('Ujian')}/><h1>{T('Soal tahun ini belum ada')}</h1><p className="muted">{T('Yang tersedia tahun 2021 sampai 2026.')}</p></main>;
  return <main className="page ujianPage"><Atas ke="/ujian" label={T('Semua tahun')}/><h1>{T('Ujian {y}',{y})}</h1><p className="muted">{namaUjian(y)}, {tanggal(d.examDate)}{selesaiBagian(p)>0&&<><br/>{T('Nilai terbaikmu {n} dari 125.',{n:jumlahBenar(p)})}</>}</p>
    <div className="modeUjian"><div className="segmen" role="group" aria-label={T('Cara mengerjakan')}><button type="button" className={mode==='practice'?'on':''} aria-pressed={mode==='practice'} onClick={()=>pilihMode('practice')}>{T('Latihan')}</button><button type="button" className={mode==='exam'?'on':''} aria-pressed={mode==='exam'} onClick={()=>pilihMode('exam')}>{T('Ujian')}</button></div>
      <p>{mode==='practice'?T('Setiap kali menjawab, kamu langsung tahu benar atau salah dan bisa baca pembahasannya.'):T('Benar atau salahnya baru kelihatan setelah 25 soal kamu kirim, mirip ujian sungguhan.')}</p></div>
    <ol className="daftar">{parts.map(n=>{const x=p[n];return <li key={n}><Link className="tahun tap" to={`/ujian/${y}/bagian/${n}`}><b className="jadwalNomor">{n}</b><span className="tahunTeks"><b>{T('Bagian {n}',{n})}</b><small>{T('Soal {a} sampai {b}',{a:(n-1)*25+1,b:n*25})}</small></span><b className="orangXp">{x?`${x.best}/25`:''}</b><ChevronRight size={20}/></Link></li>})}</ol>
  </main>}
/* Nomor soal, dipakai dua kali: pita tipis yang menempel di atas dan laci di kanan.
   Pita digeser sendiri supaya nomor yang sedang dibuka selalu di tengah. */
function NomorSoal({kelas,qs,qi,answers,onKe}){const ref=useRef(null);
  useEffect(()=>{const n=ref.current,k=n?.children[qi];if(k&&n.scrollWidth>n.clientWidth)n.scrollTo({left:k.offsetLeft-(n.clientWidth-k.offsetWidth)/2,behavior:'smooth'})},[qi]);
  return <nav ref={ref} className={kelas} aria-label={T('Pindah ke soal')}>{qs.map((x,i)=><button key={x.no} type="button" className={`${i===qi?'kini':''} ${answers[x.no]!==undefined?'isi':''}`} aria-current={i===qi?'true':undefined} aria-label={answers[x.no]!==undefined?T('Soal {n}, sudah dijawab',{n:x.no}):T('Soal {n}',{n:x.no})} onClick={()=>onKe(i)}><b>{x.no}</b></button>)}</nav>}
// `ok` wajib: slice() nerima indeks negatif & non-integer, jadi tanpa cek ini /ujian/2021/bagian/-1
// nyajikan soal 76-100 dengan label "Bagian -1", dan part/1.5 nyajikan soal 13-37 (nyeberang dua
// bagian). Number.isInteger sekaligus nolak NaN, jadi param non-numerik ikut ketangkep.
const bagianAda=(y,n)=>Boolean(META[y])&&Number.isInteger(n)&&n>=1&&n<=parts.length;
export function FinalQuiz(){const {year,part}=useParams(),y=Number(year),n=Number(part);if(!bagianAda(y,n))return <main className="page"><Atas ke="/ujian" label={T('Ujian')}/><h1>{T('Soal ini tidak ada')}</h1></main>;return <TungguSoal y={y}>{soal=><LayarUjian key={`${y}-${n}`} y={y} n={n} qs={soal.slice((n-1)*25,n*25)}/>}</TungguSoal>}
function LayarUjian({y,n,qs}){const nav=useNavigate();const mode=(()=>{try{return localStorage.getItem('kk_final_mode')||'practice'}catch{return 'practice'}})(),[lang,setLang]=useLangMode(),[draf]=useState(()=>bacaDraf(y,n,mode)),[lanjutan,setLanjutan]=useState(Boolean(draf)),[answers,setAnswers]=useState(draf?.answers||{}),[qi,setQi]=useState(draf?.qi||0),[attemptId,setAttemptId]=useState(uuid),[submitErr,setSubmitErr]=useState(null);const {glossary:gloss,openTerm,sheet:termSheetEl}=useTermSheet(lang);const q=qs[qi];const [kosong,setKosong]=useState(null),[kirim,setKirim]=useState(false),[daftar,setDaftar]=useState(false),aksi={};useEffect(()=>{if(Object.keys(answers).length)simpanDraf({y,n,mode,answers,qi})},[answers,qi]);const {refresh:cekSesi}=useAuth();useTombolKuis({jumlah:5,onPilih:i=>aksi.jawab?.(i),onLanjut:()=>aksi.lanjut?.(),onMundur:()=>aksi.mundur?.()});const choose=k=>{if(answers[q.no]===k)return;const ok=isCorrectAnswer(q,k);sfx(mode!=='practice'?'select':ok?'correct':'wrong');if(mode==='practice')bicara(ok?'benar':'salah',{tunda:420});setLanjutan(false);setAnswers(a=>({...a,[q.no]:k}))};
/* Submit server-first: jawaban dikirim mentah, skor dihitung ulang di server dari
   bank soal deterministik. Gagal jaringan → simpan lokal (saved:false) lalu tetap
   lanjut ke Result; entri itu direplay otomatis saat Result terbuka lagi online.
   Gagal 400 (selain UUID usang) → banner error TANPA pindah halaman, retry idempoten
   dengan attemptId yang sama. */
const hitung=()=>qs.reduce((a,x)=>a+(answers[x.no]!==undefined&&isCorrectAnswer(x,answers[x.no])?1:0),0);
const submit=async()=>{if(kirim)return;setKosong(null);setSubmitErr(null);setKirim(true);const answered=Object.keys(answers).length;try{const r=await fetch('/api/final',{method:'POST',credentials:'same-origin',headers:{'Content-Type':'application/json'},body:JSON.stringify({year:y,part:n,mode,answers,attemptId})});if(r.status===400){const b=await r.json().catch(()=>({}));if(b.message==='attemptId must be a UUID'){setAttemptId(uuid());return}setSubmitErr(T('Jawaban gagal dikirim. Coba lagi.'));return}if(r.status===401){savePart(y,n,{best:hitung(),answered,answers,mode});setSubmitErr('sesi');return}if(!r.ok){setSubmitErr(T('Jawaban gagal dikirim. Coba lagi.'));return}const b=await r.json();hapusDraf();const all=readProgress();if(all[y]?.[n]){delete all[y][n];saveProgress(all)}cache[y]={...(cache[y]||{}),[n]:{best:b.best,answered,answers,mode,saved:true,review:b.review}};sfx(b.best>=15?'complete':'select');nav(`/ujian/${y}/bagian/${n}/hasil`)}catch{hapusDraf();savePart(y,n,{best:hitung(),answered,answers,mode});nav(`/ujian/${y}/bagian/${n}/hasil`)}finally{setKirim(false)}};
const ke=i=>{setQi(i);window.scrollTo(0,0)},blm=qs.findIndex(x=>answers[x.no]===undefined),terjawab=Object.keys(answers).length,nilai=mode==='practice'&&answers[q.no]!==undefined?isCorrectAnswer(q,answers[q.no]):null;
/* Lembar mengembalikan fokus ke tombol garis tiga. Sesudah loncat dilepas lagi, kalau tidak Enter malah membuka lacinya. */
const loncat=i=>{setDaftar(false);ke(i);setTimeout(()=>document.activeElement?.blur?.(),0)};
const selesai=()=>blm>=0?setKosong(blm):submit();
aksi.jawab=i=>{if(q.options[i])choose(q.options[i].key)};aksi.lanjut=()=>{if(qi<24)ke(qi+1)};aksi.mundur=()=>{if(qi>0)ke(qi-1)};
return <main className="fokus kuis">{termSheetEl}
  <BarFokus keluar={`/ujian/${y}`} maju={terjawab/25} teks={<>{terjawab}/25<em className="teksLebar"> {T('dijawab')}</em></>} jaga={terjawab>0} pesan={T('Jawabanmu tersimpan di perangkat ini, jadi nanti bisa kamu lanjutkan.')}><button type="button" className="tombolNomor tap" aria-label={T('Daftar nomor soal')} aria-haspopup="dialog" aria-expanded={daftar} onClick={()=>setDaftar(true)}><Menu size={22}/></button></BarFokus>
  <NomorSoal kelas="nomorPita" qs={qs} qi={qi} answers={answers} onKe={ke}/>
  <div className="fokusAlat"><LangSwitch mode={lang} setMode={setLang}/><p className="ulangInfo">{lanjutan?T('Melanjutkan jawaban yang tadi.'):mode==='practice'?T('Mode latihan'):T('Mode ujian')}</p>{lanjutan&&<button type="button" className="tautan" onClick={()=>{hapusDraf();setAnswers({});setLanjutan(false);ke(0)}}>{T('Mulai dari awal')}</button>}</div>
  <IsiKuis key={qi}><Soal opsi={opsiSoal(q)} ja={q.prompt.ja} id={q.prompt.id} mode={lang} glossary={gloss} onTerm={openTerm} gambar={gambarSoal(q)} info={T('Soal {n}',{n:q.no})}/>
    <div className="kuisKanan"><Pilihan opsi={opsiSoal(q)} pilih={answers[q.no]===undefined?null:q.options.findIndex(o=>o.key===answers[q.no])} nilai={nilai} onPilih={i=>choose(q.options[i].key)} mode={lang} glossary={gloss} onTerm={openTerm}/>
      <KakiKuis>{nilai!==null&&<Pembahasan key={answers[q.no]} benar={nilai} urut={qi}><p>{q.explanation.id}</p></Pembahasan>}{submitErr&&<p className="galat" role="alert">{submitErr==='sesi'?<>{T('Kamu perlu masuk lagi. Nilai ini terkirim sendiri setelah kamu masuk.')} <button type="button" className="tautan" onClick={cekSesi}>{T('Masuk lagi')}</button></>:submitErr}</p>}
        <div className="kakiTombol"><button type="button" className="secondary big tap" disabled={qi===0} onClick={()=>ke(qi-1)} aria-label={T('Soal sebelumnya')}><ChevronLeft/></button>{qi<24?<button type="button" className="primary big tap" onClick={()=>ke(qi+1)}>{answers[q.no]===undefined?T('Lewati dulu'):T('Berikutnya')} <ChevronRight/></button>:<button type="button" className="primary big tap" disabled={kirim} onClick={selesai}>{kirim?T('Mengirim…'):T('Kirim jawaban')}</button>}</div></KakiKuis></div></IsiKuis>
  {daftar&&<Lembar onClose={()=>setDaftar(false)} label={T('Daftar nomor soal')} className="laciNomor"><h2>{T('Nomor soal')}</h2><p className="muted">{terjawab?T('{a} sudah dijawab, {b} masih kosong.',{a:terjawab,b:25-terjawab}):T('Belum ada yang dijawab.')}</p><NomorSoal kelas="nomorSoal" qs={qs} qi={qi} answers={answers} onKe={loncat}/></Lembar>}
  {kosong!==null&&<Lembar onClose={()=>setKosong(null)} label={T('Masih ada {n} soal kosong',{n:25-terjawab})} className="tanya"><h2>{T('Masih ada {n} soal kosong',{n:25-terjawab})}</h2><p className="muted">{T('Soal yang kosong dihitung salah.')}</p><div className="tombolBaris"><button type="button" className="primary tap" onClick={()=>{ke(kosong);setKosong(null)}}>{T('Isi soal {n}',{n:qs[kosong].no})}</button><button type="button" className="secondary tap" onClick={submit}>{T('Kirim saja')}</button></div></Lembar>}
</main>}
/* Review per soal. Sumber utama: field `review` dari /api/final (server yang
   merekonstruksi kuncinya). Fallback lokal dipakai HANYA saat entri belum diakui
   server (jalur offline) — kunci ujian memang ikut terbundel di klien karena
   soalnya deterministik, jadi menyembunyikan jawaban benar di sini adalah pilihan
   BELAJAR, bukan pengamanan: tujuannya user mengerjakan ulang, bukan menyontek
   dari layar hasil. */
function localReview(y,n,answers){const qs=(soalTahun(y)||[]).slice((n-1)*25,n*25);return qs.map(q=>{const c=answers?.[q.no]??answers?.[String(q.no)]??null;return {no:q.no,chosen:c||null,correct:!!c&&isCorrectAnswer(q,c)};});}

function ReviewList({review}){
  const benar=review.filter(r=>r.correct).length,kosong=review.filter(r=>!r.chosen).length,salah=review.length-benar-kosong;
  return <section className="rekap"><h2>{T('Hasil tiap soal')}</h2><p className="muted">{T('{b} benar, {s} salah, {k} kosong',{b:benar,s:salah,k:kosong})}</p>
    <ol className="rekapGrid">{review.map(r=>{const k=r.correct?'benar':r.chosen?'salah':'kosong',ket=r.correct?T('benar'):r.chosen?T('salah'):T('kosong');return <li key={r.no} className={`rekap-${k}`} aria-label={`${T('Soal {n}',{n:r.no})}, ${ket}`}><b>{r.no}</b><small>{ket}</small></li>})}</ol>
    <p className="teksKecil">{T('Mau tahu jawaban yang benar? Kerjakan lagi bagian ini dengan mode latihan.')}</p>
  </section>;
}

export function FinalResult(){const {year,part}=useParams(),y=Number(year),n=Number(part);const [p,setP]=useState(null);useEffect(()=>{if(!bagianAda(y,n))return;loadPart(y,n).then(async e=>{if(!e?.review?.length&&e?.answers)await muatTahun(y).catch(()=>{});if(e&&!e.saved&&e.answers){savePart(y,n,{best:e.best||0,answered:e.answered||0,answers:e.answers,mode:e.mode});e={...e,saved:true}}setP(e||{});});},[y,n]);if(!bagianAda(y,n))return <main className="page"><Atas ke="/ujian" label={T('Ujian')}/><h1>{T('Hasil ini tidak ada')}</h1></main>;
  const review=p?.review?.length?p.review:(p&&p.answers?localReview(y,n,p.answers):null);
  // Angka besar = percobaan yang baru saja dikirim. `best` nilai terbaik, bisa lebih tinggi.
  const kini=review?review.filter(r=>r.correct).length:p?.best||0,terbaik=Math.max(kini,p?.best||0),lulus=kini>=15;
  return <main className="page hasilPage"><Atas ke={`/ujian/${y}`} label={T('Ujian {y}',{y})}/>{p===null?<Memuat/>:<>
    <span className="hasilMaskot"><MaskotAktif sapa mood={kini===25?'clap':lulus?'happy':'sad'}/></span>
    <h1>{T('{a} dari {n} benar',{a:kini,n:25})}</h1><p className="muted hasilTeks">{T('Ujian {y}, bagian {n}.',{y,n})} {terbaik>kini?T('Nilai terbaikmu {n}.',{n:terbaik}):T('Ini nilai terbaikmu.')}</p>
    <div className="tombolBaris hasilTombol">{n<5?<Link className="primary big tap" to={`/ujian/${y}/bagian/${n+1}`}>{T('Lanjut ke bagian {n}',{n:n+1})} <ChevronRight/></Link>:<Link className="primary big tap" to="/ujian">{T('Pilih tahun lain')} <ChevronRight/></Link>}<Link className="secondary big tap" to={`/ujian/${y}/bagian/${n}`}>{T('Kerjakan ulang')}</Link></div>
    {review&&<ReviewList review={review}/>}</>}
  </main>}
