// CikguHub 2.0 — papan pemuka guru
import { sb, sesi, kiraan, logMasuk, logKeluar, ini, esc, safeUrl, ikon, warna } from './db.js?v=8';

const $ = id => document.getElementById(id);
const I = { // ikon garis 24x24
  rumah: 'M4 11l8-7 8 7v9h-5v-6H9v6H4z',
  app: 'M4 4h7v7H4zM13 4h7v7h-7zM4 13h7v7H4zM13 13h7v7h-7z',
  buku: 'M4 5a2 2 0 0 1 2-2h13v16H6a2 2 0 0 0-2 2V5zM8 7h7M8 11h5',
  perisai: 'M12 3l8 4v5c0 5-3.5 8-8 9-4.5-1-8-4-8-9V7z',
  carta: 'M4 20V10M10 20V4M16 20v-7M22 20H2',
  orang: 'M9 11a4 4 0 1 0 0-8 4 4 0 0 0 0 8zM2 21a7 7 0 0 1 14 0M17 11a3 3 0 1 0 0-6M22 21a6 6 0 0 0-4-5.6',
  murid: 'M12 12a4 4 0 1 0 0-8 4 4 0 0 0 0 8zM4 21a8 8 0 0 1 16 0',
  guru: 'M3 8l9-4 9 4-9 4-9-4zM7 10v5c3 2 7 2 10 0v-5',
  fail: 'M14 3H7a2 2 0 0 0-2 2v14a2 2 0 0 0 2 2h10a2 2 0 0 0 2-2V8zM14 3v5h5',
  tambah: 'M12 5v14M5 12h14',
  bintang: 'M12 3l2.7 5.6 6.1.9-4.4 4.3 1 6.1L12 17l-5.4 2.9 1-6.1L3.2 9.5l6.1-.9z',
  luar: 'M14 4h6v6M20 4l-9 9M18 14v5a1 1 0 0 1-1 1H5a1 1 0 0 1-1-1V7a1 1 0 0 1 1-1h5',
  muat: 'M12 4v11M7 10l5 5 5-5M4 20h16',
  sampah: 'M4 7h16M10 11v6M14 11v6M6 7l1 13h10l1-13M9 7V4h6v3',
  kalendar: 'M4 6h16v14H4zM4 10h16M9 3v4M15 3v4',
  loceng: 'M6 16V11a6 6 0 0 1 12 0v5l2 2H4zM10 21h4'
};
const svg = (d, w = 24) => `<svg width="18" height="18" viewBox="0 0 ${w} 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="${d}"/></svg>`;
const BULAN = ['Jan', 'Feb', 'Mac', 'Apr', 'Mei', 'Jun', 'Jul', 'Ogo', 'Sep', 'Okt', 'Nov', 'Dis'];
const tarikhPendek = d => { const t = new Date(d); return `${t.getDate()} ${BULAN[t.getMonth()]} ${t.getFullYear()}`; };
const JENIS = {
  pdf: ['PDF', '#F87171', 'rgba(248,113,113,.15)'], dokumen: ['DOC', '#60A5FA', 'rgba(96,165,250,.15)'],
  slaid: ['PPT', '#FB923C', 'rgba(251,146,60,.15)'], hamparan: ['XLS', '#34D399', 'rgba(52,211,153,.15)'],
  video: ['VID', '#F472B6', 'rgba(244,114,182,.15)'], imej: ['IMG', '#A78BFA', 'rgba(167,139,250,.15)'], pautan: ['URL', '#CBD5E1', 'rgba(203,213,225,.12)']
};
// teka jenis fail daripada URL Google Drive / sambungan fail
function tekaJenis(url) {
  const u = url.toLowerCase();
  if (/\.pdf(\?|$)/.test(u)) return 'pdf';
  if (/docs\.google\.com\/document|\.docx?(\?|$)/.test(u)) return 'dokumen';
  if (/docs\.google\.com\/presentation|\.pptx?(\?|$)|canva\.com/.test(u)) return 'slaid';
  if (/docs\.google\.com\/spreadsheets|\.xlsx?(\?|$)|\.csv(\?|$)/.test(u)) return 'hamparan';
  if (/youtu\.?be|vimeo|\.mp4(\?|$)/.test(u)) return 'video';
  if (/\.(png|jpe?g|gif|webp)(\?|$)/.test(u)) return 'imej';
  return 'pautan';
}

/* ---------- toast ---------- */
function toast(teks, jenis = 'ok') {
  const t = document.createElement('div');
  t.className = 'toast ' + jenis;
  t.textContent = teks;
  $('toasts').appendChild(t);
  setTimeout(() => t.remove(), 3500);
}

/* ---------- avatar ---------- */
function avatar(el, nama, gambar) {
  el.textContent = ini(nama);
  if (!gambar) return;
  const img = new Image();
  img.alt = '';
  img.referrerPolicy = 'no-referrer'; // gambar Google perlukan ini
  img.onload = () => { el.textContent = ''; el.appendChild(img); };
  img.src = gambar;
}

