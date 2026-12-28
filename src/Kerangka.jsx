/* Kerangka.jsx: kepala halaman, navigasi, tombol Beranda, dan dialog yang dipakai semua layar.
   Dua macam layar: layar biasa (ada kepala + navigasi) dan layar fokus (materi, kuis, ujian)
   yang cuma punya satu bilah tipis di atas supaya tidak ada yang mengganggu waktu belajar. */
import React,{useEffect,useRef,useState} from 'react';
import {Link,useLocation,useNavigate} from 'react-router-dom';
import {X} from 'lucide-react';
import {IkonRumah,IkonUjian,IkonKamus,IkonTeman,IkonProfil,IkonHari,IkonXp,IkonLampu,RumahMini} from './Ikon.jsx';
import {useAuth} from './context/AuthContext.jsx';
import {useProgress} from './context/ProgressContext.jsx';
import {MaskotAktif,charPath,useSkin,useDarkMode} from './lib/social.jsx';
import {sfx} from './lib/sfx.js';
import {T,kata,bahasa,useBahasa} from './lib/bahasa.js';
import Kaki from './Kaki.jsx';

const LANG_MODES=[['kanji','漢字','Kanji'],['furigana','ふり','Furigana'],['id','ID','Bahasa Indonesia']];
export function LangSwitch({mode,setMode}){
  return <div className="segmen segmenBahasa" role="group" aria-label={T('Tampilan teks')}>{LANG_MODES.map(([k,l,n])=><button key={k} type="button" className={mode===k?'on':''} aria-pressed={mode===k} aria-label={`${l}, ${n}`} lang={k==='id'?undefined:'ja'} onClick={()=>setMode(k)}>{l}</button>)}</div>;
}

/* Judul Jepang: beri titik patah sebelum deretan katakana panjang, supaya 非言語コミュニケーション
   terbelah di batas kata dan tidak meluber di layar sempit. */
export const patahJa=t=>String(t).split(/(?<=[^ァ-ヶー])(?=[ァ-ヶー]{5,})/).flatMap((x,i)=>i?[<wbr key={i}/>,x]:[x]);
export function Memuat({label}){return <div className="memuat" role="status"><MaskotAktif mood="sleepy"/><p>{label||T('Sebentar ya…')}</p></div>}
/** Halaman yang datanya gagal diambil. Selalu ada jalan mencoba lagi, jangan berputar selamanya. */
export function GagalMuat({onUlang}){return <div className="kosong gagalMuat" role="alert"><MaskotAktif mood="sad"/><h1>{T('Halaman ini gagal dimuat')}</h1><p>{T('Cek internetmu, lalu coba lagi.')}</p><button type="button" className="primary big tap" onClick={onUlang}>{T('Muat ulang')}</button></div>}
/* Jaring terakhir: satu komponen yang error tidak boleh membuat seluruh layar putih. */
export class Jaring extends React.Component{
  state={rusak:false};
  static getDerivedStateFromError(){return {rusak:true}}
  /* React.lazy mengingat kegagalannya, jadi layar yang gagal diunduh waktu offline cuma sembuh dengan muat ulang.
     Hanya kalau layar galat ini yang sedang tampil: halaman lain (kuis, formulir) tidak boleh ikut dimuat ulang. */
  online=()=>{if(this.state.rusak)location.reload()};
  componentDidMount(){addEventListener('online',this.online)}
  componentWillUnmount(){removeEventListener('online',this.online)}
  componentDidCatch(e){if(e?.putus&&navigator.onLine)location.reload()}
  componentDidUpdate(lama){if(this.state.rusak&&lama.alamat!==this.props.alamat)this.setState({rusak:false})}
  render(){return this.state.rusak?<main className="page"><div className="kosong gagalMuat" role="alert"><MaskotAktif mood="sad"/><h1>{T('Halaman ini bermasalah')}</h1><p>{T('Muat ulang dulu. Kalau masih begini, kembali ke Beranda.')}</p><div className="tombolBaris"><button type="button" className="primary big tap" onClick={()=>location.reload()}>{T('Muat ulang')}</button><a className="secondary big tap" href="/belajar">{T('Beranda')}</a></div></div></main>:this.props.children}
}
/** Terjemahan soal, pembahasan, dan materi baru ada bahasa Indonesianya. Bilang terus terang di mode lain. */
export const CatatanIsi=()=>bahasa()==='id'?null:<p className="catatanIsi">{T('Bagian ini baru ada dalam bahasa Indonesia.')}</p>;

