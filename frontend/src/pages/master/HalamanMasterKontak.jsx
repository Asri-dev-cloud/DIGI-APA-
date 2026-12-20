import { useEffect, useMemo, useState } from 'react';
import { toast } from 'sonner';
import { Plus, Pencil, Trash2, Search, Contact, X, MessageCircle } from 'lucide-react';
import { api, getApiErrorMessage } from '../../lib/klienApi';
import { buildWhatsAppUrl, isMobileDevice } from '../../lib/whatsapp';
import patternGinkgoHijau from '../../assets/pattern-ginkgo-hijau.jpg';
import FilterDropdown from '../../components/FilterDropdown';
import MobileScrollHint from '../../components/MobileScrollHint';

function buildWaUrl(noHp, nama) {
  const text = [
    `Halo Bapak/Ibu *${nama || 'Sahabat Bumi Hade'}* 👋`,
    ``,
    `Salam hangat dari pengurus *SakuBumi RW 11* 🌱`,
    `Ada informasi yang ingin kami sampaikan. Terima kasih! 🙏😊`,
  ].join('\n');
  return buildWhatsAppUrl(noHp, text);
}

const TIPE_LIST = ['WARGA', 'PEMBELI_LUAR', 'SUPPLIER', 'PENGEPUL_SAMPAH', 'LAINNYA'];

const TIPE_BADGE = {
  WARGA: 'bg-emerald-100 text-emerald-800',
  PEMBELI_LUAR: 'bg-sky-100 text-sky-800',
  SUPPLIER: 'bg-amber-100 text-amber-800',
  PENGEPUL_SAMPAH: 'bg-purple-100 text-purple-800',
  LAINNYA: 'bg-slate-100 text-slate-700',
};

