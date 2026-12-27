import React,{useEffect,useMemo,useState,Suspense} from 'react';
import {createRoot} from 'react-dom/client';
import {BrowserRouter,Routes,Route,Link,useNavigate,useParams,useLocation,Navigate,Outlet} from 'react-router-dom';
import {ChevronRight,RotateCcw,Users,Trophy,Medal,BookOpenText,Pencil,Palette,LogOut} from 'lucide-react';
import {sections,getSection,getLevel,randomQuestion} from './data.js';
import Furigana,{CompareTerm,stripRuby} from './Furigana.jsx';
import s1l1Content from './content/s1l1.json';
import s1l1Ja from './content/s1l1-ja.json';
import glossaryData from './content/glossary.index.json';
import {useTermSheet} from './lib/termSheet.jsx';
import {Avatar,ToastProvider,MaskotAktif,useLangMode,useSkin,applyChar,applyDark,readDark,themeSkinOf,useAchToast} from './lib/social.jsx';
import {AuthProvider,useAuth} from './context/AuthContext.jsx';
import {ProgressProvider,useProgress} from './context/ProgressContext.jsx';
import {useSectionUnlockMap} from './lib/buka.js';
import {kanaToRomaji} from './lib/kana.js';
import {sfx,installTapSfx} from './lib/sfx.js';
import {bicara} from './lib/suara.js';
import {Shell,Atas,BarFokus,LangSwitch,Memuat,patahJa} from './Kerangka.jsx';
import {Soal,Pilihan,Pembahasan,KakiKuis,IsiKuis,useTombolKuis} from './Kuis.jsx';
import Rumah,{RuangMenyala} from './Rumah.jsx';
import Beranda from './Beranda.jsx';
import './huruf.css';import './dasar.css';import './furigana.css';import './maskot.css';import './rumah.css';import './layar.css';
/* Deploy MENGHAPUS chunk lama. Nama berkasnya ber-hash isi, jadi tiap rilis bikin
   nama baru dan yang lama hilang dari deployment. Tab yang sudah terbuka masih
   memegang index.html lama, dan begitu user pindah rute ia meminta chunk yang
   sudah tidak ada — import() gagal, React melepas seluruh pohon, layar putih.
   vercel.json sekarang mengembalikan 404 asli untuk /assets yang hilang (dulu
   rewrite-nya menyajikan index.html BER-STATUS 200, sehingga HTML diurai sebagai
   modul JS — gagalnya jadi jauh lebih membingungkan).
   lazyReload menambal sisanya: sekali gagal muat, halaman dimuat ulang supaya
   index.html segar terambil. sessionStorage menjaga agar TIDAK pernah jadi
   putaran reload — kalau sesudah reload masih gagal, galatnya dibiarkan naik. */
const RELOAD_KEY='kk_chunk_reloaded';
function lazyReload(load){
  return React.lazy(()=>load().catch(err=>{
    let sudah=false; try{sudah=sessionStorage.getItem(RELOAD_KEY)==='1'}catch{}
    if(sudah) throw err;
    try{sessionStorage.setItem(RELOAD_KEY,'1')}catch{}
    window.location.reload();
    return new Promise(()=>{}); // tahan sampai reload benar-benar terjadi
  }));
}
// Rilis yang berhasil dimuat menghapus tandanya, jadi kejadian berikutnya boleh reload lagi.
try{sessionStorage.removeItem(RELOAD_KEY)}catch{}
installTapSfx();

// Route-level code-splitting: FinalTest, Glossary, Social, Login di-lazy supaya chunk
// utama (data.js + furigana.generated.js ~1MB source) tidak memuat halaman yang jarang
// dibuka di load pertama. Wrapper komponen (bukan .then m=>({default:m.X})) supaya
// validate:jsx tetap melihat deklarasi <FinalHome/> dkk di file ini.
const Login=lazyReload(()=>import('./Login.jsx'));
const FinalHome=lazyReload(()=>import('./FinalTest.jsx').then(m=>({default:m.FinalHome})));
const FinalYear=lazyReload(()=>import('./FinalTest.jsx').then(m=>({default:m.FinalYear})));
const FinalQuiz=lazyReload(()=>import('./FinalTest.jsx').then(m=>({default:m.FinalQuiz})));
const FinalResult=lazyReload(()=>import('./FinalTest.jsx').then(m=>({default:m.FinalResult})));
const UnlimitedFinal=lazyReload(()=>import('./FinalTest.jsx').then(m=>({default:m.UnlimitedFinal})));
const GlossaryPage=lazyReload(()=>import('./GlossaryPage.jsx').then(m=>({default:m.GlossaryPage})));
const GlossaryDetail=lazyReload(()=>import('./GlossaryPage.jsx').then(m=>({default:m.GlossaryDetail})));
const FriendsPage=lazyReload(()=>import('./Social.jsx').then(m=>({default:m.FriendsPage})));
const LeaderboardPage=lazyReload(()=>import('./Social.jsx').then(m=>({default:m.LeaderboardPage})));
const AchievementsPage=lazyReload(()=>import('./Social.jsx').then(m=>({default:m.AchievementsPage})));
const OnboardingWizard=lazyReload(()=>import('./Social.jsx').then(m=>({default:m.OnboardingWizard})));
const ProfileEditor=lazyReload(()=>import('./Social.jsx').then(m=>({default:m.ProfileEditor})));
const ThemePage=lazyReload(()=>import('./Social.jsx').then(m=>({default:m.ThemePage})));

