import { useState } from 'react';
import { HelpCircle } from 'lucide-react';

export function InfoTooltip({ text, title, position = 'top' }) {
  const [open, setOpen] = useState(false);

  const posClass =
    position === 'bottom'
      ? 'top-full left-0 sm:left-1/2 sm:-translate-x-1/2 mt-2'
      : position === 'right'
      ? 'left-full top-1/2 -translate-y-1/2 ml-2'
      : 'bottom-full left-0 sm:left-1/2 sm:-translate-x-1/2 mb-2';

  return (
    <span
      className="relative inline-flex items-center"
      onMouseEnter={() => setOpen(true)}
      onMouseLeave={() => setOpen(false)}
    >
      <button
        type="button"
        onClick={(e) => {
          e.stopPropagation();
          setOpen((v) => !v);
        }}
        onBlur={() => setOpen(false)}
        aria-label={title || 'Penjelasan istilah'}
        className="inline-flex items-center justify-center w-4 h-4 rounded-full text-slate-400 hover:text-orange-600 hover:bg-orange-50 transition-colors cursor-help focus:outline-none focus-visible:ring-2 focus-visible:ring-orange-500/40"
      >
        <HelpCircle className="w-3.5 h-3.5" />
      </button>

      {open && (
        <div
          role="tooltip"
          className={`absolute z-50 w-64 sm:w-72 rounded-xl bg-slate-900 text-white text-xs leading-relaxed p-3 shadow-lg pointer-events-none ${posClass}`}
        >
          {title && <p className="font-semibold text-orange-300 mb-1">{title}</p>}
          <p className="text-slate-100 font-normal">{text}</p>
        </div>
      )}
    </span>
  );
}
