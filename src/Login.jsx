import React,{useEffect,useState} from 'react';
import {Link,useNavigate} from 'react-router-dom';
import {ArrowLeft,MailCheck} from 'lucide-react';
import {useAuth} from './context/AuthContext.jsx';
import {MaskotAktif} from './lib/social.jsx';
import {T,Tj} from './lib/bahasa.js';
const GALAT={google:()=>T('Masuk dengan Google belum berhasil. Coba lagi atau pakai email.'),batal:()=>T('Kamu membatalkan masuk dengan Google. Coba lagi atau pakai email.'),tautan:()=>T('Tautan itu sudah pernah dipakai atau sudah lewat 20 menit. Minta tautan baru di bawah ini.'),server:()=>T('Layanan masuk sedang bermasalah. Coba lagi sebentar lagi.')};
const LogoGoogle=()=><svg aria-hidden="true" viewBox="0 0 48 48"><path fill="#EA4335" d="M24 9.5c3.54 0 6.71 1.22 9.21 3.6l6.85-6.85C35.9 2.38 30.47 0 24 0 14.62 0 6.51 5.38 2.56 13.22l7.98 6.19C12.43 13.72 17.74 9.5 24 9.5z"/><path fill="#4285F4" d="M46.98 24.55c0-1.57-.15-3.09-.38-4.55H24v9.02h12.94c-.58 2.96-2.26 5.48-4.78 7.18l7.73 6c4.51-4.18 7.09-10.36 7.09-17.65z"/><path fill="#FBBC05" d="M10.53 28.59c-.48-1.45-.76-2.99-.76-4.59s.27-3.14.76-4.59l-7.98-6.19C.92 16.46 0 20.12 0 24c0 3.88.92 7.54 2.56 10.78l7.97-6.19z"/><path fill="#34A853" d="M24 48c6.48 0 11.93-2.13 15.89-5.81l-7.73-6c-2.15 1.45-4.92 2.3-8.16 2.3-6.26 0-11.57-4.22-13.47-9.91l-7.98 6.19C6.51 42.62 14.62 48 24 48z"/></svg>;
/* Masuk dengan Google atau lewat magic-link, tanpa password. Petunjuknya sengaja ada tepat di bawah kolom email:
   orang membaca di tempat mereka mengetik. Redirect ke /onboarding ditangani halaman /profile. */
export default function Login(){
  const [email,setEmail]=useState(''),[state,setState]=useState('idle');
  // v8: RequireAuth melempar ke /login?next=<tujuan> — next ikut masuk magic link
  // dan server 302 ke sana setelah verify, jadi user mendarat di halaman asalnya.
  const cari=new URLSearchParams(window.location.search),next=cari.get('next')||'',galatGoogle=GALAT[cari.get('galat')];
  // Tautannya sering dibuka di tab lain. Begitu halaman ini dilihat lagi, sesinya dicek ulang.
  const {isAuthenticated,refresh}=useAuth(),navigate=useNavigate();
  useEffect(()=>{if(state!=='sent')return;const cek=()=>{if(document.visibilityState==='visible')refresh()};document.addEventListener('visibilitychange',cek);return()=>document.removeEventListener('visibilitychange',cek)},[state,refresh]);
  useEffect(()=>{if(isAuthenticated)navigate(next.startsWith('/')&&!next.startsWith('//')&&!next.includes('\\')?next:'/profile',{replace:true})},[isAuthenticated,next,navigate]);
  const submit=async e=>{e.preventDefault();setState('sending');try{const r=await fetch('/api/auth/magic-link',{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify({email,next})});const d=await r.json();if(!r.ok)throw Error(r.status===429?T('Terlalu sering meminta tautan. Tunggu beberapa menit, lalu coba lagi.'):T('Tautan gagal dikirim. Coba lagi.'));setState('sent')}catch(e){setState(e instanceof TypeError?T('Tautan gagal dikirim. Coba lagi.'):e.message)}};
  const kirim=state==='sending';
  return <main className="masuk"><div className="masukMaskot"><MaskotAktif sapa mood={state==='sent'?'clap':'idle'}/></div>
    <section className="masukIsi">{state==='sent'?<div role="status"><MailCheck size={34} className="masukIkon"/><h1>{T('Cek email kamu')}</h1><p>{Tj('Tautan masuk sudah dikirim ke {email}.',{email:<b>{email}</b>})}</p><p className="muted">{T('Buka tautannya di perangkat ini dalam 20 menit. Kalau emailnya tidak kelihatan, cek folder spam.')}</p><button type="button" className="tautan" onClick={()=>setState('idle')}>{T('Pakai email lain')}</button></div>
      :<><h1>{T('Masuk')}</h1><a className="secondary big tap masukGoogle" href={`/api/auth/google/start${next?`?next=${encodeURIComponent(next)}`:''}`}><LogoGoogle/> {T('Lanjutkan dengan Google')}</a>{galatGoogle&&state==='idle'&&<p className="galat" role="alert">{galatGoogle()}</p>}<p className="masukAtau"><span>{T('atau pakai email')}</span></p><form onSubmit={submit}><label className="isian"><span>{T('Email kamu')}</span><input required type="email" autoComplete="email" inputMode="email" value={email} onChange={e=>setEmail(e.target.value)} placeholder={T('nama@email.com')}/></label><p className="teksKecil">{T('Kami kirim tautan masuk ke email ini, jadi kamu tidak perlu password. Satu tautan cuma bisa dipakai sekali.')}</p><button className="primary big tap" disabled={kirim}>{kirim?T('Mengirim…'):T('Kirim tautan masuk')}</button>{state!=='idle'&&!kirim&&<p className="galat" role="alert">{state}</p>}</form></>}
      <Link className="atasMundur tap" to="/"><ArrowLeft size={18}/><span>{T('Halaman depan')}</span></Link></section></main>;
}
