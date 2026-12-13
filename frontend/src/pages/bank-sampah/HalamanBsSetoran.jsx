import { useEffect, useMemo, useRef, useState } from 'react';
import { Link } from 'react-router-dom';
import { toast } from 'sonner';
import {
  Trash2,
  Scale,
  CheckCircle2,
  Recycle,
  Wallet,
  Search,
  Tags,
  Banknote,
  Calendar,
  UserCheck,
  Check,
  ChevronDown,
  MessageCircle,
} from 'lucide-react';
import { api, formatRupiah, formatTanggal, getApiErrorMessage, todayYmd } from '../../lib/klienApi';
import { openWhatsApp } from '../../lib/whatsapp';
import patternGinkgoHijau from '../../assets/pattern-ginkgo-hijau.jpg';
import FilterDropdown from '../../components/FilterDropdown';
import KalenderInput from '../../components/KalenderInput';

const KATEGORI_LIST = ['Semua', 'Plastik', 'Kertas', 'Logam', 'Kaca', 'Lain-lain'];

const KATEGORI_BADGE = {
  Plastik: 'bg-emerald-100 text-emerald-800',
  Kertas: 'bg-amber-100 text-amber-800',
  Logam: 'bg-sky-100 text-sky-800',
  Kaca: 'bg-cyan-100 text-cyan-800',
  'Lain-lain': 'bg-purple-100 text-purple-800',
};