/* ---------- bar sisi ---------- */
let S = null; // sesi
const NAV = () => [
  { id: 'dashboard', label: 'Papan Pemuka', ikon: I.rumah, href: 'index.html', on: true },
  { id: 'aplikasi', label: 'Aplikasi Saya', ikon: I.app, href: '#aplikasi' },
  { id: 'sumber', label: 'Sumber PdP', ikon: I.buku, href: '#sumber' },
  ...(S?.peranan === 'admin' ? [{ id: 'admin', label: 'Pentadbiran', ikon: I.perisai, href: 'admin.html' }] : []),
  { id: 'analisis', label: 'Analisis & Laporan', ikon: I.carta, soon: true },
  { id: 'komuniti', label: 'Komuniti Guru', ikon: I.orang, soon: true }
];
function lukisNav() {
  $('nav').innerHTML = NAV().map(n => n.soon
    ? `<span class="sb-item" aria-disabled="true" title="${esc(n.label)} — tidak lama lagi">${svg(n.ikon)}<span class="sb-teks">${esc(n.label)}</span><span class="lencana">Segera</span></span>`
    : `<a class="sb-item${n.on ? ' on' : ''}" href="${n.href}" title="${esc(n.label)}"${n.on ? ' aria-current="page"' : ''}>${svg(n.ikon)}<span class="sb-teks">${esc(n.label)}</span></a>`).join('');
}
function pasangSb() {
  const kecil = () => { try { return localStorage.getItem('cikguhub:sb') === 'kecil'; } catch { return false; } };
  document.body.classList.toggle('sb-kecil', kecil());
  $('lipat').addEventListener('click', () => {
    const k = document.body.classList.toggle('sb-kecil');
    try { localStorage.setItem('cikguhub:sb', k ? 'kecil' : 'besar'); } catch {}
  });
  const tutup = () => document.body.classList.remove('sb-buka');
  $('menuBtn').addEventListener('click', () => document.body.classList.add('sb-buka'));
  $('tirai').addEventListener('click', tutup);
  $('sb').addEventListener('click', e => { if (e.target.closest('a')) tutup(); });
  document.addEventListener('keydown', e => { if (e.key === 'Escape') tutup(); });
}

/* ---------- menu jatuh ---------- */
function jatuh(btn, menu) {
  btn.addEventListener('click', e => {
    e.stopPropagation();
    const buka = !menu.classList.contains('buka');
    document.querySelectorAll('.menu.buka').forEach(m => m.classList.remove('buka'));
    document.querySelectorAll('[aria-expanded="true"]').forEach(b => b.setAttribute('aria-expanded', 'false'));
    menu.classList.toggle('buka', buka);
    btn.setAttribute('aria-expanded', String(buka));
  });
}
document.addEventListener('click', e => {
  if (e.target.closest('.menu')) return;
  document.querySelectorAll('.menu.buka').forEach(m => m.classList.remove('buka'));
  document.querySelectorAll('.jatuh [aria-expanded="true"]').forEach(b => b.setAttribute('aria-expanded', 'false'));
});

/* ---------- kegemaran (per pengguna, dalam pelayar) ---------- */
const favKunci = () => 'cikguhub:fav:' + (S?.user.id ?? 'tetamu');
function favBaca() { try { return new Set(JSON.parse(localStorage.getItem(favKunci()) || '[]')); } catch { return new Set(); } }
function favSimpan(set) { try { localStorage.setItem(favKunci(), JSON.stringify([...set])); } catch {} }

/* ---------- data ---------- */
const D = { apps: [], sumber: [], pengumuman: [], acara: [], kiraan: null, kelasSaya: [], ralat: {} };
const appIkon = a => (a.jenis === 'vyrvo' && ikon[a.ikon]) ? a.ikon : (a.jenis === 'vyrvo' ? 'lain' : null);