/* Dialog kecil. Fokus masuk ke lembarnya, Escape menutup, fokus kembali ke pemicunya. */
export function Lembar({onClose,label,className='',children}){
  const ref=useRef(null),tutup=useRef(onClose);tutup.current=onClose;
  useEffect(()=>{
    const asal=document.activeElement,isi=ref.current;isi?.focus();
    const lama=document.body.style.overflow;document.body.style.overflow='hidden';
    const k=e=>{
      if(e.key==='Escape'){e.stopPropagation();tutup.current();return}
      if(e.key!=='Tab'||!isi)return;
      const f=[...isi.querySelectorAll('a[href],button:not(:disabled),input')];if(!f.length)return;
      const a=f[0],z=f[f.length-1];
      // Fokus bisa jatuh ke luar lembar, misalnya tombol yang baru ditekan jadi mati.
      if(!isi.contains(document.activeElement)){e.preventDefault();(e.shiftKey?z:a).focus();return}
      if(e.shiftKey&&(document.activeElement===a||document.activeElement===isi)){e.preventDefault();z.focus()}
      else if(!e.shiftKey&&document.activeElement===z){e.preventDefault();a.focus()}
    };
    document.addEventListener('keydown',k,true);
    // Tombol Kembali di Android menutup lembar ini, bukan meninggalkan kuisnya.
    let penjaga=null;try{if('CloseWatcher' in window){penjaga=new CloseWatcher();penjaga.onclose=()=>tutup.current()}}catch{}
    return ()=>{penjaga?.destroy();document.removeEventListener('keydown',k,true);document.body.style.overflow=lama;asal?.focus?.({preventScroll:true})};
  },[]);
  return <div className="tirai" onClick={onClose}><section ref={ref} tabIndex={-1} className={`lembar ${className}`} role="dialog" aria-modal="true" aria-label={label} onClick={e=>e.stopPropagation()}><button type="button" className="lembarTutup tap" aria-label={T('Tutup')} onClick={onClose}><X size={20}/></button>{children}</section></div>;
}

/** Tombol pulang. Ada di kiri atas SEMUA layar selain beranda. */
export function TombolBeranda({onClick}){return <Link to="/belajar" className="tombolBeranda tap" onClick={onClick}><RumahMini/><span>{T('Beranda')}</span></Link>}

/** Baris atas layar biasa: Beranda, lalu (kalau ada) satu langkah mundur. */
export function Atas({ke,label,children}){return <div className="atas"><TombolBeranda/>{ke&&<Link to={ke} className="atasMundur tap"><span>{label}</span></Link>}{children}</div>}

/** Bilah layar fokus. `jaga` = ada jawaban yang belum tersimpan, jadi keluar ditanya dulu. */
export function BarFokus({keluar,maju=null,teks,jaga=false,pesan,children}){
  const nav=useNavigate();const [tuju,setTuju]=useState(null);
  const cegah=to=>e=>{if(!jaga)return;e.preventDefault();setTuju(to)};
  return <><div className="barFokus"><TombolBeranda onClick={cegah('/belajar')}/><div className="barFokusTengah">{maju!==null&&<div className="batang" role="progressbar" aria-valuemin={0} aria-valuemax={100} aria-valuenow={Math.round(maju*100)} aria-label={T('Sudah sejauh mana')}><i style={{['--p']:maju}}/></div>}<span>{teks}</span></div>{children}<Link to={keluar} className="barFokusTutup tap" aria-label={T('Keluar')} onClick={cegah(keluar)}><X size={22}/></Link></div>
    {tuju&&<Lembar onClose={()=>setTuju(null)} label={T('Yakin mau keluar?')} className="tanya"><h2>{T('Yakin mau keluar?')}</h2><p className="muted">{pesan||T('Jawaban kuis ini belum disimpan. Kalau keluar, nanti kamu mulai lagi dari soal pertama.')}</p><div className="tombolBaris"><button type="button" className="primary tap" onClick={()=>setTuju(null)}>{T('Lanjut mengerjakan')}</button><button type="button" className="secondary tap" onClick={()=>nav(tuju)}>{T('Keluar')}</button></div></Lembar>}</>;
}

const NAV=[
  {to:'/belajar',I:IkonRumah,label:kata('Beranda'),match:p=>p==='/belajar'||p.startsWith('/section')||p==='/practice'},
  {to:'/ujian',I:IkonUjian,label:kata('Ujian'),match:p=>p.startsWith('/ujian')},
  {to:'/glossary',I:IkonKamus,label:kata('Istilah'),match:p=>p.startsWith('/glossary')},
  {to:'/friends',I:IkonTeman,label:kata('Sosial'),match:p=>['/friends','/leaderboard','/achievements'].includes(p)},
  {to:'/profile',I:IkonProfil,label:kata('Profil'),match:p=>p.startsWith('/profile')||p==='/tema'},
];
const FOKUS=/^\/section\/[^/]+\/level\/[^/]+\/(materi|quiz)$|^\/ujian\/(latihan$|[^/]+\/bagian\/[^/]+$)|^\/practice$|^\/onboarding$/;