/* ---------- satu bab: jadwal levelnya ---------- */
function SectionOverview(){
  const {sectionId}=useParams();const s=getSection(sectionId);
  const {isAuthenticated,guestProgress}=useProgress();
  const unlockMap=useSectionUnlockMap(),skin=useSkin();
  if(!s)return <Navigate to="/belajar"/>;
  const info=unlockMap[s.id],resmi=info?.official??(s.id===1),done=guestProgress.done||{};
  const level=s.levels.map((l,i)=>{
    let buka,beres;
    if(isAuthenticated&&info?.levels){const lv=info.levels.find(x=>x.levelId===l.id);buka=lv?.levelUnlocked??(l.id===1);beres=lv?.status==='completed'}
    else{buka=resmi&&(i===0||Boolean(done[`${s.id}-${i}`]));beres=Boolean(done[`${s.id}-${l.id}`])}
    return {l,beres,coba:!buka&&!beres};
  });
  const kini=level.findIndex(x=>!x.beres),selesai=level.filter(x=>x.beres).length,tuntas=selesai===s.levelCount;
  return <main className="page babPage"><Atas/>
    <div className="babKepala"><div className="babRuang"><RuangMenyala n={s.id}/><span className="babMaskot"><MaskotAktif sapa mood={tuntas?'happy':'idle'} key={skin}/></span></div>
      <p className="kamarNomor">Bab {s.id}</p><h1 lang="ja">{patahJa(s.titleJa)}</h1><p className="babArti">{s.titleId}</p><p className="muted">{s.descriptionId||s.description}</p>
      <div className="kamarMaju"><div className="batang"><i style={{['--p']:selesai/s.levelCount}}/></div><span>{selesai} dari {s.levelCount} level</span></div>
      {!resmi&&<p className="teksKecil">Semua level boleh dicoba. Nilainya baru dihitung setelah 80% bab {s.id-1} selesai.</p>}
      {tuntas&&<Link className="secondary tap" to={`/section/${s.id}/recap`}><RotateCcw/> Ulang bab ini</Link>}</div>
    <ol className="daftar jadwal">{level.map(({l,beres,coba},i)=><li key={l.id} style={{['--i']:Math.min(i,10)}}><Link to={`/section/${s.id}/level/${l.id}`} className={`jadwalBaris tap ${i===kini&&!coba?'jadwalKini':''} ${coba?'jadwalCoba':''}`}>
      <span className="jadwalNomor">{l.id}</span><span className="jadwalTeks"><b lang="ja">{l.titleJa}</b><small>{l.titleId}</small></span>
      {beres?<i className="cap" lang="ja" aria-label="Selesai">済</i>:i===kini&&!coba?<span className="jadwalAjak">Kerjakan</span>:<ChevronRight size={20}/>}</Link></li>)}</ol>
  </main>;
}

function LevelHub(){
  const {sectionId,levelId}=useParams();const s=getSection(sectionId),l=getLevel(sectionId,levelId);
  const unlockMap=useSectionUnlockMap();const {isAuthenticated}=useProgress();
  if(!s||!l)return <Navigate to="/belajar"/>;
  const lv=unlockMap[s.id]?.levels?.find(x=>x.levelId===l.id),buka=isAuthenticated?(lv?.levelUnlocked??(l.id===1)):true;
  const dasar=`/section/${s.id}/level/${l.id}`;
  return <main className="page levelPage"><Atas ke={`/section/${s.id}`} label={`Bab ${s.id}`}/>
    <div className="levelIsi"><span className="levelMaskot"><MaskotAktif sapa/></span>
      <div><p className="kamarNomor">Level {l.id} dari {s.levelCount}</p><h1 lang="ja">{patahJa(l.titleJa)}</h1><p className="babArti">{l.titleId}</p>
        <p className="levelTujuan">{l.objectiveId}</p>
        {!buka&&<p className="teksKecil">Level ini boleh dicoba. XP-nya masih kecil dan belum dihitung selesai sebelum level sebelumnya beres.</p>}
        <div className="levelTombol"><Link className="primary big tap" to={`${dasar}/materi`}><BookOpenText/> Baca materi <small>{l.materi.length} kartu</small></Link><Link className="secondary big tap" to={`${dasar}/quiz`}><Pencil/> Langsung kuis <small>{l.questions.length} soal</small></Link></div></div></div>
  </main>;
}

function mergeJapaneseCard(card){
  const ja=s1l1Ja[card.id];
  if(!ja)return card;
  const merge=(base,override)=>override?{...base,...override}:base;
  /* meaning & when di kartu compare ada di DUA bahasa: id dari s1l1.json, ja dari overlay.
     Kalau ditimpa flat, salah satu bahasa hilang & mode ID ikut jadi Jepang. */
  const pair=(id,jp)=>({ja:jp||id||'',id:id||jp||''});
  const out={...card};
  for(const key of ['body','heading','scenario','prompt','reveal','note']) out[key]=merge(card[key],ja[key]);
  if(card.type==='compare'&&ja.rows)out.rows=card.rows.map((r,i)=>({...r,...ja.rows[i],term:{...r.term,...ja.rows[i]?.term},meaning:pair(r.meaning,ja.rows[i]?.meaning),when:pair(r.when,ja.rows[i]?.when)}));
  if(card.type==='checkpoint'&&ja.question)out.question={...card.question,...ja.question,explanation:merge(card.question.explanation,ja.question.explanation)};
  if(card.type==='recap'&&ja.points)out.points=card.points.map((p,i)=>merge(p,ja.points[i]));
  return out;
}

function cardGlossaryTerms(card,terms){
  const text=JSON.stringify(card);
  return terms.filter(t=>text.includes(t.kanji)).slice(0,8);
}

/* Bacaan hanya boleh dipasang manual kalau base-nya kanji murni — RUBY_RE cuma match base
   kanji, jadi istilah campur katakana (口腔ケア) atau alfabet (QOL) akan bocor "[かな]" ke
   layar. Yang campuran diserahkan ke map furigana biar cuma bagian kanjinya yang beranotasi. */
