import React,{useEffect,useState,Suspense} from 'react';
import {createRoot} from 'react-dom/client';
import {BrowserRouter,Routes,Route,Link,useParams,useLocation,Navigate,Outlet} from 'react-router-dom';
import {ChevronRight} from 'lucide-react';
import {sections} from './data.js';
import {pasangGerak} from './lib/gerak.js';
import {hurufJepang} from './lib/huruf.js';
import {META,muatTahun} from './content/final/tahun.js';
import {ToastProvider,useSkin,applyChar,applyDark,readDark,themeSkinOf} from './lib/social.jsx';
import {AuthProvider,useAuth} from './context/AuthContext.jsx';
import {ProgressProvider} from './context/ProgressContext.jsx';
import {sfx,installTapSfx} from './lib/sfx.js';
import {Shell,Memuat,GagalMuat,Jaring} from './Kerangka.jsx';
import Rumah from './Rumah.jsx';
import Beranda from './Beranda.jsx';
import {T,Tj,useBahasa,BAHASA,setBahasa} from './lib/bahasa.js';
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
    // Begitu internet kembali layarnya dimuat ulang sendiri, kecuali sedang mengerjakan soal.
    if(navigator.onLine===false){addEventListener('online',()=>{if(!/quiz$|bagian|practice|latihan/.test(location.pathname))location.reload()},{once:true});throw err} // memuat ulang tanpa internet cuma membuka halaman galat browser
    let sudah=false; try{sudah=sessionStorage.getItem(RELOAD_KEY)==='1'}catch{}
    if(sudah) throw err;
    try{sessionStorage.setItem(RELOAD_KEY,'1')}catch{}
    window.location.reload();
    return new Promise(()=>{}); // tahan sampai reload benar-benar terjadi
  }));
}
// Rilis yang berhasil dimuat menghapus tandanya, jadi kejadian berikutnya boleh reload lagi.
try{sessionStorage.removeItem(RELOAD_KEY)}catch{}
installTapSfx();pasangGerak();

// Route-level code-splitting: FinalTest, Glossary, Social, Login di-lazy supaya chunk
// utama (data.js + furigana.generated.js ~1MB source) tidak memuat halaman yang jarang
// dibuka di load pertama. Wrapper komponen (bukan .then m=>({default:m.X})) supaya
// validate:jsx tetap melihat deklarasi <FinalHome/> dkk di file ini.
const Login=lazyReload(()=>import('./Login.jsx'));
const Privasi=lazyReload(()=>import('./Privasi.jsx'));
const muatBelajar=()=>Promise.all([import('./Belajar.jsx'),hurufJepang()]).then(([m])=>m);
const muatUjian=()=>import('./FinalTest.jsx');
/* Berkas layar yang dituju mulai diunduh sekarang juga, bersamaan dengan cek login, bukan sesudahnya.
   Kegagalan di sini diabaikan: layarnya sendiri yang mencoba lagi dan memberi tahu. */
{const jalan=location.pathname,tahun=/^\/ujian\/(20\d\d)\/bagian/.exec(jalan)?.[1];
if(jalan.startsWith('/section/'))muatBelajar().catch(()=>{});
if(jalan.startsWith('/ujian'))muatUjian().catch(()=>{});
if(META[tahun])muatTahun(Number(tahun)).catch(()=>{});}
const SectionOverview=lazyReload(()=>muatBelajar().then(m=>({default:m.SectionOverview})));
const LevelHub=lazyReload(()=>muatBelajar().then(m=>({default:m.LevelHub})));
const Materi=lazyReload(()=>muatBelajar().then(m=>({default:m.Materi})));
const Quiz=lazyReload(()=>muatBelajar().then(m=>({default:m.Quiz})));
const Practice=lazyReload(()=>muatBelajar().then(m=>({default:m.Practice})));
const Result=lazyReload(()=>muatBelajar().then(m=>({default:m.Result})));
const Recap=lazyReload(()=>muatBelajar().then(m=>({default:m.Recap})));
const FinalHome=lazyReload(()=>muatUjian().then(m=>({default:m.FinalHome})));
const FinalYear=lazyReload(()=>muatUjian().then(m=>({default:m.FinalYear})));
const FinalQuiz=lazyReload(()=>muatUjian().then(m=>({default:m.FinalQuiz})));
const FinalResult=lazyReload(()=>muatUjian().then(m=>({default:m.FinalResult})));
const UnlimitedFinal=lazyReload(()=>muatUjian().then(m=>({default:m.UnlimitedFinal})));
const GlossaryPage=lazyReload(()=>import('./GlossaryPage.jsx').then(m=>({default:m.GlossaryPage})));
const GlossaryDetail=lazyReload(()=>import('./GlossaryPage.jsx').then(m=>({default:m.GlossaryDetail})));
const FriendsPage=lazyReload(()=>import('./Social.jsx').then(m=>({default:m.FriendsPage})));
const LeaderboardPage=lazyReload(()=>import('./Social.jsx').then(m=>({default:m.LeaderboardPage})));
const AchievementsPage=lazyReload(()=>import('./Social.jsx').then(m=>({default:m.AchievementsPage})));
const OnboardingWizard=lazyReload(()=>import('./Social.jsx').then(m=>({default:m.OnboardingWizard})));
const Profile=lazyReload(()=>import('./Profil.jsx').then(m=>({default:m.Profile})));
const UbahProfil=lazyReload(()=>import('./Profil.jsx').then(m=>({default:m.UbahProfil})));
const ThemePage=lazyReload(()=>import('./Social.jsx').then(m=>({default:m.ThemePage})));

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
  const {status,refresh}=useAuth();
  const loc=useLocation();
  if(status==='loading')return <main className="page"><Memuat/></main>;
  if(status==='gagal')return <main className="page"><GagalMuat onUlang={refresh}/></main>;
  if(status!=='authenticated')return <Navigate to={`/login?next=${encodeURIComponent(loc.pathname+loc.search)}`} replace/>;
  return <Outlet/>;
}

