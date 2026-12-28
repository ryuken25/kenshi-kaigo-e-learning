// Masuk dengan Google (OAuth authorization code + PKCE). Berkas pembantu, dipanggil dari
// api/auth/verify.mjs karena paket Hobby membatasi 12 function. Alamat publiknya
// /api/auth/google/start dan /api/auth/google/callback, lihat rewrites di vercel.json.
import crypto from 'node:crypto';
import { hash, cookieHeader, clearCookieHeader, issueSession, safeNext } from './_auth.mjs';
import { takeRate } from './_rate.mjs';

const COOKIE = 'kaigo_oauth';
const acak = (n) => crypto.randomBytes(n).toString('base64url');
const sama = (a, b) => {
  const x = Buffer.from(String(a || '')), y = Buffer.from(String(b || ''));
  return x.length > 0 && x.length === y.length && crypto.timingSafeEqual(x, y);
};
const asal = (req) => process.env.APP_URL || `https://${req.headers.host}`;
const callbackUrl = (req) => `${asal(req)}/api/auth/google/callback`;

function bacaCookie(req) {
  const raw = (req.headers.cookie || '').match(/(?:^|;\s*)kaigo_oauth=([^;]+)/)?.[1];
  try { return JSON.parse(Buffer.from(raw, 'base64url').toString('utf8')) || {}; } catch { return {}; }
}

function alihkan(res, url, cookies) {
  res.setHeader('Cache-Control', 'no-store');
  res.setHeader('Set-Cookie', cookies);
  res.setHeader('Location', url);
  return res.status(302).end();
}

export function googleStart(req, res) {
  if (!process.env.GOOGLE_CLIENT_ID || !process.env.GOOGLE_CLIENT_SECRET) throw new Error('GOOGLE_CLIENT_ID atau GOOGLE_CLIENT_SECRET belum diisi');
  const simpan = { state: acak(32), verifier: acak(48), nonce: acak(32), next: safeNext(req.query?.next, '') };
  const url = new URL('https://accounts.google.com/o/oauth2/v2/auth');
  url.search = new URLSearchParams({
    client_id: process.env.GOOGLE_CLIENT_ID,
    redirect_uri: callbackUrl(req),
    response_type: 'code',
    scope: 'openid email profile',
    state: simpan.state,
    nonce: simpan.nonce,
    code_challenge: crypto.createHash('sha256').update(simpan.verifier).digest('base64url'),
    code_challenge_method: 'S256',
    prompt: 'select_account',
  }).toString();
  return alihkan(res, url.toString(), cookieHeader(COOKIE, Buffer.from(JSON.stringify(simpan)).toString('base64url'), 600));
}

// ID token diterima langsung dari Google lewat TLS, jadi tanda tangannya tidak perlu dicek
// lagi (OpenID Connect Core 3.1.3.7). Isinya tetap wajib cocok.
export function bacaIdToken(idToken, { clientId, nonce, now = Date.now() }) {
  const isi = JSON.parse(Buffer.from(String(idToken).split('.')[1] || '', 'base64url').toString('utf8'));
  if (!['accounts.google.com', 'https://accounts.google.com'].includes(isi.iss)) throw new Error('iss salah');
  if (isi.aud !== clientId) throw new Error('aud salah');
  if (!(isi.exp * 1000 > now)) throw new Error('token kedaluwarsa');
  if (!sama(isi.nonce, nonce)) throw new Error('nonce salah');
  if (!isi.sub || !isi.email || isi.email_verified !== true) throw new Error('email belum diverifikasi Google');
  return { sub: String(isi.sub), email: String(isi.email).trim().toLowerCase(), name: String(isi.name || '').trim().slice(0, 80) };
}

// Akun lama disambungkan lewat email yang sudah diverifikasi Google, jadi progresnya tetap ada.
export async function akunGoogle(sql, { sub, email, name }) {
  const lama = await sql`SELECT id FROM app_users WHERE google_sub = ${sub}`;
  if (lama[0]) return lama[0].id;
  let rows;
  try {
    rows = await sql`
    INSERT INTO app_users(email, name, google_sub)
    VALUES(${email}, ${name || email.split('@')[0]}, ${sub})
    ON CONFLICT (lower(email)) DO UPDATE SET google_sub = EXCLUDED.google_sub, updated_at = now()
      WHERE app_users.google_sub IS NULL OR app_users.google_sub = EXCLUDED.google_sub
    RETURNING id
  `;
  } catch (e) {
    // Dua kali masuk pertama yang bersamaan: yang kalah menabrak index unik google_sub, padahal
    // akunnya baru saja dibuat oleh yang menang.
    if (e.code !== '23505') throw e;
    rows = await sql`SELECT id FROM app_users WHERE google_sub = ${sub}`;
  }
  if (!rows[0]) throw new Error('email ini sudah tersambung ke akun Google lain');
  return rows[0].id;
}

export async function googleCallback(sql, req, res) {
  const simpan = bacaCookie(req), next = safeNext(simpan.next, '');
  const gagal = (kode) => alihkan(res, `${asal(req)}/login?galat=${kode}${next ? `&next=${encodeURIComponent(next)}` : ''}`, clearCookieHeader(COOKIE));
  if (req.query?.error) return gagal(req.query.error === 'access_denied' ? 'batal' : 'google');
  try {
    if (!sama(req.query?.state, simpan.state)) throw new Error('state salah');
    const ip = String(req.headers['x-forwarded-for'] || req.socket?.remoteAddress || '').split(',')[0].trim() || 'unknown';
    if (!(await takeRate(sql, `go:i:${hash(`ip:${ip}`)}`, 30, 600))) throw new Error('terlalu sering');
    const r = await fetch('https://oauth2.googleapis.com/token', {
      method: 'POST',
      headers: { 'Content-Type': 'application/x-www-form-urlencoded' },
      body: new URLSearchParams({
        client_id: process.env.GOOGLE_CLIENT_ID,
        client_secret: process.env.GOOGLE_CLIENT_SECRET,
        code: String(req.query?.code || ''),
        code_verifier: String(simpan.verifier || ''),
        grant_type: 'authorization_code',
        redirect_uri: callbackUrl(req),
      }),
      signal: AbortSignal.timeout(10000),
    });
    if (!r.ok) throw new Error(`token ditolak Google (${r.status})`);
    const profil = bacaIdToken((await r.json()).id_token, { clientId: process.env.GOOGLE_CLIENT_ID, nonce: simpan.nonce });
    const sesi = await issueSession(sql, req, await akunGoogle(sql, profil));
    return alihkan(res, `${asal(req)}${next || '/profile'}`, [sesi, clearCookieHeader(COOKIE)]);
  } catch (e) {
    console.error('masuk Google gagal:', e.message);
    return gagal('google');
  }
}
