import { useEffect, useState, useCallback, useMemo } from 'react';
import { motion } from 'framer-motion';
import {
  HandCoins,
  MessageCircle,
  Plus,
  CheckCircle2,
  Trash2,
  FileText,
  Download,
  Printer,
  Search,
  Clock,
  Receipt,
} from 'lucide-react';
import { toast } from 'sonner';
import AppShell from '../components/KerangkaAplikasi';
import {
  Card,
  Button,
  Badge,
  Drawer,
  Modal,
  DataTable,
  ActionMenu,
  EmptyState,
  InfoTooltip,
} from '../components/ui/indeks';
import { api, DATA_CHANGED_EVENT, formatIDR, getApiErrorMessage, getAssetUrl } from '../lib/klienApi';
import { useAuth } from '../context/KonteksAutentikasi';

function buildWhatsAppUrl({ phone, contactName, remainingAmount, storeName, dueDate, type }) {
  const digits = String(phone || '').replace(/\D/g, '');
  const formattedPhone = digits.startsWith('0') ? `62${digits.slice(1)}` : digits;
  const text =
    type === 'receivable'
      ? `Halo *${contactName}*, kami dari *${storeName || 'KasUs'}* ingin mengingatkan tagihan kasbon Anda dengan sisa sebesar *${formatIDR(remainingAmount)}*${
          dueDate ? ` (jatuh tempo ${dueDate})` : ''
        }. Pembayaran dapat dilakukan melalui tunai atau transfer ke rekening toko kami. Terima kasih!`
      : `Halo *${contactName}*, kami dari *${storeName || 'KasUs'}* mengonfirmasi catatan tagihan sebesar *${formatIDR(remainingAmount)}*${
          dueDate ? ` (jatuh tempo ${dueDate})` : ''
        }. Terima kasih.`;
  return `https://wa.me/${formattedPhone}?text=${encodeURIComponent(text)}`;
}

async function downloadInvoicePng(debt, store) {
  const canvas = document.createElement('canvas');
  canvas.width = 900;
  canvas.height = 1040;
  const ctx = canvas.getContext('2d');

  // Background
  ctx.fillStyle = '#FFFFFF';
  ctx.fillRect(0, 0, canvas.width, canvas.height);

  // Header Accent Bar
  ctx.fillStyle = '#F06418';
  ctx.fillRect(0, 0, canvas.width, 12);

  // Store Header
  ctx.fillStyle = '#18191D';
  ctx.font = 'bold 30px sans-serif';
  ctx.fillText(String(store?.name || 'KASUS UMKM').toUpperCase(), 60, 75);

  ctx.fillStyle = '#64748B';
  ctx.font = '16px sans-serif';
  ctx.fillText(store?.address || 'Alamat Toko', 60, 105);
  ctx.fillText(`Telp / WA: ${store?.phone || '-'}`, 60, 128);

  // Invoice Title
  ctx.textAlign = 'right';
  ctx.fillStyle = '#F06418';
  ctx.font = 'bold 22px sans-serif';
  ctx.fillText('NOTA TAGIHAN', 840, 75);
  ctx.fillStyle = '#475569';
  ctx.font = '16px sans-serif';
  ctx.fillText(`#INV-${String(debt.id).padStart(4, '0')}`, 840, 104);
  ctx.fillText(`Status: ${debt.status === 'paid' ? 'LUNAS' : debt.status === 'partial' ? 'DICICIL' : 'BELUM LUNAS'}`, 840, 128);
  ctx.textAlign = 'left';

  // Divider
  ctx.strokeStyle = '#E2E8F0';
  ctx.lineWidth = 2;
  ctx.beginPath();
  ctx.moveTo(60, 160);
  ctx.lineTo(840, 160);
  ctx.stroke();

  // Contact Card
  ctx.fillStyle = '#F8FAFC';
  ctx.fillRect(60, 185, 780, 120);
  ctx.strokeStyle = '#E2E8F0';
  ctx.strokeRect(60, 185, 780, 120);

  ctx.fillStyle = '#64748B';
  ctx.font = 'bold 14px sans-serif';
  ctx.fillText(debt.type === 'receivable' ? 'DITAGIHKAN KEPADA:' : 'SUPPLIER / PENERIMA:', 85, 218);
  ctx.fillStyle = '#18191D';
  ctx.font = 'bold 22px sans-serif';
  ctx.fillText(debt.contact_name, 85, 248);
  ctx.fillStyle = '#475569';
  ctx.font = '16px sans-serif';
  ctx.fillText(`WhatsApp: ${debt.contact_phone || '-'}   |   Jatuh Tempo: ${debt.due_date || '-'}`, 85, 280);

  // Amounts Box
  const paid = Math.max(0, Number(debt.total_amount) - Number(debt.remaining_amount));
  ctx.fillStyle = '#18191D';
  ctx.font = 'bold 18px sans-serif';
  ctx.fillText('Rincian Tagihan', 60, 355);

  const rows = [
    ['Keterangan', debt.description || 'Catatan Kasbon'],
    ['Total Tagihan', formatIDR(debt.total_amount)],
    ['Sudah Dibayar / Dicicil', formatIDR(paid)],
  ];
  let y = 395;
  for (const [k, v] of rows) {
    ctx.fillStyle = '#64748B';
    ctx.font = '17px sans-serif';
    ctx.fillText(k, 60, y);
    ctx.textAlign = 'right';
    ctx.fillStyle = '#18191D';
    ctx.font = 'bold 17px sans-serif';
    ctx.fillText(String(v), 840, y);
    ctx.textAlign = 'left';
    y += 38;
  }

  // Remaining Highlight
  ctx.fillStyle = debt.status === 'paid' ? '#ECFDF5' : '#FFF0E6';
  ctx.fillRect(60, y + 10, 780, 76);
  ctx.strokeStyle = debt.status === 'paid' ? '#A7F3D0' : '#FED7AA';
  ctx.strokeRect(60, y + 10, 780, 76);

  ctx.fillStyle = '#18191D';
  ctx.font = 'bold 18px sans-serif';
  ctx.fillText('SISA YANG HARUS DIBAYAR', 85, y + 55);
  ctx.textAlign = 'right';
  ctx.fillStyle = debt.status === 'paid' ? '#059669' : '#D9540E';
  ctx.font = 'bold 28px sans-serif';
  ctx.fillText(formatIDR(debt.remaining_amount), 815, y + 57);
  ctx.textAlign = 'left';

  // Payment History
  y += 130;
  ctx.fillStyle = '#18191D';
  ctx.font = 'bold 17px sans-serif';
  ctx.fillText('Riwayat Pembayaran / Cicilan', 60, y);
  y += 28;
  if (!debt.payments?.length) {
    ctx.fillStyle = '#64748B';
    ctx.font = '15px sans-serif';
    ctx.fillText('Belum ada cicilan tercatat.', 60, y);
  } else {
    for (const p of debt.payments.slice(0, 6)) {
      ctx.fillStyle = '#475569';
      ctx.font = '15px sans-serif';
      ctx.fillText(`${p.payment_date} • ${p.wallet_name}${p.note ? ` (${p.note})` : ''}`, 60, y);
      ctx.textAlign = 'right';
      ctx.fillStyle = '#059669';
      ctx.font = 'bold 15px sans-serif';
      ctx.fillText(formatIDR(p.amount), 840, y);
      ctx.textAlign = 'left';
      y += 28;
    }
  }

  // Footer
  ctx.fillStyle = '#94A3B8';
  ctx.font = '14px sans-serif';
  ctx.fillText(`Dicetak dari aplikasi keuangan ${store?.name || 'KasUs'}`, 60, 990);

  const link = document.createElement('a');
  link.download = `Nota-Tagihan-${debt.contact_name.replace(/\s+/g, '-')}-${debt.id}.png`;
  link.href = canvas.toDataURL('image/png');
  link.click();
}

