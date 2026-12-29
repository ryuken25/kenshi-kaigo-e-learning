import {IkonMedali} from '../Ikon.jsx';
import React,{createContext,useCallback,useContext,useEffect,useRef,useState} from 'react';
import {sfx,sfxEnabled,setSfxEnabled,onSfxChange} from './sfx.js';
import {suaraAktif,setSuaraAktif,onSuaraChange,bicara} from './suara.js';
import Maskot from '../Maskot.jsx';
import {T,kata,capaian} from './bahasa.js';

/* ===== Mode bahasa global (kanji / furigana / id) — PERSIST ke localStorage.
   Bug lama: semua useState('kanji') reset ke kanji tiap ganti kartu/soal/navigasi,
   jadi pilihan "ID" user hilang terus ("mode bahasa belum di-set"). Sekarang satu
   hook dipakai semua surface: materi, quiz, practice, ujian akhir, glossary. ===== */
export const LANG_MODE_KEY = 'kk_lang_mode';
export const LANG_MODES = ['kanji','furigana','id'];
export function useLangMode(initial='kanji'){
  const [mode,setMode]=useState(()=>{try{const v=localStorage.getItem(LANG_MODE_KEY);return LANG_MODES.includes(v)?v:initial}catch{return initial}});
  const pick=m=>{setMode(m);try{localStorage.setItem(LANG_MODE_KEY,m)}catch{}};
  return [mode,pick];
}

/* ===== v13: tiga karakter orisinal, digambar sebagai SVG berangka di src/Maskot.jsx.
   Yang bergerak memakai <Maskot/> langsung; avatar kecil memakai SVG diam di
   public/assets/characters/<skin>/ hasil scripts/gen-characters.mjs.

   PENTING — KENAPA TIDAK ADA MIGRASI DB.
   Yang berubah cuma NAMA TAMPILAN dan ASETNYA, bukan id-nya. Id di kolom
   app_users.character_id tetap 'momo' / 'sora' / 'kurumi' — nilai yang sudah
   diizinkan CHECK constraint migrasi 008 dan sudah divalidasi api/_characters.mjs.
   Jadi tidak ada baris yang perlu ditulis ulang, tidak ada constraint yang perlu
   diubah, dan rollback cukup dengan revert kode.

     id DB    skin/aset   nama baru
     momo  ->  momo       Momo   (kucing persik)
     sora  ->  yuki       Yuki   (anjing salju)
     kurumi -> luna       Luna   (kelinci malam)
     kinako/nagi/beni -> dipetakan ke skin terdekat; tidak lagi ditawarkan di picker
       tapi akun lama yang terlanjur memilikinya tetap render dengan benar.

   HARUS sinkron dengan api/_characters.mjs & migrasi 008 untuk daftar ID-nya. ===== */