const PURE_KANJI=/^[一-鿿々〆ヶ]+$/;
const termField=(t)=>PURE_KANJI.test(t.kanji)?{ja:`${t.kanji}[${t.reading}]`,id:t.kanji}:{ja:t.kanji,id:t.kanji};

function Materi(){
  const {sectionId,levelId}=useParams();const s=getSection(sectionId),l=getLevel(sectionId,levelId);const nav=useNavigate();
  const rich=Number(sectionId)===1&&Number(levelId)===1?s1l1Content:null;
  const cards=useMemo(()=>rich?.materi?rich.materi.map(mergeJapaneseCard):l?.materi||[],[rich,l]);
  const storeKey=`kk_materi_pos_${sectionId}_${levelId}`;
  const [i,setI]=useState(()=>{try{const n=Number(sessionStorage.getItem(storeKey));return Number.isInteger(n)&&n>=0&&n<cards.length?n:0}catch{return 0}});
  const [arah,setArah]=useState(1);
  // Mode bahasa di-persist (useLangMode) & TIDAK di-reset tiap ganti kartu —
  // bug lama: pilihan ID user balik ke kanji setiap geser kartu.
  const [mode,setMode]=useLangMode();
  const {glossary,openTerm,sheet}=useTermSheet(mode);
  const kuis=`/section/${sectionId}/level/${levelId}/quiz`,akhir=i>=cards.length-1;
  const geser=d=>{if(i+d<0)return;sfx('flip');setArah(d);if(d>0&&akhir)return nav(kuis);setI(i+d);window.scrollTo(0,0)};
  useEffect(()=>{try{sessionStorage.setItem(storeKey,String(i))}catch{}},[i,storeKey]);
  useTombolKuis({jumlah:0,onPilih:()=>{},onLanjut:()=>geser(1),onMundur:()=>geser(-1)});
  if(!s||!l||!cards.length)return <Navigate to="/belajar"/>;
  const card=cards[i],terms=cardGlossaryTerms(card,glossaryData.terms);
  return <main className="fokus materiPage"><h1 className="sr-only">Materi {l.titleId}</h1>
    <BarFokus keluar={`/section/${s.id}/level/${l.id}`} maju={(i+1)/cards.length} teks={`${i+1}/${cards.length}`}/>
    <div className="fokusAlat"><LangSwitch mode={mode} setMode={setMode}/><Link className="tautan" to={kuis}>Langsung kuis</Link></div>
    <article className={`kartu rich-${card.type||'lesson'}`} key={card.id||i} style={{['--arah']:arah}}><RichCardBody card={card} mode={mode} glossary={glossary} onTerm={openTerm}/></article>
    {sheet}
    {terms.length>0&&<section className="kartuIstilah"><h2>Istilah di kartu ini</h2><div>{terms.map(t=><button type="button" key={t.slug} onClick={()=>openTerm(t.kanji)} className="istilahKeping tap"><b lang="ja">{t.kanji}</b><small>{kanaToRomaji(t.reading)}</small></button>)}</div></section>}
    <KakiKuis><div className="kakiTombol" data-sfx="own">{i>0&&<button type="button" className="secondary big tap" onClick={()=>geser(-1)}>Kembali</button>}<button type="button" className="primary big tap" onClick={()=>geser(1)}>{akhir?'Mulai kuis':'Lanjut'} <ChevronRight/></button></div></KakiKuis>
  </main>;
}

function JapaneseTerm({term,mode,className='',onTerm}){
  // Set di-memoize per term: new Set() tiap render bikin prop tak-stabil menembus memo(Furigana).
  const g=useMemo(()=>new Set([term.kanji]),[term.kanji]);
  return <Furigana field={termField(term)} mode={mode} as="span" variant="xl" className={`japaneseTerm ${className}`} glossary={g} onTerm={onTerm}/>;
}

/* Body kartu materi. Dulu wrapper F dideklarasikan DI DALAM render lalu dipakai sebagai
   elemen JSX — identitas komponen baru tiap render, React unmount/remount seluruh subtree
   ruby tiap parent re-render (swipe kartu, toggle mode). Sekarang panggil Furigana langsung. */
