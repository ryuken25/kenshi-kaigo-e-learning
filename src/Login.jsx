import React,{useEffect,useState} from 'react';
import {Link,useNavigate} from 'react-router-dom';
import {IkonSurat} from './Ikon.jsx';
import {useAuth} from './context/AuthContext.jsx';
import {MaskotAktif} from './lib/social.jsx';
import {T,Tj} from './lib/bahasa.js';
const GALAT={google:()=>T('Masuk dengan Google belum berhasil. Coba lagi atau pakai email.'),batal:()=>T('Kamu membatalkan masuk dengan Google. Coba lagi atau pakai email.'),tautan:()=>T('Tautan itu sudah pernah dipakai atau sudah lewat 20 menit. Minta tautan baru di bawah ini.'),server:()=>T('Sedang ada gangguan, jadi kamu belum bisa masuk. Coba lagi nanti.')};
const LogoGoogle=()=><svg aria-hidden="true" viewBox="0 0 48 48"><path fill="#EA4335" d="M24 9.5c3.54 0 6.71 1.22 9.21 3.6l6.85-6.85C35.9 2.38 30.47 0 24 0 14.62 0 6.51 5.38 2.56 13.22l7.98 6.19C12.43 13.72 17.74 9.5 24 9.5z"/><path fill="#4285F4" d="M46.98 24.55c0-1.57-.15-3.09-.38-4.55H24v9.02h12.94c-.58 2.96-2.26 5.48-4.78 7.18l7.73 6c4.51-4.18 7.09-10.36 7.09-17.65z"/><path fill="#FBBC05" d="M10.53 28.59c-.48-1.45-.76-2.99-.76-4.59s.27-3.14.76-4.59l-7.98-6.19C.92 16.46 0 20.12 0 24c0 3.88.92 7.54 2.56 10.78l7.97-6.19z"/><path fill="#34A853" d="M24 48c6.48 0 11.93-2.13 15.89-5.81l-7.73-6c-2.15 1.45-4.92 2.3-8.16 2.3-6.26 0-11.57-4.22-13.47-9.91l-7.98 6.19C6.51 42.62 14.62 48 24 48z"/></svg>;
/* Tautan di email mendarat di /login?masuk=<token>. Tokennya baru dipakai oleh POST dari sini, supaya pemindai
   email yang membuka tautan lebih dulu tidak menghanguskannya. Token langsung dihapus dari alamat dan
   disimpan di modul, jadi efek yang jalan dua kali tetap mengirim satu POST. */
let tokenMasuk='',kiriman=null;
const ambilToken=()=>{const p=new URLSearchParams(window.location.search),t=p.get('masuk');if(!t&&!tokenMasuk)try{tokenMasuk=sessionStorage.getItem('kk_masuk')||''}catch{}if(t){try{sessionStorage.setItem('kk_masuk',t)}catch{}if(t!==tokenMasuk)kiriman=null;tokenMasuk=t;p.delete('masuk');const s=p.toString();window.history.replaceState(window.history.state,'',window.location.pathname+(s?`?${s}`:''))}return tokenMasuk};
/* Hasilnya {next} kalau berhasil, {galat:'tautan'} kalau tokennya ditolak, {galat:'putus'} kalau boleh dicoba lagi. */
const kirimToken=next=>kiriman??=fetch('/api/auth/verify',{method:'POST',credentials:'same-origin',headers:{'Content-Type':'application/json'},body:JSON.stringify({token:tokenMasuk,next})}).then(async r=>r.ok?{next:(await r.json()).next||'/profile'}:{galat:r.status>=500||r.status===429?'putus':'tautan'}).catch(()=>({galat:'putus'}));
/* Masuk dengan Google atau lewat magic-link, tanpa password. Petunjuknya sengaja ada tepat di bawah kolom email:
   orang membaca di tempat mereka mengetik. Redirect ke /onboarding ditangani halaman /profile. */
