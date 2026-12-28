import crypto from 'node:crypto';

export const hash = (v) => crypto.createHash('sha256').update(v).digest('hex');

export function cookieHeader(name, value, maxAgeSeconds) {
  const parts = [`${name}=${value}`, 'Path=/', `Max-Age=${maxAgeSeconds}`, 'HttpOnly', 'Secure', 'SameSite=Lax'];
  return parts.join('; ');
}

export function clearCookieHeader(name) {
  return cookieHeader(name, '', 0);
}

// Batas kiri (?:^|;\s*) WAJIB. Tanpa itu regexnya cocok di TENGAH nama cookie lain:
//   "lain_kaigo_session=SALAH; kaigo_session=BENAR"  ->  menangkap SALAH
// Cookie induk .wyna.dev ikut terkirim ke kaigo.wyna.dev, jadi satu cookie dari
// subdomain lain yang namanya kebetulan berakhiran kaigo_session cukup untuk bikin
// requireUser mencari hash token yang salah, tidak menemukannya, dan mengembalikan
// null — user terlihat "keluar sendiri" dan tidak bisa masuk lagi sampai cookienya
// dibersihkan manual. Gagalnya senyap: tidak ada galat, cuma 401 terus-menerus.
export function getSessionToken(req) {
  const raw = (req.headers.cookie || '').match(/(?:^|;\s*)kaigo_session=([^;]+)/)?.[1];
  return raw ? decodeURIComponent(raw) : null;
}

/* Lapis kedua anti-CSRF. Cookie sesi sudah SameSite=Lax, yang menahan POST lintas
   situs di semua browser arus utama — ini pengaman berikutnya, bukan penggantinya:
   berguna untuk browser lama dan untuk menutup celah kalau suatu saat cookie-nya
   diubah ke SameSite=None demi keperluan lain.
   Aturannya: kalau permintaan MEMBAWA Origin (browser selalu mengirimnya pada
   POST/PATCH/DELETE), asalnya wajib sama dengan host yang melayani. Permintaan
   tanpa Origin — curl, skrip smoke test, health check — dibiarkan lewat: yang
   begitu tidak membawa cookie korban, jadi bukan CSRF.
   Header host diambil dari x-forwarded-host dulu karena di belakang proxy Vercel
   `host` bisa berisi hostname internal. */
export function sameOrigin(req) {
  const origin = req.headers.origin;
  if (!origin) return true;
  const host = String(req.headers['x-forwarded-host'] || req.headers.host || '');
  try { return new URL(origin).host === host; } catch { return false; }
}

/** Tolak mutasi lintas situs. Kembalikan true kalau permintaan sudah ditolak. */
export function rejectCrossSite(req, res) {
  if (sameOrigin(req)) return false;
  res.status(403).setHeader('Cache-Control', 'no-store').json({ error: 'cross_site_blocked', message: 'Permintaan lintas situs ditolak' });
  return true;
}

/** Path tujuan setelah masuk. Hanya path relatif internal, selain itu pakai cadangan. */
export function safeNext(value, cadangan) {
  const next = String(value || '');
  return next.startsWith('/') && !next.startsWith('//') && !/[\\\u0000-\u001f]/.test(next) ? next : cadangan;
}

/** Buat sesi 30 hari dan kembalikan isi header Set-Cookie-nya. */
export async function issueSession(sql, req, userId) {
  const session = crypto.randomBytes(32).toString('base64url');
  const userAgent = String(req.headers['user-agent'] || '').slice(0, 255);
  const ipHash = hash(String(req.headers['x-forwarded-for'] || req.socket?.remoteAddress || ''));
  await sql`
    INSERT INTO app_sessions(user_id, token_hash, expires_at, user_agent, ip_hash)
    VALUES(${userId}, ${hash(session)}, now() + interval '30 days', ${userAgent}, ${ipHash})
  `;
  return cookieHeader('kaigo_session', session, 60 * 60 * 24 * 30);
}

// Loads authenticated user (full profile incl xp/streak). Returns null if not signed in / expired.
export async function requireUser(sql, req) {
  const raw = getSessionToken(req);
  if (!raw) return null;
  const rows = await sql`
    SELECT u.id, u.email, u.name, u.avatar_seed, u.timezone,
           u.total_xp, u.streak_current, u.streak_longest, u.last_active_date,
           u.handle, u.display_name, u.avatar_key, u.theme, u.gender,
           u.onboarded_step, u.visibility, u.avatar_frame, u.handle_changed_at, u.pref_final_mode,
           u.character_id, u.characters_unlocked
    FROM app_sessions s
    JOIN app_users u ON u.id = s.user_id
    WHERE s.token_hash = ${hash(raw)} AND s.expires_at > now() AND s.revoked_at IS NULL
  `;
  if (!rows[0]) return null;
  // sliding renewal touch
  await sql`UPDATE app_sessions SET last_seen_at = now() WHERE token_hash = ${hash(raw)}`;
  return rows[0];
}

// Jumlah section & level per section ada di ./_sections.mjs (SECTION_LEVELS).
// LEVELS_PER_SECTION lama dihapus: nilainya hardcoded 17 padahal cuma section 11
// yang punya 17 level, jadi 11 dari 13 section tidak pernah bisa lolos gate 80%.
export { SECTION_COUNT as SECTIONS, levelsInSection, meetsSectionGate, sectionPercent } from './_sections.mjs';

// Total XP gabungan: level_progress + final_progress. Semua recompute total_xp
// WAJIB lewat sini sejak ujian akhir punya xp_earned sendiri (api/final.mjs) —
// kalau final_progress tidak ikut dijumlahkan, total user turun lagi tiap submit
// level berikutnya. scripts/verify-consistency.mjs menjaga invariant yang sama.
export async function recomputeAllXp(sql, userId) {
  const rows = await sql`
    SELECT COALESCE((SELECT SUM(xp_earned) FROM level_progress WHERE user_id = ${userId}), 0)::int
         + COALESCE((SELECT SUM(xp_earned) FROM final_progress  WHERE user_id = ${userId}), 0)::int AS total`;
  return rows[0].total;
}

// isRepeat: true kalau level ini SUDAH pernah berstatus 'completed' sebelumnya (grinding ulang).
// Completion pertama kali dapat XP penuh; replay cuma dapat 20% (minimum 2 XP).
export function computeXpCandidate({ score, attempts, isRepeat = false }) {
  const base = 10;
  const bonusAkurasi = score >= 100 ? 10 : score >= 80 ? 5 : 0;
  const bonusFirstTry = attempts === 0 && score >= 80 ? 5 : 0;
  const full = base + bonusAkurasi + bonusFirstTry;
  if (!isRepeat) return full;
  return Math.max(2, Math.round(full * 0.2));
}

// XP kecil untuk preview attempt (level/section yang belum resmi terbuka) — insentif eksplorasi.
export const PREVIEW_XP_FLAT = 3;
// XP flat untuk practice/unlimited mode — tidak memengaruhi unlock/progress resmi.
export const PRACTICE_XP_FLAT = 1;

export function computeStars(score) {
  if (score >= 95) return 3;
  if (score >= 80) return 2;
  if (score >= 60) return 1;
  return 0;
}
