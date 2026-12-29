import React,{useEffect,useRef,useState} from 'react';
import {Navigate,Link,useLocation} from 'react-router-dom';
import {ChevronRight,Search,UserPlus,Check,X,Ellipsis} from 'lucide-react';
import {IkonTeman,IkonPodium,IkonMedali,IkonBuku,IkonUjian,IkonKamus,IkonXp,IkonRumah,IkonLampu,IkonHari,IkonProfil} from './Ikon.jsx';
import {useAuth} from './context/AuthContext.jsx';
import {sfx} from './lib/sfx.js';
import {bicara} from './lib/suara.js';
import {Atas,Memuat,GagalMuat,Lembar} from './Kerangka.jsx';
import Maskot from './Maskot.jsx';
import {T,Tj,kata,tanggal,capaian} from './lib/bahasa.js';
import {GENDERS,CHARACTERS,PICKABLE_CHARS,GENDER_PAIRS,applyCharTheme,charThemeOf,useDarkMode,skinOf,MaskotAktif,CATEGORY_META,FRAME_META,HANDLE_RE,patchProfile,friendsAction,Avatar,useAchToast,useMuat} from './lib/social.jsx';

/* ============================================================================
   KOMPONEN SOSIAL — onboarding, teman, papan peringkat, achievement, editor profil.
   Semua data dari API baru (api/profile.mjs, friends.mjs, leaderboard.mjs,
   achievements.mjs). Tamu (belum login) diarahkan ke /login.
   ========================================================================== */

/* Kode galat dari server jadi kalimat yang bisa dimengerti. Yang tidak dikenal jatuh ke `lain`. */
const pesanGalat=(r,lain)=>({
  handle_taken:T('Username ini sudah dipakai orang lain.'),
  handle_reserved:T('Username ini tidak bisa dipakai. Coba yang lain.'),
  handle_cooldown:T('Username bisa diganti lagi mulai {tgl}.',{tgl:r.data?.retryAt?tanggal(r.data.retryAt):''}),
  rate_limited:T('Terlalu cepat. Tunggu sebentar, lalu coba lagi.'),
  user_not_found:T('Username itu tidak ditemukan.'),
  already_friends:T('Kalian sudah berteman.'),
  already_requested:T('Permintaannya sudah terkirim.'),
  character_locked:T('Teman belajar ini belum bisa dipilih.'),
}[r.data?.error]||lain||T('Gagal disimpan. Coba lagi.'));

/* Tiga halaman sosial berbagi satu baris tab di atas, jadi pindahnya cukup satu ketukan. */
const TAB=[['/friends',IkonTeman,kata('Teman')],['/leaderboard',IkonPodium,kata('Peringkat')],['/achievements',IkonMedali,kata('Pencapaian')]];
const TabSosial=()=>{const {pathname}=useLocation();return <nav className="tabSosial" aria-label={T('Sosial')}>{TAB.map(([to,gambar,l])=>{const Ikon=gambar;return <Link key={to} to={to} className="tap" aria-current={pathname===to?'page':undefined}><Ikon size={23}/><span>{T(l)}</span></Link>})}</nav>};

