import React,{useEffect,useState} from 'react';
import {Navigate,Link} from 'react-router-dom';
import {ChevronRight,Search,UserPlus,Check,X,BookOpenText,NotebookPen,Users,Star,Library} from 'lucide-react';
import {useAuth} from './context/AuthContext.jsx';
import {sfx} from './lib/sfx.js';
import {bicara} from './lib/suara.js';
import {Atas,Memuat} from './Kerangka.jsx';
import Maskot from './Maskot.jsx';
import {GENDERS,CHARACTERS,PICKABLE_CHARS,GENDER_PAIRS,applyCharTheme,charThemeOf,useDarkMode,useSfxToggle,useSuaraToggle,skinOf,MaskotAktif,CATEGORY_META,FRAME_META,HANDLE_RE,patchProfile,friendsAction,Avatar,useAchToast} from './lib/social.jsx';

/* ============================================================================
   KOMPONEN SOSIAL — onboarding, teman, papan peringkat, achievement, editor profil.
   Semua data dari API baru (api/profile.mjs, friends.mjs, leaderboard.mjs,
   achievements.mjs). Tamu (belum login) diarahkan ke /login.
   ========================================================================== */

const REL_LABEL = {self:'Kamu',friend:'Teman',incoming:'Minta berteman',outgoing:'Menunggu',blocked:'Diblokir',none:'Belum berteman'};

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
    if(!gender) return setError('Pilih salah satu dulu ya.');
    setSaving(true); setError('');
    // theme ikut dikirim segandeng characterId (charThemeOf) — pemetaan karakter→tema
    // memang tanggung jawab client, lihat komentar gender di api/profile.mjs.
    const r = await patchProfile({gender,characterId:charId,theme:charThemeOf(charId),onboardedStep:'handle'});
    setSaving(false);
    if(!r.ok) return setError(r.data?.message || 'Gagal menyimpan. Coba lagi.');
    toast(r.data.newAchievements);
    await refresh();
  };

  const submitHandle = async ()=>{
    const h = handle.trim().toLowerCase();
    if(!HANDLE_RE.test(h)) return setError('Handle: 4-14 karakter, huruf kecil, angka, atau underscore.');
    setSaving(true); setError('');
    const r = await patchProfile({handle:h,onboardedStep:'done'});
    setSaving(false);
    if(!r.ok){
      if(r.data?.error==='handle_taken') return setError('Handle sudah dipakai orang lain.');
      if(r.data?.error==='handle_reserved') return setError('Handle ini dicadangkan sistem.');
      if(r.data?.error==='handle_cooldown') return setError('Handle baru bisa diganti 7 hari lagi.');
      return setError(r.data?.message || 'Gagal menyimpan.');
    }
    toast(r.data.newAchievements);
    await refresh();
    onDone?.();
  };

  const skipHandle = async ()=>{
    setSaving(true);
    const r = await patchProfile({onboardedStep:'done'});
    setSaving(false);
    if(r.ok) await refresh();
    onDone?.();
  };

  if(step==='handle') return <main className="kenalan">
    <p className="kamarNomor">Langkah 2 dari 2</p>
    <h1>Buat handle</h1>
    <form onSubmit={e=>{e.preventDefault();submitHandle();}}>
      <label className="isian"><span>Handle</span><input value={handle} onChange={e=>setHandle(e.target.value.toLowerCase())} placeholder="kenshi_satu" maxLength={14} autoFocus autoCapitalize="none"/></label>
      <p className="teksKecil">Teman mencari kamu lewat nama ini. 4 sampai 14 karakter, boleh huruf kecil, angka, dan garis bawah. Bisa diganti seminggu sekali.</p>
      {error&&<p className="galat" role="alert">{error}</p>}
      <div className="tombolBaris"><button className="primary big tap" disabled={saving}>{saving?'Menyimpan…':'Simpan dan mulai'} <ChevronRight/></button>
      <button type="button" className="secondary big tap" onClick={skipHandle} disabled={saving}>Nanti saja</button></div>
    </form>
  </main>;

  return <main className="kenalan">
    <p className="kamarNomor">Langkah 1 dari 2</p>
    <h1>Kenalan dulu</h1>
    {!gender&&<div className="kenalanTiga"><Maskot skin="yuki"/><Maskot skin="momo" mood="happy"/><Maskot skin="luna"/></div>}
    <p className="muted">Kamu siapa? Ini menentukan teman belajar yang bisa kamu pilih.</p>
    <div className="kenalanSiapa" role="group" aria-label="Kamu">{GENDERS.map(g=><button key={g.value} type="button" className={gender===g.value?'on':''} aria-pressed={gender===g.value} onClick={()=>pickGender(g)}>{g.label}</button>)}</div>
    {gender&&<><h2>Siapa yang menemani kamu belajar?</h2>
      <div className="temanPilih" data-sfx="own">{(GENDER_PAIRS[gender]||['momo']).map(id=><Teman key={id} id={id} on={charId===id} onClick={()=>pickChar(id)}/>)}</div></>}
    {error&&<p className="galat" role="alert">{error}</p>}
    <button type="button" className="primary big tap" onClick={submitIdentity} disabled={saving||!gender}>{saving?'Menyimpan…':'Lanjut'} <ChevronRight/></button>
  </main>;
}