/* Judul tab browser per halaman. null = halaman itu mengatur judulnya sendiri (rincian istilah). */
function judulHalaman(p){
  const [,a,b,,d]=p.split('/');
  if(a==='glossary')return b?null:T('Daftar istilah');
  if(a==='section')return d?`${T('Bab {n}',{n:b})}, ${T('level {n}',{n:d})}`:T('Bab {n}',{n:b});
  if(a==='ujian')return b==='latihan'?T('Latihan soal acak'):b?T('Ujian {y}',{y:b}):T('Ujian');
  return {login:T('Masuk'),privasi:T('Privasi'),belajar:T('Beranda'),practice:T('Soal acak'),friends:T('Teman'),leaderboard:T('Peringkat'),achievements:T('Pencapaian'),profile:T('Profil'),tema:T('Tema'),onboarding:T('Kenalan dulu')}[a]||'';
}

export function Shell({children}){
  const {pathname:p,search}=useLocation();
  const {status}=useAuth();
  const {loading,gagal,refresh,streakCurrent,totalXp}=useProgress();
  const skin=useSkin();
  const [gelap,setGelap]=useDarkMode(),kini=useBahasa();
  useEffect(()=>{window.scrollTo(0,0)},[p,search.includes('q=')?'':search]);
  const awal=useRef(true);
  // Tombol yang baru ditekan ikut hilang waktu pindah layar: fokus dipindah ke isi, tidak jatuh ke <body>.
  useEffect(()=>{if(awal.current){awal.current=false;return}if(document.activeElement===document.body)document.getElementById('isi')?.focus({preventScroll:true})},[p]);
  // Daftar istilah kembali ke posisi terakhir cuma kalau orangnya baru dari rincian istilah.
  useEffect(()=>{if(!p.startsWith('/glossary'))try{sessionStorage.removeItem('kk_glossary_state')}catch{}},[p]);
  useEffect(()=>{const j=judulHalaman(p);if(j!==null)document.title=j?`${j} · Kenshi Kaigo`:'Kenshi Kaigo E-Learning'},[p,kini]);
  const polos=p==='/'||p==='/login'||p==='/privasi'||status!=='authenticated',fokus=FOKUS.test(p);
  const isi=n=>loading?'…':gagal?'–':n;
  if(polos||fokus)return <div id="isi" tabIndex={-1} className={`app ${fokus?'appFokus':'appPolos'}`}>{children}{(p==='/'||p==='/login'||p==='/privasi')&&<Kaki/>}</div>;
  return <div className="app">
    <a className="lewati" href="#isi" onClick={e=>{e.preventDefault();document.getElementById('isi')?.focus()}}>{T('Lewati ke isi')}</a>
    <header className="kepala"><div className="kepalaIsi">
      <Link to="/belajar" className="merek" aria-label={T('Kenshi Kaigo, ke beranda')}><img src={charPath(skin)} alt="" width="40" height="40"/><b><span>Kenshi </span>Kaigo</b></Link>
      <nav className="navUtama" aria-label={T('Menu utama')}>{NAV.map(({to,I:gambar,label,match})=>{const Ikon=gambar;return <Link key={to} to={to} className="navTaut tap" aria-current={match(p)?'page':undefined}><Ikon size={24}/><span>{T(label)}</span></Link>})}</nav>
      <div className="kepalaAngka"><Link to="/profile" title={T('Hari belajar berturut-turut')}><IkonHari size={20}/><b>{isi(streakCurrent)}</b><span className="sr-only">{T('Hari belajar berturut-turut')}</span></Link><Link to="/leaderboard" title={T('Total XP')}><IkonXp size={21}/><b>{isi(totalXp)}</b><small>XP</small></Link>
        <button type="button" className="tombolMode tap" data-sfx="own" aria-label={gelap?T('Pakai mode terang'):T('Pakai mode gelap')} onClick={()=>{sfx(gelap?'on':'off');setGelap(!gelap)}}><IkonLampu size={24} nyala={!gelap}/></button></div>
    </div></header>
    <div id="isi" tabIndex={-1}>{gagal?<main className="page"><GagalMuat onUlang={refresh}/></main>:children}</div><Kaki masuk/>
  </div>;
}
