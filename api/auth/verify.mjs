import { db } from '../_db.mjs';
import { hash, issueSession, safeNext } from '../_auth.mjs';
import { googleStart, googleCallback } from '../_google.mjs';

/* Tautan yang gagal mendarat di halaman masuk dengan penjelasan, bukan teks polos tanpa tombol.
   Kalau orangnya ternyata sudah masuk (tautan dibuka dua kali), /login langsung meneruskannya. */
function kembali(req, res, galat) {
  const next = safeNext(req.query?.next, '');
  res.setHeader('Cache-Control', 'no-store');
  res.setHeader('Location', `${process.env.APP_URL || ''}/login?galat=${galat}${next ? `&next=${encodeURIComponent(next)}` : ''}`);
  return res.status(302).end();
}

export default async function handler(req, res) {
  try {
    // Dua langkah masuk dengan Google menumpang di function ini (batas 12 function).
    if (req.query?.google === 'start') return googleStart(req, res);
    if (req.query?.google === 'callback') return await googleCallback(db(), req, res);

    const token = String(req.query?.token || '');
    if (!token) return kembali(req, res, 'tautan');

    const sql = db();
    // Single-use atomik: satu UPDATE ... RETURNING menandai token terpakai SEKALIGUS
    // mengambil email. Pola lama (SELECT lalu UPDATE terpisah) membiarkan dua verify
    // paralel sama-sama lolos. UPDATE hanya match baris used_at IS NULL & belum expired.
    const rows = await sql`
      UPDATE magic_tokens SET used_at = now()
      WHERE token_hash = ${hash(token)} AND used_at IS NULL AND expires_at > now()
      RETURNING email
    `;
    if (!rows[0]) return kembali(req, res, 'tautan');

    const email = rows[0].email;
    const users = await sql`
      INSERT INTO app_users(email, name)
      VALUES(${email}, ${email.split('@')[0]})
      ON CONFLICT (lower(email)) DO UPDATE SET updated_at = now()
      RETURNING id
    `;
    const sesi = await issueSession(sql, req, users[0].id);

    // v8: kembalikan user ke tujuan asal (?next=). Tanpa next tetap /profile —
    // itu titik yang memicu onboarding wizard untuk user baru.
    // Sanitisasi sama seperti magic-link: hanya path relatif internal.
    const next = safeNext(req.query?.next, '/profile');

    // no-store pada respons yang MEMBAWA Set-Cookie sesi. 302 memang tidak
    // heuristically-cacheable menurut RFC 7231 sehingga CDN patuh tidak menyimpannya,
    // tapi proxy korporat/antivirus yang agresif bisa menyajikan ulang Set-Cookie
    // satu user ke user lain di jaringan yang sama. Dua endpoint auth lain sudah
    // memasang header ini; yang justru membagikan cookie malah belum.
    res.setHeader('Cache-Control', 'no-store');
    res.setHeader('Set-Cookie', sesi);
    res.setHeader('Location', process.env.APP_URL ? `${process.env.APP_URL}${next}` : next);
    return res.status(302).send('Berhasil masuk. Mengalihkan…');
  } catch (e) {
    console.error(e);
    return kembali(req, res, 'server');
  }
}
