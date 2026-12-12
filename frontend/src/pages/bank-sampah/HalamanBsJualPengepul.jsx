import { useEffect, useMemo, useState } from 'react';
import { Link } from 'react-router-dom';
import { toast } from 'sonner';
import {
  Truck,
  Check,
  Search,
  Trash2,
  Scale,
  Wallet,
  CheckCircle2,
} from 'lucide-react';
import { api, formatRupiah, formatTanggal, getApiErrorMessage, todayYmd } from '../../lib/klienApi';
import patternGinkgoHijau from '../../assets/pattern-ginkgo-hijau.jpg';
import FilterDropdown from '../../components/FilterDropdown';
import MobileScrollHint from '../../components/MobileScrollHint';

const KATEGORI_LIST = ['Semua', 'Plastik', 'Kertas', 'Logam', 'Kaca', 'Lain-lain'];

export default function HalamanBsJualPengepul() {
  const [kontak, setKontak] = useState([]);
  const [akun, setAkun] = useState([]);
  const [kategori, setKategori] = useState([]);
  const [list, setList] = useState([]);
  const [loading, setLoading] = useState(true);

  const [searchItem, setSearchItem] = useState('');
  const [kategoriFilter, setKategoriFilter] = useState('Semua');
  const [searchRiwayat, setSearchRiwayat] = useState('');

  // Optional tap-to-select items sold to pengepul
  const [selectedItems, setSelectedItems] = useState([]);
  const [form, setForm] = useState({
    tanggal: todayYmd(),
    kontak_id: '',
    nama_pengepul: '',
    total_berat: '',
    total_nominal: '',
    akun_kas_id: '',
    keterangan: '',
  });
  const [submitting, setSubmitting] = useState(false);

  const loadAll = async () => {
    setLoading(true);
    try {
      const [kRes, aRes, jRes, katRes] = await Promise.all([
        api.get('/kontak', { params: { tipe: 'PENGEPUL_SAMPAH' } }),
        api.get('/kas/akun'),
        api.get('/bank-sampah/jual-pengepul'),
        api.get('/bank-sampah/kategori', { params: { aktif: 'true' } }),
      ]);
      setKontak(kRes.data?.data || []);
      const allAkun = aRes.data?.data || [];
      const akunList = allAkun.filter((a) => (a.unit_usaha ? a.unit_usaha === 'BANK_SAMPAH' : /sampah/i.test(String(a.nama_akun || ''))));
      setAkun(akunList);
      setList(jRes.data?.data || []);
      setKategori(katRes.data?.data || []);
      const defaultBs = akunList[0];
      if (defaultBs && !form.akun_kas_id) {
        setForm((f) => ({ ...f, akun_kas_id: String(defaultBs.id) }));
      }
    } catch (err) {
      toast.error(getApiErrorMessage(err));
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadAll();
  }, []);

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

  const syncTotalsFromItems = (nextItems) => {
    if (nextItems.length === 0) return;
    let sumBerat = 0;
    let sumNominal = 0;
    const parts = [];
    for (const it of nextItems) {
      const kat = kategoriMap.get(String(it.kategori_id));
      if (!kat) continue;
      const qty = Number(it.berat_qty || 0);
      sumBerat += qty;
      sumNominal += Math.round(qty * Number(kat.harga_pengepul || 0));
      if (qty > 0) parts.push(`${kat.kode} ${qty}${kat.satuan}`);
    }
    setForm((f) => ({
      ...f,
      total_berat: sumBerat > 0 ? String(Number(sumBerat.toFixed(2))) : '',
      total_nominal: sumNominal > 0 ? String(sumNominal) : f.total_nominal,
      keterangan: parts.length > 0 ? parts.join(', ') : f.keterangan,
    }));
  };

  const toggleItem = (katId) => {
    const idStr = String(katId);
    const next = selectedItems.some((it) => String(it.kategori_id) === idStr)
      ? selectedItems.filter((it) => String(it.kategori_id) !== idStr)
      : [...selectedItems, { kategori_id: idStr, berat_qty: '' }];
    setSelectedItems(next);
    syncTotalsFromItems(next);
  };

  const updateBerat = (katId, val) => {
    const idStr = String(katId);
    const next = selectedItems.map((it) =>
      String(it.kategori_id) === idStr ? { ...it, berat_qty: val } : it
    );
    setSelectedItems(next);
    syncTotalsFromItems(next);
  };

  const stats = useMemo(() => {
    const totalTx = list.length;
    const totalKg = list.reduce((s, x) => s + Number(x.total_berat || 0), 0);
    const totalMasuk = list.reduce((s, x) => s + Number(x.total_nominal || 0), 0);
    return { totalTx, totalKg, totalMasuk };
  }, [list]);

  const filteredRiwayat = useMemo(() => {
    const q = searchRiwayat.trim().toLowerCase();
    if (!q) return list;
    return list.filter(
      (r) =>
        String(r.no_transaksi || '').toLowerCase().includes(q) ||
        String(r.nama_pengepul || '').toLowerCase().includes(q) ||
        String(r.keterangan || '').toLowerCase().includes(q)
    );
  }, [list, searchRiwayat]);

  const handleSubmit = async (e) => {
    e.preventDefault();
    if (submitting) return;
    setSubmitting(true);
    try {
      const rincian = selectedItems
        .filter((it) => Number(it.berat_qty) > 0)
        .map((it) => {
          const kat = kategoriMap.get(String(it.kategori_id));
          return {
            kode: kat?.kode || '',
            nama_item: kat?.nama_item || '',
            berat_qty: Number(it.berat_qty),
            satuan: kat?.satuan || 'kg',
            harga_pengepul: Number(kat?.harga_pengepul || 0),
          };
        });

      await api.post('/bank-sampah/jual-pengepul', {
        ...form,
        kontak_id: form.kontak_id ? Number(form.kontak_id) : null,
        akun_kas_id: Number(form.akun_kas_id),
        total_berat: Number(form.total_berat || 0),
        total_nominal: Number(form.total_nominal),
        rincian_item: rincian,
      });
      toast.success('Penjualan ke pengepul berhasil dicatat sebagai Kas Masuk!');
      setSelectedItems([]);
      setForm((f) => ({
        ...f,
        kontak_id: '',
        nama_pengepul: '',
        total_berat: '',
        total_nominal: '',
        keterangan: '',
      }));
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
              Jual Sampah ke Pengepul
            </h1>
            <p className="text-xs sm:text-sm font-medium text-[#0F4C36]/85 max-w-2xl">
              Catat penjualan sampah terkumpul dari Bank Sampah ke pengepul/lapak. Uang hasil penjualan otomatis masuk ke Dompet Kas yang dipilih.
            </p>
          </div>

          <Link
            to="/bank-sampah/setoran"
            className="inline-flex items-center gap-2 px-4 py-2.5 rounded-full bg-white/85 hover:bg-white text-[#0F4C36] text-xs font-extrabold shadow-xs transition-colors self-start lg:self-auto"
          >
            <Scale className="w-4 h-4" />
            <span>Input Setoran Warga</span>
          </Link>
        </div>
      </div>

      {/* Clean Open Stats Strip */}
      <div className="grid grid-cols-3 divide-x divide-[#D6DFC8] px-1">
        <div className="pr-3">
          <p className="text-[11px] sm:text-xs font-bold text-[#577364]">Total Penjualan</p>
          <p className="font-display text-lg sm:text-2xl font-extrabold text-[#0F4C36]">{stats.totalTx}x</p>
        </div>
        <div className="px-3 sm:px-5">
          <p className="text-[11px] sm:text-xs font-bold text-[#577364]">Total Berat Terjual</p>
          <p className="font-display text-lg sm:text-2xl font-extrabold text-emerald-700">{stats.totalKg.toFixed(1)} kg</p>
        </div>
        <div className="pl-3 sm:pl-5">
          <p className="text-[11px] sm:text-xs font-bold text-[#577364]">Total Uang Masuk</p>
          <p className="font-display text-base sm:text-2xl font-extrabold text-[#F06418]">{formatRupiah(stats.totalMasuk)}</p>
        </div>
      </div>

      {/* Form Jual ke Pengepul */}
      <form
        onSubmit={handleSubmit}
        className="bg-white rounded-3xl border border-[#E2E6D8] p-5 sm:p-6 shadow-xs space-y-5"
      >
        {/* 1. Data Pengepul & Tanggal */}
        <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
          <div>
            <label className="block text-xs font-bold text-[#0F4C36] mb-1.5">1. Tanggal Jual</label>
            <input
              type="date"
              required
              value={form.tanggal}
              onChange={(e) => setForm({ ...form, tanggal: e.target.value })}
              className="w-full px-3.5 py-2.5 rounded-xl border border-[#D6DFC8] bg-[#FAF7E8] text-sm font-semibold text-[#0F4C36] focus:outline-none focus:border-[#0F4C36]"
            />
          </div>

          <div>
            <label className="block text-xs font-bold text-[#0F4C36] mb-1.5">
              Pilih Pengepul Tersimpan
            </label>
            <select
              value={form.kontak_id}
              onChange={(e) => {
                const k = kontak.find((c) => String(c.id) === e.target.value);
                setForm({ ...form, kontak_id: e.target.value, nama_pengepul: k ? k.nama : '' });
              }}
              className="w-full px-3.5 py-2.5 rounded-xl border border-[#D6DFC8] bg-[#FAF7E8] text-sm font-semibold text-[#0F4C36] focus:outline-none focus:border-[#0F4C36]"
            >
              <option value="">-- Tulis Manual di Sebelah --</option>
              {kontak.map((k) => (
                <option key={k.id} value={k.id}>
                  {k.nama}
                </option>
              ))}
            </select>
          </div>

          <div>
            <label className="block text-xs font-bold text-[#0F4C36] mb-1.5">
              Nama Pengepul / Lapak
            </label>
            <input
              type="text"
              required
              value={form.nama_pengepul}
              onChange={(e) => setForm({ ...form, nama_pengepul: e.target.value })}
              placeholder="Contoh: Lapak Pak Budi"
              className="w-full px-3.5 py-2.5 rounded-xl border border-[#D6DFC8] bg-[#FAF7E8] text-sm font-semibold text-[#0F4C36] focus:outline-none focus:border-[#0F4C36]"
            />
          </div>
        </div>

        {/* 2. Kalkulator Rincian Sampah (Opsional Tap-to-Select) */}
        <div className="space-y-3 pt-2 border-t border-[#F1F3EA]">
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2">
            <div>
              <label className="text-xs font-extrabold text-[#0F4C36] uppercase tracking-wider">
                2. Pilih Item Sampah yang Dijual (Opsional — Hitung Otomatis)
              </label>
              <p className="text-[11px] text-[#577364]">
                Pencet jenis sampah lalu isi beratnya untuk menghitung harga pengepul otomatis, atau langsung isi total di bawah.
              </p>
            </div>
            <span className="text-[11px] font-bold text-[#577364] shrink-0">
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
                placeholder="Cari kode atau nama sampah..."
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

          <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-4 gap-2.5 max-h-52 overflow-y-auto pr-1">
            {filteredKategori.map((k) => {
              const isSelected = selectedIds.has(String(k.id));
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
                    {isSelected && (
                      <span className="w-4 h-4 rounded-full bg-white text-pink-600 flex items-center justify-center">
                        <Check className="w-3 h-3" strokeWidth={3} />
                      </span>
                    )}
                  </div>
                  <p className={`text-xs font-extrabold line-clamp-2 leading-snug ${isSelected ? 'text-white' : 'text-pink-950'}`}>
                    {k.nama_item}
                  </p>
                  <p className={`text-[11px] font-bold ${isSelected ? 'text-pink-100' : 'text-rose-600'}`}>
                    Harga Pengepul: {formatRupiah(k.harga_pengepul)}/{k.satuan}
                  </p>
                </button>
              );
            })}
          </div>

          {selectedItems.length > 0 && (
            <div className="space-y-2 pt-1">
              {selectedItems.map((it) => {
                const kat = kategoriMap.get(String(it.kategori_id));
                if (!kat) return null;
                const sub = Math.round(Number(it.berat_qty || 0) * Number(kat.harga_pengepul || 0));
                return (
                  <div
                    key={it.kategori_id}
                    className="grid grid-cols-12 gap-2.5 items-center bg-[#FAF7E8] border border-[#E2E6D8] p-2.5 rounded-2xl"
                  >
                    <div className="col-span-12 sm:col-span-5 min-w-0">
                      <span className="text-[10px] font-extrabold text-[#0F4C36] bg-white px-1.5 py-0.5 border border-[#D6DFC8] mr-1.5">
                        {kat.kode}
                      </span>
                      <span className="text-xs font-extrabold text-[#0F4C36]">{kat.nama_item}</span>
                    </div>
                    <div className="col-span-6 sm:col-span-3 relative">
                      <input
                        type="number"
                        step="0.01"
                        min="0"
                        autoFocus
                        value={it.berat_qty}
                        onChange={(e) => updateBerat(it.kategori_id, e.target.value)}
                        placeholder="Berat"
                        className="w-full px-3 py-1.5 pr-10 rounded-xl border border-[#0F4C36]/40 text-xs font-extrabold text-[#0F4C36] bg-white"
                      />
                      <span className="absolute right-2.5 top-1/2 -translate-y-1/2 text-[10px] font-bold text-[#577364]">
                        {kat.satuan}
                      </span>
                    </div>
                    <div className="col-span-4 sm:col-span-3 text-right text-xs font-extrabold text-[#0F4C36]">
                      {formatRupiah(sub)}
                    </div>
                    <button
                      type="button"
                      onClick={() => toggleItem(it.kategori_id)}
                      className="col-span-2 sm:col-span-1 flex justify-center text-rose-500 hover:bg-rose-50 p-1 rounded-lg"
                    >
                      <Trash2 className="w-4 h-4" />
                    </button>
                  </div>
                );
              })}
            </div>
          )}
        </div>

        {/* 3. Total & Dompet Tujuan */}
        <div className="grid grid-cols-1 sm:grid-cols-3 gap-4 pt-2 border-t border-[#F1F3EA]">
          <div>
            <label className="block text-xs font-bold text-[#0F4C36] mb-1.5">Total Berat (kg)</label>
            <input
              type="number"
              step="0.1"
              min="0"
              value={form.total_berat}
              onChange={(e) => setForm({ ...form, total_berat: e.target.value })}
              placeholder="0"
              className="w-full px-3.5 py-2.5 rounded-xl border border-[#D6DFC8] bg-[#FAF7E8] text-sm font-bold text-[#0F4C36]"
            />
          </div>
          <div>
            <label className="block text-xs font-bold text-[#0F4C36] mb-1.5">
              Total Uang Diterima (Rp)
            </label>
            <input
              type="number"
              required
              min="1"
              value={form.total_nominal}
              onChange={(e) => setForm({ ...form, total_nominal: e.target.value })}
              placeholder="Masukkan nominal..."
              className="w-full px-3.5 py-2.5 rounded-xl border border-[#D6DFC8] bg-[#FAF7E8] text-sm font-extrabold text-[#F06418]"
            />
          </div>
          <div>
            <label className="block text-xs font-bold text-[#0F4C36] mb-1.5">
              Masuk ke Dompet / Rekening
            </label>
            <select
              required
              value={form.akun_kas_id}
              onChange={(e) => setForm({ ...form, akun_kas_id: e.target.value })}
              className="w-full px-3.5 py-2.5 rounded-xl border border-[#D6DFC8] bg-[#FAF7E8] text-sm font-semibold text-[#0F4C36]"
            >
              <option value="">-- Pilih Dompet --</option>
              {akun.map((a) => (
                <option key={a.id} value={a.id}>
                  {a.nama_akun}
                </option>
              ))}
            </select>
          </div>
        </div>

        <div>
          <label className="block text-xs font-bold text-[#0F4C36] mb-1.5">
            Keterangan / Rincian Sampah <span className="font-normal text-[#577364]">(Opsional)</span>
          </label>
          <input
            type="text"
            value={form.keterangan}
            onChange={(e) => setForm({ ...form, keterangan: e.target.value })}
            placeholder="Contoh: P12 20kg, K6 35kg, A3 5kg"
            className="w-full px-3.5 py-2.5 rounded-xl border border-[#D6DFC8] bg-[#FAF7E8] text-xs text-[#0F4C36]"
          />
        </div>

        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 pt-2 border-t border-[#E2E6D8]">
          <p className="text-xs text-[#577364] flex items-center gap-1.5">
            <Wallet className="w-4 h-4 text-emerald-700" />
            <span>Nominal akan otomatis menambah saldo dompet tujuan &amp; tercatat di Kas Masuk.</span>
          </p>
          <button
            type="submit"
            disabled={submitting}
            className="inline-flex items-center justify-center gap-2 px-6 py-3 rounded-full bg-[#0F4C36] hover:bg-[#146346] disabled:opacity-50 text-white font-extrabold text-sm shadow-md transition-colors"
          >
            <CheckCircle2 className="w-4 h-4 text-[#A3D929]" />
            <span>{submitting ? 'Menyimpan...' : 'Catat Penjualan ke Pengepul'}</span>
          </button>
        </div>
      </form>

      {/* Riwayat Penjualan ke Pengepul */}
      <div className="bg-white rounded-2xl border border-[#E2E6D8] overflow-hidden shadow-xs">
        <div className="px-5 py-4 border-b border-[#E2E6D8] flex flex-col sm:flex-row sm:items-center justify-between gap-3">
          <h2 className="font-display text-base font-extrabold text-[#0F4C36] flex items-center gap-2">
            <Truck className="w-4 h-4 text-[#F06418]" />
            <span>Riwayat Penjualan ke Pengepul</span>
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
              placeholder="Cari no transaksi atau pengepul..."
              className="w-full pl-10 pr-4 py-2 rounded-full bg-[#FAF7E8] border border-[#D6DFC8] text-xs text-[#0F4C36] focus:outline-none focus:border-[#0F4C36]"
            />
          </div>
        </div>

        <MobileScrollHint />
        <div className="overflow-x-auto">
          <table className="w-full text-sm text-left">
            <thead className="bg-[#FAF7E8] text-[11px] font-extrabold uppercase tracking-wider text-[#436152] border-b border-[#E2E6D8] whitespace-nowrap">
              <tr>
                <th className="px-4 py-3.5">No. Transaksi</th>
                <th className="px-4 py-3.5">Tanggal</th>
                <th className="px-4 py-3.5">Pengepul</th>
                <th className="px-4 py-3.5 text-right">Berat</th>
                <th className="px-4 py-3.5">Dompet Tujuan</th>
                <th className="px-4 py-3.5 text-right">Nominal Masuk</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-[#F1F3EA]">
              {loading ? (
                <tr>
                  <td colSpan="6" className="px-4 py-10 text-center text-sm text-[#577364]">
                    Memuat riwayat penjualan...
                  </td>
                </tr>
              ) : filteredRiwayat.length === 0 ? (
                <tr>
                  <td colSpan="6" className="px-4 py-10 text-center text-sm text-[#577364]">
                    Belum ada penjualan ke pengepul.
                  </td>
                </tr>
              ) : (
                filteredRiwayat.map((r) => (
                  <tr key={r.id} className="hover:bg-[#FAF7E8]/60">
                    <td className="px-4 py-3.5">
                      <span className="px-2 py-0.5 bg-[#FAF7E8] border border-[#E2E6D8] text-xs font-extrabold text-[#0F4C36]">
                        {r.no_transaksi}
                      </span>
                    </td>
                    <td className="px-4 py-3.5 text-xs text-[#577364]">{formatTanggal(r.tanggal)}</td>
                    <td className="px-4 py-3.5">
                      <p className="font-bold text-[#0F4C36]">{r.nama_pengepul}</p>
                      {r.keterangan && <p className="text-[11px] text-[#577364]">{r.keterangan}</p>}
                    </td>
                    <td className="px-4 py-3.5 text-right text-xs font-bold text-[#436152]">
                      {r.total_berat} kg
                    </td>
                    <td className="px-4 py-3.5 text-xs text-[#436152]">{r.nama_akun}</td>
                    <td className="px-4 py-3.5 text-right font-extrabold text-emerald-700">
                      + {formatRupiah(r.total_nominal)}
                    </td>
                  </tr>
                ))
              )}
            </tbody>
          </table>
        </div>
      </div>
    </div>
  );
}
