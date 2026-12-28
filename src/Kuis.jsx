/* Kuis.jsx: potongan layar soal yang dipakai kuis level, soal acak, latihan bebas, dan ujian.
   Semua teks Jepang tetap lewat <Furigana>. Di HP: soal, pilihan, lalu kaki yang menempel di
   bawah. Di layar lebar: soal di kiri, pilihan dan pembahasan di kanan. */
import React,{useEffect,useId,useLayoutEffect,useRef} from 'react';
import {Check,X,Square} from 'lucide-react';
import {IkonDengar} from './Ikon.jsx';
import Furigana from './Furigana.jsx';
import {MaskotAktif} from './lib/social.jsx';
import {caraGulir,tombolAngkaAktif} from './lib/gerak.js';
import {T} from './lib/bahasa.js';
import {CatatanIsi} from './Kerangka.jsx';
import {usePembaca,bacakan,hentikan} from './lib/suaraSoal.js';

/** Angka 1-5 memilih, Enter lanjut. Mati selama ada dialog terbuka atau fokus di tombol lain. */
export function useTombolKuis({jumlah,onPilih,onLanjut,onMundur}){
  const f=useRef({});f.current={jumlah,onPilih,onLanjut,onMundur};
  useEffect(()=>{
    const k=e=>{
      const {jumlah:j,onPilih:p,onLanjut:l,onMundur:m}=f.current;
      if(e.defaultPrevented||e.ctrlKey||e.metaKey||e.altKey||e.repeat||document.querySelector('[role=dialog]')||/INPUT|TEXTAREA/.test(e.target.tagName))return;
      const n=Number(e.key);
      if(n>=1&&n<=j&&tombolAngkaAktif()){e.preventDefault();hentikan();p(n-1);return}
      if(e.key==='Enter'&&l&&!e.target.closest?.('button,a,summary,[role=button]:not([aria-disabled])')){e.preventDefault();l();return}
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
    soal.style.setProperty('--tinggi',soal.offsetHeight+'px'); // dipakai HP miring: soal panjang menempel di ujung bawahnya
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
    if(document.activeElement===document.body)ref.current.querySelector('.soal')?.focus({preventScroll:true}); // soal berganti: fokus ikut ke soal baru
    const g=[...ref.current.querySelectorAll('img')];g.forEach(x=>x.addEventListener('load',paskan));
    return ()=>window.removeEventListener('resize',paskan);
  },[]);
  return <div className="kuisIsi" ref={ref}>{children}</div>;
}

export function Soal({ja,id,mode,glossary,onTerm,gambar,info,opsi=[]}){
  const {bagian,gagal}=usePembaca(),bicara=bagian!==null;
  useEffect(()=>hentikan,[ja]); // pindah soal atau keluar layar: berhenti membaca
  return <section className="soal" tabIndex={-1}>
    <div className="soalAtas">{info&&<p className="soalInfo">{info}</p>}<button type="button" className="soalDengar tap" data-sfx="own" aria-pressed={bicara} onClick={()=>bicara?hentikan():bacakan(ja,opsi.map(o=>o.ja))}>{bicara?<Square size={16} fill="currentColor"/>:<IkonDengar size={21}/>} {bicara?T('Berhenti'):gagal?T('Suaranya gagal diputar'):T('Dengarkan soal')}</button></div>
    <Furigana field={{ja,id}} mode={mode} as="h1" className="soalTeks" glossary={glossary} onTerm={onTerm}/>
    {gambar&&<img className="soalGambar" src={gambar} alt={T('Gambar soal')}/>}
  </section>;
}

/** Kanji di pilihan baru bisa dibuka artinya SESUDAH pilihan itu dipilih. Sebelumnya hampir seluruh
    baris berisi kanji yang bisa disentuh, jadi mau menjawab malah kamusnya yang terbuka.
    Tombolnya lapisan bening selebar baris (.opsiTombol), bukan pembungkusnya: tombol tidak boleh
    berisi tombol lain (kanji tadi). Kliknya naik ke onClick pembungkus.
    opsi=[{ja,id}]. `kunci` null = jangan bocorkan jawaban benar, cuma tandai pilihan user.
    `nilai` true/false/null = apakah pilihan user benar (null = belum/tidak dinilai). */
export function Pilihan({opsi,pilih,nilai=null,kunci=null,kunciTerkunci=false,onPilih,mode,glossary,onTerm}){
  const {bagian}=usePembaca(),pilihIni=i=>{hentikan();onPilih(i)},ref=useRef(null),kode=useId();
  // Di HP pilihan yang sedang dibaca bisa di luar layar: ikut digulir.
  useEffect(()=>{if(bagian>=0&&bagian!==null)ref.current.children[bagian]?.scrollIntoView({block:'nearest',behavior:caraGulir()})},[bagian]);
  // Di HP lembar pembahasan menutup pilihan: gulir sampai jawaban benarnya kelihatan di atas lembar.
  const awal=useRef(true);
  useEffect(()=>{if(awal.current){awal.current=false;return}if(nilai===null||matchMedia('(min-width:900px)').matches)return;
    const el=ref.current.querySelector('.opsiBenar')||ref.current.querySelector('.opsiPilih'),kaki=ref.current.parentElement.querySelector('.kakiKuis');if(!el||!kaki)return;
    const lebih=el.getBoundingClientRect().bottom-(innerHeight-kaki.offsetHeight-28);
    if(lebih>0)window.scrollBy({top:lebih,behavior:caraGulir()})},[nilai,pilih]);
  return <div ref={ref} className="pilihan" data-sfx="own" role="group" aria-label={T('Pilihan jawaban')}>{opsi.map((o,i)=>{
    const ini=pilih===i,benar=nilai!==null&&(kunci===i||(ini&&nilai)),salah=nilai===false&&ini;
    return <div key={i} data-kunci={kunciTerkunci||undefined} className={`opsi tap ${ini?'opsiPilih':''} ${benar?'opsiBenar':''} ${salah?'opsiSalah':''} ${kunciTerkunci&&!benar&&!salah?'opsiLewat':''} ${bagian===i?'opsiDibaca':''}`} onClick={()=>pilihIni(i)}>
      <span className="opsiTombol" role="button" tabIndex={0} aria-pressed={ini} aria-disabled={kunciTerkunci||undefined} aria-labelledby={`${kode}n${i} ${kode}t${i}`} onKeyDown={e=>{if((e.key==='Enter'||e.key===' ')&&!(kunciTerkunci&&e.key==='Enter')){e.preventDefault();pilihIni(i)}}}/>
      <span id={`${kode}n${i}`} className="opsiNomor">{benar?<Check size={19} strokeWidth={3} aria-label={T('Benar')}/>:salah?<X size={19} strokeWidth={3} aria-label={T('Salah')}/>:i+1}</span>
      <Furigana id={`${kode}t${i}`} field={o} mode={mode} variant="opt" glossary={ini||kunciTerkunci?glossary:undefined} onTerm={onTerm}/>
    </div>})}</div>;
}

// Reaksi bergiliran: empat gerak senang dan tiga gerak kecewa, supaya sepuluh soal tidak terasa sama.
const POSE_BENAR=['happy','clap','happy','happy'];
/** Pembahasan. Di HP naik dari bawah bersama tombol lanjut, maskotnya menyusul bereaksi. */
export function Pembahasan({benar,urut=0,children}){
  return <section className={`bahas ${benar?'bahasBenar':'bahasSalah'}`}>
    <span className="bahasMaskot"><MaskotAktif mood={benar?POSE_BENAR[urut%4]:urut%3===1?'surprised':'sad'} gaya={benar?urut:urut%3}/></span>
    <div tabIndex={0}><b className="bahasJudul">{benar?T('Benar!'):T('Belum tepat')}</b><CatatanIsi/><div className="bahasIsi">{children}</div></div>
  </section>;
}
export const KakiKuis=({children})=><div className="kakiKuis">{children}</div>;
