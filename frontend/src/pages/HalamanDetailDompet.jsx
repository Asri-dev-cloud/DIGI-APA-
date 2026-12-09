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
import { api, formatIDR, getApiErrorMessage } from '../lib/klienApi';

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
      {/* Summary KPIs */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
        <Card className="bg-[#F8FAFC]">
          <span className="text-[11px] font-bold uppercase tracking-wider text-slate-500">
            Saldo Awal Periode
          </span>
          <p className="text-xl font-bold text-[#18191D] tabular-nums mt-2">
            {formatIDR(summary.openingBalance)}
          </p>
        </Card>

        <Card className="bg-[#F8FAFC]">
          <div className="flex items-center justify-between">
            <span className="text-[11px] font-bold uppercase tracking-wider text-slate-500">
              Total Debit (Masuk)
            </span>
            <ArrowDownLeft className="w-4 h-4 text-emerald-600" />
          </div>
          <p className="text-xl font-bold text-emerald-600 tabular-nums mt-2">
            + {formatIDR(summary.totalDebit)}
          </p>
        </Card>

        <Card className="bg-[#F8FAFC]">
          <div className="flex items-center justify-between">
            <span className="text-[11px] font-bold uppercase tracking-wider text-slate-500">
              Total Kredit (Keluar)
            </span>
            <ArrowUpRight className="w-4 h-4 text-rose-600" />
          </div>
          <p className="text-xl font-bold text-rose-600 tabular-nums mt-2">
            - {formatIDR(summary.totalCredit)}
          </p>
        </Card>

        <Card variant="dark">
          <div className="flex items-center justify-between">
            <span className="text-[11px] font-bold uppercase tracking-wider text-[#F06418]">
              Saldo Akhir
            </span>
            <Wallet className="w-4 h-4 text-[#F06418]" />
          </div>
          <p className="text-xl font-bold text-white tabular-nums mt-2">
            {formatIDR(summary.closingBalance)}
          </p>
        </Card>
      </div>

      <Card padding="p-0" className="overflow-hidden">
        <div className="p-4 border-b border-[#E5E7EB] bg-[#F8FAFC]/70 flex flex-wrap items-center justify-between gap-3">
          <div className="flex items-center gap-2">
            <BookOpen className="w-4 h-4 text-[#D21624]" />
            <h2 className="text-sm font-bold text-[#18191D]">Riwayat Mutasi Rekening Koran</h2>
            {wallet && <Badge tone="orange">{wallet.type}</Badge>}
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
