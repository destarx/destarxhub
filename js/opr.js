// Jana OPR (Laporan Satu Muka) — aplikasi percuma CikguHub.
// Modul tulen: pdf-lib dihantar masuk (lib) supaya boleh diuji di Node dan dipakai di pelayar.
//   const { bytes, amaran } = await binaOPR(lib, data, { logo, gambar })
//   logo   = { bytes: Uint8Array, jenis: 'png' | 'jpg' } atau null
//   gambar = [{ bytes: Uint8Array (JPEG), kapsyen }]  (0–6 keping)

export const TEMA = {
  ungu:  { nama: 'Ungu',  utama: '#6D28D9', lembut: '#F3EEFF' },
  biru:  { nama: 'Biru',  utama: '#1D4ED8', lembut: '#EAF1FF' },
  hijau: { nama: 'Hijau', utama: '#047857', lembut: '#E7F8F1' },
  merah: { nama: 'Merah', utama: '#B91C1C', lembut: '#FDEDED' },
  oren:  { nama: 'Oren',  utama: '#C2410C', lembut: '#FFF1E8' },
  hitam: { nama: 'Hitam', utama: '#1F2937', lembut: '#F1F2F4' }
};

const BULAN = ['Januari', 'Februari', 'Mac', 'April', 'Mei', 'Jun', 'Julai', 'Ogos', 'September', 'Oktober', 'November', 'Disember'];
const HARI = ['Ahad', 'Isnin', 'Selasa', 'Rabu', 'Khamis', 'Jumaat', 'Sabtu'];

// "2026-12-21" → "Isnin, 21 Disember 2026"; julat → "21 – 23 Disember 2026"
export function fmtTarikh(mula, tamat) {
  if (!mula) return '';
  const a = new Date(mula + 'T00:00');
  if (!tamat || tamat === mula) return `${HARI[a.getDay()]}, ${a.getDate()} ${BULAN[a.getMonth()]} ${a.getFullYear()}`;
  const b = new Date(tamat + 'T00:00');
  if (a.getFullYear() === b.getFullYear() && a.getMonth() === b.getMonth()) return `${a.getDate()} – ${b.getDate()} ${BULAN[a.getMonth()]} ${a.getFullYear()}`;
  if (a.getFullYear() === b.getFullYear()) return `${a.getDate()} ${BULAN[a.getMonth()]} – ${b.getDate()} ${BULAN[b.getMonth()]} ${a.getFullYear()}`;
  return `${a.getDate()} ${BULAN[a.getMonth()]} ${a.getFullYear()} – ${b.getDate()} ${BULAN[b.getMonth()]} ${b.getFullYear()}`;
}

// "08:00" → "8.00 pagi"; "12:30" → "12.30 tengah hari"; "14:00" → "2.00 petang"; "20:00" → "8.00 malam"
export function fmtJam(t) {
  if (!t) return '';
  const [h, m] = t.split(':').map(Number);
  const w = h < 12 ? 'pagi' : h < 14 ? 'tengah hari' : h < 19 ? 'petang' : 'malam';
  const j = h % 12 === 0 ? 12 : h % 12;
  return `${j}.${String(m).padStart(2, '0')} ${w}`;
}
export const fmtMasa = (a, b) => a && b ? `${fmtJam(a)} – ${fmtJam(b)}` : fmtJam(a || b);

// Teks berbilang baris → senarai butiran (buang tanda "-", "•", "1." di depan)
export const senarai = t => String(t ?? '').split(/\r?\n/).map(x => x.replace(/^\s*(?:[-•*·]|\d+[.)])\s*/, '').trim()).filter(Boolean);

