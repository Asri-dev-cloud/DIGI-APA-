import { useEffect, useMemo, useState } from 'react';
import { Link } from 'react-router-dom';
import { toast } from 'sonner';
import {
  Plus,
  Search,
  Pencil,
  Trash2,
  Scale,
  CheckCircle2,
  XCircle,
  X,
  Recycle,
} from 'lucide-react';
import { api, formatRupiah, getApiErrorMessage } from '../../lib/klienApi';
import { useAutoSync } from '../../hooks/useAutoSync';
import patternGinkgoHijau from '../../assets/pattern-ginkgo-hijau.jpg';
import FilterDropdown from '../../components/FilterDropdown';
import MobileScrollHint from '../../components/MobileScrollHint';

const KATEGORI_LIST = ['Semua', 'Plastik', 'Kertas', 'Logam', 'Kaca', 'Lain-lain'];

const KATEGORI_BADGE = {
  Plastik: 'bg-emerald-100 text-emerald-800',
  Kertas: 'bg-amber-100 text-amber-800',
  Logam: 'bg-sky-100 text-sky-800',
  Kaca: 'bg-cyan-100 text-cyan-800',
  'Lain-lain': 'bg-purple-100 text-purple-800',
};

const EMPTY_FORM = {
  kode: '',
  nama_item: '',
  kategori_utama: 'Plastik',
  satuan: 'kg',
  harga_warga: '0',
  harga_pengepul: '0',
  panduan_pilah: '',
  status_aktif: true,
};

