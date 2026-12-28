/* Kaki.jsx: kaki halaman. Halaman depan rumah perawatan: pagar, papan nama, halte, dan mobil
   jemputan yang datang sekali waktu bagian ini terlihat. Sopirnya maskot yang sedang dipilih.
   Kredit VOICEVOX Nemo di sini WAJIB ada selama suaranya dipakai (syarat pemakaiannya). */
import React,{useEffect,useRef,useState} from 'react';
import {Link} from 'react-router-dom';
import {useSkin,charPath} from './lib/social.jsx';
import {sfx} from './lib/sfx.js';
import {T,Tj,kata} from './lib/bahasa.js';

const TAUT=[['/ujian',kata('Ujian asli')],['/practice',kata('Soal acak')],['/glossary',kata('Daftar istilah')],['/friends',kata('Teman')],['/leaderboard',kata('Peringkat')],['/achievements',kata('Pencapaian')]];
const c=n=>`var(--${n})`;

function Mobil({skin}){return <svg viewBox="0 0 232 112" aria-hidden="true">
  <path d="M16 92V36C16 22 24 14 38 14H158C170 14 178 19 184 29L200 55L216 61C223 64 226 69 226 76V92C226 96 223 98 219 98H22C18 98 16 96 16 92Z" fill={c('p')}/>
  <path d="M16 70H226V92C226 96 223 98 219 98H22C18 98 16 96 16 92Z" fill={c('a')}/>
  <path d="M28 28H62V56H28ZM70 28H108V56H70Z" fill={c('langit')}/>
  <path d="M144 28H158C164 28 168 31 171 36L182 56H144Z" fill={c('langit')}/>
  <clipPath id="kakiKaca"><path d="M144 28H158C164 28 168 31 171 36L182 56H144Z"/></clipPath>
  <g clipPath="url(#kakiKaca)"><image className="mobilSopir" href={charPath(skin)} x="143" y="29" width="34" height="30"/></g>
  <path d="M126 24V94M116 62H122" stroke={c('m')} strokeWidth="3" strokeLinecap="round"/>
  <path d="M212 74H226V83H212C209 83 209 74 212 74Z" fill={c('l')}/>
  <rect x="50" y="6" width="84" height="8" rx="3" fill={c('m')}/>
  <path d="M86 92C74 84 72 77 76 73.5C80 70.500 84.500 72 86 76C87.500 72 92 70.500 96 73.500C100 77 98 84 86 92Z" fill={c('p')}/>
  {[58,184].map(x=><g key={x}><path d={`M${x-22} 98A22 22 0 0 1 ${x+22} 98Z`} fill={c('d')}/><g className="mobilRoda"><circle cx={x} cy="96" r="15" fill={c('d')}/><circle cx={x} cy="96" r="7" fill={c('m')}/><path d={`M${x-7} 96H${x+7}M${x} 89V103`} stroke={c('d')} strokeWidth="2.500"/></g></g>)}
</svg>}
const Papan=()=><svg className="kakiPapan" viewBox="0 0 150 112" aria-hidden="true">
  <path d="M28 112V42M122 112V42" stroke={c('k2')} strokeWidth="8"/><path d="M8 34L75 10L142 34V42H8Z" fill={c('a')}/><rect x="16" y="42" width="118" height="42" rx="3" fill={c('k')}/><rect x="23" y="48" width="104" height="30" rx="2" fill={c('p')}/>
  <text x="75" y="70" textAnchor="middle" fontSize="20" fill={c('d')} fontFamily="var(--font-title)">介護の家</text></svg>;
const Halte=()=><svg className="kakiHalte" viewBox="0 0 150 112" aria-hidden="true">
  <path d="M30 112V34" stroke={c('m')} strokeWidth="6"/><circle cx="30" cy="24" r="19" fill={c('b')}/><path d="M20 18H40V30H20ZM20 24H40" stroke={c('p')} strokeWidth="3" fill="none" strokeLinejoin="round"/>
  <path d="M62 86H142M66 66H138" stroke={c('k')} strokeWidth="8" strokeLinecap="round"/><path d="M74 66V112M130 66V112" stroke={c('k2')} strokeWidth="6"/></svg>;

export default function Kaki({masuk}){
  const skin=useSkin(),ref=useRef(null),[tiba,setTiba]=useState(false),[lompat,setLompat]=useState(0);
  useEffect(()=>{
    if(!window.IntersectionObserver){setTiba(true);return}
    const o=new IntersectionObserver(e=>{if(e.some(x=>x.isIntersecting)){setTiba(true);o.disconnect()}},{threshold:.5});
    o.observe(ref.current);return ()=>o.disconnect();
  },[]);
  return <footer className="kaki">
    <div className="kakiTaman rm rmNyala" ref={ref}><Papan/><Halte/>
      <button type="button" className={`kakiMobil tap ${tiba?'tiba':''}`} data-sfx="own" aria-label={T('Sapa mobil jemputan')} onClick={()=>{sfx('pick');setLompat(n=>n+1)}}><span key={lompat} className={lompat?'mobilLompat':''}><Mobil skin={skin}/></span></button>
    </div>
    <div className="kakiIsi"><div className="kakiDalam">
      <div className="kakiMerek"><b>Kenshi Kaigo</b><p>{Tj('Belajar ujian {ujian} dalam bahasa Indonesia, gratis.',{ujian:<span lang="ja">介護福祉士</span>})}</p></div>
      {masuk&&<nav className="kakiTaut" aria-label={T('Halaman lain')}>{TAUT.map(([to,t])=><Link key={to} to={to} className="tap">{T(t)}</Link>)}</nav>}
      <p className="kakiKredit">{Tj('Semua suara memakai {suara}. Situs ini dibuat oleh {pembuat}.',{suara:<a href="https://voicevox.hiroshiba.jp/nemo/" target="_blank" rel="noreferrer">VOICEVOX Nemo</a>,pembuat:<a href="https://wyna.dev" target="_blank" rel="noreferrer">Wyna Dev</a>})} <Link to="/privasi">{T('Privasi')}</Link></p>
    </div></div>
  </footer>;
}
