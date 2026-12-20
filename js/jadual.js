// Logik Jadual Waktu CikguHub (tanpa DOM, boleh diuji dengan node).
export const HARI = ['Ahad', 'Isnin', 'Selasa', 'Rabu', 'Khamis', 'Jumaat', 'Sabtu'];
export const hariSekolah = kumpulan => kumpulan === 'A' ? [0, 1, 2, 3, 4] : [1, 2, 3, 4, 5];
export const jm = t => String(t).slice(0, 5);
export const minit = t => { const [h, m] = String(t).split(':').map(Number); return h * 60 + m; };
export const rehat = s => /^(rehat|perhimpunan|solat|makan)/i.test(s.subjek || '');

// ---------- padanan nama guru ----------
const GELARAN = new Set(['cg', 'cikgu', 'en', 'encik', 'pn', 'puan', 'cik', 'ust', 'ustaz', 'ustazah', 'ustzh', 'tn', 'tuan', 'hj', 'haji', 'hjh', 'hajah', 'dr', 'sr', 'ir', 'gb', 'pk', 'gpk', 'mr', 'mrs', 'ms', 'miss']);
const SAMA = { muhammad: 'mohd', muhamad: 'mohd', mohamad: 'mohd', mohammad: 'mohd', mohamed: 'mohd', md: 'mohd', abdul: 'abd', abd: 'abd', nur: 'nur', noor: 'nur', siti: 'siti' };
const token = s => String(s || '').toLowerCase().replace(/[^a-z0-9\s]/g, ' ').split(/\s+/).filter(Boolean);
// nama guru → token nama sendiri (sebelum bin/binti/a/l/a/p)
function tokenNama(nama) {
  const t = token(nama);
  const i = t.findIndex(x => ['bin', 'binti', 'bt', 'b', 'bte', 'al', 'ap', 'anak'].includes(x));
  return (i > 0 ? t.slice(0, i) : t).filter(x => !GELARAN.has(x)).map(x => SAMA[x] ?? x);
}
const inisial = nama => tokenNama(nama).map(x => x[0]).join('');

// Pulang { id, skor } guru paling sepadan, atau null
export function padanGuru(mentah, senarai) {
  if (!mentah) return null;
  const raw = String(mentah).trim();
  const t = token(raw).filter(x => !GELARAN.has(x)).map(x => SAMA[x] ?? x);
  if (!t.length) return null;
  let terbaik = null, kedua = 0;
  for (const g of senarai) {
    const tg = tokenNama(g.nama), penuh = token(g.nama).map(x => SAMA[x] ?? x);
    let skor = 0;
    if (t.length === 1 && /^[a-z]{2,4}$/.test(t[0]) && raw.replace(/[^A-Za-z]/g, '') === raw.replace(/[^A-Za-z]/g, '').toUpperCase() && inisial(g.nama) === t[0]) skor = 0.9; // kod inisial cth. "AF"
    else {
      const kena = t.filter(x => tg.includes(x) || (x.length >= 3 && penuh.includes(x))).length;
      skor = kena / t.length;
      if (kena && kena === tg.length) skor += 0.2;          // semua nama sendiri disebut
      if (kena && t.length === 1 && tg.length > 1) skor -= 0.25; // hanya satu perkataan → kurang pasti
    }
    if (!terbaik || skor > terbaik.skor) { kedua = terbaik?.skor ?? 0; terbaik = { id: g.id, skor }; }
    else if (skor > kedua) kedua = skor;
  }
  if (!terbaik || terbaik.skor < 0.5 || terbaik.skor - kedua < 0.15) return null; // tiada / tidak unik
  return terbaik;
}

// ---------- gabung hasil AI dari banyak halaman ----------
const norm = s => String(s || '').toLowerCase().replace(/\s+/g, ' ').trim();
export function gabungHalaman(halaman) {
  const peta = new Map();
  for (const h of halaman) {
    for (const s of h.slot || []) {
      const kelas = s.kelas || (h.jenis === 'kelas' ? h.pemilik : null) || null;
      const guru = s.guru || (h.jenis === 'guru' ? h.pemilik : null) || null;
      const r = rehat(s);
      const kunci = [s.hari, s.mula, s.tamat, r ? '' : norm(kelas), norm(s.subjek), r ? '' : norm(guru) && !kelas ? norm(guru) : ''].join('|');
      const ada = peta.get(kunci);
      if (ada) { ada.guru ||= guru; ada.bilik ||= s.bilik || null; ada.kelas ||= kelas; continue; }
      peta.set(kunci, { hari: s.hari, mula: s.mula, tamat: s.tamat, subjek: s.subjek, kelas: r ? null : kelas, guru: r ? null : guru, bilik: s.bilik || null });
    }
  }
  return [...peta.values()].sort((a, b) => a.hari - b.hari || a.mula.localeCompare(b.mula) || norm(a.kelas).localeCompare(norm(b.kelas)));
}

// ---------- grid ----------
// Lajur = selang antara setiap sempadan masa. Pulang { sempadan:[min], slot dengan c0/c1 }
export function binaGrid(slot) {
  const b = [...new Set(slot.flatMap(s => [minit(s.mula), minit(s.tamat)]))].sort((x, y) => x - y);
  const idx = new Map(b.map((m, i) => [m, i]));
  return { sempadan: b, slot: slot.map(s => ({ ...s, c0: idx.get(minit(s.mula)), c1: idx.get(minit(s.tamat)) })) };
}

// warna lembut tetap bagi setiap subjek
const PALET = [['#EDE9FE', '#5B21B6'], ['#DBEAFE', '#1E40AF'], ['#DCFCE7', '#166534'], ['#FEF3C7', '#92400E'], ['#FCE7F3', '#9D174D'], ['#CFFAFE', '#155E75'], ['#FFEDD5', '#9A3412'], ['#E0E7FF', '#3730A3'], ['#ECFCCB', '#3F6212'], ['#FEE2E2', '#991B1B']];
export function warnaSubjek(subjek) {
  let h = 0; for (const c of norm(subjek)) h = (h * 31 + c.charCodeAt(0)) >>> 0;
  return PALET[h % PALET.length];
}
