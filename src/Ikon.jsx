/* Ikon.jsx: ikon milik rumah ini sendiri. Digambar seperti Rumah.jsx dan maskot: bidang rata,
   dua warna, tanpa garis luar. Bidang utama memakai currentColor, bidang kedua --ikon2 (kuning
   lampu, kuning tua di mode gelap), jadi satu gambar berlaku untuk tiga tema, terang, dan gelap.
   Pemakaiannya sama dengan lucide: <IkonRumah size={22} className="…" aria-label="…"/>.
   Tanda biasa (panah, silang, centang, cari) tetap dari lucide. */
import React from 'react';

const DUA='var(--ikon2)';
const Dasar=({size=24,strokeWidth,children,...p})=><svg width={size} height={size} viewBox="0 0 24 24" fill="currentColor" fillRule="evenodd" aria-hidden={p['aria-label']?undefined:true} role={p['aria-label']?'img':undefined} {...p}>{children}</svg>;
const buat=isi=>p=><Dasar {...p}>{isi}</Dasar>;

/** Rumah kita: atap berpuncak datar, satu jendela menyala, pintu. */
export const IkonRumah=buat(<><path d="M9.2 2.2h5.6a1 1 0 0 1 .7.3l7 7.1a1 1 0 0 1-.7 1.7H2.2a1 1 0 0 1-.7-1.7l7-7.1a1 1 0 0 1 .7-.3Z"/><path d="M4 12.6h16v7.9a1.2 1.2 0 0 1-1.2 1.2h-.6v-6.4h-4.4v6.4H5.2A1.2 1.2 0 0 1 4 20.5Z"/><rect x="6.3" y="14.7" width="5" height="4.3" rx=".6" fill={DUA}/></>);
/** Lembar jawaban ujian dan pensil. */
export const IkonUjian=buat(<><path d="M4.5 2h10.4a1.6 1.6 0 0 1 1.6 1.6v4.6l-6.7 7.1-1 6.7H4.5A1.6 1.6 0 0 1 2.9 20.4V3.6A1.6 1.6 0 0 1 4.5 2ZM6.5 5.3a1.3 1.3 0 1 0 0 2.6 1.3 1.3 0 0 0 0-2.6ZM9.4 5.8v1.6h4.3V5.8ZM6.5 10.2a1.3 1.3 0 1 0 0 2.6 1.3 1.3 0 0 0 0-2.6ZM6.5 15.1a1.3 1.3 0 1 0 0 2.6 1.3 1.3 0 0 0 0-2.6Z"/><path d="M18.7 8.6a1.2 1.2 0 0 1 1.7-.1l1.7 1.6a1.2 1.2 0 0 1 .1 1.7l-7.3 7.8-3.5-3.2Z" fill={DUA}/><path d="M10.9 17.5l3.1 2.9-3.3 1.1a.5.5 0 0 1-.6-.6Z"/></>);
/** Kamus berjilid. */
export const IkonKamus=buat(<><path d="M6.3 1.8H19a1.2 1.2 0 0 1 1.2 1.2v13.4H6.6a2.1 2.1 0 0 0 0 4.2h13.6v1.6H6.6A3.7 3.7 0 0 1 2.9 18.5V5.2a3.4 3.4 0 0 1 3.4-3.4Z"/><path d="M6.7 17.7h13.5v1.6H6.7a.8.8 0 0 1 0-1.6ZM8.4 5h7.4a.6.6 0 0 1 .6.6v4a.6.6 0 0 1-.6.6H8.4a.6.6 0 0 1-.6-.6v-4a.6.6 0 0 1 .6-.6Z" fill={DUA}/></>);
/** Dua penghuni: kucing di depan, kelinci di belakang. */
export const IkonTeman=buat(<><path d="M13.6 7.4c-1.5-3-1.6-6.3-.1-6.6 1.3-.3 2.3 2.3 2.7 5.3a7 7 0 0 1 1.7 0c.4-3 1.4-5.6 2.7-5.3 1.5.3 1.4 3.6-.1 6.6a5.7 5.7 0 0 1 2.7 4.9c0 3.5-2.7 5.7-6.2 5.7s-6.2-2.2-6.2-5.7a5.7 5.7 0 0 1 2.8-4.9Z" fill={DUA}/><circle cx="19.5" cy="12" r="1.2"/><path d="M.9 9.7c0-.9 1-1.4 1.7-.8l2.3 1.8a9 9 0 0 1 5 0l2.3-1.8c.7-.6 1.7-.1 1.7.8v6.6c0 3.7-2.9 6.2-6.5 6.2S.9 20 .9 16.3ZM5 14.6a1.2 1.2 0 1 0 0 2.4 1.2 1.2 0 0 0 0-2.4ZM9.8 14.6a1.2 1.2 0 1 0 0 2.4 1.2 1.2 0 0 0 0-2.4Z"/></>);
/** Tanda pengenal yang dipakai staf. */
export const IkonProfil=buat(<><path d="M9.7 1.2h4.6a.8.8 0 0 1 .8.8v2h3.5a2 2 0 0 1 2 2v14.6a2 2 0 0 1-2 2H5.4a2 2 0 0 1-2-2V6a2 2 0 0 1 2-2h3.5V2a.8.8 0 0 1 .8-.8ZM10.6 2.9v1.9h2.8V2.9Z"/><circle cx="12" cy="10.9" r="2.9" fill={DUA}/><path d="M6.5 19.5c.3-3 2.5-4.6 5.5-4.6s5.2 1.6 5.5 4.6Z" fill={DUA}/></>);
/** Kalender sobek harian: hari belajar berturut-turut. */
export const IkonHari=buat(<><path d="M7 1.5a1.1 1.1 0 0 1 1.1 1.1v1h7.8v-1a1.1 1.1 0 0 1 2.2 0v1h.9a2 2 0 0 1 2 2v14.6a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2V5.6a2 2 0 0 1 2-2h.9v-1A1.1 1.1 0 0 1 7 1.5Z"/><path d="M5.2 8.8h13.6v7.4l-3.8 3.9H5.2Z" fill={DUA}/><path d="M7.7 14.2l2.9 2.9 5.2-5.3" fill="none" stroke="currentColor" strokeWidth="2.3"/></>);
/** Hanamaru, lingkaran berkelopak yang digambar guru di pekerjaan bagus: XP. */
export const IkonXp=buat(<><path d="M12 1.5a4.2 4.2 0 0 1 3.9 2.7 4.2 4.2 0 0 1 5.2 5.3 4.2 4.2 0 0 1 0 5 4.2 4.2 0 0 1-5.2 5.3 4.2 4.2 0 0 1-7.8 0 4.2 4.2 0 0 1-5.2-5.3 4.2 4.2 0 0 1 0-5 4.2 4.2 0 0 1 5.2-5.3A4.2 4.2 0 0 1 12 1.5Z"/><circle cx="12" cy="12" r="5.4" fill={DUA}/><circle cx="12" cy="12" r="2.3"/></>);
/** Lampu gantung yang sama dengan di tiap ruangan. nyala=false: bohlamnya mati. */
export const IkonLampu=({nyala=true,...p})=><Dasar {...p}><path d="M11.1 1h1.8v3.6c4.5.4 7.8 3.7 8.3 8.2a1 1 0 0 1-1 1.1H3.8a1 1 0 0 1-1-1.1c.5-4.5 3.8-7.8 8.3-8.2Z"/><path d="M8 15.1h8a4 4 0 0 1-8 0Z" fill={nyala?DUA:'currentColor'} opacity={nyala?1:.45}/>{nyala&&<path d="M5.7 17.3l-1.9 2.5M12 20.7v2.5M18.3 17.3l1.9 2.5" fill="none" stroke="currentColor" strokeWidth="1.9" strokeLinecap="round"/>}</Dasar>;
/** Dadu: soal acak. */
export const IkonAcak=buat(<g transform="rotate(-10 12 12)"><path d="M6 2.8h12A3.2 3.2 0 0 1 21.2 6v12a3.2 3.2 0 0 1-3.2 3.2H6A3.2 3.2 0 0 1 2.8 18V6A3.2 3.2 0 0 1 6 2.8Z"/><circle cx="12" cy="12" r="2.5" fill={DUA}/><path d="M7.3 5.7a1.6 1.6 0 1 0 0 3.2 1.6 1.6 0 0 0 0-3.2ZM16.7 5.7a1.6 1.6 0 1 0 0 3.2 1.6 1.6 0 0 0 0-3.2ZM7.3 15.1a1.6 1.6 0 1 0 0 3.2 1.6 1.6 0 0 0 0-3.2ZM16.7 15.1a1.6 1.6 0 1 0 0 3.2 1.6 1.6 0 0 0 0-3.2Z" fill={DUA}/></g>);
/** Pengeras suara di lorong. */
export const IkonDengar=buat(<><path d="M3 8.3h3.3v7.4H3a1.5 1.5 0 0 1-1.5-1.5V9.8A1.5 1.5 0 0 1 3 8.3Z" fill={DUA}/><path d="M6.3 8.3l5.8-4.7a1 1 0 0 1 1.6.8v15.2a1 1 0 0 1-1.6.8l-5.8-4.7Z"/><path d="M16.6 8.7a4.8 4.8 0 0 1 0 6.6M19.5 5.8a9 9 0 0 1 0 12.4" fill="none" stroke="currentColor" strokeWidth="2.2" strokeLinecap="round"/></>);
/** Medali berpita. */
export const IkonMedali=buat(<><path d="M6.9 13.5l-2.7 7.7a.7.7 0 0 0 .9.9l2.6-.9 1.6 2.1a.7.7 0 0 0 1.2-.2L12 18l1.5 5.1a.7.7 0 0 0 1.2.2l1.6-2.1 2.6.9a.7.7 0 0 0 .9-.9l-2.7-7.7Z"/><circle cx="12" cy="8.7" r="7.7"/><circle cx="12" cy="8.7" r="4.7" fill={DUA}/></>);
/** Podium peringkat. */
export const IkonPodium=buat(<><path d="M8.7 9.2h6.6a.8.8 0 0 1 .8.8v11.8H7.9V10a.8.8 0 0 1 .8-.8Z"/><path d="M2.3 13.7h4.2v8.1H1.5v-7.3a.8.8 0 0 1 .8-.8ZM17.5 16.3h4.2a.8.8 0 0 1 .8.8v4.7h-5Z"/><circle cx="12" cy="4.5" r="3.3" fill={DUA}/></>);
/** Buku materi yang terbuka. */
export const IkonBuku=buat(<><path d="M1.5 5.4a1 1 0 0 1 .9-1c3.5-.3 6.5.3 8.8 2v14.4c-2.5-1.6-5.3-2.1-8.7-1.8a1 1 0 0 1-1-1Z"/><path d="M22.5 5.4a1 1 0 0 0-.9-1c-3.5-.3-6.5.3-8.8 2v14.4c2.5-1.6 5.3-2.1 8.7-1.8a1 1 0 0 0 1-1Z"/><path d="M15.2 9.3c1.4-.5 2.9-.7 4.7-.7v2c-1.8 0-3.3.2-4.7.7ZM15.2 13.3c1.4-.5 2.9-.7 4.7-.7v2c-1.8 0-3.3.2-4.7.7ZM8.8 9.3c-1.4-.5-2.9-.7-4.7-.7v2c1.8 0 3.3.2 4.7.7ZM8.8 13.3c-1.4-.5-2.9-.7-4.7-.7v2c1.8 0 3.3.2 4.7.7Z" fill={DUA}/></>);
export const IkonPensil=buat(<><path d="M14.2 5.3l4.5 4.5L8.5 20 4 15.5Z" fill={DUA}/><path d="M15.3 4.2l1.9-1.9a1.6 1.6 0 0 1 2.3 0l2.2 2.2a1.6 1.6 0 0 1 0 2.3l-1.9 1.9ZM3.3 16.9l3.8 3.8-4.6 1.5a.6.6 0 0 1-.7-.7Z"/></>);
/** Pintu keluar. */
export const IkonKeluar=buat(<><path d="M4 2h9.5A1.5 1.5 0 0 1 15 3.5v5.2h-2v6.6h2v5.2a1.5 1.5 0 0 1-1.5 1.5H4a1.5 1.5 0 0 1-1.5-1.5v-17A1.5 1.5 0 0 1 4 2Z"/><circle cx="9.5" cy="12" r="1.5" fill={DUA}/><path d="M18.2 7.7l4.3 4.3-4.3 4.3v-2.9h-3.7v-2.8h3.7Z"/></>);
/** Surat masuk berisi tautan. */
export const IkonSurat=buat(<><path d="M2.3 6.9l8.6 6.2a1.9 1.9 0 0 0 2.2 0l8.6-6.2v11.4a1.7 1.7 0 0 1-1.7 1.7H4a1.7 1.7 0 0 1-1.7-1.7Z"/><path d="M4 4h16a1.7 1.7 0 0 1 1.6 1.1L12 12 2.4 5.1A1.7 1.7 0 0 1 4 4Z" fill={DUA}/></>);