export const CHARACTER_IDS=['momo','kurumi','sora','kinako','nagi','beni'];
// Yang ditawarkan di onboarding & editor profil. Tiga id ini semuanya sudah sah di DB.
export const PICKABLE_CHARS=['momo','sora','kurumi'];
// id DB -> skin aset. Akun lama dengan kinako/nagi/beni tetap dapat gambar yang benar.
export const CHAR_SKIN={momo:'momo',sora:'yuki',kurumi:'luna',kinako:'momo',nagi:'yuki',beni:'luna'};
// Nama skin yang sah. DIBUTUHKAN terpisah dari CHARACTER_IDS: <html data-char> diisi
// SKIN oleh applyChar, bukan id DB, jadi apa pun yang membaca atribut itu harus
// mengukurnya terhadap daftar ini. 'momo' kebetulan ada di dua daftar sekaligus —
// itulah kenapa tema merah muda tampak benar sementara Yuki & Luna diam-diam jatuh
// ke Momo di SETIAP gambar karakter.
export const CHAR_SKINS=['momo','yuki','luna'];
// Idempoten: menerima id DB ('sora') maupun skin ('yuki'). Tanpa ini charPath('yuki')
// jatuh ke 'momo' karena 'yuki' bukan kunci CHAR_SKIN.
export const skinOf=(id)=>CHAR_SKIN[id]||(CHAR_SKINS.includes(id)?id:'momo');
// Karakter → key tema DB (app_users.theme, CHECK 006/007). "Tema warna mengikuti
// karakter" dieksekusi DI SISI TULIS: tiap PATCH characterId wajib membawa theme
// hasil peta ini (server sengaja tidak menggandeng — lihat komentar gender di
// api/profile.mjs). ThemeApply tetap membaca kolom theme, jadi akun lama yang
// belum pernah menyentuh karakter tidak berubah warna. Key kanan = nilai sah CHECK.
export const CHAR_THEME={momo:'kitty',yuki:'sora',luna:'yozora'};
export const charThemeOf=(id)=>CHAR_THEME[skinOf(id)]||'kitty';
// Optimistis: palet + skin + token tombol berganti seketika sebelum PATCH selesai.
// Skin momo = hapus atribut (:root polos sudah palet momo) — pola sama ThemeApply.
export function applyCharTheme(id){
  if(typeof document==='undefined')return;
  const skin=skinOf(CHARACTER_IDS.includes(id)?id:'momo');
  if(skin==='momo')document.documentElement.removeAttribute('data-theme');
  else document.documentElement.setAttribute('data-theme',skin);
  applyChar(id);
}
const MOMO={name:'Momo',desc:kata('Kucing, tema merah muda, suara cewek')};
const YUKI={name:'Yuki',desc:kata('Anjing, tema biru, suara cowok')};
const LUNA={name:'Luna',desc:kata('Kelinci, tema ungu, suara cewek')};
export const CHARACTERS={momo:MOMO,sora:YUKI,kurumi:LUNA,kinako:MOMO,nagi:YUKI,beni:LUNA};
// Pasangan awal onboarding (doc 49): perempuan → Momo+Kurumi, laki-laki →
// Momo+Sora, lainnya → ketiganya, tidak isi → Momo saja.
export const GENDER_PAIRS={female:['momo','kurumi'],male:['momo','sora'],other:['momo','kurumi','sora'],prefer_not:['momo']};
// Pasangan gender SEBELANG — terbuka saat total 5 level completed (api/progress.mjs).
export const CHAR_COMPLEMENTS={momo:['kurumi','sora'],kurumi:['sora','momo'],sora:['kurumi','momo'],kinako:['momo','kurumi','sora'],nagi:['momo','kurumi','sora'],beni:['momo','kurumi','sora']};
export const CHAR_EXPRS=['idle','happy','sad','sleepy','surprised','clap'];
// Nagi & Beni "menyusul" (doc 49): tampil abu tanpa gembok, tidak ada jalur unlock.
export const COMING_SOON=['nagi','beni'];
// SVG diam untuk avatar kecil (daftar teman, peringkat, toast).
export const charPath=(id)=>`/assets/characters/${skinOf(id)}/muka.svg`;

/* Pasang data-char di <html>. Dipanggil ThemeApply (main.jsx) dari user.characterId
   DAN langsung saat memilih karakter. Isinya SKIN, bukan id DB: 'sora' -> 'yuki'. */
export function applyChar(c){
  if(typeof document==='undefined')return;
  document.documentElement.setAttribute('data-char',skinOf(CHARACTER_IDS.includes(c)?c:'momo'));
}

/* ===== Mode gelap — atribut data-mode di <html>, disimpan lokal per perangkat.
   Sengaja TIDAK disimpan ke akun: preferensi terang/gelap itu milik perangkat
   (ponsel di kamar gelap, laptop di kantor terang), bukan milik orang. Menyimpan
   ke DB berarti butuh migrasi kolom + endpoint baru untuk hasil yang lebih buruk. */
export const DARK_KEY='kk_dark_mode';
export const readDark=()=>{try{return localStorage.getItem(DARK_KEY)==='1'}catch{return false}};
export function applyDark(on){
  if(typeof document==='undefined')return;
  const r=document.documentElement;
  if(on)r.setAttribute('data-mode','dark');else r.removeAttribute('data-mode');
  try{localStorage.setItem(DARK_KEY,on?'1':'0')}catch{}
}
let gelap=readDark();const pendengarGelap=new Set();
const setGelap=v=>{gelap=!!v;applyDark(gelap);pendengarGelap.forEach(f=>f(gelap))};
/** Dipakai di beberapa tempat sekaligus (kepala halaman, Profil, Tema), jadi nilainya satu untuk semua. */
export function useDarkMode(){
  const [on,setOn]=useState(gelap);
  useEffect(()=>{applyDark(gelap);setOn(gelap);pendengarGelap.add(setOn);return ()=>pendengarGelap.delete(setOn)},[]);
  return [on,setGelap];
}