export const namaFail = d => `OPR ${d.tarikh || ''} ${d.tajuk || 'Program'}`.replace(/[\\/:*?"<>|]+/g, '').replace(/\s+/g, ' ').trim().slice(0, 120) + '.pdf';

const hex = (lib, h) => { const n = parseInt(h.slice(1), 16); return lib.rgb((n >> 16 & 255) / 255, (n >> 8 & 255) / 255, (n & 255) / 255); };

export async function binaOPR(lib, d, { logo = null, gambar = [] } = {}) {
  const { PDFDocument, StandardFonts, rgb, pushGraphicsState, popGraphicsState, rectangle, clip, endPath } = lib;
  const doc = await PDFDocument.create();
  doc.setTitle(d.tajuk || 'Laporan Satu Muka');
  doc.setCreator('CikguHub by Vyrvo');
  doc.setProducer('CikguHub');
  const W = 595.28, H = 841.89, M = 30, LB = W - 2 * M;
  const page = doc.addPage([W, H]);
  const F = await doc.embedFont(StandardFonts.Helvetica);
  const FB = await doc.embedFont(StandardFonts.HelveticaBold);
  const FI = await doc.embedFont(StandardFonts.HelveticaOblique);
  const tema = TEMA[d.tema] || TEMA.ungu;
  const C = hex(lib, tema.utama), CL = hex(lib, tema.lembut);
  const HITAM = rgb(0.11, 0.11, 0.16), KELABU = rgb(0.42, 0.45, 0.5), GARIS = rgb(0.86, 0.87, 0.9), PUTIH = rgb(1, 1, 1);
  const amaran = [];

  // aksara di luar WinAnsi (emoji dll.) diganti supaya PDF tidak gagal
  const ok = new Map();
  const bersih = (s, f = F) => [...String(s ?? '').replace(/\t/g, ' ')].map(c => {
    if (!ok.has(c)) { try { f.encodeText(c); ok.set(c, true); } catch { ok.set(c, false); } }
    return ok.get(c) ? c : '';
  }).join('');
  const lebar = (s, f, z) => f.widthOfTextAtSize(s, z);
  function balut(teks, f, z, mw) {
    const out = [];
    for (const perenggan of bersih(teks, f).split('\n')) {
      let baris = '';
      for (let kata of perenggan.split(/\s+/).filter(Boolean)) {
        while (lebar(kata, f, z) > mw) { // perkataan terlalu panjang → potong
          let i = kata.length;
          while (i > 1 && lebar(kata.slice(0, i), f, z) > mw) i--;
          if (baris) { out.push(baris); baris = ''; }
          out.push(kata.slice(0, i)); kata = kata.slice(i);
        }
        const cuba = baris ? baris + ' ' + kata : kata;
        if (lebar(cuba, f, z) <= mw) baris = cuba; else { if (baris) out.push(baris); baris = kata; }
      }
      out.push(baris);
    }
    while (out.length > 1 && out.at(-1) === '') out.pop();
    return out.filter((x, i) => x !== '' || i < out.length - 1);
  }
  const teks = (s, x, y, z, f = F, warna = HITAM) => page.drawText(s, { x, y, size: z, font: f, color: warna });

  // ---------- kandungan ----------
  const info = [['Tarikh', d.tarikhPapar], ['Masa', d.masaPapar], ['Tempat', d.tempat], ['Anjuran', d.anjuran], ['Sasaran', d.sasaran], ['Peserta', d.peserta]]
    .filter(([, v]) => String(v ?? '').trim());
  const blokAtas = [['OBJEKTIF', senarai(d.objektif)], ['RINGKASAN AKTIVITI', senarai(d.aktiviti)]].filter(([, v]) => v.length);
  const blokTiga = [['KEKUATAN', senarai(d.kekuatan)], ['KELEMAHAN', senarai(d.kelemahan)], ['PENAMBAHBAIKAN', senarai(d.penambahbaikan)]].filter(([, v]) => v.length);
  const impak = senarai(d.impak);
  const foto = gambar.slice(0, 6);
  if (gambar.length > 6) amaran.push('Hanya 6 gambar pertama dimasukkan.');

  const TINGGI_KEPALA = 64, TINGGI_TT = 74, KAKI = 12;
  const SELA = 8; // jarak antara bahagian
  const tajukZ = 14, tajukL = balut((d.tajuk || 'NAMA PROGRAM').toUpperCase(), FB, tajukZ, LB - 24);
  const tinggiTajuk = tajukL.length * (tajukZ + 3) + 12;

  // ukur semua blok pada saiz fon z; maks = had baris setiap senarai (untuk potong jika terlalu panjang)
  function ukur(z, maks = Infinity) {
    const g = z * 1.3;
    const infoKol = (LB - 8) / 2, labelW = 62;
    const barisInfo = [];
    for (let i = 0; i < info.length; i += 2) {
      const sel = info.slice(i, i + 2).map(([k, v]) => ({ k, v: balut(v, F, z, infoKol - labelW - 8) }));
      barisInfo.push({ sel, t: Math.max(...sel.map(s => s.v.length)) * g + 6 });
    }
    const tInfo = barisInfo.reduce((a, b) => a + b.t, 0) + (barisInfo.length ? 4 : 0);
    const kolom = (bloks, n) => {
      const kw = (LB - (n - 1) * 8) / n;
      return bloks.map(([tajuk, items]) => {
        const butir = items.map(t => balut(t, F, z, kw - 18));
        let jum = 0; const dipakai = [];
        for (const b of butir) { if (jum + b.length > maks) { const baki = maks - jum; if (baki > 0) dipakai.push(b.slice(0, baki)); jum = maks; break; } dipakai.push(b); jum += b.length; }
        return { tajuk, butir: dipakai, kw, t: 18 + jum * g + 8, potong: jum < butir.reduce((a, b) => a + b.length, 0) };
      });
    };
    const atas = kolom(blokAtas, Math.max(1, blokAtas.length));
    const tiga = kolom(blokTiga, Math.max(1, blokTiga.length));
    const imp = kolom(impak.length ? [['IMPAK / REFLEKSI', impak]] : [], 1);
    const t = (a) => a.length ? Math.max(...a.map(b => b.t)) + SELA : 0;
    return { z, g, barisInfo, tInfo, atas, tiga, imp, labelW, infoKol, jumlah: tInfo + t(atas) + t(tiga) + t(imp) };
  }

  const ruang = H - 2 * M - TINGGI_KEPALA - tinggiTajuk - SELA * 2 - TINGGI_TT - KAKI;
  const minFoto = foto.length ? (foto.length <= 3 ? 150 : 210) : 0;
  let U = null;
  for (let z = 10; z >= 7; z -= 0.5) { U = ukur(z); if (U.jumlah + minFoto <= ruang) break; }
  if (U.jumlah + minFoto > ruang) { // masih terlalu panjang pada fon terkecil → potong baris
    let maks = 40;
    while (maks > 2 && (U = ukur(7, maks)).jumlah + minFoto > ruang) maks--;
    amaran.push('Teks terlalu panjang untuk satu muka. Sebahagian baris dipotong; ringkaskan butiran.');
  }

  // ---------- lukis ----------
  let y = H - M;
  // kepala: logo + nama sekolah
  let xNama = M;
  if (logo?.bytes) {
    try {
      const img = logo.jenis === 'png' ? await doc.embedPng(logo.bytes) : await doc.embedJpg(logo.bytes);
      const s = Math.min(52 / img.width, 52 / img.height);
      page.drawImage(img, { x: M, y: y - 52 + (52 - img.height * s) / 2, width: img.width * s, height: img.height * s });
      xNama = M + 62;
    } catch { amaran.push('Logo tidak dapat dimasukkan.'); }
  }
  const namaSek = balut((d.sekolah || '').toUpperCase(), FB, 13, W - M - xNama);
  let yy = y - 16;
  for (const b of namaSek.slice(0, 2)) { teks(b, xNama, yy, 13, FB); yy -= 15; }
  teks('LAPORAN SATU MUKA (ONE PAGE REPORT)', xNama, yy - 2, 9.5, FB, C);
  if (d.siri) { const s = bersih(d.siri); teks(s, W - M - lebar(s, F, 8.5), y - 10, 8.5, F, KELABU); }
  y -= TINGGI_KEPALA;
  page.drawRectangle({ x: M, y: y + 4, width: LB, height: 2, color: C });

  // tajuk program
  y -= SELA;
  page.drawRectangle({ x: M, y: y - tinggiTajuk, width: LB, height: tinggiTajuk, color: C });
  let ty = y - 6 - tajukZ + 2;
  for (const b of tajukL) { teks(b, M + (LB - lebar(b, FB, tajukZ)) / 2, ty, tajukZ, FB, PUTIH); ty -= tajukZ + 3; }
  y -= tinggiTajuk + SELA;

  // maklumat (2 lajur)
  const { z, g } = U;
  if (U.barisInfo.length) {
    const tinggi = U.tInfo;
    page.drawRectangle({ x: M, y: y - tinggi, width: LB, height: tinggi, color: CL });
    let iy = y - 2;
    for (const r of U.barisInfo) {
      r.sel.forEach((s, i) => {
        const x = M + 8 + i * (U.infoKol + 8);
        teks(s.k, x, iy - z - 2, z, FB, C);
        teks(':', x + U.labelW - 6, iy - z - 2, z, FB, C);
        s.v.forEach((v, j) => teks(v, x + U.labelW, iy - z - 2 - j * g, z));
      });
      iy -= r.t;
    }
    y -= tinggi + SELA;
  }

  function lukisKolom(bloks) {
    if (!bloks.length) return;
    const t = Math.max(...bloks.map(b => b.t));
    bloks.forEach((b, i) => {
      const x = M + i * (b.kw + 8);
      page.drawRectangle({ x, y: y - t, width: b.kw, height: t, borderColor: GARIS, borderWidth: 0.8 });
      page.drawRectangle({ x, y: y - 15, width: b.kw, height: 15, color: C });
      teks(b.tajuk, x + 7, y - 11, 8.5, FB, PUTIH);
      let by = y - 18 - z;
      b.butir.forEach(baris => baris.forEach((l, j) => {
        if (j === 0) page.drawCircle({ x: x + 10, y: by + z * 0.33, size: 1.6, color: C });
        teks(l, x + 16, by, z); by -= g;
      }));
      if (b.potong) teks('…', x + 16, by + g * 0.3, z, F, KELABU);
    });
    y -= t + SELA;
  }
  lukisKolom(U.atas); lukisKolom(U.tiga); lukisKolom(U.imp);

  // gambar
  const bawahFoto = M + KAKI + TINGGI_TT;
  if (foto.length) {
    const ada = y - bawahFoto - 4;
    const kol = foto.length <= 3 ? foto.length : foto.length === 4 ? 2 : 3;
    const bar = Math.ceil(foto.length / kol);
    const kap = foto.some(f => (f.kapsyen || '').trim()) ? 11 : 0;
    const cw = (LB - (kol - 1) * 6) / kol;
    const ch = Math.min((ada - (bar - 1) * 6) / bar - kap, cw * 0.75);
    const jumT = bar * (ch + kap) + (bar - 1) * 6;
    let fy = y - Math.max(0, (ada - jumT) / 2);
    for (let r = 0; r < bar; r++) {
      const rowItems = foto.slice(r * kol, r * kol + kol);
      const ofs = (LB - (rowItems.length * cw + (rowItems.length - 1) * 6)) / 2; // baris akhir tak penuh → ke tengah
      for (const [i, f] of rowItems.entries()) {
        const x = M + ofs + i * (cw + 6), yb = fy - ch;
        try {
          const img = f.jenis === 'png' ? await doc.embedPng(f.bytes) : await doc.embedJpg(f.bytes);
          const s = Math.max(cw / img.width, ch / img.height); // isi penuh (potong lebihan)
          const iw = img.width * s, ih = img.height * s;
          page.pushOperators(pushGraphicsState(), rectangle(x, yb, cw, ch), clip(), endPath());
          page.drawImage(img, { x: x + (cw - iw) / 2, y: yb + (ch - ih) / 2, width: iw, height: ih });
          page.pushOperators(popGraphicsState());
        } catch {
          page.drawRectangle({ x, y: yb, width: cw, height: ch, color: CL });
          amaran.push('Satu gambar tidak dapat dibaca.');
        }
        page.drawRectangle({ x, y: yb, width: cw, height: ch, borderColor: GARIS, borderWidth: 0.6 });
        if (kap && f.kapsyen) {
          let k = bersih(f.kapsyen, FI);
          while (k.length > 1 && lebar(k, FI, 7.5) > cw) k = k.slice(0, -2) + '…';
          teks(k, x + (cw - lebar(k, FI, 7.5)) / 2, yb - 8.5, 7.5, FI, KELABU);
        }
      }
      fy -= ch + kap + 6;
    }
  }

  // tandatangan
  const tt = [['Disediakan oleh:', d.disediakanNama, d.disediakanJawatan], ['Disahkan oleh:', d.disahkanNama, d.disahkanJawatan]];
  const tw = (LB - 40) / 2;
  tt.forEach(([lbl, nama, jaw], i) => {
    const x = M + i * (tw + 40), top = bawahFoto;
    teks(lbl, x, top - 10, 9, FB, C);
    page.drawLine({ start: { x, y: top - 42 }, end: { x: x + tw * 0.75, y: top - 42 }, thickness: 0.6, color: KELABU, dashArray: [2, 2] });
    const n = bersih(nama || '').toUpperCase();
    teks(n ? `( ${n} )` : '(                                        )', x, top - 54, 8.5, FB);
    if (jaw) teks(bersih(jaw).slice(0, 70), x, top - 65, 8, F, KELABU);
  });

  // kaki
  const kaki = 'Dijana melalui CikguHub by Vyrvo';
  teks(kaki, (W - lebar(kaki, F, 6.5)) / 2, M - 6, 6.5, F, rgb(0.62, 0.64, 0.68));

  return { bytes: await doc.save(), amaran, saizFon: U.z };
}

// Frasa cadangan ikut jenis program (tiada AI, percuma & luar talian)
export const KATEGORI = {
  koku: {
    nama: 'Kokurikulum (kelab / persatuan / unit beruniform)',
    objektif: ['Memupuk minat murid terhadap aktiviti kokurikulum.', 'Membina sikap kerjasama dan semangat berpasukan dalam kalangan murid.', 'Melatih murid memimpin dan mengurus aktiviti.', 'Mengisi masa lapang murid dengan aktiviti yang berfaedah.'],
    aktiviti: ['Taklimat ringkas oleh guru penasihat.', 'Murid menjalankan aktiviti mengikut kumpulan.', 'Pembentangan hasil kerja kumpulan.', 'Rumusan dan refleksi oleh guru penasihat.'],
    kekuatan: ['Murid memberi kerjasama yang baik.', 'Aktiviti berjalan mengikut perancangan.', 'Kehadiran ahli memuaskan.'],
    kelemahan: ['Masa aktiviti agak terhad.', 'Sebilangan kecil ahli kurang memberi tumpuan.'],
    penambahbaikan: ['Perancangan masa diperhalusi untuk perjumpaan akan datang.', 'Memberi peranan khusus kepada setiap ahli.']
  },
  akademik: {
    nama: 'Program akademik / kecemerlangan',
    objektif: ['Meningkatkan penguasaan murid dalam mata pelajaran yang disasarkan.', 'Memberi pendedahan teknik menjawab soalan.', 'Membina keyakinan diri murid menghadapi pentaksiran.'],
    aktiviti: ['Sesi latih tubi berfokus mengikut topik.', 'Perbincangan soalan bersama guru.', 'Aktiviti kumpulan dan pembentangan jawapan.'],
    kekuatan: ['Murid menunjukkan komitmen yang tinggi.', 'Bahan dan modul disediakan lengkap.', 'Guru dan murid berinteraksi secara aktif.'],
    kelemahan: ['Tahap penguasaan murid berbeza-beza.', 'Masa program terhad.'],
    penambahbaikan: ['Mengasingkan murid mengikut tahap penguasaan.', 'Menjalankan program susulan secara berkala.']
  },
  sambutan: {
    nama: 'Sambutan / hari istimewa',
    objektif: ['Menghayati makna dan kepentingan sambutan.', 'Memupuk nilai murni dan semangat kekitaan warga sekolah.', 'Mengeratkan hubungan antara guru, murid dan komuniti.'],
    aktiviti: ['Perhimpunan dan ucapan perasmian.', 'Persembahan dan pertandingan oleh murid.', 'Penyampaian hadiah dan cenderahati.', 'Jamuan ringan dan bersurai.'],
    kekuatan: ['Sambutan meriah dan mendapat sambutan baik warga sekolah.', 'Jawatankuasa melaksanakan tugas dengan baik.', 'Murid terlibat secara aktif.'],
    kelemahan: ['Jadual program sedikit lewat daripada perancangan.', 'Sistem siaraya perlu diperbaiki.'],
    penambahbaikan: ['Raptai diadakan lebih awal.', 'Semakan peralatan dibuat sehari sebelum program.']
  },
  pertandingan: {
    nama: 'Pertandingan / sukan',
    objektif: ['Mencungkil bakat murid dalam bidang yang dipertandingkan.', 'Memupuk semangat kesukanan dan persaingan sihat.', 'Memilih wakil sekolah ke peringkat seterusnya.'],
    aktiviti: ['Pendaftaran dan taklimat peserta.', 'Pertandingan dijalankan mengikut kategori.', 'Penilaian oleh panel hakim.', 'Pengumuman keputusan dan penyampaian hadiah.'],
    kekuatan: ['Penyertaan murid menggalakkan.', 'Pertandingan berjalan lancar dan adil.', 'Kerjasama baik daripada guru bertugas.'],
    kelemahan: ['Masa pertandingan melebihi jangkaan.', 'Kawasan penonton agak sesak.'],
    penambahbaikan: ['Jadual pertandingan diperketat.', 'Susun atur kawasan dirancang lebih awal.']
  },
  ladap: {
    nama: 'Kursus / LADAP / bengkel guru',
    objektif: ['Meningkatkan pengetahuan dan kemahiran profesional guru.', 'Berkongsi amalan terbaik dalam PdP.', 'Membina kefahaman tentang dasar dan garis panduan terkini.'],
    aktiviti: ['Taklimat dan perkongsian oleh penceramah.', 'Bengkel secara berkumpulan.', 'Pembentangan hasil bengkel.', 'Sesi soal jawab dan rumusan.'],
    kekuatan: ['Penceramah berpengalaman dan bahan relevan.', 'Peserta melibatkan diri secara aktif.', 'Hasil bengkel boleh terus digunakan.'],
    kelemahan: ['Masa bengkel singkat.', 'Kemudahan ICT terhad.'],
    penambahbaikan: ['Sesi susulan untuk melihat pelaksanaan di bilik darjah.', 'Menyediakan peralatan ICT tambahan.']
  },
  mesyuarat: {
    nama: 'Mesyuarat / taklimat',
    objektif: ['Membincangkan perancangan dan pelaksanaan program.', 'Menyampaikan maklumat dan arahan terkini.', 'Mendapatkan maklum balas dan cadangan ahli.'],
    aktiviti: ['Ucapan pengerusi.', 'Pengesahan minit mesyuarat lalu.', 'Perbincangan perkara berbangkit dan agenda baharu.', 'Hal-hal lain dan penangguhan.'],
    kekuatan: ['Kehadiran ahli penuh.', 'Perbincangan berfokus dan menghasilkan keputusan jelas.'],
    kelemahan: ['Mesyuarat melebihi masa yang dirancang.'],
    penambahbaikan: ['Kertas kerja diedarkan lebih awal.', 'Had masa ditetapkan bagi setiap agenda.']
  },
  ibubapa: {
    nama: 'Program PIBG / ibu bapa / komuniti',
    objektif: ['Mengeratkan hubungan antara sekolah dengan ibu bapa.', 'Memaklumkan perkembangan murid dan program sekolah.', 'Menggalakkan penglibatan ibu bapa dalam pendidikan anak.'],
    aktiviti: ['Pendaftaran kehadiran ibu bapa.', 'Taklimat oleh pihak pentadbir.', 'Sesi bersemuka dengan guru kelas.', 'Sesi soal jawab.'],
    kekuatan: ['Kehadiran ibu bapa menggalakkan.', 'Komunikasi dua hala berjalan baik.'],
    kelemahan: ['Sebilangan ibu bapa tidak dapat hadir kerana bekerja.'],
    penambahbaikan: ['Program diadakan pada hujung minggu atau secara dalam talian.', 'Hebahan dibuat lebih awal.']
  },
  lawatan: {
    nama: 'Lawatan sambil belajar',
    objektif: ['Memberi pengalaman pembelajaran di luar bilik darjah.', 'Mengukuhkan kefahaman murid tentang topik pelajaran.', 'Melatih murid berdisiplin dan bertanggungjawab.'],
    aktiviti: ['Taklimat keselamatan sebelum bertolak.', 'Lawatan berpandu di lokasi.', 'Murid mencatat maklumat dalam buku log.', 'Refleksi selepas lawatan.'],
    kekuatan: ['Murid berminat dan bertanya soalan.', 'Lawatan berjalan selamat dan teratur.'],
    kelemahan: ['Masa di lokasi agak singkat.', 'Kos pengangkutan tinggi.'],
    penambahbaikan: ['Jadual perjalanan dirancang lebih awal.', 'Mencari tajaan bagi mengurangkan kos.']
  }
};
