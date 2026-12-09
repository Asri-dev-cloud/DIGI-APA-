import { useEffect, useState, useCallback } from 'react';
import { Link, useParams } from 'react-router-dom';
import {
  ArrowLeft,
  MessageCircle,
  Mail,
  MapPin,
  Loader2,
  HandCoins,
  ArrowLeftRight,
} from 'lucide-react';
import { toast } from 'sonner';
import AppShell from '../components/KerangkaAplikasi';
import { Card, Button, Badge, DataTable, EmptyState } from '../components/ui/indeks';
import { api, DATA_CHANGED_EVENT, formatIDR, getApiErrorMessage } from '../lib/klienApi';

const TYPE_META = {
  customer: { label: 'Pelanggan', tone: 'blue' },
  supplier: { label: 'Supplier', tone: 'orange' },
  both: { label: 'Pelanggan & Supplier', tone: 'emerald' },
};

export default function ContactDetailPage() {
  const { id } = useParams();
  const [loading, setLoading] = useState(true);
  const [contact, setContact] = useState(null);
  const [debts, setDebts] = useState([]);
  const [transactions, setTransactions] = useState([]);
  const [tab, setTab] = useState('debts');

  const loadDetail = useCallback(async () => {
    setLoading(true);
    try {
      const { data } = await api.get(`/contacts/${id}`);
      setContact(data.contact);
      setDebts(data.debts || []);
      setTransactions(data.transactions || []);
    } catch (error) {
      toast.error(getApiErrorMessage(error, 'Gagal memuat detail kontak.'));
    } finally {
      setLoading(false);
    }
  }, [id]);

  useEffect(() => {
    loadDetail();
  }, [loadDetail]);

  useEffect(() => {
    const handleSync = () => loadDetail();
    const handleVisibility = () => {
      if (document.visibilityState === 'visible') loadDetail();
    };
    window.addEventListener(DATA_CHANGED_EVENT, handleSync);
    document.addEventListener('visibilitychange', handleVisibility);
    return () => {
      window.removeEventListener(DATA_CHANGED_EVENT, handleSync);
      document.removeEventListener('visibilitychange', handleVisibility);
    };
  }, [loadDetail]);

  const waUrl = contact?.phone
    ? `https://wa.me/${
        String(contact.phone).replace(/\D/g, '').startsWith('0')
          ? `62${String(contact.phone).replace(/\D/g, '').slice(1)}`
          : String(contact.phone).replace(/\D/g, '')
      }`
    : null;

  const debtCols = [
    {
      key: 'type',
      header: 'Jenis',
      render: (d) => (
        <Badge tone={d.type === 'receivable' ? 'blue' : 'orange'}>
          {d.type === 'receivable' ? 'Piutang' : 'Hutang'}
        </Badge>
      ),
    },
    {
      key: 'description',
      header: 'Keterangan',
      render: (d) => (
        <div>
          <p className="font-semibold text-sm text-slate-900">
            {d.description || 'Catatan Kasbon'}
          </p>
          <p className="text-xs text-slate-500">Jatuh tempo: {d.due_date || '-'}</p>
        </div>
      ),
    },
    {
      key: 'total_amount',
      header: 'Total Awal',
      align: 'right',
      render: (d) => <span className="tabular-nums text-slate-600">{formatIDR(d.total_amount)}</span>,
    },
    {
      key: 'remaining_amount',
      header: 'Sisa Tagihan',
      align: 'right',
      render: (d) => (
        <span className="font-bold tabular-nums text-slate-900">
          {formatIDR(d.remaining_amount)}
        </span>
      ),
    },
    {
      key: 'status',
      header: 'Status',
      render: (d) => (
        <Badge tone={d.status === 'paid' ? 'emerald' : d.status === 'partial' ? 'amber' : 'rose'}>
          {d.status === 'paid' ? 'Lunas' : d.status === 'partial' ? 'Dicicil' : 'Belum Lunas'}
        </Badge>
      ),
    },
  ];

  const txCols = [
    {
      key: 'transaction_date',
      header: 'Tanggal',
      render: (t) => <span className="text-xs text-slate-600 tabular-nums">{t.transaction_date}</span>,
    },
    {
      key: 'type',
      header: 'Tipe',
      render: (t) => (
        <Badge tone={t.type === 'in' ? 'emerald' : t.type === 'out' ? 'rose' : 'blue'}>
          {t.type === 'in' ? 'Masuk' : t.type === 'out' ? 'Keluar' : 'Transfer'}
        </Badge>
      ),
    },
    {
      key: 'description',
      header: 'Keterangan',
      render: (t) => (
        <div>
          <p className="font-semibold text-sm text-slate-900">{t.description || '-'}</p>
          <p className="text-xs text-slate-500">
            {t.wallet_name} • {t.category_name}
          </p>
        </div>
      ),
    },
    {
      key: 'amount',
      header: 'Nominal',
      align: 'right',
      render: (t) => (
        <span
          className={`font-semibold tabular-nums ${
            t.type === 'in' ? 'text-emerald-600' : 'text-rose-600'
          }`}
        >
          {t.type === 'in' ? '+' : '-'} {formatIDR(t.amount)}
        </span>
      ),
    },
  ];

  return (
    <AppShell
      title={contact ? contact.name : 'Detail Kontak'}
      subtitle="Riwayat transaksi, piutang, dan hutang yang terkait dengan kontak ini."
      actions={
        <div className="flex items-center gap-2">
          <Link to="/contacts">
            <Button variant="secondary" size="sm" icon={ArrowLeft}>
              Kembali ke Kontak
            </Button>
          </Link>
          {waUrl && (
            <a href={waUrl} target="_blank" rel="noreferrer">
              <Button variant="emerald" size="sm" icon={MessageCircle}>
                Chat WhatsApp
              </Button>
            </a>
          )}
        </div>
      }
    >
      {loading || !contact ? (
        <Card className="py-14 flex items-center justify-center gap-2.5">
          <Loader2 className="w-5 h-5 animate-spin text-[#F06418]" />
          <span className="text-sm font-medium text-slate-600">Memuat profil kontak...</span>
        </Card>
      ) : (
        <>
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-5">
            <Card className="lg:col-span-5 space-y-3 bg-[#F8FAFC]">
              <div className="flex items-center justify-between gap-2">
                <h2 className="text-base font-bold text-[#18191D]">{contact.name}</h2>
                <Badge tone={(TYPE_META[contact.type] || TYPE_META.customer).tone}>
                  {(TYPE_META[contact.type] || TYPE_META.customer).label}
                </Badge>
              </div>
              <div className="space-y-2 text-xs text-slate-600 pt-2 border-t border-[#E5E7EB]">
                <div className="flex items-center gap-2">
                  <MessageCircle className="w-4 h-4 text-emerald-600 shrink-0" />
                  <span>{contact.phone || 'Nomor WhatsApp belum diisi'}</span>
                </div>
                <div className="flex items-center gap-2">
                  <Mail className="w-4 h-4 text-slate-400 shrink-0" />
                  <span>{contact.email || 'Email belum diisi'}</span>
                </div>
                <div className="flex items-start gap-2">
                  <MapPin className="w-4 h-4 text-slate-400 shrink-0 mt-0.5" />
                  <span>{contact.address || 'Alamat belum diisi'}</span>
                </div>
              </div>
              {contact.notes && (
                <div className="rounded-lg bg-white border border-[#E5E7EB] p-2.5 text-xs text-slate-600">
                  Catatan: {contact.notes}
                </div>
              )}
            </Card>

            <div className="lg:col-span-7 grid grid-cols-1 sm:grid-cols-2 gap-4">
              <Card className="bg-[#F8FAFC]">
                <span className="text-[11px] font-bold uppercase tracking-wider text-slate-500">
                  Total Sisa Piutang
                </span>
                <p className="text-2xl font-bold text-emerald-600 tabular-nums mt-2">
                  {formatIDR(contact.total_receivable || 0)}
                </p>
                <p className="text-xs text-slate-500 mt-1">Tagihan yang belum dibayar ke toko</p>
              </Card>
              <Card className="bg-[#F8FAFC]">
                <span className="text-[11px] font-bold uppercase tracking-wider text-slate-500">
                  Total Sisa Hutang
                </span>
                <p className="text-2xl font-bold text-rose-600 tabular-nums mt-2">
                  {formatIDR(contact.total_payable || 0)}
                </p>
                <p className="text-xs text-slate-500 mt-1">Tagihan toko yang belum dilunasi</p>
              </Card>
            </div>
          </div>

          <Card padding="p-0">
            <div className="p-4 border-b border-slate-100 flex items-center justify-between gap-3">
              <div className="inline-flex rounded-xl bg-slate-100 p-1 text-xs font-semibold">
                <button
                  type="button"
                  onClick={() => setTab('debts')}
                  className={`px-3.5 py-1.5 rounded-lg cursor-pointer ${
                    tab === 'debts' ? 'bg-white text-slate-900 shadow-sm' : 'text-slate-500'
                  }`}
                >
                  Riwayat Kasbon ({debts.length})
                </button>
                <button
                  type="button"
                  onClick={() => setTab('tx')}
                  className={`px-3.5 py-1.5 rounded-lg cursor-pointer ${
                    tab === 'tx' ? 'bg-white text-slate-900 shadow-sm' : 'text-slate-500'
                  }`}
                >
                  Transaksi Terkait ({transactions.length})
                </button>
              </div>
              <Link to="/debts">
                <Button variant="soft" size="xs">
                  Kelola di Halaman Kasbon
                </Button>
              </Link>
            </div>

            {tab === 'debts' ? (
              <DataTable
                columns={debtCols}
                data={debts}
                emptyState={
                  <EmptyState
                    icon={HandCoins}
                    title="Belum ada catatan hutang/piutang"
                    description="Catatan kasbon atau pembayaran tempo atas nama kontak ini akan tampil di sini."
                  />
                }
              />
            ) : (
              <DataTable
                columns={txCols}
                data={transactions}
                emptyState={
                  <EmptyState
                    icon={ArrowLeftRight}
                    title="Belum ada transaksi terkait"
                    description="Transaksi kas yang mencantumkan nama kontak ini pada keterangan akan tampil otomatis di sini."
                  />
                }
              />
            )}
          </Card>
        </>
      )}
    </AppShell>
  );
}
