import { useEffect, useMemo, useRef, useState } from 'react';
import {ChevronDown,ChevronRight,X} from 'lucide-react';
import { Link, useParams, useSearchParams } from 'react-router-dom';
import { buildIndex, searchGlossary, topTerms, highlight, getBySlug } from './lib/glossarySearch.js';
import glossaryData from './content/glossary.index.json';
import Furigana from './Furigana.jsx';
import {MaskotAktif,useLangMode,useAchToast} from './lib/social.jsx';
import {lihatIstilah} from './lib/laporan.js';
import {T} from './lib/bahasa.js';
import {Atas,LangSwitch,CatatanIsi,Lembar,patahJa} from './Kerangka.jsx';
import {NAMA_RUANG,Ruang} from './Rumah.jsx';
import {RumahMini} from './Ikon.jsx';
import {sections} from './data.js';

const PAGE=24, STATE_KEY='kk_glossary_state';
buildIndex(glossaryData.terms);
const saveGlossaryState=(q,section,loaded)=>{try{sessionStorage.setItem(STATE_KEY,JSON.stringify({q,section,loaded,scrollY:window.scrollY}))}catch{}};
/* Bacaan hanya bisa jadi ruby kalau base-nya kanji murni; istilah campur katakana
   (口腔ケア dll) diserahkan ke map furigana biar bracket-nya tidak bocor ke layar. */
const KANJI_ONLY=/^[一-鿿々〆ヶ]+$/;
const termField=t=>KANJI_ONLY.test(t.kanji)?{ja:`${t.kanji}[${t.reading}]`,id:t.kanji}:{ja:t.kanji,id:t.kanji};