function RichCardBody({card,mode,glossary,onTerm}){
  const heading=card.heading||((card.titleJa||card.titleId)?{ja:card.titleJa||'',id:card.titleId||''}:null);
  const body=card.body||((card.bodyJa||card.bodyId)?{ja:card.bodyJa||'',id:card.bodyId||''}:null);
  if(card.type==='hook') return <div className="richHook"><MaskotAktif/><Furigana field={body} mode={mode} className="richBody" glossary={glossary} onTerm={onTerm}/></div>;
  if(card.type==='term'){const t=card.term;const rom=t.romaji||(t.reading?kanaToRomaji(t.reading):'');return <div className="richTerm"><JapaneseTerm term={t} mode={mode} onTerm={onTerm}/><div className="termRoman">{rom}{t.meaning?` / ${t.meaning}`:''}</div><div className="termExample">{t.example&&mode==='id'&&<><p lang="ja" className="termExampleJa">{stripRuby(t.example.ja||'')}</p><p>{t.example.id}</p></>}{t.example&&mode!=='id'&&<Furigana field={t.example} mode={mode} glossary={glossary} onTerm={onTerm}/>}</div></div>}
  if(card.type==='explain') return <><Furigana field={heading} mode={mode} as="h2" glossary={glossary} onTerm={onTerm}/><Furigana field={body} mode={mode} className="richBody" glossary={glossary} onTerm={onTerm}/></>;
  if(card.type==='compare') return <><Furigana field={card.heading||heading} mode={mode} as="h2" glossary={glossary} onTerm={onTerm}/><div className="compareGrid">{card.rows.map(r=><div className="compareRow" key={r.term.kanji}><CompareTerm term={r.term} mode={mode} glossary={glossary} onTerm={onTerm}/><Furigana field={r.meaning} mode={mode} glossary={glossary} onTerm={onTerm}/><Furigana field={r.when} mode={mode} glossary={glossary} onTerm={onTerm}/></div>)}</div>{(card.note||heading)&&<Furigana field={card.note||heading} mode={mode} className="richNote" glossary={glossary} onTerm={onTerm}/>}</>;
  if(card.type==='checkpoint') return <><span className="richTag">Cek cepat, tidak dinilai</span><Furigana field={card.question?.prompt} mode={mode} className="richQuestion" glossary={glossary} onTerm={onTerm}/><div className="checkpointOpts">{card.question.options.map(o=><div key={o.key} className="checkpointOption"><Furigana field={o.text} mode={mode} glossary={glossary} onTerm={onTerm}/></div>)}</div><p className="richNote">Jawabannya dibahas setelah kamu lanjut baca.</p></>;
  if(card.type==='case') return <><span className="richTag">Kasus lapangan</span><Furigana field={heading} mode={mode} as="h2" glossary={glossary} onTerm={onTerm}/><Furigana field={card.scenario} mode={mode} className="richBody" glossary={glossary} onTerm={onTerm}/><Furigana field={card.prompt} mode={mode} className="richPrompt" glossary={glossary} onTerm={onTerm}/><Furigana field={card.reveal} mode={mode} className="richReveal" glossary={glossary} onTerm={onTerm}/></>;
  if(card.type==='exam-tip') return <><span className="richTag">Tips ujian</span><Furigana field={heading} mode={mode} as="h2" glossary={glossary} onTerm={onTerm}/><Furigana field={body} mode={mode} className="richBody" glossary={glossary} onTerm={onTerm}/></>;
  if(card.type==='recap') return <><Furigana field={heading} mode={mode} as="h2" glossary={glossary} onTerm={onTerm}/><ul className="richRecap">{card.points.map((p,n)=><li key={n}><Furigana field={p} mode={mode} glossary={glossary} onTerm={onTerm}/></li>)}</ul></>;
  // Kartu istilah terkait — 60 istilah glossary yang dulu tak pernah muncul di konten
  // (audit 2026-08). Term tampil apa adanya (kanji/katakana), artinya selalu Indonesia.
  if(card.type==='terms') return <><Furigana field={heading} mode={mode} as="h2" glossary={glossary} onTerm={onTerm}/><div className="richTermList">{card.terms.map(t=><div key={t.t} className="richTermItem"><b>{t.t}</b><span>{t.id}</span></div>)}</div></>;
  return <><Furigana field={heading} mode={mode} as="h2" glossary={glossary} onTerm={onTerm}/><Furigana field={body} mode={mode} className="richBody" glossary={glossary} onTerm={onTerm}/></>;
}

/* Ubah satu soal ujian asli jadi bentuk soal level. Bentuk level (choices/choiceIds/
   correctIndex) sengaja dipertahankan supaya seluruh alur Quiz — retry, XP, submit —
   tidak berubah sama sekali. explanationJa dikosongkan: penjelasan yang kita punya
   memang cuma bahasa Indonesia, dan LangText jatuh ke `id` saat `ja` kosong. */
const adaptSoalUjian=(fq,sid,lid,i,year)=>({id:`s${sid}-l${lid}-q0${i+1}`,difficulty:'medium',questionJa:fq.prompt.ja,questionId:fq.prompt.id,choices:fq.options.map(o=>o.text.ja),choiceIds:fq.options.map(o=>o.text.id),correctIndex:fq.options.findIndex(o=>o.key===fq.answer),explanationJa:'',explanationId:fq.explanation.id,sourceYear:`${year} 問題${fq.no}`});

