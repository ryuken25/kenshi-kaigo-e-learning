/* Kuis.jsx: potongan layar soal yang dipakai kuis level, soal acak, latihan bebas, dan ujian.
   Semua teks Jepang tetap lewat <Furigana>. Di HP: soal, pilihan, lalu kaki yang menempel di
   bawah. Di layar lebar: soal di kiri, pilihan dan pembahasan di kanan. */
import React,{useEffect,useLayoutEffect,useRef} from 'react';
import {Check,X,Volume2,Square} from 'lucide-react';
import Furigana from './Furigana.jsx';
import {MaskotAktif} from './lib/social.jsx';
import {useTTS,toKana} from './lib/tts.js';
import {diam} from './lib/suara.js';

/** Angka 1-5 memilih, Enter lanjut. Mati selama ada dialog terbuka atau fokus di tombol lain. */
export function useTombolKuis({jumlah,onPilih,onLanjut,onMundur}){
  const f=useRef({});f.current={jumlah,onPilih,onLanjut,onMundur};
  useEffect(()=>{
    const k=e=>{
      const {jumlah:j,onPilih:p,onLanjut:l,onMundur:m}=f.current;
      if(e.ctrlKey||e.metaKey||e.altKey||e.repeat||document.querySelector('[role=dialog]')||/INPUT|TEXTAREA/.test(e.target.tagName))return;
      const n=Number(e.key);
      if(n>=1&&n<=j){e.preventDefault();p(n-1);return}
      if(e.key==='Enter'&&l&&!e.target.closest?.('button,a,[role=button]:not([aria-disabled])')){e.preventDefault();l();return}
      if(e.key==='ArrowRight'&&l){e.preventDefault();l()}
      if(e.key==='ArrowLeft'&&m){e.preventDefault();m()}
    };
    window.addEventListener('keydown',k);return ()=>window.removeEventListener('keydown',k);
  },[]);
}

/** Isi layar soal. Di PC dan tablet miring seluruh layar soal harus muat tanpa gulir halaman:
    tiap kolom mengecilkan hurufnya sendiri (--skala) sampai pas. Kalau batas terkecil pun
    belum cukup, kolom itu saja yang bisa digulir. Di HP skala selalu 1. */
const PAS='(min-width:900px) and (min-height:520px) and (orientation:landscape)';
export function IsiKuis({children}){
  const ref=useRef(null);
  const paskan=()=>{
    const isi=ref.current;if(!isi)return;
    const pas=matchMedia(PAS).matches,soal=isi.querySelector('.soal'),pilihan=isi.querySelector('.pilihan');
    const luber=k=>k.scrollHeight>k.clientHeight+1;
    const kecilkan=k=>{let s=1;k.style.setProperty('--skala',s);while(pas&&s>.64&&luber(k))k.style.setProperty('--skala',s=Math.round((s-.03)*100)/100)};
    isi.style.removeProperty('--kiri');kecilkan(soal);kecilkan(pilihan);
    if(!pas)return;
    // Soal kasus panjang dengan pilihan pendek: kolom kiri dilebarkan.
    if(luber(soal)&&!luber(pilihan)){isi.style.setProperty('--kiri','1.5fr');kecilkan(soal);kecilkan(pilihan)}
    // Masih belum muat: pastikan setidaknya jawaban benar atau pilihan user yang kelihatan.
    const o=luber(pilihan)&&(pilihan.querySelector('.opsiBenar')||pilihan.querySelector('.opsiPilih'));
    if(o)pilihan.scrollTop=o.offsetTop-pilihan.offsetTop-(pilihan.clientHeight-o.offsetHeight)/2;
  };
  useLayoutEffect(paskan);
  useEffect(()=>{
    window.addEventListener('resize',paskan);document.fonts?.ready.then(paskan);
    const g=[...ref.current.querySelectorAll('img')];g.forEach(x=>x.addEventListener('load',paskan));
    return ()=>window.removeEventListener('resize',paskan);
  },[]);
  return <div className="kuisIsi" ref={ref}>{children}</div>;
}

export function Soal({ja,id,mode,glossary,onTerm,gambar,info,dengar=true}){
  const {available,speaking,play}=useTTS();
  return <section className="soal">
    {info&&<p className="soalInfo">{info}</p>}
    <Furigana field={{ja,id}} mode={mode} as="h1" className="soalTeks" glossary={glossary} onTerm={onTerm}/>
    {gambar&&<img className="soalGambar" src={gambar} alt="Gambar soal"/>}
    {dengar&&available&&<button type="button" className="soalDengar tap" data-sfx="own" onClick={()=>{diam();play(toKana(ja))}}>{speaking?<Square size={16} fill="currentColor"/>:<Volume2 size={19}/>} {speaking?'Berhenti':'Dengarkan soal'}</button>}
  </section>;
}

/** opsi=[{ja,id}]. `kunci` null = jangan bocorkan jawaban benar, cuma tandai pilihan user.
    `nilai` true/false/null = apakah pilihan user benar (null = belum/tidak dinilai). */
export function Pilihan({opsi,pilih,nilai=null,kunci=null,kunciTerkunci=false,onPilih,mode,glossary,onTerm}){
  return <div className="pilihan" data-sfx="own" role="group" aria-label="Pilihan jawaban">{opsi.map((o,i)=>{
    const ini=pilih===i,benar=nilai!==null&&(kunci===i||(ini&&nilai)),salah=nilai===false&&ini;
    return <div key={i} role="button" tabIndex={0} aria-pressed={ini} aria-disabled={kunciTerkunci||undefined} className={`opsi tap ${ini?'opsiPilih':''} ${benar?'opsiBenar':''} ${salah?'opsiSalah':''} ${kunciTerkunci&&!benar&&!salah?'opsiLewat':''}`} onClick={()=>onPilih(i)} onKeyDown={e=>{if(e.target===e.currentTarget&&(e.key==='Enter'||e.key===' ')&&!(kunciTerkunci&&e.key==='Enter')){e.preventDefault();onPilih(i)}}}>
      <span className="opsiNomor">{benar?<Check size={19} strokeWidth={3} aria-label="Benar"/>:salah?<X size={19} strokeWidth={3} aria-label="Salah"/>:i+1}</span>
      <Furigana field={o} mode={mode} variant="opt" glossary={glossary} onTerm={onTerm}/>
    </div>})}</div>;
}

// Reaksi bergiliran: empat gerak senang dan tiga gerak kecewa, supaya sepuluh soal tidak terasa sama.
const POSE_BENAR=['happy','clap','happy','happy'];
/** Pembahasan. Di HP naik dari bawah bersama tombol lanjut, maskotnya menyusul bereaksi. */
export function Pembahasan({benar,urut=0,children}){
  return <section className={`bahas ${benar?'bahasBenar':'bahasSalah'}`} role="status">
    <span className="bahasMaskot"><MaskotAktif mood={benar?POSE_BENAR[urut%4]:urut%3===1?'surprised':'sad'} gaya={benar?urut:urut%3}/></span>
    <div><b className="bahasJudul">{benar?'Benar!':'Belum tepat'}</b><div className="bahasIsi">{children}</div></div>
  </section>;
}
export const KakiKuis=({children})=><div className="kakiKuis">{children}</div>;