export default function DebtsPage() {
  const { store, isOwner } = useAuth();
  const [activeTab, setActiveTab] = useState('receivable');
  const [statusFilter, setStatusFilter] = useState('');
  const [searchQuery, setSearchQuery] = useState('');

  const [debts, setDebts] = useState([]);
  const [wallets, setWallets] = useState([]);
  const [contacts, setContacts] = useState([]);
  const [loading, setLoading] = useState(true);
  const [submitting, setSubmitting] = useState(false);

  // Drawer create debt
  const [drawerOpen, setDrawerOpen] = useState(false);
  const [selectedContactId, setSelectedContactId] = useState('');
  const [contactName, setContactName] = useState('');
  const [contactPhone, setContactPhone] = useState('');
  const [totalAmount, setTotalAmount] = useState('');
  const [dueDate, setDueDate] = useState('');
  const [description, setDescription] = useState('');
  const [saveContact, setSaveContact] = useState(true);

  // Payment modal
  const [payingDebt, setPayingDebt] = useState(null);
  const [payWalletId, setPayWalletId] = useState('');
  const [payAmount, setPayAmount] = useState('');
  const [payNote, setPayNote] = useState('');

  // Invoice Modal
  const [invoiceDebt, setInvoiceDebt] = useState(null);

  const loadData = useCallback(async () => {
    setLoading(true);
    try {
      const [dRes, wRes, cRes] = await Promise.all([
        api.get('/debts'),
        api.get('/wallets'),
        api.get('/contacts'),
      ]);
      setDebts(dRes.data.debts || []);
      const wList = wRes.data.wallets || [];
      setWallets(wList);
      setContacts(cRes.data.contacts || []);
      setPayWalletId((prev) => {
        if (prev && wList.some((w) => String(w.id) === String(prev))) return prev;
        return wList.length ? String(wList[0].id) : '';
      });
    } catch (error) {
      toast.error(getApiErrorMessage(error, 'Gagal memuat data kasbon.'));
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    loadData();
  }, [loadData]);

  useEffect(() => {
    const handleSync = () => loadData();
    const handleVisibility = () => {
      if (document.visibilityState === 'visible') loadData();
    };
    window.addEventListener(DATA_CHANGED_EVENT, handleSync);
    document.addEventListener('visibilitychange', handleVisibility);
    return () => {
      window.removeEventListener(DATA_CHANGED_EVENT, handleSync);
      document.removeEventListener('visibilitychange', handleVisibility);
    };
  }, [loadData]);

  const openCreateDrawer = () => {
    setSelectedContactId('');
    setContactName('');
    setContactPhone('');
    setTotalAmount('');
    setDueDate('');
    setDescription('');
    setSaveContact(true);
    setDrawerOpen(true);
  };

  const handleSelectContact = (cid) => {
    setSelectedContactId(cid);
    const found = contacts.find((c) => String(c.id) === String(cid));
    if (found) {
      setContactName(found.name);
      setContactPhone(found.phone || '');
    }
  };

  const handleCreateDebt = async (e) => {
    e.preventDefault();
    if (submitting) return;
    setSubmitting(true);
    try {
      const { data } = await api.post('/debts', {
        type: activeTab,
        contactName,
        contactPhone,
        totalAmount: Number(totalAmount),
        dueDate: dueDate || null,
        description,
      });

      // Optionally save new contact to Contacts directory
      if (
        saveContact &&
        !selectedContactId &&
        contactName.trim() &&
        !contacts.some((c) => c.name.toLowerCase() === contactName.trim().toLowerCase())
      ) {
        await api
          .post('/contacts', {
            name: contactName.trim(),
            type: activeTab === 'receivable' ? 'customer' : 'supplier',
            phone: contactPhone.trim() || null,
          })
          .catch(() => {});
      }

      toast.success(data.message);
      setDrawerOpen(false);
      loadData();
    } catch (error) {
      toast.error(getApiErrorMessage(error));
    } finally {
      setSubmitting(false);
    }
  };

  const handlePaySubmit = async (e) => {
    e.preventDefault();
    if (!payingDebt || submitting) return;
    setSubmitting(true);
    try {
      const { data } = await api.post(`/debts/${payingDebt.id}/pay`, {
        walletId: Number(payWalletId),
        amount: Number(payAmount),
        note: payNote,
      });
      toast.success(data.message);
      setPayingDebt(null);
      setPayAmount('');
      setPayNote('');
      loadData();
    } catch (error) {
      toast.error(getApiErrorMessage(error));
    } finally {
      setSubmitting(false);
    }
  };

  const handleDelete = async (id) => {
    try {
      const { data } = await api.delete(`/debts/${id}`);
      toast.success(data.message);
      loadData();
    } catch (error) {
      toast.error(getApiErrorMessage(error));
    }
  };

  const tabDebts = useMemo(() => debts.filter((d) => d.type === activeTab), [debts, activeTab]);

  const visibleDebts = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    return tabDebts.filter((d) => {
      if (statusFilter && d.status !== statusFilter) return false;
      if (
        q &&
        !String(d.contact_name || '').toLowerCase().includes(q) &&
        !String(d.description || '').toLowerCase().includes(q)
      ) {
        return false;
      }
      return true;
    });
  }, [tabDebts, statusFilter, searchQuery]);

  const kpi = useMemo(() => {
    const unpaidSum = tabDebts
      .filter((d) => d.status !== 'paid')
      .reduce((acc, d) => acc + Number(d.remaining_amount || 0), 0);
    const activeCount = tabDebts.filter((d) => d.status !== 'paid').length;
    const paidSum = tabDebts.reduce(
      (acc, d) => acc + Math.max(0, Number(d.total_amount || 0) - Number(d.remaining_amount || 0)),
      0
    );
    return { unpaidSum, activeCount, paidSum };
  }, [tabDebts]);

  const logoSrc = store?.logo_url ? getAssetUrl(store.logo_url) : null;

  const columns = [
    {
      key: 'contact_name',
      header: activeTab === 'receivable' ? 'Pelanggan' : 'Supplier',
      render: (d) => (
        <div className="min-w-[160px]">
          <p className="font-semibold text-slate-900 text-sm">{d.contact_name}</p>
          <p className="text-xs text-slate-500 mt-0.5 truncate max-w-[240px]">
            {d.description || 'Tanpa keterangan'}
            {d.contact_phone ? ` • ${d.contact_phone}` : ''}
          </p>
        </div>
      ),
    },
    {
      key: 'due_date',
      header: 'Jatuh Tempo',
      render: (d) => {
        const isOverdue =
          d.status !== 'paid' && d.due_date && d.due_date < new Date().toISOString().slice(0, 10);
        return (
          <div className="whitespace-nowrap">
            <span
              className={`text-xs font-medium tabular-nums ${
                isOverdue ? 'text-rose-600 font-semibold' : 'text-slate-600'
              }`}
            >
              {d.due_date || '—'}
            </span>
            {isOverdue && (
              <p className="text-[10px] font-semibold text-rose-600 flex items-center gap-1 mt-0.5">
                <Clock className="w-3 h-3" /> Lewat jatuh tempo
              </p>
            )}
          </div>
        );
      },
    },
    {
      key: 'progress',
      header: 'Progres Pelunasan',
      render: (d) => {
        const total = Number(d.total_amount || 0);
        const rem = Number(d.remaining_amount || 0);
        const paid = Math.max(0, total - rem);
        const pct = total > 0 ? Math.min(100, Math.round((paid / total) * 100)) : 0;
        return (
          <div className="min-w-[150px] space-y-1">
            <div className="flex items-center justify-between text-[11px] tabular-nums">
              <span className="text-slate-500">Terbayar {pct}%</span>
              <span className="font-semibold text-slate-700">{formatIDR(total)}</span>
            </div>
            <div className="w-full h-2 rounded-full bg-slate-100 overflow-hidden">
              <div
                className={`h-full rounded-full transition-all ${
                  d.status === 'paid'
                    ? 'bg-emerald-500'
                    : pct > 0
                    ? 'bg-[#F06418]'
                    : 'bg-slate-200'
                }`}
                style={{ width: `${pct}%` }}
              />
            </div>
          </div>
        );
      },
    },
    {
      key: 'remaining_amount',
      header: 'Sisa Tagihan',
      align: 'right',
      render: (d) => (
        <span
          className={`font-bold text-sm tabular-nums whitespace-nowrap ${
            d.status === 'paid' ? 'text-emerald-600' : 'text-slate-900'
          }`}
        >
          {formatIDR(d.remaining_amount)}
        </span>
      ),
    },
    {
      key: 'status',
      header: 'Status',
      render: (d) => (
        <Badge
          tone={d.status === 'paid' ? 'emerald' : d.status === 'partial' ? 'amber' : 'rose'}
          dot
        >
          {d.status === 'paid' ? 'Lunas' : d.status === 'partial' ? 'Dicicil' : 'Belum Lunas'}
        </Badge>
      ),
    },
    {
      key: 'quick_actions',
      header: 'Aksi Cepat',
      align: 'right',
      render: (d) => (
        <div className="flex items-center justify-end gap-1.5">
          {d.status !== 'paid' && (
            <Button
              variant="secondary"
              size="xs"
              icon={HandCoins}
              onClick={() => {
                setPayingDebt(d);
                setPayAmount(String(d.remaining_amount));
                setPayNote('');
              }}
            >
              Cicil / Bayar
            </Button>
          )}
          {d.status !== 'paid' && d.contact_phone && (
            <a
              href={buildWhatsAppUrl({
                phone: d.contact_phone,
                contactName: d.contact_name,
                remainingAmount: d.remaining_amount,
                storeName: store?.name,
                dueDate: d.due_date,
                type: d.type,
              })}
              target="_blank"
              rel="noreferrer"
              title="Kirim Pengingat WA"
              className="inline-flex items-center gap-1 rounded-lg bg-emerald-50 hover:bg-emerald-100 text-emerald-700 border border-emerald-200 px-2.5 py-1.5 text-xs font-semibold transition-colors"
            >
              <MessageCircle className="w-3.5 h-3.5" />
              <span className="hidden sm:inline">WA</span>
            </a>
          )}
          <ActionMenu
            items={[
              {
                label: 'Nota Tagihan / Cetak',
                icon: FileText,
                onClick: () => setInvoiceDebt(d),
              },
              d.status !== 'paid' && {
                label: 'Catat Pembayaran / Cicilan',
                icon: HandCoins,
                onClick: () => {
                  setPayingDebt(d);
                  setPayAmount(String(d.remaining_amount));
                  setPayNote('');
                },
              },
              d.contact_phone && {
                label: 'Kirim Pengingat WA',
                icon: MessageCircle,
                href: buildWhatsAppUrl({
                  phone: d.contact_phone,
                  contactName: d.contact_name,
                  remainingAmount: d.remaining_amount,
                  storeName: store?.name,
                  dueDate: d.due_date,
                  type: d.type,
                }),
              },
              isOwner && {
                label: 'Hapus Catatan',
                icon: Trash2,
                danger: true,
                onClick: () => handleDelete(d.id),
              },
            ]}
          />
        </div>
      ),
    },
  ];

  const unpaidNum = Number(kpi.unpaidSum || 0);
  const paidNum = Number(kpi.paidSum || 0);
  const debtTotal = unpaidNum + paidNum;
  const paidPct = debtTotal > 0 ? Math.round((paidNum / debtTotal) * 100) : 0;

  return (
    <AppShell
      title="Hutang & Piutang (Kasbon)"
      subtitle="Pantau tagihan pelanggan dan hutang ke supplier lengkap dengan cicilan, nota digital, dan pengingat WhatsApp."
      actions={
        <Button variant="primary" size="sm" icon={Plus} onClick={openCreateDrawer}>
          Tambah Kasbon
        </Button>
      }
    >
      {/* Tabs + Info Tooltip */}
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div className="inline-flex items-center gap-1">
          {[
            { key: 'receivable', label: 'Piutang Pelanggan' },
            { key: 'payable', label: 'Hutang Supplier' },
          ].map((tab) => {
            const isSelected = activeTab === tab.key;
            return (
              <button
                key={tab.key}
                type="button"
                onClick={() => setActiveTab(tab.key)}
                className={`relative px-4 py-2 rounded-full text-xs sm:text-sm font-semibold whitespace-nowrap transition-colors cursor-pointer ${
                  isSelected ? 'text-[#0F4C36] font-bold' : 'text-stone-600 hover:text-[#0F4C36]'
                }`}
              >
                {isSelected && (
                  <motion.span
                    layoutId="kasbonTypeTab"
                    transition={{ type: 'spring', stiffness: 420, damping: 32 }}
                    className="absolute inset-0 rounded-full bg-[#A3D929] shadow-xs"
                  />
                )}
                <span className="relative z-10">{tab.label}</span>
              </button>
            );
          })}
        </div>

        <div className="flex items-center gap-1.5 text-xs text-stone-500">
          <span>Beda Piutang & Hutang?</span>
          <InfoTooltip
            title="Piutang vs Hutang"
            text="Piutang = uang pelanggan yang belum dibayar ke toko Anda (Anda menagih). Hutang = tagihan bahan/barang yang belum Anda bayar ke supplier."
          />
        </div>
      </div>

      {/* Hero Summary: Lime Pattern Card (7 cols) + Open Borderless Totals (5 cols) */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-5 items-stretch">
        <div className="lg:col-span-7 relative rounded-2xl sm:rounded-3xl bg-gradient-to-br from-[#B8EB46] via-[#A3D929] to-[#8EC41A] text-[#0F4C36] p-5 sm:p-6 shadow-[0_16px_38px_-14px_rgba(163,217,41,0.45)] overflow-hidden flex flex-col justify-between gap-4">
          <svg aria-hidden="true" className="pointer-events-none absolute inset-0 w-full h-full opacity-30">
            <defs>
              <pattern
                id="kasbonBasketweave"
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
            <rect width="100%" height="100%" fill="url(#kasbonBasketweave)" />
          </svg>
          <div
            aria-hidden="true"
            className="pointer-events-none absolute inset-0 bg-gradient-to-br from-[#B8EB46]/55 via-transparent to-[#8EC41A]/35"
          />

          <div className="relative z-10 flex items-start justify-between gap-2">
            <div className="min-w-0">
              <span className="text-[11px] font-bold uppercase tracking-[0.14em] text-[#0F4C36]/75 block">
                {activeTab === 'receivable' ? 'Sisa Piutang Belum Lunas' : 'Sisa Hutang Belum Lunas'}
              </span>
              <p className="text-[26px] sm:text-4xl font-extrabold text-[#0F4C36] tabular-nums tracking-tight mt-1 leading-tight">
                {formatIDR(kpi.unpaidSum)}
              </p>
            </div>
            <span className="rounded-full bg-[#0F4C36]/10 border border-[#0F4C36]/15 px-3 py-1 text-[11px] font-bold text-[#0F4C36] tabular-nums shrink-0">
              {kpi.activeCount} Aktif
            </span>
          </div>

          <div className="relative z-10 space-y-1.5">
            <div className="flex items-center justify-between text-[11px] font-semibold text-[#0F4C36]/80">
              <span>Progres Pelunasan Keseluruhan</span>
              <span className="tabular-nums font-bold text-[#0F4C36]">{paidPct}% Terbayar</span>
            </div>
            <div className="w-full h-2 rounded-full bg-[#0F4C36]/15 overflow-hidden">
              <div
                className="h-full bg-[#0F4C36] transition-all duration-500"
                style={{ width: `${paidPct}%` }}
              />
            </div>
          </div>
        </div>

        <div className="lg:col-span-5 flex flex-col justify-center px-1">
          <div className="divide-y divide-[#E6DFCE]">
            <div className="py-3.5 flex items-center justify-between gap-3">
              <div>
                <span className="text-xs font-semibold text-[#0F4C36] block">Total Sudah Terbayar</span>
                <span className="text-[11px] text-stone-500">Akumulasi cicilan & pelunasan</span>
              </div>
              <span className="text-base sm:text-lg font-extrabold text-emerald-700 tabular-nums">
                {formatIDR(kpi.paidSum)}
              </span>
            </div>

            <div className="py-3.5 flex items-center justify-between gap-3">
              <div>
                <span className="text-xs font-semibold text-[#0F4C36] block">Tagihan Berjalan</span>
                <span className="text-[11px] text-stone-500">Belum lunas & sedang dicicil</span>
              </div>
              <span className="text-base sm:text-lg font-extrabold text-[#D21624] tabular-nums">
                {kpi.activeCount} Tagihan
              </span>
            </div>
          </div>
        </div>
      </div>

      {/* Open Search & Status Bar */}
      <div className="flex flex-wrap items-center justify-between gap-2.5">
        <div className="relative flex-1 min-w-[200px] sm:max-w-sm">
          <Search className="w-3.5 h-3.5 text-stone-400 absolute left-3.5 top-1/2 -translate-y-1/2" />
          <input
            value={searchQuery}
            onChange={(e) => setSearchQuery(e.target.value)}
            placeholder="Cari nama kontak atau keterangan..."
            className="w-full rounded-full border border-[#E6DFCE] bg-white pl-9 pr-3.5 py-2 text-xs text-[#0F4C36] placeholder:text-stone-400 focus:outline-none focus:border-[#0F4C36]"
          />
        </div>

        <select
          value={statusFilter}
          onChange={(e) => setStatusFilter(e.target.value)}
          className="rounded-full border border-[#E6DFCE] px-3.5 py-2 text-xs font-semibold text-[#0F4C36] bg-white focus:outline-none focus:border-[#0F4C36]"
        >
          <option value="">Semua Status</option>
          <option value="unpaid">Belum Lunas</option>
          <option value="partial">Sedang Dicicil</option>
          <option value="paid">Sudah Lunas</option>
        </select>
      </div>

      {/* Desktop DataTable */}
      <Card padding="p-0" className="hidden md:block overflow-hidden">
        <DataTable
          columns={columns}
          data={visibleDebts}
          loading={loading}
          loadingText="Memuat daftar kasbon..."
          emptyState={
            <EmptyState
              icon={HandCoins}
              title={`Belum ada catatan ${
                activeTab === 'receivable' ? 'piutang pelanggan' : 'hutang supplier'
              }`}
              description={
                activeTab === 'receivable'
                  ? 'Catat pelanggan yang membeli secara kasbon atau tempo agar tidak lupa menagih lewat WhatsApp.'
                  : 'Catat tagihan belanja bahan baku ke supplier yang dibayar bertahap agar arus kas tetap terkontrol.'
              }
              actionLabel={
                activeTab === 'receivable'
                  ? 'Buat Catatan Piutang Pertama'
                  : 'Buat Catatan Hutang Pertama'
              }
              actionIcon={Plus}
              onAction={openCreateDrawer}
            />
          }
        />
      </Card>

      {/* Mobile Clean Feed List */}
      <div className="md:hidden">
        {loading ? (
          <Card className="py-12 text-center text-xs text-stone-500">Memuat daftar kasbon...</Card>
        ) : !visibleDebts.length ? (
          <Card padding="p-2">
            <EmptyState
              icon={HandCoins}
              title={`Belum ada catatan ${activeTab === 'receivable' ? 'piutang' : 'hutang'}`}
              description="Catat tagihan kasbon agar mudah dipantau."
              actionLabel="Tambah Kasbon"
              actionIcon={Plus}
              onAction={openCreateDrawer}
            />
          </Card>
        ) : (
          <div className="rounded-2xl bg-white border border-[#E6DFCE] divide-y divide-[#EFEAD8] overflow-hidden">
            {visibleDebts.map((d) => (
              <div key={d.id} className="p-4 space-y-2.5">
                <div className="flex items-start justify-between gap-2">
                  <div className="min-w-0">
                    <p className="font-bold text-sm text-[#0F4C36] truncate">{d.contact_name}</p>
                    <p className="text-[11px] text-stone-500 truncate">
                      {d.description || 'Tanpa keterangan'}
                      {d.due_date ? ` • Tempo ${d.due_date}` : ''}
                    </p>
                  </div>
                  <Badge
                    tone={d.status === 'paid' ? 'emerald' : d.status === 'partial' ? 'amber' : 'rose'}
                    dot
                  >
                    {d.status === 'paid' ? 'Lunas' : d.status === 'partial' ? 'Dicicil' : 'Belum'}
                  </Badge>
                </div>

                <div className="flex items-center justify-between gap-2">
                  <div>
                    <span className="text-[10.5px] text-stone-400 block">Sisa Tagihan</span>
                    <span className="text-sm font-extrabold text-[#0F4C36] tabular-nums">
                      {formatIDR(d.remaining_amount)}
                    </span>
                  </div>

                  <div className="flex items-center gap-1.5">
                    {d.status !== 'paid' && (
                      <Button
                        variant="primary"
                        size="xs"
                        icon={HandCoins}
                        onClick={() => {
                          setPayingDebt(d);
                          setPayAmount(String(d.remaining_amount));
                          setPayNote('');
                        }}
                      >
                        Bayar
                      </Button>
                    )}
                    {d.status !== 'paid' && d.contact_phone && (
                      <a
                        href={buildWhatsAppUrl({
                          phone: d.contact_phone,
                          contactName: d.contact_name,
                          remainingAmount: d.remaining_amount,
                          storeName: store?.name,
                          dueDate: d.due_date,
                          type: d.type,
                        })}
                        target="_blank"
                        rel="noreferrer"
                        className="inline-flex items-center justify-center w-8 h-8 rounded-lg bg-emerald-50 text-emerald-700 border border-emerald-200"
                      >
                        <MessageCircle className="w-3.5 h-3.5" />
                      </a>
                    )}
                    <ActionMenu
                      items={[
                        {
                          label: 'Nota Tagihan / Cetak',
                          icon: FileText,
                          onClick: () => setInvoiceDebt(d),
                        },
                        isOwner && {
                          label: 'Hapus Catatan',
                          icon: Trash2,
                          danger: true,
                          onClick: () => handleDelete(d.id),
                        },
                      ]}
                    />
                  </div>
                </div>
              </div>
            ))}
          </div>
        )}
      </div>

      {/* Slide-over Drawer: Create Debt */}
      <Drawer
        open={drawerOpen}
        onClose={() => setDrawerOpen(false)}
        title={activeTab === 'receivable' ? 'Catat Piutang Pelanggan' : 'Catat Hutang Supplier'}
        subtitle="Pilih dari Data Kontak tersimpan atau ketik nama baru secara langsung."
      >
        <form id="debt-form" onSubmit={handleCreateDebt} className="space-y-4">
          {contacts.length > 0 && (
            <div>
              <label className="block text-xs font-semibold text-slate-700 mb-1.5">
                Pilih dari Kontak Tersimpan (Opsional)
              </label>
              <select
                value={selectedContactId}
                onChange={(e) => handleSelectContact(e.target.value)}
                className="w-full rounded-[10px] border border-slate-200 px-3.5 py-2.5 text-sm bg-white focus:outline-none focus:border-[#F06418]"
              >
                <option value="">-- Ketik Nama Manual --</option>
                {contacts.map((c) => (
                  <option key={c.id} value={c.id}>
                    {c.name} {c.phone ? `(${c.phone})` : ''}
                  </option>
                ))}
              </select>
            </div>
          )}

          <div>
            <label className="block text-xs font-semibold text-slate-700 mb-1.5">
              {activeTab === 'receivable' ? 'Nama Pelanggan' : 'Nama Supplier'}
            </label>
            <input
              required
              value={contactName}
              onChange={(e) => setContactName(e.target.value)}
              placeholder="Contoh: Ibu Sari / CV Tepung Nusantara"
              className="w-full rounded-[10px] border border-slate-200 px-3.5 py-2.5 text-sm focus:outline-none focus:border-[#F06418]"
            />
          </div>

          <div>
            <label className="block text-xs font-semibold text-slate-700 mb-1.5">
              Nomor WhatsApp
            </label>
            <input
              value={contactPhone}
              onChange={(e) => setContactPhone(e.target.value)}
              placeholder="081234567890"
              className="w-full rounded-[10px] border border-slate-200 px-3.5 py-2.5 text-sm focus:outline-none focus:border-[#F06418]"
            />
          </div>

          <div className="grid grid-cols-2 gap-3">
            <div>
              <label className="block text-xs font-semibold text-slate-700 mb-1.5">
                Total Nominal (Rp)
              </label>
              <input
                type="number"
                min="1"
                required
                value={totalAmount}
                onChange={(e) => setTotalAmount(e.target.value)}
                placeholder="250000"
                className="w-full rounded-[10px] border border-slate-200 px-3.5 py-2.5 text-sm tabular-nums focus:outline-none focus:border-[#F06418]"
              />
            </div>
            <div>
              <label className="block text-xs font-semibold text-slate-700 mb-1.5">
                Jatuh Tempo
              </label>
              <input
                type="date"
                value={dueDate}
                onChange={(e) => setDueDate(e.target.value)}
                className="w-full rounded-[10px] border border-slate-200 px-3.5 py-2.5 text-sm focus:outline-none focus:border-[#F06418]"
              />
            </div>
          </div>

          <div>
            <label className="block text-xs font-semibold text-slate-700 mb-1.5">
              Keterangan Nota / Barang
            </label>
            <input
              value={description}
              onChange={(e) => setDescription(e.target.value)}
              placeholder="Contoh: Pesanan 40 box surabi keju"
              className="w-full rounded-[10px] border border-slate-200 px-3.5 py-2.5 text-sm focus:outline-none focus:border-[#F06418]"
            />
          </div>

          {!selectedContactId && (
            <label className="flex items-center gap-2 text-xs text-slate-600 cursor-pointer">
              <input
                type="checkbox"
                checked={saveContact}
                onChange={(e) => setSaveContact(e.target.checked)}
                className="rounded border-slate-300 text-[#F06418] focus:ring-[#F06418]"
              />
              <span>Simpan otomatis ke daftar Data Kontak untuk pemakaian berikutnya</span>
            </label>
          )}
        </form>

        <div className="mt-6 pt-4 border-t border-slate-100 flex items-center justify-end gap-2">
          <Button variant="secondary" onClick={() => setDrawerOpen(false)}>
            Batal
          </Button>
          <Button type="submit" form="debt-form" variant="primary" loading={submitting}>
            Simpan Kasbon
          </Button>
        </div>
      </Drawer>

      {/* Cicilan / Payment Modal */}
      <Modal
        open={Boolean(payingDebt)}
        onClose={() => setPayingDebt(null)}
        title={payingDebt ? `Catat Pembayaran — ${payingDebt.contact_name}` : ''}
        subtitle="Anda dapat mencatat pembayaran penuh atau cicilan sebagian. Saldo dompet akan otomatis diperbarui."
      >
        {payingDebt && (
          <form onSubmit={handlePaySubmit} className="space-y-4">
            <div className="rounded-xl bg-slate-50 border border-slate-200 p-3.5 flex items-center justify-between">
              <span className="text-xs text-slate-500">Sisa Tagihan Saat Ini</span>
              <span className="text-base font-bold text-[#F06418] tabular-nums">
                {formatIDR(payingDebt.remaining_amount)}
              </span>
            </div>

            <div>
              <label className="block text-xs font-semibold text-slate-700 mb-1.5">
                Pilih Dompet Kas
              </label>
              <select
                required
                value={payWalletId}
                onChange={(e) => setPayWalletId(e.target.value)}
                className="w-full rounded-[10px] border border-slate-200 px-3.5 py-2.5 text-sm bg-white focus:outline-none focus:border-[#F06418]"
              >
                {wallets.map((w) => (
                  <option key={w.id} value={w.id}>
                    {w.name} ({formatIDR(w.balance)})
                  </option>
                ))}
              </select>
            </div>

            <div>
              <div className="flex items-center justify-between mb-1.5">
                <label className="text-xs font-semibold text-slate-700">Nominal Bayar (Rp)</label>
                <button
                  type="button"
                  onClick={() => setPayAmount(String(payingDebt.remaining_amount))}
                  className="text-[11px] font-semibold text-[#F06418] hover:underline cursor-pointer"
                >
                  Bayar Lunas ({formatIDR(payingDebt.remaining_amount)})
                </button>
              </div>
              <input
                type="number"
                min="1"
                max={payingDebt.remaining_amount}
                required
                value={payAmount}
                onChange={(e) => setPayAmount(e.target.value)}
                className="w-full rounded-[10px] border border-slate-200 px-3.5 py-2.5 text-sm tabular-nums focus:outline-none focus:border-[#F06418]"
              />
            </div>

            <div>
              <label className="block text-xs font-semibold text-slate-700 mb-1.5">
                Catatan (Opsional)
              </label>
              <input
                value={payNote}
                onChange={(e) => setPayNote(e.target.value)}
                placeholder="Contoh: Cicilan ke-1 via transfer"
                className="w-full rounded-[10px] border border-slate-200 px-3.5 py-2.5 text-sm focus:outline-none focus:border-[#F06418]"
              />
            </div>

            {payingDebt.payments?.length > 0 && (
              <div className="rounded-xl bg-slate-50 border border-slate-200 p-3 space-y-1.5">
                <p className="text-[11px] font-semibold text-slate-500">Riwayat Cicilan Sebelumnya:</p>
                {payingDebt.payments.map((p) => (
                  <div key={p.id} className="flex justify-between text-xs text-slate-700">
                    <span>
                      {p.payment_date} • {p.wallet_name} {p.note ? `(${p.note})` : ''}
                    </span>
                    <span className="font-semibold tabular-nums">{formatIDR(p.amount)}</span>
                  </div>
                ))}
              </div>
            )}

            <div className="pt-2 flex items-center justify-end gap-2">
              <Button variant="secondary" onClick={() => setPayingDebt(null)}>
                Batal
              </Button>
              <Button type="submit" variant="primary" loading={submitting}>
                Konfirmasi Pembayaran
              </Button>
            </div>
          </form>
        )}
      </Modal>

      {/* Digital Invoice / Nota Tagihan Modal */}
      <Modal
        open={Boolean(invoiceDebt)}
        onClose={() => setInvoiceDebt(null)}
        title="Nota Tagihan Digital"
        subtitle="Unduh sebagai gambar atau cetak sebagai PDF untuk dikirimkan ke pelanggan."
        size="lg"
      >
        {invoiceDebt && (
          <div className="space-y-5">
            <div className="print-only-sheet rounded-xl border border-slate-200 bg-white p-6 space-y-5">
              {/* Store Kop */}
              <div className="flex flex-wrap items-start justify-between gap-4 pb-4 border-b-2 border-[#F06418]">
                <div className="flex items-center gap-3.5">
                  {logoSrc ? (
                    <img
                      src={logoSrc}
                      alt={store?.name}
                      className="w-14 h-14 rounded-xl object-cover border border-slate-200"
                    />
                  ) : (
                    <div className="w-12 h-12 rounded-xl bg-[#F06418] text-white font-bold text-lg flex items-center justify-center">
                      {(store?.name || 'K').charAt(0).toUpperCase()}
                    </div>
                  )}
                  <div>
                    <h3 className="text-lg font-bold text-slate-900 uppercase">
                      {store?.name || 'KasUs'}
                    </h3>
                    <p className="text-xs text-slate-500">{store?.address || '-'}</p>
                    <p className="text-xs text-slate-500">Telp / WA: {store?.phone || '-'}</p>
                  </div>
                </div>

                <div className="text-right">
                  <div className="inline-flex items-center gap-1.5 text-xs font-bold uppercase text-[#F06418]">
                    <Receipt className="w-4 h-4" />
                    <span>Nota Tagihan</span>
                  </div>
                  <p className="text-xs text-slate-500 mt-1 tabular-nums">
                    #INV-{String(invoiceDebt.id).padStart(4, '0')}
                  </p>
                  <Badge
                    tone={
                      invoiceDebt.status === 'paid'
                        ? 'emerald'
                        : invoiceDebt.status === 'partial'
                        ? 'amber'
                        : 'rose'
                    }
                    className="mt-1"
                  >
                    {invoiceDebt.status === 'paid'
                      ? 'Lunas'
                      : invoiceDebt.status === 'partial'
                      ? 'Dicicil'
                      : 'Belum Lunas'}
                  </Badge>
                </div>
              </div>

              {/* Contact Info */}
              <div className="rounded-xl bg-slate-50 border border-slate-200/80 p-4 flex flex-wrap justify-between gap-3">
                <div>
                  <p className="text-[11px] font-semibold uppercase text-slate-400">
                    {invoiceDebt.type === 'receivable' ? 'Ditagihkan Kepada' : 'Supplier'}
                  </p>
                  <p className="text-sm font-bold text-slate-900 mt-0.5">
                    {invoiceDebt.contact_name}
                  </p>
                  <p className="text-xs text-slate-500">
                    WA: {invoiceDebt.contact_phone || '-'}
                  </p>
                </div>
                <div className="text-right">
                  <p className="text-[11px] font-semibold uppercase text-slate-400">Jatuh Tempo</p>
                  <p className="text-sm font-semibold text-slate-800 mt-0.5 tabular-nums">
                    {invoiceDebt.due_date || 'Tidak ditentukan'}
                  </p>
                </div>
              </div>

              {/* Breakdown */}
              <div className="space-y-2.5 text-sm">
                <div className="flex justify-between py-1.5 border-b border-slate-100">
                  <span className="text-slate-500">Keterangan</span>
                  <span className="font-medium text-slate-900">
                    {invoiceDebt.description || 'Catatan Kasbon'}
                  </span>
                </div>
                <div className="flex justify-between py-1.5 border-b border-slate-100">
                  <span className="text-slate-500">Total Tagihan</span>
                  <span className="font-semibold text-slate-900 tabular-nums">
                    {formatIDR(invoiceDebt.total_amount)}
                  </span>
                </div>
                <div className="flex justify-between py-1.5 border-b border-slate-100">
                  <span className="text-slate-500">Sudah Dibayar</span>
                  <span className="font-semibold text-emerald-600 tabular-nums">
                    {formatIDR(
                      Math.max(
                        0,
                        Number(invoiceDebt.total_amount) - Number(invoiceDebt.remaining_amount)
                      )
                    )}
                  </span>
                </div>
                <div className="flex justify-between items-center rounded-xl bg-[#FFF0E6]/70 border border-[#F06418]/25 px-4 py-3">
                  <span className="font-bold text-slate-900">Sisa Tagihan</span>
                  <span className="text-lg font-bold text-[#F06418] tabular-nums">
                    {formatIDR(invoiceDebt.remaining_amount)}
                  </span>
                </div>
              </div>

              {invoiceDebt.payments?.length > 0 && (
                <div className="space-y-1.5">
                  <p className="text-xs font-semibold text-slate-700">Riwayat Cicilan:</p>
                  <div className="divide-y divide-slate-100 rounded-xl border border-slate-200">
                    {invoiceDebt.payments.map((p) => (
                      <div
                        key={p.id}
                        className="px-3.5 py-2 flex justify-between text-xs text-slate-700"
                      >
                        <span>
                          {p.payment_date} • {p.wallet_name} {p.note ? `(${p.note})` : ''}
                        </span>
                        <span className="font-semibold text-emerald-600 tabular-nums">
                          {formatIDR(p.amount)}
                        </span>
                      </div>
                    ))}
                  </div>
                </div>
              )}
            </div>

            <div className="no-print flex flex-wrap items-center justify-end gap-2">
              {invoiceDebt.contact_phone && invoiceDebt.status !== 'paid' && (
                <a
                  href={buildWhatsAppUrl({
                    phone: invoiceDebt.contact_phone,
                    contactName: invoiceDebt.contact_name,
                    remainingAmount: invoiceDebt.remaining_amount,
                    storeName: store?.name,
                    dueDate: invoiceDebt.due_date,
                    type: invoiceDebt.type,
                  })}
                  target="_blank"
                  rel="noreferrer"
                >
                  <Button variant="emerald" size="sm" icon={MessageCircle}>
                    Kirim Pengingat WA
                  </Button>
                </a>
              )}
              <Button
                variant="secondary"
                size="sm"
                icon={Download}
                onClick={() => downloadInvoicePng(invoiceDebt, store)}
              >
                Unduh Gambar (PNG)
              </Button>
              <Button
                variant="primary"
                size="sm"
                icon={Printer}
                onClick={() => window.print()}
              >
                Cetak / Simpan PDF
              </Button>
            </div>
          </div>
        )}
      </Modal>
    </AppShell>
  );
}