/* ---------- Kuis level: satu putaran utama, lalu yang salah diulang sampai benar ---------- */
function Quiz(){
  const {sectionId,levelId}=useParams();const s=getSection(sectionId),l=getLevel(sectionId,levelId);
  const [phase,setPhase]=useState('main');
  const [roundQuestions,setRoundQuestions]=useState(()=>l?.questions||[]);
  /* Soal ujian asli dimuat sekali saat masuk level, SEBELUM soal pertama tampil —
     kalau di-set belakangan, jawaban yang sudah dipilih ikut ter-reset. Gagal muat
     (offline) tidak menghentikan apa pun: roundQuestions tetap berisi soal template. */
  const [memuatSoal,setMemuatSoal]=useState(()=>Boolean(l?.questionRefs));
  useEffect(()=>{
    const refs=l?.questionRefs;
    if(!refs||!refs.length){setMemuatSoal(false);return}
    let batal=false;setMemuatSoal(true);
    import('./content/final/index.js').then(m=>{
      if(batal)return;
      const bank=m.default,hasil=[];
      refs.forEach(([y,no],i)=>{const fq=bank[y]?.questions?.[no-1];if(fq&&fq.no===no)hasil.push(adaptSoalUjian(fq,sectionId,levelId,i,y))});
      if(hasil.length===refs.length)setRoundQuestions(hasil);
      setMemuatSoal(false);
    }).catch(()=>{if(!batal)setMemuatSoal(false)});
    return ()=>{batal=true};
  },[sectionId,levelId]);
  const [qi,setQi]=useState(0);
  const [selected,setSelected]=useState(null);
  const [correctFirstTry,setCorrectFirstTry]=useState(()=>new Set());
  const [wrongThisRound,setWrongThisRound]=useState([]);
  const [retryRound,setRetryRound]=useState(0);
  const [saving,setSaving]=useState(false);
  const [submitErr,setSubmitErr]=useState(null);
  const [quizMode,setQuizMode]=useLangMode();
  // Kanji di soal & pilihan jawaban bisa disentuh untuk membuka arti istilahnya.
  const {glossary:gloss,openTerm,sheet:termSheetEl}=useTermSheet(quizMode);
  const nav=useNavigate();
  const {submitAttempt} = useProgress();
  const [startedAt] = useState(()=>Date.now());
  // attemptId wajib UUID valid — server menolak format lain (validasi idempotency).
  const [attemptId] = useState(()=>crypto.randomUUID?crypto.randomUUID():([1e7]+-1e3+-4e3+-8e3+-1e11).replace(/[018]/g,c=>(c^crypto.getRandomValues(new Uint8Array(1))[0]&15>>c/4).toString(16)));
  // Hook tombol harus sebelum return awal; isinya diisi lewat ref setelah soal siap.
  const aksi={};
  useTombolKuis({jumlah:5,onPilih:i=>aksi.jawab?.(i),onLanjut:()=>aksi.lanjut?.(),onMundur:null});
  useEffect(()=>{if(!memuatSoal)bicara('mulai')},[memuatSoal]);
  if(!s||!l)return <Navigate to="/belajar"/>;
  const totalCount = l.questions.length;
  const q = roundQuestions[qi];
  // Tahan render sampai soal ujian selesai dimuat: menampilkan soal template dulu lalu
  // menukarnya di tengah jalan membuat soal berganti di depan mata user.
  if(memuatSoal||!q) return <main className="page"><Memuat label="Menyiapkan soal…"/></main>;

  const answer=(i)=>{
    if(selected!==null||i>=q.choices.length) return;
    setSelected(i);
    const isCorrect = i===q.correctIndex;
    sfx(isCorrect?'correct':'wrong');
    bicara(isCorrect?'benar':'salah',{tunda:420});
    if(phase==='main' && isCorrect) setCorrectFirstTry(prev=>new Set(prev).add(q.id));
    if(!isCorrect) setWrongThisRound(prev=>[...prev, q]);
  };

  const doSubmit = async ()=>{
    setSaving(true);
    setSubmitErr(null);
    const correctCount = correctFirstTry.size;
    const scorePercent = Math.round((correctCount/totalCount)*100);
    const durationMs = Date.now()-startedAt;
    const result = await submitAttempt({sectionId:s.id, levelId:l.id, correctCount, totalCount, score:scorePercent, durationMs, attemptId});
    setSaving(false);
    // Gagal submit (401 sesi habis / network / 4xx) JANGAN lanjut ke Result: dulu tetap
    // nav dengan XP fallback palsu sementara attempt cuma nyangkut di pending localStorage
    // tanpa feedback = success screen bohong + data hilang diam-diam. attemptId stabil
    // (useState) jadi retry aman idempoten di server.
    if(!result?.ok){ setSubmitErr(result?.error==='not_signed_in'?'Sesi kamu habis. Masuk lagi dulu supaya nilainya tersimpan.':'Nilai gagal disimpan. Cek koneksi, lalu coba lagi.'); return; }
    const xpDelta = result?.data?.xpDelta ?? (correctCount*10+30);
    const isPreview = Boolean(result?.data?.isPreview);
    nav(`/section/${s.id}/level/${l.id}/result`,{state:{score:correctCount,total:totalCount,xpDelta,isPreview,newAchievements:result?.data?.newAchievements||[],newCharacters:result?.data?.newCharacters||[]}});
  };

  const isLastInRound = qi===roundQuestions.length-1;
  const next=()=>{
    if(!isLastInRound){ setQi(x=>x+1); setSelected(null); return; }
    if(wrongThisRound.length>0){
      setRoundQuestions(wrongThisRound);
      setWrongThisRound([]);
      setQi(0);
      setSelected(null);
      setPhase('retry');
      setRetryRound(r=>r+1);
    } else {
      doSubmit();
    }
  };

  const sisaSalah=wrongThisRound.length>0;
  const nextLabel=saving?'Menyimpan…':!isLastInRound?'Lanjut':sisaSalah?'Ulangi yang salah':'Lihat hasil';
  aksi.jawab=answer;aksi.lanjut=()=>{if(selected!==null&&!saving)next()};
  const benar=selected===q.correctIndex;

  return <main className="fokus kuis">
    {termSheetEl}
    <BarFokus keluar={`/section/${s.id}/level/${l.id}`} maju={(qi+(selected!==null?1:0))/roundQuestions.length} teks={`${qi+1}/${roundQuestions.length}`} jaga={qi>0||selected!==null||phase==='retry'}/>
    <div className="fokusAlat"><LangSwitch mode={quizMode} setMode={setQuizMode}/>{phase==='retry'&&<p className="ulangInfo"><RotateCcw size={17}/> Mengulang yang tadi salah</p>}</div>
    <IsiKuis key={`${q.id}-${phase}-${retryRound}-${qi}`}>
      <Soal ja={q.questionJa} id={q.questionId} opsi={q.choices.map((c,i)=>({ja:c,id:q.choiceIds?.[i]||''}))} mode={quizMode} glossary={gloss} onTerm={openTerm}/>
      <div className="kuisKanan"><Pilihan opsi={q.choices.map((c,i)=>({ja:c,id:q.choiceIds?.[i]||''}))} pilih={selected} nilai={selected===null?null:benar} kunci={selected===null?null:q.correctIndex} kunciTerkunci={selected!==null} onPilih={answer} mode={quizMode} glossary={gloss} onTerm={openTerm}/>
        <KakiKuis>{selected!==null&&<Pembahasan benar={benar} urut={qi}><Furigana field={{ja:q.explanationJa,id:q.explanationId}} mode={q.explanationJa?quizMode:'id'} as="p"/></Pembahasan>}
          {submitErr&&<p className="galat" role="alert">{submitErr}</p>}
          <div className="kakiTombol"><button type="button" className="primary big tap" disabled={selected===null||saving} onClick={next}>{selected===null?'Pilih satu jawaban':nextLabel} {selected!==null&&<ChevronRight/>}</button></div></KakiKuis></div>
    </IsiKuis>
  </main>;
}

