import { useEffect, useState, useCallback, useMemo } from 'react';
import { useNavigate } from 'react-router-dom';
import { motion } from 'framer-motion';
import {
  Wallet,
  Plus,
  ArrowLeftRight,
  Trash2,
  Landmark,
  Banknote,
  Smartphone,
  Loader2,
  ArrowRight,
  Pencil,
  BookOpen,
} from 'lucide-react';
import { toast } from 'sonner';
import AppShell from '../components/KerangkaAplikasi';
import {
  Card,
  Button,
  Badge,
  Modal,
  ActionMenu,
  InfoTooltip,
  EmptyState,
} from '../components/ui/indeks';
import { api, DATA_CHANGED_EVENT, formatIDR, getApiErrorMessage } from '../lib/klienApi';
import { useAuth } from '../context/KonteksAutentikasi';

const TYPE_META = {
  cash: { label: 'Kas Tunai', icon: Banknote, tone: 'emerald' },
  bank: { label: 'Rekening Bank', icon: Landmark, tone: 'blue' },
  ewallet: { label: 'E-Wallet / QRIS', icon: Smartphone, tone: 'orange' },
};

const FILTER_TABS = [
  { key: '', label: 'Semua' },
  { key: 'cash', label: 'Kas Tunai' },
  { key: 'bank', label: 'Bank' },
  { key: 'ewallet', label: 'E-Wallet' },
];