/* ---------- Onboarding: gender+karakter → handle (doc 49: karakter menentukan tema) ---------- */
export function OnboardingWizard({onDone}){
  const {user,refresh,isAuthenticated} = useAuth();
  const toast = useAchToast();
  const step = user?.onboardedStep === 'handle' ? 'handle' : 'gender';
  const [gender,setGender] = useState(user?.gender || null);
  const [charId,setCharId] = useState(user?.characterId || 'momo');
  const [handle,setHandle] = useState(user?.handle || '');
  const [saving,setSaving] = useState(false);
  const [error,setError] = useState('');
  // Guard SETELAH semua hook — hook order harus konsisten antar render.
  if(!isAuthenticated) return <Navigate to="/login" replace/>;
  /* Onboarding SELESAI -> keluar dari wizard. Tanpa baris ini rute /onboarding
     memutar balik ke Langkah 1: `step` diturunkan dari onboardedStep, dan begitu
     nilainya 'done' ia tidak lagi cocok 'handle' sehingga jatuh ke 'gender'. Dulu
     jalan keluarnya cuma prop onDone, tetapi rute /onboarding di main.jsx merender
     wizard TANPA prop itu — jadi user yang menyimpan handle langsung terlempar ke
     layar pertama lagi dan tidak pernah bisa masuk aplikasi. */
  if(user?.onboardedStep==='done') return <Navigate to="/belajar" replace/>;

  // Pilih gender → tampilkan pasangan awal gender itu; karakter default ikut.
  const pickGender = (g)=>{
    setGender(g.value);
    if(!GENDER_PAIRS[g.value]?.includes(charId)) setCharId(g.value==='male'?'sora':'momo');
  };
  const pickChar = (id)=>{
    setCharId(id);
    sfx('pick',skinOf(id)); bicara('halo',{skin:skinOf(id),tunda:380});
    applyCharTheme(id); // skin + palet tema ganti instan bahkan sebelum disimpan
  };

  const submitIdentity = async ()=>{
    if(!gender) return setError(T('Pilih salah satu dulu.'));
    setSaving(true); setError('');
    // theme ikut dikirim segandeng characterId (charThemeOf) — pemetaan karakter→tema
    // memang tanggung jawab client, lihat komentar gender di api/profile.mjs.
    const r = await patchProfile({gender,characterId:charId,theme:charThemeOf(charId),onboardedStep:'handle'});
    setSaving(false);
    if(!r.ok) return setError(pesanGalat(r));
    toast(r.data.newAchievements);
    await refresh();
  };

  const submitHandle = async ()=>{
    const h = handle.trim().toLowerCase();
    if(!HANDLE_RE.test(h)) return setError(T('Pakai 4 sampai 14 huruf kecil, angka, atau garis bawah (_).'));
    setSaving(true); setError('');
    const r = await patchProfile({handle:h,onboardedStep:'done'});
    setSaving(false);
    if(!r.ok) return setError(pesanGalat(r));
    toast(r.data.newAchievements);
    await refresh();
    onDone?.();
  };

  const skipHandle = async ()=>{
    setSaving(true);
    const r = await patchProfile({onboardedStep:'done'});
    setSaving(false);
    if(!r.ok) return setError(pesanGalat(r));
    await refresh();
    onDone?.();
  };

  if(step==='handle') return <main className="kenalan">
    <p className="kamarNomor">{T('Langkah {n} dari 2',{n:2})}</p>
    <h1>{T('Buat username')}</h1>
    <form onSubmit={e=>{e.preventDefault();submitHandle();}}>
      <label className="isian"><span>{T('Username')}</span><input value={handle} onChange={e=>setHandle(e.target.value.toLowerCase())} placeholder="kenshi_satu" maxLength={14} autoFocus autoCapitalize="none"/></label>
      <p className="teksKecil">{T('Temanmu bisa menemukan kamu lewat username ini. Pakai 4 sampai 14 huruf kecil, angka, atau garis bawah (_). Bisa diganti seminggu sekali.')}</p>
      {error&&<p className="galat" role="alert">{error}</p>}
      <div className="tombolBaris"><button className="primary big tap" disabled={saving}>{saving?T('Menyimpan…'):T('Simpan dan mulai')} <ChevronRight/></button>
      <button type="button" className="secondary big tap" onClick={skipHandle} disabled={saving}>{T('Nanti saja')}</button></div>
    </form>
  </main>;

  return <main className="kenalan">
    <p className="kamarNomor">{T('Langkah {n} dari 2',{n:1})}</p>
    <h1>{T('Kenalan dulu')}</h1>
    {!gender&&<div className="kenalanTiga"><Maskot skin="yuki"/><Maskot skin="momo" mood="happy"/><Maskot skin="luna"/></div>}
    <p className="muted">{T('Kamu cewek atau cowok? Jawabanmu menentukan teman belajar yang bisa dipilih di awal.')}</p>
    <div className="kenalanSiapa" role="group" aria-label={T('Kamu')}>{GENDERS.map(g=><button key={g.value} type="button" className={gender===g.value?'on':''} aria-pressed={gender===g.value} onClick={()=>pickGender(g)}>{T(g.label)}</button>)}</div>
    {gender&&<><h2>{T('Mau belajar ditemani siapa?')}</h2>
      <div className="temanPilih" data-sfx="own">{(GENDER_PAIRS[gender]||['momo']).map(id=><Teman key={id} id={id} on={charId===id} onClick={()=>pickChar(id)}/>)}</div></>}
    {error&&<p className="galat" role="alert">{error}</p>}
    <button type="button" className="primary big tap" onClick={submitIdentity} disabled={saving||!gender}>{saving?T('Menyimpan…'):T('Lanjut')} <ChevronRight/></button>
  </main>;
}

