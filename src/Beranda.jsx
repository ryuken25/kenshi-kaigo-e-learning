/* Beranda.jsx: rumah perawatan. Tiap bab satu ruangan, lampunya menyala waktu babnya beres.
   Di atas rumah cuma ada satu ajakan: lanjut dari level terakhir. Angka-angka menyusul di bawah. */
import React,{useState} from 'react';
import {Link} from 'react-router-dom';
import {ChevronRight,NotebookPen,BookOpenText,Shuffle,Medal} from 'lucide-react';
import {sections} from './data.js';
import {dailyQuote} from './data/quotes.js';
import {useAuth} from './context/AuthContext.jsx';
import {useProgress} from './context/ProgressContext.jsx';
import {useSectionUnlockMap,nextStop,levelBerikut} from './lib/buka.js';
import {useSkin} from './lib/social.jsx';
import {useMedia} from './lib/media.js';
import {sfx} from './lib/sfx.js';
import {Lembar,Memuat,patahJa} from './Kerangka.jsx';
import Rumah from './Rumah.jsx';

export default function Beranda(){
  const {completedCount,loading}=useProgress();
  const {user}=useAuth();
  const buka=useSectionUnlockMap(),skin=useSkin(),lebar=useMedia('(min-width:1024px)');
  const [pilih,setPilih]=useState(null),[lembar,setLembar]=useState(false);
  if(loading)return <main className="page"><Memuat label="Menyalakan lampu…"/></main>;
  const stop=nextStop(buka),kini=stop?.s.id??null,aktif=pilih??kini??13;
  const jam=new Date().getHours(),salam=jam<11?'Ohayō':jam<18?'Konnichiwa':'Konbanwa';
  const nama=(user?.displayName||user?.name||'Kenshi').split(' ')[0];
  const isi=sections.map(s=>({id:s.id,titleJa:s.titleJa,levelCount:s.levelCount,selesai:buka[s.id]?.completedLevels||0}));
  const bukaKamar=id=>{sfx('lampu');setPilih(id);if(!lebar)setLembar(true)};
  const detail=<Kamar s={sections[aktif-1]} info={buka[aktif]} kini={aktif===kini} beres={beresBab(isi[aktif-1])}/>;
  return <main className="beranda">
    <section className="sambut">
      <div className="sambutTeks"><p>{salam}, {nama}.</p>
        {stop?<><h1 lang="ja">{patahJa(stop.l.titleJa)}</h1><p className="sambutArti">{stop.l.titleId}. Bab {stop.s.id}, level {stop.l.id} dari {stop.s.levelCount}.</p></>:<><h1>Semua lampu sudah menyala</h1><p className="sambutArti">152 level beres. Sekarang waktunya soal ujian asli.</p></>}</div>
      {stop?<Link className="primary big tap" to={`/section/${stop.s.id}/level/${stop.l.id}`}>{completedCount?'Lanjut belajar':'Mulai belajar'} <ChevronRight/></Link>:<Link className="primary big tap" to="/ujian">Buka ujian <ChevronRight/></Link>}
    </section>
    <div className="berandaRumah"><Rumah isi={isi} kini={kini} pilih={aktif} onPilih={bukaKamar} skin={skin}/>{lebar&&<aside className="kamarSamping" aria-live="polite">{detail}</aside>}</div>
    {lembar&&!lebar&&<Lembar onClose={()=>setLembar(false)} label={`Bab ${aktif}`} className="lembarKamar">{detail}</Lembar>}
    <Catatan/>
  </main>;
}
const beresBab=x=>x.selesai>=x.levelCount;

/* Isi satu bab: di HP jadi lembar dari bawah, di layar lebar berdiri di samping rumah. */
function Kamar({s,info,kini,beres}){
  const done=info?.completedLevels||0,l=levelBerikut(s,info),resmi=info?.official??s.id===1;
  return <div className="kamarRinci" key={s.id}>
    <p className="kamarNomor">Bab {s.id}{kini?', kamu di sini':''}</p>
    <h2 lang="ja">{patahJa(s.titleJa)}</h2>
    <p className="kamarArti">{s.titleId}</p>
    <p className="muted">{s.descriptionId}</p>
    <div className="kamarMaju"><div className="batang"><i style={{['--p']:done/s.levelCount}}/></div><span>{done} dari {s.levelCount} level</span></div>
    {!resmi&&<p className="teksKecil">Boleh dicoba sekarang. Nilainya baru dihitung setelah 80% bab {s.id-1} selesai.</p>}
    <div className="tombolBaris">{l?<Link className="primary tap" to={`/section/${s.id}/level/${l.id}`}>{done?'Lanjut':'Mulai'} level {l.id}</Link>:<Link className="primary tap" to={`/section/${s.id}/recap`}>Ulang bab ini</Link>}<Link className="secondary tap" to={`/section/${s.id}`}>Semua level</Link></div>
  </div>;
}

