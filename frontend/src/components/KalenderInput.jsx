import { useEffect, useMemo, useRef, useState } from 'react';
import { Calendar, ChevronLeft, ChevronRight } from 'lucide-react';
import { formatTanggal, todayYmd } from '../lib/klienApi';

const NAMA_BULAN = [
  'Januari', 'Februari', 'Maret', 'April', 'Mei', 'Juni',
  'Juli', 'Agustus', 'September', 'Oktober', 'November', 'Desember',
];
const HARI_SINGKAT = ['Min', 'Sen', 'Sel', 'Rab', 'Kam', 'Jum', 'Sab'];

function toYmd(year, month, day) {
  return `${year}-${String(month + 1).padStart(2, '0')}-${String(day).padStart(2, '0')}`;
}

export default function KalenderInput({ value, onChange, className = '' }) {
  const [open, setOpen] = useState(false);
  const wrapRef = useRef(null);

  const initialDate = useMemo(() => {
    const str = String(value || todayYmd()).slice(0, 10);
    const [y, m] = str.split('-').map(Number);
    return {
      year: y || new Date().getFullYear(),
      month: (m ? m - 1 : new Date().getMonth()),
    };
  }, [value]);

  const [viewYear, setViewYear] = useState(initialDate.year);
  const [viewMonth, setViewMonth] = useState(initialDate.month);

  useEffect(() => {
    setViewYear(initialDate.year);
    setViewMonth(initialDate.month);
  }, [initialDate.year, initialDate.month]);

  useEffect(() => {
    const handleOutside = (e) => {
      if (wrapRef.current && !wrapRef.current.contains(e.target)) {
        setOpen(false);
      }
    };
    if (open) document.addEventListener('mousedown', handleOutside);
    return () => document.removeEventListener('mousedown', handleOutside);
  }, [open]);

  const today = todayYmd();

  const cells = useMemo(() => {
    const firstDayOfWeek = new Date(viewYear, viewMonth, 1).getDay();
    const daysInMonth = new Date(viewYear, viewMonth + 1, 0).getDate();
    const prevMonthDays = new Date(viewYear, viewMonth, 0).getDate();
    const list = [];

    for (let i = firstDayOfWeek - 1; i >= 0; i--) {
      const day = prevMonthDays - i;
      const prevM = viewMonth === 0 ? 11 : viewMonth - 1;
      const prevY = viewMonth === 0 ? viewYear - 1 : viewYear;
      list.push({ day, ymd: toYmd(prevY, prevM, day), outside: true });
    }
    for (let d = 1; d <= daysInMonth; d++) {
      list.push({ day: d, ymd: toYmd(viewYear, viewMonth, d), outside: false });
    }
    const remaining = 42 - list.length;
    for (let d = 1; d <= remaining; d++) {
      const nextM = viewMonth === 11 ? 0 : viewMonth + 1;
      const nextY = viewMonth === 11 ? viewYear + 1 : viewYear;
      list.push({ day: d, ymd: toYmd(nextY, nextM, d), outside: true });
    }
    return list;
  }, [viewYear, viewMonth]);

  const goPrevMonth = () => {
    if (viewMonth === 0) {
      setViewMonth(11);
      setViewYear((y) => y - 1);
    } else {
      setViewMonth((m) => m - 1);
    }
  };

  const goNextMonth = () => {
    if (viewMonth === 11) {
      setViewMonth(0);
      setViewYear((y) => y + 1);
    } else {
      setViewMonth((m) => m + 1);
    }
  };

  return (
    <div ref={wrapRef} data-keep-dropdown-open="true" className={`relative ${className}`}>
      <button
        type="button"
        onClick={() => setOpen((p) => !p)}
        className="w-full flex items-center justify-between gap-2 px-3.5 py-2 rounded-xl bg-white border border-[#D6DFC8] hover:border-[#A3D929] text-xs font-bold text-[#0F4C36] shadow-xs transition-colors"
      >
        <span>{formatTanggal(value)}</span>
        <Calendar className="w-3.5 h-3.5 text-[#0F4C36] shrink-0" />
      </button>

      {open && (
        <div className="absolute left-0 z-50 mt-2 w-64 rounded-2xl bg-white border border-[#D6DFC8] shadow-[0_18px_40px_-10px_rgba(15,76,54,0.25)] overflow-hidden">
          {/* Gradient Header */}
          <div className="bg-gradient-to-r from-[#A3D929] via-[#9CD322] to-[#8BC518] text-[#0F4C36] px-3.5 py-2.5 flex items-center justify-between">
            <button
              type="button"
              onClick={goPrevMonth}
              className="p-1 rounded-full hover:bg-[#0F4C36]/10 transition-colors"
              aria-label="Bulan sebelumnya"
            >
              <ChevronLeft className="w-4 h-4" />
            </button>
            <span className="font-display text-xs font-extrabold tracking-wide">
              {NAMA_BULAN[viewMonth]} {viewYear}
            </span>
            <button
              type="button"
              onClick={goNextMonth}
              className="p-1 rounded-full hover:bg-[#0F4C36]/10 transition-colors"
              aria-label="Bulan berikutnya"
            >
              <ChevronRight className="w-4 h-4" />
            </button>
          </div>

          {/* Days Grid */}
          <div className="p-3 bg-gradient-to-b from-white to-[#FAF7E8]/60">
            <div className="grid grid-cols-7 gap-1 mb-1.5">
              {HARI_SINGKAT.map((h) => (
                <div key={h} className="text-center text-[10px] font-extrabold text-[#0F4C36] uppercase">
                  {h}
                </div>
              ))}
            </div>

            <div className="grid grid-cols-7 gap-1">
              {cells.map((c) => {
                const isSelected = c.ymd === value;
                const isToday = c.ymd === today;
                return (
                  <button
                    key={c.ymd}
                    type="button"
                    onClick={() => {
                      onChange(c.ymd);
                      setOpen(false);
                    }}
                    className={`h-7 rounded-lg text-[11px] font-bold transition-all ${
                      isSelected
                        ? 'bg-gradient-to-br from-[#A3D929] to-[#8BC518] text-[#0F4C36] font-extrabold shadow-xs'
                        : isToday
                        ? 'ring-1.5 ring-[#0F4C36]/40 text-[#0F4C36] bg-[#EBF5D6] hover:bg-[#dcedbc]'
                        : c.outside
                        ? 'text-slate-300 hover:bg-[#FAF7E8]'
                        : 'text-[#436152] hover:bg-[#EBF5D6] hover:text-[#0F4C36]'
                    }`}
                  >
                    {c.day}
                  </button>
                );
              })}
            </div>

            <div className="mt-2.5 pt-2 border-t border-[#E2E8D6] flex justify-between items-center">
              <button
                type="button"
                onClick={() => {
                  onChange(today);
                  setOpen(false);
                }}
                className="text-[11px] font-extrabold text-[#0F4C36] hover:underline"
              >
                Hari Ini
              </button>
              <button
                type="button"
                onClick={() => setOpen(false)}
                className="text-[11px] font-bold text-[#577364] hover:text-[#0F4C36]"
              >
                Tutup
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
