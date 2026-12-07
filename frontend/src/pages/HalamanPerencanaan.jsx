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
import { api, formatIDR, getApiErrorMessage } from '../lib/klienApi';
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
  const [seedingDemo, setSeedingDemo] = useState(false);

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
      if (budgetList.length && !budgetCategoryId) {
        setBudgetCategoryId(String(budgetList[0].category_id));
      }
    } catch (error) {
      toast.error(getApiErrorMessage(error, 'Gagal memuat perencanaan keuangan.'));
    } finally {
      setLoading(false);
    }
  }, [month, year, budgetCategoryId]);

  useEffect(() => {
    loadPlanning();
  }, [loadPlanning]);

  const handleSaveBudget = async (e) => {
    e.preventDefault();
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

  const handleSeedDemo = async () => {
    setSeedingDemo(true);
    try {
      const { data } = await api.post('/store/seed-demo');
      toast.success(data.message);
      loadPlanning();
    } catch (error) {
      toast.error(getApiErrorMessage(error));
    } finally {
      setSeedingDemo(false);
    }
  };

  const configuredBudgets = budgets.filter((b) => b.amount_limit > 0);
  const totalLimit = configuredBudgets.reduce((a, b) => a + Number(b.amount_limit || 0), 0);
  const totalSpent = configuredBudgets.reduce((a, b) => a + Number(b.spent_amount || 0), 0);

  return (
    <AppShell
      title="Anggaran & Tagihan Rutin"
      subtitle="Batasi pengeluaran bulanan tiap kategori dan pasang pengingat tagihan rutin seperti listrik atau sewa."
      actions={
        <div className="flex flex-wrap items-center gap-2">
          <select
            value={month}
            onChange={(e) => setMonth(Number(e.target.value))}
            className="rounded-[10px] border border-slate-200 bg-white px-3 py-2 text-xs font-semibold text-slate-700"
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
            className="w-20 rounded-[10px] border border-slate-200 bg-white px-3 py-2 text-xs font-semibold text-slate-700 tabular-nums"
          />
          {isOwner && (
            <>
              <button
                type="button"
                onClick={() => setBillModalOpen(true)}
                className="inline-flex items-center gap-1.5 rounded-full bg-white/95 hover:bg-white text-[#111111] text-xs font-bold px-3.5 py-2 shadow-sm transition-colors cursor-pointer"
              >
                <Plus className="w-3.5 h-3.5 text-[#D21624]" />
                <span>Tambah Tagihan</span>
              </button>
              <button
                type="button"
                onClick={() => setBudgetModalOpen(true)}
                className="inline-flex items-center gap-1.5 rounded-full bg-[#111111] hover:bg-black text-white text-xs font-bold px-4 py-2 shadow-sm transition-colors cursor-pointer"
              >
                <PiggyBank className="w-3.5 h-3.5 text-[#1664B0]" />
                <span>Atur Anggaran</span>
              </button>
            </>
          )}
        </div>
      }
    >
      {loading ? (
        <Card className="py-14 flex items-center justify-center gap-2.5">
          <Loader2 className="w-5 h-5 animate-spin text-[#1664B0]" />
          <span className="text-sm font-medium text-slate-600">
            Memuat anggaran & tagihan rutin...
          </span>
        </Card>
      ) : (
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-5 items-start">
          {/* Budgets Section (7 cols) */}
          <Card className="lg:col-span-7 space-y-5">
            <CardHeader
              title={`Realisasi Anggaran — ${MONTH_NAMES[month - 1]} ${year}`}
              subtitle={
                configuredBudgets.length
                  ? `Terpakai ${formatIDR(totalSpent)} dari total batas ${formatIDR(totalLimit)}`
                  : 'Atur batas pengeluaran agar biaya usaha tidak membengkak.'
              }
              tooltip={
                <InfoTooltip
                  title="Fungsi Batas Anggaran"
                  text="Jika pengeluaran kategori mendekati 75%, bar berubah kuning. Jika melewati 100%, bar berubah merah sebagai peringatan."
                />
              }
              action={
                isOwner && (
                  <Button variant="soft" size="xs" icon={Plus} onClick={() => setBudgetModalOpen(true)}>
                    Atur Batas
                  </Button>
                )
              }
            />

            {!budgets.length ? (
              <EmptyState
                icon={PiggyBank}
                title="Belum ada kategori pengeluaran"
                description="Tambahkan kategori pengeluaran terlebih dahulu di menu Kategori Kas."
              />
            ) : (
              <div className="space-y-4">
                {budgets.map((b) => {
                  const barColor =
                    b.health === 'red'
                      ? 'bg-rose-500'
                      : b.health === 'yellow'
                      ? 'bg-[#D21624]'
                      : b.health === 'green'
                      ? 'bg-emerald-500'
                      : 'bg-slate-200';

                  return (
                    <div
                      key={b.category_id}
                      className="rounded-xl border border-[#D7CEC0] bg-[#EFE8DE] p-3.5 space-y-2"
                    >
                      <div className="flex flex-wrap items-center justify-between gap-2 text-xs">
                        <div className="flex items-center gap-2">
                          <span className="font-semibold text-slate-900">{b.category_name}</span>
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
                        <div className="flex items-center gap-2 tabular-nums">
                          <span className="text-slate-600">
                            <strong className="text-slate-900">{formatIDR(b.spent_amount)}</strong>{' '}
                            /{' '}
                            {b.amount_limit > 0 ? formatIDR(b.amount_limit) : 'Belum diatur'}
                          </span>
                          {isOwner && (
                            <button
                              type="button"
                              onClick={() => {
                                setBudgetCategoryId(String(b.category_id));
                                setAmountLimit(b.amount_limit > 0 ? String(b.amount_limit) : '');
                                setBudgetModalOpen(true);
                              }}
                              className="text-[11px] font-semibold text-[#1664B0] hover:underline cursor-pointer"
                            >
                              Ubah
                            </button>
                          )}
                        </div>
                      </div>
                      <div className="w-full h-2.5 rounded-full bg-[#EFE8DE] overflow-hidden">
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
          <Card className="lg:col-span-5 space-y-4">
            <CardHeader
              title="Daftar Tagihan Bulanan"
              subtitle="Pengingat otomatis muncul di Dashboard menjelang jatuh tempo."
              action={
                isOwner && (
                  <Button variant="soft" size="xs" icon={Plus} onClick={() => setBillModalOpen(true)}>
                    Tambah
                  </Button>
                )
              }
            />

            {!bills.length ? (
              <EmptyState
                icon={CalendarClock}
                title="Belum ada tagihan rutin"
                description="Catat tagihan tetap bulanan seperti listrik PLN, internet WiFi, atau sewa kios agar tidak telat bayar."
                actionLabel={isOwner ? 'Tambah Tagihan Pertama' : undefined}
                actionIcon={Plus}
                onAction={isOwner ? () => setBillModalOpen(true) : undefined}
                onSeedDemo={handleSeedDemo}
                seedingDemo={seedingDemo}
                className="py-8"
              />
            ) : (
              <div className="space-y-2.5">
                {bills.map((bill) => (
                  <div
                    key={bill.id}
                    className="rounded-xl bg-slate-50/70 border border-slate-200/70 p-3.5 flex items-center justify-between gap-2"
                  >
                    <div className="min-w-0">
                      <div className="flex items-center gap-2">
                        <BellRing className="w-3.5 h-3.5 text-[#1664B0] shrink-0" />
                        <p className="text-sm font-semibold text-slate-900 truncate">{bill.title}</p>
                      </div>
                      <p className="text-xs text-slate-500 mt-0.5 tabular-nums">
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
                                ? 'bg-emerald-50 text-emerald-700 border border-emerald-200'
                                : 'bg-slate-100 text-slate-500 border border-slate-200'
                            }`}
                          >
                            {bill.is_active ? 'Aktif' : 'Nonaktif'}
                          </button>
                          <button
                            type="button"
                            onClick={() => handleDeleteBill(bill.id)}
                            className="p-1.5 rounded-lg text-slate-400 hover:text-rose-600 hover:bg-rose-50 cursor-pointer"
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
              className="w-full rounded-[10px] border border-slate-200 px-3.5 py-2.5 text-sm bg-white focus:outline-none focus:border-[#1664B0]"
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
              className="w-full rounded-[10px] border border-slate-200 px-3.5 py-2.5 text-sm tabular-nums focus:outline-none focus:border-[#1664B0]"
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
              className="w-full rounded-[10px] border border-slate-200 px-3.5 py-2.5 text-sm focus:outline-none focus:border-[#1664B0]"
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
                className="w-full rounded-[10px] border border-slate-200 px-3.5 py-2.5 text-sm tabular-nums focus:outline-none focus:border-[#1664B0]"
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
                className="w-full rounded-[10px] border border-slate-200 px-3.5 py-2.5 text-sm tabular-nums focus:outline-none focus:border-[#1664B0]"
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