async function ambil(nama, q) {
  const r = await q;
  if (r.error) { D.ralat[nama] = r.error.message; console.error(nama, r.error); return []; }
  delete D.ralat[nama];
  return r.data;
}
async function muatSemua() {
  const sid = S.sekolah.id;
  const hariIni = new Date().toISOString().slice(0, 10);
  const [k, apps, sumber, peng, acara, kelas, bilSumber] = await Promise.all([
    kiraan(sid).catch(e => { D.ralat.kiraan = e.message; return null; }),
    ambil('app', sb.from('app').select('id, nama, url, jenis, ikon, katalog_id, susunan, katalog_vyrvo(keterangan)').eq('sekolah_id', sid).order('jenis', { ascending: false }).order('susunan').order('nama')),
    ambil('sumber', sb.from('sumber').select('id, nama, url, jenis, subjek, saiz, dicipta_oleh, created_at').eq('sekolah_id', sid).order('created_at', { ascending: false }).limit(8)),
    ambil('pengumuman', sb.from('pengumuman').select('id, tajuk, isi, penting, created_at').eq('sekolah_id', sid).order('penting', { ascending: false }).order('created_at', { ascending: false }).limit(6)),
    ambil('acara', sb.from('acara').select('id, tajuk, tarikh, tarikh_akhir, lokasi').eq('sekolah_id', sid).gte('tarikh', hariIni).order('tarikh').limit(6)),
    ambil('kelas', sb.from('kelas').select('nama, guru!inner(user_id)').eq('guru.user_id', S.user.id)),
    sb.from('sumber').select('id', { count: 'exact', head: true }).eq('sekolah_id', sid).then(r => r.count ?? 0)
  ]);
  Object.assign(D, { kiraan: k ? { ...k, sumber: bilSumber } : null, apps, sumber, pengumuman: peng, acara, kelasSaya: kelas });
}

/* ---------- lukis papan ---------- */
const KATA = [
  'Guru yang hebat menyalakan api, bukan sekadar mengisi bekas.',
  'Setiap senyuman cikgu hari ini mungkin diingati murid seumur hidup.',
  'Sedikit demi sedikit, lama-lama jadi bukit. Teruskan usaha!',
  'Mengajar ialah seni menanam benih yang tumbuh bertahun kemudian.',
  'Hari ini peluang baharu untuk memberi inspirasi.',
  'Ilmu yang dikongsi tidak pernah berkurang, malah bertambah.',
  'Terima kasih cikgu, kerana tidak pernah berputus asa.'
];
const ILUSTRASI = `<svg class="ilustrasi" viewBox="0 0 220 170" aria-hidden="true">
  <rect x="18" y="14" width="150" height="96" rx="10" fill="rgba(255,255,255,.14)" stroke="rgba(255,255,255,.35)" stroke-width="2"/>
  <path d="M38 40h60M38 56h92M38 72h74" stroke="rgba(255,255,255,.7)" stroke-width="5" stroke-linecap="round"/>
  <circle cx="140" cy="44" r="10" fill="#FDE68A"/>
  <path d="M86 110v22M100 110v22" stroke="rgba(255,255,255,.35)" stroke-width="4"/>
  <path d="M120 150c-22-14-48-14-66-8V118c18-6 44-6 66 8z" fill="#C4B5FD"/>
  <path d="M120 150c22-14 48-14 66-8V118c-18-6-44-6-66 8z" fill="#EDE9FE"/>
  <circle cx="190" cy="40" r="16" fill="#FB923C"/>
  <path d="M186 40l3 3 6-6" stroke="#fff" stroke-width="3" fill="none" stroke-linecap="round" stroke-linejoin="round"/>
  <circle cx="196" cy="96" r="5" fill="#F472B6"/><circle cx="12" cy="128" r="4" fill="#FDE68A"/>
</svg>`;