/* Satu karakter yang bisa dipilih: berdiri di lantai temanya sendiri. Dipakai onboarding & /tema.
   Menambah karakter baru cukup lewat PICKABLE_CHARS dan RIG di Maskot.jsx, barisnya ikut tumbuh. */
function Teman({id,on,disabled,ket,onClick}){
  const c=CHARACTERS[id],skin=skinOf(id);
  return <button type="button" className={`teman teman-${skin} tap ${on?'on':''}`} aria-pressed={on} disabled={disabled} onClick={onClick}>
    <span className="temanLantai"><Maskot key={on?'on':'off'} skin={skin} mood={on?'happy':'idle'} still={disabled}/></span>
    <b>{c.name}</b><small>{T(ket||c.desc)}</small></button>;
}
export const Sakelar=({judul,isi,on,onClick})=><button type="button" className="sakelar tap" role="switch" aria-checked={on} onClick={onClick}><span><b>{judul}</b><small>{isi}</small></span><span className="sakelarTuas" aria-hidden="true"><i/></span></button>;

/* ---------- Editor profil (dipakai halaman Profile saat login) ---------- */
export function ProfileEditor(){
  const {refresh} = useAuth();
  const toast = useAchToast();
  const {data,gagal,muat,setData} = useMuat('/api/profile');
  const [displayName,setDisplayName] = useState('');
  const [handle,setHandle] = useState('');
  const [busy,setBusy] = useState(false);
  const [msg,setMsg] = useState(''),[beres,setBeres] = useState(false);

  // Kolom diisi sekali waktu data pertama datang, supaya ketikan tidak tertimpa sesudah menyimpan.
  const ada = Boolean(data);
  useEffect(()=>{if(ada){setDisplayName(data.profile.displayName || '');setHandle(data.profile.handle || '')}},[ada]);
  if(!data) return gagal?<GagalMuat onUlang={muat}/>:<Memuat/>;
  const p = data.profile;

  const save = async (fields)=>{
    setBusy(true); setMsg(''); setBeres(false);
    const r = await patchProfile(fields);
    setBusy(false);
    if(!r.ok){
      return setMsg(pesanGalat(r));
    }
    toast(r.data.newAchievements);
    setData(d=>({...d,profile:r.data.profile,handleCooldownEndsAt:r.data.handleCooldownEndsAt}));
    if(fields.theme || fields.avatarKey || fields.handle || fields.characterId) await refresh(); // tema/karakter langsung kepakai app
    setMsg(T('Tersimpan.'));setBeres(true);
  };

  const cooldownActive = p.handle && data.handleCooldownEndsAt && Date.now() < new Date(data.handleCooldownEndsAt).getTime();

  const tglKunci=cooldownActive?tanggal(data.handleCooldownEndsAt):'';
  return <section className="ubahProfil">
    <form className="ubahBaris" onSubmit={e=>{e.preventDefault();save({displayName:displayName.trim()})}}><label className="isian"><span>{T('Nama')}</span><input value={displayName} onChange={e=>setDisplayName(e.target.value)} maxLength={24}/></label>
      <button className="secondary tap" disabled={busy||!displayName.trim()||displayName.trim()===p.displayName}>{T('Simpan')}</button></form>
    <form className="ubahBaris" onSubmit={e=>{e.preventDefault();save({handle:handle.trim()})}}><label className="isian"><span>{T('Username')}</span><input value={handle} onChange={e=>setHandle(e.target.value.toLowerCase())} maxLength={14} autoCapitalize="none" disabled={cooldownActive}/></label>
      <button className="secondary tap" disabled={busy||cooldownActive||!handle.trim()||handle.trim()===(p.handle||'')}>{T('Simpan')}</button></form>
    {cooldownActive&&<p className="teksKecil">{T('Username bisa diganti lagi mulai {tgl}.',{tgl:tglKunci})}</p>}
    <div data-sfx="own"><Sakelar judul={T('Ikut peringkat umum')} isi={T('Kalau dimatikan, cuma temanmu yang bisa melihat peringkatmu.')} on={p.visibility==='public'} onClick={()=>{if(busy)return;const v=p.visibility==='public'?'private':'public';sfx(v==='public'?'on':'off');save({visibility:v})}}/></div>
    {msg&&<p className={beres?'berhasil':'galat'} role="status">{msg}</p>}
  </section>;
}