/* Landing — halaman terbuka satu-satunya selain /login. Karena mode tamu dihapus,
   ini pintu masuk; harus jelas dalam 5 detik apa isinya dan kenapa perlu email. */
const RUMAH_CONTOH=sections.map(s=>({id:s.id,titleJa:s.titleJa,levelCount:s.levelCount,selesai:0}));
function Landing(){
  const {status}=useAuth();const skin=useSkin(),kini=useBahasa();
  const [pilih,setPilih]=useState(1);
  if(status==='authenticated')return <Navigate to="/belajar" replace/>;
  return <main className="depan">
    <div className="depanTeks"><p className="depanMerek">Kenshi Kaigo</p>
      <h1>{Tj('Belajar ujian {ujian} pakai bahasa Indonesia',{ujian:<span lang="ja">介護福祉士</span>})}</h1>
      <p>{T('Ada 152 level dan soal ujian asli tahun 2021 sampai 2026, lengkap dengan furigana, terjemahan, dan suara. Semuanya gratis.')}</p>
      <Link className="primary big tap" to="/login">{T('Masuk')} <ChevronRight/></Link>
      <p className="teksKecil">{T('Tidak perlu password. Masuk dengan Google atau lewat tautan di email.')}</p>
      <div className="segmen depanBahasa" role="group" aria-label={T('Bahasa aplikasi')}>{BAHASA.map(([k,l])=><button key={k} type="button" lang={k} className={kini===k?'on':''} aria-pressed={kini===k} onClick={()=>setBahasa(k)}>{l}</button>)}</div></div>
    <div className="depanRumah"><Rumah isi={RUMAH_CONTOH} kini={1} pilih={pilih} onPilih={id=>{sfx('lampu');setPilih(id)}} skin={skin} mood="happy" contoh/></div>
  </main>;
}

const Pagar=({children})=><Jaring alamat={useLocation().pathname}>{children}</Jaring>;

function AppShell(){
  useBahasa(); // ganti bahasa = gambar ulang semua layar, tanpa memuat ulang halaman
  return <BrowserRouter><ThemeApply/><Shell><Pagar><Suspense fallback={<main className="page"><Memuat/></main>}><Routes>
    <Route path="/" element={<Landing/>}/>
    <Route path="/login" element={<Login/>}/>
    <Route path="/privasi" element={<Privasi/>}/>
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
      <Route path="/profile/ubah" element={<UbahProfil/>}/>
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
  </Routes></Suspense></Pagar></Shell></BrowserRouter>;
}

function App(){
  return <ToastProvider><AuthProvider><ProgressProvider><AppShell/></ProgressProvider></AuthProvider></ToastProvider>;
}

createRoot(document.getElementById('root')).render(<App/>);