export default function HalamanMasterKontak() {
  const [kontak, setKontak] = useState([]);
  const [loading, setLoading] = useState(true);
  const [tipeFilter, setTipeFilter] = useState('');
  const [search, setSearch] = useState('');

  const [showModal, setShowModal] = useState(false);
  const [editId, setEditId] = useState(null);
  const [form, setForm] = useState({ tipe_kontak: 'PEMBELI_LUAR', nama: '', no_hp: '', alamat: '', catatan: '' });
  const [saving, setSaving] = useState(false);

  const [deleteTarget, setDeleteTarget] = useState(null);
  const [deleting, setDeleting] = useState(false);

  const loadData = async () => {
    setLoading(true);
    try {
      const res = await api.get('/kontak');
      setKontak(res.data?.data || []);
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
        await api.put(`/kontak/${editId}`, form);
        toast.success('Kontak diperbarui.');
      } else {
        await api.post('/kontak', form);
        toast.success('Kontak ditambahkan.');
      }
      setShowModal(false);
      loadData();
    } catch (err) {
      toast.error(getApiErrorMessage(err));
    } finally {
      setSaving(false);
    }
  };

  const handleConfirmDelete = async () => {
    if (!deleteTarget || deleting) return;
    setDeleting(true);
    try {
      await api.delete(`/kontak/${deleteTarget.id}`);
      toast.success(`Kontak "${deleteTarget.nama}" dihapus.`);
      setDeleteTarget(null);
      loadData();
    } catch (err) {
      toast.error(getApiErrorMessage(err));
    } finally {
      setDeleting(false);
    }
  };

  const filtered = useMemo(() => {
    const q = search.trim().toLowerCase();
    return kontak.filter((k) => {
      if (tipeFilter && k.tipe_kontak !== tipeFilter) return false;
      if (!q) return true;
      return (
        String(k.nama || '').toLowerCase().includes(q) ||
        String(k.no_hp || '').toLowerCase().includes(q) ||
        String(k.alamat || '').toLowerCase().includes(q)
      );
    });
  }, [kontak, tipeFilter, search]);

  const stats = useMemo(() => {
    const total = kontak.length;
    const pengepul = kontak.filter((k) => k.tipe_kontak === 'PENGEPUL_SAMPAH').length;
    const pembeliSupplier = kontak.filter(
      (k) => k.tipe_kontak === 'PEMBELI_LUAR' || k.tipe_kontak === 'SUPPLIER'
    ).length;
    return { total, pengepul, pembeliSupplier };
  }, [kontak]);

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
              Data Kontak Relasi Keuangan
            </h1>
            <p className="text-xs sm:text-sm font-medium text-[#0F4C36]/85 max-w-2xl">
              Kelola kontak warga, pembeli luar, supplier bibit/pakan, dan Bank Sampah Bersinar dalam satu tempat.
            </p>
          </div>

          <button
            type="button"
            onClick={() => {
              setEditId(null);
              setForm({ tipe_kontak: 'PEMBELI_LUAR', nama: '', no_hp: '', alamat: '', catatan: '' });
              setShowModal(true);
            }}
            className="inline-flex items-center gap-1.5 px-5 py-2.5 rounded-full bg-[#F06418] hover:bg-[#D9530D] text-white text-xs sm:text-sm font-extrabold shadow-md transition-colors self-start lg:self-auto"
          >
            <Plus className="w-4 h-4" />
            <span>Tambah Kontak</span>
          </button>
        </div>
      </div>

      {/* Clean Open Stats Strip */}
      <div className="grid grid-cols-3 divide-x divide-[#D6DFC8] px-1">
        <div className="pr-3">
          <p className="text-[11px] sm:text-xs font-bold text-[#577364]">Total Kontak</p>
          <p className="font-display text-lg sm:text-2xl font-extrabold text-[#0F4C36]">{stats.total}</p>
        </div>
        <div className="px-3 sm:px-5">
          <p className="text-[11px] sm:text-xs font-bold text-[#577364]">Bank Sampah Bersinar</p>
          <p className="font-display text-lg sm:text-2xl font-extrabold text-emerald-700">{stats.pengepul}</p>
        </div>
        <div className="pl-3 sm:pl-5">
          <p className="text-[11px] sm:text-xs font-bold text-[#577364]">Pembeli / Supplier</p>
          <p className="font-display text-lg sm:text-2xl font-extrabold text-[#F06418]">{stats.pembeliSupplier}</p>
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
              placeholder="Cari nama kontak, nomor HP, atau alamat..."
              className="w-full pl-10 pr-4 py-2.5 rounded-full bg-[#FAF7E8] border border-[#D6DFC8] text-sm text-[#0F4C36] focus:outline-none focus:border-[#0F4C36]"
            />
          </div>

          <div className="flex items-center gap-2.5">
            <FilterDropdown
              label="Filter"
              activeCount={tipeFilter ? 1 : 0}
              align="right"
              onReset={() => setTipeFilter('')}
            >
              <div>
                <p className="text-[11px] font-bold uppercase tracking-wider text-pink-700 mb-1.5">
                  Tipe Kontak
                </p>
                <div className="flex flex-col gap-1.5">
                  {['', ...TIPE_LIST].map((t) => (
                    <button
                      key={t || 'ALL'}
                      type="button"
                      onClick={() => setTipeFilter(t)}
                      className={`w-full text-left px-3.5 py-2 rounded-xl text-xs font-bold transition-all ${
                        tipeFilter === t
                          ? 'bg-gradient-to-r from-pink-500 via-rose-500 to-pink-600 text-white shadow-sm'
                          : 'bg-gradient-to-r from-pink-50 to-rose-50 text-pink-900 border border-pink-200 hover:from-pink-100 hover:to-rose-100'
                      }`}
                    >
                      {t || 'Semua Tipe'}
                    </button>
                  ))}
                </div>
              </div>
            </FilterDropdown>
            <span className="text-xs font-semibold text-[#577364]">
              {tipeFilter || 'Semua Tipe'}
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
                <th className="px-4 py-3.5">Tipe</th>
                <th className="px-4 py-3.5">Nama</th>
                <th className="px-4 py-3.5">No. HP</th>
                <th className="px-4 py-3.5">Alamat &amp; Catatan</th>
                <th className="px-4 py-3.5 text-right">Aksi</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-[#F1F3EA]">
              {loading ? (
                <tr>
                  <td colSpan="5" className="px-4 py-10 text-center text-sm text-[#577364]">
                    Memuat data kontak...
                  </td>
                </tr>
              ) : filtered.length === 0 ? (
                <tr>
                  <td colSpan="5" className="px-4 py-12 text-center space-y-2">
                    <Contact className="w-9 h-9 text-[#96AA9E] mx-auto" />
                    <p className="text-sm font-semibold text-[#577364]">Belum ada kontak yang cocok.</p>
                  </td>
                </tr>
              ) : (
                filtered.map((k) => (
                  <tr key={k.id} className="hover:bg-[#FAF7E8]/60 transition-colors">
                    <td className="px-4 py-3.5 whitespace-nowrap">
                      <span className={`px-2.5 py-0.5 rounded-full text-[11px] font-bold ${TIPE_BADGE[k.tipe_kontak] || TIPE_BADGE.LAINNYA}`}>
                        {k.tipe_kontak}
                      </span>
                    </td>
                    <td className="px-4 py-3.5 font-display font-extrabold text-[#0F4C36]">{k.nama}</td>
                    <td className="px-4 py-3.5 text-xs text-[#577364] whitespace-nowrap">
                      {k.no_hp ? (
                        <div className="flex items-center gap-2">
                          <span className="font-semibold text-[#0F4C36]">{k.no_hp}</span>
                          <a
                            href={buildWaUrl(k.no_hp, k.nama)}
                            target={isMobileDevice() ? undefined : '_blank'}
                            rel={isMobileDevice() ? undefined : 'noopener noreferrer'}
                            className="inline-flex items-center gap-1 px-2.5 py-1 rounded-full bg-emerald-600 hover:bg-emerald-700 text-white text-[11px] font-extrabold shadow-2xs transition-colors"
                          >
                            <MessageCircle className="w-3 h-3" />
                            <span>Chat WA</span>
                          </a>
                        </div>
                      ) : (
                        '-'
                      )}
                    </td>
                    <td className="px-4 py-3.5 text-xs text-[#577364]">
                      <p>{k.alamat || '-'}</p>
                      {k.catatan && <p className="text-[#789284]">{k.catatan}</p>}
                    </td>
                    <td className="px-4 py-3.5 text-right whitespace-nowrap">
                      <div className="inline-flex items-center gap-1.5">
                        <button
                          type="button"
                          onClick={() => {
                            setEditId(k.id);
                            setForm({
                              tipe_kontak: k.tipe_kontak,
                              nama: k.nama,
                              no_hp: k.no_hp || '',
                              alamat: k.alamat || '',
                              catatan: k.catatan || '',
                            });
                            setShowModal(true);
                          }}
                          className="inline-flex items-center gap-1 px-3 py-1.5 bg-[#FAF7E8] hover:bg-[#EBF5D6] text-[#0F4C36] text-xs font-extrabold transition-colors"
                        >
                          <Pencil className="w-3.5 h-3.5" />
                          <span>Edit</span>
                        </button>
                        <button
                          type="button"
                          onClick={() => setDeleteTarget(k)}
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
          <form onSubmit={handleSubmit} className="bg-white rounded-3xl max-w-md w-full p-6 space-y-4 shadow-2xl border border-[#E2E6D8]">
            <div className="flex items-center justify-between">
              <h2 className="font-display text-lg font-extrabold text-[#0F4C36]">
                {editId ? 'Edit Kontak' : 'Tambah Kontak'}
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
              <label className="block text-xs font-bold text-[#0F4C36] mb-1">Tipe Kontak</label>
              <select
                value={form.tipe_kontak}
                onChange={(e) => setForm({ ...form, tipe_kontak: e.target.value })}
                className="w-full px-3.5 py-2.5 rounded-xl border border-[#D6DFC8] text-sm font-bold bg-white focus:outline-none focus:border-[#0F4C36]"
              >
                {TIPE_LIST.map((t) => (
                  <option key={t} value={t}>
                    {t}
                  </option>
                ))}
              </select>
            </div>

            <div>
              <label className="block text-xs font-bold text-[#0F4C36] mb-1">Nama</label>
              <input
                type="text"
                required
                value={form.nama}
                onChange={(e) => setForm({ ...form, nama: e.target.value })}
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

            <div>
              <label className="block text-xs font-bold text-[#0F4C36] mb-1">Alamat</label>
              <input
                type="text"
                value={form.alamat}
                onChange={(e) => setForm({ ...form, alamat: e.target.value })}
                className="w-full px-3.5 py-2.5 rounded-xl border border-[#D6DFC8] text-sm focus:outline-none focus:border-[#0F4C36]"
              />
            </div>

            <div>
              <label className="block text-xs font-bold text-[#0F4C36] mb-1">Catatan</label>
              <input
                type="text"
                value={form.catatan}
                onChange={(e) => setForm({ ...form, catatan: e.target.value })}
                className="w-full px-3.5 py-2.5 rounded-xl border border-[#D6DFC8] text-sm focus:outline-none focus:border-[#0F4C36]"
              />
            </div>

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

      {/* Modal Konfirmasi Hapus */}
      {deleteTarget && (
        <div className="fixed inset-0 z-50 bg-slate-900/50 backdrop-blur-xs flex items-center justify-center p-4">
          <div className="bg-white rounded-3xl max-w-sm w-full p-6 space-y-4 shadow-2xl border border-rose-100">
            <div className="w-12 h-12 rounded-2xl bg-rose-100 text-rose-600 flex items-center justify-center mx-auto">
              <Trash2 className="w-6 h-6" />
            </div>
            <div className="text-center space-y-1">
              <h3 className="font-display text-lg font-extrabold text-slate-900">Hapus Kontak?</h3>
              <p className="text-xs text-slate-600">
                Kontak <strong>{deleteTarget.nama}</strong> ({deleteTarget.tipe_kontak}) akan dihapus.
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
