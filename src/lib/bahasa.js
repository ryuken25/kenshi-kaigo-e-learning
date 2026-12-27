/* bahasa.js: bahasa tulisan aplikasi (menu, tombol, pesan). Indonesia, Inggris, atau Jepang.
   Kuncinya kalimat Indonesia itu sendiri: T('Mulai belajar'). Terjemahannya di src/bahasa/en.js dan
   ja.js, dan `npm run validate:bahasa` gagal kalau ada kalimat yang belum diterjemahkan.
   Isi pelajaran (terjemahan soal, pembahasan, materi) belum ikut: itu masih bahasa Indonesia. */
import React,{useSyncExternalStore} from 'react';
import en from '../bahasa/en.js';
import ja from '../bahasa/ja.js';
import {CAPAIAN} from '../bahasa/pencapaian.js';

const KUNCI='kk_bahasa',KAMUS={en,ja},pendengar=new Set();
export const BAHASA=[['id','Indonesia'],['en','English'],['ja','日本語']];
const baca=()=>{try{const v=localStorage.getItem(KUNCI);return KAMUS[v]?v:'id'}catch{return 'id'}};
let kini=baca();
const pasang=()=>{if(typeof document!=='undefined')document.documentElement.lang=kini};
pasang();

export const bahasa=()=>kini;
export function setBahasa(v){kini=KAMUS[v]?v:'id';try{localStorage.setItem(KUNCI,kini)}catch{}pasang();pendengar.forEach(f=>f())}
export function useBahasa(){return useSyncExternalStore(f=>{pendengar.add(f);return ()=>pendengar.delete(f)},bahasa,()=>'id')}

/** Terjemahkan satu kalimat. `isi` mengganti {nama}: T('Bab {n}',{n:3}). */
export function T(teks,isi){
  const t=KAMUS[kini]?.[teks]??teks;
  return isi?t.replace(/\{(\w+)\}/g,(u,k)=>k in isi?isi[k]:u):t;
}
/** Seperti T, tapi {nama} boleh diisi elemen React (tautan, teks Jepang). */
export function Tj(teks,isi){
  return T(teks).split(/(\{\w+\})/).map((x,i)=>{const k=/^\{(\w+)\}$/.exec(x)?.[1];return k&&k in isi?React.createElement(React.Fragment,{key:i},isi[k]):x});
}
/** Menandai kalimat di konstanta modul supaya ikut diperiksa. Terjemahkan dengan T waktu dirender. */
export const kata=x=>x;

const LOKAL={id:'id-ID',en:'en-GB',ja:'ja-JP'};
export const tanggal=(d,o={day:'numeric',month:'long',year:'numeric'})=>new Date(d).toLocaleDateString(LOKAL[kini],o);

/* Judul bab dan level. Judul Jepangnya selalu tampil sendiri, jadi `arti` kosong di mode Jepang. */
const judul=x=>kini==='en'&&x.titleEn||x.titleId;
export const arti=x=>kini==='ja'?'':judul(x);
export const nama=x=>kini==='ja'?x.titleJa:judul(x);
export const ketBab=s=>({en:s.descriptionEn,ja:s.descriptionJa})[kini]||s.descriptionId;

/** Nama dan keterangan pencapaian. Yang belum terdaftar jatuh ke teks dari server. */
export const capaian=a=>CAPAIAN[a.id]?.[kini]||[a.nameId,a.descId];
