// Salinan harian database sebagai branch Neon.
//
// KENAPA ADA: paket gratis Neon cuma menyimpan riwayat 6 jam, jadi kalau data
// rusak atau terhapus dan baru ketahuan besoknya, tidak ada titik untuk kembali.
// Branch Neon itu salinan copy-on-write: dibuat seketika, tidak mengganggu
// database utama, dan isinya tetap tersimpan walau riwayat 6 jam sudah lewat.
// Tiap hari dibuat `backup-YYYY-MM-DD` (tanpa endpoint komputasi, jadi tidak
// makan jam komputasi) dan disisakan 7 yang terbaru.
//
// Memulihkan: buka Neon Console, pilih branch backup-<tanggal>, lalu "Restore"
// ke main atau jadikan branch itu default. Langkahnya ada di README.
//
// PENGAMAN: yang boleh dihapus HANYA branch yang namanya cocok persis dengan
// pola backup-YYYY-MM-DD dan bukan branch default. Branch lain tidak disentuh.
const API = 'https://console.neon.tech/api/v2';
const NAMA = /^backup-\d{4}-\d{2}-\d{2}$/;
const SIMPAN = 7;

// Dipanggil dari keepalive (bukan route sendiri: paket Hobby Vercel membatasi 12
// function per deployment, dan file berawalan _ tidak dihitung sebagai route).
export async function runBackup() {
  const key = process.env.NEON_API_KEY, project = process.env.NEON_PROJECT_ID;
  if (!key || !project) return { ok: false, error: 'backup_not_configured' };
  const call = async (path, init = {}) => {
    const r = await fetch(`${API}/projects/${project}${path}`, { ...init, headers: { Authorization: `Bearer ${key}`, 'Content-Type': 'application/json', Accept: 'application/json' } });
    if (!r.ok) throw new Error(`neon ${init.method || 'GET'} ${path} -> ${r.status}`);
    return r.json();
  };

  try {
    const { branches } = await call('/branches');
    const utama = branches.find(b => b.default);
    if (!utama) throw new Error('branch default tidak ditemukan');
    const hariIni = `backup-${new Date().toISOString().slice(0, 10)}`;
    let dibuat = false;
    if (!branches.some(b => b.name === hariIni)) {
      await call('/branches', { method: 'POST', body: JSON.stringify({ branch: { parent_id: utama.id, name: hariIni } }) });
      dibuat = true;
    }
    const lama = branches.filter(b => NAMA.test(b.name) && !b.default && b.name !== hariIni).sort((a, b) => b.name.localeCompare(a.name)).slice(SIMPAN - 1);
    const dihapus = [];
    for (const b of lama) { await call(`/branches/${b.id}`, { method: 'DELETE' }); dihapus.push(b.name); }
    return { ok: true, branch: hariIni, dibuat, dihapus };
  } catch (e) {
    console.error('backup gagal:', e.message);
    return { ok: false, error: 'backup_failed' };
  }
}
