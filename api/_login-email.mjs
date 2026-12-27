// Email tautan masuk. Berkas pembantu (awalan _), jadi tidak menambah jumlah function.
//
// Aturan warna: setiap teks punya warna DAN latar yang ditulis langsung di elemennya.
// Gmail dan Outlook membalik warna sendiri di mode gelap; tombol pink tua + teks putih
// (5.6:1) tetap terbaca dibalik atau tidak, sedangkan tombol pink muda punya situs tidak.
const C = { page: '#fff2f8', card: '#ffffff', line: '#f3cfe0', ledge: '#e9b5cd', ink: '#3a2a33', muted: '#6b515e', btn: '#c22a5e', btnLedge: '#8f1d44', soft: '#fff4f9' };
const SANS = "Nunito,'Segoe UI',Roboto,Helvetica,Arial,sans-serif";
const JP = "'Hiragino Sans','Yu Gothic','Noto Sans JP',Meiryo,sans-serif";

// Diambil dari src/content/glossary.json. Ganti tiap hari, sama untuk semua orang.
const WORDS = [
  ['傾聴', 'けいちょう', 'mendengar aktif'],
  ['共感', 'きょうかん', 'empati'],
  ['尊厳', 'そんげん', 'martabat manusia'],
  ['自立', 'じりつ', 'kemandirian'],
  ['記録', 'きろく', 'pencatatan'],
  ['信頼関係', 'しんらいかんけい', 'hubungan saling percaya'],
  ['安楽', 'あんらく', 'kenyamanan'],
];

const esc = (s) => String(s).replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));

export function loginEmail({ link, base, now = Date.now() }) {
  const [kanji, yomi, arti] = WORDS[Math.floor((now + 9 * 3600e3) / 864e5) % WORDS.length];
  const url = esc(link);
  const text = `Halo! Buka tautan ini untuk masuk ke Kenshi Kaigo:\n\n${link}\n\nTautan ini berlaku 20 menit dan cuma bisa dipakai sekali. Kalau kamu tidak merasa minta tautan ini, abaikan saja email ini.\n\nSatu kata buat hari ini\n${kanji} (${yomi}), ${arti}`;
  const html = `<!doctype html>
<html lang="id"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1">
<meta name="color-scheme" content="light dark"><meta name="supported-color-schemes" content="light dark"><title>Tautan masuk Kenshi Kaigo</title>
<style>
:root{color-scheme:light dark;supported-color-schemes:light dark}
@media (max-width:480px){.pad{padding-left:22px!important;padding-right:22px!important}.h{font-size:25px!important}}
@media (prefers-color-scheme:dark){
.page{background:#171020!important}.card{background:#221829!important;border-color:#4a3550!important;border-bottom-color:#5d4263!important}
.ink{color:#fbeaf2!important}.muted{color:#d3bccb!important}.word{background:#2d2036!important}.link{color:#ff9ec1!important}
}
</style></head>
<body class="page" style="margin:0;padding:0;background:${C.page};-webkit-text-size-adjust:100%">
<div style="display:none;max-height:0;overflow:hidden;opacity:0">Berlaku 20 menit dan cuma bisa dipakai sekali.</div>
<table role="presentation" class="page" width="100%" cellpadding="0" cellspacing="0" border="0" bgcolor="${C.page}" style="background:${C.page}"><tr><td align="center" style="padding:28px 14px 36px">
<table role="presentation" width="100%" cellpadding="0" cellspacing="0" border="0" style="max-width:480px">
<tr><td align="center" style="padding:0 0 18px">
<table role="presentation" cellpadding="0" cellspacing="0" border="0"><tr>
<td style="padding-right:10px"><img src="${esc(base)}/assets/email/bunga.png" width="36" height="36" alt="" style="display:block;border:0"></td>
<td class="ink" style="font:800 19px/1.2 ${SANS};color:${C.ink}">Kenshi Kaigo</td>
</tr></table></td></tr>
<tr><td class="card" bgcolor="${C.card}" style="background:${C.card};border:2px solid ${C.line};border-bottom:6px solid ${C.ledge};border-radius:22px">
<table role="presentation" width="100%" cellpadding="0" cellspacing="0" border="0">
<tr><td class="pad ink h" style="padding:32px 34px 0;font:800 28px/1.25 ${SANS};color:${C.ink}">Yuk, lanjut belajar</td></tr>
<tr><td class="pad muted" style="padding:10px 34px 0;font:400 16px/1.6 ${SANS};color:${C.muted}">Tekan tombol ini untuk masuk. Tidak perlu password.</td></tr>
<tr><td class="pad" style="padding:24px 34px 0">
<table role="presentation" width="100%" cellpadding="0" cellspacing="0" border="0"><tr><td align="center" bgcolor="${C.btn}" style="background:${C.btn};border-radius:16px;border-bottom:5px solid ${C.btnLedge}">
<a href="${url}" target="_blank" style="display:block;padding:16px 20px;font:800 17px/1.3 ${SANS};color:#ffffff;text-decoration:none;border-radius:16px"><span style="color:#ffffff">Masuk ke Kenshi Kaigo</span></a>
</td></tr></table></td></tr>
<tr><td class="pad muted" style="padding:16px 34px 0;font:400 14px/1.6 ${SANS};color:${C.muted}">Berlaku <b class="ink" style="color:${C.ink}">20 menit</b> dan cuma bisa dipakai <b class="ink" style="color:${C.ink}">sekali</b>.</td></tr>
<tr><td class="pad" style="padding:26px 34px 30px">
<table role="presentation" width="100%" cellpadding="0" cellspacing="0" border="0"><tr><td class="word" bgcolor="${C.soft}" style="background:${C.soft};border-radius:14px;padding:16px 18px">
<div class="muted" style="font:700 13px/1.4 ${SANS};color:${C.muted}">Satu kata buat hari ini</div>
<div lang="ja" class="ink" style="padding-top:6px;font:700 26px/1.35 ${JP};color:${C.ink}">${kanji} <span class="muted" style="font-weight:400;font-size:15px;color:${C.muted}">${yomi}</span></div>
<div class="ink" style="padding-top:2px;font:400 15px/1.5 ${SANS};color:${C.ink}">${arti}</div>
</td></tr></table></td></tr>
</table></td></tr>
<tr><td class="pad muted" style="padding:20px 20px 0;font:400 13px/1.6 ${SANS};color:${C.muted}">Tombolnya tidak bisa ditekan? Salin alamat ini ke browser.<br><a class="link" href="${url}" target="_blank" style="color:${C.btn};word-break:break-all">${url}</a></td></tr>
<tr><td class="pad muted" style="padding:12px 20px 0;font:400 13px/1.6 ${SANS};color:${C.muted}">Kalau kamu tidak merasa minta tautan ini, abaikan saja email ini.</td></tr>
</table></td></tr></table></body></html>`;
  return { subject: 'Tautan masuk Kenshi Kaigo E-Learning', text, html };
}
