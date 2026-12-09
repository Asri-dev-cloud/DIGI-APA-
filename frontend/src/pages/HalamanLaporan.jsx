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
import { Card, Button, Badge, InfoTooltip, EmptyState } from '../components/ui/indeks';
import { api, formatIDR, getApiErrorMessage, getAssetUrl } from '../lib/klienApi';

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

  return (
    <AppShell
      title="Laporan Keuangan"
      subtitle="Pratinjau dokumen siap cetak (A4) lengkap dengan Kop Surat toko, ekspor PDF, dan Excel."
      actions={
        <div className="flex flex-wrap items-center gap-2">
          {activeTab !== 'aging' && (
            <>
              <select
                value={month}
                onChange={(e) => setMonth(Number(e.target.value))}
                className="rounded-[10px] border border-slate-200 bg-white px-3 py-2 text-xs font-semibold text-slate-700 focus:outline-none focus:border-[#F06418]"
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
                className="w-20 rounded-[10px] border border-slate-200 bg-white px-3 py-2 text-xs font-semibold text-slate-700 tabular-nums focus:outline-none focus:border-[#F06418]"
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
            Ekspor PDF
          </Button>
          <Button
            variant="emerald"
            size="sm"
            icon={FileSpreadsheet}
            loading={exporting === 'excel'}
            onClick={() => handleDownload('excel')}
          >
            Ekspor Excel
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
        /* Official A4 Paper Preview */
        <div className="print-only-sheet max-w-[840px] mx-auto bg-white border border-[#E6DFCE] rounded-2xl shadow-sm p-4 sm:p-8 space-y-6 sm:space-y-7">
          {/* Kop Surat Resmi */}
          <div className="flex flex-wrap items-start justify-between gap-4 pb-5 border-b-2 border-[#0F4C36]">
            <div className="flex items-center gap-4">
              {logoSrc ? (
                <img
                  src={logoSrc}
                  alt={activeStore?.name}
                  className="w-14 h-14 rounded-xl object-cover border border-[#E6DFCE]"
                />
              ) : (
                <div className="w-12 h-12 rounded-xl bg-[#A3D929] text-[#0F4C36] font-extrabold text-lg flex items-center justify-center shrink-0">
                  {(activeStore?.name || 'K').charAt(0).toUpperCase()}
                </div>
              )}
              <div>
                <h2 className="text-xl font-bold uppercase text-[#0F4C36] tracking-tight">
                  {activeStore?.name || 'KasUs'}
                </h2>
                <p className="text-xs text-stone-500 mt-0.5">
                  {activeStore?.address || 'Alamat belum diatur'} • Telp: {activeStore?.phone || '-'}
                </p>
              </div>
            </div>

            <div className="text-left sm:text-right">
              <p className="text-xs font-bold uppercase tracking-wider text-[#0F4C36] bg-[#A3D929]/30 px-2.5 py-1 rounded-full inline-block">
                {reportDocTitle}
              </p>
              <p className="text-xs font-medium text-stone-500 mt-1.5">{periodSubtitle}</p>
            </div>
          </div>

          {/* TAB 1: PROFIT & LOSS */}
          {activeTab === 'profit-loss' && plData && (
            <div className="space-y-6">
              <div className="grid grid-cols-1 sm:grid-cols-3 gap-4 border-b border-[#EFEAD8] pb-5">
                <div className="py-1">
                  <p className="text-[11px] font-bold uppercase tracking-wider text-stone-500">
                    Total Pendapatan
                  </p>
                  <p className="text-xl font-extrabold text-emerald-600 tabular-nums mt-1">
                    {formatIDR(plData.summary.totalIncome)}
                  </p>
                </div>
                <div className="py-1">
                  <p className="text-[11px] font-bold uppercase tracking-wider text-stone-500">
                    Total Pengeluaran
                  </p>
                  <p className="text-xl font-extrabold text-[#D21624] tabular-nums mt-1">
                    {formatIDR(plData.summary.totalExpense)}
                  </p>
                </div>
                <div className="rounded-2xl bg-[#A3D929]/25 border border-[#A3D929]/60 p-4">
                  <div className="flex items-center gap-1.5">
                    <p className="text-[11px] font-bold uppercase tracking-wider text-[#0F4C36]">
                      Laba / Rugi Bersih
                    </p>
                    <InfoTooltip
                      title="Laba Rugi"
                      text="Pendapatan usaha dikurangi pengeluaran usaha. Transfer antar dompet tidak dihitung."
                    />
                  </div>
                  <p
                    className={`text-xl font-extrabold tabular-nums mt-1 ${
                      plData.summary.netProfit >= 0 ? 'text-[#0F4C36]' : 'text-[#D21624]'
                    }`}
                  >
                    {formatIDR(plData.summary.netProfit)}
                  </p>
                </div>
              </div>

              <div>
                <h3 className="text-sm font-bold text-slate-900 mb-3">
                  Rincian Pendapatan & Pengeluaran per Kategori
                </h3>
                {!plData.categoryBreakdown.length ? (
                  <EmptyState
                    icon={FileBarChart2}
                    title="Belum ada mutasi pada periode ini"
                    description="Catat transaksi pemasukan atau pengeluaran terlebih dahulu untuk melihat laporan Laba Rugi."
                    className="py-8"
                  />
                ) : (
                  <div className="overflow-x-auto border border-slate-200 rounded-xl">
                    <table className="w-full text-sm">
                      <thead className="bg-slate-50 border-b border-slate-200 text-[11px] uppercase text-slate-500">
                        <tr>
                          <th className="py-2.5 px-4 text-left">Kategori</th>
                          <th className="py-2.5 px-4 text-left">Jenis</th>
                          <th className="py-2.5 px-4 text-right">Jumlah</th>
                        </tr>
                      </thead>
                      <tbody className="divide-y divide-slate-100">
                        {plData.categoryBreakdown.map((item, i) => (
                          <tr key={i}>
                            <td className="py-2.5 px-4 font-medium text-slate-800">
                              {item.category_name}
                            </td>
                            <td className="py-2.5 px-4">
                              <Badge tone={item.type === 'in' ? 'emerald' : 'rose'}>
                                {item.type === 'in' ? 'Pendapatan' : 'Pengeluaran'}
                              </Badge>
                            </td>
                            <td
                              className={`py-2.5 px-4 text-right font-semibold tabular-nums ${
                                item.type === 'in' ? 'text-emerald-600' : 'text-rose-600'
                              }`}
                            >
                              {formatIDR(item.total)}
                            </td>
                          </tr>
                        ))}
                      </tbody>
                    </table>
                  </div>
                )}
              </div>

              <p className="text-[11px] text-slate-400">
                * Catatan: Transaksi Transfer Antar Dompet ({formatIDR(plData.summary.totalTransfer)})
                dikecualikan dari laporan Laba Rugi karena tidak menambah atau mengurangi kekayaan toko.
              </p>
            </div>
          )}

          {/* TAB 2: CASH FLOW */}
          {activeTab === 'cash-flow' && cfData && (
            <div className="space-y-6">
              <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
                <div className="rounded-xl bg-slate-50 border border-slate-200/80 p-4">
                  <p className="text-xs text-slate-500">Saldo Kas Awal Periode</p>
                  <p className="text-xl font-bold text-slate-900 tabular-nums mt-1">
                    {formatIDR(cfData.cashPosition.beginningCash)}
                  </p>
                </div>
                <div className="rounded-xl bg-slate-50 border border-slate-200/80 p-4">
                  <p className="text-xs text-slate-500">Arus Kas Bersih Operasional</p>
                  <p
                    className={`text-xl font-bold tabular-nums mt-1 ${
                      cfData.operating.netOperating >= 0 ? 'text-emerald-600' : 'text-rose-600'
                    }`}
                  >
                    {cfData.operating.netOperating >= 0 ? '+' : ''}
                    {formatIDR(cfData.operating.netOperating)}
                  </p>
                </div>
                <div className="rounded-xl bg-[#FFF0E6]/70 border border-[#F06418]/25 p-4">
                  <p className="text-xs font-semibold text-slate-800">Saldo Kas Akhir Periode</p>
                  <p className="text-xl font-bold text-[#F06418] tabular-nums mt-1">
                    {formatIDR(cfData.cashPosition.endingCash)}
                  </p>
                </div>
              </div>

              <div className="space-y-4">
                <div className="rounded-xl border border-slate-200 overflow-hidden">
                  <div className="bg-slate-50 px-4 py-2.5 border-b border-slate-200 flex justify-between text-xs font-bold text-slate-700">
                    <span>A. Arus Kas Masuk Operasional</span>
                    <span className="text-emerald-600 tabular-nums">
                      {formatIDR(cfData.operating.totalIn)}
                    </span>
                  </div>
                  <div className="divide-y divide-slate-100">
                    {!cfData.operating.inflows.length ? (
                      <p className="px-4 py-3 text-xs text-slate-400">Tidak ada kas masuk.</p>
                    ) : (
                      cfData.operating.inflows.map((row) => (
                        <div
                          key={row.category_name}
                          className="px-4 py-2.5 flex justify-between text-sm"
                        >
                          <span className="text-slate-700">{row.category_name}</span>
                          <span className="font-semibold text-slate-900 tabular-nums">
                            {formatIDR(row.total)}
                          </span>
                        </div>
                      ))
                    )}
                  </div>
                </div>

                <div className="rounded-xl border border-slate-200 overflow-hidden">
                  <div className="bg-slate-50 px-4 py-2.5 border-b border-slate-200 flex justify-between text-xs font-bold text-slate-700">
                    <span>B. Arus Kas Keluar Operasional</span>
                    <span className="text-rose-600 tabular-nums">
                      ({formatIDR(cfData.operating.totalOut)})
                    </span>
                  </div>
                  <div className="divide-y divide-slate-100">
                    {!cfData.operating.outflows.length ? (
                      <p className="px-4 py-3 text-xs text-slate-400">Tidak ada kas keluar.</p>
                    ) : (
                      cfData.operating.outflows.map((row) => (
                        <div
                          key={row.category_name}
                          className="px-4 py-2.5 flex justify-between text-sm"
                        >
                          <span className="text-slate-700">{row.category_name}</span>
                          <span className="font-semibold text-rose-600 tabular-nums">
                            ({formatIDR(row.total)})
                          </span>
                        </div>
                      ))
                    )}
                  </div>
                </div>

                <div className="rounded-xl bg-slate-50 border border-slate-200 px-4 py-3 flex justify-between text-xs text-slate-600">
                  <span>
                    C. Aktivitas Transfer Internal ({cfData.transfers.count}x pemindahan antar dompet)
                  </span>
                  <span className="font-semibold text-blue-600 tabular-nums">
                    {formatIDR(cfData.transfers.total)} (Netral)
                  </span>
                </div>
              </div>
            </div>
          )}

          {/* TAB 3: CATEGORY LEDGER */}
          {activeTab === 'ledger' && ledgerData && (
            <div className="space-y-5">
              {!ledgerData.groups.length ? (
                <EmptyState
                  icon={FileBarChart2}
                  title="Belum ada catatan buku besar"
                  description="Tidak ada transaksi pemasukan atau pengeluaran yang sesuai dengan periode atau kategori yang dipilih."
                  className="py-8"
                />
              ) : (
                ledgerData.groups.map((grp, idx) => (
                  <div key={idx} className="rounded-xl border border-slate-200 overflow-hidden">
                    <div className="bg-slate-50 px-4 py-2.5 border-b border-slate-200 flex items-center justify-between">
                      <div className="flex items-center gap-2">
                        <Badge tone={grp.type === 'in' ? 'emerald' : 'rose'}>
                          {grp.type === 'in' ? 'Masuk' : 'Keluar'}
                        </Badge>
                        <span className="text-sm font-bold text-slate-900">
                          {grp.category_name}
                        </span>
                      </div>
                      <span
                        className={`text-sm font-bold tabular-nums ${
                          grp.type === 'in' ? 'text-emerald-600' : 'text-rose-600'
                        }`}
                      >
                        Subtotal: {formatIDR(grp.total)}
                      </span>
                    </div>

                    <table className="w-full text-xs">
                      <thead className="border-b border-slate-100 text-slate-400">
                        <tr>
                          <th className="py-2 px-4 text-left font-semibold">Tanggal</th>
                          <th className="py-2 px-4 text-left font-semibold">Dompet</th>
                          <th className="py-2 px-4 text-left font-semibold">Keterangan</th>
                          <th className="py-2 px-4 text-right font-semibold">Nominal</th>
                        </tr>
                      </thead>
                      <tbody className="divide-y divide-slate-100">
                        {grp.entries.map((entry) => (
                          <tr key={entry.id}>
                            <td className="py-2 px-4 text-slate-500 tabular-nums whitespace-nowrap">
                              {entry.transaction_date}
                            </td>
                            <td className="py-2 px-4 text-slate-700 whitespace-nowrap">
                              {entry.wallet_name}
                            </td>
                            <td className="py-2 px-4 text-slate-800">{entry.description}</td>
                            <td className="py-2 px-4 text-right font-semibold tabular-nums text-slate-900">
                              {formatIDR(entry.amount)}
                            </td>
                          </tr>
                        ))}
                      </tbody>
                    </table>
                  </div>
                ))
              )}
            </div>
          )}

          {/* TAB 4: AGING REPORT */}
          {activeTab === 'aging' && agingData && (
            <div className="space-y-6">
              {[
                { title: 'Umur Piutang Pelanggan (Yang Harus Ditagih)', block: agingData.receivable, tone: 'emerald' },
                { title: 'Umur Hutang Supplier (Yang Harus Dibayar)', block: agingData.payable, tone: 'rose' },
              ].map((sec) => (
                <div key={sec.title} className="space-y-3">
                  <div className="flex items-center justify-between">
                    <h3 className="text-sm font-bold text-slate-900">{sec.title}</h3>
                    <span className="text-sm font-bold text-slate-900 tabular-nums">
                      Total: {formatIDR(sec.block.grandTotal)}
                    </span>
                  </div>

                  <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
                    {Object.entries(sec.block.buckets).map(([key, bucket]) => (
                      <div
                        key={key}
                        className={`rounded-xl border p-3 ${
                          key === 'over_60' && bucket.total > 0
                            ? 'bg-rose-50/70 border-rose-200'
                            : 'bg-slate-50 border-slate-200/80'
                        }`}
                      >
                        <p className="text-[11px] font-medium text-slate-500">{bucket.label}</p>
                        <p className="text-base font-bold text-slate-900 tabular-nums mt-1">
                          {formatIDR(bucket.total)}
                        </p>
                        <p className="text-[11px] text-slate-400 mt-0.5">
                          {bucket.items.length} catatan
                        </p>
                      </div>
                    ))}
                  </div>

                  {sec.block.grandTotal > 0 && (
                    <div className="overflow-x-auto border border-slate-200 rounded-xl">
                      <table className="w-full text-xs">
                        <thead className="bg-slate-50 border-b border-slate-200 text-slate-500 uppercase text-[10px]">
                          <tr>
                            <th className="py-2 px-4 text-left">Kontak</th>
                            <th className="py-2 px-4 text-left">Jatuh Tempo</th>
                            <th className="py-2 px-4 text-left">Keterlambatan</th>
                            <th className="py-2 px-4 text-right">Sisa Tagihan</th>
                          </tr>
                        </thead>
                        <tbody className="divide-y divide-slate-100">
                          {Object.values(sec.block.buckets)
                            .flatMap((b) => b.items)
                            .map((item) => (
                              <tr key={item.id}>
                                <td className="py-2.5 px-4 font-semibold text-slate-900">
                                  {item.contact_name}
                                </td>
                                <td className="py-2.5 px-4 text-slate-600 tabular-nums">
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
                </div>
              ))}
            </div>
          )}
        </div>
      )}
    </AppShell>
  );
}
