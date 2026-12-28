/* Privasi.jsx: halaman terbuka (tanpa login), ditautkan dari kaki halaman, layar masuk, dan layar izin Google.
   Isinya harus cocok dengan yang benar-benar disimpan api/_auth.mjs, api/_google.mjs, dan api/profile.mjs. */
import React from 'react';
import {Link} from 'react-router-dom';
import {ArrowLeft} from 'lucide-react';
import {T,Tj} from './lib/bahasa.js';

const SURAT='atar@wyna.dev';
export default function Privasi(){
  return <main className="page privasi">
    <Link className="atasMundur tap" to="/"><ArrowLeft size={18}/><span>{T('Halaman depan')}</span></Link>
    <h1>{T('Privasi')}</h1>
    <section><h2>{T('Data akun')}</h2><p>{T('Kalau kamu masuk lewat email, kami menyimpan alamat email itu. Kalau masuk dengan Google, kami menyimpan nama, alamat email, dan ID akun Google kamu. Kami tidak bisa melihat password atau isi Gmail kamu.')}</p><p>{T('Selama kamu masuk, kami juga mencatat jenis browser dan kode acak dari alamat IP. Gunanya untuk menjaga akun dan membatasi permintaan yang terlalu sering.')}</p></section>
    <section><h2>{T('Data belajar')}</h2><p>{T('Jawaban, nilai, XP, hari belajar, pencapaian, dan daftar teman disimpan supaya bisa kamu buka dari perangkat lain. Pengaturan seperti bahasa dan suara disimpan di browser.')}</p></section>
    <section><h2>{T('Yang dilihat orang lain')}</h2><p>{T('Pengguna lain bisa melihat username, nama tampilan, karakter, dan XP kamu. Peringkat umum bisa dimatikan di Profil. Alamat email tidak pernah ditampilkan.')}</p></section>
    <section><h2>{T('Layanan yang dipakai')}</h2><p>{T('Situs berjalan di Vercel, data disimpan di Neon di Singapura, dan email masuk dikirim lewat Resend. Data kamu tidak dijual dan situs ini tidak memasang iklan atau alat pelacak.')}</p></section>
    <section><h2>{T('Menghapus data')}</h2><p>{Tj('Untuk menghapus akun beserta semua datanya, kirim email ke {surat} dari alamat yang kamu pakai masuk.',{surat:<a href={`mailto:${SURAT}`}>{SURAT}</a>})}</p></section>
  </main>;
}
