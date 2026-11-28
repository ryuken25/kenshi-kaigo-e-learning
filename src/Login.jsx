import React,{useState} from 'react';
import {Link} from 'react-router-dom';
import {ChevronRight,Check,Heart,Trophy,Users,Sparkles} from 'lucide-react';
import {useAuth} from './context/AuthContext.jsx';
import {useCharExpr} from './lib/social.jsx';
function Mascot(){const src=useCharExpr('idle');return <div className="mascotImg size-md"><img src={src} alt="Maskot Kenshi"/></div>}
/* Login revamp (v7): tetap magic-link tanpa password, tapi jelaskan apa yang didapat
   setelah login — streak permanen, teman, papan peringkat, achievement, tema.
   Redirect ke /onboarding ditangani halaman /profile (Profile cek onboarded_step). */
export default function Login(){
  const {refresh} = useAuth();
  const [email,setEmail]=useState(''),[state,setState]=useState('idle');
  // v8: RequireAuth melempar ke /login?next=<tujuan> — next ikut masuk magic link
  // dan server 302 ke sana setelah verify, jadi user mendarat di halaman asalnya.
  const next=new URLSearchParams(window.location.search).get('next')||'';
  const submit=async e=>{e.preventDefault();setState('sending');try{const r=await fetch('/api/auth/magic-link',{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify({email,next})});const d=await r.json();if(!r.ok)throw Error(d.message||d.error);setState('sent')}catch(e){setState(e.message||'error')}};
  return <main className="page authPage"><Mascot/><h1>Masuk dulu</h1><p className="muted">Tulis email kamu, nanti kami kirim tautan untuk masuk. Tidak perlu password.</p>
    {state==='sent'?<div className="objective"><Check/><div><b>Tautan sudah dikirim</b><p>Cek inbox {email}, dan folder spam kalau belum ada. Buka tautannya di perangkat ini dalam 20 menit.</p></div></div>
      :<form className="authForm" onSubmit={submit}><label>Email kamu<input required type="email" value={email} onChange={e=>setEmail(e.target.value)} placeholder="nama@email.com"/></label><button className="primary big tap" disabled={state==='sending'}>{state==='sending'?'Mengirim…':'Kirim tautan'} <ChevronRight/></button>{state!=='idle'&&state!=='sending'&&<small className="authError">{state}</small>}</form>}
    <div className="loginPerks">
      <span><Heart/> Runtun hari dan XP tersimpan di akun</span>
      <span><Users/> Teman dan papan peringkat mingguan</span>
      <span><Trophy/> 35 pencapaian dan bingkai avatar</span>
      {/* Dulu: "4 tema tampilan: Kitty, Sora, Matcha, Yozora" — itu KEY DB mentah, bukan
          nama yang dilihat user, dan jumlahnya sudah tidak benar sejak v9. Tema sekarang
          mengikuti karakter (THEMES/PICKABLE_CHARS di lib/social.jsx = 3), plus mode gelap. */}
      <span><Sparkles/> 3 karakter (Momo, Yuki, Luna) dan mode gelap</span>
    </div>
    <p className="authNote" style={{marginTop:14}}>Satu tautan cuma bisa dipakai sekali.</p><Link className="back" to="/">‹ Kembali</Link></main>}
