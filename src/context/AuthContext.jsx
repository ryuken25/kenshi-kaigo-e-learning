import React, { createContext, useContext, useEffect, useState, useCallback } from 'react';

const AuthContext = createContext(null);

/* Data ujian di localStorage milik satu akun. Kalau akun lain masuk di browser yang sama,
   sisa jawaban akun sebelumnya dibuang supaya tidak ikut terkirim ke akun baru. */
const PEMILIK='kk_pemilik',MILIK_AKUN=['kk_final_progress','kk_final_merged','kk_ujian_draf','kk_unlimited_count','kk_ujian_antre','kk_istilah_dilihat','kk_laporan_diakui'];
function cekPemilik(id){
  try{const lama=localStorage.getItem(PEMILIK);if(lama&&lama!==id)MILIK_AKUN.forEach(k=>localStorage.removeItem(k));localStorage.setItem(PEMILIK,id)}catch{}
}

export function AuthProvider({ children }) {
  const [user, setUser] = useState(null);
  const [status, setStatus] = useState('loading'); // loading | authenticated | guest | gagal

  const fetchSession = useCallback(async () => {
    try {
      const r = await fetch('/api/auth/session', { credentials: 'same-origin' });
      if (!r.ok) throw new Error('sesi ' + r.status);
      const d = await r.json();
      if (d.user) {
        cekPemilik(d.user.id);
        setUser(d.user);
        setStatus('authenticated');
      } else {
        setUser(null);
        setStatus('guest');
      }
    } catch {
      // Internet putus atau server bermasalah BUKAN berarti sesinya habis. Yang sudah masuk tetap
      // masuk; yang baru membuka halaman melihat tombol muat ulang, bukan dilempar ke /login.
      setStatus(s => s === 'authenticated' ? s : 'gagal');
    }
  }, []);

  useEffect(() => { fetchSession(); }, [fetchSession]);

  const logout = useCallback(async () => {
    // Kalau server tidak menjawab, sesinya masih hidup: jangan pura-pura sudah keluar.
    try { if (!(await fetch('/api/auth/session', { method: 'DELETE', credentials: 'same-origin' })).ok) return false; } catch { return false; }
    // Halaman dimuat ulang penuh supaya data akun ini juga hilang dari memori.
    window.location.replace('/');
    return true;
  }, []);

  return (
    <AuthContext.Provider value={{ user, status, isAuthenticated: status === 'authenticated', refresh: fetchSession, logout }}>
      {children}
    </AuthContext.Provider>
  );
}

export function useAuth() {
  const ctx = useContext(AuthContext);
  if (!ctx) throw new Error('useAuth must be used within AuthProvider');
  return ctx;
}
