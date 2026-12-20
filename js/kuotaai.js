// Kuota AI sekolah: 1 kali untuk takwim, 1 kali untuk jadual. Tambahan dimohon daripada superadmin Vyrvo.
// const k = kuotaAI({ sb, sid, jenis: 'takwim', el, label: 'takwim', bolehMula: ok => … });
// await k.segar();  const sesiId = await k.sesi();  // null jika dibatalkan; ralat jika kuota habis
// k.tamat();        // panggil selepas hasil disimpan — sesi ditutup
export function kuotaAI({ sb, sid, jenis, el, label = jenis, bolehMula = () => {} }) {
  const kunci = `ai_sesi_${jenis}_${sid}`;
  const simpanan = () => {
    try { const v = JSON.parse(sessionStorage.getItem(kunci)); return v && v.tamat > Date.now() ? v.id : null; } catch { return null; }
  };
  let baki = 1;
  const tarikh = t => new Date(t).toLocaleDateString('ms-MY', { day: 'numeric', month: 'short', year: 'numeric' });

  async function segar() {
    const [rk, rp] = await Promise.all([
      sb.from('ai_kuota').select('baki').eq('sekolah_id', sid).eq('jenis', jenis).maybeSingle(),
      sb.from('ai_permohonan').select('status, created_at, diproses_at').eq('sekolah_id', sid).eq('jenis', jenis).order('created_at', { ascending: false }).limit(1)
    ]);
    baki = rk.data ? rk.data.baki : 1;
    const p = rp.data?.[0], aktif = simpanan();
    if (aktif) el.innerHTML = '<span class="kuota ok">✓ Sesi AI aktif — boleh cuba semula dalam masa 3 jam.</span>';
    else if (baki > 0) el.innerHTML = `<span class="kuota ok">Baki penggunaan AI ${label}: <b>${baki} kali</b>.</span>`;
    else if (p?.status === 'menunggu') el.innerHTML = `<span class="kuota tunggu">⏳ Permohonan dihantar pada ${tarikh(p.created_at)} — menunggu kelulusan Vyrvo.</span>`;
    else el.innerHTML = `<span class="kuota habis">Kuota AI ${label} sudah digunakan.${p?.status === 'tolak' ? ` Permohonan terakhir ditolak (${tarikh(p.diproses_at)}).` : ''}</span>
      <button type="button" class="kuota-mohon" data-mohon>Mohon kebenaran semula</button>`;
    bolehMula(!!aktif || baki > 0);
    return { baki, aktif };
  }

  el.addEventListener('click', async e => {
    if (!e.target.closest('[data-mohon]')) return;
    const c = prompt(`Mohon kebenaran menggunakan AI ${label} sekali lagi.\nNyatakan sebab (cth. takwim/jadual dikemas kini):`, '');
    if (c === null) return;
    const { error } = await sb.from('ai_permohonan').insert({ sekolah_id: sid, jenis, catatan: c.trim().slice(0, 500) || null });
    if (error) alert(error.code === '23505' ? 'Permohonan sudah dihantar dan sedang menunggu kelulusan.' : 'Gagal menghantar permohonan: ' + error.message);
    segar();
  });

  async function sesi() {
    const ada = simpanan();
    if (ada) return ada;
    if (baki <= 0) throw new Error('Kuota AI sudah digunakan. Tekan "Mohon kebenaran semula".');
    if (!confirm(`Penggunaan AI ${label} terhad kepada ${baki} kali bagi sekolah anda.\nSelepas ini, penggunaan tambahan perlu dimohon daripada Vyrvo.\n\nTeruskan sekarang?`)) return null;
    const { data, error } = await sb.rpc('mula_ai', { p_sekolah: sid, p_jenis: jenis });
    if (error) throw new Error(/KUOTA_HABIS/.test(error.message) ? 'Kuota AI sudah digunakan.' : error.message);
    sessionStorage.setItem(kunci, JSON.stringify({ id: data, tamat: Date.now() + 2.9 * 3600e3 }));
    segar();
    return data;
  }

  const tamat = () => { sessionStorage.removeItem(kunci); segar(); };
  return { segar, sesi, tamat };
}