/* Skin karakter aktif, reaktif terhadap <html data-char>. Atribut itu berisi SKIN
   (momo/yuki/luna), jadi diukur terhadap CHAR_SKINS, bukan CHARACTER_IDS. */
export function useSkin(){
  const read=()=>{const v=document.documentElement.getAttribute('data-char');return CHAR_SKINS.includes(v)?v:'momo'};
  const [c,setC]=useState(read);
  useEffect(()=>{
    setC(read());
    const mo=new MutationObserver(()=>setC(read()));
    mo.observe(document.documentElement,{attributes:true,attributeFilter:['data-char']});
    return ()=>mo.disconnect();
  },[]);
  return c;
}

/** Maskot karakter aktif. `sapa` membuatnya bisa disentuh: melambai dan menyapa. */
export function MaskotAktif({mood='idle',className='',sapa=false,gaya=0}){
  const skin=useSkin();
  const [balas,setBalas]=useState(0),kali=useRef(0);
  useEffect(()=>{if(!balas)return;const t=setTimeout(()=>setBalas(0),2600);return ()=>clearTimeout(t)},[balas]);
  const art=<Maskot key={(balas?'balas':mood)+skin+balas} skin={skin} mood={balas?'happy':mood} gaya={balas?balas-1:gaya} className={sapa?'':className}/>;
  if(!sapa)return art;
  return <button type="button" className={`maskotSapa tap ${className}`} data-sfx="own" aria-label={T('Sapa teman belajarmu')} onClick={()=>{setBalas(++kali.current);sfx('select');bicara('halo')}}>{art}</button>;
}

/* ===== Konstanta sosial — HARUS sinkron dengan api/profile.mjs & migrasi 006/007.
   Kalau nambah tema/avatar di sini, tambah juga di DB constraint + AVATAR_KEYS server. ===== */

/* Tema mengikuti pola yang sama: key DB tidak diubah (semuanya sudah sah di CHECK
   migrasi 007), cuma nama & paletnya. matcha/yozora tidak ditawarkan lagi tapi akun
   lama yang memakainya tetap dapat palet yang benar lewat THEME_SKIN. */
export const THEME_SKIN={kitty:'momo',sakura:'momo',sora:'yuki',matcha:'luna',yozora:'luna'};
export const themeSkinOf=(k)=>THEME_SKIN[k]||'momo';

// Saran tema per gender (spec user: cowo → biru/sora, cewe → pink).
// Cuma SARAN — user bebas pilih tema lain di step berikutnya.
export const GENDERS = [
  {value:'female',      label:kata('Cewek'),        theme:'kitty'},
  {value:'male',        label:kata('Cowok'),        theme:'sora'},
  // theme:'yozora', bukan 'matcha'. THEMES cuma menawarkan kitty/sora/yozora, jadi
  // user yang memilih "Lainnya" dulu mendapat nilai yang TIDAK ADA di pemilih tema
  // sidebar — tidak satu pun titik terlihat terpilih olehnya. 'matcha' tetap sah di
  // DB (CHECK 007 mengizinkannya) dan THEME_SKIN tetap memetakannya ke palet luna,
  // jadi akun lama yang terlanjur memakainya tidak terganggu sama sekali.
  {value:'other',       label:kata('Lainnya'),      theme:'yozora'},
  {value:'prefer_not',  label:kata('Tidak mau jawab'), theme:'kitty'},
];

/* Avatar = karakter aktif (doc 49: karakter menentukan tampilan). Key lama
   avatar_key di DB dibiarkan untuk profil lama; Avatar merender
   kepala karakter itu dan mengabaikan avatarKey. */
export function Avatar({characterId,frame='none',size=44,className=''}){
  return <span className={`avatarWrap frame-${frame} ${className}`} style={{width:size,height:size}} aria-hidden="true">
    <img src={charPath(characterId)} alt=""/>
  </span>;
}

/* ===== Toast achievement + unlock karakter — dipakai semua halaman pemicu unlock ===== */

const ToastCtx = createContext(()=>{});
let toastSeq = 0;