/* ---------- Soal acak dari semua bab, tidak dinilai ---------- */
function Practice(){
  const [q,setQ]=useState(()=>randomQuestion()),[selected,setSelected]=useState(null),[hitung,setHitung]=useState({n:0,b:0});
  const [mode,setMode]=useLangMode();const {glossary,openTerm,sheet}=useTermSheet(mode);
  const benar=selected===q.correctIndex;
  const jawab=i=>{if(selected!==null||i>=q.choices.length)return;const ok=i===q.correctIndex;setSelected(i);sfx(ok?'correct':'wrong');bicara(ok?'benar':'salah',{tunda:420});setHitung(h=>({n:h.n+1,b:h.b+(ok?1:0)}))};
  const lanjut=()=>{if(selected===null)return;setQ(randomQuestion(q.id));setSelected(null);window.scrollTo(0,0)};
  useTombolKuis({jumlah:5,onPilih:jawab,onLanjut:lanjut});
  return <main className="fokus kuis">{sheet}
    <BarFokus keluar="/belajar" maju={hitung.n?hitung.b/hitung.n:0} teks={`${hitung.b} benar dari ${hitung.n}`}/>
    <div className="fokusAlat"><LangSwitch mode={mode} setMode={setMode}/></div>
    <IsiKuis key={q.id+hitung.n*(selected===null?1:0)}>
      <Soal ja={q.questionJa} id={q.questionId} opsi={q.choices.map((c,i)=>({ja:c,id:q.choiceIds?.[i]||''}))} mode={mode} glossary={glossary} onTerm={openTerm} info={`${q.sectionTitleId}, ${q.levelTitleId}`}/>
      <div className="kuisKanan"><Pilihan opsi={q.choices.map((c,i)=>({ja:c,id:q.choiceIds?.[i]||''}))} pilih={selected} nilai={selected===null?null:benar} kunci={selected===null?null:q.correctIndex} kunciTerkunci={selected!==null} onPilih={jawab} mode={mode} glossary={glossary} onTerm={openTerm}/>
        <KakiKuis>{selected!==null&&<Pembahasan benar={benar} urut={hitung.n}><Furigana field={{ja:q.explanationJa,id:q.explanationId}} mode={q.explanationJa?mode:'id'} as="p"/></Pembahasan>}
          <div className="kakiTombol"><button type="button" className="primary big tap" disabled={selected===null} onClick={lanjut}>{selected===null?'Pilih satu jawaban':'Soal berikutnya'} {selected!==null&&<ChevronRight/>}</button></div></KakiKuis></div>
    </IsiKuis>
  </main>;
}

function Result(){
  const {sectionId,levelId}=useParams();const {state}=useLocation();const s=getSection(sectionId),l=getLevel(sectionId,levelId);
  const toast=useAchToast();
  // Unlock karakter + achievement dari submit ini — tampil toast di Result.
  useEffect(()=>{
    if(!state) return;
    const lulus=(state.total?(state.score||0)/state.total*100:0)>=60,sempurna=state.score===state.total;
    sfx(state.isPreview?'select':sempurna?'perfect':lulus?'complete':'fail');
    if(!state.isPreview)bicara(lulus&&Number(levelId)>=s?.levelCount?'lampu':sempurna?'sempurna':lulus?'selesai':'gagal',{tunda:1100});
    // Toast dimundurkan supaya bunyinya tidak menimpa melodi level selesai.
    toast([...(state.newCharacters||[]).map(id=>({_kind:'char',id})),...(state.newAchievements||[])],2400);
  },[]);
  // Guard wajib: tautan di bawah deref s.levelCount & s.id tanpa optional chaining,
  // jadi /section/99/level/99/result (atau param non-numerik) bikin TypeError -> layar putih.
  if(!s||!l)return <Navigate to="/belajar"/>;
  // state null (refresh / hard-nav) dulu render "LEVEL COMPLETE 0/5" + XP palsu.
  if(state===null)return <Navigate to={`/section/${s.id}/level/${levelId}`} replace/>;
  const xp=state?.xpDelta??((state?.score||0)*10+30),sempurna=state?.score===state?.total,coba=Boolean(state?.isPreview);
  // Lulus = skor >= 60, sama dengan aturan server (api/progress.mjs).
  const lulus=(state?.total?(state.score||0)/state.total*100:0)>=60,terakhir=Number(levelId)>=s.levelCount;
  return <main className="page hasilPage"><Atas ke={`/section/${s.id}`} label={`Bab ${s.id}`}/>
    <div className="hasilRuang"><RuangMenyala n={s.id} nyala={lulus}/><span className="babMaskot"><MaskotAktif mood={sempurna?'clap':lulus?'happy':'sad'}/></span></div>
    <h1>{coba?'Percobaan selesai':sempurna?'Semua benar':lulus?'Level selesai':'Belum lulus'}</h1>
    <p className="hasilAngka"><b>{state?.score||0}</b> dari {state?.total||5} benar<span>+{xp} XP</span></p>
    <p className="muted hasilTeks">{coba?'Ini masih percobaan. Level baru dihitung selesai setelah level atau bab sebelumnya beres.':sempurna?`${l.titleId} sudah kamu kuasai.`:lulus?'Kalau mau lebih nempel, ulangi sekali lagi besok.':'Butuh minimal 60% benar supaya level ini selesai. Baca pembahasannya, lalu coba lagi.'}</p>
    <div className="tombolBaris hasilTombol">{lulus||coba?<><Link className="primary big tap" to={terakhir?`/section/${s.id}/recap`:`/section/${s.id}/level/${Number(levelId)+1}`}>{terakhir?'Bab ini beres':'Level berikutnya'} <ChevronRight/></Link><Link className="secondary big tap" to={`/section/${s.id}/level/${levelId}/quiz`}><RotateCcw/> Ulangi</Link></>:<><Link className="primary big tap" to={`/section/${s.id}/level/${levelId}/quiz`}><RotateCcw/> Coba lagi</Link><Link className="secondary big tap" to={`/section/${s.id}/level/${levelId}/materi`}><BookOpenText/> Baca materinya</Link></>}</div>
  </main>;
}

