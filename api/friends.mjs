import { db } from './_db.mjs';
import { tooManyWrites } from './_rate.mjs';
import { requireUser, rejectCrossSite } from './_auth.mjs';
import { evaluateAchievements } from './_achievements.mjs';

// Sistem pertemanan — model SATU BARIS PER ARAH:
//   pending  : user_id meminta friend_id jadi teman
//   accepted : DUA baris (A→B dan B→A) — pertemanan sah selalu sepasang,
//              supaya query daftar teman tinggal satu arah per baris
//   blocked  : satu baris; yang memblokir = user_id
//
// Semua aksi memakai HANDLE target (bukan uuid) — handle adalah identitas
// publik yang dilihat & diketik user, dan tidak membocorkan ID internal.
//
// GET  /api/friends          → { friends, incoming, outgoing }
// GET  /api/friends?q=handle → cari user + status relasi (sebelum add)
// POST /api/friends          → body { action, handle }
//      action: request | accept | remove | block | unblock

// XP dan hari beruntun tidak ikut dikirim (field-nya tidak ada) kalau orangnya mematikan peringkat
// umum dan belum jadi teman: setelan itu berjanji cuma teman yang bisa melihatnya.
const publicUser = (u, teman = false) => ({
  handle: u.handle, displayName: u.display_name || u.handle,
  avatarKey: u.avatar_key, avatarFrame: u.avatar_frame,
  characterId: u.character_id || 'momo',
  ...(teman || u.visibility !== 'private' ? { totalXp: u.total_xp, streak: u.streak_current } : {}),
});

const rapikan = (h) => String(h || '').trim().toLowerCase();
// Pola yang sama dengan HANDLE_RE di profile.mjs dan CHECK di 006.
const sahHandle = (h) => /^[a-z0-9_]{4,14}$/.test(h);

async function resolveByHandle(sql, handle) {
  if (!sahHandle(handle)) return null;
  const rows = await sql`
    SELECT id, handle, display_name, avatar_key, avatar_frame, character_id, visibility, total_xp,
           CASE WHEN last_active_date >= (now() AT TIME ZONE timezone)::date - 1 THEN streak_current ELSE 0 END AS streak_current
    FROM app_users WHERE handle=${handle}`;
  return rows[0] || null;
}

async function pairRows(sql, a, b) {
  return sql`SELECT user_id, friend_id, status FROM friendships
    WHERE (user_id=${a} AND friend_id=${b}) OR (user_id=${b} AND friend_id=${a})`;
}

// Terima permintaan `dari` -> `ke` dalam satu statement. Baris yang sudah tidak pending (dibatalkan atau
// diblokir di saat yang sama) tidak dihidupkan lagi, dan blokir tidak pernah ditimpa.
async function terima(sql, dari, ke) {
  const r = await sql`
    WITH sah AS (
      UPDATE friendships SET status='accepted', updated_at=now()
      WHERE user_id=${dari} AND friend_id=${ke} AND status='pending' RETURNING user_id, friend_id
    )
    INSERT INTO friendships(user_id, friend_id, status) SELECT friend_id, user_id, 'accepted' FROM sah
    ON CONFLICT (user_id, friend_id) DO UPDATE SET status='accepted', updated_at=now() WHERE friendships.status <> 'blocked'
    RETURNING user_id`;
  return r.length > 0;
}

