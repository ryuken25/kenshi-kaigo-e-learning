import React,{useState} from 'react';
import {Link} from 'react-router-dom';
import {ArrowLeft,MailCheck} from 'lucide-react';
import {MaskotAktif} from './lib/social.jsx';
import {T,Tj} from './lib/bahasa.js';
/* Masuk lewat magic-link, tanpa password. Petunjuknya sengaja ada tepat di bawah kolom email:
   orang membaca di tempat mereka mengetik. Redirect ke /onboarding ditangani halaman /profile. */
export default function Login(){
  const [email,setEmail]=useState(''),[state,setState]=useState('idle');
  // v8: RequireAuth melempar ke /login?next=<tujuan> — next ikut masuk magic link
  // dan server 302 ke sana setelah verify, jadi user mendarat di halaman asalnya.
  const next=new URLSearchParams(window.location.search).get('next')||'';
  const submit=async e=>{e.preventDefault();setState('sending');try{const r=await fetch('/api/auth/magic-link',{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify({email,next})});const d=await r.json();if(!r.ok)throw Error(r.status===429?T('Terlalu sering meminta tautan. Tunggu beberapa menit, lalu coba lagi.'):T('Tautan gagal dikirim. Coba lagi.'));setState('sent')}catch(e){setState(e instanceof TypeError?T('Tautan gagal dikirim. Coba lagi.'):e.message)}};
  const kirim=state==='sending';
  return <main className="masuk"><div className="masukMaskot"><MaskotAktif sapa mood={state==='sent'?'clap':'idle'}/></div>
    <section className="masukIsi">{state==='sent'?<div role="status"><MailCheck size={34} className="masukIkon"/><h1>{T('Cek email kamu')}</h1><p>{Tj('Tautan masuk sudah dikirim ke {email}.',{email:<b>{email}</b>})}</p><p className="muted">{T('Buka tautannya di perangkat ini dalam 20 menit. Kalau emailnya tidak kelihatan, cek folder spam.')}</p><button type="button" className="tautan" onClick={()=>setState('idle')}>{T('Pakai email lain')}</button></div>
      :<><h1>{T('Masuk')}</h1><form onSubmit={submit}><label className="isian"><span>{T('Email kamu')}</span><input required type="email" autoComplete="email" inputMode="email" value={email} onChange={e=>setEmail(e.target.value)} placeholder={T('nama@email.com')}/></label><p className="teksKecil">{T('Kami kirim tautan masuk ke email ini, jadi kamu tidak perlu password. Satu tautan cuma bisa dipakai sekali.')}</p><button className="primary big tap" disabled={kirim}>{kirim?T('Mengirim…'):T('Kirim tautan masuk')}</button>{state!=='idle'&&!kirim&&<p className="galat" role="alert">{state}</p>}</form></>}
      <Link className="atasMundur tap" to="/"><ArrowLeft size={18}/><span>{T('Halaman depan')}</span></Link></section></main>;
}
