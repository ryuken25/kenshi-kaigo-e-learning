/* Kerangka.jsx: kepala halaman, navigasi, tombol Beranda, dan dialog yang dipakai semua layar.
   Dua macam layar: layar biasa (ada kepala + navigasi) dan layar fokus (materi, kuis, ujian)
   yang cuma punya satu bilah tipis di atas supaya tidak ada yang mengganggu waktu belajar. */
import React,{useEffect,useRef,useState} from 'react';
import {Link,useLocation,useNavigate} from 'react-router-dom';
import {House,NotebookPen,BookOpenText,Users,Trophy,Palette,CircleUserRound,Flame,Star,Moon,Sun,X,ArrowLeft} from 'lucide-react';
import {useAuth} from './context/AuthContext.jsx';
import {useProgress} from './context/ProgressContext.jsx';
import {MaskotAktif,charPath,useSkin,useDarkMode} from './lib/social.jsx';
import {sfx} from './lib/sfx.js';
import Kaki from './Kaki.jsx';

const LANG_MODES=[['kanji','漢字','Kanji'],['furigana','ふり','Furigana'],['id','ID','Bahasa Indonesia']];
export function LangSwitch({mode,setMode}){
  return <div className="segmen segmenBahasa" role="group" aria-label="Bahasa teks">{LANG_MODES.map(([k,l,n])=><button key={k} type="button" className={mode===k?'on':''} aria-pressed={mode===k} aria-label={n} lang={k==='id'?undefined:'ja'} onClick={()=>setMode(k)}>{l}</button>)}</div>;
}

/* Judul Jepang: beri titik patah sebelum deretan katakana panjang, supaya 非言語コミュニケーション
   terbelah di batas kata dan tidak meluber di layar sempit. */
export const patahJa=t=>String(t).split(/(?<=[^ァ-ヶー])(?=[ァ-ヶー]{5,})/).flatMap((x,i)=>i?[<wbr key={i}/>,x]:[x]);
export function Memuat({label='Sebentar ya…'}){return <div className="memuat" role="status"><MaskotAktif mood="sleepy"/><p>{label}</p></div>}

/* Dialog kecil. Fokus masuk ke lembarnya, Escape menutup, fokus kembali ke pemicunya. */
export function Lembar({onClose,label,className='',children}){
  const ref=useRef(null);
  useEffect(()=>{
    const asal=document.activeElement,isi=ref.current;isi?.focus();
    const lama=document.body.style.overflow;document.body.style.overflow='hidden';
    const k=e=>{
      if(e.key==='Escape'){e.stopPropagation();onClose();return}
      if(e.key!=='Tab'||!isi)return;
      const f=[...isi.querySelectorAll('a[href],button:not(:disabled),input')];if(!f.length)return;
      const a=f[0],z=f[f.length-1];
      if(e.shiftKey&&(document.activeElement===a||document.activeElement===isi)){e.preventDefault();z.focus()}
      else if(!e.shiftKey&&document.activeElement===z){e.preventDefault();a.focus()}
    };
    document.addEventListener('keydown',k,true);
    return ()=>{document.removeEventListener('keydown',k,true);document.body.style.overflow=lama;asal?.focus?.({preventScroll:true})};
  },[]);
  return <div className="tirai" onClick={onClose}><section ref={ref} tabIndex={-1} className={`lembar ${className}`} role="dialog" aria-modal="true" aria-label={label} onClick={e=>e.stopPropagation()}><button type="button" className="lembarTutup tap" aria-label="Tutup" onClick={onClose}><X size={20}/></button>{children}</section></div>;
}

/** Tombol pulang. Ada di kiri atas SEMUA layar selain beranda. */
export function TombolBeranda({onClick}){return <Link to="/belajar" className="tombolBeranda tap" onClick={onClick}><House size={20}/><span>Beranda</span></Link>}

/** Baris atas layar biasa: Beranda, lalu (kalau ada) satu langkah mundur. */
export function Atas({ke,label,children}){return <div className="atas"><TombolBeranda/>{ke&&<Link to={ke} className="atasMundur tap"><ArrowLeft size={18}/><span>{label}</span></Link>}{children}</div>}