/* Satu karakter yang bisa dipilih: berdiri di lantai temanya sendiri. Dipakai onboarding & /tema.
   Menambah karakter baru cukup lewat PICKABLE_CHARS dan RIG di Maskot.jsx, barisnya ikut tumbuh. */
function Teman({id,on,disabled,ket,onClick}){
  const c=CHARACTERS[id],skin=skinOf(id);
  return <button type="button" className={`teman teman-${skin} tap ${on?'on':''}`} aria-pressed={on} disabled={disabled} onClick={onClick}>
    <span className="temanLantai"><Maskot key={on?'on':'off'} skin={skin} mood={on?'happy':'idle'} still={disabled}/></span>
    <b>{c.name}</b><small>{c.species}. {ket||c.desc}</small></button>;
}
const Sakelar=({judul,isi,on,onClick})=><button type="button" className="sakelar tap" role="switch" aria-checked={on} onClick={onClick}><span><b>{judul}</b><small>{isi}</small></span><span className="sakelarTuas" aria-hidden="true"><i/></span></button>;

/* ---------- Editor profil (dipakai halaman Profile saat login) ---------- */
export function ProfileEditor(){
  const {refresh} = useAuth();
  const toast = useAchToast();
  const [data,setData] = useState(null);
  const [displayName,setDisplayName] = useState('');
  const [handle,setHandle] = useState('');
  const [busy,setBusy] = useState(false);
  const [msg,setMsg] = useState(''),[beres,setBeres] = useState(false);

  const load = async ()=>{
    try{
      const r = await fetch('/api/profile',{credentials:'same-origin'});
      if(!r.ok) return;
      const d = await r.json();
      setData(d);
      setDisplayName(d.profile.displayName || '');
      setHandle(d.profile.handle || '');
    }catch{}
  };
  useEffect(()=>{load()},[]);
  if(!data) return null;
  const p = data.profile;

  const save = async (fields,label)=>{
    setBusy(true); setMsg(''); setBeres(false);
    const r = await patchProfile(fields);
    setBusy(false);
    if(!r.ok){
      const map = {handle_taken:'Handle sudah dipakai orang lain.',handle_reserved:'Handle ini dicadangkan sistem.',handle_cooldown:`Handle baru bisa diganti lagi setelah ${new Date(r.data.retryAt).toLocaleDateString('id-ID')}.`};
      return setMsg(map[r.data?.error] || r.data?.message || 'Gagal menyimpan.');
    }
    toast(r.data.newAchievements);
    setData(d=>({...d,profile:r.data.profile,handleCooldownEndsAt:r.data.handleCooldownEndsAt}));
    if(fields.theme || fields.avatarKey || fields.handle || fields.characterId) await refresh(); // tema/karakter langsung kepakai app
    setMsg(`${label} tersimpan`);setBeres(true);
  };

  const cooldownActive = p.handle && data.handleCooldownEndsAt && Date.now() < new Date(data.handleCooldownEndsAt).getTime();

  const tglKunci=cooldownActive?new Date(data.handleCooldownEndsAt).toLocaleDateString('id-ID',{day:'numeric',month:'long',year:'numeric'}):'';
  return <section className="ubahProfil"><h2>Ubah profil</h2>
    <form className="ubahBaris" onSubmit={e=>{e.preventDefault();save({displayName:displayName.trim()},'Nama')}}><label className="isian"><span>Nama tampilan</span><input value={displayName} onChange={e=>setDisplayName(e.target.value)} maxLength={24}/></label>
      <button className="secondary tap" disabled={busy||!displayName.trim()||displayName.trim()===p.displayName}>Simpan</button></form>
    <form className="ubahBaris" onSubmit={e=>{e.preventDefault();save({handle:handle.trim()},'Handle')}}><label className="isian"><span>Handle</span><input value={handle} onChange={e=>setHandle(e.target.value.toLowerCase())} maxLength={14} autoCapitalize="none" disabled={cooldownActive}/></label>
      <button className="secondary tap" disabled={busy||cooldownActive||!handle.trim()||handle.trim()===(p.handle||'')}>Simpan</button></form>
    {cooldownActive&&<p className="teksKecil">Handle bisa diganti lagi setelah {tglKunci}.</p>}
    <div data-sfx="own"><Sakelar judul="Tampil di peringkat umum" isi="Kalau dimatikan, cuma teman yang bisa melihat posisimu." on={p.visibility==='public'} onClick={()=>{if(busy)return;const v=p.visibility==='public'?'private':'public';sfx(v==='public'?'on':'off');save({visibility:v},'Pilihan')}}/></div>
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
  const [efek,setEfek] = useSfxToggle();
  const [suara,setSuara] = useSuaraToggle();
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
    if(!r.ok){ setLokal(null); return setMsg(r.data?.message || 'Gagal menyimpan karakter.'); }
    toast(r.data.newAchievements);
    await refresh();
  };
  return <main className="page temaPage"><Atas/>
    <h1>Tema</h1>
    <p className="muted">Warna, bunyi, dan suara aplikasi ikut teman yang kamu pilih.</p>
    <div className="temanPilih" data-sfx="own">{PICKABLE_CHARS.map(id=><Teman key={id} id={id} on={aktif===id} disabled={!terbuka.includes(id)||busy&&aktif!==id} ket={terbuka.includes(id)?undefined:'Terbuka setelah 5 level selesai.'} onClick={()=>pilih(id)}/>)}</div>
    {msg&&<p className="galat" role="alert">{msg}</p>}
    <div className="daftar" data-sfx="own">
      <Sakelar judul="Mode gelap" isi="Malam hari di rumah perawatan." on={dark} onClick={()=>{sfx(dark?'off':'on');setDark(!dark)}}/>
      <Sakelar judul="Efek suara" isi="Bunyi lembut waktu menyentuh dan menjawab." on={efek} onClick={()=>{if(efek)sfx('off');setEfek(!efek)}}/>
      <Sakelar judul="Suara karakter" isi="Sapaan pendek dalam bahasa Jepang." on={suara} onClick={()=>{sfx(suara?'off':'on');setSuara(!suara)}}/>
    </div>
    <p className="teksKecil">Tiga pilihan di atas berlaku di perangkat ini saja. Suara karakter dan pembaca soal dibuat dengan VOICEVOX Nemo.</p>
  </main>;
}