function lukisPapan() {
  const jam = new Date().getHours();
  const ucapan = jam < 12 ? 'Selamat pagi' : jam < 15 ? 'Selamat tengah hari' : jam < 19 ? 'Selamat petang' : 'Selamat malam';
  const tarikh = new Date().toLocaleDateString('ms-MY', { weekday: 'long', day: 'numeric', month: 'long', year: 'numeric' });
  const namaPendek = S.nama.split(/\s+(bin|binti|bt|b\.)\s+/i)[0];
  const tag = [S.peranan === 'admin' ? 'Admin sekolah' : 'Guru', ...D.kelasSaya.map(k => 'Guru kelas ' + k.nama)];
  const k = D.kiraan;
  const nilai = v => k ? (v ?? 0).toLocaleString('ms-MY') : '–';

  $('utama').innerHTML = `
  <section class="hero">
    <div class="sambut">
      <div class="sambut-teks">
        <div class="sambut-atas"><span class="sambut-foto" id="fotoHero"></span><span class="pil">${esc(S.sekolah.nama)}</span><span>${esc(tarikh)}</span></div>
        <h1>${esc(ucapan)}, <span>${esc(namaPendek)}</span></h1>
        <p>Semua aplikasi, sumber pengajaran dan makluman sekolah anda di satu tempat. Selamat mengajar!</p>
        <div class="sambut-tag">${tag.map(t => `<span>${esc(t)}</span>`).join('')}</div>
        ${S.peranan === 'admin' ? `<a class="btn-putih" href="admin.html">${svg(I.perisai)}Panel pentadbiran</a>` : ''}
      </div>
      ${ILUSTRASI}
    </div>
    <figure class="motivasi" style="margin:0">
      <span class="lbl">Kata semangat hari ini</span>
      <blockquote>${esc(KATA[Math.floor(Date.now() / 864e5) % KATA.length])}</blockquote>
    </figure>
  </section>

  <section class="stats" aria-label="Statistik sekolah">
    ${[['Jumlah murid', nilai(k?.murid), I.murid, '#60A5FA', 'rgba(96,165,250,.15)'],
       ['Jumlah guru', nilai(k?.guru), I.guru, '#FBBF24', 'rgba(251,191,36,.15)'],
       ['Aplikasi', nilai(k?.app), I.app, '#C084FC', 'rgba(192,132,252,.15)'],
       ['Sumber PdP', nilai(k?.sumber), I.buku, '#34D399', 'rgba(52,211,153,.15)']]
      .map(([l, v, ic, c, bg]) => `<div class="stat"><span class="stat-ikon" style="background:${bg};color:${c}">${svg(ic)}</span><div><b>${v}</b><span>${l}</span></div></div>`).join('')}
  </section>
  ${D.ralat.kiraan ? `<p class="kosong ralat">Statistik gagal dimuatkan. <button class="btn-kecil" type="button" data-cuba>Cuba lagi</button></p>` : ''}

  <section class="panel" id="aplikasi" aria-labelledby="tAplikasi">
    <div class="panel-kepala">
      <div><h2 id="tAplikasi">${svg(I.app)}Aplikasi Saya</h2><p>Tekan bintang untuk simpan app kegemaran di menu sisi.</p></div>
      <div class="tab" role="group" aria-label="Tapis aplikasi">
        <button type="button" data-tapis="semua" aria-pressed="true">Semua</button>
        <button type="button" data-tapis="fav" aria-pressed="false">Kegemaran</button>
        <button type="button" data-tapis="vyrvo" aria-pressed="false">Vyrvo</button>
        <button type="button" data-tapis="luar" aria-pressed="false">Lain</button>
      </div>
    </div>
    <div class="app-grid" id="appGrid"></div>
  </section>

  <div class="dua">
    <section class="panel" id="sumber" aria-labelledby="tSumber">
      <div class="panel-kepala">
        <div><h2 id="tSumber">${svg(I.buku)}Sumber PdP terkini</h2><p>Bahan mengajar yang dikongsi guru sekolah ini.</p></div>
        <button class="btn-kecil utama" type="button" data-borang="sumber">${svg(I.tambah)}Kongsi sumber</button>
      </div>
      <div class="senarai" id="sumberSenarai"></div>
    </section>
    <div class="kanan">
      <section class="panel" aria-labelledby="tPeng">
        <div class="panel-kepala">
          <h2 id="tPeng">${svg(I.loceng)}Pengumuman</h2>
          ${S.peranan === 'admin' ? `<button class="btn-kecil" type="button" data-borang="pengumuman">${svg(I.tambah)}Tambah</button>` : ''}
        </div>
        <div class="senarai" id="pengSenarai"></div>
      </section>
      <section class="panel" aria-labelledby="tAcara">
        <div class="panel-kepala">
          <h2 id="tAcara">${svg(I.kalendar)}Takwim &amp; aktiviti</h2>
          ${S.peranan === 'admin' ? `<button class="btn-kecil" type="button" data-borang="acara">${svg(I.tambah)}Tambah</button>` : ''}
        </div>
        <div class="senarai" id="acaraSenarai"></div>
      </section>
    </div>
  </div>`;
  avatar($('fotoHero'), S.nama, S.gambar);
  lukisApps(); lukisSumber(); lukisPeng(); lukisAcara(); lukisFavSb(); lukisNotis();
}

const kosong = (ikonD, tajuk, teks) => `<div class="kosong">${svg(ikonD)}<b>${tajuk}</b>${teks}</div>`;
const ralat = n => `<div class="kosong ralat">Gagal memuatkan ${n}. <button class="btn-kecil" type="button" data-cuba>Cuba lagi</button></div>`;