export function ToastProvider({children}){
  const [items,setItems] = useState([]);
  const push = (list,delay=0)=>{
    if(!Array.isArray(list) || !list.length) return;
    if(delay>0){ setTimeout(()=>push(list),delay); return; }
    sfx('achieve');
    const stamped = list.map(a=>({...a,_k:++toastSeq}));
    setItems(prev=>[...prev,...stamped]);
    setTimeout(()=>setItems(prev=>prev.filter(p=>!stamped.includes(p))),4600);
  };
  return <ToastCtx.Provider value={push}>
    {children}
    <div className="achToastLayer" aria-live="polite">
      {items.map(a=>a._kind==='char'
        ? <div className="achToast charToast" key={a._k}><img className="achToastChar" src={charPath(a.id)} alt=""/><div className="achToastCopy"><small>{T('Teman belajar baru')}</small><b>{T('{nama} sekarang bisa kamu pilih',{nama:CHARACTERS[a.id]?.name||a.id})}</b><p>{T(CHARACTERS[a.id]?.desc||'')}</p></div></div>
        : <div className="achToast" key={a._k}><span className="medali"><IkonMedali size={26}/></span><div className="achToastCopy"><small>{T('Pencapaian baru')}</small><b>{capaian(a)[0]}</b><p>{capaian(a)[1]}</p></div></div>)}
    </div>
  </ToastCtx.Provider>;
}

export const useAchToast = ()=>useContext(ToastCtx);

export const CATEGORY_META = {
  learning: {label:kata('Belajar')},
  exam:     {label:kata('Ujian')},
  social:   {label:kata('Sosial')},
  glossary: {label:kata('Istilah')},
  meta:     {label:'XP'},
};

// Tingkatan bingkai avatar (hadiah achievement). min = jumlah achievement.
export const FRAME_META = {
  none:    {label:kata('polos'),   min:0},
  bronze:  {label:kata('perunggu'),min:5},
  silver:  {label:kata('perak'),   min:12},
  gold:    {label:kata('emas'),    min:20},
  sakura:  {label:kata('sakura'),  min:30},
  rainbow: {label:kata('pelangi'), min:35},
};

export const HANDLE_RE = /^[a-z0-9_]{4,14}$/;

/* ===== helper API ===== */

/* Internet putus dijawab {ok:false}, bukan dilempar: pemanggilnya mematikan tombol selama
   menunggu, dan lemparan yang tidak ditangkap membuat tombol itu mati selamanya. */
async function kirimJson(url,method,isi){
  try{
    const r = await fetch(url,{method,headers:{'Content-Type':'application/json'},credentials:'same-origin',body:JSON.stringify(isi)});
    return {ok:r.ok, status:r.status, data:await r.json().catch(()=>({}))};
  }catch{return {ok:false, status:0, data:{}}}
}

/** Ambil JSON untuk satu halaman: data, gagal, dan muat() untuk mencoba lagi. */
export function useMuat(url){
  const [isi,setIsi]=useState({});
  const muat=useCallback(async()=>{
    setIsi(x=>x.url===url?{...x,gagal:false}:{url});
    try{const r=await fetch(url,{credentials:'same-origin'});if(!r.ok)throw new Error(r.status);const data=await r.json();setIsi(x=>x.url===url?{url,data}:x)}
    catch{setIsi(x=>x.url===url?{...x,gagal:true}:x)}
  },[url]);
  useEffect(()=>{muat()},[muat]);
  return {data:isi.url===url?isi.data??null:null,gagal:Boolean(isi.gagal)&&isi.url===url&&!isi.data,muat,setData:f=>setIsi(x=>({...x,data:f(x.data)}))};
}

export async function patchProfile(fields){
  return kirimJson('/api/profile','PATCH',fields);
}

export async function friendsAction(action,handle){
  return kirimJson('/api/friends','POST',{action,handle});
}

/* Sakelar efek suara: state hidup di lib/sfx.js (localStorage kk_sfx), hook ini cuma
   menyambungkannya ke React supaya dua sakelar di layar berbeda tetap sinkron. */
export function useSfxToggle(){
  const [on,setOn]=useState(sfxEnabled);
  useEffect(()=>onSfxChange(setOn),[]);
  return [on,(v)=>{setSfxEnabled(v);if(v)sfx('on')}];
}
export function useSuaraToggle(){
  const [on,setOn]=useState(suaraAktif);
  useEffect(()=>onSuaraChange(setOn),[]);
  return [on,(v)=>{setSuaraAktif(v);if(v)bicara('halo')}];
}