/* ---------- Halaman Tema (rute /tema) ----------
   Rumah tetap untuk pemilihan karakter beserta paletnya, dipisah dari editor profil
   dan dari sudut kiri-bawah sidebar. Alasannya bukan kerapian semata: daftar karakter
   akan bertambah, dan grid yang tumbuh butuh halaman penuh — bukan sela 200px di
   bawah sakelar mode gelap. Mode gelap ikut ke sini karena satu pertanyaan yang sama:
   "aplikasi ini kelihatan seperti apa buat saya". */
export function ThemePage(){
  const {user,refresh,isAuthenticated} = useAuth();
  const toast = useAchToast();
  const [dark,setDark] = useDarkMode();
  const [busy,setBusy] = useState(false);
  const [msg,setMsg] = useState('');
  const [lokal,setLokal] = useState(null); // karakter pilihan optimistis
  if(!isAuthenticated) return <Navigate to="/login" replace/>;
  const aktif = lokal ?? (user?.characterId || 'momo');
  const terbuka = user?.charactersUnlocked || ['momo'];
  const pilih = async (id)=>{
    if(id===aktif) return;
    sfx('pick',skinOf(id)); bicara('halo',{skin:skinOf(id),tunda:380});
    setLokal(id); applyCharTheme(id); setBusy(true); setMsg('');
    const r = await patchProfile({characterId:id, theme:charThemeOf(id)});
    setBusy(false);
    if(!r.ok){ setLokal(null); applyCharTheme(user?.characterId||'momo'); return setMsg(pesanGalat(r)); }
    toast(r.data.newAchievements);
    await refresh();
  };
  return <main className="page temaPage"><Atas ke="/profile" label={T('Profil')}/>
    <h1>{T('Tema')}</h1>
    <p className="muted">{T('Pilih teman belajarmu. Warna dan suara aplikasi ikut berubah.')}</p>
    <div className="temanPilih" data-sfx="own">{PICKABLE_CHARS.map(id=><Teman key={id} id={id} on={aktif===id} disabled={!terbuka.includes(id)||busy&&aktif!==id} ket={terbuka.includes(id)?undefined:kata('Selesaikan 5 level dulu untuk membukanya')} onClick={()=>pilih(id)}/>)}</div>
    {msg&&<p className="galat" role="alert">{msg}</p>}
    <div className="daftar" data-sfx="own">
      <Sakelar judul={T('Mode gelap')} isi={T('Latar jadi gelap, enak dipakai malam hari.')} on={dark} onClick={()=>{sfx(dark?'off':'on');setDark(!dark)}}/>
    </div>
  </main>;
}

