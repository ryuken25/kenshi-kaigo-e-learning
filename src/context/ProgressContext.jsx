import React, { createContext, useContext, useEffect, useRef, useState, useCallback } from 'react';
import { useAuth } from './AuthContext.jsx';
import { bacaAntreUjian, kirimAntreUjian } from '../lib/antreUjian.js';

const ProgressContext = createContext(null);

const GUEST_KEY = 'kaigoKittyProgress';
const CLIENT_ID_KEY = 'kaigoKittyClientId';

// Bentuknya DINORMALISASI, bukan cuma di-try/catch. JSON.parse cuma melempar untuk
// JSON rusak; `null`, `5`, `[]`, atau `{"xp":7}` semuanya di-parse dengan sukses lalu
// bikin `guest.done[key] = ...` di submitAttempt melempar TypeError. Lemparan itu
// terjadi DI DALAM catch-nya jalur gagal-jaringan, jadi promise submitAttempt reject,
// setSaving(false) di Quiz.doSubmit tidak pernah jalan, dan tombolnya nyangkut di
// "Menyimpan…" selamanya tanpa pesan error apa pun.
/* Nilai yang gagal terkirim (internet putus, sesi habis). Dikirim ulang dengan attemptId yang
   sama, jadi server tidak pernah menghitungnya dua kali. Tiap baris menyimpan pemiliknya. */
const ANTRE_KEY = 'kk_nilai_antre';
const bacaAntre = () => { try { const a = JSON.parse(localStorage.getItem(ANTRE_KEY) || '[]'); return Array.isArray(a) ? a.filter(x => x?.kirim?.attemptId) : []; } catch { return []; } };
const tulisAntre = (a) => { try { a.length ? localStorage.setItem(ANTRE_KEY, JSON.stringify(a.slice(-50))) : localStorage.removeItem(ANTRE_KEY); } catch { /* kuota / storage mati */ } };
const buangAntre = (id) => tulisAntre(bacaAntre().filter(x => x.kirim.attemptId !== id));
// `pemilik` membuat server menolak (401) kalau yang sedang masuk di browser ini ternyata akun lain.
const kirimNilai = (pemilik, kirim) => fetch('/api/progress', {
  method: 'POST', headers: { 'Content-Type': 'application/json' }, credentials: 'same-origin', body: JSON.stringify({ ...kirim, pemilik }), signal: AbortSignal.timeout?.(20000),
});
const tunggu = (ms) => new Promise(r => setTimeout(r, ms));

export function readGuestProgress() {
  let p = null;
  try { p = JSON.parse(localStorage.getItem(GUEST_KEY) || 'null'); } catch { /* JSON rusak */ }
  if (!p || typeof p !== 'object' || Array.isArray(p)) p = {};
  return {
    ...p,
    done: (p.done && typeof p.done === 'object' && !Array.isArray(p.done)) ? p.done : {},
    xp: Number.isFinite(p.xp) ? p.xp : 0,
    streak: Number.isFinite(p.streak) ? p.streak : 0,
  };
}

export function saveGuestProgress(p) {
  // Kuota penuh / storage dimatikan (Safari private) melempar di setItem. Sama seperti
  // di atas: kalau dibiarkan naik, tombol submit quiz nyangkut. Progres lokal hilang,
  // tapi UI tetap memberi feedback yang benar.
  try { localStorage.setItem(GUEST_KEY, JSON.stringify(p)); } catch { /* kuota / storage mati */ }
  dispatchEvent(new Event('kk-progress-changed'));
}

function getOrCreateClientId() {
  let id = localStorage.getItem(CLIENT_ID_KEY);
  if (!id) {
    id = crypto.randomUUID ? crypto.randomUUID() : `c-${Date.now()}-${Math.random().toString(16).slice(2)}`;
    localStorage.setItem(CLIENT_ID_KEY, id);
  }
  return id;
}

