import { db } from './_db.mjs';
import { tooManyWrites } from './_rate.mjs';
import { requireUser, computeXpCandidate, computeStars, PREVIEW_XP_FLAT, recomputeAllXp, syncTotalXp, tungguHasil, rejectCrossSite } from './_auth.mjs';
import { evaluateAchievements } from './_achievements.mjs';
import { SECTION_COUNT, levelsInSection, meetsSectionGate, sectionPercent } from './_sections.mjs';
import { LEVEL_UNLOCKS } from './_characters.mjs';

function todayInTz(tz) {
  try {
    return new Date().toLocaleDateString('en-CA', { timeZone: tz || 'Asia/Tokyo' }); // YYYY-MM-DD
  } catch {
    return new Date().toISOString().slice(0, 10);
  }
}

async function recomputeTotalXp(sql, userId) {
  // Gabungan level + ujian akhir (final_progress) — lihat recomputeAllXp di _auth.mjs.
  return recomputeAllXp(sql, userId);
}

async function applyStreak(sql, user) {
  const today = todayInTz(user.timezone);
  let nextStreak = user.streak_current;
  let increased = false;
  if (!user.last_active_date) {
    nextStreak = 1;
    increased = true;
  } else {
    const last = new Date(user.last_active_date).toISOString().slice(0, 10);
    if (last === today) {
      nextStreak = user.streak_current;
    } else {
      // Kemarin dihitung dari tanggal LOKAL user (today), bukan dari UTC. Dulu baris
      // ini pakai Date.now()-86400000 dalam UTC sementara `today` & last_active_date
      // dalam Asia/Tokyo: antara 00:00-08:59 JST tanggal UTC masih H-1, jadi yesterday
      // jadi H-2 dan streak orang yang belajar pagi selalu di-RESET ke 1.
      // Aritmetika kalender di atas string tanggal: selalu tepat satu hari, bebas DST.
      const yesterday = new Date(Date.parse(today + 'T00:00:00Z') - 86400000).toISOString().slice(0, 10);
      if (last === yesterday) {
        nextStreak = user.streak_current + 1;
        increased = true;
      } else {
        nextStreak = 1;
        increased = false; // reset, not really an "increase"
      }
    }
  }
  const nextLongest = Math.max(user.streak_longest, nextStreak);
  await sql`
    UPDATE app_users SET streak_current = ${nextStreak}, streak_longest = ${nextLongest},
      last_active_date = ${today}, updated_at = now()
    WHERE id = ${user.id}
  `;
  return { current: nextStreak, longest: nextLongest, increased };
}