/** Rumah berwarna untuk tombol pulang: gambar yang sama dengan beranda, dikecilkan. */
export const RumahMini=({size=38})=><svg className="rumahMini" width={size} height={size} viewBox="0 0 38 38" aria-hidden="true"><path d="M5.5 17H32.5V34.5H5.5Z" fill="var(--balok)"/><path d="M8.5 19H18.5V28H8.5ZM21.5 19H29.5V34.5H21.5Z" fill="var(--balok-ink)"/><path className="rumahMiniLampu" d="M8.5 19H18.5V28H8.5Z" fill="var(--lamp)"/><path d="M13.5 19V28M8.5 23.5H18.5" stroke="var(--balok)" strokeWidth="1.5"/><path d="M21.5 19H29.5V24.5H27.6V23.5H25.5V24.5H23.5V23.5H21.5Z" fill="var(--accent)"/><path d="M11 4H27L36.5 15H1.5Z" fill="var(--accent)"/><path d="M1.5 14.5H36.5V15.5A3.5 2.8 0 0 1 29.5 15.5A3.5 2.8 0 0 1 22.5 15.5A3.5 2.8 0 0 1 15.5 15.5A3.5 2.8 0 0 1 8.5 15.5A3.5 2.8 0 0 1 1.5 15.5Z" fill="var(--accent-deep)"/><path d="M10.5 4.5H27.5" stroke="var(--accent-deep)" strokeWidth="3" strokeLinecap="round"/><path d="M3 34.5H35" stroke="var(--tanah2)" strokeWidth="3" strokeLinecap="round"/></svg>;