/* ---------- Halaman teman ---------- */
export function FriendsPage(){
  const {status} = useAuth();
  const toast = useAchToast();
  const [data,setData] = useState(null);
  const [tab,setTab] = useState('friends');
  const [q,setQ] = useState('');
  const [result,setResult] = useState(undefined); // undefined=belum cari, null=tak ditemukan
  const [busy,setBusy] = useState(false);

  const load = async ()=>{
    try{
      const r = await fetch('/api/friends',{credentials:'same-origin'});
      if(r.ok) setData(await r.json());
    }catch{}
  };
  useEffect(()=>{load()},[]);
  if(status!=='authenticated') return <Navigate to="/login" replace/>;

  const act = async (action,handle,after)=>{
    setBusy(true);
    const r = await friendsAction(action,handle);
    setBusy(false);
    if(r.ok){
      toast(r.data.newAchievements);
      await load();
      if(after==='clearSearch') setResult(undefined);
      else if(after==='refreshSearch') search(handle);
    } else setResult(prev=>prev ? {...prev,_err:r.data?.message||'Gagal.'} : prev);
  };

  const search = async (val)=>{
    const h = String(val ?? q).trim().toLowerCase();
    if(!h) return;
    try{
      const r = await fetch(`/api/friends?q=${encodeURIComponent(h)}`,{credentials:'same-origin'});
      const d = await r.json();
      setResult(d.result); // null kalau tidak ditemukan
    }catch{}
  };

  if(!data) return <main className="page"><Atas/><Memuat/></main>;

  const list = tab==='friends' ? data.friends : tab==='incoming' ? data.incoming : data.outgoing;

  return <main className="page"><Atas/>
    <h1>Teman</h1>
    <form className="cariTeman" onSubmit={e=>{e.preventDefault();search()}}><label className="isian"><span>Cari lewat handle</span><input value={q} onChange={e=>setQ(e.target.value)} placeholder="kenshi_satu" autoCapitalize="none"/></label><button className="primary tap"><Search/> Cari</button></form>
    {result!==undefined&&<div className="daftar" aria-live="polite">{result===null?<p className="kosongBaris">Tidak ada handle itu. Cek lagi ejaannya.</p>
      :<Orang u={result} ket={`@${result.handle}, ${result.totalXp} XP`} galat={result._err}>{result.relationship==='none'?<button className="primary tap" onClick={()=>act('request',result.handle,'refreshSearch')} disabled={busy}><UserPlus/> Tambah</button>
        :result.relationship==='incoming'?<button className="primary tap" onClick={()=>act('accept',result.handle,'refreshSearch')} disabled={busy}><Check/> Terima</button>
        :result.relationship==='outgoing'?<button className="secondary tap" onClick={()=>act('cancel',result.handle,'refreshSearch')} disabled={busy}>Batalkan</button>
        :result.relationship==='friend'?<button className="secondary tap" onClick={()=>act('remove',result.handle,'refreshSearch')} disabled={busy}>Hapus</button>
        :result.relationship==='blocked'?<button className="secondary tap" onClick={()=>act('unblock',result.handle,'refreshSearch')} disabled={busy}>Buka blokir</button>
        :<span className="muted">{REL_LABEL[result.relationship]}</span>}</Orang>}</div>}
    <div className="segmen" role="group" aria-label="Daftar">
      <button type="button" className={tab==='friends'?'on':''} aria-pressed={tab==='friends'} onClick={()=>setTab('friends')}>Teman<em>{data.friends.length}</em></button>
      <button type="button" className={tab==='incoming'?'on':''} aria-pressed={tab==='incoming'} onClick={()=>setTab('incoming')}>Masuk<em>{data.incoming.length}</em></button>
      <button type="button" className={tab==='outgoing'?'on':''} aria-pressed={tab==='outgoing'} onClick={()=>setTab('outgoing')}>Terkirim<em>{data.outgoing.length}</em></button>
    </div>
    {list.length===0?<Kosong>{tab==='friends'?'Belum ada teman. Minta handle temanmu, lalu cari di atas.':tab==='incoming'?'Belum ada permintaan masuk.':'Tidak ada permintaan yang menunggu.'}</Kosong>
      :<div className="daftar">{list.map(u=><Orang key={u.handle} u={u} ket={`@${u.handle}, ${u.totalXp} XP, ${u.streak} hari beruntun`}>
        {tab==='incoming'&&<><button className="primary tap" onClick={()=>act('accept',u.handle)} disabled={busy}><Check/> Terima</button><button className="secondary tap" onClick={()=>act('decline',u.handle)} disabled={busy} aria-label={`Tolak ${u.displayName}`}><X/></button></>}
        {tab==='outgoing'&&<button className="secondary tap" onClick={()=>act('cancel',u.handle)} disabled={busy}>Batalkan</button>}
        {tab==='friends'&&<><button className="secondary tap" onClick={()=>act('remove',u.handle)} disabled={busy}>Hapus</button><button className="secondary tap" onClick={()=>act('block',u.handle)} disabled={busy}>Blokir</button></>}
      </Orang>)}</div>}
  </main>;
}
function Orang({u,ket,galat,children}){return <div className="orang"><Avatar characterId={u.characterId} frame={u.avatarFrame} size={48}/><div className="orangTeks"><b>{u.displayName}</b><small>{ket}</small>{galat&&<small className="galat">{galat}</small>}</div><div className="orangAksi">{children}</div></div>}
function Kosong({children}){return <div className="kosong"><MaskotAktif sapa/><p>{children}</p></div>}