export default function HalamanBsHarga() {
  const [items, setItems] = useState([]);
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

  const loadData = async ({ silent = false } = {}) => {
    if (!silent) setLoading(true);
    try {
      const res = await api.get('/bank-sampah/kategori');
      setItems(res.data?.data || []);
    } catch (err) {
      if (!silent) toast.error(getApiErrorMessage(err));
    } finally {
      if (!silent) setLoading(false);
    }
  };

  useEffect(() => {
    loadData();
  }, []);

  useAutoSync(() => loadData({ silent: true }), 15000);

  const filtered = useMemo(() => {
    const q = search.trim().toLowerCase();
    return items.filter((it) => {
      if (kategoriFilter !== 'Semua' && it.kategori_utama !== kategoriFilter) return false;
      if (statusFilter === 'AKTIF' && !it.status_aktif) return false;
      if (statusFilter === 'NONAKTIF' && it.status_aktif) return false;
      if (!q) return true;
      return (
        String(it.kode || '').toLowerCase().includes(q) ||
        String(it.nama_item || '').toLowerCase().includes(q)
      );
    });
  }, [items, kategoriFilter, statusFilter, search]);

  const stats = useMemo(() => {
    const total = items.length;
    const aktif = items.filter((it) => it.status_aktif).length;
    const nonaktif = total - aktif;
    return { total, aktif, nonaktif };
  }, [items]);

  const openCreate = () => {
    setEditId(null);
    setForm(EMPTY_FORM);
    setShowModal(true);
  };

  const openEdit = (it) => {
    setEditId(it.id);
    setForm({
      kode: it.kode || '',
      nama_item: it.nama_item || '',
      kategori_utama: it.kategori_utama || 'Plastik',
      satuan: it.satuan || 'kg',
      harga_warga: String(it.harga_warga ?? 0),
      harga_pengepul: String(it.harga_pengepul ?? 0),
      panduan_pilah: it.panduan_pilah || '',
      status_aktif: Boolean(it.status_aktif),
    });
    setShowModal(true);
  };

  const handleSave = async (e) => {
    e.preventDefault();
    if (saving) return;
    setSaving(true);
    try {
      const payload = {
        kode: form.kode.trim().toUpperCase(),
        nama_item: form.nama_item.trim(),
        kategori_utama: form.kategori_utama,
        satuan: form.satuan,
        harga_warga: Number(form.harga_warga || 0),
        harga_pengepul: Number(form.harga_pengepul || 0),
        panduan_pilah: form.panduan_pilah.trim(),
        status_aktif: Boolean(form.status_aktif),
      };
      if (editId) {
        await api.put(`/bank-sampah/kategori/${editId}`, payload);
        toast.success(`Item sampah ${payload.kode} diperbarui.`);
      } else {
        await api.post('/bank-sampah/kategori', payload);
        toast.success(`Item sampah ${payload.kode} ditambahkan.`);
      }
      setShowModal(false);
      loadData();
    } catch (err) {
      toast.error(getApiErrorMessage(err));
    } finally {
      setSaving(false);
    }
  };

  const handleToggleAktif = async (it) => {
    try {
      await api.put(`/bank-sampah/kategori/${it.id}`, { status_aktif: !it.status_aktif });
      toast.success(!it.status_aktif ? `${it.kode} diaktifkan.` : `${it.kode} dinonaktifkan.`);
      loadData();
    } catch (err) {
      toast.error(getApiErrorMessage(err));
    }
  };

  const handleConfirmDelete = async () => {
    if (!deleteTarget || deleting) return;
    setDeleting(true);
    try {
      await api.delete(`/bank-sampah/kategori/${deleteTarget.id}`);
      toast.success(`Item "${deleteTarget.nama_item}" dihapus.`);
      setDeleteTarget(null);
      loadData();
    } catch (err) {
      toast.error(getApiErrorMessage(err));
    } finally {
      setDeleting(false);
    }
  };

  const activeFilterCount = (kategoriFilter !== 'Semua' ? 1 : 0) + (statusFilter !== 'ALL' ? 1 : 0);
  const isB3 = String(form.kode || '').trim().toUpperCase() === 'B3-ELEKTRONIK';

  return (
    <div className="space-y-5">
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
              Master Kategori &amp; Harga Sampah
            </h1>
            <p className="text-xs sm:text-sm font-medium text-[#0F4C36]/85 max-w-2xl">
              Kelola daftar item sampah, harga warga &amp; Bank Sampah Bersinar, serta panduan pilah. Item aktif langsung tersedia di form Input Setoran Sampah.
            </p>
          </div>

          <div className="flex flex-wrap items-center gap-2.5 shrink-0">
            <Link
              to="/bank-sampah/setoran"
              className="inline-flex items-center gap-2 px-4 py-2.5 rounded-full bg-white/85 hover:bg-white text-[#0F4C36] text-xs font-extrabold shadow-xs transition-colors"
            >
              <Scale className="w-4 h-4 text-[#0F4C36]" />
              <span>Input Setoran Sampah</span>
            </Link>
            <button
              type="button"
              onClick={openCreate}
              className="inline-flex items-center gap-1.5 px-5 py-2.5 rounded-full bg-[#F06418] hover:bg-[#D9530D] text-white text-xs sm:text-sm font-extrabold shadow-md transition-colors"
            >
              <Plus className="w-4 h-4" />
              <span>Tambah Item Sampah</span>
            </button>
          </div>
        </div>
      </div>

      {/* Clean Open Stats Strip */}
      <div className="grid grid-cols-3 divide-x divide-[#D6DFC8] px-1">
        <div className="pr-3">
          <p className="text-[11px] sm:text-xs font-bold text-[#577364]">Total Kode</p>
          <p className="font-display text-lg sm:text-2xl font-extrabold text-[#0F4C36]">{stats.total}</p>
        </div>
        <div className="px-3 sm:px-5">
          <p className="text-[11px] sm:text-xs font-bold text-[#577364]">Aktif</p>
          <p className="font-display text-lg sm:text-2xl font-extrabold text-emerald-700">{stats.aktif}</p>
        </div>
        <div className="pl-3 sm:pl-5">
          <p className="text-[11px] sm:text-xs font-bold text-[#577364]">Nonaktif</p>
          <p className="font-display text-lg sm:text-2xl font-extrabold text-[#F06418]">{stats.nonaktif}</p>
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
              placeholder="Cari kode (P5, K1, JELANTAH...) atau nama item..."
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
                  Kategori Utama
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

              <div>
                <p className="text-[11px] font-bold uppercase tracking-wider text-pink-700 mb-1.5">
                  Status Item
                </p>
                <div className="flex flex-col gap-1.5">
                  {[
                    { id: 'ALL', label: 'Semua Status' },
                    { id: 'AKTIF', label: 'Aktif' },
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
              {statusFilter !== 'ALL' ? ` • ${statusFilter}` : ''}
            </span>
          </div>
        </div>
      </div>

      {/* Table */}
      <div className="bg-white rounded-2xl border border-[#E2E6D8] overflow-hidden shadow-xs">
        <MobileScrollHint />
        <div className="overflow-x-auto">
          <table className="w-full text-sm text-left">
            <thead className="bg-[#FAF7E8] text-[11px] font-extrabold uppercase tracking-wider text-[#436152] border-b border-[#E2E6D8] whitespace-nowrap">
              <tr>
                <th className="px-4 py-3.5">Kode</th>
                <th className="px-4 py-3.5">Nama Item &amp; Panduan</th>
                <th className="px-4 py-3.5">Kategori</th>
                <th className="px-4 py-3.5">Satuan</th>
                <th className="px-4 py-3.5 text-right">Harga Warga</th>
                <th className="px-4 py-3.5 text-right">Harga Bank Sampah Bersinar</th>
                <th className="px-4 py-3.5 text-center">Status</th>
                <th className="px-4 py-3.5 text-right">Aksi</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-[#F1F3EA]">
              {loading ? (
                <tr>
                  <td colSpan="8" className="px-4 py-10 text-center text-sm text-[#577364]">
                    Memuat master item sampah...
                  </td>
                </tr>
              ) : filtered.length === 0 ? (
                <tr>
                  <td colSpan="8" className="px-4 py-12 text-center space-y-2">
                    <Recycle className="w-9 h-9 text-[#96AA9E] mx-auto" />
                    <p className="text-sm font-semibold text-[#577364]">Belum ada item sampah yang cocok.</p>
                  </td>
                </tr>
              ) : (
                filtered.map((it) => (
                  <tr key={it.id} className="hover:bg-[#FAF7E8]/60 transition-colors">
                    <td className="px-4 py-3 whitespace-nowrap">
                      <span className="px-2 py-0.5 bg-[#FAF7E8] border border-[#E2E6D8] text-xs font-extrabold text-[#0F4C36]">
                        {it.kode}
                      </span>
                    </td>
                    <td className="px-4 py-3">
                      <p className="font-display font-extrabold text-[#0F4C36]">{it.nama_item}</p>
                      {it.panduan_pilah && <p className="text-xs text-[#577364]">{it.panduan_pilah}</p>}
                    </td>
                    <td className="px-4 py-3 whitespace-nowrap">
                      <span className={`inline-block whitespace-nowrap px-2.5 py-0.5 rounded-full text-[11px] font-bold ${KATEGORI_BADGE[it.kategori_utama] || 'bg-slate-100 text-slate-700'}`}>
                        {it.kategori_utama}
                      </span>
                    </td>
                    <td className="px-4 py-3 text-xs font-bold text-[#436152]">{it.satuan}</td>
                    <td className="px-4 py-3 text-right font-extrabold text-emerald-700">
                      {it.kode === 'B3-ELEKTRONIK' ? 'Donasi (Rp 0)' : formatRupiah(it.harga_warga)}
                    </td>
                    <td className="px-4 py-3 text-right font-semibold text-[#436152]">
                      {it.kode === 'B3-ELEKTRONIK' ? 'Rp 0' : formatRupiah(it.harga_pengepul)}
                    </td>
                    <td className="px-4 py-3 text-center">
                      <button
                        type="button"
                        onClick={() => handleToggleAktif(it)}
                        className={`inline-flex items-center gap-1 px-2.5 py-1 rounded-full text-[11px] font-bold transition-colors ${
                          it.status_aktif
                            ? 'bg-emerald-100 text-emerald-800 hover:bg-emerald-200'
                            : 'bg-slate-100 text-slate-600 hover:bg-slate-200'
                        }`}
                      >
                        {it.status_aktif ? (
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
                    </td>
                    <td className="px-4 py-3 text-right whitespace-nowrap">
                      <div className="inline-flex items-center gap-1.5">
                        <button
                          type="button"
                          onClick={() => openEdit(it)}
                          className="inline-flex items-center gap-1 px-3 py-1.5 bg-[#FAF7E8] hover:bg-[#EBF5D6] text-[#0F4C36] text-xs font-extrabold transition-colors"
                        >
                          <Pencil className="w-3.5 h-3.5" />
                          <span>Edit</span>
                        </button>
                        <button
                          type="button"
                          onClick={() => setDeleteTarget(it)}
                          className="inline-flex items-center gap-1 px-3 py-1.5 bg-rose-50 hover:bg-rose-100 text-rose-700 text-xs font-extrabold transition-colors"
                        >
                          <Trash2 className="w-3.5 h-3.5" />
                          <span>Hapus</span>
                        </button>
                      </div>
                    </td>
                  </tr>
                ))
              )}
            </tbody>
          </table>
        </div>
      </div>

      {/* Modal Create / Edit */}
      {showModal && (
        <div className="fixed inset-0 z-50 bg-slate-900/50 backdrop-blur-xs flex items-center justify-center p-4">
          <form
            onSubmit={handleSave}
            className="bg-white rounded-3xl max-w-md w-full p-6 space-y-4 shadow-2xl border border-[#E2E6D8]"
          >
            <div className="flex items-center justify-between">
              <h2 className="font-display text-lg font-extrabold text-[#0F4C36]">
                {editId ? `Edit Item: ${form.kode}` : 'Tambah Item Sampah'}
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
                <label className="block text-xs font-bold text-[#0F4C36] mb-1">Kode Sampah</label>
                <input
                  type="text"
                  required
                  disabled={Boolean(editId)}
                  value={form.kode}
                  onChange={(e) => setForm({ ...form, kode: e.target.value.toUpperCase() })}
                  placeholder="Contoh: P10"
                  className="w-full px-3 py-2 rounded-xl border border-[#D6DFC8] text-sm disabled:bg-slate-100 focus:outline-none focus:border-[#0F4C36]"
                />
              </div>
              <div>
                <label className="block text-xs font-bold text-[#0F4C36] mb-1">Kategori Utama</label>
                <select
                  value={form.kategori_utama}
                  onChange={(e) => setForm({ ...form, kategori_utama: e.target.value })}
                  className="w-full px-3 py-2 rounded-xl border border-[#D6DFC8] text-sm bg-white focus:outline-none focus:border-[#0F4C36]"
                >
                  <option value="Plastik">Plastik</option>
                  <option value="Kertas">Kertas</option>
                  <option value="Logam">Logam</option>
                  <option value="Kaca">Kaca</option>
                  <option value="Lain-lain">Lain-lain</option>
                </select>
              </div>
            </div>

            <div className="grid grid-cols-3 gap-3">
              <div className="col-span-2">
                <label className="block text-xs font-bold text-[#0F4C36] mb-1">Nama Item Sampah</label>
                <input
                  type="text"
                  required
                  value={form.nama_item}
                  onChange={(e) => setForm({ ...form, nama_item: e.target.value })}
                  placeholder="Contoh: Botol PET Bening"
                  className="w-full px-3 py-2 rounded-xl border border-[#D6DFC8] text-sm focus:outline-none focus:border-[#0F4C36]"
                />
              </div>
              <div>
                <label className="block text-xs font-bold text-[#0F4C36] mb-1">Satuan</label>
                <select
                  value={form.satuan}
                  onChange={(e) => setForm({ ...form, satuan: e.target.value })}
                  className="w-full px-3 py-2 rounded-xl border border-[#D6DFC8] text-sm bg-white focus:outline-none focus:border-[#0F4C36]"
                >
                  <option value="kg">kg</option>
                  <option value="liter">liter</option>
                  <option value="pcs">pcs</option>
                </select>
              </div>
            </div>

            {isB3 ? (
              <div className="p-3 rounded-xl bg-amber-50 border border-amber-200 text-xs text-amber-800 font-semibold">
                Kode B3-ELEKTRONIK terkunci sebagai Donasi (Rp 0).
              </div>
            ) : (
              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block text-xs font-bold text-[#0F4C36] mb-1">Harga Warga (Rp)</label>
                  <input
                    type="number"
                    required
                    min="0"
                    value={form.harga_warga}
                    onChange={(e) => setForm({ ...form, harga_warga: e.target.value })}
                    className="w-full px-3 py-2 rounded-xl border border-[#D6DFC8] text-sm focus:outline-none focus:border-[#0F4C36]"
                  />
                </div>
                <div>
                  <label className="block text-xs font-bold text-[#0F4C36] mb-1">Harga Bank Sampah Bersinar (Rp)</label>
                  <input
                    type="number"
                    required
                    min="0"
                    value={form.harga_pengepul}
                    onChange={(e) => setForm({ ...form, harga_pengepul: e.target.value })}
                    className="w-full px-3 py-2 rounded-xl border border-[#D6DFC8] text-sm focus:outline-none focus:border-[#0F4C36]"
                  />
                </div>
              </div>
            )}

            <div>
              <label className="block text-xs font-bold text-[#0F4C36] mb-1">
                Panduan Pilah <span className="font-normal text-[#577364]">(Opsional)</span>
              </label>
              <input
                type="text"
                value={form.panduan_pilah}
                onChange={(e) => setForm({ ...form, panduan_pilah: e.target.value })}
                placeholder="Contoh: Lepas label & tutup botol"
                className="w-full px-3 py-2 rounded-xl border border-[#D6DFC8] text-sm focus:outline-none focus:border-[#0F4C36]"
              />
            </div>

            <label className="flex items-center gap-2.5 text-sm font-semibold text-[#0F4C36] bg-[#FAF7E8] px-3.5 py-2.5 rounded-xl border border-[#E2E6D8] cursor-pointer">
              <input
                type="checkbox"
                checked={form.status_aktif}
                onChange={(e) => setForm({ ...form, status_aktif: e.target.checked })}
              />
              <span>Item Aktif di Input Setoran</span>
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
              <h3 className="font-display text-lg font-extrabold text-slate-900">Hapus Item Sampah?</h3>
              <p className="text-xs text-slate-600">
                Item <strong>{deleteTarget.nama_item}</strong> ({deleteTarget.kode}) akan dihapus permanen.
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