export function ProgressProvider({ children }) {
  const { user, status, isAuthenticated, refresh: refreshAuth } = useAuth(), userId = user?.id;
  const [serverProgress, setServerProgress] = useState(null);
  const [guestProgress, setGuestProgress] = useState(readGuestProgress);
  const [loading, setLoading] = useState(true);
  const [gagal, setGagal] = useState(false);
  const [mergedForSession, setMergedForSession] = useState(false);

  const fetchServerProgress = useCallback(async () => {
    try {
      const r = await fetch('/api/progress', { credentials: 'same-origin' });
      if (r.status === 401) { setServerProgress(null); await refreshAuth(); return; }
      if (!r.ok) throw new Error('progres ' + r.status);
      setServerProgress(await r.json());
      setGagal(false);
    } catch {
      // Data terakhir yang berhasil dimuat tetap dipakai, jangan ditimpa kosong.
      setGagal(true);
    }
  }, [refreshAuth]);

  // Satu putaran pada satu waktu. Urutannya dijaga, karena level berikutnya baru dihitung resmi
  // kalau level sebelumnya sudah sampai di server.
  const putaran = useRef(null);
  const kirimAntrean = useCallback(() => putaran.current ??= (async () => {
    let ada = false, sesi = false;
    for (const x of bacaAntre().filter(x => x.user === userId)) {
      try {
        const r = await kirimNilai(userId, x.kirim);
        if (r.status === 401) sesi = true;
        // Nilai yang lima kali ditolak server yang bermasalah tidak boleh menahan nilai lain di belakangnya.
        if (r.status >= 500 && (x.coba || 0) >= 5) continue;
        if (r.status >= 500) tulisAntre(bacaAntre().map(y => y.kirim.attemptId === x.kirim.attemptId ? { ...y, coba: (y.coba || 0) + 1 } : y));
        if (r.status === 401 || r.status === 429 || r.status >= 500) break;
        buangAntre(x.kirim.attemptId); ada = true;
      } catch { break; }
    }
    if (!sesi && await kirimAntreUjian(userId)) ada = true;
    return { ada, sesi };
  })().finally(() => { putaran.current = null; }), [userId]);

  const mergeGuestIntoAccount = useCallback(async () => {
    const guest = readGuestProgress();
    const entries = Object.entries(guest.done || {}).map(([key, val]) => {
      const [sectionId, levelId] = key.split('-').map(Number);
      return { sectionId, levelId, bestScore: typeof val === 'object' ? (val.score || 100) : 100, attempts: 1 };
    });
    if (entries.length === 0) return;
    const clientId = getOrCreateClientId();
    try {
      const r = await fetch('/api/progress/merge', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        credentials: 'same-origin',
        body: JSON.stringify({ clientId, entries }),
      });
      const d = await r.json();
      if (r.ok && !d.alreadyMerged) {
        localStorage.removeItem(GUEST_KEY);
        setGuestProgress(readGuestProgress());
      }
    } catch {
      // offline / failed — keep guest progress, will retry next login
    }
  }, []);

  useEffect(() => {
    if (status === 'loading') return;
    setLoading(true);
    (async () => {
      if (status === 'authenticated') {
        if (!mergedForSession) {
          await mergeGuestIntoAccount();
          setMergedForSession(true);
          await kirimAntrean();
        }
        await fetchServerProgress();
      } else {
        setServerProgress(null);
      }
      setLoading(false);
    })();
  }, [status, mergedForSession, mergeGuestIntoAccount, fetchServerProgress, kirimAntrean]);

  // Internet kembali: kirim nilai yang tertahan, dan muat progres kalau tadi gagal.
  useEffect(() => {
    if (!isAuthenticated) return;
    const f = async () => { if (document.visibilityState === 'hidden' || !gagal && ![...bacaAntre(), ...bacaAntreUjian()].some(x => x.user === userId)) return; const { ada, sesi } = await kirimAntrean(); if (ada || sesi || gagal) { await fetchServerProgress(); await refreshAuth(); } };
    addEventListener('online', f); document.addEventListener('visibilitychange', f);
    return () => { removeEventListener('online', f); document.removeEventListener('visibilitychange', f); };
  }, [isAuthenticated, userId, gagal, kirimAntrean, fetchServerProgress, refreshAuth]);

  useEffect(() => {
    const onStorage = () => setGuestProgress(readGuestProgress());
    addEventListener('storage', onStorage);
    addEventListener('kk-progress-changed', onStorage);
    return () => { removeEventListener('storage', onStorage); removeEventListener('kk-progress-changed', onStorage); };
  }, []);

  // submit a completed quiz attempt; returns server response for authenticated users
  const submitAttempt = useCallback(async ({ sectionId, levelId, correctCount, totalCount, score, durationMs, attemptId }) => {
    if (isAuthenticated) {
      const kirim = { sectionId, levelId, score, correctCount, totalCount, durationMs, attemptId };
      const tertahan = () => bacaAntre().some(x => x.user === userId && x.kirim.attemptId !== attemptId && (x.coba || 0) < 5);
      try {
        if (tertahan()) { const { sesi } = await kirimAntrean(); if (tertahan()) throw new Error(sesi ? 'not_signed_in' : 'antre'); }
        const r = await kirimNilai(userId, kirim);
        if (r.status === 401) throw new Error('not_signed_in');
        const d = await r.json();
        if (!r.ok) throw new Error(d.message || d.error || 'progress_failed');
        buangAntre(attemptId);
        // Angka terbaru ditunggu sebentar saja: nilainya sudah tersimpan, layar tidak boleh ikut macet.
        await Promise.race([Promise.all([fetchServerProgress(), refreshAuth()]), tunggu(2500)]);
        return { ok: true, data: d };
      } catch (e) {
        if (!bacaAntre().some(x => x.kirim.attemptId === attemptId)) tulisAntre([...bacaAntre(), { user: userId, kirim }]);
        return { ok: false, error: e.message };
      }
    } else {
      const guest = readGuestProgress();
      guest.done[`${sectionId}-${levelId}`] = { score };
      guest.xp = (guest.xp || 0) + Math.max(10, Math.round(score / 10) * 10);
      saveGuestProgress(guest);
      setGuestProgress(guest);
      return { ok: true, guest: true, data: { xpDelta: Math.max(10, Math.round(score / 10) * 10) } };
    }
  }, [isAuthenticated, userId, kirimAntrean, fetchServerProgress, refreshAuth]);

  const totalXp = isAuthenticated ? (serverProgress?.totalXp ?? 0) : (guestProgress.xp ?? 0);
  const streakCurrent = isAuthenticated ? (serverProgress?.streak?.current ?? 0) : (guestProgress.streak ?? 0);
  const completedCount = isAuthenticated
    ? (serverProgress?.sections?.reduce((a, s) => a + s.completedLevels, 0) ?? 0)
    : Object.keys(guestProgress.done || {}).length;

  return (
    <ProgressContext.Provider value={{
      isAuthenticated, loading, gagal: gagal && !serverProgress, serverProgress, guestProgress,
      totalXp, streakCurrent, completedCount,
      submitAttempt, refresh: fetchServerProgress,
    }}>
      {children}
    </ProgressContext.Provider>
  );
}

export function useProgress() {
  const ctx = useContext(ProgressContext);
  if (!ctx) throw new Error('useProgress must be used within ProgressProvider');
  return ctx;
}
