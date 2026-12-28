import { db } from '../_db.mjs';
import { hash, rejectCrossSite, safeNext, sesiBaru } from '../_auth.mjs';
import { googleStart, googleCallback } from '../_google.mjs';

/* GET  /api/auth/verify?token=...  alamat di email. TIDAK memakai tokennya, cuma meneruskan ke /login:
                                    pemindai tautan (SafeLinks, antivirus) membuka tautan lebih dulu, dan
                                    dulu itu menghanguskannya sebelum orangnya sempat menekan.
   POST /api/auth/verify {token,next}  dikirim sendiri oleh halaman /login. Baru di sini tokennya dipakai.
   GET  ?google=start|callback      dua langkah masuk dengan Google menumpang di sini (batas 12 function). */
function keLogin(req, res, isi) {
  const next = safeNext(req.query?.next, '');
  res.setHeader('Cache-Control', 'no-store');
  res.setHeader('Location', `${process.env.APP_URL || ''}/login?${new URLSearchParams({ ...isi, ...(next ? { next } : {}) })}`);
  return res.status(302).end();
}

async function masuk(req, res) {
  // no-store: respons ini membawa Set-Cookie sesi, proxy yang agresif tidak boleh menyimpannya.
  res.setHeader('Cache-Control', 'no-store');
  if (rejectCrossSite(req, res)) return;
  if (!/^application\/json\b/i.test(req.headers['content-type'] || '')) return res.status(415).json({ error: 'invalid_input', message: 'Content-Type harus application/json' });
  const token = typeof req.body?.token === 'string' ? req.body.token : '';
  if (!token) return res.status(400).json({ error: 'tautan' });
  const s = sesiBaru(req);
  // Satu statement: token terpakai, akun, dan sesinya jadi bersamaan atau tidak sama sekali. Jadi
  // galat di tengah jalan tidak menghanguskan token, dan dua kiriman kembar tidak bisa sama-sama lolos.
  const rows = await db()`
    WITH tok AS (
      UPDATE magic_tokens SET used_at = now()
      WHERE token_hash = ${hash(token)} AND used_at IS NULL AND expires_at > now()
      RETURNING email
    ), akun AS (
      INSERT INTO app_users(email, name) SELECT email, split_part(email, '@', 1) FROM tok
      ON CONFLICT (lower(email)) DO UPDATE SET updated_at = now()
      RETURNING id
    )
    INSERT INTO app_sessions(user_id, token_hash, expires_at, user_agent, ip_hash)
    SELECT id, ${s.tokenHash}::text, now() + interval '30 days', ${s.userAgent}::text, ${s.ipHash}::text FROM akun
    RETURNING user_id
  `;
  if (!rows[0]) return res.status(400).json({ error: 'tautan' });
  res.setHeader('Set-Cookie', s.cookie);
  // Tanpa next tetap /profile, titik yang memicu perkenalan untuk user baru.
  return res.status(200).json({ ok: true, next: safeNext(req.body?.next, '/profile') });
}

export default async function handler(req, res) {
  const post = req.method === 'POST';
  try {
    if (post) return await masuk(req, res);
    if (req.method !== 'GET' && req.method !== 'HEAD') {
      res.setHeader('Allow', 'GET, HEAD, POST');
      return res.status(405).json({ error: 'Method not allowed' });
    }
    if (req.query?.google === 'start') return googleStart(req, res);
    if (req.query?.google === 'callback') return await googleCallback(db(), req, res);
    const token = String(req.query?.token || '');
    return keLogin(req, res, token ? { masuk: token } : { galat: 'tautan' });
  } catch (e) {
    console.error(e);
    return post ? res.status(500).json({ error: 'server' }) : keLogin(req, res, { galat: 'server' });
  }
}
