import { useEffect, useState, useCallback } from 'react';
import { PiggyBank, BellRing, Plus, Trash2, Loader2, CalendarClock } from 'lucide-react';
import { toast } from 'sonner';
import AppShell from '../components/KerangkaAplikasi';
import {
  Card,
  CardHeader,
  Button,
  Badge,
  Modal,
  EmptyState,
  InfoTooltip,
} from '../components/ui/indeks';
import { api, DATA_CHANGED_EVENT, formatIDR, getApiErrorMessage } from '../lib/klienApi';
import { useAuth } from '../context/KonteksAutentikasi';

const MONTH_NAMES = [
  'Januari',
  'Februari',
  'Maret',
  'April',
  'Mei',
  'Juni',
  'Juli',
  'Agustus',
  'September',
  'Oktober',
  'November',
  'Desember',
];

export default function PlanningPage() {
  const { isOwner } = useAuth();
  const now = new Date();
  const [month, setMonth] = useState(now.getMonth() + 1);
  const [year, setYear] = useState(now.getFullYear());

  const [budgets, setBudgets] = useState([]);
  const [bills, setBills] = useState([]);
  const [loading, setLoading] = useState(true);
  const [submitting, setSubmitting] = useState(false);

  // Modals
  const [budgetModalOpen, setBudgetModalOpen] = useState(false);
  const [budgetCategoryId, setBudgetCategoryId] = useState('');
  const [amountLimit, setAmountLimit] = useState('');

  const [billModalOpen, setBillModalOpen] = useState(false);
  const [billTitle, setBillTitle] = useState('');
  const [billAmount, setBillAmount] = useState('');
  const [billDueDay, setBillDueDay] = useState('15');

  const loadPlanning = useCallback(async () => {
    setLoading(true);
    try {
      const [bRes, billRes] = await Promise.all([
        api.get(`/planning/budgets?month=${month}&year=${year}`),
        api.get('/planning/bills'),
      ]);
      const budgetList = bRes.data.budgets || [];
      setBudgets(budgetList);
      setBills(billRes.data.bills || []);
      setBudgetCategoryId((prev) => {
        if (prev && budgetList.some((b) => String(b.category_id) === String(prev))) return prev;
        return budgetList.length ? String(budgetList[0].category_id) : '';
      });
    } catch (error) {
      toast.error(getApiErrorMessage(error, 'Gagal memuat perencanaan keuangan.'));
    } finally {
      setLoading(false);
    }
  }, [month, year]);

  useEffect(() => {
    loadPlanning();
  }, [loadPlanning]);

  useEffect(() => {
    const handleSync = () => loadPlanning();
    const handleVisibility = () => {
      if (document.visibilityState === 'visible') loadPlanning();
    };
    window.addEventListener(DATA_CHANGED_EVENT, handleSync);
    document.addEventListener('visibilitychange', handleVisibility);
    return () => {
      window.removeEventListener(DATA_CHANGED_EVENT, handleSync);
      document.removeEventListener('visibilitychange', handleVisibility);
    };
  }, [loadPlanning]);

  const handleSaveBudget = async (e) => {
    e.preventDefault();
    if (submitting) return;
    setSubmitting(true);
    try {
      const { data } = await api.post('/planning/budgets', {
        categoryId: Number(budgetCategoryId),
        amountLimit: Number(amountLimit),
        month,
        year,
      });
      toast.success(data.message);
      setAmountLimit('');
      setBudgetModalOpen(false);
      loadPlanning();
    } catch (error) {
      toast.error(getApiErrorMessage(error));
    } finally {
      setSubmitting(false);
    }
  };

  const handleCreateBill = async (e) => {
    e.preventDefault();
    if (submitting) return;
    setSubmitting(true);
    try {
      const { data } = await api.post('/planning/bills', {
        title: billTitle,
        amount: Number(billAmount),
        dueDay: Number(billDueDay),
      });
      toast.success(data.message);
      setBillTitle('');
      setBillAmount('');
      setBillModalOpen(false);
      loadPlanning();
    } catch (error) {
      toast.error(getApiErrorMessage(error));
    } finally {
      setSubmitting(false);
    }
  };

  const handleToggleBill = async (bill) => {
    try {
      await api.patch(`/planning/bills/${bill.id}`, { isActive: !bill.is_active });
      loadPlanning();
    } catch (error) {
      toast.error(getApiErrorMessage(error));
    }
  };

  const handleDeleteBill = async (id) => {
    try {
      await api.delete(`/planning/bills/${id}`);
      toast.success('Tagihan dihapus.');
      loadPlanning();
    } catch (error) {
      toast.error(getApiErrorMessage(error));
    }
  };

  const configuredBudgets = budgets.filter((b) => b.amount_limit > 0);
  const totalLimit = configuredBudgets.reduce((a, b) => a + Number(b.amount_limit || 0), 0);
  const totalSpent = configuredBudgets.reduce((a, b) => a + Number(b.spent_amount || 0), 0);
  const overallPct = totalLimit > 0 ? Math.min(100, Math.round((totalSpent / totalLimit) * 100)) : 0;
  const activeBillsCount = bills.filter((b) => b.is_active).length;

  return (
    <AppShell
      title="Anggaran & Tagihan Rutin"
      subtitle="Batasi pengeluaran bulanan tiap kategori dan pasang pengingat tagihan rutin."
      actions={
        <div className="flex flex-wrap items-center gap-2">
          <select
            value={month}
            onChange={(e) => setMonth(Number(e.target.value))}
            className="rounded-xl border border-[#E6DFCE] bg-white px-3 py-2 text-xs font-semibold text-[#0F4C36] focus:outline-none focus:border-[#0F4C36]"
          >
            {MONTH_NAMES.map((mName, idx) => (
              <option key={idx + 1} value={idx + 1}>
                {mName}
              </option>
            ))}
          </select>
          <input
            type="number"
            value={year}
            onChange={(e) => setYear(Number(e.target.value))}
            className="w-20 rounded-xl border border-[#E6DFCE] bg-white px-3 py-2 text-xs font-semibold text-[#0F4C36] tabular-nums focus:outline-none focus:border-[#0F4C36]"
          />
          {isOwner && (
            <>
              <Button variant="secondary" size="sm" icon={Plus} onClick={() => setBillModalOpen(true)}>
                <span className="hidden sm:inline">Tagihan</span>
              </Button>
              <Button variant="primary" size="sm" icon={PiggyBank} onClick={() => setBudgetModalOpen(true)}>
                Atur Anggaran
              </Button>
            </>
          )}
        </div>
      }
    >
      {loading ? (
        <Card className="py-14 flex items-center justify-center gap-2.5">
          <Loader2 className="w-5 h-5 animate-spin text-[#0F4C36]" />
          <span className="text-sm font-medium text-stone-600">
            Memuat anggaran & tagihan rutin...
          </span>
        </Card>
      ) : (
        <div className="space-y-6">
          {/* Unified Lime Hero Summary */}
          <div className="relative rounded-2xl sm:rounded-3xl bg-gradient-to-br from-[#B8EB46] via-[#A3D929] to-[#8EC41A] text-[#0F4C36] p-5 sm:p-7 shadow-[0_18px_40px_-14px_rgba(163,217,41,0.45)] overflow-hidden flex flex-col md:flex-row md:items-center justify-between gap-5">
            <svg aria-hidden="true" className="pointer-events-none absolute inset-0 w-full h-full opacity-30">
              <defs>
                <pattern
                  id="planBasketweave"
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
              <rect width="100%" height="100%" fill="url(#planBasketweave)" />
            </svg>
            <div
              aria-hidden="true"
              className="pointer-events-none absolute inset-0 bg-gradient-to-br from-[#B8EB46]/55 via-transparent to-[#8EC41A]/35"
            />

            <div className="relative z-10 min-w-0 flex-1 space-y-2">
              <div className="flex items-center gap-2 flex-wrap">
                <span className="text-[11px] font-bold uppercase tracking-[0.14em] text-[#0F4C36]/75">
                  Realisasi Anggaran • {MONTH_NAMES[month - 1]} {year}
                </span>
                <span className="rounded-full bg-[#0F4C36]/10 border border-[#0F4C36]/15 px-2.5 py-0.5 text-[10.5px] font-bold text-[#0F4C36]">
                  {activeBillsCount} Tagihan Rutin Aktif
                </span>
              </div>
              <div className="flex items-baseline gap-2 flex-wrap">
                <p className="text-[26px] sm:text-4xl font-extrabold text-[#0F4C36] tabular-nums tracking-tight leading-tight">
                  {formatIDR(totalSpent)}
                </p>
                <span className="text-xs sm:text-sm font-semibold text-[#0F4C36]/75 tabular-nums">
                  / {totalLimit > 0 ? formatIDR(totalLimit) : 'Belum ada batas'}
                </span>
              </div>
              <div className="w-full max-w-md h-2 rounded-full bg-[#0F4C36]/15 overflow-hidden">
                <div
                  className="h-full bg-[#0F4C36] transition-all duration-500"
                  style={{ width: `${overallPct}%` }}
                />
              </div>
            </div>

            {isOwner && (
              <div className="relative z-10 flex flex-wrap items-center gap-2 shrink-0">
                <button
                  type="button"
                  onClick={() => setBillModalOpen(true)}
                  className="inline-flex items-center gap-1.5 rounded-xl bg-white/75 hover:bg-white text-[#0F4C36] text-xs font-bold px-4 py-2.5 shadow-xs transition-colors cursor-pointer"
                >
                  <Plus className="w-3.5 h-3.5" />
                  <span>Tambah Tagihan</span>
                </button>
                <button
                  type="button"
                  onClick={() => setBudgetModalOpen(true)}
                  className="inline-flex items-center gap-1.5 rounded-xl bg-[#0F4C36] hover:bg-[#146346] text-[#A3D929] text-xs font-bold px-4 py-2.5 shadow-sm transition-colors cursor-pointer"
                >
                  <PiggyBank className="w-3.5 h-3.5" />
                  <span>Atur Batas</span>
                </button>
              </div>
            )}
          </div>

          {/* Clean 2-Column Open Lists (No nested boxes!) */}
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
            {/* Budgets Section (7 cols) */}
            <Card padding="p-0" className="lg:col-span-7 overflow-hidden">
              <div className="p-5 pb-3.5 border-b border-[#EFEAD8]">
                <CardHeader
                  title="Batas Anggaran per Kategori"
                  subtitle="Kontrol pengeluaran agar biaya usaha tetap sehat."
                  tooltip={
                    <InfoTooltip
                      title="Fungsi Batas Anggaran"
                      text="Jika pengeluaran kategori mendekati 75%, bar berubah kuning. Jika melewati 100%, bar berubah merah sebagai peringatan."
                    />
                  }
                />
              </div>

              {!budgets.length ? (
                <EmptyState
                  icon={PiggyBank}
                  title="Belum ada kategori pengeluaran"
                  description="Tambahkan kategori pengeluaran terlebih dahulu di menu Kategori Kas."
                />
              ) : (
                <div className="divide-y divide-[#EFEAD8]">
                  {budgets.map((b) => {
                    const barColor =
                      b.health === 'red'
                        ? 'bg-[#D21624]'
                        : b.health === 'yellow'
                          ? 'bg-amber-500'
                          : b.health === 'green'
                            ? 'bg-emerald-500'
                            : 'bg-stone-200';

                    return (
                      <div key={b.category_id} className="px-5 py-4 space-y-2 hover:bg-[#FAF7E8]/50 transition-colors">
                        <div className="flex flex-wrap items-center justify-between gap-2 text-xs">
                          <div className="flex items-center gap-2">
                            <span className="font-bold text-sm text-[#0F4C36]">{b.category_name}</span>
                            {b.amount_limit > 0 && (
                              <Badge
                                tone={
                                  b.health === 'red'
                                    ? 'rose'
                                    : b.health === 'yellow'
                                      ? 'amber'
                                      : 'emerald'
                                }
                              >
                                {b.percentage}%
                              </Badge>
                            )}
                          </div>
                          <div className="flex items-center gap-2.5 tabular-nums">
                            <span className="text-stone-500">
                              <strong className="text-[#0F4C36]">{formatIDR(b.spent_amount)}</strong>{' '}
                              / {b.amount_limit > 0 ? formatIDR(b.amount_limit) : 'Belum diatur'}
                            </span>
                            {isOwner && (
                              <button
                                type="button"
                                onClick={() => {
                                  setBudgetCategoryId(String(b.category_id));
                                  setAmountLimit(b.amount_limit > 0 ? String(b.amount_limit) : '');
                                  setBudgetModalOpen(true);
                                }}
                                className="text-[11px] font-bold text-[#0F4C36] bg-[#A3D929]/30 hover:bg-[#A3D929]/55 px-2 py-0.5 rounded-md cursor-pointer transition-colors"
                              >
                                Ubah
                              </button>
                            )}
                          </div>
                        </div>
                        <div className="w-full h-2 rounded-full bg-[#EFEAD8] overflow-hidden">
                          <div
                            className={`h-full rounded-full transition-all duration-300 ${barColor}`}
                            style={{
                              width: `${b.amount_limit > 0 ? Math.min(100, b.percentage) : 0}%`,
                            }}
                          />
                        </div>
                      </div>
                    );
                  })}
                </div>
              )}
            </Card>

            {/* Recurring Bills Section (5 cols) */}
            <Card padding="p-0" className="lg:col-span-5 overflow-hidden">
              <div className="p-5 pb-3.5 border-b border-[#EFEAD8]">
                <CardHeader
                  title="Daftar Tagihan Bulanan"
                  subtitle="Pengingat otomatis muncul di Dashboard."
                  action={
                    isOwner && (
                      <Button variant="soft" size="xs" icon={Plus} onClick={() => setBillModalOpen(true)}>
                        Tambah
                      </Button>
                    )
                  }
                />
              </div>

              {!bills.length ? (
                <EmptyState
                  icon={CalendarClock}
                  title="Belum ada tagihan rutin"
                  description="Catat tagihan tetap bulanan seperti listrik PLN, internet WiFi, atau sewa kios agar tidak telat bayar."
                  actionLabel={isOwner ? 'Tambah Tagihan Pertama' : undefined}
                  actionIcon={Plus}
                  onAction={isOwner ? () => setBillModalOpen(true) : undefined}
                  className="py-8"
                />
              ) : (
                <div className="divide-y divide-[#EFEAD8]">
                  {bills.map((bill) => (
                    <div
                      key={bill.id}
                      className="px-5 py-3.5 flex items-center justify-between gap-2 hover:bg-[#FAF7E8]/50 transition-colors"
                    >
                      <div className="min-w-0">
                        <div className="flex items-center gap-2">
                          <BellRing className="w-3.5 h-3.5 text-[#0F4C36] shrink-0" />
                          <p className="text-sm font-bold text-[#0F4C36] truncate">{bill.title}</p>
                        </div>
                        <p className="text-xs text-stone-500 mt-0.5 tabular-nums">
                          {formatIDR(bill.amount)} • Setiap tgl {bill.due_day}
                        </p>
                      </div>
                      <div className="flex items-center gap-2 shrink-0">
                        {isOwner ? (
                          <>
                            <button
                              type="button"
                              onClick={() => handleToggleBill(bill)}
                              className={`text-[11px] font-semibold px-2.5 py-1 rounded-full cursor-pointer transition-colors ${
                                bill.is_active
                                  ? 'bg-[#A3D929]/30 text-[#0F4C36] border border-[#A3D929]/60'
                                  : 'bg-stone-100 text-stone-500 border border-stone-200'
                              }`}
                            >
                              {bill.is_active ? 'Aktif' : 'Nonaktif'}
                            </button>
                            <button
                              type="button"
                              onClick={() => handleDeleteBill(bill.id)}
                              className="p-1.5 rounded-lg text-stone-400 hover:text-rose-600 hover:bg-rose-50 cursor-pointer"
                            >
                              <Trash2 className="w-4 h-4" />
                            </button>
                          </>
                        ) : (
                          <Badge tone={bill.is_active ? 'emerald' : 'slate'}>
                            {bill.is_active ? 'Aktif' : 'Nonaktif'}
                          </Badge>
                        )}
                      </div>
                    </div>
                  ))}
                </div>
              )}
            </Card>
          </div>
        </div>
      )}

      {/* Modal Set Budget */}
      <Modal
        open={budgetModalOpen}
        onClose={() => setBudgetModalOpen(false)}
        title="Atur Batas Anggaran Bulanan"
        subtitle={`Periode ${MONTH_NAMES[month - 1]} ${year}`}
      >
        <form onSubmit={handleSaveBudget} className="space-y-4">
          <div>
            <label className="block text-xs font-semibold text-slate-700 mb-1.5">
              Kategori Pengeluaran
            </label>
            <select
              value={budgetCategoryId}
              onChange={(e) => setBudgetCategoryId(e.target.value)}
              className="w-full rounded-[10px] border border-slate-200 px-3.5 py-2.5 text-sm bg-white focus:outline-none focus:border-[#F06418]"
            >
              {budgets.map((b) => (
                <option key={b.category_id} value={b.category_id}>
                  {b.category_name}
                </option>
              ))}
            </select>
          </div>
          <div>
            <label className="block text-xs font-semibold text-slate-700 mb-1.5">
              Batas Maksimal per Bulan (Rp)
            </label>
            <input
              type="number"
              min="1"
              required
              value={amountLimit}
              onChange={(e) => setAmountLimit(e.target.value)}
              placeholder="2000000"
              className="w-full rounded-[10px] border border-slate-200 px-3.5 py-2.5 text-sm tabular-nums focus:outline-none focus:border-[#F06418]"
            />
          </div>
          <div className="pt-2 flex justify-end gap-2">
            <Button variant="secondary" onClick={() => setBudgetModalOpen(false)}>
              Batal
            </Button>
            <Button type="submit" variant="primary" loading={submitting}>
              Simpan Batas Anggaran
            </Button>
          </div>
        </form>
      </Modal>

      {/* Modal Add Recurring Bill */}
      <Modal
        open={billModalOpen}
        onClose={() => setBillModalOpen(false)}
        title="Tambah Tagihan Rutin Bulanan"
        subtitle="Kami akan mengingatkan Anda di Dashboard sebelum tanggal jatuh tempo."
      >
        <form onSubmit={handleCreateBill} className="space-y-4">
          <div>
            <label className="block text-xs font-semibold text-slate-700 mb-1.5">
              Nama Tagihan
            </label>
            <input
              required
              value={billTitle}
              onChange={(e) => setBillTitle(e.target.value)}
              placeholder="Contoh: Listrik PLN / Sewa Kios / WiFi"
              className="w-full rounded-[10px] border border-slate-200 px-3.5 py-2.5 text-sm focus:outline-none focus:border-[#F06418]"
            />
          </div>
          <div className="grid grid-cols-2 gap-3">
            <div>
              <label className="block text-xs font-semibold text-slate-700 mb-1.5">
                Perkiraan Nominal (Rp)
              </label>
              <input
                type="number"
                min="1"
                required
                value={billAmount}
                onChange={(e) => setBillAmount(e.target.value)}
                placeholder="450000"
                className="w-full rounded-[10px] border border-slate-200 px-3.5 py-2.5 text-sm tabular-nums focus:outline-none focus:border-[#F06418]"
              />
            </div>
            <div>
              <label className="block text-xs font-semibold text-slate-700 mb-1.5">
                Tanggal Jatuh Tempo (1–31)
              </label>
              <input
                type="number"
                min="1"
                max="31"
                required
                value={billDueDay}
                onChange={(e) => setBillDueDay(e.target.value)}
                className="w-full rounded-[10px] border border-slate-200 px-3.5 py-2.5 text-sm tabular-nums focus:outline-none focus:border-[#F06418]"
              />
            </div>
          </div>
          <div className="pt-2 flex justify-end gap-2">
            <Button variant="secondary" onClick={() => setBillModalOpen(false)}>
              Batal
            </Button>
            <Button type="submit" variant="primary" loading={submitting}>
              Simpan Tagihan
            </Button>
          </div>
        </form>
      </Modal>
    </AppShell>
  );
}
