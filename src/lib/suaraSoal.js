/* suaraSoal.js: pembaca soal. Satu ketukan membacakan soal, lalu pilihan 1 sampai 5.

   Rekamannya mp3 VOICEVOX Nemo di Cloudflare R2, dilayani lewat /suara-soal/* (rewrite di
   vercel.json, jadi tetap satu domain dan lolos CSP). Nama berkas = 20 huruf pertama SHA-256
   dari teks TANPA furigana, jadi membetulkan furigana tidak memutus rekaman. Dibuat dengan
   scripts/suara-soal/. Tema Yuki memakai suara cowok, Momo dan Luna suara cewek; berkas yang
   belum ada diganti suara satunya, lalu suara bawaan browser. */
import {useSyncExternalStore} from 'react';
import {diam,pembaca} from './suara.js';
import {redamSfx} from './sfx.js';
import {initTTS,speak,stop as stopTTS} from './tts.js';

const RUBY_RE=/([一-鿿々〆ヶ]+)\[([ぁ-ゟァ-ーー]+)\]/g,DASAR='/suara-soal/v1';
const namaBerkas=async teks=>{
  const b=new Uint8Array(await crypto.subtle.digest('SHA-256',new TextEncoder().encode(String(teks).replace(RUBY_RE,'$1'))));
  return [...b.slice(0,10)].map(x=>x.toString(16).padStart(2,'0')).join('');
};
const suaraTema=()=>document.documentElement.getAttribute('data-char')==='yuki'?['cowok','cewek']:['cewek','cowok'];

/* bagian: null = diam, -1 = sedang membaca soal, 0.. = pilihan ke berapa. */
let kini={bagian:null,gagal:false},giliran=0,audio=null,hentiTTS=null;
const pendengar=new Set(),siar=x=>{kini={...kini,...x};pendengar.forEach(f=>f())};
const langganan=f=>{pendengar.add(f);return ()=>pendengar.delete(f)};
export const usePembaca=()=>useSyncExternalStore(langganan,()=>kini);

export function hentikan(){
  giliran++;hentiTTS?.();hentiTTS=null;audio?.pause();
  if(kini.bagian!==null||kini.gagal){pembaca.aktif=false;redamSfx(false);siar({bagian:null,gagal:false})}
}
/* Satu elemen <audio> dipakai terus: iOS hanya mengizinkan elemen yang pernah disentuh user. */
const putar=(url,g)=>new Promise((ok,gagal)=>{
  audio.onended=ok;audio.onpause=()=>{if(g!==giliran)ok()};audio.onerror=()=>gagal(new Error('tidak ada'));
  audio.src=url;audio.play().catch(gagal);
});
async function putarTeks(teks,nama,g){
  for(const s of suaraTema()){if(g!==giliran)return;try{await putar(`${DASAR}/${s}/${nama}.mp3`,g);return}catch{}}
  if(g!==giliran)return;
  if(teks&&await initTTS()&&g===giliran)return new Promise((ok,gagal)=>{hentiTTS=speak(teks,{onEnd:ok,onError:gagal})});
  if(teks)throw new Error('tidak ada suara');
}
const jeda=ms=>new Promise(r=>setTimeout(r,ms));

/** Bacakan soal lalu semua pilihan. Dipanggil dari ketukan user, jadi boleh bersuara. */
export async function bacakan(ja,opsi){
  hentikan();diam();stopTTS();const g=giliran;
  audio??=new Audio();audio.preload='auto';pembaca.aktif=true;redamSfx(true);siar({bagian:-1,gagal:false});
  // iOS: play() harus dipanggil sebelum await pertama selesai, jadi elemen dibangunkan dulu.
  audio.src=`${DASAR}/${suaraTema()[0]}/nomor-1.mp3`;audio.muted=true;audio.play().catch(()=>{});
  try{
    const nama=await Promise.all([ja,...opsi].map(namaBerkas));if(g!==giliran)return;
    // Potongan berikutnya diunduh duluan supaya tidak ada jeda di antara pilihan.
    const [s]=suaraTema();nama.slice(1).forEach((n,i)=>{fetch(`${DASAR}/${s}/${n}.mp3`).catch(()=>{});fetch(`${DASAR}/${s}/nomor-${i+1}.mp3`).catch(()=>{})});
    audio.muted=false;await putarTeks(ja,nama[0],g);
    for(let i=0;i<opsi.length;i++){
      await jeda(i?380:620);if(g!==giliran)return;
      siar({bagian:i});await putarTeks('',`nomor-${i+1}`,g);await jeda(120);await putarTeks(opsi[i],nama[i+1],g);
      if(g!==giliran)return;
    }
    if(g===giliran)hentikan();
  }catch{if(g===giliran){hentikan();siar({gagal:true})}}
}