export default async function handler(req, res) {
  try {
    const sql = db();
    const user = await requireUser(sql, req);
    if (!user) return res.status(401).json({ error: 'Not signed in' });
    // Mutasi lintas situs ditolak (lapis kedua di luar cookie SameSite=Lax).
    if (req.method !== 'GET' && rejectCrossSite(req, res)) return;
    if (req.method !== 'GET' && await tooManyWrites(sql, res, user.id)) return;

    if (req.method === 'GET') {
      res.setHeader('Cache-Control', 'private, no-store');

      // Mode cari: ?q=handle — exact match, plus status relasi dengan user login.
      const q = rapikan(req.query?.q);
      if (q) {
        const target = await resolveByHandle(sql, q);
        if (!target) return res.status(200).json({ result: null });
        if (target.id === user.id) return res.status(200).json({ result: { ...publicUser(target, true), relationship: 'self' } });
        const rows = await pairRows(sql, user.id, target.id);
        const mine = rows.find(r => r.user_id === user.id), theirs = rows.find(r => r.user_id === target.id);
        // Diblokir orang lain: jawab seolah username-nya tidak ada. Dulu tampil tombol "Buka blokir"
        // yang tidak mungkin bekerja, sekaligus membocorkan siapa yang memblokir.
        if (theirs?.status === 'blocked' && mine?.status !== 'blocked') return res.status(200).json({ result: null });
        let relationship = 'none';
        if (mine?.status === 'blocked') relationship = 'blocked';
        else if (mine?.status === 'accepted' || theirs?.status === 'accepted') relationship = 'friend';
        else if (mine?.status === 'pending') relationship = 'outgoing';
        else if (theirs?.status === 'pending') relationship = 'incoming';
        return res.status(200).json({ result: { ...publicUser(target, relationship === 'friend'), relationship } });
      }

      // Daftar lengkap. Dua UNION (bukan CASE join): lebih gampang dibaca
      // dan tetap kena index friendships_user_idx / friendships_friend_idx.
      // u.character_id WAJIB ikut di ketiga query: publicUser() jatuh ke 'momo'
      // kalau kolomnya tidak ada, jadi tanpa ini SELURUH daftar teman tampil
      // sebagai Momo walaupun mereka memakai Yuki/Luna (search & leaderboard
      // sudah benar — cuma ketiga query inilah yang ketinggalan).
      const friends = await sql`
        SELECT u.handle, u.display_name, u.avatar_key, u.avatar_frame, u.character_id, u.visibility, u.total_xp,
               CASE WHEN u.last_active_date >= (now() AT TIME ZONE u.timezone)::date - 1 THEN u.streak_current ELSE 0 END AS streak_current
        FROM friendships f JOIN app_users u ON u.id = f.friend_id
        WHERE f.user_id=${user.id} AND f.status='accepted'
        UNION
        SELECT u.handle, u.display_name, u.avatar_key, u.avatar_frame, u.character_id, u.visibility, u.total_xp,
               CASE WHEN u.last_active_date >= (now() AT TIME ZONE u.timezone)::date - 1 THEN u.streak_current ELSE 0 END AS streak_current
        FROM friendships f JOIN app_users u ON u.id = f.user_id
        WHERE f.friend_id=${user.id} AND f.status='accepted'
        ORDER BY total_xp DESC, handle ASC`;
      // handle ASC wajib: kelas bug yang sama sudah diakui di komentar leaderboard.mjs.
      // ORDER BY total_xp saja tidak menentukan urutan dua teman yang XP-nya sama, dan
      // UNION melakukan dedupe lewat hash dulu sehingga urutan masuk ke sort ikut
      // iterasi hash table — daftar teman bisa berganti urutan tiap refresh tanpa ada
      // yang berubah, dan itu terbaca sebagai bug. handle dipakai karena id/created_at
      // tidak ikut di-SELECT jadi tidak sah dipakai di ORDER BY sesudah UNION.
      const incoming = await sql`
        SELECT u.handle, u.display_name, u.avatar_key, u.avatar_frame, u.character_id, u.visibility, u.total_xp,
               CASE WHEN u.last_active_date >= (now() AT TIME ZONE u.timezone)::date - 1 THEN u.streak_current ELSE 0 END AS streak_current, f.created_at
        FROM friendships f JOIN app_users u ON u.id = f.user_id
        WHERE f.friend_id=${user.id} AND f.status='pending' ORDER BY f.created_at DESC`;
      const outgoing = await sql`
        SELECT u.handle, u.display_name, u.avatar_key, u.avatar_frame, u.character_id, u.visibility, u.total_xp,
               CASE WHEN u.last_active_date >= (now() AT TIME ZONE u.timezone)::date - 1 THEN u.streak_current ELSE 0 END AS streak_current, f.created_at
        FROM friendships f JOIN app_users u ON u.id = f.friend_id
        WHERE f.user_id=${user.id} AND f.status='pending' ORDER BY f.created_at DESC`;
      return res.status(200).json({ friends: friends.map(u => publicUser(u, true)), incoming: incoming.map(u => publicUser(u)), outgoing: outgoing.map(u => publicUser(u)) });
    }

    if (req.method === 'POST') {
      const body = req.body || {};
      const action = String(body.action || '');
      const handle = rapikan(body.handle);
      if (!sahHandle(handle)) return res.status(400).json({ error: 'invalid_input', message: 'Username tidak valid' });
      const target = await resolveByHandle(sql, handle);
      if (!target) return res.status(404).json({ error: 'user_not_found', message: 'Handle tidak ditemukan' });
      if (target.id === user.id) return res.status(400).json({ error: 'invalid_input', message: 'Tidak bisa untuk diri sendiri' });
      const rows = await pairRows(sql, user.id, target.id);
      const mine = rows.find(r => r.user_id === user.id), theirs = rows.find(r => r.user_id === target.id);

      if (action === 'request') {
        if (theirs?.status === 'blocked') return res.status(404).json({ error: 'user_not_found', message: 'Handle tidak ditemukan' });
        if (mine?.status === 'blocked') return res.status(403).json({ error: 'blocked', message: 'Tidak bisa mengirim permintaan' });
        if (mine?.status === 'accepted' || theirs?.status === 'accepted') return res.status(409).json({ error: 'already_friends', message: 'Kalian sudah berteman' });
        if (mine?.status === 'pending') return res.status(409).json({ error: 'already_requested', message: 'Permintaan sudah dikirim' });
        // Dia sudah minta duluan → langsung sah tanpa round-trip kedua.
        let autoAccepted = theirs?.status === 'pending' && await terima(sql, target.id, user.id);
        if (!autoAccepted) {
          const kirim = await sql`
            INSERT INTO friendships(user_id, friend_id, status) SELECT ${user.id}::uuid, ${target.id}::uuid, 'pending'
            WHERE NOT EXISTS (SELECT 1 FROM friendships WHERE user_id=${target.id} AND friend_id=${user.id} AND status='blocked')
            ON CONFLICT (user_id, friend_id) DO NOTHING RETURNING id`;
          // Dua orang saling minta di saat yang sama: dua-duanya pending, jadi langsung disahkan.
          // Dikunci berurutan supaya dua permintaan itu tidak saling menunggu.
          if (kirim.length) autoAccepted = (await sql`
            WITH dua AS (
              SELECT id FROM friendships
              WHERE ((user_id=${user.id} AND friend_id=${target.id}) OR (user_id=${target.id} AND friend_id=${user.id})) AND status='pending'
              ORDER BY id FOR UPDATE
            )
            UPDATE friendships f SET status='accepted', updated_at=now() FROM dua
            WHERE f.id=dua.id AND (SELECT COUNT(*) FROM dua)=2 RETURNING f.id`).length > 0;
        }
        const newAchievements = await evaluateAchievements(sql, user.id);
        return res.status(200).json({ ok: true, autoAccepted, newAchievements });
      }

      if (action === 'accept') {
        if (!theirs || theirs.status !== 'pending') return res.status(409).json({ error: 'no_pending_request', message: 'Tidak ada permintaan masuk dari user ini' });
        if (!await terima(sql, target.id, user.id)) return res.status(409).json({ error: 'no_pending_request', message: 'Tidak ada permintaan masuk dari user ini' });
        const newAchievements = await evaluateAchievements(sql, user.id);
        return res.status(200).json({ ok: true, newAchievements });
      }

      if (action === 'remove') {
        await sql`DELETE FROM friendships WHERE (user_id=${user.id} AND friend_id=${target.id} AND status='accepted') OR (user_id=${target.id} AND friend_id=${user.id} AND status='accepted')`;
        return res.status(200).json({ ok: true });
      }

      if (action === 'decline') {
        // Tolak permintaan masuk: buang baris pending milik target.
        if (!theirs || theirs.status !== 'pending') return res.status(409).json({ error: 'no_pending_request', message: 'Tidak ada permintaan masuk dari user ini' });
        await sql`DELETE FROM friendships WHERE user_id=${target.id} AND friend_id=${user.id} AND status='pending'`;
        return res.status(200).json({ ok: true });
      }

      if (action === 'cancel') {
        // Batalkan permintaan keluar milik sendiri.
        if (!mine || mine.status !== 'pending') return res.status(409).json({ error: 'no_outgoing_request', message: 'Tidak ada permintaan keluar ke user ini' });
        await sql`DELETE FROM friendships WHERE user_id=${user.id} AND friend_id=${target.id} AND status='pending'`;
        return res.status(200).json({ ok: true });
      }

      if (action === 'block') {
        // Urutannya penting: tulis blokir DULU, baru buang baris arah sebaliknya. Dulu DELETE dulu, dan
        // 'accept' yang jalan bersamaan menulis lagi baris yang baru dihapus, jadi orang yang diblokir
        // tetap muncul sebagai teman. ON CONFLICT menunggu 'accept' itu selesai, lalu DELETE melihatnya.
        // Baris 'blocked' milik target TIDAK PERNAH dibuang: kalau dibuang, A yang diblokir B cukup
        // mengirim block lalu unblock untuk melepas blokir B tanpa jejak.
        await sql`INSERT INTO friendships(user_id, friend_id, status) VALUES(${user.id}, ${target.id}, 'blocked')
          ON CONFLICT (user_id, friend_id) DO UPDATE SET status='blocked', updated_at=now()`;
        await sql`DELETE FROM friendships WHERE user_id=${target.id} AND friend_id=${user.id} AND status <> 'blocked'`;
        return res.status(200).json({ ok: true });
      }

      if (action === 'unblock') {
        await sql`DELETE FROM friendships WHERE user_id=${user.id} AND friend_id=${target.id} AND status='blocked'`;
        return res.status(200).json({ ok: true });
      }

      return res.status(400).json({ error: 'invalid_input', message: 'action: request | accept | decline | cancel | remove | block | unblock' });
    }

    res.setHeader('Allow', 'GET, POST');
    return res.status(405).json({ error: 'Method not allowed' });
  } catch (e) {
    console.error(e);
    return res.status(500).json({ error: 'server_error', message: 'Friends service unavailable' });
  }
}