async function buildSectionsMap(sql, userId) {
  const rows = await sql`SELECT section_id, level_id, status, best_score, stars, attempts, xp_earned, first_completed_at FROM level_progress WHERE user_id = ${userId}`;
  const byKey = new Map(rows.map(r => [`${r.section_id}-${r.level_id}`, r]));

  const sections = [];
  for (let s = 1; s <= SECTION_COUNT; s++) {
    const totalLevels = levelsInSection(s);
    const levels = [];
    let completedLevels = 0;
    for (let l = 1; l <= totalLevels; l++) {
      const rec = byKey.get(`${s}-${l}`);
      const status = rec?.status || (l === 1 ? 'available' : 'locked');
      if (rec?.status === 'completed') completedLevels++;
      // levelUnlocked = prasyarat resmi terpenuhi (level sebelumnya completed, atau ini level 1)
      const levelUnlocked = l === 1 || Boolean(byKey.get(`${s}-${l - 1}`)?.status === 'completed');
      levels.push({
        levelId: l,
        status,
        bestScore: rec?.best_score || 0,
        stars: rec?.stars || 0,
        attempts: rec?.attempts || 0,
        xpEarned: rec?.xp_earned || 0,
        // unlocked sekarang SELALU true (bisa dibuka/dilihat/dicoba) — preview kalau prasyarat belum lengkap.
        unlocked: true,
        levelUnlocked, // prasyarat resmi — dipakai FE utk tampilkan gembok "preview-only"
        firstCompletedAt: rec?.first_completed_at || null,
      });
    }
    const prevSectionUnlocked = s === 1;
    sections.push({
      sectionId: s,
      unlocked: true, // selalu bisa dibuka/dilihat
      sectionUnlockedOfficially: prevSectionUnlocked || null, // patched below
      completedLevels,
      totalLevels,
      percent: sectionPercent(completedLevels, s),
      levels,
    });
  }
  // second pass: prasyarat resmi section berdasar section sebelumnya >=80% completion.
  // Section tetap bisa dibuka & dicoba (preview) walau prasyarat belum lengkap.
  for (let i = 0; i < sections.length; i++) {
    if (i === 0) { sections[i].sectionUnlockedOfficially = true; continue; }
    const prev = sections[i - 1];
    // pakai meetsSectionGate (integer math), BUKAN prev.percent >= 80 — persen sudah
    // dibulatkan jadi bisa beda tipis dari gate resmi di POST.
    sections[i].sectionUnlockedOfficially = meetsSectionGate(prev.completedLevels, prev.sectionId);
    if (!sections[i].sectionUnlockedOfficially) {
      // section belum resmi terbuka -> semua levelnya jadi preview-only (levelUnlocked=false)
      sections[i].levels = sections[i].levels.map(lv => ({ ...lv, levelUnlocked: false }));
    }
  }
  return sections;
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
      const totalXp = await recomputeTotalXp(sql, user.id);
      const sections = await buildSectionsMap(sql, user.id);
      const recent = await sql`
        SELECT activity_date, xp_gained, levels_completed FROM daily_activity
        WHERE user_id = ${user.id} ORDER BY activity_date DESC LIMIT 14
      `;
      return res.status(200).json({
        userId: user.id,
        totalXp,
        streak: { current: user.streak_current, longest: user.streak_longest, lastActiveDate: user.last_active_date },
        sections,
        recentActivity: recent.map(r => ({ date: r.activity_date, xpGained: r.xp_gained, levelsCompleted: r.levels_completed })),
      });
    }

    if (req.method === 'POST') {
      const body = req.body || {};
      if (body.pemilik && body.pemilik !== user.id) return res.status(401).json({ error: 'Not signed in' }); // nilai milik akun lain, jangan dicatat ke akun ini
      const sectionId = Number(body.sectionId);
      const levelId = Number(body.levelId);
      const scoreClient = Number(body.score);
      const correctCount = Number(body.correctCount);
      const totalCount = Number(body.totalCount);
      const attemptId = String(body.attemptId || '');

      if (!Number.isInteger(sectionId) || sectionId < 1 || sectionId > SECTION_COUNT)
        return res.status(400).json({ error: 'invalid_input', message: 'sectionId out of range' });
      if (!Number.isInteger(levelId) || levelId < 1 || levelId > levelsInSection(sectionId))
        return res.status(400).json({ error: 'invalid_input', message: 'levelId out of range' });
      if (!attemptId) return res.status(400).json({ error: 'invalid_input', message: 'attemptId required' });
      // UUID wajib: tanpa ini attemptId sampah bikin PK error (500), bukan 400.
      if (!/^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i.test(attemptId))
        return res.status(400).json({ error: 'invalid_input', message: 'attemptId must be a UUID' });

      // Score selalu direkomputasi server-side dari correct/total — kedua field WAJIB.
      // Celah lama: omit keduanya dan scoreClient lolos mentah (klaim 100 tanpa bukti).
      if (!Number.isInteger(correctCount) || !Number.isInteger(totalCount) || correctCount < 0 || totalCount <= 0 || correctCount > totalCount)
        return res.status(400).json({ error: 'invalid_input', message: 'correctCount/totalCount required' });
      const score = Math.round((correctCount / totalCount) * 100);
      if (Number.isFinite(scoreClient) && Math.abs(score - scoreClient) > 1)
        return res.status(400).json({ error: 'invalid_input', message: 'score mismatch' });

      // Idempotency per attemptId, di-scope ke user: tanpa AND user_id, replay attemptId
      // user lain mengembalikan response mereka (bocor totalXp/streak orang lain).
      const ambil = () => sql`SELECT response FROM level_attempts WHERE attempt_id = ${attemptId} AND user_id = ${user.id}`;
      const simpan = (r) => sql`UPDATE level_attempts SET response = ${JSON.stringify(r)} WHERE attempt_id = ${attemptId} AND user_id = ${user.id}`;
      const lama = await tungguHasil(ambil);
      if (lama && !lama.pending) return res.status(200).json(lama);

      // check unlocked — sekarang cuma dipakai utk tentukan status resmi vs preview, BUKAN untuk blokir.
      const prevLevel = levelId > 1
        ? await sql`SELECT status FROM level_progress WHERE user_id=${user.id} AND section_id=${sectionId} AND level_id=${levelId - 1}`
        : [];
      const levelPrereqMet = levelId === 1 || prevLevel[0]?.status === 'completed';
      // section prereq: section sebelumnya >=80% completed (level 1 selalu boleh resmi)
      let sectionPrereqMet = sectionId === 1;
      if (!sectionPrereqMet) {
        // level_id dibatasi ke jumlah level nyata section itu: /api/progress/merge tidak
        // memvalidasi range, jadi bisa ada row level_id di luar range yang kalau ikut dihitung
        // bikin gate lolos palsu + beda dari completedLevels di buildSectionsMap.
        const prevSectionRows = await sql`SELECT status FROM level_progress WHERE user_id=${user.id} AND section_id=${sectionId - 1} AND level_id <= ${levelsInSection(sectionId - 1)} AND status='completed'`;
        sectionPrereqMet = meetsSectionGate(prevSectionRows.length, sectionId - 1);
      }
      const levelUnlockedOfficially = levelPrereqMet && sectionPrereqMet;

      const passedThisAttempt = score >= 60;

      // Baris kosong dibuat dulu supaya statement di bawah selalu punya baris untuk dikunci (attempts 0 =
      // belum pernah dicoba). Klaim attemptId, nilai, dan aktivitas harian lalu ditulis dalam SATU
      // statement (driver HTTP Neon: satu statement = satu transaksi), dan selisih XP dihitung dari baris
      // yang terkunci. Dulu dari SELECT terpisah, jadi sepuluh kiriman bersamaan menghitung XP mingguan
      // yang sama berkali-kali. Kiriman kembar (attemptId sama) tidak dapat baris klaim dan tidak menulis.
      // `lama` terisi = klaimnya sudah ada tapi yang pertama mati sebelum selesai: tinggal lanjutkan.
      if (!lama) await sql`
        INSERT INTO level_progress(user_id, section_id, level_id, status)
        VALUES (${user.id}, ${sectionId}, ${levelId}, ${levelUnlockedOfficially ? 'in_progress' : 'preview_attempt'})
        ON CONFLICT (user_id, section_id, level_id) DO NOTHING`;
      // Hasil statement klaim, atau (kalau attemptId-nya sudah diklaim) hasil kiriman yang pertama.
      const selesaikan = async (rows) => {
        if (rows?.[0]) return { row: rows[0], xpLama: rows[0].xp_lama, sudahSelesai: rows[0].status_lama === 'completed' };
        const p = lama || await tungguHasil(ambil);
        if (!p) return { konflik: true };
        if (!p.pending) return { jawab: p };
        const r = await sql`SELECT * FROM level_progress WHERE user_id=${user.id} AND section_id=${sectionId} AND level_id=${levelId}`;
        return { row: r[0], xpLama: p.xpLama, sudahSelesai: p.statusLama === 'completed' };
      };
      const balasAwal = (h) => h.konflik
        ? res.status(409).json({ error: 'attempt_conflict', message: 'attemptId sudah dipakai' })
        : res.status(200).json(h.jawab);

      if (!levelUnlockedOfficially) {
        // ===== PREVIEW ATTEMPT: prasyarat belum lengkap. Diterima, dikasih feedback, TAPI
        // tidak menghitung sebagai completed resmi & tidak memengaruhi unlock berikutnya. =====
        // XP latihan disimpan di preview_xp_earned dan tidak masuk total, jadi xpDelta-nya 0.
        const h = await selesaikan(lama ? null : await sql`
          WITH lama AS (
            SELECT id, xp_earned, status FROM level_progress
            WHERE user_id=${user.id} AND section_id=${sectionId} AND level_id=${levelId} FOR UPDATE
          ), klaim AS (
            INSERT INTO level_attempts(attempt_id, user_id, section_id, level_id, response, is_preview)
            SELECT ${attemptId}::uuid, ${user.id}::uuid, ${sectionId}::int, ${levelId}::int,
                   jsonb_build_object('pending', true, 'xpLama', lama.xp_earned, 'statusLama', lama.status), true FROM lama
            ON CONFLICT (attempt_id) DO NOTHING RETURNING attempt_id
          )
          UPDATE level_progress p SET
            last_score = ${score}::int,
            preview_best_score = GREATEST(p.preview_best_score, ${score}::int),
            preview_attempts = p.preview_attempts + 1,
            preview_xp_earned = GREATEST(p.preview_xp_earned, ${passedThisAttempt ? PREVIEW_XP_FLAT : 0}::int),
            last_attempt_at = now()
          FROM lama, klaim WHERE p.id = lama.id
          RETURNING p.*, lama.xp_earned AS xp_lama, lama.status AS status_lama`);
        if (!h.row) return balasAwal(h);
        const prow = h.row;
        const totalXp = await recomputeTotalXp(sql, user.id);

        const responseBody = {
          level: {
            sectionId, levelId, status: 'preview_attempt', bestScore: prow.preview_best_score,
            stars: 0, attempts: prow.preview_attempts, xpEarned: prow.preview_xp_earned,
          },
          xpDelta: 0,
          totalXp,
          streak: { current: user.streak_current, longest: user.streak_longest, increased: false },
          unlocked: { nextLevel: null, nextSection: null },
          isNewCompletion: false,
          isPreview: true,
          message: 'Level atau bab ini belum terbuka resmi, jadi percobaan kamu dicatat sebagai latihan.',
        };
        await simpan(responseBody);
        return res.status(200).json(responseBody);
      }

      // ===== RESMI: prasyarat terpenuhi. Completion pertama = XP penuh, replay = XP kecil (20%, min 2). =====
      const isCompleted = passedThisAttempt;
      // XP bergantung pada keadaan baris SAAT dikunci (sudah pernah selesai? percobaan pertama?), jadi
      // keempat kemungkinannya dihitung di sini dan SQL yang memilih.
      const xp = (attempts, isRepeat) => isCompleted ? computeXpCandidate({ score, attempts, isRepeat }) : 0;
      const h = await selesaikan(lama ? null : await sql`
        WITH lama AS (
          SELECT id, xp_earned, status, attempts FROM level_progress
          WHERE user_id=${user.id} AND section_id=${sectionId} AND level_id=${levelId} FOR UPDATE
        ), klaim AS (
          INSERT INTO level_attempts(attempt_id, user_id, section_id, level_id, response)
          SELECT ${attemptId}::uuid, ${user.id}::uuid, ${sectionId}::int, ${levelId}::int,
                 jsonb_build_object('pending', true, 'xpLama', lama.xp_earned, 'statusLama', lama.status) FROM lama
          ON CONFLICT (attempt_id) DO NOTHING RETURNING attempt_id
        ), naik AS (
          UPDATE level_progress p SET
            status = CASE WHEN p.status = 'completed' THEN 'completed' ELSE ${isCompleted ? 'completed' : 'in_progress'}::text END,
            best_score = GREATEST(p.best_score, ${score}::int),
            last_score = ${score}::int,
            stars = GREATEST(p.stars, ${computeStars(score)}::int),
            attempts = p.attempts + 1,
            xp_earned = GREATEST(p.xp_earned, CASE
              WHEN lama.status = 'completed' AND lama.attempts = 0 THEN ${xp(0, true)}::int
              WHEN lama.status = 'completed' THEN ${xp(1, true)}::int
              WHEN lama.attempts = 0 THEN ${xp(0, false)}::int
              ELSE ${xp(1, false)}::int END),
            first_completed_at = CASE WHEN ${isCompleted}::boolean THEN COALESCE(p.first_completed_at, now()) ELSE p.first_completed_at END,
            last_attempt_at = now()
          FROM lama, klaim WHERE p.id = lama.id
          RETURNING p.*, lama.xp_earned AS xp_lama, lama.status AS status_lama
        ), harian AS (
          INSERT INTO daily_activity(user_id, activity_date, xp_gained, levels_completed, attempts)
          SELECT user_id, ${todayInTz(user.timezone)}::date, xp_earned - xp_lama, 1, 1 FROM naik WHERE ${isCompleted}::boolean
          ON CONFLICT (user_id, activity_date) DO UPDATE SET
            xp_gained = daily_activity.xp_gained + EXCLUDED.xp_gained,
            levels_completed = daily_activity.levels_completed + 1,
            attempts = daily_activity.attempts + 1
        )
        SELECT * FROM naik`);
      if (!h.row) return balasAwal(h);
      const row = h.row;
      const xpDelta = row.xp_earned - h.xpLama;
      const totalXp = await syncTotalXp(sql, user.id);

      let streakResult = { current: user.streak_current, longest: user.streak_longest, increased: false };
      if (isCompleted) streakResult = await applyStreak(sql, user);

      // ===== Unlock karakter (doc 49/008): completion resmi menambah hitungan;
      // pasangan gender lain terbuka di 5 level, kinako di 15. Idempoten —
      // karakter yang sudah punya tidak pernah dobel. =====
      let newCharacters = [];
      if (isCompleted) {
        const cnt = await sql`SELECT COUNT(*)::int n FROM level_progress WHERE user_id=${user.id} AND status='completed'`;
        const done = cnt[0].n;
        const ownedRows = await sql`SELECT characters_unlocked FROM app_users WHERE id=${user.id}`;
        const owned = new Set(ownedRows[0]?.characters_unlocked || []);
        newCharacters = LEVEL_UNLOCKS.filter(u => done >= u.completed && !owned.has(u.id)).map(u => u.id);
        if (newCharacters.length)
          await sql`UPDATE app_users SET characters_unlocked=${[...owned, ...newCharacters]}, updated_at=now() WHERE id=${user.id}`;
      }

      // Achievement dievaluasi SETELAH semua stats (xp/streak/daily) tertulis
      // supaya engine melihat state final. Skipped kalau attempt gagal.
      // Hasil ikut ter-cache di level_attempts bersama responseBody — replay
      // attemptId yang sama tidak pernah mengevaluasi (apalagi mendobel) lagi.
      const newAchievements = isCompleted ? await evaluateAchievements(sql, user.id) : [];

      const nextLevelId = levelId < levelsInSection(sectionId) ? levelId + 1 : null;
      const responseBody = {
        level: {
          sectionId, levelId, status: row.status, bestScore: row.best_score,
          stars: row.stars, attempts: row.attempts, xpEarned: row.xp_earned,
        },
        xpDelta: Math.max(0, xpDelta),
        totalXp,
        streak: streakResult,
        unlocked: {
          nextLevel: nextLevelId ? { sectionId, levelId: nextLevelId } : null,
          nextSection: nextLevelId ? null : (sectionId < SECTION_COUNT ? { sectionId: sectionId + 1 } : null),
        },
        isNewCompletion: isCompleted && !h.sudahSelesai,
        newAchievements,
        newCharacters,
      };

      await simpan(responseBody);

      return res.status(200).json(responseBody);
    }

    if (req.method === 'DELETE') {
      const confirm = req.body?.confirm;
      if (confirm !== 'RESET') return res.status(400).json({ error: 'invalid_input', message: 'confirm: "RESET" required' });
      await sql`DELETE FROM level_progress WHERE user_id = ${user.id}`;
      await sql`DELETE FROM daily_activity WHERE user_id = ${user.id}`;
      // Reset harus total: achievement, bingkai avatar, & peringkat mingguan
      // ikut hilang — statistik yang di-reset tidak boleh terus memunculkan badge.
      await sql`DELETE FROM user_achievements WHERE user_id = ${user.id}`;
      await sql`DELETE FROM leaderboard_seen WHERE user_id = ${user.id}`;
      // total_xp TIDAK boleh di-nolkan mentah: final_progress tidak ikut dihapus di sini,
      // jadi total_xp=0 melanggar invariant SUM(level)+SUM(final) dan langsung muncul di
      // scripts/verify-consistency.mjs. Recompute — hasilnya 0 kalau user memang belum
      // pernah menyetor bagian ujian, dan tetap benar kalau pernah.
      const totalXp = await recomputeTotalXp(sql, user.id);
      await sql`UPDATE app_users SET total_xp = ${totalXp}, streak_current = 0, streak_longest = 0, last_active_date = NULL, avatar_frame = 'none' WHERE id = ${user.id}`;
      return res.status(200).json({ ok: true });
    }

    res.setHeader('Allow', 'GET, POST, DELETE');
    return res.status(405).json({ error: 'Method not allowed' });
  } catch (e) {
    console.error(e);
    return res.status(500).json({ error: 'server_error', message: 'Progress service unavailable' });
  }
}