/* ---------- catatan di bawah rumah: target hari ini, minggu ini, dan pintu lain ----------
   TIDAK ada fetch baru: semuanya dari /api/progress yang sudah ditarik ProgressContext.
   Tanggal dibandingkan sebagai string 'YYYY-MM-DD' zona Asia/Tokyo, BUKAN selisih
   milidetik: bug runtun-reset-tiap-pagi lahir persis dari aritmetika UTC yang diadu
   dengan tanggal lokal, dan daily_activity.activity_date juga disimpan per zona itu. */
const XP_GOAL=30,LEVEL_GOAL=2,TZ={timeZone:'Asia/Tokyo'},HARI=['Sn','Sl','Rb','Km','Jm','Sb','Mg'];
function Catatan(){
  const {serverProgress}=useProgress();const {user}=useAuth();
  const acts=serverProgress?.recentActivity||[],day=r=>String(r.date).slice(0,10);
  const today=new Date().toLocaleDateString('en-CA',TZ);
  // Senin dihitung dari string tanggal Tokyo, disandarkan ke tengah hari UTC supaya
  // pergeseran zona tidak pernah menggeser harinya. getUTCDay: 0=Minggu, jadi +6 %7.
  const m=new Date(today+'T12:00:00Z');m.setUTCDate(m.getUTCDate()-((m.getUTCDay()+6)%7));
  const jumlah=(k,f)=>acts.reduce((a,r)=>day(r)===k?a+(r[f]||0):a,0);
  const pekan=HARI.map((lbl,i)=>{const d=new Date(m);d.setUTCDate(d.getUTCDate()+i);const k=d.toISOString().slice(0,10);return {k,lbl,xp:jumlah(k,'xpGained')}});
  const puncak=Math.max(XP_GOAL,...pekan.map(d=>d.xp)),mingguXp=pekan.reduce((a,d)=>a+d.xp,0);
  const xp=jumlah(today,'xpGained'),lv=jumlah(today,'levelsCompleted');
  const quote=dailyQuote(today+':'+(user?.id||'guest'));
  return <div className="catatan">
    <section className="catatanHari"><h2>Hari ini</h2>
      <Target label="XP" n={xp} dari={XP_GOAL}/><Target label="Level" n={lv} dari={LEVEL_GOAL}/>
      <p className="teksKecil">{xp>=XP_GOAL?'Target hari ini sudah kekejar. Mantap!':'Dua level sudah cukup untuk satu hari.'}</p></section>
    <section className="catatanMinggu"><h2>Minggu ini</h2>
      <p className="mingguXp"><b>{mingguXp}</b> XP sejak Senin</p>
      <div className="mingguBatang" aria-hidden="true">{pekan.map(d=><span key={d.k} className={d.k===today?'kini':''}><i style={{['--t']:Math.max(.04,d.xp/puncak)}}/><small>{d.lbl}</small></span>)}</div></section>
    <nav className="catatanPintu daftar" aria-label="Latihan lain">
      <Pintu to="/ujian" I={NotebookPen} judul="Ujian asli" isi="Soal 2021 sampai 2026, 125 soal per tahun"/>
      <Pintu to="/practice" I={Shuffle} judul="Soal acak" isi="Dari semua bab, tanpa memengaruhi nilai"/>
      <Pintu to="/glossary" I={BookOpenText} judul="Daftar istilah" isi="Cari kanji, bacaan, atau artinya"/>
      <Pintu to="/achievements" I={Medal} judul="Pencapaian" isi="Lihat yang sudah dan belum terbuka"/></nav>
    <blockquote className="kutipan"><p lang={quote.note?'ja':undefined}>{quote.text}</p>{quote.note&&<footer>{quote.note}</footer>}</blockquote>
  </div>;
}
function Target({label,n,dari}){return <div className="target"><span>{label}</span><div className="batang"><i style={{['--p']:Math.min(1,n/dari)}}/></div><b>{n}/{dari}</b></div>}
function Pintu({to,I:gambar,judul,isi}){const Ikon=gambar;return <Link to={to} className="pintu tap"><Ikon size={24} strokeWidth={2.1}/><span><b>{judul}</b><small>{isi}</small></span><ChevronRight size={20}/></Link>}