let tapis = 'semua';
function lukisApps() {
  const fav = favBaca();
  let list = D.apps;
  if (tapis === 'fav') list = list.filter(a => fav.has(a.id));
  else if (tapis !== 'semua') list = list.filter(a => a.jenis === tapis);
  $('appGrid').innerHTML = D.ralat.app ? ralat('aplikasi') : list.map(a => {
    const k = appIkon(a), luar = a.jenis === 'luar';
    const desc = a.katalog_vyrvo?.keterangan || (() => { try { return new URL(a.url).host; } catch { return ''; } })();
    return `<article class="app">
      <div class="app-atas">
        <span class="app-ikon" style="background:${k ? warna[k] : 'rgba(255,255,255,.12)'}">${k ? svg(ikon[k]) : esc(ini(a.nama))}</span>
        <button class="bintang" type="button" data-fav="${a.id}" aria-pressed="${fav.has(a.id)}" aria-label="${fav.has(a.id) ? 'Buang' : 'Tambah'} ${esc(a.nama)} ${fav.has(a.id) ? 'daripada' : 'ke'} kegemaran"><svg viewBox="0 0 24 24" fill="${fav.has(a.id) ? 'currentColor' : 'none'}" stroke="currentColor" stroke-width="2" stroke-linejoin="round" aria-hidden="true"><path d="${I.bintang}"/></svg></button>
      </div>
      <div><h3>${esc(a.nama)}</h3><p>${esc(desc)}</p></div>
      <div class="app-bawah">
        <span class="app-jenis ${luar ? 'luar' : 'vyrvo'}">${luar ? 'Pautan' : 'Vyrvo'}</span>
        <a class="app-buka" href="${esc(safeUrl(a.url))}"${luar ? ' target="_blank" rel="noopener"' : ''}>Buka ${luar ? '↗' : '→'}</a>
      </div>
    </article>`;
  }).join('') || (tapis === 'fav'
    ? kosong(I.bintang, 'Belum ada kegemaran', 'Tekan ikon bintang pada mana-mana app.')
    : kosong(I.app, 'Belum ada aplikasi', S.peranan === 'admin' ? 'Tambah app melalui <a href="admin.html" style="color:#D8B4FE;font-weight:700">Panel pentadbiran</a>.' : 'Admin sekolah belum menambah aplikasi.'));
}

function lukisFavSb() {
  const fav = favBaca();
  const list = D.apps.filter(a => fav.has(a.id));
  $('sbFav').innerHTML = list.map(a => {
    const k = appIkon(a);
    return `<a class="sb-item" href="${esc(safeUrl(a.url))}" title="${esc(a.nama)}"${a.jenis === 'luar' ? ' target="_blank" rel="noopener"' : ''}><span class="sb-dot" style="background:${k ? warna[k] : 'rgba(255,255,255,.15)'}">${esc(ini(a.nama))}</span><span class="sb-teks">${esc(a.nama)}</span></a>`;
  }).join('') || '<p class="kosong-kecil">Tekan bintang pada app untuk tambah ke sini.</p>';
}

function bolehPadamSumber(s) { return S.peranan === 'admin' || s.dicipta_oleh === S.user.id; }
function lukisSumber() {
  $('sumberSenarai').innerHTML = D.ralat.sumber ? ralat('sumber') : D.sumber.map(s => {
    const [lbl, c, bg] = JENIS[s.jenis] ?? JENIS.pautan;
    return `<div class="baris">
      <span class="fail-ikon" style="background:${bg};color:${c}">${lbl}</span>
      <div class="baris-teks"><b>${esc(s.nama)}</b><span>${[s.subjek, tarikhPendek(s.created_at), s.saiz].filter(Boolean).map(esc).join(' · ')}</span></div>
      <div class="tindakan">
        <a href="${esc(safeUrl(s.url))}" target="_blank" rel="noopener" aria-label="Buka ${esc(s.nama)}" title="Buka">${svg(I.luar)}</a>
        ${bolehPadamSumber(s) ? `<button type="button" data-padam="sumber:${s.id}" aria-label="Padam ${esc(s.nama)}" title="Padam">${svg(I.sampah)}</button>` : ''}
      </div>
    </div>`;
  }).join('') || kosong(I.fail, 'Belum ada sumber dikongsi', 'Kongsi pautan Google Drive, slaid atau video untuk rakan guru.');
}

function lukisPeng() {
  $('pengSenarai').innerHTML = D.ralat.pengumuman ? ralat('pengumuman') : D.pengumuman.map(p => `
    <div class="baris" style="align-items:flex-start">
      <div class="baris-teks"><b style="white-space:normal">${esc(p.tajuk)}${p.penting ? '<span class="penting">Penting</span>' : ''}</b>
        ${p.isi ? `<span style="display:block;margin:3px 0;color:var(--pudar);font-size:12.5px;line-height:1.5">${esc(p.isi)}</span>` : ''}
        <span>${tarikhPendek(p.created_at)}</span></div>
      ${S.peranan === 'admin' ? `<div class="tindakan"><button type="button" data-padam="pengumuman:${p.id}" aria-label="Padam pengumuman" title="Padam">${svg(I.sampah)}</button></div>` : ''}
    </div>`).join('') || kosong(I.loceng, 'Tiada pengumuman', S.peranan === 'admin' ? 'Tekan "Tambah" untuk umumkan sesuatu kepada guru.' : 'Pengumuman daripada pentadbir akan dipaparkan di sini.');
}