/* ---------- Papan peringkat mingguan ---------- */
export function LeaderboardPage(){
  const {status,user} = useAuth();
  const toast = useAchToast();
  const [tab,setTab] = useState('friends');
  const [data,setData] = useState(null);

  useEffect(()=>{
    let live = true;
    (async ()=>{
      try{
        const r = await fetch(`/api/leaderboard?scope=${tab}`,{credentials:'same-origin'});
        if(!r.ok) return;
        const d = await r.json();
        if(live){ setData(d); if(tab==='global') toast(d.newAchievements); }
      }catch{}
    })();
    return ()=>{live=false};
  },[tab]);

  if(status!=='authenticated') return <Navigate to="/login" replace/>;

  const ganti=t=>{if(t===tab)return;setTab(t);setData(null)};
  return <main className="page"><Atas/>
    <h1>Peringkat minggu ini</h1>
    <p className="muted">Dihitung dari XP sejak Senin pukul 00.00 waktu Jepang.</p>
    <div className="segmen" role="group" aria-label="Papan"><button type="button" className={tab==='friends'?'on':''} aria-pressed={tab==='friends'} onClick={()=>ganti('friends')}>Teman</button><button type="button" className={tab==='global'?'on':''} aria-pressed={tab==='global'} onClick={()=>ganti('global')}>100 teratas</button></div>
    {!data?<Memuat/>:data.rows.length===0?<Kosong>{tab==='friends'?'Masih kosong. Tambah teman dulu supaya ada lawannya.':'Belum ada yang mengumpulkan XP minggu ini.'}</Kosong>
      :<ol className="daftar peringkat">{data.rows.map(r=><li className={`orang ${r.isMe?'orangAku':''}`} key={r.handle}><b className={`juara juara${r.rank}`}>{r.rank}</b><Avatar characterId={r.characterId} frame={r.avatarFrame} size={44}/><div className="orangTeks"><b>{r.displayName}{r.isMe?' (kamu)':''}</b><small>@{r.handle}, {r.streak} hari beruntun</small></div><b className="orangXp">{r.weeklyXp} XP</b></li>)}</ol>}
    {tab==='global'&&data?.me&&<div className="posisiku"><Avatar characterId={user?.characterId} frame={user?.avatarFrame} size={44}/><div className="orangTeks"><b>{data.me.rank===null?'Kamu belum masuk papan minggu ini':`Kamu di posisi ${data.me.rank}`}</b><small>{data.me.weeklyXp} XP minggu ini{data.me.delta?`, ${data.me.delta>0?'naik':'turun'} ${Math.abs(data.me.delta)} posisi`:''}</small></div></div>}
    {tab==='global'&&data&&data.me===null&&<p className="teksKecil">Mau ikut papan umum? Isi handle dan nyalakan pilihannya di <Link to="/profile">profil</Link>.</p>}
  </main>;
}