export default function WalletsPage() {
  const { isOwner } = useAuth();
  const navigate = useNavigate();

  const [wallets, setWallets] = useState([]);
  const [totalBalance, setTotalBalance] = useState(0);
  const [loading, setLoading] = useState(true);
  const [submitting, setSubmitting] = useState(false);
  const [filterType, setFilterType] = useState('');

  // Create / Edit Wallet Modal
  const [walletModalOpen, setWalletModalOpen] = useState(false);
  const [editingWallet, setEditingWallet] = useState(null);
  const [walletName, setWalletName] = useState('');
  const [walletType, setWalletType] = useState('bank');
  const [walletBalance, setWalletBalance] = useState('0');

  // Transfer Modal
  const [transferModalOpen, setTransferModalOpen] = useState(false);
  const [fromId, setFromId] = useState('');
  const [toId, setToId] = useState('');
  const [transferAmount, setTransferAmount] = useState('');
  const [transferDesc, setTransferDesc] = useState('');

  const loadWallets = useCallback(async () => {
    setLoading(true);
    try {
      const { data } = await api.get('/wallets');
      const list = data.wallets || [];
      setWallets(list);
      setTotalBalance(data.totalBalance || 0);
      if (list.length >= 2) {
        setFromId((prev) =>
          prev && list.some((w) => String(w.id) === String(prev)) ? prev : String(list[0].id)
        );
        setToId((prev) =>
          prev && list.some((w) => String(w.id) === String(prev)) ? prev : String(list[1].id)
        );
      } else {
        setFromId('');
        setToId('');
      }
    } catch (error) {
      toast.error(getApiErrorMessage(error, 'Gagal memuat dompet.'));
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    loadWallets();
  }, [loadWallets]);

  useEffect(() => {
    const handleSync = () => loadWallets();
    const handleVisibility = () => {
      if (document.visibilityState === 'visible') loadWallets();
    };
    window.addEventListener(DATA_CHANGED_EVENT, handleSync);
    document.addEventListener('visibilitychange', handleVisibility);
    return () => {
      window.removeEventListener(DATA_CHANGED_EVENT, handleSync);
      document.removeEventListener('visibilitychange', handleVisibility);
    };
  }, [loadWallets]);

  const openCreateModal = () => {
    setEditingWallet(null);
    setWalletName('');
    setWalletType('bank');
    setWalletBalance('0');
    setWalletModalOpen(true);
  };

  const openEditModal = (w) => {
    setEditingWallet(w);
    setWalletName(w.name);
    setWalletType(w.type);
    setWalletBalance(String(w.balance));
    setWalletModalOpen(true);
  };

  const handleSaveWallet = async (e) => {
    e.preventDefault();
    if (submitting) return;
    setSubmitting(true);
    try {
      if (editingWallet) {
        const { data } = await api.put(`/wallets/${editingWallet.id}`, {
          name: walletName,
          type: walletType,
        });
        toast.success(data.message);
      } else {
        const { data } = await api.post('/wallets', {
          name: walletName,
          type: walletType,
          balance: Number(walletBalance || 0),
        });
        toast.success(data.message);
      }
      setWalletModalOpen(false);
      loadWallets();
    } catch (error) {
      toast.error(getApiErrorMessage(error));
    } finally {
      setSubmitting(false);
    }
  };

  const handleDeleteWallet = async (id) => {
    try {
      const { data } = await api.delete(`/wallets/${id}`);
      toast.success(data.message);
      loadWallets();
    } catch (error) {
      toast.error(getApiErrorMessage(error));
    }
  };

  const handleTransfer = async (e) => {
    e.preventDefault();
    if (submitting) return;
    setSubmitting(true);
    try {
      const { data } = await api.post('/wallets/transfer', {
        fromWalletId: Number(fromId),
        toWalletId: Number(toId),
        amount: Number(transferAmount),
        description: transferDesc,
      });
      toast.success(data.message);
      setTransferAmount('');
      setTransferDesc('');
      setTransferModalOpen(false);
      loadWallets();
    } catch (error) {
      toast.error(getApiErrorMessage(error));
    } finally {
      setSubmitting(false);
    }
  };

  const visibleWallets = useMemo(() => {
    if (!filterType) return wallets;
    return wallets.filter((w) => w.type === filterType);
  }, [wallets, filterType]);

  return (
    <AppShell
      title="Dompet & Rekening Kas"
      subtitle="Kelola saldo laci kasir, rekening bank, dan e-wallet. Klik dompet untuk melihat buku kas."
      actions={
        isOwner && (
          <div className="flex items-center gap-2">
            <Button
              variant="secondary"
              size="sm"
              icon={ArrowLeftRight}
              disabled={wallets.length < 2}
              onClick={() => setTransferModalOpen(true)}
            >
              <span className="hidden sm:inline">Transfer</span>
            </Button>
            <Button
              variant="primary"
              size="sm"
              icon={Plus}
              onClick={openCreateModal}
            >
              Tambah Dompet
            </Button>
          </div>
        )
      }
    >
      {/* Unified Lime Hero Card (Replaces 3 separate KPI boxes) */}
      <div className="relative rounded-2xl sm:rounded-3xl bg-gradient-to-br from-[#B8EB46] via-[#A3D929] to-[#8EC41A] text-[#0F4C36] p-5 sm:p-7 shadow-[0_18px_40px_-14px_rgba(163,217,41,0.48)] overflow-hidden flex flex-col md:flex-row md:items-center justify-between gap-5">
        <svg aria-hidden="true" className="pointer-events-none absolute inset-0 w-full h-full opacity-30">
          <defs>
            <pattern
              id="walletBasketweave"
              width="32"
              height="32"
              patternUnits="userSpaceOnUse"
              patternTransform="rotate(45)"
            >
              <rect x="2" y="2" width="12" height="2.6" rx="1" fill="#FFFFFF" />
              <rect x="2" y="6.7" width="12" height="2.6" rx="1" fill="#FFFFFF" />
              <rect x="2" y="11.4" width="12" height="2.6" rx="1" fill="#FFFFFF" />
              <rect x="18" y="2" width="2.6" height="12" rx="1" fill="#FFFFFF" />
              <rect x="22.7" y="2" width="2.6" height="12" rx="1" fill="#FFFFFF" />
              <rect x="27.4" y="2" width="2.6" height="12" rx="1" fill="#FFFFFF" />
              <rect x="2" y="18" width="2.6" height="12" rx="1" fill="#FFFFFF" />
              <rect x="6.7" y="18" width="2.6" height="12" rx="1" fill="#FFFFFF" />
              <rect x="11.4" y="18" width="2.6" height="12" rx="1" fill="#FFFFFF" />
              <rect x="18" y="18" width="12" height="2.6" rx="1" fill="#FFFFFF" />
              <rect x="18" y="22.7" width="12" height="2.6" rx="1" fill="#FFFFFF" />
              <rect x="18" y="27.4" width="12" height="2.6" rx="1" fill="#FFFFFF" />
            </pattern>
          </defs>
          <rect width="100%" height="100%" fill="url(#walletBasketweave)" />
        </svg>
        <div
          aria-hidden="true"
          className="pointer-events-none absolute inset-0 bg-gradient-to-br from-[#B8EB46]/55 via-transparent to-[#8EC41A]/35"
        />

        <div className="relative z-10 min-w-0">
          <div className="flex items-center gap-2">
            <span className="text-[11px] font-bold uppercase tracking-[0.15em] text-[#0F4C36]/75">
              Total Saldo Gabungan
            </span>
            <span className="rounded-full bg-[#0F4C36]/10 border border-[#0F4C36]/15 px-2.5 py-0.5 text-[10.5px] font-bold text-[#0F4C36] tabular-nums">
              {wallets.length} Akun
            </span>
          </div>
          <p className="text-[28px] sm:text-[40px] font-extrabold text-[#0F4C36] tabular-nums tracking-tight mt-1 leading-tight">
            {formatIDR(totalBalance)}
          </p>
          <div className="flex items-center gap-1.5 mt-2 text-xs font-medium text-[#0F4C36]/80">
            <span>Transfer antar dompet tidak memengaruhi Laba Rugi usaha</span>
            <InfoTooltip
              title="Transfer Antar Dompet"
              text="Memindahkan uang dari laci kasir ke rekening bank hanya mengubah posisi kas, jadi tidak dihitung sebagai pengeluaran."
            />
          </div>
        </div>

        {isOwner && (
          <div className="relative z-10 flex flex-wrap items-center gap-2.5 shrink-0">
            <button
              type="button"
              disabled={wallets.length < 2}
              onClick={() => setTransferModalOpen(true)}
              className="inline-flex items-center gap-1.5 rounded-xl bg-white/75 hover:bg-white text-[#0F4C36] text-xs font-bold px-4 py-2.5 shadow-xs transition-colors cursor-pointer disabled:opacity-45 disabled:cursor-not-allowed"
            >
              <ArrowLeftRight className="w-3.5 h-3.5" />
              <span>Transfer Saldo</span>
            </button>
            <button
              type="button"
              onClick={openCreateModal}
              className="inline-flex items-center gap-1.5 rounded-xl bg-[#0F4C36] hover:bg-[#146346] text-[#A3D929] text-xs font-bold px-4 py-2.5 shadow-sm transition-colors cursor-pointer"
            >
              <Plus className="w-3.5 h-3.5" />
              <span>Dompet Baru</span>
            </button>
          </div>
        )}
      </div>

      {/* Type Filter Pill Bar */}
      {wallets.length > 0 && (
        <div className="flex items-center justify-between gap-2 overflow-x-auto [&::-webkit-scrollbar]:hidden">
          <div className="inline-flex items-center gap-1">
            {FILTER_TABS.map((tab) => {
              const isSelected = filterType === tab.key;
              return (
                <button
                  key={tab.key || 'all'}
                  type="button"
                  onClick={() => setFilterType(tab.key)}
                  className={`relative px-3.5 py-1.5 rounded-full text-xs font-semibold whitespace-nowrap shrink-0 transition-colors cursor-pointer ${
                    isSelected ? 'text-[#0F4C36] font-bold' : 'text-stone-600 hover:text-[#0F4C36]'
                  }`}
                >
                  {isSelected && (
                    <motion.span
                      layoutId="walletTypeTab"
                      transition={{ type: 'spring', stiffness: 420, damping: 32 }}
                      className="absolute inset-0 rounded-full bg-[#A3D929] shadow-xs"
                    />
                  )}
                  <span className="relative z-10">{tab.label}</span>
                </button>
              );
            })}
          </div>
        </div>
      )}

      {/* Clean Unified Wallet List (No grid of heavy bordered boxes!) */}
      {loading ? (
        <Card className="py-14 flex items-center justify-center gap-2.5">
          <Loader2 className="w-5 h-5 animate-spin text-[#0F4C36]" />
          <span className="text-sm font-medium text-stone-600">Memuat daftar dompet...</span>
        </Card>
      ) : !wallets.length ? (
        <Card>
          <EmptyState
            icon={Wallet}
            title="Belum ada dompet kas"
            description="Buat dompet pertama Anda seperti Kas Tunai, Rekening BCA, atau QRIS untuk mulai mencatat arus kas."
            actionLabel={isOwner ? 'Tambah Dompet Pertama' : undefined}
            actionIcon={Plus}
            onAction={isOwner ? openCreateModal : undefined}
          />
        </Card>
      ) : !visibleWallets.length ? (
        <Card>
          <EmptyState
            icon={Wallet}
            title="Tidak ada dompet pada kategori ini"
            description="Pilih tab Semua atau tambahkan dompet baru untuk kategori ini."
            actionLabel="Tampilkan Semua"
            onAction={() => setFilterType('')}
          />
        </Card>
      ) : (
        <div className="rounded-2xl bg-white border border-[#E6DFCE] divide-y divide-[#EFEAD8] overflow-hidden shadow-[0_1px_3px_rgba(28,25,23,0.03)]">
          {visibleWallets.map((w) => {
            const meta = TYPE_META[w.type] || {
              label: w.type,
              icon: Wallet,
              tone: 'slate',
            };
            const Icon = meta.icon;
            const iconBoxClass =
              w.type === 'cash'
                ? 'bg-emerald-50 text-emerald-700'
                : w.type === 'bank'
                  ? 'bg-sky-50 text-sky-700'
                  : 'bg-[#FFF2EA] text-[#D9540E]';
            const sharePct =
              totalBalance > 0
                ? Math.max(0, Math.min(100, Math.round((Number(w.balance || 0) / totalBalance) * 100)))
                : 0;

            return (
              <div
                key={w.id}
                onClick={() => navigate(`/wallets/${w.id}`)}
                className="group px-4 sm:px-6 py-4 flex items-center justify-between gap-3 sm:gap-4 hover:bg-[#FAF7E8]/65 transition-colors cursor-pointer"
              >
                <div className="flex items-center gap-3.5 min-w-0 flex-1">
                  <div
                    className={`w-10 h-10 sm:w-11 sm:h-11 rounded-2xl flex items-center justify-center shrink-0 ${iconBoxClass}`}
                  >
                    <Icon className="w-5 h-5" />
                  </div>
                  <div className="min-w-0 flex-1">
                    <div className="flex items-center gap-2 flex-wrap">
                      <h3 className="font-bold text-sm sm:text-base text-[#0F4C36] truncate group-hover:underline">
                        {w.name}
                      </h3>
                      <Badge tone={meta.tone}>{meta.label}</Badge>
                    </div>
                    <div className="flex items-center gap-2.5 mt-1.5">
                      <div className="w-20 sm:w-28 h-1.5 rounded-full bg-[#EFEAD8] overflow-hidden">
                        <div
                          className="h-full rounded-full bg-[#0F4C36]"
                          style={{ width: `${sharePct}%` }}
                        />
                      </div>
                      <span className="text-[11px] font-medium text-stone-500 tabular-nums">
                        {sharePct}% porsi
                      </span>
                    </div>
                  </div>
                </div>

                <div className="flex items-center gap-2 sm:gap-3 shrink-0">
                  <div className="text-right">
                    <p className="text-sm sm:text-lg font-extrabold text-[#0F4C36] tabular-nums">
                      {formatIDR(w.balance)}
                    </p>
                    <span className="hidden sm:inline-flex items-center gap-1 text-[11px] font-semibold text-stone-400 group-hover:text-[#0F4C36] transition-colors">
                      Buku Kas <ArrowRight className="w-3 h-3" />
                    </span>
                  </div>

                  <div onClick={(e) => e.stopPropagation()}>
                    <ActionMenu
                      items={[
                        {
                          label: 'Lihat Buku Kas / Mutasi',
                          icon: BookOpen,
                          onClick: () => navigate(`/wallets/${w.id}`),
                        },
                        isOwner && {
                          label: 'Ubah Nama / Tipe',
                          icon: Pencil,
                          onClick: () => openEditModal(w),
                        },
                        isOwner && {
                          label: 'Hapus Dompet',
                          icon: Trash2,
                          danger: true,
                          onClick: () => handleDeleteWallet(w.id),
                        },
                      ]}
                    />
                  </div>
                </div>
              </div>
            );
          })}
        </div>
      )}

      {/* Create / Edit Wallet Modal */}
      <Modal
        open={walletModalOpen}
        onClose={() => setWalletModalOpen(false)}
        title={editingWallet ? 'Edit Dompet Kas' : 'Tambah Dompet Kas Baru'}
        subtitle="Pisahkan kas tunai, rekening bank, dan e-wallet agar pencatatan lebih rapi."
      >
        <form id="wallet-form" onSubmit={handleSaveWallet} className="space-y-4">
          <div>
            <label className="block text-xs font-semibold text-[#0F4C36] mb-1.5">
              Nama Dompet / Rekening
            </label>
            <input
              required
              value={walletName}
              onChange={(e) => setWalletName(e.target.value)}
              placeholder="Contoh: Rekening BCA Bisnis / QRIS Toko"
              className="w-full rounded-xl border border-[#E6DFCE] px-3.5 py-2.5 text-sm focus:outline-none focus:border-[#0F4C36]"
            />
          </div>

          <div className={editingWallet ? '' : 'grid grid-cols-2 gap-3'}>
            <div>
              <label className="block text-xs font-semibold text-[#0F4C36] mb-1.5">
                Tipe Akun
              </label>
              <select
                value={walletType}
                onChange={(e) => setWalletType(e.target.value)}
                className="w-full rounded-xl border border-[#E6DFCE] px-3.5 py-2.5 text-sm bg-white focus:outline-none focus:border-[#0F4C36]"
              >
                <option value="cash">Kas Tunai</option>
                <option value="bank">Rekening Bank</option>
                <option value="ewallet">E-Wallet / QRIS</option>
              </select>
            </div>

            {!editingWallet && (
              <div>
                <label className="block text-xs font-semibold text-[#0F4C36] mb-1.5">
                  Saldo Awal (Rp)
                </label>
                <input
                  type="number"
                  min="0"
                  value={walletBalance}
                  onChange={(e) => setWalletBalance(e.target.value)}
                  className="w-full rounded-xl border border-[#E6DFCE] px-3.5 py-2.5 text-sm tabular-nums focus:outline-none focus:border-[#0F4C36]"
                />
              </div>
            )}
          </div>

          <div className="pt-2 flex items-center justify-end gap-2">
            <Button variant="secondary" onClick={() => setWalletModalOpen(false)}>
              Batal
            </Button>
            <Button type="submit" variant="primary" loading={submitting}>
              {editingWallet ? 'Simpan Perubahan' : 'Simpan Dompet'}
            </Button>
          </div>
        </form>
      </Modal>

      {/* Transfer Modal */}
      <Modal
        open={transferModalOpen}
        onClose={() => setTransferModalOpen(false)}
        title="Transfer Antar Dompet"
        subtitle="Pindahkan saldo antar akun kas tanpa memengaruhi laporan Laba Rugi."
      >
        <form onSubmit={handleTransfer} className="space-y-4">
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            <div>
              <label className="block text-xs font-semibold text-[#0F4C36] mb-1.5">
                Dari Dompet
              </label>
              <select
                required
                value={fromId}
                onChange={(e) => setFromId(e.target.value)}
                className="w-full rounded-xl border border-[#E6DFCE] px-3 py-2.5 text-sm bg-white focus:outline-none focus:border-[#0F4C36]"
              >
                <option value="">Pilih asal</option>
                {wallets.map((w) => (
                  <option key={w.id} value={w.id}>
                    {w.name} ({formatIDR(w.balance)})
                  </option>
                ))}
              </select>
            </div>
            <div>
              <label className="block text-xs font-semibold text-[#0F4C36] mb-1.5">
                Ke Dompet
              </label>
              <select
                required
                value={toId}
                onChange={(e) => setToId(e.target.value)}
                className="w-full rounded-xl border border-[#E6DFCE] px-3 py-2.5 text-sm bg-white focus:outline-none focus:border-[#0F4C36]"
              >
                <option value="">Pilih tujuan</option>
                {wallets.map((w) => (
                  <option key={w.id} value={w.id}>
                    {w.name}
                  </option>
                ))}
              </select>
            </div>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            <div>
              <label className="block text-xs font-semibold text-[#0F4C36] mb-1.5">
                Nominal (Rp)
              </label>
              <input
                type="number"
                min="1"
                required
                value={transferAmount}
                onChange={(e) => setTransferAmount(e.target.value)}
                placeholder="100000"
                className="w-full rounded-xl border border-[#E6DFCE] px-3.5 py-2.5 text-sm tabular-nums focus:outline-none focus:border-[#0F4C36]"
              />
            </div>
            <div>
              <label className="block text-xs font-semibold text-[#0F4C36] mb-1.5">Catatan</label>
              <input
                value={transferDesc}
                onChange={(e) => setTransferDesc(e.target.value)}
                placeholder="Setor tunai ke bank"
                className="w-full rounded-xl border border-[#E6DFCE] px-3.5 py-2.5 text-sm focus:outline-none focus:border-[#0F4C36]"
              />
            </div>
          </div>

          <div className="pt-2 flex items-center justify-end gap-2">
            <Button variant="secondary" onClick={() => setTransferModalOpen(false)}>
              Batal
            </Button>
            <Button type="submit" variant="primary" loading={submitting}>
              Proses Transfer Saldo
            </Button>
          </div>
        </form>
      </Modal>
    </AppShell>
  );
}
