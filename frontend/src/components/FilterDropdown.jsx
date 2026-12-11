import { useEffect, useRef, useState } from 'react';
import { ChevronDown, RotateCcw, SlidersHorizontal } from 'lucide-react';

export default function FilterDropdown({
  label = 'Filter',
  activeCount = 0,
  onReset,
  children,
  align = 'left',
}) {
  const [open, setOpen] = useState(false);
  const wrapRef = useRef(null);

  useEffect(() => {
    const handleClickOutside = (e) => {
      if (wrapRef.current && !wrapRef.current.contains(e.target)) {
        setOpen(false);
      }
    };
    if (open) {
      document.addEventListener('mousedown', handleClickOutside);
    }
    return () => document.removeEventListener('mousedown', handleClickOutside);
  }, [open]);

  return (
    <div ref={wrapRef} className="relative inline-block">
      <button
        type="button"
        onClick={() => setOpen((prev) => !prev)}
        className="inline-flex items-center gap-2 px-4 py-2 rounded-full bg-gradient-to-r from-pink-500 via-rose-500 to-pink-600 hover:from-pink-600 hover:to-rose-600 text-white text-xs font-extrabold shadow-sm transition-all"
      >
        <SlidersHorizontal className="w-3.5 h-3.5 text-pink-100" />
        <span>{label}</span>
        {activeCount > 0 && (
          <span className="px-1.5 py-0.5 rounded-full bg-white text-pink-600 text-[10px] font-extrabold leading-none">
            {activeCount}
          </span>
        )}
        <ChevronDown
          className={`w-3.5 h-3.5 text-white/85 transition-transform ${open ? 'rotate-180' : ''}`}
        />
      </button>

      {open && (
        <div
          className={`absolute z-40 mt-2 w-72 sm:w-80 rounded-2xl bg-gradient-to-br from-white via-pink-50/80 to-rose-100/80 border border-pink-200 shadow-[0_18px_40px_-10px_rgba(236,72,153,0.28)] p-4 space-y-3.5 ${
            align === 'right' ? 'right-0' : 'left-0'
          }`}
        >
          <div className="flex items-center justify-between border-b border-pink-200/80 pb-2">
            <span className="font-display text-xs font-extrabold uppercase tracking-wider text-pink-800">
              {label}
            </span>
            {onReset && activeCount > 0 && (
              <button
                type="button"
                onClick={() => {
                  onReset();
                  setOpen(false);
                }}
                className="inline-flex items-center gap-1 text-[11px] font-bold text-rose-600 hover:underline"
              >
                <RotateCcw className="w-3 h-3" />
                Reset
              </button>
            )}
          </div>

          <div
            className="space-y-3"
            onClick={(e) => {
              if (e.target.closest('[data-keep-dropdown-open]')) return;
              if (e.target.closest('button')) {
                setOpen(false);
              }
            }}
          >
            {children}
          </div>
        </div>
      )}
    </div>
  );
}