function lukisAcara() {
  $('acaraSenarai').innerHTML = D.ralat.acara ? ralat('takwim') : D.acara.map(a => {
    const t = new Date(a.tarikh + 'T00:00:00');
    const julat = a.tarikh_akhir && a.tarikh_akhir !== a.tarikh ? 'Hingga ' + tarikhPendek(a.tarikh_akhir + 'T00:00:00') : t.toLocaleDateString('ms-MY', { weekday: 'long' });
    return `<div class="baris">
      <span class="tarikh-kotak"><b>${t.getDate()}</b><span>${BULAN[t.getMonth()]}</span></span>
      <div class="baris-teks"><b>${esc(a.tajuk)}</b><span>${esc([julat, a.lokasi].filter(Boolean).join(' · '))}</span></div>
      ${S.peranan === 'admin' ? `<div class="tindakan"><button type="button" data-padam="acara:${a.id}" aria-label="Padam ${esc(a.tajuk)}" title="Padam">${svg(I.sampah)}</button></div>` : ''}
    </div>`;
  }).join('') || kosong(I.kalendar, 'Tiada aktiviti akan datang', S.peranan === 'admin' ? 'Tekan "Tambah" untuk masukkan tarikh penting.' : 'Tarikh penting sekolah akan dipaparkan di sini.');
}

function lukisNotis() {
  const baru = D.pengumuman.filter(p => Date.now() - new Date(p.created_at) < 7 * 864e5);
  $('notisBil').style.display = baru.length ? '' : 'none';
  $('notisBil').textContent = baru.length;
  $('notisBtn').setAttribute('aria-label', `Pemberitahuan${baru.length ? ` (${baru.length} baharu)` : ''}`);
  $('notisSenarai').innerHTML = D.pengumuman.map(p => `<a class="notis-item" href="#tPeng"><b>${esc(p.tajuk)}</b><span>${tarikhPendek(p.created_at)}</span></a>`).join('')
    || '<p class="kosong-kecil" style="padding:12px;color:var(--lemah);font-size:13px;margin:0">Tiada pemberitahuan buat masa ini.</p>';
}