function Recap(){const {sectionId}=useParams(),s=getSection(sectionId);if(!s)return <Navigate to="/belajar"/>;return <main className="page hasilPage"><Atas ke={`/section/${s.id}`} label={`Bab ${s.id}`}/><div className="hasilRuang"><RuangMenyala n={s.id}/><span className="babMaskot"><MaskotAktif sapa mood="happy"/></span></div><h1 lang="ja">{patahJa(s.titleJa)}</h1><p className="babArti">{s.titleId}</p><p className="muted hasilTeks">Mulai lagi dari kuis level 1, lalu lanjut level demi level.</p><div className="tombolBaris hasilTombol"><Link className="primary big tap" to={`/section/${s.id}/level/1/quiz`}>Ulang dari level 1 <ChevronRight/></Link>{s.id<13&&<Link className="secondary big tap" to={`/section/${s.id+1}`}>Ke bab {s.id+1}</Link>}</div></main>;}

function Profile(){
  const {user,isAuthenticated,logout}=useAuth();
  const {totalXp,streakCurrent,completedCount,loading}=useProgress();
  const nav=useNavigate();
  // User baru (belum menyelesaikan onboarding) diarahkan ke wizard, sekali saja.
  // Guard-nya cek gender+handle, bukan hanya onboarded_step, supaya user lama yang
  // memang sudah lengkap tidak pernah diseret ke wizard.
  if(isAuthenticated&&user&&user.onboardedStep!=='done'&&(!user.gender||!user.handle))return <Navigate to="/onboarding" replace/>;
  const doLogout=async()=>{await logout();nav('/')};
  if(loading)return <main className="page"><Memuat label="Membuka profil…"/></main>;
  return <main className="page profilPage"><Atas/>
    <div className="profilKepala"><Avatar characterId={user?.characterId} frame={user?.avatarFrame} size={92}/><div><h1>{user?.displayName||user?.name||'Kenshi'}</h1>{user?.handle&&<p className="muted">@{user.handle}</p>}</div></div>
    <dl className="profilAngka"><div><dt>XP</dt><dd>{totalXp}</dd></div><div><dt>Hari beruntun</dt><dd>{streakCurrent}</dd></div><div><dt>Level selesai</dt><dd>{completedCount}</dd></div></dl>
    <nav className="daftar" aria-label="Menu profil">
      <Link className="pintu tap" to="/friends"><Users size={24}/><span><b>Teman</b></span><ChevronRight size={20}/></Link>
      <Link className="pintu tap" to="/leaderboard"><Trophy size={24}/><span><b>Peringkat minggu ini</b></span><ChevronRight size={20}/></Link>
      <Link className="pintu tap" to="/achievements"><Medal size={24}/><span><b>Pencapaian</b></span><ChevronRight size={20}/></Link>
      <Link className="pintu tap" to="/tema"><Palette size={24}/><span><b>Tema dan suara</b></span><ChevronRight size={20}/></Link></nav>
    <ProfileEditor/>
    <button type="button" className="secondary tap" onClick={doLogout}><LogOut/> Keluar dari akun</button>
  </main>;
}

/* Terapkan karakter + tema pilihan user ke root (doc 49: karakter menentukan
   skin). Keluar/di-logout → atribut dicabut (momo default). */
/* Redirect tautan lama /final/... ke /ujian/... — parameter tahun & bagian dibawa
   ikut supaya bookmark ke satu bagian tertentu mendarat di tempat yang sama. */
function RedirectFinalYear(){const {year}=useParams();return <Navigate to={`/ujian/${year}`} replace/>}
function RedirectFinalPart({result}){const {year,part}=useParams();return <Navigate to={`/ujian/${year}/bagian/${part}${result?'/hasil':''}`} replace/>}

function ThemeApply(){
  const {user} = useAuth();
  // Mode gelap dipasang lebih dulu & tidak bergantung sesi: tamu di /login pun
  // dapat mode yang sama, dan tidak ada kedipan terang saat profil selesai dimuat.
  useEffect(()=>{applyDark(readDark())},[]);
  useEffect(()=>{
    // themeSkinOf memetakan nilai DB lama (kitty/sakura/matcha/yozora) ke tiga
    // palet yang ada sekarang, jadi baris lama tidak perlu dimigrasi.
    const skin = themeSkinOf(user?.theme);
    if(skin==='momo') document.documentElement.removeAttribute('data-theme');
    else document.documentElement.setAttribute('data-theme',skin);
    applyChar(user?.characterId||'momo');
    syncThemeColor();
  },[user?.theme,user?.characterId]);
  // <meta name="theme-color"> mewarnai chrome BROWSER — bilah alamat Chrome Android,
  // tint toolbar Safari iOS, layar percikan PWA. Nilainya dulu dipaku #ffd9e6, jadi
  // user bertema biru mendapat bilah status merah muda di SETIAP halaman, di luar
  // viewport aplikasi sehingga tidak akan pernah tertangkap audit CSS. Nilai statis
  // apa pun salah untuk 4 dari 6 kombinasi tema x mode, jadi dibaca dari token hidup.
  useEffect(()=>{
    syncThemeColor();
    // Mode gelap dipasang lewat applyDark di luar React, jadi tidak ada state yang
    // bisa di-depend. MutationObserver menangkap dua-duanya: data-mode dan data-theme.
    const obs = new MutationObserver(syncThemeColor);
    obs.observe(document.documentElement,{attributes:true,attributeFilter:['data-mode','data-theme']});
    return ()=>obs.disconnect();
  },[]);
  return null;
}
function syncThemeColor(){
  try{
    const m = document.querySelector('meta[name="theme-color"]');
    if(!m) return;
    const v = getComputedStyle(document.documentElement).getPropertyValue('--bg').trim();
    if(v) m.setAttribute('content', v);
  }catch{}
}

