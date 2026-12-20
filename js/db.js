import { createClient } from 'https://esm.sh/@supabase/supabase-js@2';

// kunci publishable: selamat di pelayar, data dilindungi RLS
export const sb = createClient('https://lfcymxxvtjbivvhsjcdp.supabase.co', 'sb_publishable_d9fEiT0vk1nR7lwz7KvXAQ_jqVZP5so');

export const ini = n => { const w = n.trim().split(/\s+/); return (w.length > 1 ? w[0][0] + w[1][0] : n.slice(0, 2)).toUpperCase(); };
export const esc = s => String(s ?? '').replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
export const safeUrl = u => /^https?:\/\//i.test(u) ? u : '#'; // URL daripada admin ialah input tak dipercayai

export const ikon = {
  rph: 'M4 5a2 2 0 0 1 2-2h13v16H6a2 2 0 0 0-2 2V5zM8 7h7M8 11h5',
  koku: 'M8 3h8v6a4 4 0 0 1-8 0V3zM12 13v5M8 21h8',
  jadual: 'M4 6h16v14H4zM4 10h16M9 3v4M15 3v4',
  lab: 'M3 4h18v12H3zM8 20h8M12 16v4',
  lain: 'M12 3a9 9 0 1 0 0 18 9 9 0 0 0 0-18zM3 12h18M12 3c3 3 3 15 0 18M12 3c-3 3-3 15 0 18'
};
export const warna = { rph: '#2563EB', koku: '#0D9488', jadual: '#EA580C', lab: '#7C3AED', lain: '#475569' };

export const logMasuk = () => sb.auth.signInWithOAuth({ provider: 'google', options: { redirectTo: location.href.split('#')[0] } });
export const logKeluar = async () => { await sb.auth.signOut(); location.reload(); };

// Pengguna semasa + sekolah + peranan. null jika belum log masuk.
export async function sesi() {
  const { data: { user } } = await sb.auth.getUser();
  if (!user) return null;
  const { data, error } = await sb.from('ahli_sekolah').select('peranan, sekolah(id, nama, kumpulan, negeri, logo_url)').eq('user_id', user.id).limit(1).maybeSingle();
  if (error) throw error;
  let nama = user.user_metadata?.full_name || user.email;
  if (data?.sekolah) {
    // utamakan nama dalam senarai Guru CikguHub (admin boleh ubah) berbanding nama akaun Google
    const g = await sb.from('guru').select('nama').eq('sekolah_id', data.sekolah.id).eq('user_id', user.id).limit(1).maybeSingle();
    if (g.data?.nama) nama = g.data.nama;
  }
  const gambar = user.user_metadata?.avatar_url || user.user_metadata?.picture || null; // gambar profil Google/DELIMa
  return { user, nama, gambar, sekolah: data?.sekolah ?? null, peranan: data?.peranan ?? null };
}

export async function kiraan(sid) {
  const n = t => {
    let q = sb.from(t).select('id', { count: 'exact', head: true }).eq('sekolah_id', sid);
    if (t === 'murid') q = q.eq('tamat', false); // murid tamat (Tahun 6 lepas naik kelas) tak dikira
    return q.then(r => r.count ?? 0);
  };
  const [murid, guru, kelas, app] = await Promise.all(['murid', 'guru', 'kelas', 'app'].map(n));
  return { murid, guru, kelas, app };
}

export async function senaraiApp(sid) {
  const { data, error } = await sb.from('app').select('*').eq('sekolah_id', sid).order('jenis', { ascending: false }).order('susunan');
  if (error) throw error;
  return data;
}

// Hurai senarai "nama, emel" (koma, titik koma atau tab; dari Excel/CSV). Baris tanpa emel sah -> tak.
export function huraiGuru(teks) {
  const sah = [], tak = [], lihat = new Set();
  for (const baris of teks.split(/\r?\n/)) {
    const b = baris.trim();
    if (!b) continue;
    const bah = b.split(/[\t,;]/).map(x => x.trim().replace(/^"|"$/g, '')).filter(Boolean);
    const emel = bah.find(x => /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(x))?.toLowerCase();
    const pertama = !sah.length && !tak.length && !lihat.size;
    if (!emel) { if (!(pertama && /nama|emel|e-mel|email/i.test(b))) tak.push(b); continue; } // baris tajuk (pertama) diabaikan
    if (lihat.has(emel)) continue;
    lihat.add(emel);
    sah.push({ nama: bah.filter(x => x.toLowerCase() !== emel).join(' ') || emel.split('@')[0], emel });
  }
  return { sah, tak };
}

// Hurai senarai kelas, satu baris satu kelas: "2B" atau "2 Bestari" atau "Bestari, 2". Tahun diteka dari nombor dalam baris.
export function huraiKelas(teks) {
  const sah = [], lihat = new Set();
  for (const baris of teks.split(/\r?\n/)) {
    const bah = baris.split(/[\t,;]/).map(x => x.trim()).filter(Boolean);
    if (!bah.length) continue;
    const tahunAsing = bah.length > 1 && /^\d{1,2}$/.test(bah.at(-1)) ? Number(bah.pop()) : null;
    const nama = bah.join(' ').replace(/\s+/g, ' ');
    if (!sah.length && !tahunAsing && /^(nama|kelas)/i.test(nama)) continue; // baris tajuk
    const key = nama.toLowerCase();
    if (lihat.has(key)) continue;
    lihat.add(key);
    const m = nama.match(/\d{1,2}/);
    sah.push({ nama, tahun: tahunAsing ?? (m ? Number(m[0]) : null) });
  }
  return sah;
}

// Hurai senarai murid: "nama, kelas[, no. murid]" satu baris satu murid (dari Excel/CSV).
export function huraiMurid(teks) {
  const sah = [], tak = [], lihat = new Set();
  for (const baris of teks.split(/\r?\n/)) {
    const b = baris.trim();
    if (!b) continue;
    const [nama = '', kelas = '', no = ''] = b.split(/[\t,;]/).map(x => x.trim().replace(/^"|"$/g, '').replace(/\s+/g, ' '));
    if (!sah.length && !tak.length && /^nama/i.test(nama)) continue; // baris tajuk
    if (!nama || !kelas) { tak.push(b); continue; }
    const key = no ? 'no:' + no.toLowerCase() : 'n:' + nama.toLowerCase() + '|' + kelas.toLowerCase();
    if (lihat.has(key)) continue;
    lihat.add(key);
    sah.push({ nama, kelas, no_murid: no || null });
  }
  return { sah, tak };
}
