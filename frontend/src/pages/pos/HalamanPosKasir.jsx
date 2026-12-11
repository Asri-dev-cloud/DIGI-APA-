import { useEffect, useMemo, useState } from 'react';
import { Link } from 'react-router-dom';
import { toast } from 'sonner';
import {
  Plus,
  Search,
  Pencil,
  Trash2,
  Package,
  Leaf,
  Apple,
  Fish,
  Cookie,
  ClipboardList,
  CheckCircle2,
  XCircle,
  ImagePlus,
  X,
} from 'lucide-react';
import { api, formatRupiah, getApiErrorMessage } from '../../lib/klienApi';
import { uploadOrCompressImage } from '../../lib/imageUtils';
import patternGinkgoHijau from '../../assets/pattern-ginkgo-hijau.jpg';
import FilterDropdown from '../../components/FilterDropdown';
import SmoothImage from '../../components/SmoothImage';

const KATEGORI_LIST = ['Semua', 'Sayuran', 'Buah', 'Perikanan', 'Olahan'];

const KATEGORI_STYLE = {
  Sayuran: {
    bg: 'from-emerald-50 to-lime-100/80',
    iconBg: 'bg-emerald-600 text-white',
    badge: 'bg-emerald-100 text-emerald-800',
    Icon: Leaf,
  },
  Buah: {
    bg: 'from-orange-50 to-amber-100/80',
    iconBg: 'bg-orange-500 text-white',
    badge: 'bg-orange-100 text-orange-800',
    Icon: Apple,
  },
  Perikanan: {
    bg: 'from-sky-50 to-cyan-100/80',
    iconBg: 'bg-sky-600 text-white',
    badge: 'bg-sky-100 text-sky-800',
    Icon: Fish,
  },
  Olahan: {
    bg: 'from-amber-50 to-yellow-100/80',
    iconBg: 'bg-amber-600 text-white',
    badge: 'bg-amber-100 text-amber-800',
    Icon: Cookie,
  },
};

const EMPTY_FORM = {
  kode_produk: '',
  nama_produk: '',
  kategori: 'Sayuran',
  satuan: 'ikat',
  harga_jual: '',
  stok: '0',
  gambar_url: '',
  status_aktif: true,
};