export default function Login(){
  const [email,setEmail]=useState(''),[state,setState]=useState('idle');
  // v8: RequireAuth melempar ke /login?next=<tujuan> — next ikut masuk magic link
  // dan server 302 ke sana setelah verify, jadi user mendarat di halaman asalnya.
  const cari=new URLSearchParams(window.location.search),next=cari.get('next')||'',[token,setToken]=useState(ambilToken),[putus,setPutus]=useState(false),[tautanGagal,setTautanGagal]=useState(false),galatGoogle=GALAT[tautanGagal?'tautan':cari.get('galat')];
  // Tautannya sering dibuka di tab lain. Begitu halaman ini dilihat lagi, sesinya dicek ulang.
  const {isAuthenticated,refresh}=useAuth(),navigate=useNavigate();
  // `token` terisi = sedang masuk lewat tautan. Selama itu jangan pindah halaman, juga kalau akun lain masih masuk.
  useEffect(()=>{if(!token||putus)return;let batal=false;kirimToken(next).then(h=>{if(h.galat!=='putus')try{sessionStorage.removeItem('kk_masuk')}catch{}if(batal)return;if(h.next){window.location.replace(h.next);return}if(h.galat==='putus'){setPutus(true);return}tokenMasuk='';setTautanGagal(true);setToken('')});return()=>{batal=true}},[token,putus,next]);
  useEffect(()=>{if(state!=='sent')return;const cek=()=>{if(document.visibilityState==='visible')refresh()};document.addEventListener('visibilitychange',cek);return()=>document.removeEventListener('visibilitychange',cek)},[state,refresh]);
  useEffect(()=>{if(isAuthenticated&&!token)navigate(next.startsWith('/')&&!next.startsWith('//')&&!next.includes('\\')?next:'/profile',{replace:true})},[isAuthenticated,token,next,navigate]);
  const submit=async e=>{e.preventDefault();setState('sending');try{const r=await fetch('/api/auth/magic-link',{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify({email,next})});const d=await r.json();if(!r.ok)throw Error(r.status===429?T('Terlalu sering meminta tautan. Tunggu beberapa menit, lalu coba lagi.'):T('Tautan gagal dikirim. Coba lagi.'));setState('sent')}catch(e){setState(e instanceof TypeError?T('Tautan gagal dikirim. Coba lagi.'):e.message)}};
  const kirim=state==='sending';
  if(token)return <main className="masuk"><div className="masukMaskot"><MaskotAktif sapa mood={putus?'sad':'happy'}/></div>
    <section className="masukIsi"><div role="status"><h1>{putus?T('Belum bisa terhubung'):T('Sebentar ya, sedang masuk')}</h1>{putus&&<p>{T('Tautanmu masih berlaku. Cek internetmu, lalu coba lagi.')}</p>}</div>{putus&&<button type="button" className="primary big tap" onClick={()=>{kiriman=null;setPutus(false)}}>{T('Coba lagi')}</button>}</section></main>;
  return <main className="masuk"><div className="masukMaskot"><MaskotAktif sapa mood={state==='sent'?'clap':'idle'}/></div>
    <section className="masukIsi">{state==='sent'?<div role="status"><IkonSurat size={40} className="masukIkon"/><h1>{T('Cek email kamu')}</h1><p>{Tj('Tautan masuk sudah dikirim ke {email}.',{email:<b>{email}</b>})}</p><p className="muted">{T('Buka tautannya di perangkat ini dalam 20 menit. Kalau emailnya tidak kelihatan, cek folder spam.')}</p><button type="button" className="tautan" onClick={()=>setState('idle')}>{T('Pakai email lain')}</button></div>
      :<><h1>{T('Masuk')}</h1><a className="secondary big tap masukGoogle" href={`/api/auth/google/start${next?`?next=${encodeURIComponent(next)}`:''}`}><LogoGoogle/> {T('Lanjutkan dengan Google')}</a>{galatGoogle&&state==='idle'&&<p className="galat" role="alert">{galatGoogle()}</p>}<p className="masukAtau"><span>{T('atau pakai email')}</span></p><form onSubmit={submit}><label className="isian"><span>{T('Email kamu')}</span><input required type="email" autoComplete="email" inputMode="email" value={email} onChange={e=>setEmail(e.target.value)} placeholder={T('nama@email.com')}/></label><p className="teksKecil">{T('Kami kirim tautan masuk ke email ini, jadi kamu tidak perlu password. Satu tautan cuma bisa dipakai sekali.')}</p><button className="primary big tap" disabled={kirim}>{kirim?T('Mengirim…'):T('Kirim tautan masuk')}</button>{state!=='idle'&&!kirim&&<p className="galat" role="alert">{state}</p>}</form></>}
      <Link className="atasMundur tap" to="/"><span>{T('Halaman depan')}</span></Link></section></main>;
}
