import { useEffect, useState, useCallback } from 'react';
import { motion } from 'framer-motion';
import {
  FileDown,
  FileSpreadsheet,
  Printer,
  Loader2,
  FileBarChart2,
} from 'lucide-react';
import { toast } from 'sonner';
import AppShell from '../components/KerangkaAplikasi';
import { Card, Button, Badge } from '../components/ui/indeks';
import { api, DATA_CHANGED_EVENT, formatIDR, getApiErrorMessage, getAssetUrl } from '../lib/klienApi';

const MONTH_OPTIONS = [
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

const REPORT_TABS = [
  { id: 'profit-loss', label: 'Laba Rugi' },
  { id: 'cash-flow', label: 'Arus Kas (Cash Flow)' },
  { id: 'ledger', label: 'Buku Besar per Kategori' },
  { id: 'aging', label: 'Umur Piutang & Hutang' },
];

export default function ReportsPage() {
  const now = new Date();
  const [activeTab, setActiveTab] = useState('profit-loss');
  const [month, setMonth] = useState(now.getMonth() + 1);
  const [year, setYear] = useState(now.getFullYear());
  const [ledgerCategoryId, setLedgerCategoryId] = useState('');

  const [plData, setPlData] = useState(null);
  const [cfData, setCfData] = useState(null);
  const [ledgerData, setLedgerData] = useState(null);
  const [agingData, setAgingData] = useState(null);

  const [loading, setLoading] = useState(true);
  const [exporting, setExporting] = useState('');

  const loadActiveReport = useCallback(async () => {
    setLoading(true);
    try {
      if (activeTab === 'profit-loss') {
        const { data } = await api.get(`/reports/profit-loss?month=${month}&year=${year}`);
        setPlData(data);
      } else if (activeTab === 'cash-flow') {
        const { data } = await api.get(`/reports/cash-flow?month=${month}&year=${year}`);
        setCfData(data);
      } else if (activeTab === 'ledger') {
        const q = ledgerCategoryId ? `&categoryId=${ledgerCategoryId}` : '';
        const { data } = await api.get(`/reports/ledger?month=${month}&year=${year}${q}`);
        setLedgerData(data);
      } else if (activeTab === 'aging') {
        const { data } = await api.get('/reports/aging');
        setAgingData(data);
      }
    } catch (error) {
      toast.error(getApiErrorMessage(error, 'Gagal memuat laporan keuangan.'));
    } finally {
      setLoading(false);
    }
  }, [activeTab, month, year, ledgerCategoryId]);

  useEffect(() => {
    loadActiveReport();
  }, [loadActiveReport]);

  useEffect(() => {
    const handleSync = () => loadActiveReport();
    const handleVisibility = () => {
      if (document.visibilityState === 'visible') loadActiveReport();
    };
    window.addEventListener(DATA_CHANGED_EVENT, handleSync);
    document.addEventListener('visibilitychange', handleVisibility);
    return () => {
      window.removeEventListener(DATA_CHANGED_EVENT, handleSync);
      document.removeEventListener('visibilitychange', handleVisibility);
    };
  }, [loadActiveReport]);

  const handleDownload = async (format) => {
    setExporting(format);
    try {
      const ext = format === 'pdf' ? 'pdf' : 'xlsx';
      const response = await api.get(`/reports/export/${format}?month=${month}&year=${year}`, {
        responseType: 'blob',
      });
      const blobUrl = window.URL.createObjectURL(new Blob([response.data]));
      const link = document.createElement('a');
      link.href = blobUrl;
      link.setAttribute('download', `Laporan-Keuangan-${month}-${year}.${ext}`);
      document.body.appendChild(link);
      link.click();
      link.remove();
      window.URL.revokeObjectURL(blobUrl);
      toast.success(`Laporan ${format.toUpperCase()} berhasil diunduh!`);
    } catch (error) {
      toast.error(getApiErrorMessage(error, `Gagal mengunduh ${format.toUpperCase()}.`));
    } finally {
      setExporting('');
    }
  };

  const activeStore =
    (activeTab === 'profit-loss' && plData?.store) ||
    (activeTab === 'cash-flow' && cfData?.store) ||
    (activeTab === 'ledger' && ledgerData?.store) ||
    (activeTab === 'aging' && agingData?.store) ||
    null;

  const logoSrc = activeStore?.logo_url ? getAssetUrl(activeStore.logo_url) : null;

  const reportDocTitle =
    activeTab === 'profit-loss'
      ? 'LAPORAN LABA RUGI'
      : activeTab === 'cash-flow'
      ? 'LAPORAN ARUS KAS (CASH FLOW)'
      : activeTab === 'ledger'
      ? 'BUKU BESAR PER KATEGORI'
      : 'LAPORAN UMUR PIUTANG & HUTANG (AGING REPORT)';

  const periodSubtitle =
    activeTab === 'aging'
      ? `Posisi Per Tanggal ${agingData?.asOfDate || '-'}`
      : `Periode ${MONTH_OPTIONS[month - 1] || month} ${year}`;

  const printedDateLabel = new Intl.DateTimeFormat('id-ID', {
    day: '2-digit',
    month: 'long',
    year: 'numeric',
  }).format(new Date());

  const plIncomeRows = (plData?.categoryBreakdown || []).filter((item) => item.type === 'in');
  const plExpenseRows = (plData?.categoryBreakdown || []).filter((item) => item.type === 'out');

  return (
    <AppShell
      title="Laporan Keuangan"
      subtitle="Pratinjau dokumen siap cetak (A4) lengkap dengan Kop Surat toko, ekspor PDF, dan Excel."
      actions={
        <div className="flex flex-wrap items-center justify-end gap-1.5 sm:gap-2">
          {activeTab !== 'aging' && (
            <>
              <select
                value={month}
                onChange={(e) => setMonth(Number(e.target.value))}
                className="rounded-xl border border-[#E6DFCE] bg-white px-2.5 py-1.5 text-xs font-semibold text-[#0F4C36] focus:outline-none focus:border-[#0F4C36]"
              >
                {MONTH_OPTIONS.map((mName, idx) => (
                  <option key={idx + 1} value={idx + 1}>
                    {mName}
                  </option>
                ))}
              </select>
              <input
                type="number"
                value={year}
                onChange={(e) => setYear(Number(e.target.value))}
                className="w-18 rounded-xl border border-[#E6DFCE] bg-white px-2.5 py-1.5 text-xs font-semibold text-[#0F4C36] tabular-nums focus:outline-none focus:border-[#0F4C36]"
              />
            </>
          )}
          <Button variant="secondary" size="sm" icon={Printer} onClick={() => window.print()}>
            Cetak A4
          </Button>
          <Button
            variant="primary"
            size="sm"
            icon={FileDown}
            loading={exporting === 'pdf'}
            onClick={() => handleDownload('pdf')}
          >
            PDF
          </Button>
          <Button
            variant="emerald"
            size="sm"
            icon={FileSpreadsheet}
            loading={exporting === 'excel'}
            onClick={() => handleDownload('excel')}
          >
            Excel
          </Button>
        </div>
      }
    >
      {/* Report Type Tabs */}
      <div className="no-print flex flex-wrap items-center justify-between gap-3">
        <div className="flex items-center gap-1 overflow-x-auto [&::-webkit-scrollbar]:hidden">
          {REPORT_TABS.map((t) => {
            const isSelected = activeTab === t.id;
            return (
              <button
                key={t.id}
                type="button"
                onClick={() => setActiveTab(t.id)}
                className={`relative px-3.5 py-2 rounded-full text-xs font-semibold whitespace-nowrap shrink-0 transition-colors cursor-pointer ${
                  isSelected ? 'text-[#0F4C36] font-bold' : 'text-stone-600 hover:text-[#0F4C36]'
                }`}
              >
                {isSelected && (
                  <motion.span
                    layoutId="reportTypeTab"
                    transition={{ type: 'spring', stiffness: 420, damping: 32 }}
                    className="absolute inset-0 rounded-full bg-[#A3D929] shadow-xs"
                  />
                )}
                <span className="relative z-10">{t.label}</span>
              </button>
            );
          })}
        </div>

        {activeTab === 'ledger' && ledgerData?.categories && (
          <select
            value={ledgerCategoryId}
            onChange={(e) => setLedgerCategoryId(e.target.value)}
            className="rounded-full border border-[#E6DFCE] bg-white px-3.5 py-2 text-xs font-semibold text-[#0F4C36] focus:outline-none focus:border-[#0F4C36]"
          >
            <option value="">Semua Kategori</option>
            {ledgerData.categories.map((c) => (
              <option key={c.id} value={c.id}>
                {c.name} ({c.type === 'in' ? 'Masuk' : 'Keluar'})
              </option>
            ))}
          </select>
        )}
      </div>

      {loading ? (
        <Card className="py-16 flex items-center justify-center gap-2.5">
          <Loader2 className="w-5 h-5 animate-spin text-[#0F4C36]" />
          <span className="text-sm font-medium text-stone-600">Menyusun dokumen laporan...</span>
        </Card>
      ) : (
        /* Modern Executive A4 Financial Report Sheet */
        <div className="print-only-sheet max-w-5xl mx-auto bg-white border border-[#E6DFCE] rounded-2xl shadow-[0_18px_48px_-20px_rgba(15,76,54,0.16)] overflow-hidden text-slate-900">
          {/* Top Brand Accent Strip */}
          <div className="h-1.5 w-full bg-gradient-to-r from-[#0F4C36] via-[#A3D929] to-[#F06418]" />

          <div className="p-6 sm:p-10 space-y-8">
            {/* Refined Kop Surat */}
            <header className="pb-6 border-b border-[#EFEAD8] flex flex-col sm:flex-row sm:items-center justify-between gap-5">
              <div className="flex items-center gap-4">
                {logoSrc ? (
                  <img
                    src={logoSrc}
                    alt={activeStore?.name}
                    className="w-14 h-14 rounded-2xl object-cover border border-[#E6DFCE] shadow-xs shrink-0"
                  />
                ) : (
                  <div className="w-13 h-13 rounded-2xl bg-[#0F4C36] text-[#A3D929] font-extrabold text-lg flex items-center justify-center shrink-0">
                    {(activeStore?.name || 'K').charAt(0).toUpperCase()}
                  </div>
                )}
                <div>
                  <div className="flex items-center gap-2">
                    <h2 className="text-lg sm:text-xl font-extrabold uppercase text-[#0F4C36] tracking-tight">
                      {activeStore?.name || 'KasUs UMKM'}
                    </h2>
                    <span className="text-[10px] font-bold uppercase tracking-wider text-[#0F4C36] bg-[#FAF7E8] border border-[#E6DFCE] px-2 py-0.5 rounded-md">
                      {activeStore?.currency || 'IDR'}
                    </span>
                  </div>
                  <p className="text-xs text-stone-500 mt-1">
                    {activeStore?.address || 'Alamat usaha belum diatur'} • Telp: {activeStore?.phone || '-'}
                  </p>
                </div>
              </div>

              <div className="sm:text-right shrink-0">
                <p className="text-[11px] font-bold uppercase tracking-[0.14em] text-[#F06418]">
                  Dokumen Keuangan Resmi
                </p>
                <h3 className="text-base sm:text-lg font-extrabold text-[#0F4C36] mt-0.5">
                  {reportDocTitle}
                </h3>
                <p className="text-xs font-medium text-stone-500 mt-0.5">
                  {periodSubtitle} • Dicetak {printedDateLabel}
                </p>
              </div>
            </header>

            {/* TAB 1: PROFIT & LOSS */}
            {activeTab === 'profit-loss' && plData && (
              <div className="space-y-6">
                {/* Unified Accounting Statement Table */}
                <div className="overflow-x-auto">
                  <table className="w-full text-xs sm:text-sm">
                    <thead>
                      <tr className="border-b-2 border-[#0F4C36]/20 text-[11px] uppercase tracking-wider text-stone-500">
                        <th className="py-3 px-3 text-left font-bold">Uraian Akun / Kategori</th>
                        <th className="py-3 px-3 text-right font-bold w-28">Porsi</th>
                        <th className="py-3 px-3 text-right font-bold w-40">Nominal (IDR)</th>
                      </tr>
                    </thead>

                    <tbody className="divide-y divide-[#EFEAD8]">
                      {/* Pendapatan Group */}
                      <tr className="bg-[#FAF7E8]/70">
                        <td colSpan={3} className="py-2.5 px-3 text-xs font-extrabold uppercase tracking-wider text-[#0F4C36]">
                          A. Pendapatan Usaha
                        </td>
                      </tr>
                      {!plIncomeRows.length ? (
                        <tr>
                          <td colSpan={3} className="py-4 px-3 text-xs text-stone-400 italic">
                            Belum ada transaksi pendapatan pada periode {MONTH_OPTIONS[month - 1]} {year}.
                          </td>
                        </tr>
                      ) : (
                        plIncomeRows.map((item, i) => {
                          const pct =
                            plData.summary.totalIncome > 0
                              ? Math.round((Number(item.total) / plData.summary.totalIncome) * 100)
                              : 0;
                          return (
                            <tr key={`in-${i}`} className="hover:bg-[#FAF7E8]/35 transition-colors">
                              <td className="py-3 px-3 text-stone-800 flex items-center gap-2.5">
                                <span className="w-2 h-2 rounded-full bg-emerald-500 shrink-0" />
                                <span>{item.category_name}</span>
                              </td>
                              <td className="py-3 px-3 text-right text-xs text-stone-500 tabular-nums">
                                {pct}%
                              </td>
                              <td className="py-3 px-3 text-right font-semibold tabular-nums text-emerald-700">
                                {formatIDR(item.total)}
                              </td>
                            </tr>
                          );
                        })
                      )}
                      <tr className="bg-emerald-50/40 font-bold">
                        <td colSpan={2} className="py-3 px-3 text-[#0F4C36]">
                          Subtotal Pendapatan Usaha
                        </td>
                        <td className="py-3 px-3 text-right tabular-nums text-emerald-700">
                          {formatIDR(plData.summary.totalIncome)}
                        </td>
                      </tr>

                      {/* Pengeluaran Group */}
                      <tr className="bg-[#FAF7E8]/70">
                        <td colSpan={3} className="py-2.5 px-3 text-xs font-extrabold uppercase tracking-wider text-[#0F4C36]">
                          B. Beban &amp; Pengeluaran Operasional
                        </td>
                      </tr>
                      {!plExpenseRows.length ? (
                        <tr>
                          <td colSpan={3} className="py-4 px-3 text-xs text-stone-400 italic">
                            Belum ada transaksi pengeluaran pada periode {MONTH_OPTIONS[month - 1]} {year}.
                          </td>
                        </tr>
                      ) : (
                        plExpenseRows.map((item, i) => {
                          const pct =
                            plData.summary.totalExpense > 0
                              ? Math.round((Number(item.total) / plData.summary.totalExpense) * 100)
                              : 0;
                          return (
                            <tr key={`out-${i}`} className="hover:bg-[#FAF7E8]/35 transition-colors">
                              <td className="py-3 px-3 text-stone-800 flex items-center gap-2.5">
                                <span className="w-2 h-2 rounded-full bg-[#D21624] shrink-0" />
                                <span>{item.category_name}</span>
                              </td>
                              <td className="py-3 px-3 text-right text-xs text-stone-500 tabular-nums">
                                {pct}%
                              </td>
                              <td className="py-3 px-3 text-right font-semibold tabular-nums text-[#D21624]">
                                ({formatIDR(item.total)})
                              </td>
                            </tr>
                          );
                        })
                      )}
                      <tr className="bg-rose-50/40 font-bold">
                        <td colSpan={2} className="py-3 px-3 text-rose-950">
                          Subtotal Beban &amp; Pengeluaran
                        </td>
                        <td className="py-3 px-3 text-right tabular-nums text-[#D21624]">
                          ({formatIDR(plData.summary.totalExpense)})
                        </td>
                      </tr>
                    </tbody>

                    <tfoot>
                      <tr className="border-t-2 border-[#0F4C36] bg-[#FAF7E8] font-extrabold text-sm sm:text-base">
                        <td colSpan={2} className="py-3.5 px-3 text-[#0F4C36]">
                          C. Laba / (Rugi) Bersih Usaha (A − B)
                        </td>
                        <td
                          className={`py-3.5 px-3 text-right tabular-nums ${
                            plData.summary.netProfit >= 0 ? 'text-[#0F4C36]' : 'text-[#D21624]'
                          }`}
                        >
                          {formatIDR(plData.summary.netProfit)}
                        </td>
                      </tr>
                    </tfoot>
                  </table>
                </div>

                <p className="text-[11px] text-stone-400 leading-relaxed">
                  * Catatan: Transaksi Transfer Antar Dompet ({formatIDR(plData.summary.totalTransfer)})
                  dikecualikan dari laporan Laba Rugi karena hanya memindahkan posisi kas toko.
                </p>
              </div>
            )}

            {/* TAB 2: CASH FLOW */}
            {activeTab === 'cash-flow' && cfData && (
              <div className="space-y-7">
                <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
                  <div className="rounded-2xl bg-[#F8FAFC] border border-[#EFEAD8] p-4 sm:p-5">
                    <p className="text-[11px] font-bold uppercase tracking-wider text-stone-500">
                      Saldo Kas Awal
                    </p>
                    <p className="text-2xl font-extrabold text-slate-900 tabular-nums mt-1.5">
                      {formatIDR(cfData.cashPosition.beginningCash)}
                    </p>
                  </div>
                  <div className="rounded-2xl bg-[#F8FAFC] border border-[#EFEAD8] p-4 sm:p-5">
                    <p className="text-[11px] font-bold uppercase tracking-wider text-stone-500">
                      Arus Kas Bersih Operasional
                    </p>
                    <p
                      className={`text-2xl font-extrabold tabular-nums mt-1.5 ${
                        cfData.operating.netOperating >= 0 ? 'text-emerald-700' : 'text-[#D21624]'
                      }`}
                    >
                      {cfData.operating.netOperating >= 0 ? '+' : ''}
                      {formatIDR(cfData.operating.netOperating)}
                    </p>
                  </div>
                  <div className="rounded-2xl bg-gradient-to-br from-[#0F4C36] to-[#146346] text-white p-4 sm:p-5 shadow-sm">
                    <p className="text-[11px] font-bold uppercase tracking-wider text-[#A3D929]">
                      Saldo Kas Akhir
                    </p>
                    <p className="text-2xl font-extrabold tabular-nums mt-1.5">
                      {formatIDR(cfData.cashPosition.endingCash)}
                    </p>
                  </div>
                </div>

                <div className="space-y-5">
                  <section className="space-y-1">
                    <div className="bg-[#FAF7E8] px-4 py-2.5 rounded-lg flex justify-between text-xs font-extrabold uppercase tracking-wider text-[#0F4C36]">
                      <span>A. Arus Kas Masuk Operasional</span>
                      <span className="text-emerald-700 tabular-nums">
                        {formatIDR(cfData.operating.totalIn)}
                      </span>
                    </div>
                    <div className="divide-y divide-[#EFEAD8]">
                      {!cfData.operating.inflows.length ? (
                        <p className="px-4 py-3.5 text-xs text-stone-400 italic">
                          Tidak ada kas masuk pada periode ini.
                        </p>
                      ) : (
                        cfData.operating.inflows.map((row) => (
                          <div
                            key={row.category_name}
                            className="px-4 py-3 flex justify-between text-xs sm:text-sm"
                          >
                            <span className="text-stone-700">{row.category_name}</span>
                            <span className="font-semibold text-stone-900 tabular-nums">
                              {formatIDR(row.total)}
                            </span>
                          </div>
                        ))
                      )}
                    </div>
                  </section>

                  <section className="space-y-1">
                    <div className="bg-[#FAF7E8] px-4 py-2.5 rounded-lg flex justify-between text-xs font-extrabold uppercase tracking-wider text-[#0F4C36]">
                      <span>B. Arus Kas Keluar Operasional</span>
                      <span className="text-[#D21624] tabular-nums">
                        ({formatIDR(cfData.operating.totalOut)})
                      </span>
                    </div>
                    <div className="divide-y divide-[#EFEAD8]">
                      {!cfData.operating.outflows.length ? (
                        <p className="px-4 py-3.5 text-xs text-stone-400 italic">
                          Tidak ada kas keluar pada periode ini.
                        </p>
                      ) : (
                        cfData.operating.outflows.map((row) => (
                          <div
                            key={row.category_name}
                            className="px-4 py-3 flex justify-between text-xs sm:text-sm"
                          >
                            <span className="text-stone-700">{row.category_name}</span>
                            <span className="font-semibold text-[#D21624] tabular-nums">
                              ({formatIDR(row.total)})
                            </span>
                          </div>
                        ))
                      )}
                    </div>
                  </section>

                  <div className="rounded-xl bg-[#F8FAFC] border border-[#EFEAD8] px-4 py-3 flex justify-between text-xs text-stone-600">
                    <span>
                      C. Aktivitas Transfer Internal ({cfData.transfers.count}x pemindahan antar dompet)
                    </span>
                    <span className="font-bold text-[#0F4C36] tabular-nums">
                      {formatIDR(cfData.transfers.total)} (Netral)
                    </span>
                  </div>
                </div>
              </div>
            )}

            {/* TAB 3: CATEGORY LEDGER */}
            {activeTab === 'ledger' && ledgerData && (
              <div className="space-y-6">
                {!ledgerData.groups.length ? (
                  <div className="py-10 text-center text-xs text-stone-400 italic">
                    Belum ada catatan buku besar yang sesuai dengan periode atau kategori terpilih.
                  </div>
                ) : (
                  ledgerData.groups.map((grp, idx) => (
                    <section key={idx} className="space-y-1.5">
                      <div className="bg-[#FAF7E8] px-4 py-2.5 rounded-lg flex items-center justify-between">
                        <div className="flex items-center gap-2">
                          <Badge tone={grp.type === 'in' ? 'emerald' : 'rose'}>
                            {grp.type === 'in' ? 'Masuk' : 'Keluar'}
                          </Badge>
                          <span className="text-xs sm:text-sm font-bold text-[#0F4C36]">
                            {grp.category_name}
                          </span>
                        </div>
                        <span
                          className={`text-xs sm:text-sm font-bold tabular-nums ${
                            grp.type === 'in' ? 'text-emerald-700' : 'text-[#D21624]'
                          }`}
                        >
                          Subtotal: {formatIDR(grp.total)}
                        </span>
                      </div>

                      <table className="w-full text-xs">
                        <thead className="border-b border-[#E6DFCE] text-stone-400 uppercase text-[10px]">
                          <tr>
                            <th className="py-2 px-4 text-left font-bold">Tanggal</th>
                            <th className="py-2 px-4 text-left font-bold">Dompet</th>
                            <th className="py-2 px-4 text-left font-bold">Keterangan</th>
                            <th className="py-2 px-4 text-right font-bold">Nominal</th>
                          </tr>
                        </thead>
                        <tbody className="divide-y divide-[#EFEAD8]">
                          {grp.entries.map((entry) => (
                            <tr key={entry.id}>
                              <td className="py-2.5 px-4 text-stone-500 tabular-nums whitespace-nowrap">
                                {entry.transaction_date}
                              </td>
                              <td className="py-2.5 px-4 text-stone-700 whitespace-nowrap">
                                {entry.wallet_name}
                              </td>
                              <td className="py-2.5 px-4 text-stone-900">{entry.description}</td>
                              <td className="py-2.5 px-4 text-right font-semibold tabular-nums text-stone-900">
                                {formatIDR(entry.amount)}
                              </td>
                            </tr>
                          ))}
                        </tbody>
                      </table>
                    </section>
                  ))
                )}
              </div>
            )}

            {/* TAB 4: AGING REPORT */}
            {activeTab === 'aging' && agingData && (
              <div className="space-y-8">
                {[
                  { title: 'A. Umur Piutang Pelanggan (Yang Harus Ditagih)', block: agingData.receivable },
                  { title: 'B. Umur Hutang Supplier (Yang Harus Dibayar)', block: agingData.payable },
                ].map((sec) => (
                  <section key={sec.title} className="space-y-3">
                    <div className="bg-[#FAF7E8] px-4 py-2.5 rounded-lg flex items-center justify-between">
                      <h3 className="text-xs sm:text-sm font-extrabold uppercase tracking-wider text-[#0F4C36]">
                        {sec.title}
                      </h3>
                      <span className="text-xs sm:text-sm font-extrabold text-slate-900 tabular-nums">
                        Total: {formatIDR(sec.block.grandTotal)}
                      </span>
                    </div>

                    <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
                      {Object.entries(sec.block.buckets).map(([key, bucket]) => (
                        <div
                          key={key}
                          className={`rounded-xl border p-3.5 ${
                            key === 'over_60' && bucket.total > 0
                              ? 'bg-rose-50/70 border-rose-200'
                              : 'bg-[#F8FAFC] border-[#EFEAD8]'
                          }`}
                        >
                          <p className="text-[11px] font-semibold text-stone-500">{bucket.label}</p>
                          <p className="text-base font-extrabold text-slate-900 tabular-nums mt-1">
                            {formatIDR(bucket.total)}
                          </p>
                          <p className="text-[11px] text-stone-400 mt-0.5">
                            {bucket.items.length} catatan
                          </p>
                        </div>
                      ))}
                    </div>

                    {sec.block.grandTotal > 0 && (
                      <div className="overflow-x-auto">
                        <table className="w-full text-xs">
                          <thead className="border-b border-[#E6DFCE] text-stone-500 uppercase text-[10px]">
                            <tr>
                              <th className="py-2 px-4 text-left">Kontak</th>
                              <th className="py-2 px-4 text-left">Jatuh Tempo</th>
                              <th className="py-2 px-4 text-left">Keterlambatan</th>
                              <th className="py-2 px-4 text-right">Sisa Tagihan</th>
                            </tr>
                          </thead>
                          <tbody className="divide-y divide-[#EFEAD8]">
                            {Object.values(sec.block.buckets)
                              .flatMap((b) => b.items)
                              .map((item) => (
                                <tr key={item.id}>
                                  <td className="py-2.5 px-4 font-semibold text-slate-900">
                                    {item.contact_name}
                                  </td>
                                  <td className="py-2.5 px-4 text-stone-600 tabular-nums">
                                    {item.due_date || '—'}
                                  </td>
                                  <td className="py-2.5 px-4">
                                    <Badge tone={item.overdue_days > 0 ? 'rose' : 'emerald'}>
                                      {item.overdue_days > 0
                                        ? `Terlambat ${item.overdue_days} hari`
                                        : 'Belum jatuh tempo'}
                                    </Badge>
                                  </td>
                                  <td className="py-2.5 px-4 text-right font-bold tabular-nums text-slate-900">
                                    {formatIDR(item.remaining_amount)}
                                  </td>
                                </tr>
                              ))}
                          </tbody>
                        </table>
                      </div>
                    )}
                  </section>
                ))}
              </div>
            )}

            {/* Formal Document Footer & Signature */}
            <footer className="pt-6 border-t border-[#EFEAD8] flex flex-col sm:flex-row sm:items-end justify-between gap-6 text-xs text-stone-500">
              <div>
                <p className="font-semibold text-[#0F4C36]">
                  Dokumen Keuangan Resmi — {activeStore?.name || 'KasUs'}
                </p>
                <p className="text-[11px] mt-0.5 text-stone-400">
                  Disusun otomatis oleh sistem KasUs Manajemen Kas UMKM.
                </p>
              </div>
              <div className="text-left sm:text-center min-w-[180px]">
                <p className="text-[11px] text-stone-500">Mengetahui, Pemilik Usaha</p>
                <div className="h-12 border-b border-stone-300 my-1" />
                <p className="font-bold text-stone-800">{activeStore?.name || 'Penanggung Jawab'}</p>
              </div>
            </footer>
          </div>
        </div>
      )}
    </AppShell>
  );
}
