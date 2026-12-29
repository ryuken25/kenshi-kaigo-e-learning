/* Profil.jsx: halaman profil. Semua pengaturan ada di sini, dikelompokkan menurut yang mau diubah:
   tampilan, bahasa, suara, akun. Teman, peringkat, dan pencapaian punya tempat sendiri di Sosial. */
import React,{useState} from 'react';
import {Link,Navigate} from 'react-router-dom';
import {ChevronRight} from 'lucide-react';
import {IkonPensil,IkonProfil,IkonKeluar} from './Ikon.jsx';
import {useAuth} from './context/AuthContext.jsx';
import {useProgress} from './context/ProgressContext.jsx';
import {Avatar,CHARACTERS,useDarkMode,useSfxToggle,useSuaraToggle} from './lib/social.jsx';
import {sfx} from './lib/sfx.js';
import {gerakAktif,setGerak,tombolAngkaAktif,setTombolAngka} from './lib/gerak.js';
import {T,BAHASA,bahasa,setBahasa} from './lib/bahasa.js';
import {Atas,Memuat} from './Kerangka.jsx';
import {Sakelar,ProfileEditor} from './Social.jsx';

export function Profile(){
  const {user,logout}=useAuth();
  const {totalXp,streakCurrent,completedCount,loading}=useProgress();
  const kini=bahasa(),[gagalKeluar,setGagalKeluar]=useState(false);
  const [gelap,setGelap]=useDarkMode(),[efek,setEfek]=useSfxToggle(),[suara,setSuara]=useSuaraToggle(),[gerak,aturGerak]=useState(gerakAktif),[angka,aturAngka]=useState(tombolAngkaAktif);
  // User baru yang belum memilih karakter dan username diarahkan ke perkenalan, sekali saja.
  // Yang dicek gender + handle juga, supaya user lama yang sudah lengkap tidak ikut terseret.
  if(user&&user.onboardedStep!=='done'&&(!user.gender||!user.handle))return <Navigate to="/onboarding" replace/>;
  if(loading)return <main className="page"><Memuat/></main>;
  const teman=CHARACTERS[user?.characterId]||CHARACTERS.momo;
  return <main className="page profilPage"><Atas/>
    <div className="profilKepala"><Avatar characterId={user?.characterId} frame={user?.avatarFrame} size={84}/><div><h1>{user?.displayName||user?.name||'Kenshi'}</h1>{user?.handle&&<p className="muted">@{user.handle}</p>}</div><Link className="profilUbah tap" to="/profile/ubah" aria-label={T('Ubah nama dan username')}><IkonPensil size={23}/></Link></div>
    <dl className="profilAngka"><div><dt>XP</dt><dd>{totalXp}</dd></div><div><dt>{T('Hari beruntun')}</dt><dd>{streakCurrent}</dd></div><div><dt>{T('Level selesai')}</dt><dd>{completedCount}</dd></div></dl>
    <div className="setelan">
      <section><h2>{T('Tampilan')}</h2><div className="daftar">
        <Link className="pintu tap" to="/tema"><Avatar characterId={user?.characterId} size={44}/><span><b>{T('Tema')}</b><small>{T('{nama} sedang menemani kamu',{nama:teman.name})}</small></span><ChevronRight size={20}/></Link>
        <div data-sfx="own"><Sakelar judul={T('Mode gelap')} isi={T('Latar jadi gelap, enak dipakai malam hari.')} on={gelap} onClick={()=>{sfx(gelap?'off':'on');setGelap(!gelap)}}/>
          <Sakelar judul={T('Animasi')} isi={T('Matikan kalau gerakannya mengganggu atau HP kamu jadi lambat.')} on={gerak} onClick={()=>{sfx(gerak?'off':'on');setGerak(!gerak);aturGerak(!gerak)}}/>
          {matchMedia('(any-pointer:fine)').matches&&<Sakelar judul={T('Tombol angka di keyboard')} isi={T('Tekan 1 sampai 5 untuk menjawab soal.')} on={angka} onClick={()=>{sfx(angka?'off':'on');setTombolAngka(!angka);aturAngka(!angka)}}/>}</div></div></section>
      <section><h2>{T('Bahasa aplikasi')}</h2>
        <div className="segmen segmenPenuh" role="group" aria-label={T('Bahasa aplikasi')}>{BAHASA.map(([k,l])=><button key={k} type="button" lang={k} className={kini===k?'on':''} aria-pressed={kini===k} onClick={()=>setBahasa(k)}>{l}</button>)}</div>
        <p className="teksKecil">{kini==='id'?T('Mengubah menu, tombol, dan pesan. Soal ujiannya tetap bahasa Jepang.'):T('Menu, tombol, dan pesan sudah ikut berubah. Terjemahan soal, pembahasan, dan materi masih bahasa Indonesia untuk sementara.')}</p></section>
      <section><h2>{T('Suara')}</h2><div className="daftar" data-sfx="own">
        <Sakelar judul={T('Bunyi tombol')} isi={T('Bunyi kecil saat kamu menekan tombol atau menjawab soal.')} on={efek} onClick={()=>{if(efek)sfx('off');setEfek(!efek)}}/>
        <Sakelar judul={T('Suara teman belajar')} isi={T('Dia menyapa dan menyemangati kamu dalam bahasa Jepang.')} on={suara} onClick={()=>{sfx(suara?'off':'on');setSuara(!suara)}}/></div></section>
      <section><h2>{T('Akun')}</h2><div className="daftar">
        <Link className="pintu tap" to="/profile/ubah"><IkonProfil size={26}/><span><b>{T('Nama dan username')}</b><small>{T('Termasuk pilihan ikut peringkat umum')}</small></span><ChevronRight size={20}/></Link>
        <button type="button" className="pintu tap" onClick={async()=>{setGagalKeluar(false);if(!await logout())setGagalKeluar(true)}}><IkonKeluar size={26}/><span><b>{T('Keluar dari akun')}</b></span></button></div>{gagalKeluar&&<p className="galat" role="alert">{T('Belum berhasil keluar. Cek internetmu, lalu coba lagi.')}</p>}</section>
    </div>
    <p className="teksKecil">{T('Mode gelap, animasi, bahasa, dan suara cuma tersimpan di perangkat ini.')}</p>
  </main>;
}

export const UbahProfil=()=><main className="page"><Atas ke="/profile" label={T('Profil')}/><h1>{T('Nama dan username')}</h1><ProfileEditor/></main>;