export function GlossaryPage(){
 const [params,setParams]=useSearchParams(),q=params.get('q')||'',section=params.get('section')?Number(params.get('section')):null;
 const [input,setInput]=useState(q),[loaded,setLoaded]=useState(PAGE),[lang,setLang]=useLangMode(),[daftarBab,setDaftarBab]=useState(false);const newItemRef=useRef(null),restored=useRef(false);
 useEffect(()=>{setInput(q)},[q]);
 useEffect(()=>{const t=setTimeout(()=>{if(input===q)return;const n=new URLSearchParams(params);input?n.set('q',input):n.delete('q');setParams(n,{replace:true});setLoaded(PAGE)},150);return()=>clearTimeout(t)},[input,q,params,setParams]);
 const {results,total}=useMemo(()=>searchGlossary(q,{limit:loaded,section}),[q,loaded,section]),top=useMemo(()=>topTerms(10),[]);
 useEffect(()=>{if(restored.current)return;restored.current=true;try{const s=JSON.parse(sessionStorage.getItem(STATE_KEY)||'null');if(s&&s.q===q&&s.section===section){setLoaded(s.loaded);requestAnimationFrame(()=>window.scrollTo(0,s.scrollY))}}catch{}},[q,section]);
 const changeSection=s=>{const n=new URLSearchParams(params);s?n.set('section',s):n.delete('section');setParams(n,{replace:true});setLoaded(PAGE)};
 const loadMore=()=>{setLoaded(n=>n+PAGE);requestAnimationFrame(()=>newItemRef.current?.focus())};const remaining=total-results.length;
 const simpan=()=>saveGlossaryState(q,section,loaded);
 return <main className="page istilahPage"><Atas/>
  <h1>{T('Daftar istilah')}</h1>
  <CatatanIsi/>
  <div className="istilahCari"><label className="isian"><span>{T('Cari kanji, cara baca, atau artinya')}</span><input id="gsearch" type="search" value={input} onChange={e=>setInput(e.target.value)} onKeyDown={e=>e.key==='Escape'&&setInput('')} placeholder="songen, 尊厳, martabat" inputMode="search" autoComplete="off" autoCorrect="off" spellCheck={false}/></label>{input&&<button type="button" className="istilahHapus tap" onClick={()=>{setInput('');document.getElementById('gsearch')?.focus()}} aria-label={T('Hapus pencarian')}><X size={20}/></button>}</div>
  <div className="istilahAlat"><button type="button" className="pilihBab tap" aria-haspopup="dialog" aria-expanded={daftarBab} onClick={()=>setDaftarBab(true)}><span className="kamarKecil">{section?<Ruang n={section}/>:<RumahMini size={34}/>}</span><span className="pilihBabTeks"><span className="sr-only">{T('Pilih bab')}, </span>{section?`${section}. ${T(NAMA_RUANG[section-1])}`:T('Semua bab')}</span><ChevronDown size={20}/></button><LangSwitch mode={lang} setMode={setLang}/></div>
  {!q&&!section&&<section className="istilahSering"><h2>{T('Paling sering muncul di materi')}</h2><div>{top.map(t=><Link key={t.slug} to={`/glossary/${t.slug}`} onClick={simpan} className="istilahKeping tap"><b lang="ja">{t.kanji}</b><small>{T('{n} kali',{n:t.occurrences})}</small></Link>)}</div></section>}
  <p className="muted" aria-live="polite">{total===glossaryData.terms.length?T('{n} istilah',{n:total}):T('{a} dari {n} istilah',{a:total,n:glossaryData.terms.length})}</p>
  {total===0?<div className="kosong"><MaskotAktif mood="surprised"/><p>{q?T('“{kata}” tidak ditemukan.',{kata:q}):T('Belum ada istilah untuk bab ini.')}</p><button type="button" className="secondary tap" onClick={()=>{setInput('');setParams({},{replace:true});setLoaded(PAGE)}}>{T('Lihat semua istilah')}</button></div>
   :<ul className="daftar istilahDaftar">{results.map((t,i)=><li key={t.slug}><Link to={`/glossary/${t.slug}`} className="istilahBaris tap" onClick={simpan} ref={i===loaded-PAGE?newItemRef:null}><span className="istilahKata">{q?<b lang="ja">{highlight(t.kanji,q).map((p,j)=>p.hit?<mark key={j}>{p.t}</mark>:<span key={j}>{p.t}</span>)}</b>:<Furigana field={termField(t)} mode={lang} as="b"/>}<small>{(lang==='kanji'||q)&&<><span lang="ja">{t.reading}</span>, </>}{t.romaji}</small></span><span className="istilahArti">{t.id.short}</span><ChevronRight size={20}/></Link></li>)}</ul>}
  {remaining>0&&<button type="button" className="secondary big tap" onClick={loadMore}>{T('Tampilkan {n} lagi',{n:Math.min(PAGE,remaining)})}</button>}
  {daftarBab&&<PilihBab kini={section} onPilih={s=>{changeSection(s);setDaftarBab(false)}} onClose={()=>setDaftarBab(false)}/>}
 </main>;
}

/* Pilihan bab: ruangan yang sama dengan di beranda. Lampunya menyala di bab yang sedang dipakai. */
function PilihBab({kini,onPilih,onClose}){
 const ref=useRef(null);
 useEffect(()=>{const b=ref.current?.querySelector('[aria-pressed=true]');b?.focus({preventScroll:true});b?.scrollIntoView({block:'center'})},[]);
 return <Lembar onClose={onClose} label={T('Pilih bab')} className="lembarBab"><h2>{T('Pilih bab')}</h2><div className="babPilihan" ref={ref}>
  <button type="button" className="babPilih tap" aria-pressed={!kini} onClick={()=>onPilih(null)}><span className="kamarKecil"><RumahMini size={42}/></span><span><b>{T('Semua bab')}</b></span></button>
  {sections.map(s=><button key={s.id} type="button" className="babPilih tap" aria-pressed={kini===s.id} onClick={()=>onPilih(s.id)}><span className="kamarKecil"><Ruang n={s.id} nyala={kini===s.id}/></span><span><b><i>{s.id}</i> {T(NAMA_RUANG[s.id-1])}</b><small lang="ja">{patahJa(s.titleJa)}</small></span></button>)}
 </div></Lembar>;
}