export default function HalamanBsSetoran() {
  const [warga, setWarga] = useState([]);
  const [kategori, setKategori] = useState([]);
  const [setoranList, setSetoranList] = useState([]);
  const [akunList, setAkunList] = useState([]);
  const [akunKasId, setAkunKasId] = useState('');
  const [loading, setLoading] = useState(true);

  const [searchItem, setSearchItem] = useState('');
  const [kategoriFilter, setKategoriFilter] = useState('Semua');
  const [searchRiwayat, setSearchRiwayat] = useState('');

  const [wargaId, setWargaId] = useState('');
  const [wargaDropdownOpen, setWargaDropdownOpen] = useState(false);
  const [wargaSearch, setWargaSearch] = useState('');
  const wargaDropdownRef = useRef(null);
  const [tanggal, setTanggal] = useState(todayYmd());
  const [catatan, setCatatan] = useState('');
  // Selected items: [{ kategori_id, berat_qty }]
  const [selectedItems, setSelectedItems] = useState([]);
  const [submitting, setSubmitting] = useState(false);

  const loadAll = async () => {
    setLoading(true);
    try {
      const [wRes, kRes, sRes, aRes] = await Promise.all([
        api.get('/warga', { params: { aktif: 'true' } }),
        api.get('/bank-sampah/kategori', { params: { aktif: 'true' } }),
        api.get('/bank-sampah/setoran'),
        api.get('/kas/akun'),
      ]);
      setWarga(wRes.data?.data || []);
      setKategori(kRes.data?.data || []);
      setSetoranList(sRes.data?.data || []);
      const allAkun = aRes.data?.data || [];
      const bsAkun = allAkun.filter((a) =>
        a.unit_usaha ? a.unit_usaha === 'BANK_SAMPAH' : /sampah/i.test(String(a.nama_akun || ''))
      );
      setAkunList(bsAkun);
      if (bsAkun.length > 0) {
        setAkunKasId((prev) => (prev && bsAkun.some((a) => String(a.id) === String(prev)) ? prev : String(bsAkun[0].id)));
      }
    } catch (err) {
      toast.error(getApiErrorMessage(err));
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadAll();
    const onFocus = () => loadAll();
    window.addEventListener('focus', onFocus);
    return () => window.removeEventListener('focus', onFocus);
  }, []);

  useEffect(() => {
    const handleOutside = (e) => {
      if (wargaDropdownRef.current && !wargaDropdownRef.current.contains(e.target)) {
        setWargaDropdownOpen(false);
      }
    };
    if (wargaDropdownOpen) document.addEventListener('mousedown', handleOutside);
    return () => document.removeEventListener('mousedown', handleOutside);
  }, [wargaDropdownOpen]);

  const filteredWargaOptions = useMemo(() => {
    const q = wargaSearch.trim().toLowerCase();
    if (!q) return warga;
    return warga.filter(
      (w) =>
        String(w.nama_warga || '').toLowerCase().includes(q) ||
        String(w.kode_warga || '').toLowerCase().includes(q) ||
        String(w.alamat_blok || '').toLowerCase().includes(q)
    );
  }, [warga, wargaSearch]);

  const selectedWarga = warga.find((w) => String(w.id) === String(wargaId));
  const kategoriMap = useMemo(() => new Map(kategori.map((k) => [String(k.id), k])), [kategori]);
  const selectedIds = useMemo(() => new Set(selectedItems.map((it) => String(it.kategori_id))), [selectedItems]);

  const filteredKategori = useMemo(() => {
    const q = searchItem.trim().toLowerCase();
    return kategori.filter((k) => {
      if (kategoriFilter !== 'Semua' && k.kategori_utama !== kategoriFilter) return false;
      if (!q) return true;
      return (
        String(k.kode || '').toLowerCase().includes(q) ||
        String(k.nama_item || '').toLowerCase().includes(q)
      );
    });
  }, [kategori, kategoriFilter, searchItem]);

  const toggleItem = (katId) => {
    const idStr = String(katId);
    setSelectedItems((prev) => {
      if (prev.some((it) => String(it.kategori_id) === idStr)) {
        return prev.filter((it) => String(it.kategori_id) !== idStr);
      }
      return [...prev, { kategori_id: idStr, berat_qty: '' }];
    });
  };

  const updateBerat = (katId, val) => {
    const idStr = String(katId);
    setSelectedItems((prev) =>
      prev.map((it) => (String(it.kategori_id) === idStr ? { ...it, berat_qty: val } : it))
    );
  };

  const hitungItem = (it) => {
    const kat = kategoriMap.get(String(it.kategori_id));
    if (!kat) return { kat: null, subtotal: 0, isB3: false };
    const isB3 = kat.kode === 'B3-ELEKTRONIK';
    const qty = Number(it.berat_qty || 0);
    const subtotal = isB3 ? 0 : Math.round(qty * Number(kat.harga_warga || 0));
    return { kat, subtotal, isB3 };
  };

  const totalBerat = selectedItems.reduce((s, it) => s + Number(it.berat_qty || 0), 0);
  const totalNominal = selectedItems.reduce((s, it) => s + hitungItem(it).subtotal, 0);

  const stats = useMemo(() => {
    const totalSetoran = setoranList.length;
    const totalKg = setoranList.reduce((s, x) => s + Number(x.total_berat || 0), 0);
    const totalSaldo = setoranList.reduce((s, x) => s + Number(x.total_nominal_warga || 0), 0);
    return { totalSetoran, totalKg, totalSaldo };
  }, [setoranList]);

  const filteredRiwayat = useMemo(() => {
    const q = searchRiwayat.trim().toLowerCase();
    if (!q) return setoranList;
    return setoranList.filter(
      (s) =>
        String(s.no_nota || '').toLowerCase().includes(q) ||
        String(s.nama_warga || '').toLowerCase().includes(q) ||
        String(s.kode_warga || '').toLowerCase().includes(q)
    );
  }, [setoranList, searchRiwayat]);

  const handleSubmit = async (e) => {
    e.preventDefault();
    if (!wargaId) {
      toast.error('Pilih warga penyetor terlebih dahulu.');
      return;
    }
    if (selectedItems.length === 0) {
      toast.error('Pencet minimal 1 item sampah yang dibawa warga.');
      return;
    }
    const validItems = selectedItems
      .filter((it) => Number(it.berat_qty) > 0)
      .map((it) => ({ kategori_id: Number(it.kategori_id), berat_qty: Number(it.berat_qty) }));

    if (validItems.length !== selectedItems.length) {
      toast.error('Masukkan berat (> 0) untuk semua item sampah yang dipilih.');
      return;
    }

    setSubmitting(true);
    try {
      const res = await api.post('/bank-sampah/setoran', {
        warga_id: Number(wargaId),
        tanggal,
        catatan: catatan.trim(),
        akun_kas_id: akunKasId ? Number(akunKasId) : undefined,
        items: validItems,
      });
      const saved = res.data?.data;
      const noNota = saved?.no_nota || '-';
      const saldoTerbaru =
        saved?.saldo_warga_terbaru !== undefined
          ? Number(saved.saldo_warga_terbaru)
          : Number(selectedWarga?.saldo_bank_sampah || 0) + totalNominal;

      toast.success(`Setoran ${noNota} berhasil! Saldo warga bertambah ${formatRupiah(totalNominal)}.`);

      const digits = String(selectedWarga?.no_hp || '').replace(/\D/g, '');
      if (digits) {
        const rincianLines = selectedItems
          .map((it) => {
            const { kat, subtotal, isB3 } = hitungItem(it);
            if (!kat) return null;
            return `  • ${kat.nama_item} (${it.berat_qty} ${kat.satuan}) — ${isB3 ? 'Donasi B3 Rp 0 ♻️' : formatRupiah(subtotal)}`;
          })
          .filter(Boolean);
        const waMsg = [
          `🌱 *NOTIFIKASI SETORAN BANK SAMPAH*`,
          `_Bumi Hade RW 11 — SakuBumi_`,
          ``,
          `Halo Bapak/Ibu *${selectedWarga.nama_warga}* (${selectedWarga.kode_warga}) 👋`,
          `Terima kasih! Setoran sampah terpilah Anda sudah kami catat dengan rincian berikut:`,
          ``,
          `🧾 No. Nota: *${noNota}*`,
          `📅 Tanggal: ${formatTanggal(tanggal)}`,
          ``,
          `📦 *Rincian Setoran:*`,
          ...rincianLines,
          ``,
          `⚖️ Total Berat/Vol: *${totalBerat.toFixed(2)} kg/L*`,
          `💵 Tambahan Saldo: *+${formatRupiah(totalNominal)}*`,
          `💰 Saldo Tabungan Sekarang: *${formatRupiah(saldoTerbaru)}*`,
          ``,
          `Terima kasih sudah ikut menjaga lingkungan dengan memilah sampah! ♻️✨`,
        ].join('\n');
        openWhatsApp(selectedWarga.no_hp, waMsg);
      } else {
        toast.info('Setoran tersimpan. Nomor WA warga belum tersedia untuk kirim notifikasi.');
      }

      setSelectedItems([]);
      setCatatan('');
      loadAll();
    } catch (err) {
      toast.error(getApiErrorMessage(err));
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div className="space-y-6">
      {/* Hero Banner with Ginkgo Pattern */}
      <div className="rounded-3xl bg-[#A3D929] text-[#0F4C36] p-5 sm:p-6 shadow-sm relative overflow-hidden">
        <div
          aria-hidden="true"
          className="pointer-events-none absolute inset-0 bg-cover bg-center opacity-55"
          style={{ backgroundImage: `url(${patternGinkgoHijau})` }}
        />

        <div className="relative z-10 flex flex-col lg:flex-row lg:items-center lg:justify-between gap-4">
          <div className="space-y-1">
            <h1 className="font-display text-2xl sm:text-3xl font-extrabold tracking-tight text-[#0F4C36]">
              Input Setoran Sampah Warga
            </h1>
            <p className="text-xs sm:text-sm font-medium text-[#0F4C36]/85 max-w-2xl">
              Pilih warga, pencet item sampah yang dibawa, lalu masukkan hasil timbangannya.
            </p>
          </div>

          <div className="flex flex-wrap items-center gap-2.5 shrink-0">
            <Link
              to="/bank-sampah/harga"
              className="inline-flex items-center gap-1.5 px-4 py-2.5 rounded-full bg-white/85 hover:bg-white text-[#0F4C36] text-xs font-extrabold shadow-xs transition-colors"
            >
              <Tags className="w-4 h-4" />
              <span>Kelola Item &amp; Harga</span>
            </Link>
            <Link
              to="/bank-sampah/penarikan"
              className="inline-flex items-center gap-1.5 px-4 py-2.5 rounded-full bg-[#0F4C36] hover:bg-[#146346] text-white text-xs font-extrabold shadow-sm transition-colors"
            >
              <Banknote className="w-4 h-4 text-[#A3D929]" />
              <span>Penarikan Saldo</span>
            </Link>
          </div>
        </div>
      </div>

      {/* Clean Open Stats Strip */}
      <div className="grid grid-cols-3 divide-x divide-[#D6DFC8] px-1">
        <div className="pr-3">
          <p className="text-[11px] sm:text-xs font-bold text-[#577364]">Total Transaksi</p>
          <p className="font-display text-lg sm:text-2xl font-extrabold text-[#0F4C36]">{stats.totalSetoran}x</p>
        </div>
        <div className="px-3 sm:px-5">
          <p className="text-[11px] sm:text-xs font-bold text-[#577364]">Total Berat/Vol</p>
          <p className="font-display text-lg sm:text-2xl font-extrabold text-emerald-700">{stats.totalKg.toFixed(1)} kg/L</p>
        </div>
        <div className="pl-3 sm:pl-5">
          <p className="text-[11px] sm:text-xs font-bold text-[#577364]">Saldo Disalurkan</p>
          <p className="font-display text-base sm:text-2xl font-extrabold text-[#F06418]">{formatRupiah(stats.totalSaldo)}</p>
        </div>
      </div>

      {/* Stacked Full-Width Layout */}
      <div className="space-y-6">
        {/* Form Input Setoran (Tap-to-Select + Weigh) */}
        <form
          onSubmit={handleSubmit}
          className="bg-white rounded-3xl border border-[#E2E6D8] p-5 sm:p-6 shadow-xs space-y-5"
        >
          {/* 1. Pilih Warga & Tanggal */}
          <div className="grid grid-cols-1 sm:grid-cols-3 gap-4 items-end">
            <div className="sm:col-span-2 relative" ref={wargaDropdownRef}>
              <label className="block text-xs font-bold text-[#0F4C36] mb-1.5">
                1. Warga Penyetor
              </label>
              <button
                type="button"
                onClick={() => setWargaDropdownOpen((prev) => !prev)}
                className="w-full px-3.5 py-2.5 rounded-xl border border-[#D6DFC8] hover:border-[#A3D929] bg-[#FAF7E8] text-sm font-semibold text-[#0F4C36] flex items-center justify-between gap-2 transition-colors text-left"
              >
                {selectedWarga ? (
                  <span className="flex items-center gap-2 min-w-0">
                    <span className="px-2 py-0.5 rounded-md bg-[#A3D929] text-[#0F4C36] text-[11px] font-extrabold shrink-0">
                      {selectedWarga.kode_warga}
                    </span>
                    <span className="truncate font-bold">{selectedWarga.nama_warga}</span>
                    {selectedWarga.alamat_blok && (
                      <span className="hidden md:inline text-xs text-[#577364] truncate">
                        ({selectedWarga.alamat_blok})
                      </span>
                    )}
                  </span>
                ) : (
                  <span className="text-[#577364]">-- Pilih Warga Penyetor --</span>
                )}
                <ChevronDown
                  className={`w-4 h-4 text-[#0F4C36] shrink-0 transition-transform ${
                    wargaDropdownOpen ? 'rotate-180' : ''
                  }`}
                />
              </button>

              {wargaDropdownOpen && (
                <div className="absolute left-0 right-0 z-50 mt-2 rounded-2xl bg-white border border-[#D6DFC8] shadow-[0_18px_40px_-10px_rgba(15,76,54,0.25)] overflow-hidden">
                  <div className="p-2.5 border-b border-[#EEF1E6] bg-[#FAF7E8]/60">
                    <div className="relative">
                      <Search className="w-3.5 h-3.5 text-[#577364] absolute left-3 top-1/2 -translate-y-1/2" />
                      <input
                        type="text"
                        value={wargaSearch}
                        onChange={(e) => setWargaSearch(e.target.value)}
                        placeholder="Cari nama, kode warga, atau blok..."
                        className="w-full pl-8 pr-3 py-1.5 rounded-lg bg-white border border-[#D6DFC8] text-xs text-[#0F4C36] focus:outline-none focus:border-[#0F4C36]"
                      />
                    </div>
                  </div>
                  <div className="max-h-60 overflow-y-auto divide-y divide-[#F1F3EA]">
                    {filteredWargaOptions.length === 0 ? (
                      <p className="p-4 text-center text-xs text-[#577364]">Warga tidak ditemukan.</p>
                    ) : (
                      filteredWargaOptions.map((w) => {
                        const isSelected = String(w.id) === String(wargaId);
                        return (
                          <button
                            key={w.id}
                            type="button"
                            onClick={() => {
                              setWargaId(String(w.id));
                              setWargaDropdownOpen(false);
                              setWargaSearch('');
                            }}
                            className={`w-full px-3.5 py-2.5 text-left flex items-center justify-between gap-2 transition-colors ${
                              isSelected
                                ? 'bg-[#EBF5D6] text-[#0F4C36]'
                                : 'hover:bg-[#FAF7E8] text-[#151719]'
                            }`}
                          >
                            <div className="flex items-center gap-2.5 min-w-0">
                              <div
                                className={`w-8 h-8 rounded-lg text-xs font-extrabold flex items-center justify-center shrink-0 ${
                                  isSelected
                                    ? 'bg-[#0F4C36] text-[#A3D929]'
                                    : 'bg-[#EBF5D6] text-[#0F4C36]'
                                }`}
                              >
                                {String(w.nama_warga || 'W').charAt(0).toUpperCase()}
                              </div>
                              <div className="min-w-0">
                                <p className="text-xs font-extrabold text-[#0F4C36] truncate">
                                  {w.kode_warga} — {w.nama_warga}
                                </p>
                                <p className="text-[11px] text-[#577364] truncate">
                                  {w.alamat_blok || '-'}
                                </p>
                              </div>
                            </div>
                            {isSelected && <Check className="w-4 h-4 text-[#0F4C36] shrink-0" />}
                          </button>
                        );
                      })
                    )}
                  </div>
                </div>
              )}
            </div>

            <div>
              <label className="block text-xs font-bold text-[#0F4C36] mb-1.5">
                Tanggal Setor
              </label>
              <KalenderInput value={tanggal} onChange={setTanggal} />
            </div>
          </div>

          {selectedWarga && (
            <div className="rounded-2xl bg-[#EBF5D6]/70 border border-[#A3D929] p-3.5 flex flex-wrap items-center justify-between gap-3">
              <div className="flex items-center gap-2.5">
                <div className="w-9 h-9 rounded-full bg-[#0F4C36] text-[#A3D929] flex items-center justify-center">
                  <UserCheck className="w-4 h-4" />
                </div>
                <div>
                  <p className="text-xs font-extrabold text-[#0F4C36]">
                    {selectedWarga.nama_warga} • {selectedWarga.kode_warga}
                  </p>
                  <p className="text-[11px] text-[#436152]">{selectedWarga.alamat_blok || 'RW 11'}</p>
                </div>
              </div>
              <div className="text-right">
                <p className="text-[10px] font-bold uppercase tracking-wider text-[#436152]">
                  Saldo Saat Ini
                </p>
                <p className="font-display text-sm font-extrabold text-emerald-700 flex items-center gap-1 justify-end">
                  <Wallet className="w-3.5 h-3.5" />
                  <span>{formatRupiah(selectedWarga.saldo_bank_sampah)}</span>
                </p>
              </div>
            </div>
          )}

          {/* 2. Pencet Item Sampah */}
          <div className="space-y-3 pt-1 border-t border-[#F1F3EA]">
            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2">
              <label className="text-xs font-extrabold text-[#0F4C36] uppercase tracking-wider">
                2. Pencet Item Sampah yang Dibawa
              </label>
              <span className="text-[11px] font-bold text-[#577364]">
                {selectedItems.length} item dipilih
              </span>
            </div>

            <div className="flex flex-col sm:flex-row sm:items-center gap-2.5">
              <div className="relative flex-1">
                <Search className="w-4 h-4 text-[#577364] absolute left-3.5 top-1/2 -translate-y-1/2" />
                <input
                  type="text"
                  value={searchItem}
                  onChange={(e) => setSearchItem(e.target.value)}
                  placeholder="Cari kode (P5, K1...) atau nama sampah..."
                  className="w-full pl-9 pr-3 py-2 rounded-full bg-[#FAF7E8] border border-[#D6DFC8] text-xs text-[#0F4C36] focus:outline-none focus:border-[#0F4C36]"
                />
              </div>

              <FilterDropdown
                label="Filter"
                activeCount={kategoriFilter !== 'Semua' ? 1 : 0}
                align="right"
                onReset={() => setKategoriFilter('Semua')}
              >
                <div>
                  <p className="text-[11px] font-bold uppercase tracking-wider text-pink-700 mb-1.5">
                    Kategori Sampah
                  </p>
                  <div className="grid grid-cols-2 gap-1.5">
                    {KATEGORI_LIST.map((kat) => (
                      <button
                        key={kat}
                        type="button"
                        onClick={() => setKategoriFilter(kat)}
                        className={`text-left px-3 py-2 rounded-xl text-xs font-bold transition-all ${
                          kategoriFilter === kat
                            ? 'bg-gradient-to-r from-pink-500 via-rose-500 to-pink-600 text-white shadow-sm'
                            : 'bg-gradient-to-r from-pink-50 to-rose-50 text-pink-900 border border-pink-200 hover:from-pink-100 hover:to-rose-100'
                        }`}
                      >
                        {kat}
                      </button>
                    ))}
                  </div>
                </div>
              </FilterDropdown>
            </div>

            {/* Tap-to-select Grid (4 columns, pink theme) */}
            <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-4 gap-2.5 max-h-64 overflow-y-auto pr-1">
              {filteredKategori.map((k) => {
                const isSelected = selectedIds.has(String(k.id));
                const isB3 = k.kode === 'B3-ELEKTRONIK';
                return (
                  <button
                    key={k.id}
                    type="button"
                    onClick={() => toggleItem(k.id)}
                    className={`relative text-left p-3 border transition-all flex flex-col justify-between gap-1.5 ${
                      isSelected
                        ? 'bg-gradient-to-r from-pink-500 via-rose-500 to-pink-600 text-white border-pink-600 shadow-sm'
                        : 'bg-gradient-to-br from-pink-50 to-rose-50/80 border-pink-200 text-pink-950 hover:from-pink-100 hover:to-rose-100 hover:border-pink-300'
                    }`}
                  >
                    <div className="flex items-center justify-between gap-1">
                      <span
                        className={`text-[10px] font-extrabold px-1.5 py-0.5 border ${
                          isSelected
                            ? 'bg-white/20 text-white border-white/30'
                            : 'bg-white text-pink-800 border-pink-200'
                        }`}
                      >
                        {k.kode}
                      </span>
                      {isSelected ? (
                        <span className="w-4 h-4 rounded-full bg-white text-pink-600 flex items-center justify-center">
                          <Check className="w-3 h-3" strokeWidth={3} />
                        </span>
                      ) : (
                        <span className="px-1.5 py-0.5 rounded-full text-[9px] font-bold bg-pink-100 text-pink-800">
                          {k.kategori_utama}
                        </span>
                      )}
                    </div>

                    <p className={`text-xs font-extrabold line-clamp-2 leading-snug ${isSelected ? 'text-white' : 'text-pink-950'}`}>
                      {k.nama_item}
                    </p>

                    <p className={`text-[11px] font-bold ${isSelected ? 'text-pink-100' : 'text-rose-600'}`}>
                      {isB3 ? 'Donasi Rp 0' : `${formatRupiah(k.harga_warga)}/${k.satuan}`}
                    </p>
                  </button>
                );
              })}
            </div>
          </div>

          {/* 3. Masukkan Hasil Timbangan */}
          <div className="space-y-2.5 pt-2 border-t border-[#F1F3EA]">
            <label className="block text-xs font-extrabold text-[#0F4C36] uppercase tracking-wider">
              3. Masukkan Berat / Timbangan
            </label>

            {selectedItems.length === 0 ? (
              <div className="rounded-2xl border border-dashed border-[#D6DFC8] bg-[#FAF7E8]/50 p-5 text-center text-xs text-[#577364]">
                Belum ada item dipilih. Pencet item sampah di atas untuk mulai menimbang.
              </div>
            ) : (
              <div className="space-y-2">
                {selectedItems.map((it) => {
                  const { kat, subtotal, isB3 } = hitungItem(it);
                  if (!kat) return null;
                  return (
                    <div
                      key={it.kategori_id}
                      className="grid grid-cols-12 gap-2.5 items-center bg-[#FAF7E8] border border-[#E2E6D8] p-3 rounded-2xl"
                    >
                      <div className="col-span-12 sm:col-span-5 min-w-0">
                        <div className="flex items-center gap-1.5">
                          <span className="text-[10px] font-extrabold text-[#0F4C36] bg-white px-1.5 py-0.5 border border-[#D6DFC8]">
                            {kat.kode}
                          </span>
                          <p className="text-xs font-extrabold text-[#0F4C36] truncate">{kat.nama_item}</p>
                        </div>
                        <p className="text-[11px] text-[#577364] mt-0.5">
                          {isB3 ? 'Donasi Rp 0' : `${formatRupiah(kat.harga_warga)} / ${kat.satuan}`}
                        </p>
                      </div>

                      <div className="col-span-6 sm:col-span-3 relative">
                        <input
                          type="number"
                          step="0.01"
                          min="0.01"
                          required
                          autoFocus
                          value={it.berat_qty}
                          onChange={(e) => updateBerat(it.kategori_id, e.target.value)}
                          placeholder="0.0"
                          className="w-full px-3 py-2 pr-10 rounded-xl border border-[#0F4C36]/40 text-sm font-extrabold text-[#0F4C36] bg-white focus:outline-none focus:border-[#0F4C36]"
                        />
                        <span className="absolute right-3 top-1/2 -translate-y-1/2 text-[11px] font-bold text-[#577364]">
                          {kat.satuan}
                        </span>
                      </div>

                      <div className="col-span-4 sm:col-span-3 text-right">
                        {isB3 ? (
                          <span className="inline-block text-[11px] font-bold text-amber-800 bg-amber-100 px-2.5 py-1 rounded-full">
                            Donasi Rp 0
                          </span>
                        ) : (
                          <span className="text-sm font-extrabold text-[#0F4C36]">
                            {formatRupiah(subtotal)}
                          </span>
                        )}
                      </div>

                      <button
                        type="button"
                        onClick={() => toggleItem(it.kategori_id)}
                        className="col-span-2 sm:col-span-1 flex justify-center p-1.5 rounded-lg text-rose-500 hover:bg-rose-50"
                        title="Hapus item"
                      >
                        <Trash2 className="w-4 h-4" />
                      </button>
                    </div>
                  );
                })}
              </div>
            )}
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div>
              <label className="block text-xs font-bold text-[#0F4C36] mb-1.5">
                Dompet Bank Sampah <span className="font-normal text-[#577364]">(Pencatatan Saldo Masuk)</span>
              </label>
              <select
                value={akunKasId}
                onChange={(e) => setAkunKasId(e.target.value)}
                required
                className="w-full px-3.5 py-2.5 rounded-xl border border-[#D6DFC8] bg-[#FAF7E8] text-xs font-semibold text-[#0F4C36] focus:outline-none focus:border-[#0F4C36]"
              >
                {akunList.length === 0 ? (
                  <option value="">Belum ada dompet Bank Sampah</option>
                ) : (
                  akunList.map((a) => (
                    <option key={a.id} value={a.id}>
                      {a.nama_akun} ({formatRupiah(a.saldo_saat_ini)})
                    </option>
                  ))
                )}
              </select>
            </div>

            <div>
              <label className="block text-xs font-bold text-[#0F4C36] mb-1.5">
                Catatan <span className="font-normal text-[#577364]">(Opsional)</span>
              </label>
              <input
                type="text"
                value={catatan}
                onChange={(e) => setCatatan(e.target.value)}
                placeholder="Contoh: Botol bersih tanpa tutup, kardus kering..."
                className="w-full px-3.5 py-2.5 rounded-xl border border-[#D6DFC8] bg-[#FAF7E8] text-xs text-[#0F4C36] focus:outline-none focus:border-[#0F4C36]"
              />
            </div>
          </div>

          {/* Summary & Submit */}
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 pt-4 border-t border-[#E2E6D8]">
            <div>
              <p className="text-xs text-[#577364]">
                Total Berat/Volume:{' '}
                <span className="font-extrabold text-[#0F4C36]">{totalBerat.toFixed(2)} kg/L</span>
              </p>
              <p className="font-display text-xl font-extrabold text-[#F06418]">
                + {formatRupiah(totalNominal)}{' '}
                <span className="text-xs font-semibold text-[#577364]">ke tabungan</span>
              </p>
            </div>
            <button
              type="submit"
              disabled={submitting || selectedItems.length === 0}
              className="inline-flex items-center justify-center gap-2 px-6 py-3 rounded-full bg-[#0F4C36] hover:bg-[#146346] disabled:opacity-50 text-white font-extrabold text-sm shadow-md transition-colors"
            >
              <MessageCircle className="w-4 h-4 text-[#A3D929]" />
              <span>{submitting ? 'Menyimpan...' : 'Catat & Kirim'}</span>
            </button>
          </div>
        </form>

        {/* Riwayat Setoran Terbaru */}
        <div className="bg-white rounded-3xl border border-[#E2E6D8] p-5 sm:p-6 shadow-xs space-y-4">
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
            <h2 className="font-display text-base font-extrabold text-[#0F4C36] flex items-center gap-2">
              <Scale className="w-4 h-4 text-[#F06418]" />
              <span>Riwayat Setoran Terbaru</span>
              <span className="px-2.5 py-0.5 rounded-full bg-[#FAF7E8] border border-[#E2E6D8] text-[11px] font-bold text-[#436152]">
                {filteredRiwayat.length}
              </span>
            </h2>

            <div className="relative sm:w-72">
              <Search className="w-4 h-4 text-[#577364] absolute left-3.5 top-1/2 -translate-y-1/2" />
              <input
                type="text"
                value={searchRiwayat}
                onChange={(e) => setSearchRiwayat(e.target.value)}
                placeholder="Cari no nota atau nama warga..."
                className="w-full pl-10 pr-4 py-2 rounded-full bg-[#FAF7E8] border border-[#D6DFC8] text-xs text-[#0F4C36] focus:outline-none focus:border-[#0F4C36]"
              />
            </div>
          </div>

          {loading ? (
            <div className="py-10 text-center text-xs text-[#577364]">Memuat riwayat setoran...</div>
          ) : filteredRiwayat.length === 0 ? (
            <div className="py-10 text-center space-y-2">
              <Recycle className="w-8 h-8 text-[#96AA9E] mx-auto" />
              <p className="text-xs text-[#577364]">Belum ada setoran sampah yang cocok.</p>
            </div>
          ) : (
            <div className="grid grid-cols-1 md:grid-cols-2 gap-3 max-h-[520px] overflow-y-auto pr-1">
              {filteredRiwayat.map((s) => (
                <div
                  key={s.id}
                  className="p-3.5 rounded-2xl bg-[#FAF7E8]/70 border border-[#E2E6D8] hover:border-[#A3D929] transition-colors space-y-2"
                >
                  <div className="flex items-start justify-between gap-2">
                    <div className="min-w-0">
                      <div className="flex flex-wrap items-center gap-1.5">
                        <span className="px-2 py-0.5 rounded-md bg-white border border-[#D6DFC8] text-[10px] font-extrabold text-[#0F4C36]">
                          {s.no_nota}
                        </span>
                        <span className="text-[11px] text-[#577364] inline-flex items-center gap-1">
                          <Calendar className="w-3 h-3" />
                          {formatTanggal(s.tanggal)}
                        </span>
                      </div>
                      <p className="text-sm font-extrabold text-[#0F4C36] mt-1 truncate">
                        {s.nama_warga}{' '}
                        <span className="text-xs font-semibold text-[#577364]">({s.kode_warga})</span>
                      </p>
                    </div>
                    <div className="text-right shrink-0">
                      <span className="font-display text-sm font-extrabold text-emerald-700">
                        + {formatRupiah(s.total_nominal_warga)}
                      </span>
                      <p className="text-[10px] font-bold text-[#577364]">{s.total_berat} kg/L</p>
                    </div>
                  </div>

                  <div className="flex flex-wrap gap-1.5">
                    {(s.items || []).map((it) => (
                      <span
                        key={it.id}
                        className="text-[10px] font-bold bg-white border border-[#E2E6D8] text-[#436152] px-2 py-0.5 rounded-full"
                      >
                        {it.kode_snapshot}: {it.berat_qty} {it.satuan_snapshot}
                      </span>
                    ))}
                  </div>
                </div>
              ))}
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