/* ---------- Halaman teman ---------- */
export function FriendsPage(){
  const {status} = useAuth();
  const toast = useAchToast();
  const {data,gagal,muat:load} = useMuat('/api/friends');
  const [tab,setTab] = useState('friends'),[tanya,setTanya] = useState(null),[menu,setMenu]=useState(null); // tanya={u,aksi} sebelum hapus/blokir
  const [q,setQ] = useState('');
  const [result,setResult] = useState(undefined); // undefined=belum cari, null=tak ditemukan
  const [busy,setBusy] = useState(false),[galat,setGalat] = useState(''),nomorCari = useRef(0);

  if(status!=='authenticated') return <Navigate to="/login" replace/>;

  const act = async (action,handle,after)=>{
    setBusy(true); setGalat('');
    const r = await friendsAction(action,handle);
    setBusy(false);
    if(r.ok){
      toast(r.data.newAchievements);
      await load();
      if(document.activeElement===document.body) document.getElementById('isi')?.focus({preventScroll:true}); // tombolnya ikut hilang bersama barisnya
      if(after==='clearSearch') setResult(undefined);
      else if(after==='refreshSearch') search(handle);
    } else setGalat(pesanGalat(r,T('Gagal. Coba lagi.')));
  };

  const search = async (val)=>{
    const h = String(val ?? q).trim().toLowerCase();
    if(!h) return;
    setGalat('');
    const n = ++nomorCari.current; // jawaban pencarian lama yang telat datang diabaikan
    try{
      const r = await fetch(`/api/friends?q=${encodeURIComponent(h)}`,{credentials:'same-origin'});
      if(!r.ok) throw new Error(r.status);
      const d = await r.json();
      if(n===nomorCari.current) setResult(d.result); // null kalau tidak ditemukan
    }catch{if(n===nomorCari.current)setGalat(T('Pencarian gagal. Cek internetmu, lalu coba lagi.'))}
  };

  if(!data) return <main className="page"><Atas/><TabSosial/><h1>{T('Teman')}</h1>{gagal?<GagalMuat onUlang={load}/>:<Memuat/>}</main>;

  const list = tab==='friends' ? data.friends : tab==='incoming' ? data.incoming : data.outgoing;

  return <main className="page"><Atas/><TabSosial/>
    <h1>{T('Teman')}</h1>
    <form className="cariTeman" onSubmit={e=>{e.preventDefault();search()}}><label className="isian"><span>{T('Cari username teman')}</span><input value={q} onChange={e=>setQ(e.target.value)} placeholder="kenshi_satu" autoCapitalize="none"/></label><button className="primary tap"><Search/> {T('Cari')}</button></form>
    {result!==undefined&&<div className="daftar" aria-live="polite">{result===null?<p className="kosongBaris">{T('Username itu tidak ditemukan. Cek lagi tulisannya.')}</p>
      :<Orang u={result} ket={result.totalXp===undefined?`@${result.handle}`:`@${result.handle}, ${result.totalXp} XP`}>{result.relationship==='none'?<button className="primary tap" onClick={()=>act('request',result.handle,'refreshSearch')} disabled={busy}><UserPlus/> {T('Tambah')}</button>
        :result.relationship==='incoming'?<button className="primary tap" onClick={()=>act('accept',result.handle,'refreshSearch')} disabled={busy}><Check/> {T('Terima')}</button>
        :result.relationship==='outgoing'?<button className="secondary tap" onClick={()=>act('cancel',result.handle,'refreshSearch')} disabled={busy}>{T('Batalkan')}</button>
        :result.relationship==='friend'?<button className="secondary tap" onClick={()=>setTanya({u:result,aksi:'remove',lalu:'refreshSearch'})} disabled={busy}>{T('Hapus')}</button>
        :result.relationship==='blocked'?<button className="secondary tap" onClick={()=>act('unblock',result.handle,'refreshSearch')} disabled={busy}>{T('Buka blokir')}</button>
        :<span className="muted">{T('Ini kamu')}</span>}</Orang>}</div>}
    {galat&&<p className="galat" role="alert">{galat}</p>}
    <div className="segmen" role="group" aria-label={T('Daftar teman')}>
      <button type="button" className={tab==='friends'?'on':''} aria-pressed={tab==='friends'} onClick={()=>setTab('friends')}>{T('Teman')}<em>{data.friends.length}</em></button>
      <button type="button" className={tab==='incoming'?'on':''} aria-pressed={tab==='incoming'} onClick={()=>setTab('incoming')}>{T('Permintaan')}<em>{data.incoming.length}</em></button>
      <button type="button" className={tab==='outgoing'?'on':''} aria-pressed={tab==='outgoing'} onClick={()=>setTab('outgoing')}>{T('Terkirim')}<em>{data.outgoing.length}</em></button>
    </div>
    {list.length===0?<Kosong>{tab==='friends'?T('Kamu belum punya teman di sini. Tanya username temanmu, lalu cari di atas.'):tab==='incoming'?T('Belum ada yang mengajak berteman.'):T('Tidak ada permintaan yang menunggu jawaban.')}</Kosong>
      :<div className="daftar">{list.map(u=><Orang key={u.handle} u={u} ket={u.totalXp===undefined?`@${u.handle}`:T('@{h}, {xp} XP, {n} hari beruntun',{h:u.handle,xp:u.totalXp,n:u.streak})}>
        {tab==='incoming'&&<><button className="primary tap" onClick={()=>act('accept',u.handle)} disabled={busy}><Check/> {T('Terima')}</button><button className="secondary tap" onClick={()=>act('decline',u.handle)} disabled={busy} aria-label={T('Tolak {nama}',{nama:u.displayName})}><X/></button></>}
        {tab==='outgoing'&&<button className="secondary tap" onClick={()=>act('cancel',u.handle)} disabled={busy}>{T('Batalkan')}</button>}
        {tab==='friends'&&<button className="orangMenu tap" aria-haspopup="dialog" aria-label={`${u.displayName}, ${T('Hapus')}, ${T('Blokir')}`} onClick={()=>setMenu(u)} disabled={busy}><Ellipsis size={24} strokeWidth={3}/></button>}
      </Orang>)}</div>}
    {menu&&<Lembar onClose={()=>setMenu(null)} label={menu.displayName} className="tanya"><h2>{menu.displayName}</h2><div className="tombolBaris"><button type="button" className="secondary tap" onClick={()=>{setTanya({u:menu,aksi:'remove'});setMenu(null)}}>{T('Hapus')}</button><button type="button" className="secondary tap" onClick={()=>{setTanya({u:menu,aksi:'block'});setMenu(null)}}>{T('Blokir')}</button></div></Lembar>}
    {tanya&&<Lembar onClose={()=>setTanya(null)} label={tanya.aksi==='block'?T('Blokir {nama}?',{nama:tanya.u.displayName}):T('Hapus {nama} dari daftar teman?',{nama:tanya.u.displayName})} className="tanya"><h2>{tanya.aksi==='block'?T('Blokir {nama}?',{nama:tanya.u.displayName}):T('Hapus {nama} dari daftar teman?',{nama:tanya.u.displayName})}</h2><p className="muted">{tanya.aksi==='block'?T('Kalian tidak berteman lagi dan dia tidak bisa mengajakmu berteman. Untuk membuka blokirnya, cari username-nya di halaman ini.'):T('Nanti kalian masih bisa berteman lagi.')}</p><div className="tombolBaris"><button type="button" className="secondary tap" onClick={()=>setTanya(null)}>{T('Batal')}</button><button type="button" className="primary tap" disabled={busy} onClick={()=>{const {u,aksi,lalu}=tanya;setTanya(null);act(aksi,u.handle,lalu)}}>{tanya.aksi==='block'?T('Blokir'):T('Hapus')}</button></div></Lembar>}
  </main>;
}
/* Baris pecah di antara keterangan (sesudah koma), bukan di tengah "1240 XP". */
const utuh=t=>String(t).split(', ').map(x=>x.replace(/ /g,'\u00a0')).join(', ');
function Orang({u,ket,children}){return <div className="orang"><Avatar characterId={u.characterId} frame={u.avatarFrame} size={48}/><div className="orangTeks"><b>{u.displayName}</b><small>{utuh(ket)}</small></div><div className="orangAksi">{children}</div></div>}
function Kosong({children}){return <div className="kosong"><MaskotAktif sapa/><p>{children}</p></div>}

