// tahun.js: pintu ke bank soal untuk BROWSER. Tiap tahun dimuat sendiri waktu dibutuhkan (sekitar
// 90 KB terkompresi), bukan enam tahun sekaligus. Server dan skrip memakai index.js.
// META disalin dari data/<tahun>.json dan dijaga validate:final.
import {hurufJepang} from '../../lib/huruf.js';

export const META={2021:{kai:33,examDate:'2021-01-31'},2022:{kai:34,examDate:'2022-01-30'},2023:{kai:35,examDate:'2023-01-29'},2024:{kai:36,examDate:'2024-01-28'},2025:{kai:37,examDate:'2025-01-26'},2026:{kai:38,examDate:'2026-01-25'}};

// Kunci non-tunggal ujian asli lewat field OPSIONAL `accepted` (array key '1'-'5').
// DUPLIKAT SADAR di api/_final.mjs (buildReview tidak boleh menyeret modul konten
// ~1MB ke tiap cold start) — ubah dua-duanya.
export const isCorrectAnswer=(q,v)=>Array.isArray(q.accepted)?q.accepted.includes(v):v===q.answer;

const BERKAS={2021:()=>import('./data/2021.json'),2022:()=>import('./data/2022.json'),2023:()=>import('./data/2023.json'),2024:()=>import('./data/2024.json'),2025:()=>import('./data/2025.json'),2026:()=>import('./data/2026.json')};
const siap={};
/** Soal satu tahun yang sudah pernah dimuat, atau undefined. */
export const soalTahun=y=>siap[y];
/** Muat 125 soal satu tahun. Panggilan kedua langsung dari memori. */
export const muatTahun=async y=>{const [d]=await Promise.all([BERKAS[y](),hurufJepang()]);return siap[y]??=d.default.questions};
