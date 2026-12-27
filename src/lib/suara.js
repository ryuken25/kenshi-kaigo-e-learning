/* suara.js: announcer. Potongan mp3 pendek berbahasa Jepang di public/assets/suara/<skin>/,
   dibuat dengan VOICEVOX Nemo (kredit tampil di /tema). Momo & Luna suara perempuan,
   Yuki suara laki-laki.

   Berkas baru diunduh waktu pertama kali dipakai. Efek suara lain dikecilkan sebentar
   selagi announcer bicara (redamSfx). Announcer mengalah kalau pembaca soal sedang bicara,
   dan tidak pernah menumpuk: kalimat baru menghentikan yang lama. */
import {redamSfx} from './sfx.js';

const KEY='kk_suara';
/* Kalimat per kejadian. Teks Jepangnya ada di scripts/gen-suara.py; angka = jumlah variasi. */
export const KALIMAT={halo:2,mulai:2,benar:4,salah:3,selesai:2,sempurna:1,gagal:1,lampu:1};
/* Reaksi jawaban tidak diucapkan tiap soal: 25 soal beruntun jadi cerewet. */
const JARANG={benar:3,salah:3},hitung={};
const putaran={};
let putar=null,on=typeof window!=='undefined'&&(()=>{try{return localStorage.getItem(KEY)!=='0'}catch{return true}})();
/* Diisi suaraSoal.js: selama soal dibacakan, announcer diam. */
export const pembaca={aktif:false};
const pendengar=new Set();
const skinKini=()=>{const v=document.documentElement.getAttribute('data-char');return ['momo','yuki','luna'].includes(v)?v:'momo'};

export function bicara(nama,{skin,tunda=0}={}){
  if(!on||!KALIMAT[nama]||typeof window==='undefined')return;
  if(pembaca.aktif||window.speechSynthesis?.speaking)return;
  if(JARANG[nama]&&(hitung[nama]=(hitung[nama]??-1)+1)%JARANG[nama])return;
  // Variasi bergiliran, bukan acak: kalimat yang sama tidak pernah dua kali berturut-turut.
  const n=putaran[nama]=((putaran[nama]??-1)+1)%KALIMAT[nama];
  diam();
  const a=new Audio(`/assets/suara/${skin||skinKini()}/${nama}-${n+1}.mp3`);
  a.volume=.7;putar=a;
  a.onplaying=()=>redamSfx(true);
  a.onended=a.onerror=a.onpause=()=>{if(putar===a){putar=null;redamSfx(false)}};
  const jalan=()=>{if(putar===a)a.play().catch(()=>{if(putar===a)putar=null})};
  tunda?setTimeout(jalan,tunda):jalan();
}
export function diam(){const a=putar;putar=null;if(a){a.pause();redamSfx(false)}}
export const suaraAktif=()=>on;
export function setSuaraAktif(v){on=!!v;if(!on)diam();try{localStorage.setItem(KEY,on?'1':'0')}catch{}pendengar.forEach(f=>f(on))}
export function onSuaraChange(f){pendengar.add(f);return ()=>pendengar.delete(f)}