/* ---------- Papan peringkat mingguan ---------- */
export function LeaderboardPage(){
  const {status,user} = useAuth();
  const toast = useAchToast();
  const [tab,setTab] = useState('friends');
  const {data,gagal,muat} = useMuat(`/api/leaderboard?scope=${tab}`);
  useEffect(()=>{if(tab==='global'&&data)toast(data.newAchievements)},[data]);

  if(status!=='authenticated') return <Navigate to="/login" replace/>;

  const ganti=t=>{if(t===tab)return;setTab(t)};
  return <main className="page"><Atas/><TabSosial/>
    <h1>{T('Peringkat minggu ini')}</h1>
    <p className="muted">{T('Diurutkan dari XP yang terkumpul sejak hari Senin (waktu Jepang).')}</p>
    <div className="segmen" role="group" aria-label={T('Peringkat')}><button type="button" className={tab==='friends'?'on':''} aria-pressed={tab==='friends'} onClick={()=>ganti('friends')}>{T('Teman')}</button><button type="button" className={tab==='global'?'on':''} aria-pressed={tab==='global'} onClick={()=>ganti('global')}>{T('Umum')}</button></div>
    {!data?gagal?<GagalMuat onUlang={muat}/>:<Memuat/>:data.rows.length===0?<Kosong>{tab==='friends'?T('Masih kosong. Tambah teman dulu supaya bisa saling lihat peringkat.'):T('Belum ada yang dapat XP minggu ini.')}</Kosong>
      :<ol className="daftar peringkat">{data.rows.map(r=><li className={`orang ${r.isMe?'orangAku':''}`} key={r.handle}><b className={`juara juara${r.rank}`}>{r.rank}</b><Avatar characterId={r.characterId} frame={r.avatarFrame} size={44}/><div className="orangTeks"><b>{r.isMe?T('{nama} (kamu)',{nama:r.displayName}):r.displayName}</b><small>{r.streak>0?T('{n} hari beruntun',{n:r.streak}):`@${r.handle}`}{r.isMe&&data.me?.delta>0?T(', naik {n} peringkat',{n:data.me.delta}):r.isMe&&data.me?.delta<0?T(', turun {n} peringkat',{n:-data.me.delta}):''}</small></div><b className="orangXp">{r.weeklyXp} XP</b></li>)}</ol>}
    {tab==='global'&&data?.me&&!data.rows.some(r=>r.isMe)&&<div className="posisiku"><Avatar characterId={user?.characterId} frame={user?.avatarFrame} size={44}/><div className="orangTeks"><b>{data.me.rank===null?T('Kamu belum dapat XP minggu ini'):T('Kamu di peringkat {n}',{n:data.me.rank})}</b><small>{T('{n} XP minggu ini',{n:data.me.weeklyXp})}{data.me.delta>0?T(', naik {n} peringkat',{n:data.me.delta}):data.me.delta<0?T(', turun {n} peringkat',{n:-data.me.delta}):''}</small></div></div>}
    {tab==='global'&&data&&data.me===null&&<p className="teksKecil">{Tj('Mau ikut peringkat ini? Isi username dan nyalakan “Ikut peringkat umum” di {tautan}.',{tautan:<Link to="/profile/ubah">{T('Nama dan username')}</Link>})}</p>}
  </main>;
}

