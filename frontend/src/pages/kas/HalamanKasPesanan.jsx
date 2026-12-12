import { useEffect, useMemo, useState } from 'react';
import { useSearchParams } from 'react-router-dom';
import { toast } from 'sonner';
import { Plus, Trash2, CheckCircle2, Clock, XCircle, Banknote, ClipboardList, Receipt, MessageCircle, HandCoins } from 'lucide-react';
import { api, formatRupiah, formatTanggal, getApiErrorMessage, todayYmd } from '../../lib/klienApi';
import { buildWhatsAppUrl, isMobileDevice } from '../../lib/whatsapp';
import FilterDropdown from '../../components/FilterDropdown';

function buildWaUrl(order) {
  const statusPesanan =
    order.status_pesanan === 'SELESAI_DIAMBIL'
      ? 'sudah selesai & siap diambil ✅'
      : order.status_pesanan === 'DIBATALKAN'
      ? 'telah dibatalkan ❌'
      : 'sedang kami siapkan 📦';
  const statusBayar =
    order.status_bayar === 'SUDAH_BAYAR'
      ? 'Lunas ✅'
      : order.status_bayar === 'DP_SEBAGIAN'
      ? `DP Sebagian (Sisa: ${formatRupiah(order.sisa_tagihan)}) ⏳`
      : `Belum Bayar (Tagihan: ${formatRupiah(order.sisa_tagihan || order.total_nominal)}) ⏳`;

  const itemsText =
    Array.isArray(order.items) && order.items.length > 0
      ? [
          ``,
          `🛒 *Rincian Pesanan:*`,
          ...order.items.map(
            (it) => `  • ${it.nama_item} (${it.qty} ${it.satuan}) — ${formatRupiah(it.subtotal)}`
          ),
        ]
      : [];

  const text = [
    `🌿 *INFO PESANAN SAKUBUMI RW 11*`,
    `_Buruan SAE / Bumi Hade_`,
    ``,
    `Halo Bapak/Ibu *${order.nama_pemesan || 'Warga'}* 👋`,
    `Berikut informasi pesanan Anda:`,
    ``,
    `🧾 No. Pesanan: *${order.no_pesanan}*`,
    `📅 Tanggal: ${formatTanggal(order.tanggal_pesan)}`,
    `📌 Status Pesanan: *${statusPesanan}*`,
    `💳 Status Bayar: *${statusBayar}*`,
    ...itemsText,
    ``,
    `💰 Total Tagihan: *${formatRupiah(order.total_nominal)}*`,
    ``,
    `Terima kasih banyak sudah berbelanja di *Bumi Hade RW 11*! 🙏😊`,
  ].join('\n');

  return buildWhatsAppUrl(order?.no_hp_pemesan, text);
}

