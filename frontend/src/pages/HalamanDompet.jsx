import { useEffect, useState, useCallback } from 'react';
import { Link, useNavigate } from 'react-router-dom';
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
import { api, formatIDR, getApiErrorMessage } from '../lib/klienApi';
import { useAuth } from '../context/KonteksAutentikasi';

const TYPE_META = {
  cash: { label: 'Kas Tunai', icon: Banknote, tone: 'emerald' },
  bank: { label: 'Rekening Bank', icon: Landmark, tone: 'blue' },
  ewallet: { label: 'E-Wallet / QRIS', icon: Smartphone, tone: 'orange' },
};

export default function WalletsPage() {
  const { isOwner } = useAuth();
  const navigate = useNavigate();

  const [wallets, setWallets] = useState([]);
  const [totalBalance, setTotalBalance] = useState(0);
  const [loading, setLoading] = useState(true);
  const [submitting, setSubmitting] = useState(false);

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
        setFromId((prev) => prev || String(list[0].id));
        setToId((prev) => prev || String(list[1].id));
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

  return (
    <AppShell
      title="Dompet & Rekening Kas"
      subtitle="Kelola saldo laci kasir, rekening bank, dan e-wallet. Klik dompet untuk melihat buku kas & mutasi."
      actions={
        isOwner && (
          <div className="flex flex-wrap items-center gap-2">
            <button
              type="button"
              disabled={wallets.length < 2}
              onClick={() => setTransferModalOpen(true)}
              className="inline-flex items-center gap-1.5 rounded-full bg-white/95 hover:bg-white text-[#111111] text-xs font-bold px-3.5 py-2 shadow-sm transition-colors cursor-pointer disabled:opacity-50 disabled:cursor-not-allowed"
            >
              <ArrowLeftRight className="w-3.5 h-3.5 text-[#D21624]" />
              <span>Transfer Antar Dompet</span>
            </button>
            <button
              type="button"
              onClick={openCreateModal}
              className="inline-flex items-center gap-1.5 rounded-full bg-[#111111] hover:bg-black text-white text-xs font-bold px-4 py-2 shadow-sm transition-colors cursor-pointer"
            >
              <Plus className="w-3.5 h-3.5 text-[#1664B0]" />
              <span>Tambah Dompet</span>
            </button>
          </div>
        )
      }
    >
      {/* Total Summary Banner */}
      <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
        <Card variant="dark" padding="p-5">
          <div className="flex items-start justify-between gap-2">
            <div>
              <span className="text-[11px] font-bold uppercase tracking-wider text-[#1664B0]">
                Total Saldo Gabungan
              </span>
              <p className="text-2xl font-bold text-white tabular-nums mt-1.5">
                {formatIDR(totalBalance)}
              </p>
              <p className="text-xs text-slate-300 mt-1">Akumulasi seluruh dompet toko</p>
            </div>
            <div className="w-10 h-10 rounded-xl bg-[#1664B0] text-[#EFE8DE] flex items-center justify-center shrink-0">
              <Wallet className="w-5 h-5" />
            </div>
          </div>
        </Card>

        <Card padding="p-5" className="bg-[#EFE8DE]">
          <span className="text-[11px] font-bold uppercase tracking-wider text-slate-500">
            Jumlah Akun Kas
          </span>
          <p className="text-2xl font-bold text-[#111111] tabular-nums mt-1.5">
            {wallets.length} Dompet
          </p>
          <p className="text-xs text-slate-500 mt-1">Tunai, Bank, dan QRIS / E-Wallet</p>
        </Card>

        <Card padding="p-5" className="bg-[#EFE8DE]">
          <div className="flex items-center gap-1.5">
            <span className="text-[11px] font-bold uppercase tracking-wider text-[#D21624]">
              Info Transfer Antar Dompet
            </span>
            <InfoTooltip
              title="Transfer Antar Dompet"
              text="Transfer antar dompet hanya memindahkan uang dari laci kasir ke rekening bank, jadi tidak dihitung sebagai pengeluaran toko."
            />
          </div>
          <p className="text-xs text-slate-600 mt-2 leading-relaxed">
            Memindahkan uang antar dompet sendiri tidak memengaruhi perhitungan Laba Rugi usaha.
          </p>
        </Card>
      </div>

      {loading ? (
        <Card className="py-14 flex items-center justify-center gap-2.5">
          <Loader2 className="w-5 h-5 animate-spin text-[#1664B0]" />
          <span className="text-sm font-medium text-slate-600">Memuat daftar dompet...</span>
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
      ) : (
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
          {wallets.map((w) => {
            const meta = TYPE_META[w.type] || {
              label: w.type,
              icon: Wallet,
              tone: 'slate',
            };
            const Icon = meta.icon;
            const iconBoxClass =
              w.type === 'cash'
                ? 'bg-emerald-50 border-emerald-200/80 text-emerald-600'
                : w.type === 'bank'
                ? 'bg-blue-50 border-blue-200/80 text-blue-600'
                : 'bg-[#E4EEF8] border-[#1664B0]/25/80 text-[#D21624]';
            const sharePct =
              totalBalance > 0
                ? Math.max(0, Math.min(100, Math.round((Number(w.balance || 0) / totalBalance) * 100)))
                : 0;

            return (
              <Card
                key={w.id}
                hover
                className="flex flex-col justify-between gap-4 cursor-pointer group bg-white hover:bg-[#EFE8DE]/60"
                onClick={() => navigate(`/wallets/${w.id}`)}
              >
                <div className="flex items-start justify-between gap-2">
                  <div className="flex items-center gap-3 min-w-0">
                    <div
                      className={`w-10 h-10 rounded-xl border flex items-center justify-center shrink-0 ${iconBoxClass}`}
                    >
                      <Icon className="w-5 h-5" />
                    </div>
                    <div className="min-w-0">
                      <h3 className="font-bold text-base text-[#111111] truncate group-hover:text-[#D21624] transition-colors">
                        {w.name}
                      </h3>
                      <Badge tone={meta.tone} className="mt-1">
                        {meta.label}
                      </Badge>
                    </div>
                  </div>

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

                <div className="space-y-2">
                  <div className="flex items-center justify-between text-xs text-slate-500">
                    <span>Saldo Saat Ini</span>
                    <span className="font-semibold text-[#111111] tabular-nums">{sharePct}% porsi</span>
                  </div>
                  <p className="text-2xl font-bold text-[#111111] tabular-nums">
                    {formatIDR(w.balance)}
                  </p>
                  <div className="h-1.5 rounded-full bg-[#EFE8DE] overflow-hidden">
                    <div
                      className="h-full rounded-full bg-[#D21624]"
                      style={{ width: `${sharePct}%` }}
                    />
                  </div>
                </div>

                <div className="pt-3 border-t border-[#EFE8DE] flex items-center justify-between text-xs font-bold text-[#D21624]">
                  <span>Lihat Mutasi & Rekonsiliasi</span>
                  <ArrowRight className="w-3.5 h-3.5 group-hover:translate-x-0.5 transition-transform" />
                </div>
              </Card>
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
            <label className="block text-xs font-semibold text-slate-700 mb-1.5">
              Nama Dompet / Rekening
            </label>
            <input
              required
              value={walletName}
              onChange={(e) => setWalletName(e.target.value)}
              placeholder="Contoh: Rekening BCA Bisnis / QRIS Toko"
              className="w-full rounded-[10px] border border-slate-200 px-3.5 py-2.5 text-sm focus:outline-none focus:border-[#1664B0] focus:ring-2 focus:ring-[#1664B0]/15"
            />
          </div>

          <div className={editingWallet ? '' : 'grid grid-cols-2 gap-3'}>
            <div>
              <label className="block text-xs font-semibold text-slate-700 mb-1.5">
                Tipe Akun
              </label>
              <select
                value={walletType}
                onChange={(e) => setWalletType(e.target.value)}
                className="w-full rounded-[10px] border border-slate-200 px-3.5 py-2.5 text-sm bg-white focus:outline-none focus:border-[#1664B0]"
              >
                <option value="cash">Kas Tunai</option>
                <option value="bank">Rekening Bank</option>
                <option value="ewallet">E-Wallet / QRIS</option>
              </select>
            </div>

            {!editingWallet && (
              <div>
                <label className="block text-xs font-semibold text-slate-700 mb-1.5">
                  Saldo Awal (Rp)
                </label>
                <input
                  type="number"
                  min="0"
                  value={walletBalance}
                  onChange={(e) => setWalletBalance(e.target.value)}
                  className="w-full rounded-[10px] border border-slate-200 px-3.5 py-2.5 text-sm tabular-nums focus:outline-none focus:border-[#1664B0]"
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
              <label className="block text-xs font-semibold text-slate-700 mb-1.5">
                Dari Dompet
              </label>
              <select
                required
                value={fromId}
                onChange={(e) => setFromId(e.target.value)}
                className="w-full rounded-[10px] border border-slate-200 px-3 py-2.5 text-sm bg-white focus:outline-none focus:border-[#1664B0]"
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
              <label className="block text-xs font-semibold text-slate-700 mb-1.5">
                Ke Dompet
              </label>
              <select
                required
                value={toId}
                onChange={(e) => setToId(e.target.value)}
                className="w-full rounded-[10px] border border-slate-200 px-3 py-2.5 text-sm bg-white focus:outline-none focus:border-[#1664B0]"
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
              <label className="block text-xs font-semibold text-slate-700 mb-1.5">
                Nominal (Rp)
              </label>
              <input
                type="number"
                min="1"
                required
                value={transferAmount}
                onChange={(e) => setTransferAmount(e.target.value)}
                placeholder="100000"
                className="w-full rounded-[10px] border border-slate-200 px-3.5 py-2.5 text-sm tabular-nums focus:outline-none focus:border-[#1664B0]"
              />
            </div>
            <div>
              <label className="block text-xs font-semibold text-slate-700 mb-1.5">Catatan</label>
              <input
                value={transferDesc}
                onChange={(e) => setTransferDesc(e.target.value)}
                placeholder="Setor tunai ke bank"
                className="w-full rounded-[10px] border border-slate-200 px-3.5 py-2.5 text-sm focus:outline-none focus:border-[#1664B0]"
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