const IKON_CAPAIAN={'section-1':IkonRumah,'all-152':IkonRumah,'perfect-score':IkonMedali,'early-bird':IkonLampu,'night-owl':IkonLampu,'exam-pass':IkonMedali,'exam-gold':IkonMedali,'perfect-part':IkonMedali,'exam-all-years':IkonHari,'handle-set':IkonProfil,'profile-setup':IkonProfil,'avatar-pick':IkonProfil,'lb-appear':IkonPodium,'theme-switch':IkonLampu};
const IKON_KATEGORI={learning:IkonBuku,exam:IkonUjian,social:IkonTeman,glossary:IkonKamus,meta:IkonXp};
/* ---------- Halaman achievement + bingkai avatar ---------- */
export function AchievementsPage(){
  const {status,user} = useAuth();
  const {data,gagal,muat} = useMuat('/api/achievements');

  if(status!=='authenticated') return <Navigate to="/login" replace/>;
  if(!data) return <main className="page"><Atas/><TabSosial/><h1>{T('Pencapaian')}</h1>{gagal?<GagalMuat onUlang={muat}/>:<Memuat/>}</main>;

  const groups = Object.entries(CATEGORY_META).map(([cat,meta])=>({cat,meta,items:data.achievements.filter(a=>a.category===cat)})).filter(g=>g.items.length);

  const berikut=data.frameTiers.find(t=>data.unlockedCount<t.min);
  return <main className="page"><Atas/><TabSosial/>
    <div className="pencapaianKepala"><Avatar characterId={user?.characterId} frame={data.currentFrame} size={92}/><div><h1>{T('Pencapaian')}</h1><p>{T('Kamu sudah dapat {a} dari {n}. Bingkai fotomu sekarang {bingkai}.',{a:data.unlockedCount,n:data.achievements.length,bingkai:T(FRAME_META[data.currentFrame]?.label||'polos')})}</p>
      {berikut&&<p className="muted">{T('Kurang {n} lagi untuk dapat bingkai {bingkai}.',{n:berikut.min-data.unlockedCount,bingkai:T(FRAME_META[berikut.frame]?.label||'')})}</p>}</div></div>
    {groups.map(g=>{const Ikon=IKON_KATEGORI[g.cat]||IkonXp;return <section key={g.cat} className="pencapaianGrup"><h2>{T(g.meta.label)} <small>{g.items.filter(a=>a.unlocked).length}/{g.items.length}</small></h2>
      <ul className="daftar pencapaianDaftar">{g.items.map(a=>{const Gambar=IKON_CAPAIAN[a.id]||Ikon;return <li key={a.id} className={a.unlocked?'terbuka':''}><span className="medali">{/\d+$/.test(a.id)&&a.id!=='section-1'?<b className={/\d{4}$/.test(a.id)?'empatAngka':undefined}>{a.id.match(/\d+$/)[0]}</b>:<Gambar size={26}/>}</span><div><b>{capaian(a)[0]}</b><small>{capaian(a)[1]}</small></div>{a.unlocked?<Check size={20} aria-label={T('Sudah dapat')}/>:<span className="sr-only">{T('Belum dapat')}</span>}</li>})}</ul></section>})}
    <p className="teksKecil">{T('Pencapaian tidak menambah XP.')}</p>
  </main>;
}
