import { useEffect, useMemo, useState } from 'react';
import { toast } from 'sonner';
import { Plus, Pencil, Search, Users, CheckCircle2, XCircle, X } from 'lucide-react';
import { api, formatRupiah, getApiErrorMessage } from '../../lib/klienApi';
import patternGinkgoHijau from '../../assets/pattern-ginkgo-hijau.jpg';
import FilterDropdown from '../../components/FilterDropdown';
import MobileScrollHint from '../../components/MobileScrollHint';

export default function HalamanMasterWarga() {
  const [warga, setWarga] = useState([]);
  const [loading, setLoading] = useState(true);
  const [search, setSearch] = useState('');
  const [statusFilter, setStatusFilter] = useState('ALL'); // ALL | AKTIF | NONAKTIF
  const [showModal, setShowModal] = useState(false);
  const [editId, setEditId] = useState(null);
  const [form, setForm] = useState({ kode_warga: '', nama_warga: '', alamat_blok: '', no_hp: '', status_aktif: true });
  const [saving, setSaving] = useState(false);

  const loadData = async () => {
    setLoading(true);
    try {
      const res = await api.get('/warga');
      setWarga(res.data?.data || []);
    } catch (err) {
      toast.error(getApiErrorMessage(err));
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadData();
  }, []);

  const handleSubmit = async (e) => {
    e.preventDefault();
    if (saving) return;
    setSaving(true);
    try {
      if (editId) {
        await api.put(`/warga/${editId}`, form);
        toast.success('Data warga diperbarui.');
      } else {
        await api.post('/warga', form);
        toast.success('Warga baru berhasil ditambahkan (beserta kontak otomatis).');
      }
      setShowModal(false);
      loadData();
    } catch (err) {
      toast.error(getApiErrorMessage(err));
    } finally {
      setSaving(false);
    }
  };

  const filtered = useMemo(() => {
    const q = search.trim().toLowerCase();
    return warga.filter((w) => {
      if (statusFilter === 'AKTIF' && !w.status_aktif) return false;
      if (statusFilter === 'NONAKTIF' && w.status_aktif) return false;
      if (!q) return true;
      return (
        String(w.kode_warga || '').toLowerCase().includes(q) ||
        String(w.nama_warga || '').toLowerCase().includes(q) ||
        String(w.alamat_blok || '').toLowerCase().includes(q)
      );
    });
  }, [warga, search, statusFilter]);

  const stats = useMemo(() => {
    const total = warga.length;
    const aktif = warga.filter((w) => w.status_aktif).length;
    const totalSaldo = warga.reduce((s, w) => s + Number(w.saldo_bank_sampah || 0), 0);
    return { total, aktif, totalSaldo };
  }, [warga]);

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
              Data Warga Bumi Hade
            </h1>
            <p className="text-xs sm:text-sm font-medium text-[#0F4C36]/85 max-w-2xl">
              Kelola daftar warga RW 11 beserta saldo tabungan Bank Sampah masing-masing.
            </p>
          </div>

          <button
            type="button"
            onClick={() => {
              setEditId(null);
              setForm({ kode_warga: '', nama_warga: '', alamat_blok: '', no_hp: '', status_aktif: true });
              setShowModal(true);
            }}
            className="inline-flex items-center gap-1.5 px-5 py-2.5 rounded-full bg-[#F06418] hover:bg-[#D9530D] text-white text-xs sm:text-sm font-extrabold shadow-md transition-colors self-start lg:self-auto"
          >
            <Plus className="w-4 h-4" />
            <span>Tambah Warga</span>
          </button>
        </div>
      </div>

      {/* Clean Open Stats Strip */}
      <div className="grid grid-cols-3 divide-x divide-[#D6DFC8] px-1">
        <div className="pr-3">
          <p className="text-[11px] sm:text-xs font-bold text-[#577364]">Total Warga</p>
          <p className="font-display text-lg sm:text-2xl font-extrabold text-[#0F4C36]">{stats.total}</p>
        </div>
        <div className="px-3 sm:px-5">
          <p className="text-[11px] sm:text-xs font-bold text-[#577364]">Warga Aktif</p>
          <p className="font-display text-lg sm:text-2xl font-extrabold text-emerald-700">{stats.aktif}</p>
        </div>
        <div className="pl-3 sm:pl-5">
          <p className="text-[11px] sm:text-xs font-bold text-[#577364]">Total Tabungan</p>
          <p className="font-display text-base sm:text-2xl font-extrabold text-[#F06418]">{formatRupiah(stats.totalSaldo)}</p>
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
              placeholder="Cari kode warga (BH-001), nama, atau blok..."
              className="w-full pl-10 pr-4 py-2.5 rounded-full bg-[#FAF7E8] border border-[#D6DFC8] text-sm text-[#0F4C36] focus:outline-none focus:border-[#0F4C36]"
            />
          </div>

          <div className="flex items-center gap-2.5">
            <FilterDropdown
              label="Filter"
              activeCount={statusFilter !== 'ALL' ? 1 : 0}
              align="right"
              onReset={() => setStatusFilter('ALL')}
            >
              <div>
                <p className="text-[11px] font-bold uppercase tracking-wider text-pink-700 mb-1.5">
                  Status Warga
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
              {statusFilter === 'ALL' ? 'Semua Status' : statusFilter === 'AKTIF' ? 'Aktif' : 'Nonaktif'}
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
                <th className="px-4 py-3.5">Nama Warga</th>
                <th className="px-4 py-3.5">Alamat / Blok</th>
                <th className="px-4 py-3.5">No. HP</th>
                <th className="px-4 py-3.5 text-right">Saldo Bank Sampah</th>
                <th className="px-4 py-3.5 text-center">Status</th>
                <th className="px-4 py-3.5 text-right">Aksi</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-[#F1F3EA]">
              {loading ? (
                <tr>
                  <td colSpan="7" className="px-4 py-10 text-center text-sm text-[#577364]">
                    Memuat data warga...
                  </td>
                </tr>
              ) : filtered.length === 0 ? (
                <tr>
                  <td colSpan="7" className="px-4 py-12 text-center space-y-2">
                    <Users className="w-9 h-9 text-[#96AA9E] mx-auto" />
                    <p className="text-sm font-semibold text-[#577364]">Belum ada data warga yang cocok.</p>
                  </td>
                </tr>
              ) : (
                filtered.map((w) => (
                  <tr key={w.id} className="hover:bg-[#FAF7E8]/60 transition-colors">
                    <td className="px-4 py-3.5 whitespace-nowrap">
                      <span className="px-2 py-0.5 bg-[#FAF7E8] border border-[#D6DFC8] text-xs font-extrabold text-[#0F4C36]">
                        {w.kode_warga}
                      </span>
                    </td>
                    <td className="px-4 py-3.5 font-display font-extrabold text-[#0F4C36]">{w.nama_warga}</td>
                    <td className="px-4 py-3.5 text-xs text-[#577364]">{w.alamat_blok || '-'}</td>
                    <td className="px-4 py-3.5 text-xs text-[#577364]">{w.no_hp || '-'}</td>
                    <td className="px-4 py-3.5 text-right font-extrabold text-emerald-700">
                      {formatRupiah(w.saldo_bank_sampah)}
                    </td>
                    <td className="px-4 py-3.5 text-center">
                      <span
                        className={`inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full text-[11px] font-bold ${
                          w.status_aktif ? 'bg-emerald-100 text-emerald-800' : 'bg-slate-100 text-slate-500'
                        }`}
                      >
                        {w.status_aktif ? <CheckCircle2 className="w-3 h-3" /> : <XCircle className="w-3 h-3" />}
                        <span>{w.status_aktif ? 'Aktif' : 'Nonaktif'}</span>
                      </span>
                    </td>
                    <td className="px-4 py-3.5 text-right">
                      <button
                        type="button"
                        onClick={() => {
                          setEditId(w.id);
                          setForm({
                            kode_warga: w.kode_warga,
                            nama_warga: w.nama_warga,
                            alamat_blok: w.alamat_blok || '',
                            no_hp: w.no_hp || '',
                            status_aktif: w.status_aktif,
                          });
                          setShowModal(true);
                        }}
                        className="inline-flex items-center gap-1 px-3 py-1.5 bg-[#FAF7E8] hover:bg-[#EBF5D6] text-[#0F4C36] text-xs font-extrabold transition-colors"
                      >
                        <Pencil className="w-3.5 h-3.5" />
                        <span>Edit</span>
                      </button>
                    </td>
                  </tr>
                ))
              )}
            </tbody>
          </table>
        </div>
      </div>

      {/* Modal */}
      {showModal && (
        <div className="fixed inset-0 z-50 bg-slate-900/50 backdrop-blur-xs flex items-center justify-center p-4">
          <form onSubmit={handleSubmit} className="bg-white rounded-3xl max-w-md w-full p-6 space-y-4 shadow-2xl border border-[#E2E6D8]">
            <div className="flex items-center justify-between">
              <h2 className="font-display text-lg font-extrabold text-[#0F4C36]">
                {editId ? 'Edit Data Warga' : 'Tambah Warga Baru'}
              </h2>
              <button
                type="button"
                onClick={() => setShowModal(false)}
                className="p-1.5 rounded-full text-slate-400 hover:bg-slate-100 hover:text-slate-700"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            <div>
              <label className="block text-xs font-bold text-[#0F4C36] mb-1">Kode Warga</label>
              <input
                type="text"
                value={form.kode_warga}
                onChange={(e) => setForm({ ...form, kode_warga: e.target.value.toUpperCase() })}
                placeholder="Kosongkan untuk otomatis (BH-XXX)"
                className="w-full px-3.5 py-2.5 rounded-xl border border-[#D6DFC8] text-sm focus:outline-none focus:border-[#0F4C36]"
              />
            </div>

            <div>
              <label className="block text-xs font-bold text-[#0F4C36] mb-1">Nama Warga</label>
              <input
                type="text"
                required
                value={form.nama_warga}
                onChange={(e) => setForm({ ...form, nama_warga: e.target.value })}
                className="w-full px-3.5 py-2.5 rounded-xl border border-[#D6DFC8] text-sm focus:outline-none focus:border-[#0F4C36]"
              />
            </div>

            <div className="grid grid-cols-2 gap-3">
              <div>
                <label className="block text-xs font-bold text-[#0F4C36] mb-1">Alamat / Blok</label>
                <input
                  type="text"
                  value={form.alamat_blok}
                  onChange={(e) => setForm({ ...form, alamat_blok: e.target.value })}
                  className="w-full px-3.5 py-2.5 rounded-xl border border-[#D6DFC8] text-sm focus:outline-none focus:border-[#0F4C36]"
                />
              </div>
              <div>
                <label className="block text-xs font-bold text-[#0F4C36] mb-1">No. HP</label>
                <input
                  type="text"
                  value={form.no_hp}
                  onChange={(e) => setForm({ ...form, no_hp: e.target.value })}
                  className="w-full px-3.5 py-2.5 rounded-xl border border-[#D6DFC8] text-sm focus:outline-none focus:border-[#0F4C36]"
                />
              </div>
            </div>

            <label className="flex items-center gap-2.5 text-sm font-semibold text-[#0F4C36] bg-[#FAF7E8] px-3.5 py-2.5 rounded-xl border border-[#E2E6D8] cursor-pointer">
              <input
                type="checkbox"
                checked={form.status_aktif}
                onChange={(e) => setForm({ ...form, status_aktif: e.target.checked })}
              />
              <span>Status Warga Aktif</span>
            </label>

            <div className="flex justify-end gap-2 pt-2">
              <button
                type="button"
                onClick={() => setShowModal(false)}
                className="px-4 py-2.5 rounded-xl border border-[#D6DFC8] text-sm font-bold text-[#436152]"
              >
                Batal
              </button>
              <button
                type="submit"
                disabled={saving}
                className="px-5 py-2.5 rounded-xl bg-[#0F4C36] hover:bg-[#146346] disabled:opacity-50 text-white text-sm font-extrabold"
              >
                {saving ? 'Menyimpan...' : 'Simpan'}
              </button>
            </div>
          </form>
        </div>
      )}
    </div>
  );
}
