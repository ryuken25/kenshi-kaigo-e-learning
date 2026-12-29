/* Beranda.jsx: rumah perawatan. Tiap bab satu ruangan, lampunya menyala waktu babnya beres.
   Di atas rumah cuma ada satu ajakan: lanjut dari level terakhir. Angka-angka menyusul di bawah. */
import React,{useState} from 'react';
import {Link} from 'react-router-dom';
import {ChevronRight} from 'lucide-react';
import {IkonUjian,IkonAcak,IkonKamus,IkonMedali} from './Ikon.jsx';
import {sections} from './data.js';
import {dailyQuote} from './data/quotes.js';
import {useAuth} from './context/AuthContext.jsx';
import {useProgress} from './context/ProgressContext.jsx';
import {useSectionUnlockMap,nextStop,levelBerikut} from './lib/buka.js';
import {useSkin} from './lib/social.jsx';
import {useMedia} from './lib/media.js';
import {sfx} from './lib/sfx.js';
import {T,Tj,kata,arti,ketBab,bahasa} from './lib/bahasa.js';
import {Lembar,Memuat,patahJa} from './Kerangka.jsx';
import Rumah from './Rumah.jsx';

export default function Beranda(){
  const {completedCount,loading}=useProgress();
  const {user}=useAuth();
  const buka=useSectionUnlockMap(),skin=useSkin(),lebar=useMedia('(min-width:1024px)');
  const [pilih,setPilih]=useState(null),[lembar,setLembar]=useState(false);
  if(loading)return <main key="muat" className="page"><Memuat/></main>;
  const stop=nextStop(buka),kini=stop?.s.id??null,aktif=pilih??kini??13;
  const sapaan=(user?.displayName||user?.name||'Kenshi').split(' ')[0];
  const jam=new Date().getHours(),salam=jam<11?T('Selamat pagi, {nama}.',{nama:sapaan}):jam<15?T('Selamat siang, {nama}.',{nama:sapaan}):jam<18?T('Selamat sore, {nama}.',{nama:sapaan}):T('Selamat malam, {nama}.',{nama:sapaan});
  const isi=sections.map(s=>({id:s.id,titleJa:s.titleJa,levelCount:s.levelCount,selesai:buka[s.id]?.completedLevels||0}));
  const bukaKamar=id=>{sfx('lampu');setPilih(id);if(!lebar)setLembar(true)};
  const detail=<Kamar s={sections[aktif-1]} info={buka[aktif]} kini={aktif===kini} beres={beresBab(isi[aktif-1])} sudahDiAtas={lebar}/>;
  return <main className="beranda">
    <section className="sambut">
      <div className="sambutTeks"><p>{salam}</p>
        {stop?<><h1 lang="ja">{patahJa(stop.l.titleJa)}</h1><p className="sambutArti">{arti(stop.l)&&`${arti(stop.l)}. `}{T('Bab {b}, level {l} dari {n}.',{b:stop.s.id,l:stop.l.id,n:stop.s.levelCount})}</p></>:<><h1>{T('Semua level sudah selesai')}</h1><p className="sambutArti">{T('152 level sudah kamu kerjakan. Sekarang coba soal ujian aslinya.')}</p></>}</div>
      {stop?<Link className="primary big tap" to={`/section/${stop.s.id}/level/${stop.l.id}`}>{completedCount?T('Lanjut belajar'):T('Mulai belajar')} <ChevronRight/></Link>:<Link className="primary big tap" to="/ujian">{T('Buka soal ujian')} <ChevronRight/></Link>}
    </section>
    <div className="berandaRumah"><Rumah isi={isi} kini={kini} pilih={aktif} onPilih={bukaKamar} skin={skin}/>{lebar&&<aside className="kamarSamping" aria-live="polite">{detail}</aside>}</div>
    {lembar&&!lebar&&<Lembar onClose={()=>setLembar(false)} label={T('Bab {n}',{n:aktif})} className="lembarKamar">{detail}</Lembar>}
    <Catatan/>
  </main>;
}
const beresBab=x=>x.selesai>=x.levelCount;