const IKON_KATEGORI={learning:BookOpenText,exam:NotebookPen,social:Users,glossary:Library,meta:Star};
/* ---------- Halaman achievement + bingkai avatar ---------- */
export function AchievementsPage(){
  const {status,user} = useAuth();
  const [data,setData] = useState(null);

  useEffect(()=>{
    (async ()=>{
      try{
        const r = await fetch('/api/achievements',{credentials:'same-origin'});
        if(r.ok) setData(await r.json());
      }catch{}
    })();
  },[]);

  if(status!=='authenticated') return <Navigate to="/login" replace/>;
  if(!data) return <main className="page"><Atas/><Memuat/></main>;

  const groups = Object.entries(CATEGORY_META).map(([cat,meta])=>({cat,meta,items:data.achievements.filter(a=>a.category===cat)})).filter(g=>g.items.length);

  const berikut=data.frameTiers.find(t=>data.unlockedCount<t.min);
  return <main className="page"><Atas ke="/profile" label="Profil"/>
    <div className="pencapaianKepala"><Avatar characterId={user?.characterId} frame={data.currentFrame} size={92}/><div><h1>Pencapaian</h1><p>{data.unlockedCount} dari {data.achievements.length} terbuka. Bingkai kamu {(FRAME_META[data.currentFrame]?.label||'Polos').toLowerCase()}.</p>
      {berikut&&<p className="muted">{berikut.min-data.unlockedCount} lagi untuk bingkai {FRAME_META[berikut.frame]?.label.toLowerCase()}.</p>}</div></div>
    {groups.map(g=>{const Ikon=IKON_KATEGORI[g.cat]||Star;return <section key={g.cat} className="pencapaianGrup"><h2>{g.meta.label} <small>{g.items.filter(a=>a.unlocked).length}/{g.items.length}</small></h2>
      <ul className="daftar pencapaianDaftar">{g.items.map(a=><li key={a.id} className={a.unlocked?'terbuka':''}><span className="medali"><Ikon size={22}/></span><div><b>{a.nameId}</b><small>{a.descId}</small></div>{a.unlocked?<Check size={20} aria-label="Terbuka"/>:<span className="sr-only">Belum terbuka</span>}</li>)}</ul></section>})}
    <p className="teksKecil">Untuk sekarang pencapaian belum menambah XP.</p>
  </main>;
}