export function GlossaryDetail(){
 const {slug}=useParams();const term=getBySlug(slug),toast=useAchToast();
 useEffect(()=>{if(term)lihatIstilah(term.slug,glossaryData.terms.length).then(toast)},[term?.slug]);
 const [lang,setLang]=useLangMode('furigana');
 // "Cek istilah lain": bagian jelajah yang SELALU ada di halaman detail. Field `related` di
 // glossary.json kosong untuk 114/114 istilah, jadi bagian "Istilah terkait" tidak pernah tampil sama
 // sekali dan halaman ini jadi jalan buntu. Di sini tetangganya dihitung dari data yang MEMANG
 // ada: istilah lain yang berbagi section, dilengkapi sampai 6 dengan istilah terdekat menurut
 // urutan glossary supaya tidak pernah kosong.
 const tetangga=useMemo(()=>{
   if(!term)return [];
   const lain=glossaryData.terms.filter(t=>t.slug!==term.slug);
   const sekelas=lain.filter(t=>(t.sections||[]).some(s=>(term.sections||[]).includes(s)));
   const sisa=lain.filter(t=>!sekelas.includes(t));
   return [...sekelas,...sisa].slice(0,6);
 },[term]);
 useEffect(()=>{if(term){document.title=`${term.kanji} (${term.romaji}) · Kenshi Kaigo`};return()=>{document.title='Kenshi Kaigo E-Learning'}},[term]);
 if(!term)return <main className="page"><Atas ke="/glossary" label={T('Daftar istilah')}/><h1>{T('Istilah ini tidak ada')}</h1></main>;
 return <main className="page istilahRinci"><Atas ke="/glossary" label={T('Daftar istilah')}><LangSwitch mode={lang} setMode={setLang}/></Atas>
  <section className="istilahKepala" style={{['--n']:term.kanji.length}}><Furigana field={termField(term)} mode={lang} as="h1"/><p className="muted">{lang==='kanji'&&<><span lang="ja">{term.reading}</span>, </>}{term.romaji}</p><p className="istilahSingkat">{term.id.short}</p></section>
  <CatatanIsi/>
  <p className="istilahPanjang">{term.id.long}</p>
  {term.kanjiBreakdown?.length>0&&<section><h2>{T('Arti tiap kanji')}</h2><ul className="daftar">{term.kanjiBreakdown.map((k,i)=><li className="bedah" key={i}><b lang="ja">{k.char}</b><span>{k.meaning}<small lang="ja">{k.on} / {k.kun}</small></span></li>)}</ul></section>}
  {term.examples?.length>0&&<section><h2>{T('Contoh kalimat')}</h2>{term.examples.map((e,i)=><div className="contoh" key={i}><Furigana field={{ja:e.ja,id:e.id}} mode={lang} as="p"/>{lang!=='id'&&<p className="muted">{e.id}</p>}</div>)}</section>}
  {term.related?.length>0&&<section><h2>{T('Istilah yang berhubungan')}</h2><div className="tombolBaris">{term.related.map(r=><Link key={r} className="istilahKeping tap" to={`/glossary/${r}`}><b lang="ja">{getBySlug(r)?.kanji||r}</b></Link>)}</div></section>}
  {term.sections?.length>0&&<section><h2>{T('Dipelajari di')}</h2><div className="tombolBaris">{term.sections.map(s=><Link key={s} className="secondary tap" to={`/section/${s}`}>{T('Bab {n}',{n:s})}, {T(NAMA_RUANG[s-1])}</Link>)}</div></section>}
  {term.external&&<a className="tautan" href={term.external} target="_blank" rel="noreferrer">{T('Lihat di Kenshi Kanji N4')}</a>}
  <section><h2>{T('Istilah lain')}</h2><ul className="daftar istilahDaftar">{tetangga.map(t=><li key={t.slug}><Link to={`/glossary/${t.slug}`} className="istilahBaris tap"><span className="istilahKata"><b lang="ja">{t.kanji}</b><small lang="ja">{t.reading}</small></span><span className="istilahArti">{t.id.short}</span><ChevronRight size={20}/></Link></li>)}</ul></section>
  <p className="teksKecil">{T('Penjelasan ini untuk belajar. Di tempat kerja, ikuti aturan dan arahan di sana.')}</p>
 </main>;
}