/* Isi satu bab: di HP jadi lembar dari bawah, di layar lebar berdiri di samping rumah. */
function Kamar({s,info,kini,beres,sudahDiAtas}){
  const done=info?.completedLevels||0,l=levelBerikut(s,info),resmi=info?.official??s.id===1;
  return <div className="kamarRinci" key={s.id}>
    <p className="kamarNomor">{kini?T('Bab {n}, sedang kamu pelajari',{n:s.id}):T('Bab {n}',{n:s.id})}</p>
    <h2 lang="ja">{patahJa(s.titleJa)}</h2>
    {arti(s)&&<p className="kamarArti">{arti(s)}</p>}
    <p className="muted">{ketBab(s)}</p>
    <div className="kamarMaju"><div className="batang"><i style={{['--p']:done/s.levelCount}}/></div><span>{T('{a} dari {n} level selesai',{a:done,n:s.levelCount})}</span></div>
    {!resmi&&<BelumResmi bab={s.id}/>}
    <div className="kamarTombol">{l?<Link className={`${kini&&sudahDiAtas?'secondary':'primary'} big tap`} to={`/section/${s.id}/level/${l.id}`}>{done?T('Lanjut ke level {n}',{n:l.id}):T('Mulai belajar')} <ChevronRight/></Link>:<Link className="primary big tap" to={`/section/${s.id}/recap`}>{T('Ulangi bab ini')} <ChevronRight/></Link>}
      <Link className="tautan" to={`/section/${s.id}`}>{T('Pilih level sendiri')}</Link></div>
  </div>;
}
/** Bab sebelumnya belum 80%: boleh belajar, tapi hasilnya dicatat sebagai percobaan, tanpa XP. */
export const BelumResmi=({bab})=><p className="teksKecil">{T('Bab {a} belum 80% selesai. Kamu tetap boleh belajar di bab ini, tapi levelnya belum dihitung selesai dan belum dapat XP.',{a:bab-1})}</p>;

/* ---------- catatan di bawah rumah: target hari ini, minggu ini, dan pintu lain ----------
   TIDAK ada fetch baru: semuanya dari /api/progress yang sudah ditarik ProgressContext.
   Tanggal dibandingkan sebagai string 'YYYY-MM-DD' zona Asia/Tokyo, BUKAN selisih
   milidetik: bug runtun-reset-tiap-pagi lahir persis dari aritmetika UTC yang diadu
   dengan tanggal lokal, dan daily_activity.activity_date juga disimpan per zona itu. */
const XP_GOAL=30,LEVEL_GOAL=2,TZ={timeZone:'Asia/Tokyo'},HARI=[kata('Sen'),kata('Sel'),kata('Rab'),kata('Kam'),kata('Jum'),kata('Sab'),kata('Min')];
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
    <section className="catatanHari"><h2>{T('Hari ini')}</h2>
      <Target label="XP" n={xp} dari={XP_GOAL}/><Target label={T('Level')} n={lv} dari={LEVEL_GOAL}/>
      <p className="teksKecil">{xp>=XP_GOAL?T('Target XP hari ini sudah tercapai.'):T('Kurang {n} XP lagi untuk target hari ini.',{n:XP_GOAL-xp})}</p></section>
    <section className="catatanMinggu"><h2>{T('Minggu ini')}</h2>
      <p className="mingguXp">{Tj('{xp} XP sejak Senin',{xp:<b>{mingguXp}</b>})}</p>
      <div className="mingguBatang" aria-hidden="true">{pekan.map(d=><span key={d.k} className={d.k===today?'kini':''}><i style={{['--t']:Math.max(.04,d.xp/puncak)}}/><small>{T(d.lbl)}</small></span>)}</div></section>
    <nav className="catatanPintu daftar" aria-label={T('Latihan lain')}>
      <Pintu to="/ujian" I={IkonUjian} judul={T('Ujian asli')} isi={T('Soal tahun 2021 sampai 2026')}/>
      <Pintu to="/practice" I={IkonAcak} judul={T('Soal acak')} isi={T('Dari semua bab, tidak dinilai')}/>
      <Pintu to="/glossary" I={IkonKamus} judul={T('Daftar istilah')} isi={T('Cari kata, cara baca, dan artinya')}/>
      <Pintu to="/achievements" I={IkonMedali} judul={T('Pencapaian')} isi={T('Lihat apa saja yang sudah kamu dapat')}/></nav>
    <blockquote className="kutipan"><p lang="ja">{quote.text}</p><footer>{quote[bahasa()]}</footer></blockquote>
  </div>;
}
function Target({label,n,dari}){return <div className="target"><span>{label}</span><div className="batang"><i style={{['--p']:Math.min(1,n/dari)}}/></div><b>{n}/{dari}</b></div>}
function Pintu({to,I:gambar,judul,isi}){const Ikon=gambar;return <Link to={to} className="pintu tap"><Ikon size={28}/><span><b>{judul}</b><small>{isi}</small></span><ChevronRight size={20}/></Link>}