export default function HalamanPosKasir() {
  const [produk, setProduk] = useState([]);
  const [loading, setLoading] = useState(true);
  const [kategoriFilter, setKategoriFilter] = useState('Semua');
  const [statusFilter, setStatusFilter] = useState('ALL'); // ALL | AKTIF | NONAKTIF
  const [search, setSearch] = useState('');

  const [showModal, setShowModal] = useState(false);
  const [editId, setEditId] = useState(null);
  const [form, setForm] = useState(EMPTY_FORM);
  const [saving, setSaving] = useState(false);

  const [deleteTarget, setDeleteTarget] = useState(null);
  const [deleting, setDeleting] = useState(false);

  const loadData = async () => {
    setLoading(true);
    try {
      const res = await api.get('/pos/produk');
      setProduk(res.data?.data || []);
    } catch (err) {
      toast.error(getApiErrorMessage(err));
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadData();
    const onFocus = () => loadData();
    window.addEventListener('focus', onFocus);
    return () => window.removeEventListener('focus', onFocus);
  }, []);

  const handleImageFile = async (e) => {
    const file = e.target.files?.[0];
    e.target.value = '';
    if (!file) return;
    try {
      const imageUrl = await uploadOrCompressImage(file, 'produk');
      setForm((prev) => ({ ...prev, gambar_url: imageUrl }));
    } catch (err) {
      toast.error(err?.message || 'Gagal memproses gambar.');
    }
  };

  const openCreate = () => {
    setEditId(null);
    setForm(EMPTY_FORM);
    setShowModal(true);
  };

  const openEdit = (p) => {
    setEditId(p.id);
    setForm({
      kode_produk: p.kode_produk || '',
      nama_produk: p.nama_produk || '',
      kategori: p.kategori || 'Sayuran',
      satuan: p.satuan || 'ikat',
      harga_jual: String(p.harga_jual ?? ''),
      stok: String(p.stok ?? '0'),
      gambar_url: p.gambar_url || '',
      status_aktif: Boolean(p.status_aktif),
    });
    setShowModal(true);
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    if (saving) return;
    setSaving(true);
    try {
      const payload = {
        ...form,
        harga_jual: Number(form.harga_jual),
        stok: Number(form.stok),
        gambar_url: form.gambar_url ? form.gambar_url.trim() : null,
      };
      if (editId) {
        await api.put(`/pos/produk/${editId}`, payload);
        toast.success('Item berhasil diperbarui.');
      } else {
        await api.post('/pos/produk', payload);
        toast.success('Item baru berhasil ditambahkan.');
      }
      setShowModal(false);
      await loadData();
    } catch (err) {
      toast.error(getApiErrorMessage(err));
    } finally {
      setSaving(false);
    }
  };

  const handleToggleAktif = async (p) => {
    try {
      await api.put(`/pos/produk/${p.id}`, { status_aktif: !p.status_aktif });
      toast.success(
        !p.status_aktif ? `${p.nama_produk} diaktifkan.` : `${p.nama_produk} dinonaktifkan.`
      );
      await loadData();
    } catch (err) {
      toast.error(getApiErrorMessage(err));
    }
  };

  const handleConfirmDelete = async () => {
    if (!deleteTarget || deleting) return;
    setDeleting(true);
    try {
      await api.delete(`/pos/produk/${deleteTarget.id}`);
      toast.success(`Item "${deleteTarget.nama_produk}" berhasil dihapus.`);
      setDeleteTarget(null);
      await loadData();
    } catch (err) {
      toast.error(getApiErrorMessage(err));
    } finally {
      setDeleting(false);
    }
  };

  const filteredProduk = useMemo(() => {
    const q = search.trim().toLowerCase();
    return produk.filter((p) => {
      if (kategoriFilter !== 'Semua' && p.kategori !== kategoriFilter) return false;
      if (statusFilter === 'AKTIF' && !p.status_aktif) return false;
      if (statusFilter === 'NONAKTIF' && p.status_aktif) return false;
      if (!q) return true;
      return (
        String(p.nama_produk || '').toLowerCase().includes(q) ||
        String(p.kode_produk || '').toLowerCase().includes(q)
      );
    });
  }, [produk, kategoriFilter, statusFilter, search]);

  const stats = useMemo(() => {
    const total = produk.length;
    const aktif = produk.filter((p) => p.status_aktif).length;
    const habis = produk.filter((p) => Number(p.stok) <= 0).length;
    return { total, aktif, habis };
  }, [produk]);

  const activeFilterCount = (kategoriFilter !== 'Semua' ? 1 : 0) + (statusFilter !== 'ALL' ? 1 : 0);

  return (
    <div className="space-y-5">
      {/* Dashboard-style Hero Banner with Ginkgo Pattern */}
      <div className="rounded-3xl bg-[#A3D929] text-[#0F4C36] p-5 sm:p-6 shadow-sm relative overflow-hidden">
        <div
          aria-hidden="true"
          className="pointer-events-none absolute inset-0 bg-cover bg-center opacity-55"
          style={{ backgroundImage: `url(${patternGinkgoHijau})` }}
        />

        <div className="relative z-10 flex flex-col lg:flex-row lg:items-center lg:justify-between gap-4">
          <div className="space-y-1">
            <h1 className="font-display text-2xl sm:text-3xl font-extrabold tracking-tight text-[#0F4C36]">
              Kasir Penjualan &amp; Katalog Item
            </h1>
            <p className="text-xs sm:text-sm font-medium text-[#0F4C36]/85 max-w-2xl">
              Tambah, ubah, atau hapus item dagangan yang tampil di Portal Belanja Warga. Pesanan warga otomatis masuk ke halaman Pencatatan Pesanan.
            </p>
          </div>

          <div className="flex flex-wrap items-center gap-2.5 shrink-0">
            <Link
              to="/kas/pesanan"
              className="inline-flex items-center gap-2 px-4 py-2.5 rounded-full bg-white/85 hover:bg-white text-[#0F4C36] text-xs font-extrabold shadow-xs transition-colors"
            >
              <ClipboardList className="w-4 h-4 text-[#0F4C36]" />
              <span>Lihat Pencatatan Pesanan</span>
            </Link>
            <button
              type="button"
              onClick={openCreate}
              className="inline-flex items-center gap-1.5 px-5 py-2.5 rounded-full bg-[#F06418] hover:bg-[#D9530D] text-white text-xs sm:text-sm font-extrabold shadow-md transition-colors"
            >
              <Plus className="w-4 h-4" />
              <span>Tambah Item</span>
            </button>
          </div>
        </div>

        {/* Ringkasan Katalog (Compact 3-column layout) */}
        <div className="relative z-10 grid grid-cols-3 gap-2.5 sm:gap-3 mt-5">
          <div className="rounded-2xl bg-white/80 backdrop-blur-xs border border-[#0F4C36]/10 px-3.5 py-2.5 flex items-center justify-between gap-2">
            <span className="text-[11px] sm:text-xs font-bold text-[#0F4C36]/80">Total Item</span>
            <span className="font-display text-lg sm:text-xl font-extrabold text-[#0F4C36]">{stats.total}</span>
          </div>
          <div className="rounded-2xl bg-white/80 backdrop-blur-xs border border-[#0F4C36]/10 px-3.5 py-2.5 flex items-center justify-between gap-2">
            <span className="text-[11px] sm:text-xs font-bold text-[#0F4C36]/80">Tampil di Warga</span>
            <span className="font-display text-lg sm:text-xl font-extrabold text-emerald-700">{stats.aktif}</span>
          </div>
          <div className="rounded-2xl bg-white/80 backdrop-blur-xs border border-[#0F4C36]/10 px-3.5 py-2.5 flex items-center justify-between gap-2">
            <span className="text-[11px] sm:text-xs font-bold text-[#0F4C36]/80">Stok Habis</span>
            <span className="font-display text-lg sm:text-xl font-extrabold text-[#F06418]">{stats.habis}</span>
          </div>
        </div>
      </div>

      {/* Search & Pink FilterDropdown */}
      <div className="bg-white rounded-2xl border border-[#E2E6D8] p-4 shadow-xs">
        <div className="flex flex-col sm:flex-row sm:items-center gap-3">
          <div className="relative flex-1">
            <Search className="w-4 h-4 text-[#577364] absolute left-3.5 top-1/2 -translate-y-1/2" />
            <input
              type="text"
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              placeholder="Cari nama item atau kode produk..."
              className="w-full pl-10 pr-4 py-2.5 rounded-full bg-[#FAF7E8] border border-[#D6DFC8] text-sm text-[#0F4C36] focus:outline-none focus:border-[#0F4C36]"
            />
          </div>

          <div className="flex items-center gap-2.5 flex-wrap">
            <FilterDropdown
              label="Filter"
              activeCount={activeFilterCount}
              align="right"
              onReset={() => {
                setKategoriFilter('Semua');
                setStatusFilter('ALL');
              }}
            >
              <div>
                <p className="text-[11px] font-bold uppercase tracking-wider text-pink-700 mb-1.5">
                  Kategori Item
                </p>
                <div className="grid grid-cols-2 gap-1.5">
                  {KATEGORI_LIST.map((kat) => {
                    const style = KATEGORI_STYLE[kat];
                    const Icon = style?.Icon || Package;
                    return (
                      <button
                        key={kat}
                        type="button"
                        onClick={() => setKategoriFilter(kat)}
                        className={`inline-flex items-center gap-1.5 px-3 py-2 rounded-xl text-xs font-bold transition-all ${
                          kategoriFilter === kat
                            ? 'bg-gradient-to-r from-pink-500 via-rose-500 to-pink-600 text-white shadow-sm'
                            : 'bg-gradient-to-r from-pink-50 to-rose-50 text-pink-900 border border-pink-200 hover:from-pink-100 hover:to-rose-100'
                        }`}
                      >
                        <Icon className="w-3.5 h-3.5 shrink-0" />
                        <span className="truncate">{kat}</span>
                      </button>
                    );
                  })}
                </div>
              </div>

              <div>
                <p className="text-[11px] font-bold uppercase tracking-wider text-pink-700 mb-1.5">
                  Status Tampil
                </p>
                <div className="flex flex-col gap-1.5">
                  {[
                    { id: 'ALL', label: 'Semua Status' },
                    { id: 'AKTIF', label: 'Aktif (Tampil di Warga)' },
                    { id: 'NONAKTIF', label: 'Nonaktif' },
                  ].map((st) => (
                    <button
                      key={st.id}
                      type="button"
                      onClick={() => setStatusFilter(st.id)}
                      className={`w-full text-left px-3.5 py-2 rounded-xl text-xs font-bold transition-all ${
                        statusFilter === st.id
                          ? 'bg-gradient-to-r from-pink-500 via-rose-500 to-pink-600 text-white shadow-sm'
                          : 'bg-gradient-to-r from-pink-50 to-rose-50 text-pink-900 border border-pink-200 hover:from-pink-100 hover:to-rose-100'
                      }`}
                    >
                      {st.label}
                    </button>
                  ))}
                </div>
              </div>
            </FilterDropdown>

            <span className="text-xs font-semibold text-[#577364]">
              {kategoriFilter === 'Semua' ? 'Semua Kategori' : kategoriFilter}
              {statusFilter !== 'ALL' ? ` • ${statusFilter === 'AKTIF' ? 'Aktif' : 'Nonaktif'}` : ''}
            </span>
          </div>
        </div>
      </div>

      {/* Product Grid */}
      {loading ? (
        <div className="rounded-2xl bg-white border border-[#E2E6D8] p-12 text-center text-sm text-[#577364]">
          Memuat daftar item...
        </div>
      ) : filteredProduk.length === 0 ? (
        <div className="rounded-2xl bg-white border border-[#E2E6D8] p-12 text-center space-y-3">
          <Package className="w-10 h-10 text-[#96AA9E] mx-auto" />
          <p className="text-sm font-semibold text-[#436152]">Belum ada item yang cocok.</p>
          <button
            type="button"
            onClick={openCreate}
            className="inline-flex items-center gap-1.5 px-4 py-2 rounded-full bg-[#0F4C36] text-white text-xs font-bold"
          >
            <Plus className="w-3.5 h-3.5" />
            Tambah Item Pertama
          </button>
        </div>
      ) : (
        <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-4 gap-3 sm:gap-4">
          {filteredProduk.map((p) => {
            const style = KATEGORI_STYLE[p.kategori] || KATEGORI_STYLE.Sayuran;
            const Icon = style.Icon;
            const stokHabis = Number(p.stok) <= 0;

            return (
              <div
                key={p.id}
                className={`group rounded-none bg-white border transition-all overflow-hidden flex flex-col justify-between shadow-xs hover:shadow-md ${
                  p.status_aktif ? 'border-[#E2E6D8]' : 'border-slate-200 opacity-75'
                }`}
              >
                {/* Top Visual Card (GrabMart / Alfamart style) */}
                <div>
                  <div className={`relative h-28 sm:h-32 bg-gradient-to-br ${style.bg} flex items-center justify-center overflow-hidden`}>
                    {p.gambar_url ? (
                      <SmoothImage
                        src={p.gambar_url}
                        alt={p.nama_produk}
                        className="w-full h-full object-cover"
                      />
                    ) : (
                      <div className={`w-12 h-12 rounded-none ${style.iconBg} flex items-center justify-center shadow-sm`}>
                        <Icon className="w-6 h-6" />
                      </div>
                    )}

                    <span
                      className={`absolute top-2.5 left-2.5 px-2 py-0.5 rounded-full text-[10px] font-extrabold ${style.badge}`}
                    >
                      {p.kategori}
                    </span>

                    <button
                      type="button"
                      onClick={() => handleToggleAktif(p)}
                      title={p.status_aktif ? 'Klik untuk nonaktifkan' : 'Klik untuk aktifkan'}
                      className={`absolute top-2.5 right-2.5 inline-flex items-center gap-1 px-2 py-0.5 rounded-full text-[10px] font-extrabold shadow-xs transition-colors ${
                        p.status_aktif
                          ? 'bg-emerald-600 text-white hover:bg-emerald-700'
                          : 'bg-slate-600 text-white hover:bg-slate-700'
                      }`}
                    >
                      {p.status_aktif ? (
                        <>
                          <CheckCircle2 className="w-3 h-3" />
                          <span>Aktif</span>
                        </>
                      ) : (
                        <>
                          <XCircle className="w-3 h-3" />
                          <span>Nonaktif</span>
                        </>
                      )}
                    </button>

                    <span className="absolute bottom-2 left-2.5 px-2 py-0.5 rounded-md bg-white/90 text-[10px] font-bold text-[#0F4C36]">
                      {p.kode_produk}
                    </span>
                  </div>

                  {/* Body */}
                  <div className="p-3 sm:p-3.5 space-y-1.5">
                    <h3 className="font-display font-extrabold text-sm text-[#0F4C36] line-clamp-2 min-h-[2.5rem]">
                      {p.nama_produk}
                    </h3>

                    <div className="flex items-baseline justify-between gap-1">
                      <p className="text-sm sm:text-base font-extrabold text-[#F06418]">
                        {formatRupiah(p.harga_jual)}
                        <span className="text-[11px] font-semibold text-[#577364]"> / {p.satuan}</span>
                      </p>
                    </div>

                    <div className="flex items-center justify-between pt-0.5">
                      <span
                        className={`text-[11px] font-bold px-2 py-0.5 rounded-full ${
                          stokHabis
                            ? 'bg-rose-100 text-rose-700'
                            : 'bg-[#FAF7E8] text-[#436152] border border-[#E2E6D8]'
                        }`}
                      >
                        {stokHabis ? 'Stok Habis' : `Stok: ${p.stok} ${p.satuan}`}
                      </span>
                    </div>
                  </div>
                </div>

                {/* CRUD Action Footer */}
                <div className="px-3 pb-3 pt-2 border-t border-[#F1F3EA] grid grid-cols-2 gap-2">
                  <button
                    type="button"
                    onClick={() => openEdit(p)}
                    className="inline-flex items-center justify-center gap-1 py-2 rounded-none bg-[#FAF7E8] hover:bg-[#EBF5D6] text-[#0F4C36] text-xs font-extrabold transition-colors"
                  >
                    <Pencil className="w-3.5 h-3.5" />
                    <span>Edit</span>
                  </button>
                  <button
                    type="button"
                    onClick={() => setDeleteTarget(p)}
                    className="inline-flex items-center justify-center gap-1 py-2 rounded-none bg-rose-50 hover:bg-rose-100 text-rose-700 text-xs font-extrabold transition-colors"
                  >
                    <Trash2 className="w-3.5 h-3.5" />
                    <span>Hapus</span>
                  </button>
                </div>
              </div>
            );
          })}
        </div>
      )}

      {/* Modal Create / Edit Item */}
      {showModal && (
        <div className="fixed inset-0 z-50 bg-slate-900/50 backdrop-blur-xs flex items-center justify-center p-4">
          <form
            onSubmit={handleSubmit}
            className="bg-white rounded-3xl max-w-md w-full p-6 space-y-4 shadow-2xl border border-[#E2E6D8]"
          >
            <div className="flex items-center justify-between">
              <h2 className="font-display text-lg font-extrabold text-[#0F4C36]">
                {editId ? 'Edit Item Dagangan' : 'Tambah Item Dagangan'}
              </h2>
              <button
                type="button"
                onClick={() => setShowModal(false)}
                className="p-1.5 rounded-full text-slate-400 hover:bg-slate-100 hover:text-slate-700"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            <div className="grid grid-cols-2 gap-3">
              <div>
                <label className="block text-xs font-bold text-[#0F4C36] mb-1">Kode Produk</label>
                <input
                  type="text"
                  value={form.kode_produk}
                  onChange={(e) => setForm({ ...form, kode_produk: e.target.value.toUpperCase() })}
                  placeholder="Otomatis"
                  className="w-full px-3 py-2 rounded-xl border border-[#D6DFC8] text-sm focus:outline-none focus:border-[#0F4C36]"
                />
              </div>
              <div>
                <label className="block text-xs font-bold text-[#0F4C36] mb-1">Kategori</label>
                <select
                  value={form.kategori}
                  onChange={(e) => setForm({ ...form, kategori: e.target.value })}
                  className="w-full px-3 py-2 rounded-xl border border-[#D6DFC8] text-sm bg-white focus:outline-none focus:border-[#0F4C36]"
                >
                  <option value="Sayuran">Sayuran</option>
                  <option value="Buah">Buah</option>
                  <option value="Perikanan">Perikanan</option>
                  <option value="Olahan">Olahan</option>
                </select>
              </div>
            </div>

            <div>
              <label className="block text-xs font-bold text-[#0F4C36] mb-1">Nama Item</label>
              <input
                type="text"
                required
                value={form.nama_produk}
                onChange={(e) => setForm({ ...form, nama_produk: e.target.value })}
                placeholder="Contoh: Bayam Segar Organik"
                className="w-full px-3 py-2 rounded-xl border border-[#D6DFC8] text-sm focus:outline-none focus:border-[#0F4C36]"
              />
            </div>

            <div className="grid grid-cols-3 gap-3">
              <div>
                <label className="block text-xs font-bold text-[#0F4C36] mb-1">Satuan</label>
                <select
                  value={form.satuan}
                  onChange={(e) => setForm({ ...form, satuan: e.target.value })}
                  className="w-full px-3 py-2 rounded-xl border border-[#D6DFC8] text-sm bg-white focus:outline-none focus:border-[#0F4C36]"
                >
                  <option value="ikat">ikat</option>
                  <option value="kg">kg</option>
                  <option value="ons">ons</option>
                  <option value="ekor">ekor</option>
                  <option value="pack">pack</option>
                  <option value="pcs">pcs</option>
                </select>
              </div>
              <div>
                <label className="block text-xs font-bold text-[#0F4C36] mb-1">Harga (Rp)</label>
                <input
                  type="number"
                  required
                  min="0"
                  value={form.harga_jual}
                  onChange={(e) => setForm({ ...form, harga_jual: e.target.value })}
                  placeholder="5000"
                  className="w-full px-3 py-2 rounded-xl border border-[#D6DFC8] text-sm focus:outline-none focus:border-[#0F4C36]"
                />
              </div>
              <div>
                <label className="block text-xs font-bold text-[#0F4C36] mb-1">Stok</label>
                <input
                  type="number"
                  step="0.1"
                  required
                  min="0"
                  value={form.stok}
                  onChange={(e) => setForm({ ...form, stok: e.target.value })}
                  className="w-full px-3 py-2 rounded-xl border border-[#D6DFC8] text-sm focus:outline-none focus:border-[#0F4C36]"
                />
              </div>
            </div>

            <div>
              <label className="block text-xs font-bold text-[#0F4C36] mb-1">
                Gambar Produk <span className="font-normal text-[#577364]">(Opsional)</span>
              </label>
              <div className="flex items-start gap-3">
                {form.gambar_url ? (
                  <div className="relative w-20 h-20 border border-[#D6DFC8] bg-[#FAF7E8] shrink-0 overflow-hidden">
                    <img src={form.gambar_url} alt="Preview" className="w-full h-full object-cover" />
                    <button
                      type="button"
                      onClick={() => setForm((prev) => ({ ...prev, gambar_url: '' }))}
                      title="Hapus gambar"
                      className="absolute top-1 right-1 w-5 h-5 bg-rose-600 text-white flex items-center justify-center shadow-xs hover:bg-rose-700"
                    >
                      <X className="w-3 h-3" />
                    </button>
                  </div>
                ) : (
                  <label className="w-20 h-20 border border-dashed border-[#B8C9B0] bg-[#FAF7E8] hover:bg-[#EBF5D6] flex flex-col items-center justify-center gap-1 text-[#0F4C36] cursor-pointer shrink-0 transition-colors">
                    <ImagePlus className="w-5 h-5" />
                    <span className="text-[10px] font-bold">Upload</span>
                    <input
                      type="file"
                      accept="image/*"
                      onChange={handleImageFile}
                      className="hidden"
                    />
                  </label>
                )}

                <div className="flex-1 space-y-1.5">
                  <label className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-[#EBF5D6] hover:bg-[#dcedbc] text-[#0F4C36] text-xs font-bold cursor-pointer transition-colors">
                    <ImagePlus className="w-3.5 h-3.5" />
                    <span>{form.gambar_url ? 'Ganti Foto' : 'Pilih Foto dari Galeri'}</span>
                    <input
                      type="file"
                      accept="image/*"
                      onChange={handleImageFile}
                      className="hidden"
                    />
                  </label>
                  <input
                    type="url"
                    value={form.gambar_url.startsWith('data:') ? '' : form.gambar_url}
                    onChange={(e) => setForm({ ...form, gambar_url: e.target.value })}
                    placeholder="Atau tempel URL gambar (https://...)"
                    className="w-full px-3 py-1.5 rounded-lg border border-[#D6DFC8] text-xs focus:outline-none focus:border-[#0F4C36]"
                  />
                </div>
              </div>
            </div>

            <label className="flex items-center gap-2.5 text-sm font-semibold text-[#0F4C36] bg-[#FAF7E8] px-3.5 py-2.5 rounded-xl border border-[#E2E6D8] cursor-pointer">
              <input
                type="checkbox"
                checked={form.status_aktif}
                onChange={(e) => setForm({ ...form, status_aktif: e.target.checked })}
                className="rounded text-[#0F4C36]"
              />
              <span>Tampilkan di Portal Belanja Warga</span>
            </label>

            <div className="flex justify-end gap-2 pt-2">
              <button
                type="button"
                onClick={() => setShowModal(false)}
                className="px-4 py-2.5 rounded-xl border border-[#D6DFC8] text-sm font-bold text-[#436152] hover:bg-slate-50"
              >
                Batal
              </button>
              <button
                type="submit"
                disabled={saving}
                className="px-5 py-2.5 rounded-xl bg-[#0F4C36] hover:bg-[#146346] disabled:opacity-50 text-white text-sm font-extrabold"
              >
                {saving ? 'Menyimpan...' : 'Simpan Item'}
              </button>
            </div>
          </form>
        </div>
      )}

      {/* Modal Konfirmasi Hapus */}
      {deleteTarget && (
        <div className="fixed inset-0 z-50 bg-slate-900/50 backdrop-blur-xs flex items-center justify-center p-4">
          <div className="bg-white rounded-3xl max-w-sm w-full p-6 space-y-4 shadow-2xl border border-rose-100">
            <div className="w-12 h-12 rounded-2xl bg-rose-100 text-rose-600 flex items-center justify-center mx-auto">
              <Trash2 className="w-6 h-6" />
            </div>
            <div className="text-center space-y-1">
              <h3 className="font-display text-lg font-extrabold text-slate-900">Hapus Item?</h3>
              <p className="text-xs text-slate-600">
                Item <strong>{deleteTarget.nama_produk}</strong> ({deleteTarget.kode_produk}) akan dihapus permanen dari katalog.
              </p>
            </div>
            <div className="grid grid-cols-2 gap-2.5 pt-1">
              <button
                type="button"
                onClick={() => setDeleteTarget(null)}
                className="py-2.5 rounded-xl border border-slate-200 text-xs font-bold text-slate-700 hover:bg-slate-50"
              >
                Batal
              </button>
              <button
                type="button"
                disabled={deleting}
                onClick={handleConfirmDelete}
                className="py-2.5 rounded-xl bg-rose-600 hover:bg-rose-700 disabled:opacity-50 text-white text-xs font-extrabold"
              >
                {deleting ? 'Menghapus...' : 'Ya, Hapus'}
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
