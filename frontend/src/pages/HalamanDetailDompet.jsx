import { useEffect, useState, useCallback } from 'react';
import { Link, useParams } from 'react-router-dom';
import {
  ArrowLeft,
  ArrowDownLeft,
  ArrowUpRight,
  Wallet,
  RotateCcw,
  BookOpen,
} from 'lucide-react';
import { toast } from 'sonner';
import AppShell from '../components/KerangkaAplikasi';
import { Card, Button, Badge, DataTable, EmptyState } from '../components/ui/indeks';
import { api, DATA_CHANGED_EVENT, formatIDR, getApiErrorMessage } from '../lib/klienApi';

export default function WalletDetailPage() {
  const { id } = useParams();
  const [loading, setLoading] = useState(true);
  const [wallet, setWallet] = useState(null);
  const [summary, setSummary] = useState({
    openingBalance: 0,
    totalDebit: 0,
    totalCredit: 0,
    closingBalance: 0,
  });
  const [mutations, setMutations] = useState([]);
  const [startDate, setStartDate] = useState('');
  const [endDate, setEndDate] = useState('');

  const loadMutations = useCallback(async () => {
    setLoading(true);
    try {
      const params = new URLSearchParams();
      if (startDate) params.set('startDate', startDate);
      if (endDate) params.set('endDate', endDate);
      const { data } = await api.get(`/wallets/${id}/mutations?${params.toString()}`);
      setWallet(data.wallet);
      setSummary(data.summary);
      setMutations(data.mutations || []);
    } catch (error) {
      toast.error(getApiErrorMessage(error, 'Gagal memuat buku kas dompet.'));
    } finally {
      setLoading(false);
    }
  }, [id, startDate, endDate]);

  useEffect(() => {
    loadMutations();
  }, [loadMutations]);

  useEffect(() => {
    const handleSync = () => loadMutations();
    const handleVisibility = () => {
      if (document.visibilityState === 'visible') loadMutations();
    };
    window.addEventListener(DATA_CHANGED_EVENT, handleSync);
    document.addEventListener('visibilitychange', handleVisibility);
    return () => {
      window.removeEventListener(DATA_CHANGED_EVENT, handleSync);
      document.removeEventListener('visibilitychange', handleVisibility);
    };
  }, [loadMutations]);

  const columns = [
    {
      key: 'transaction_date',
      header: 'Tanggal',
      render: (m) => (
        <span className="text-xs font-medium text-slate-600 tabular-nums whitespace-nowrap">
          {m.transaction_date}
        </span>
      ),
    },
    {
      key: 'description',
      header: 'Uraian Mutasi',
      render: (m) => (
        <div>
          <p className="font-semibold text-sm text-slate-900">
            {m.description || m.category_name || 'Mutasi Kas'}
          </p>
          <p className="text-xs text-slate-500 mt-0.5">
            {m.category_name}
            {m.type === 'transfer' && m.to_wallet_name
              ? ` • ${m.wallet_name} → ${m.to_wallet_name}`
              : ''}
          </p>
        </div>
      ),
    },
    {
      key: 'debit',
      header: 'Debit (Masuk)',
      align: 'right',
      render: (m) =>
        m.debit > 0 ? (
          <span className="text-sm font-semibold text-emerald-600 tabular-nums">
            + {formatIDR(m.debit)}
          </span>
        ) : (
          <span className="text-xs text-slate-300">—</span>
        ),
    },
    {
      key: 'credit',
      header: 'Kredit (Keluar)',
      align: 'right',
      render: (m) =>
        m.credit > 0 ? (
          <span className="text-sm font-semibold text-rose-600 tabular-nums">
            - {formatIDR(m.credit)}
          </span>
        ) : (
          <span className="text-xs text-slate-300">—</span>
        ),
    },
    {
      key: 'running_balance',
      header: 'Saldo Akhir',
      align: 'right',
      render: (m) => (
        <span className="text-sm font-bold text-slate-900 tabular-nums">
          {formatIDR(m.running_balance)}
        </span>
      ),
    },
  ];

  return (
    <AppShell
      title={wallet ? `Buku Kas — ${wallet.name}` : 'Buku Kas & Mutasi Dompet'}
      subtitle="Rekening koran lengkap dengan saldo awal, mutasi debit/kredit, dan saldo berjalan."
      actions={
        <div className="flex items-center gap-2">
          <Link to="/wallets">
            <Button variant="secondary" size="sm" icon={ArrowLeft}>
              Kembali ke Dompet
            </Button>
          </Link>
          <Link to="/transactions?action=new">
            <Button variant="primary" size="sm">
              Catat Transaksi
            </Button>
          </Link>
        </div>
      }
    >
      {/* Asymmetric Hero Split: Lime Balance Card (7 cols) + Open Borderless Metrics (5 cols) */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-4 sm:gap-5 items-stretch">
        <div className="lg:col-span-7 relative rounded-2xl sm:rounded-3xl bg-gradient-to-br from-[#B8EB46] via-[#A3D929] to-[#8EC41A] text-[#0F4C36] p-5 sm:p-7 shadow-[0_18px_40px_-14px_rgba(163,217,41,0.48)] overflow-hidden flex flex-col justify-between gap-5">
          <svg aria-hidden="true" className="pointer-events-none absolute inset-0 w-full h-full opacity-30">
            <defs>
              <pattern
                id="walletDetailBasketweave"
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
            <rect width="100%" height="100%" fill="url(#walletDetailBasketweave)" />
          </svg>
          <div
            aria-hidden="true"
            className="pointer-events-none absolute inset-0 bg-gradient-to-br from-[#B8EB46]/55 via-transparent to-[#8EC41A]/35"
          />

          <div className="relative z-10 flex items-start justify-between gap-3">
            <div className="min-w-0">
              <span className="text-[11px] font-bold uppercase tracking-[0.15em] text-[#0F4C36]/75 block">
                Saldo Akhir Dompet
              </span>
              <p className="text-[28px] sm:text-[40px] font-extrabold text-[#0F4C36] tabular-nums tracking-tight mt-1 leading-tight truncate">
                {formatIDR(summary.closingBalance)}
              </p>
            </div>
            <div className="flex items-center gap-1.5 shrink-0">
              {wallet && (
                <span className="rounded-full bg-[#0F4C36]/10 border border-[#0F4C36]/15 px-3 py-1 text-[11px] font-bold text-[#0F4C36] uppercase">
                  {wallet.type}
                </span>
              )}
              <span className="rounded-full bg-[#0F4C36] px-3 py-1 text-[11px] font-bold text-[#A3D929] tabular-nums">
                {mutations.length} Mutasi
              </span>
            </div>
          </div>

          <div className="relative z-10 flex items-center justify-between text-xs font-semibold text-[#0F4C36]/80 pt-3 border-t border-[#0F4C36]/15">
            <span>{wallet ? wallet.name : 'Buku Kas Dompet'}</span>
            <span>{startDate || endDate ? `${startDate || 'Awal'} s/d ${endDate || 'Sekarang'}` : 'Semua Periode'}</span>
          </div>
        </div>

        {/* Open Borderless Summary List (No extra boxes!) */}
        <div className="lg:col-span-5 flex flex-col justify-center px-1">
          <div className="divide-y divide-[#E6DFCE]">
            <div className="py-3.5 flex items-center justify-between gap-3">
              <div className="flex items-center gap-3 min-w-0">
                <span className="w-9 h-9 rounded-full bg-stone-100 text-[#0F4C36] flex items-center justify-center shrink-0">
                  <Wallet className="w-4 h-4" />
                </span>
                <div>
                  <span className="text-xs font-semibold text-[#0F4C36] block">Saldo Awal Periode</span>
                  <span className="text-[11px] text-stone-500">Posisi sebelum rentang filter</span>
                </div>
              </div>
              <span className="text-sm sm:text-base font-extrabold text-[#18191D] tabular-nums shrink-0">
                {formatIDR(summary.openingBalance)}
              </span>
            </div>

            <div className="py-3.5 flex items-center justify-between gap-3">
              <div className="flex items-center gap-3 min-w-0">
                <span className="w-9 h-9 rounded-full bg-emerald-100/80 text-emerald-700 flex items-center justify-center shrink-0">
                  <ArrowDownLeft className="w-4 h-4" />
                </span>
                <div>
                  <span className="text-xs font-semibold text-[#0F4C36] block">Total Debit (Masuk)</span>
                  <span className="text-[11px] text-stone-500">Kas masuk &amp; transfer diterima</span>
                </div>
              </div>
              <span className="text-sm sm:text-base font-extrabold text-emerald-700 tabular-nums shrink-0">
                + {formatIDR(summary.totalDebit)}
              </span>
            </div>

            <div className="py-3.5 flex items-center justify-between gap-3">
              <div className="flex items-center gap-3 min-w-0">
                <span className="w-9 h-9 rounded-full bg-rose-100/80 text-[#D21624] flex items-center justify-center shrink-0">
                  <ArrowUpRight className="w-4 h-4" />
                </span>
                <div>
                  <span className="text-xs font-semibold text-[#0F4C36] block">Total Kredit (Keluar)</span>
                  <span className="text-[11px] text-stone-500">Kas keluar &amp; transfer terkirim</span>
                </div>
              </div>
              <span className="text-sm sm:text-base font-extrabold text-[#D21624] tabular-nums shrink-0">
                - {formatIDR(summary.totalCredit)}
              </span>
            </div>
          </div>
        </div>
      </div>

      <Card padding="p-0" className="overflow-hidden">
        <div className="p-4 border-b border-[#E5E7EB] bg-[#F8FAFC]/70 flex flex-wrap items-center justify-between gap-3">
          <div className="flex items-center gap-2">
            <BookOpen className="w-4 h-4 text-[#0F4C36]" />
            <h2 className="text-sm font-bold text-[#18191D]">Riwayat Mutasi Rekening Koran</h2>
          </div>

          <div className="flex flex-wrap items-center gap-2">
            <input
              type="date"
              value={startDate}
              onChange={(e) => setStartDate(e.target.value)}
              className="rounded-[10px] border border-slate-200 px-3 py-1.5 text-xs text-slate-700"
            />
            <span className="text-xs text-slate-400">s/d</span>
            <input
              type="date"
              value={endDate}
              onChange={(e) => setEndDate(e.target.value)}
              className="rounded-[10px] border border-slate-200 px-3 py-1.5 text-xs text-slate-700"
            />
            {(startDate || endDate) && (
              <Button
                variant="ghost"
                size="xs"
                icon={RotateCcw}
                onClick={() => {
                  setStartDate('');
                  setEndDate('');
                }}
              >
                Reset
              </Button>
            )}
          </div>
        </div>

        <DataTable
          columns={columns}
          data={mutations}
          loading={loading}
          loadingText="Memuat mutasi dompet..."
          emptyState={
            <EmptyState
              icon={BookOpen}
              title="Belum ada mutasi pada dompet ini"
              description="Setiap transaksi masuk, keluar, atau transfer antar dompet untuk akun ini akan tercatat berurutan lengkap dengan saldo berjalan."
              actionLabel="Catat Transaksi"
              onAction={() => window.location.assign('/transactions?action=new')}
            />
          }
        />
      </Card>
    </AppShell>
  );
}