/* v8 (doc 50): gerbang sesi. Semua route belajar dibungkus sini; kalau belum login
   lempar ke /login?next=<tujuan> supaya magic-link balikin user ke halaman yang sama. */
function RequireAuth(){
  const {status}=useAuth();
  const loc=useLocation();
  if(status==='loading')return <main className="page"><Memuat label="Memeriksa sesi…"/></main>;
  if(status!=='authenticated')return <Navigate to={`/login?next=${encodeURIComponent(loc.pathname+loc.search)}`} replace/>;
  return <Outlet/>;
}

/* Landing — halaman terbuka satu-satunya selain /login. Karena mode tamu dihapus,
   ini pintu masuk; harus jelas dalam 5 detik apa isinya dan kenapa perlu email. */
const RUMAH_CONTOH=sections.map(s=>({id:s.id,titleJa:s.titleJa,levelCount:s.levelCount,selesai:0}));
function Landing(){
  const {status}=useAuth();const skin=useSkin();
  const [pilih,setPilih]=useState(1);
  if(status==='authenticated')return <Navigate to="/belajar" replace/>;
  return <main className="depan">
    <div className="depanTeks"><p className="depanMerek">Kenshi Kaigo</p>
      <h1>Belajar ujian <span lang="ja">介護福祉士</span> dengan bahasa Indonesia</h1>
      <p>13 bab dan 152 level, lengkap dengan furigana, terjemahan, dan soal ujian asli 2021 sampai 2026. Gratis.</p>
      <Link className="primary big tap" to="/login">Masuk dengan email <ChevronRight/></Link>
      <p className="teksKecil">Tidak perlu password. Kami kirim tautan masuk ke email kamu.</p></div>
    <div className="depanRumah"><Rumah isi={RUMAH_CONTOH} kini={1} pilih={pilih} onPilih={id=>{sfx('lampu');setPilih(id)}} skin={skin} mood="happy" contoh/></div>
  </main>;
}

function AppShell(){
  return <BrowserRouter><ThemeApply/><Shell><Suspense fallback={<main className="page"><Memuat/></main>}><Routes>
    <Route path="/" element={<Landing/>}/>
    <Route path="/login" element={<Login/>}/>
    {/* v8 (doc 50): WAJIB LOGIN. Semua route belajar butuh sesi; tamu diarahkan ke
        /login?next=<tujuan> dan magic-link mengembalikan mereka ke tujuan itu. */}
    <Route element={<RequireAuth/>}>
      <Route path="/belajar" element={<Beranda/>}/>
      <Route path="/tema" element={<ThemePage/>}/>
      <Route path="/onboarding" element={<OnboardingWizard/>}/>
      <Route path="/friends" element={<FriendsPage/>}/>
      <Route path="/leaderboard" element={<LeaderboardPage/>}/>
      <Route path="/achievements" element={<AchievementsPage/>}/>
      <Route path="/profile" element={<Profile/>}/>
      <Route path="/glossary" element={<GlossaryPage/>}/>
      <Route path="/glossary/:slug" element={<GlossaryDetail/>}/>
      <Route path="/ujian" element={<FinalHome/>}/>
      <Route path="/ujian/latihan" element={<UnlimitedFinal/>}/>
      <Route path="/ujian/:year" element={<FinalYear/>}/>
      <Route path="/ujian/:year/bagian/:part" element={<FinalQuiz/>}/>
      <Route path="/ujian/:year/bagian/:part/hasil" element={<FinalResult/>}/>
      {/* Tautan lama /final tetap hidup: user bisa punya bookmark, dan riwayat
          chat/e-mail memuat URL itu. Redirect, bukan rute kembar — supaya cuma
          ada SATU alamat kanonik yang muncul di address bar. */}
      <Route path="/final" element={<Navigate to="/ujian" replace/>}/>
      <Route path="/final/unlimited" element={<Navigate to="/ujian/latihan" replace/>}/>
      <Route path="/final/:year" element={<RedirectFinalYear/>}/>
      <Route path="/final/:year/part/:part" element={<RedirectFinalPart/>}/>
      <Route path="/final/:year/part/:part/result" element={<RedirectFinalPart result/>}/>
      <Route path="/practice" element={<Practice/>}/>
      <Route path="/section/:sectionId" element={<SectionOverview/>}/>
      <Route path="/section/:sectionId/recap" element={<Recap/>}/>
      <Route path="/section/:sectionId/level/:levelId" element={<LevelHub/>}/>
      <Route path="/section/:sectionId/level/:levelId/materi" element={<Materi/>}/>
      <Route path="/section/:sectionId/level/:levelId/quiz" element={<Quiz/>}/>
      <Route path="/section/:sectionId/level/:levelId/result" element={<Result/>}/>
    </Route>
    <Route path="*" element={<Navigate to="/"/>}/>
  </Routes></Suspense></Shell></BrowserRouter>;
}

function App(){
  return <ToastProvider><AuthProvider><ProgressProvider><AppShell/></ProgressProvider></AuthProvider></ToastProvider>;
}

createRoot(document.getElementById('root')).render(<App/>);