export default function HalamanKasPesanan() {
  const [searchParams, setSearchParams] = useSearchParams();
  const [viewMode, setViewMode] = useState(() =>
    searchParams.get('tab') === 'riwayat' ? 'riwayat' : 'pesanan'
  );
  const [pesanan, setPesanan] = useState([]);
  const [sales, setSales] = useState([]);
  const [loadingSales, setLoadingSales] = useState(true);
  const [akun, setAkun] = useState([]);
  const [kontak, setKontak] = useState([]);
  const [produk, setProduk] = useState([]);
  const [loading, setLoading] = useState(true);
  const [tab, setTab] = useState('ALL'); // ALL | BELUM_LUNAS | SUDAH_BAYAR

  const [showCreate, setShowCreate] = useState(false);
  const [form, setForm] = useState({
    tanggal_pesan: todayYmd(),
    tanggal_ambil_kirim: todayYmd(),
    kontak_id: '',
    nama_pemesan: '',
    no_hp_pemesan: '',
    status_bayar: 'BELUM_BAYAR',
    nominal_dibayar: '',
    akun_kas_id: '',
    catatan: '',
    items: [{ produk_id: '', nama_item: '', qty: 1, satuan: 'ikat', harga_satuan: 0 }],
  });

  const [lunasiTarget, setLunasiTarget] = useState(null);
  const [lunasiForm, setLunasiForm] = useState({ akun_kas_id: '', nominal_bayar: '', tanggal: todayYmd() });
  const [openOrderIds, setOpenOrderIds] = useState({});
  const [busyOrderId, setBusyOrderId] = useState(null);

  const toggleOrderItems = (id) => {
    setOpenOrderIds((prev) => ({ ...prev, [id]: !prev[id] }));
  };

  const loadAll = async () => {
    setLoading(true);
    setLoadingSales(true);
    try {
      const [pRes, akRes, kRes, prRes, sRes] = await Promise.all([
        api.get('/kas/pesanan'),
        api.get('/kas/akun'),
        api.get('/kontak'),
        api.get('/pos/produk'),
        api.get('/pos/penjualan'),
      ]);
      setPesanan(pRes.data?.data || []);
      const allAkun = akRes.data?.data || [];
      setAkun(allAkun.filter((a) => (a.unit_usaha ? a.unit_usaha === 'MART' : !/sampah/i.test(String(a.nama_akun || '')))));
      setKontak(kRes.data?.data || []);
      setProduk(prRes.data?.data || []);
      setSales(sRes.data?.data || []);
    } catch (err) {
      toast.error(getApiErrorMessage(err));
    } finally {
      setLoading(false);
      setLoadingSales(false);
    }
  };

  useEffect(() => {
    loadAll();
  }, []);

  const filteredPesanan = useMemo(() => {
    if (tab === 'BELUM_LUNAS') {
      return pesanan.filter((r) => r.status_bayar !== 'SUDAH_BAYAR' && r.status_pesanan !== 'DIBATALKAN');
    }
    if (tab === 'SUDAH_BAYAR') {
      return pesanan.filter((r) => r.status_bayar === 'SUDAH_BAYAR');
    }
    return pesanan;
  }, [pesanan, tab]);

  const riwayatPenjualan = useMemo(() => {
    const fromPesanan = pesanan
      .filter((p) => p.status_pesanan === 'SELESAI_DIAMBIL' && p.status_bayar === 'SUDAH_BAYAR')
      .map((p) => ({
        id: `psn-${p.id}`,
        no_struk: p.no_pesanan,
        tanggal: p.tanggal_pesan,
        metode_bayar: p.nama_akun && /qris|bank|ewallet/i.test(p.nama_akun) ? 'QRIS' : 'TUNAI',
        grand_total: Number(p.total_nominal || 0),
        nama_pembeli: p.nama_pemesan,
        nama_akun: p.nama_akun,
        items: (p.items || []).map((it) => ({
          id: it.id,
          nama_produk_snapshot: it.nama_item,
          qty: it.qty,
          satuan_snapshot: it.satuan,
          subtotal: it.subtotal,
        })),
      }));

    const fromPos = (sales || []).map((s) => ({
      ...s,
      id: `pos-${s.id}`,
      grand_total: Number(s.grand_total || 0),
    }));

    return [...fromPesanan, ...fromPos].sort((a, b) =>
      String(b.tanggal || '').localeCompare(String(a.tanggal || ''))
    );
  }, [pesanan, sales]);

  const totalOmzetPenjualan = useMemo(
    () => riwayatPenjualan.reduce((sum, s) => sum + Number(s.grand_total || 0), 0),
    [riwayatPenjualan]
  );

  const totalForm = form.items.reduce((s, it) => s + Number(it.qty || 0) * Number(it.harga_satuan || 0), 0);

  const handleSelectProduk = (idx, produkId) => {
    const next = [...form.items];
    const found = produk.find((p) => String(p.id) === String(produkId));
    if (found) {
      next[idx] = {
        ...next[idx],
        produk_id: found.id,
        nama_item: found.nama_produk,
        satuan: found.satuan,
        harga_satuan: found.harga_jual,
      };
    } else {
      next[idx] = { ...next[idx], produk_id: '' };
    }
    setForm({ ...form, items: next });
  };

  const handleCreate = async (e) => {
    e.preventDefault();
    try {
      await api.post('/kas/pesanan', {
        ...form,
        kontak_id: form.kontak_id ? Number(form.kontak_id) : null,
        akun_kas_id: form.akun_kas_id ? Number(form.akun_kas_id) : null,
        nominal_dibayar: form.status_bayar === 'DP_SEBAGIAN' ? Number(form.nominal_dibayar || 0) : 0,
      });
      toast.success('Pesanan berhasil dicatat!');
      setShowCreate(false);
      setForm({
        tanggal_pesan: todayYmd(),
        tanggal_ambil_kirim: todayYmd(),
        kontak_id: '',
        nama_pemesan: '',
        no_hp_pemesan: '',
        status_bayar: 'BELUM_BAYAR',
        nominal_dibayar: '',
        akun_kas_id: '',
        catatan: '',
        items: [{ produk_id: '', nama_item: '', qty: 1, satuan: 'ikat', harga_satuan: 0 }],
      });
      loadAll();
    } catch (err) {
      toast.error(getApiErrorMessage(err));
    }
  };

  const handleLunasi = async (e) => {
    e.preventDefault();
    try {
      await api.post(`/kas/pesanan/${lunasiTarget.id}/lunasi`, {
        akun_kas_id: Number(lunasiForm.akun_kas_id),
        nominal_bayar: Number(lunasiForm.nominal_bayar),
        tanggal: lunasiForm.tanggal,
      });
      toast.success('Pelunasan pesanan berhasil dicatat ke Kas!');
      setLunasiTarget(null);
      loadAll();
    } catch (err) {
      toast.error(getApiErrorMessage(err));
    }
  };

  const handleStatusChange = async (id, status_pesanan) => {
    if (busyOrderId === id) return;
    setBusyOrderId(id);
    try {
      const res = await api.patch(`/kas/pesanan/${id}/status`, { status_pesanan });
      toast.success(res.data?.message || 'Status pesanan diperbarui.');
      loadAll();
    } catch (err) {
      toast.error(getApiErrorMessage(err));
    } finally {
      setBusyOrderId(null);
    }
  };

  const handleCatatHutang = async (id) => {
    if (busyOrderId === id) return;
    setBusyOrderId(id);
    try {
      const res = await api.post(`/kas/pesanan/${id}/hutang`);
      toast.success(res.data?.message || 'Pesanan dicatat ke Hutang & Piutang.');
      loadAll();
    } catch (err) {
      toast.error(getApiErrorMessage(err));
    } finally {
      setBusyOrderId(null);
    }
  };

  const switchView = (mode) => {
    setViewMode(mode);
    if (mode === 'riwayat') {
      setSearchParams({ tab: 'riwayat' }, { replace: true });
    } else {
      setSearchParams({}, { replace: true });
    }
  };

  return (
    <div className="space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-3">
        <div>
          <h1 className="font-display text-2xl sm:text-3xl font-extrabold text-[#0F4C36] tracking-tight">
            Pencatatan Pesanan &amp; Riwayat Penjualan
          </h1>
          <p className="text-xs sm:text-sm text-[#436152]">
            Catat pesanan warga/pre-order, pantau status bayar, dan lihat riwayat transaksi penjualan POS.
          </p>
        </div>
        <button
          onClick={() => setShowCreate(true)}
          className="inline-flex items-center justify-center gap-1.5 px-5 py-2.5 rounded-full bg-[#F06418] hover:bg-[#D9530D] text-white text-xs font-extrabold shadow-sm transition-colors self-start sm:self-auto"
        >
          <Plus className="w-4 h-4" />
          Buat Pesanan Baru
        </button>
      </div>

      {/* Tab Switcher: Pencatatan Pesanan vs Riwayat Penjualan */}
      <div className="inline-flex p-1 rounded-full bg-white border border-[#D6DFC8] shadow-2xs">
        <button
          type="button"
          onClick={() => switchView('pesanan')}
          className={`inline-flex items-center gap-1.5 px-4 py-2 rounded-full text-xs font-extrabold transition-all ${
            viewMode === 'pesanan'
              ? 'bg-[#0F4C36] text-white shadow-xs'
              : 'text-[#436152] hover:text-[#0F4C36]'
          }`}
        >
          <ClipboardList className="w-3.5 h-3.5" />
          <span>Pencatatan Pesanan ({filteredPesanan.length})</span>
        </button>
        <button
          type="button"
          onClick={() => switchView('riwayat')}
          className={`inline-flex items-center gap-1.5 px-4 py-2 rounded-full text-xs font-extrabold transition-all ${
            viewMode === 'riwayat'
              ? 'bg-[#0F4C36] text-white shadow-xs'
              : 'text-[#436152] hover:text-[#0F4C36]'
          }`}
        >
          <Receipt className="w-3.5 h-3.5" />
          <span>Riwayat Penjualan ({riwayatPenjualan.length})</span>
        </button>
      </div>

      {viewMode === 'riwayat' ? (
        <div className="space-y-4">
          {/* Ringkasan Omzet Penjualan */}
          <div className="grid grid-cols-2 divide-x divide-[#D6DFC8] px-1">
            <div className="pr-4">
              <p className="text-xs font-bold text-[#577364]">Total Transaksi Selesai</p>
              <p className="font-display text-xl sm:text-2xl font-extrabold text-[#0F4C36]">
                {riwayatPenjualan.length}
              </p>
            </div>
            <div className="pl-4">
              <p className="text-xs font-bold text-[#577364]">Total Omzet Penjualan</p>
              <p className="font-display text-xl sm:text-2xl font-extrabold text-emerald-700">
                {formatRupiah(totalOmzetPenjualan)}
              </p>
            </div>
          </div>

          {loadingSales ? (
            <div className="bg-white rounded-2xl border border-[#D6DFC8] p-8 text-center text-sm text-[#577364]">
              Memuat riwayat penjualan...
            </div>
          ) : riwayatPenjualan.length === 0 ? (
            <div className="bg-white rounded-2xl border border-[#D6DFC8] p-8 text-center text-sm text-[#577364]">
              Belum ada riwayat penjualan selesai.
            </div>
          ) : (
            <div className="space-y-3">
              {riwayatPenjualan.map((s) => (
                <div key={s.id} className="bg-white rounded-2xl border border-[#E2E6D8] p-4 shadow-xs space-y-2.5">
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <div className="flex items-center gap-2">
                      <Receipt className="w-4 h-4 text-[#0F4C36]" />
                      <span className="font-mono font-extrabold text-sm text-[#0F4C36]">{s.no_struk}</span>
                      <span className="text-xs text-[#577364]">{formatTanggal(s.tanggal)}</span>
                    </div>
                    <div className="flex items-center gap-2">
                      <span
                        className={`px-2.5 py-0.5 rounded-full text-[11px] font-bold ${
                          s.metode_bayar === 'KASBON_BELUM_BAYAR'
                            ? 'bg-amber-100 text-amber-800'
                            : 'bg-emerald-100 text-emerald-800'
                        }`}
                      >
                        {s.metode_bayar}
                      </span>
                      <span className="font-display font-extrabold text-base text-[#F06418]">
                        {formatRupiah(s.grand_total)}
                      </span>
                    </div>
                  </div>
                  <p className="text-xs font-semibold text-[#436152]">
                    Pembeli: <strong className="text-[#0F4C36]">{s.nama_pembeli}</strong>
                    {s.nama_akun ? ` • Masuk ke: ${s.nama_akun}` : ''}
                  </p>
                  <div className="flex flex-wrap gap-1.5 pt-1">
                    {(s.items || []).map((it) => (
                      <span key={it.id} className="text-xs bg-[#FAF7E8] border border-[#E2E6D8] text-[#0F4C36] px-2.5 py-1 rounded-lg">
                        {it.nama_produk_snapshot}: {it.qty} {it.satuan_snapshot} ({formatRupiah(it.subtotal)})
                      </span>
                    ))}
                  </div>
                </div>
              ))}
            </div>
          )}
        </div>
      ) : (
        <>

      {/* Filter Dropdown */}
      <div className="flex items-center gap-3 pb-3 border-b border-[#D6DFC8]">
        <FilterDropdown
          label="Filter"
          activeCount={tab !== 'ALL' ? 1 : 0}
          onReset={() => setTab('ALL')}
        >
          <div>
            <p className="text-[11px] font-bold uppercase tracking-wider text-pink-700 mb-1.5">
              Status Pembayaran
            </p>
            <div className="flex flex-col gap-1.5">
              {[
                { key: 'ALL', label: 'Semua Pesanan' },
                { key: 'BELUM_LUNAS', label: 'Pesanan Belum Lunas' },
                { key: 'SUDAH_BAYAR', label: 'Sudah Lunas' },
              ].map((t) => (
                <button
                  key={t.key}
                  type="button"
                  onClick={() => setTab(t.key)}
                  className={`w-full text-left px-3.5 py-2 rounded-xl text-xs font-bold transition-all ${
                    tab === t.key
                      ? 'bg-gradient-to-r from-pink-500 via-rose-500 to-pink-600 text-white shadow-sm'
                      : 'bg-gradient-to-r from-pink-50 to-rose-50 text-pink-900 border border-pink-200 hover:from-pink-100 hover:to-rose-100'
                  }`}
                >
                  {t.label}
                </button>
              ))}
            </div>
          </div>
        </FilterDropdown>
        <span className="text-xs font-semibold text-[#577364]">
          {tab === 'ALL' ? 'Semua Pesanan' : tab === 'BELUM_LUNAS' ? 'Pesanan Belum Lunas' : 'Sudah Lunas'}
        </span>
      </div>

      {/* List Pesanan (Grid 2 Kolom Profesional) */}
      {loading ? (
        <div className="rounded-2xl bg-white border border-[#E2E6D8] p-10 text-center text-sm text-[#577364] shadow-xs">
          Memuat pesanan...
        </div>
      ) : filteredPesanan.length === 0 ? (
        <div className="rounded-2xl bg-white border border-[#E2E6D8] p-10 text-center text-sm text-[#577364] shadow-xs">
          Tidak ada data pesanan.
        </div>
      ) : (
        <div className="space-y-3">
          {filteredPesanan.map((p) => {
            const waUrl = buildWaUrl(p);
            const buyerInitial = String(p.nama_pemesan || 'W').charAt(0).toUpperCase();
            const isExpanded = Boolean(openOrderIds[p.id]);
            const itemCount = (p.items || []).length;
            return (
              <div
                key={p.id}
                className="rounded-2xl bg-white border border-[#E2E6D8] shadow-xs overflow-hidden hover:border-[#B8C9B0] hover:shadow-md transition-all flex flex-col"
              >
                {/* Card Header */}
                <div className="px-5 py-3 bg-[#FAF7E8]/80 border-b border-[#E2E6D8] flex flex-wrap items-center justify-between gap-2">
                  <div className="flex flex-wrap items-center gap-2">
                    <span className="font-mono font-extrabold text-[#0F4C36] text-xs">
                      {p.no_pesanan}
                    </span>
                    <span
                      className={`px-2.5 py-0.5 rounded-full text-[10px] font-extrabold ${
                        p.status_bayar === 'SUDAH_BAYAR'
                          ? 'bg-emerald-100 text-emerald-800'
                          : p.status_bayar === 'DP_SEBAGIAN'
                          ? 'bg-amber-100 text-amber-800'
                          : 'bg-rose-100 text-rose-800'
                      }`}
                    >
                      {p.status_bayar === 'SUDAH_BAYAR' ? 'LUNAS' : p.status_bayar}
                    </span>
                    <span className="px-2.5 py-0.5 rounded-full text-[10px] font-extrabold bg-[#EBF5D6] text-[#0F4C36]">
                      {p.status_pesanan}
                    </span>
                  </div>

                  {waUrl && (
                    <a
                      href={waUrl}
                      target={isMobileDevice() ? undefined : '_blank'}
                      rel={isMobileDevice() ? undefined : 'noopener noreferrer'}
                      className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-emerald-600 hover:bg-emerald-700 text-white text-[11px] font-extrabold shadow-2xs transition-colors"
                    >
                      <MessageCircle className="w-3.5 h-3.5" />
                      <span>Kirim Pesan WA</span>
                    </a>
                  )}
                </div>

                {/* Buyer, Total & Triangle Toggle */}
                <div className="px-5 py-4 flex items-center justify-between gap-3">
                  <div className="flex items-start gap-3 min-w-0">
                    <div className="w-10 h-10 rounded-xl bg-[#A3D929] text-[#0F4C36] font-extrabold text-sm flex items-center justify-center shrink-0">
                      {buyerInitial}
                    </div>
                    <div className="min-w-0 space-y-0.5">
                      <p className="text-sm sm:text-base font-extrabold text-[#0F4C36] truncate">
                        {p.nama_pemesan}
                      </p>
                      <p className="text-[11px] text-[#577364] flex items-center gap-1">
                        <Clock className="w-3 h-3 shrink-0" />
                        <span>
                          {formatTanggal(p.tanggal_pesan)}
                          {p.tanggal_ambil_kirim ? ` • Ambil: ${formatTanggal(p.tanggal_ambil_kirim)}` : ''}
                        </span>
                      </p>
                    </div>
                  </div>

                  <div className="flex items-center gap-3 shrink-0">
                    <div className="text-right">
                      <p className="text-[10px] font-bold uppercase tracking-wider text-[#577364]">Total</p>
                      <p className="font-display text-lg font-extrabold text-[#F06418]">
                        {formatRupiah(p.total_nominal)}
                      </p>
                      {Number(p.sisa_tagihan) > 0 && (
                        <p className="text-[11px] font-bold text-rose-600">
                          Sisa: {formatRupiah(p.sisa_tagihan)}
                        </p>
                      )}
                    </div>

                    <button
                      type="button"
                      onClick={() => toggleOrderItems(p.id)}
                      title={isExpanded ? 'Tutup rincian pesanan' : 'Lihat rincian pesanan'}
                      aria-label={isExpanded ? 'Tutup rincian pesanan' : 'Lihat rincian pesanan'}
                      className="w-8 h-8 rounded-xl bg-[#FAF7E8] hover:bg-[#EBF5D6] border border-[#E2E6D8] flex items-center justify-center text-[#0F4C36] transition-colors shrink-0"
                    >
                      <svg
                        viewBox="0 0 12 12"
                        className={`w-3 h-3 fill-current transition-transform duration-200 ${
                          isExpanded ? 'rotate-180' : ''
                        }`}
                        aria-hidden="true"
                      >
                        <polygon points="2,4 10,4 6,9" />
                      </svg>
                    </button>
                  </div>
                </div>

                {/* Items List (Collapsible via Triangle Arrow) */}
                {isExpanded && (
                  <div className="px-5 py-3 border-t border-dashed border-[#E2E6D8] space-y-1.5 text-xs bg-[#FAF7E8]/30">
                    <p className="text-[10px] font-bold uppercase tracking-wider text-[#577364] pb-0.5">
                      Rincian Pesanan ({itemCount} item)
                    </p>
                    {(p.items || []).map((it) => (
                      <div key={it.id} className="flex items-center justify-between gap-3">
                        <span className="text-[#436152] truncate">
                          <strong className="text-[#0F4C36]">{it.nama_item}</strong>{' '}
                          <span className="text-[#577364]">
                            ({it.qty} {it.satuan} × {formatRupiah(it.harga_satuan)})
                          </span>
                        </span>
                        <span className="font-bold text-[#0F4C36] shrink-0">{formatRupiah(it.subtotal)}</span>
                      </div>
                    ))}
                    {p.catatan && (
                      <p className="text-[11px] text-[#577364] bg-[#FAF7E8] px-2.5 py-1.5 rounded-lg mt-2 border border-[#E2E6D8]">
                        Catatan: {p.catatan}
                      </p>
                    )}
                  </div>
                )}

                {/* Action Footer (only if actions exist) */}
                {(p.status_pesanan === 'DIPESAN' ||
                  (p.status_bayar !== 'SUDAH_BAYAR' && p.status_pesanan !== 'DIBATALKAN')) && (
                  <div className="px-5 py-3 bg-[#FAF7E8]/50 border-t border-[#E2E6D8] flex flex-wrap items-center justify-between gap-2">
                    <div className="flex flex-wrap items-center gap-2">
                      {p.status_pesanan === 'DIPESAN' && (
                        <>
                          <button
                            type="button"
                            disabled={busyOrderId === p.id}
                            onClick={() => handleStatusChange(p.id, 'SELESAI_DIAMBIL')}
                            className="inline-flex items-center gap-1.5 px-4 py-1.5 rounded-full bg-[#0F4C36] hover:bg-[#146346] disabled:opacity-50 text-white text-xs font-extrabold shadow-xs transition-colors"
                          >
                            <CheckCircle2 className="w-3.5 h-3.5 text-[#A3D929]" />
                            <span>Oke</span>
                          </button>
                          <button
                            type="button"
                            disabled={busyOrderId === p.id}
                            onClick={() => handleStatusChange(p.id, 'DIBATALKAN')}
                            className="inline-flex items-center gap-1.5 px-3.5 py-1.5 rounded-full bg-white border border-[#D6DFC8] hover:bg-rose-50 disabled:opacity-50 text-[#577364] hover:text-rose-700 text-xs font-bold transition-colors"
                          >
                            <XCircle className="w-3.5 h-3.5" />
                            <span>Batalkan</span>
                          </button>
                        </>
                      )}
                    </div>

                    {p.status_bayar !== 'SUDAH_BAYAR' && p.status_pesanan !== 'DIBATALKAN' && (
                      <div className="flex flex-wrap items-center gap-2">
                        {p.sudah_hutang ? (
                          <span className="inline-flex items-center gap-1.5 px-3.5 py-1.5 rounded-full bg-amber-100/80 border border-amber-300 text-amber-900 text-xs font-extrabold">
                            <HandCoins className="w-3.5 h-3.5" />
                            <span>Tercatat Hutang</span>
                          </span>
                        ) : (
                          <button
                            type="button"
                            disabled={busyOrderId === p.id}
                            onClick={() => handleCatatHutang(p.id)}
                            className="inline-flex items-center gap-1.5 px-4 py-1.5 rounded-full bg-amber-50 hover:bg-amber-100 disabled:opacity-50 border border-amber-200 text-amber-800 text-xs font-extrabold transition-colors"
                          >
                            <HandCoins className="w-3.5 h-3.5" />
                            <span>{busyOrderId === p.id ? 'Menyimpan...' : 'Hutang'}</span>
                          </button>
                        )}
                        <button
                          type="button"
                          onClick={() => {
                            setLunasiTarget(p);
                            setLunasiForm({
                              akun_kas_id: akun[0]?.id || '',
                              nominal_bayar: p.sisa_tagihan,
                              tanggal: todayYmd(),
                            });
                          }}
                          className="inline-flex items-center gap-1.5 px-4 py-1.5 rounded-full bg-[#F06418] hover:bg-[#D9530D] text-white text-xs font-extrabold shadow-xs transition-colors"
                        >
                          <Banknote className="w-3.5 h-3.5" />
                          <span>Lunasi Pembayaran</span>
                        </button>
                      </div>
                    )}
                  </div>
                )}
              </div>
            );
          })}
        </div>
      )}

      {/* Modal Buat Pesanan */}
      {showCreate && (
        <div className="fixed inset-0 z-50 bg-slate-900/50 flex items-center justify-center p-4 overflow-y-auto">
          <form onSubmit={handleCreate} className="bg-white rounded-2xl max-w-2xl w-full p-6 space-y-4 shadow-xl my-8">
            <h2 className="text-lg font-extrabold text-slate-900">Catat Pesanan Baru</h2>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
              <div>
                <label className="block text-xs font-bold text-slate-700 mb-1">Tanggal Pesan</label>
                <input
                  type="date"
                  required
                  value={form.tanggal_pesan}
                  onChange={(e) => setForm({ ...form, tanggal_pesan: e.target.value })}
                  className="w-full px-3 py-2 rounded-xl border border-slate-300 text-sm"
                />
              </div>
              <div>
                <label className="block text-xs font-bold text-slate-700 mb-1">Tanggal Ambil / Kirim</label>
                <input
                  type="date"
                  value={form.tanggal_ambil_kirim}
                  onChange={(e) => setForm({ ...form, tanggal_ambil_kirim: e.target.value })}
                  className="w-full px-3 py-2 rounded-xl border border-slate-300 text-sm"
                />
              </div>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
              <div>
                <label className="block text-xs font-bold text-slate-700 mb-1">Pilih Kontak (Opsional)</label>
                <select
                  value={form.kontak_id}
                  onChange={(e) => {
                    const k = kontak.find((c) => String(c.id) === e.target.value);
                    setForm({
                      ...form,
                      kontak_id: e.target.value,
                      nama_pemesan: k ? k.nama : form.nama_pemesan,
                      no_hp_pemesan: k ? k.no_hp || '' : form.no_hp_pemesan,
                    });
                  }}
                  className="w-full px-3 py-2 rounded-xl border border-slate-300 text-sm"
                >
                  <option value="">-- Input Manual --</option>
                  {kontak.map((k) => (
                    <option key={k.id} value={k.id}>{k.nama} ({k.tipe_kontak})</option>
                  ))}
                </select>
              </div>
              <div>
                <label className="block text-xs font-bold text-slate-700 mb-1">Nama Pemesan</label>
                <input
                  type="text"
                  required
                  value={form.nama_pemesan}
                  onChange={(e) => setForm({ ...form, nama_pemesan: e.target.value })}
                  placeholder="Nama pemesan"
                  className="w-full px-3 py-2 rounded-xl border border-slate-300 text-sm"
                />
              </div>
              <div>
                <label className="block text-xs font-bold text-slate-700 mb-1">No. HP</label>
                <input
                  type="text"
                  value={form.no_hp_pemesan}
                  onChange={(e) => setForm({ ...form, no_hp_pemesan: e.target.value })}
                  placeholder="08..."
                  className="w-full px-3 py-2 rounded-xl border border-slate-300 text-sm"
                />
              </div>
            </div>

            {/* Items */}
            <div className="space-y-2">
              <div className="flex items-center justify-between">
                <label className="text-xs font-bold text-slate-700 uppercase">Daftar Item Pesanan</label>
                <button
                  type="button"
                  onClick={() =>
                    setForm({
                      ...form,
                      items: [...form.items, { produk_id: '', nama_item: '', qty: 1, satuan: 'ikat', harga_satuan: 0 }],
                    })
                  }
                  className="text-xs font-bold text-emerald-700 hover:underline"
                >
                  + Tambah Item
                </button>
              </div>
              {form.items.map((it, idx) => (
                <div key={idx} className="grid grid-cols-12 gap-2 items-center bg-slate-50 p-2.5 rounded-xl">
                  <select
                    value={it.produk_id}
                    onChange={(e) => handleSelectProduk(idx, e.target.value)}
                    className="col-span-12 sm:col-span-3 px-2 py-1.5 rounded-lg border border-slate-300 text-xs"
                  >
                    <option value="">Ketik Manual</option>
                    {produk.map((p) => (
                      <option key={p.id} value={p.id}>{p.nama_produk}</option>
                    ))}
                  </select>
                  <input
                    type="text"
                    required
                    value={it.nama_item}
                    onChange={(e) => {
                      const next = [...form.items];
                      next[idx].nama_item = e.target.value;
                      setForm({ ...form, items: next });
                    }}
                    placeholder="Nama barang"
                    className="col-span-5 sm:col-span-3 px-2 py-1.5 rounded-lg border border-slate-300 text-xs"
                  />
                  <input
                    type="number"
                    step="0.1"
                    min="0.1"
                    required
                    value={it.qty}
                    onChange={(e) => {
                      const next = [...form.items];
                      next[idx].qty = e.target.value;
                      setForm({ ...form, items: next });
                    }}
                    placeholder="Qty"
                    className="col-span-2 sm:col-span-2 px-2 py-1.5 rounded-lg border border-slate-300 text-xs"
                  />
                  <input
                    type="text"
                    required
                    value={it.satuan}
                    onChange={(e) => {
                      const next = [...form.items];
                      next[idx].satuan = e.target.value;
                      setForm({ ...form, items: next });
                    }}
                    placeholder="Satuan"
                    className="col-span-2 sm:col-span-1 px-2 py-1.5 rounded-lg border border-slate-300 text-xs"
                  />
                  <input
                    type="number"
                    min="0"
                    required
                    value={it.harga_satuan}
                    onChange={(e) => {
                      const next = [...form.items];
                      next[idx].harga_satuan = e.target.value;
                      setForm({ ...form, items: next });
                    }}
                    placeholder="Harga"
                    className="col-span-2 sm:col-span-2 px-2 py-1.5 rounded-lg border border-slate-300 text-xs"
                  />
                  <button
                    type="button"
                    disabled={form.items.length === 1}
                    onClick={() => setForm({ ...form, items: form.items.filter((_, i) => i !== idx) })}
                    className="col-span-1 text-rose-500 hover:text-rose-700 disabled:opacity-30 flex justify-center"
                  >
                    <Trash2 className="w-4 h-4" />
                  </button>
                </div>
              ))}
              <div className="text-right text-sm font-extrabold text-emerald-800">
                Total Pesanan: {formatRupiah(totalForm)}
              </div>
            </div>

            {/* Pembayaran */}
            <div className="grid grid-cols-1 sm:grid-cols-3 gap-3 pt-2 border-t border-slate-200">
              <div>
                <label className="block text-xs font-bold text-slate-700 mb-1">Status Pembayaran</label>
                <select
                  value={form.status_bayar}
                  onChange={(e) => setForm({ ...form, status_bayar: e.target.value })}
                  className="w-full px-3 py-2 rounded-xl border border-slate-300 text-sm font-bold"
                >
                  <option value="BELUM_BAYAR">BELUM BAYAR (Masuk Piutang)</option>
                  <option value="DP_SEBAGIAN">DP SEBAGIAN</option>
                  <option value="SUDAH_BAYAR">SUDAH BAYAR LUNAS</option>
                </select>
              </div>
              {form.status_bayar === 'DP_SEBAGIAN' && (
                <div>
                  <label className="block text-xs font-bold text-slate-700 mb-1">Nominal DP (Rp)</label>
                  <input
                    type="number"
                    required
                    min="1"
                    value={form.nominal_dibayar}
                    onChange={(e) => setForm({ ...form, nominal_dibayar: e.target.value })}
                    className="w-full px-3 py-2 rounded-xl border border-slate-300 text-sm"
                  />
                </div>
              )}
              {form.status_bayar !== 'BELUM_BAYAR' && (
                <div>
                  <label className="block text-xs font-bold text-slate-700 mb-1">Dompet / Rekening Penerima</label>
                  <select
                    required
                    value={form.akun_kas_id}
                    onChange={(e) => setForm({ ...form, akun_kas_id: e.target.value })}
                    className="w-full px-3 py-2 rounded-xl border border-slate-300 text-sm"
                  >
                    <option value="">-- Pilih Dompet --</option>
                    {akun.map((a) => (
                      <option key={a.id} value={a.id}>{a.nama_akun}</option>
                    ))}
                  </select>
                </div>
              )}
            </div>

            <div className="flex justify-end gap-2 pt-2">
              <button type="button" onClick={() => setShowCreate(false)} className="px-4 py-2 rounded-xl border border-slate-300 text-sm font-bold">
                Batal
              </button>
              <button type="submit" className="px-5 py-2 rounded-xl bg-emerald-600 text-white text-sm font-bold">
                Simpan Pesanan
              </button>
            </div>
          </form>
        </div>
      )}

      {/* Modal Lunasi */}
      {lunasiTarget && (
        <div className="fixed inset-0 z-50 bg-slate-900/50 flex items-center justify-center p-4">
          <form onSubmit={handleLunasi} className="bg-white rounded-2xl max-w-md w-full p-6 space-y-4 shadow-xl">
            <h2 className="text-lg font-extrabold text-slate-900">Lunasi Pembayaran Pesanan</h2>
            <p className="text-xs text-slate-600">
              Pesanan <span className="font-bold">{lunasiTarget.no_pesanan}</span> ({lunasiTarget.nama_pemesan}) • Sisa Tagihan:{' '}
              <span className="font-bold text-rose-600">{formatRupiah(lunasiTarget.sisa_tagihan)}</span>
            </p>
            <div>
              <label className="block text-xs font-bold text-slate-700 mb-1">Tanggal Bayar</label>
              <input
                type="date"
                required
                value={lunasiForm.tanggal}
                onChange={(e) => setLunasiForm({ ...lunasiForm, tanggal: e.target.value })}
                className="w-full px-3.5 py-2.5 rounded-xl border border-slate-300 text-sm"
              />
            </div>
            <div>
              <label className="block text-xs font-bold text-slate-700 mb-1">Dompet / Rekening Tujuan</label>
              <select
                required
                value={lunasiForm.akun_kas_id}
                onChange={(e) => setLunasiForm({ ...lunasiForm, akun_kas_id: e.target.value })}
                className="w-full px-3.5 py-2.5 rounded-xl border border-slate-300 text-sm"
              >
                <option value="">-- Pilih Dompet --</option>
                {akun.map((a) => (
                  <option key={a.id} value={a.id}>{a.nama_akun}</option>
                ))}
              </select>
            </div>
            <div>
              <label className="block text-xs font-bold text-slate-700 mb-1">Nominal Bayar (Rp)</label>
              <input
                type="number"
                required
                min="1"
                max={lunasiTarget.sisa_tagihan}
                value={lunasiForm.nominal_bayar}
                onChange={(e) => setLunasiForm({ ...lunasiForm, nominal_bayar: e.target.value })}
                className="w-full px-3.5 py-2.5 rounded-xl border border-slate-300 text-sm font-bold"
              />
            </div>
            <div className="flex justify-end gap-2 pt-2">
              <button type="button" onClick={() => setLunasiTarget(null)} className="px-4 py-2 rounded-xl border border-slate-300 text-sm font-bold">
                Batal
              </button>
              <button type="submit" className="px-4 py-2 rounded-xl bg-emerald-600 text-white text-sm font-bold">
                Simpan Pelunasan
              </button>
            </div>
          </form>
        </div>
      )}
        </>
      )}
    </div>
  );
}