/* ---------- borang (sumber, pengumuman, acara) ---------- */
const BORANG = {
  sumber: { tajuk: 'Kongsi sumber PdP', html: `
    <label class="medan">Nama bahan<input name="nama" required maxlength="160" placeholder="cth. Latihan Pecahan Tahun 4"></label>
    <label class="medan">Pautan (Google Drive, Canva, YouTube…)<input name="url" type="url" required placeholder="https://"></label>
    <div class="dua-medan">
      <label class="medan">Jenis<select name="jenis">${Object.entries({ pautan: 'Auto ikut pautan', pdf: 'PDF', dokumen: 'Dokumen', slaid: 'Slaid', hamparan: 'Hamparan', video: 'Video', imej: 'Imej' }).map(([v, l]) => `<option value="${v}">${l}</option>`).join('')}</select></label>
      <label class="medan">Subjek (pilihan)<input name="subjek" maxlength="60" placeholder="cth. Matematik"></label>
    </div>
    <label class="medan">Saiz fail (pilihan)<input name="saiz" maxlength="20" placeholder="cth. 2.4 MB"></label>` },
  pengumuman: { tajuk: 'Tambah pengumuman', html: `
    <label class="medan">Tajuk<input name="tajuk" required maxlength="120"></label>
    <label class="medan">Butiran (pilihan)<textarea name="isi" maxlength="2000"></textarea></label>
    <label class="medan cek"><input type="checkbox" name="penting"> Tandakan sebagai penting</label>` },
  acara: { tajuk: 'Tambah aktiviti / tarikh penting', html: `
    <label class="medan">Nama aktiviti<input name="tajuk" required maxlength="120" placeholder="cth. Mesyuarat PIBG"></label>
    <div class="dua-medan">
      <label class="medan">Tarikh<input name="tarikh" type="date" required></label>
      <label class="medan">Hingga (pilihan)<input name="tarikh_akhir" type="date"></label>
    </div>
    <label class="medan">Lokasi (pilihan)<input name="lokasi" maxlength="120" placeholder="cth. Dewan Sekolah"></label>` }
};
let jenisBorang = null;
function bukaBorang(j) {
  jenisBorang = j;
  $('borang').innerHTML = `<h2>${BORANG[j].tajuk}</h2>${BORANG[j].html}<p class="mesej-ralat" id="ralatBorang" role="alert"></p>
    <div class="dlg-bawah"><button class="btn" type="button" data-tutup>Batal</button><button class="btn utama" type="submit">Simpan</button></div>`;
  $('dlg').showModal();
  $('borang').querySelector('input')?.focus();
}
$('dlg').addEventListener('click', e => { if (e.target.closest('[data-tutup]') || e.target === $('dlg')) $('dlg').close(); });
$('borang').addEventListener('submit', async e => {
  e.preventDefault();
  const f = e.target, sid = S.sekolah.id, salah = m => { $('ralatBorang').textContent = m; };
  const v = n => f.elements[n]?.value.trim() ?? '';
  let jadual = jenisBorang, rekod;
  if (jenisBorang === 'sumber') {
    if (!v('nama')) return salah('Nama bahan diperlukan.');
    if (!/^https:\/\//i.test(v('url'))) return salah('Pautan mesti bermula dengan https://');
    rekod = { sekolah_id: sid, nama: v('nama'), url: v('url'), jenis: v('jenis') === 'pautan' ? tekaJenis(v('url')) : v('jenis'), subjek: v('subjek') || null, saiz: v('saiz') || null };
  } else if (jenisBorang === 'pengumuman') {
    if (!v('tajuk')) return salah('Tajuk diperlukan.');
    rekod = { sekolah_id: sid, tajuk: v('tajuk'), isi: v('isi') || null, penting: f.elements.penting.checked };
  } else {
    if (!v('tajuk') || !v('tarikh')) return salah('Nama aktiviti dan tarikh diperlukan.');
    if (v('tarikh_akhir') && v('tarikh_akhir') < v('tarikh')) return salah('Tarikh akhir mesti selepas tarikh mula.');
    rekod = { sekolah_id: sid, tajuk: v('tajuk'), tarikh: v('tarikh'), tarikh_akhir: v('tarikh_akhir') || null, lokasi: v('lokasi') || null };
  }
  const btn = f.querySelector('[type=submit]');
  btn.disabled = true;
  const { error } = await sb.from(jadual).insert(rekod);
  btn.disabled = false;
  if (error) return salah('Gagal simpan: ' + error.message);
  $('dlg').close();
  toast({ sumber: 'Sumber dikongsi.', pengumuman: 'Pengumuman diterbitkan.', acara: 'Aktiviti ditambah.' }[jadual]);
  await muatSemua(); lukisPapan();
});

/* ---------- palet carian (Ctrl+K) ---------- */
let hasil = [], pilih = 0;
function itemPalet() {
  return [
    ...D.apps.map(a => ({ kump: 'Aplikasi', label: a.nama, href: safeUrl(a.url), luar: a.jenis === 'luar', dot: appIkon(a) ? warna[appIkon(a)] : 'rgba(255,255,255,.15)', ini: ini(a.nama) })),
    ...D.sumber.map(s => ({ kump: 'Sumber PdP', label: s.nama, href: safeUrl(s.url), luar: true, dot: (JENIS[s.jenis] ?? JENIS.pautan)[1], ini: (JENIS[s.jenis] ?? JENIS.pautan)[0] })),
    ...NAV().filter(n => !n.soon).map(n => ({ kump: 'Menu', label: n.label, href: n.href, dot: 'rgba(124,58,237,.5)', ini: n.label[0] }))
  ];
}
function lukisPalet() {
  const q = $('paletInput').value.trim().toLowerCase();
  hasil = itemPalet().filter(i => i.label.toLowerCase().includes(q)).slice(0, 30);
  pilih = Math.min(pilih, Math.max(hasil.length - 1, 0));
  let kump = '';
  $('paletHasil').innerHTML = hasil.map((h, i) => {
    const kepala = h.kump !== kump ? `<div class="palet-kump">${(kump = h.kump)}</div>` : '';
    return `${kepala}<a class="palet-item" role="option" id="p${i}" aria-selected="${i === pilih}" href="${esc(h.href)}"${h.luar ? ' target="_blank" rel="noopener"' : ''}><span class="sb-dot" style="background:${h.dot}">${esc(h.ini)}</span>${esc(h.label)}${h.luar ? '<small>↗</small>' : ''}</a>`;
  }).join('') || '<div class="kosong" style="margin:8px">Tiada padanan.</div>';
  $('paletInput').setAttribute('aria-activedescendant', hasil.length ? 'p' + pilih : '');
}
function bukaPalet() {
  if (!S?.sekolah) return;
  $('paletInput').value = ''; pilih = 0; lukisPalet();
  $('palet').showModal(); $('paletInput').focus();
}
$('cariBtn').addEventListener('click', bukaPalet);
document.addEventListener('keydown', e => {
  if ((e.ctrlKey || e.metaKey) && e.key.toLowerCase() === 'k') { e.preventDefault(); $('palet').open ? $('palet').close() : bukaPalet(); }
});
$('paletInput').addEventListener('input', () => { pilih = 0; lukisPalet(); });
$('paletInput').addEventListener('keydown', e => {
  if (e.key === 'ArrowDown') { e.preventDefault(); pilih = Math.min(pilih + 1, hasil.length - 1); lukisPalet(); $('p' + pilih)?.scrollIntoView({ block: 'nearest' }); }
  if (e.key === 'ArrowUp') { e.preventDefault(); pilih = Math.max(pilih - 1, 0); lukisPalet(); $('p' + pilih)?.scrollIntoView({ block: 'nearest' }); }
  if (e.key === 'Enter' && hasil[pilih]) { e.preventDefault(); $('p' + pilih).click(); $('palet').close(); }
});
$('palet').addEventListener('click', e => { if (e.target === $('palet') || e.target.closest('.palet-item')) $('palet').close(); });

/* ---------- tindakan dalam papan ---------- */
$('utama').addEventListener('click', async e => {
  const t = e.target.closest('button');
  if (!t) return;
  if (t.dataset.tapis) {
    tapis = t.dataset.tapis;
    t.parentElement.querySelectorAll('button').forEach(b => b.setAttribute('aria-pressed', String(b === t)));
    lukisApps();
  } else if (t.dataset.fav) {
    const fav = favBaca(), ada = fav.has(t.dataset.fav);
    ada ? fav.delete(t.dataset.fav) : fav.add(t.dataset.fav);
    favSimpan(fav); lukisApps(); lukisFavSb();
    toast(ada ? 'Dibuang daripada kegemaran.' : 'Ditambah ke kegemaran.');
  } else if (t.dataset.borang) {
    bukaBorang(t.dataset.borang);
  } else if (t.dataset.padam) {
    const [jadual, id] = t.dataset.padam.split(':');
    if (!confirm('Padam item ini?')) return;
    const { error } = await sb.from(jadual).delete().eq('id', id);
    if (error) return toast('Gagal padam: ' + error.message, 'salah');
    toast('Dipadam.');
    await muatSemua(); lukisPapan();
  } else if ('cuba' in t.dataset) {
    await muatSemua(); lukisPapan();
  }
});

/* ---------- mula ---------- */
pasangSb(); lukisNav();
S = await sesi().catch(e => { console.error(e); return null; });
if (!S) {
  $('utama').innerHTML = `<section class="panel masuk">
    <svg width="64" height="64" viewBox="0 0 64 64" aria-hidden="true"><path d="M31 22C24 16 14 16 7 18V50C14 48 24 48 31 54Z" fill="#A78BFA"/><path d="M33 22C40 16 50 16 57 18V50C50 48 40 48 33 54Z" fill="#DDD6FE"/><circle cx="32" cy="10" r="6" fill="#FB923C"/></svg>
    <h1>Selamat datang ke CikguHub</h1>
    <p>Satu log masuk untuk semua aplikasi sekolah, sumber PdP dan makluman sekolah anda.</p>
    <button class="btn-google" type="button" id="masuk"><svg width="18" height="18" viewBox="0 0 48 48" aria-hidden="true"><path fill="#FFC107" d="M43.6 20.5H42V20H24v8h11.3C33.7 32.7 29.2 36 24 36c-6.6 0-12-5.4-12-12s5.4-12 12-12c3.1 0 5.8 1.2 7.9 3.1l5.7-5.7C34 6.1 29.3 4 24 4 12.9 4 4 12.9 4 24s8.9 20 20 20 20-8.9 20-20c0-1.3-.1-2.4-.4-3.5z"/><path fill="#FF3D00" d="M6.3 14.7l6.6 4.8C14.7 15.1 19 12 24 12c3.1 0 5.8 1.2 7.9 3.1l5.7-5.7C34 6.1 29.3 4 24 4 16.3 4 9.7 8.3 6.3 14.7z"/><path fill="#4CAF50" d="M24 44c5.2 0 9.9-2 13.4-5.2l-6.2-5.2C29.2 35.1 26.7 36 24 36c-5.2 0-9.6-3.3-11.3-7.9l-6.5 5C9.5 39.6 16.2 44 24 44z"/><path fill="#1976D2" d="M43.6 20.5H42V20H24v8h11.3c-.8 2.2-2.2 4.2-4.1 5.6l6.2 5.2C37 39.2 44 34 44 24c0-1.3-.1-2.4-.4-3.5z"/></svg>Log masuk dengan Google</button>
  </section>`;
  $('masuk').addEventListener('click', logMasuk);
} else {
  $('hdKanan').style.display = 'flex';
  avatar($('av'), S.nama, S.gambar);
  $('hdNama').textContent = S.nama;
  $('hdPeranan').textContent = S.peranan === 'admin' ? 'Admin sekolah' : S.sekolah ? 'Guru' : 'Belum berdaftar';
  $('mNama').textContent = S.nama;
  $('mEmel').textContent = S.user.email;
  $('mAdmin').style.display = S.peranan === 'admin' ? '' : 'none';
  jatuh($('notisBtn'), $('notisMenu'));
  jatuh($('profilBtn'), $('profilMenu'));
  $('keluar').addEventListener('click', () => { if (confirm('Log keluar daripada CikguHub?')) logKeluar(); });
  lukisNav();
  if (!S.sekolah) {
    $('utama').innerHTML = `<section class="panel masuk"><h1>Akaun belum didaftarkan</h1>
      <p>Akaun <b>${esc(S.user.email)}</b> belum dimasukkan ke mana-mana sekolah dalam CikguHub. Minta admin sekolah anda tambah emel ini di halaman Guru.</p></section>`;
    lukisNotis();
  } else {
    await muatSemua();
    lukisPapan();
  }
}