/** Bilah layar fokus. `jaga` = ada jawaban yang belum tersimpan, jadi keluar ditanya dulu. */
export function BarFokus({keluar,maju,teks,jaga=false,pesan='Jawaban di kuis ini belum tersimpan, jadi nanti mulai lagi dari soal pertama.',children}){
  const nav=useNavigate();const [tuju,setTuju]=useState(null);
  const cegah=to=>e=>{if(!jaga)return;e.preventDefault();setTuju(to)};
  return <><div className="barFokus"><TombolBeranda onClick={cegah('/belajar')}/><div className="barFokusTengah"><div className="batang" role="progressbar" aria-valuemin={0} aria-valuemax={100} aria-valuenow={Math.round(maju*100)} aria-label="Kemajuan"><i style={{['--p']:maju}}/></div><span>{teks}</span></div>{children}<Link to={keluar} className="barFokusTutup tap" aria-label="Keluar" onClick={cegah(keluar)}><X size={22}/></Link></div>
    {tuju&&<Lembar onClose={()=>setTuju(null)} label="Keluar dari sini?" className="tanya"><h2>Keluar dari sini?</h2><p className="muted">{pesan}</p><div className="tombolBaris"><button type="button" className="primary tap" onClick={()=>setTuju(null)}>Lanjut mengerjakan</button><button type="button" className="secondary tap" onClick={()=>nav(tuju)}>Keluar</button></div></Lembar>}</>;
}

const NAV=[
  {to:'/belajar',I:House,label:'Beranda',match:p=>p==='/belajar'||p.startsWith('/section')||p==='/practice'},
  {to:'/ujian',I:NotebookPen,label:'Ujian',match:p=>p.startsWith('/ujian')},
  {to:'/glossary',I:BookOpenText,label:'Istilah',match:p=>p.startsWith('/glossary')},
  {to:'/friends',I:Users,label:'Teman',lebar:true,match:p=>p.startsWith('/friends')},
  {to:'/leaderboard',I:Trophy,label:'Peringkat',lebar:true,match:p=>p.startsWith('/leaderboard')},
  {to:'/tema',I:Palette,label:'Tema',match:p=>p.startsWith('/tema')},
  {to:'/profile',I:CircleUserRound,label:'Profil',match:p=>p==='/profile'||p==='/achievements'},
];
const FOKUS=/^\/section\/[^/]+\/level\/[^/]+\/(materi|quiz)$|^\/ujian\/(latihan$|[^/]+\/bagian\/[^/]+$)|^\/practice$|^\/onboarding$/;

export function Shell({children}){
  const {pathname:p,search}=useLocation();
  const {status}=useAuth();
  const {loading,streakCurrent,totalXp}=useProgress();
  const skin=useSkin();
  const [gelap,setGelap]=useDarkMode();
  useEffect(()=>{window.scrollTo(0,0)},[p,search.includes('q=')?'':search]);
  const polos=p==='/'||p==='/login'||status!=='authenticated',fokus=FOKUS.test(p);
  const isi=n=>loading?'…':n;
  if(polos||fokus)return <div className={`app ${fokus?'appFokus':'appPolos'}`}>{children}{(p==='/'||p==='/login')&&<Kaki/>}</div>;
  return <div className="app">
    <header className="kepala"><div className="kepalaIsi">
      <Link to="/belajar" className="merek" aria-label="Kenshi Kaigo, ke beranda"><img src={charPath(skin)} alt="" width="40" height="40"/><b>Kenshi Kaigo</b></Link>
      <nav className="navUtama" aria-label="Menu utama">{NAV.map(({to,I:gambar,label,match,lebar})=>{const Ikon=gambar;return <Link key={to} to={to} className={`navTaut tap ${lebar?'navLebar':''}`} aria-current={match(p)?'page':undefined}><Ikon size={22} strokeWidth={2.2}/><span>{label}</span></Link>})}</nav>
      <div className="kepalaAngka"><Link to="/profile" title="Hari berturut-turut"><Flame size={18}/><b>{isi(streakCurrent)}</b><span className="sr-only">hari berturut-turut</span></Link><Link to="/leaderboard" title="Total XP"><Star size={18}/><b>{isi(totalXp)}</b><small>XP</small></Link>
        <button type="button" className="tombolMode tap" data-sfx="own" aria-label={gelap?'Pakai mode terang':'Pakai mode gelap'} onClick={()=>{sfx(gelap?'on':'off');setGelap(!gelap)}}>{gelap?<Sun size={20}/>:<Moon size={20}/>}</button></div>
    </div></header>
    {children}<Kaki masuk/>
  </div>;
}
