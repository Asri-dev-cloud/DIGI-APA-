const TONES = {
  emerald: 'bg-emerald-50 text-emerald-700 border-emerald-200/80',
  rose: 'bg-rose-50 text-rose-700 border-rose-200/80',
  blue: 'bg-blue-50 text-blue-700 border-blue-200/80',
  amber: 'bg-amber-50 text-amber-700 border-amber-200/80',
  orange: 'bg-orange-50 text-orange-700 border-orange-200/80',
  slate: 'bg-slate-100 text-slate-700 border-slate-200/80',
};

const DOT_TONES = {
  emerald: 'bg-emerald-500',
  rose: 'bg-rose-500',
  blue: 'bg-blue-500',
  amber: 'bg-amber-500',
  orange: 'bg-orange-500',
  slate: 'bg-slate-400',
};

export function Badge({ tone = 'slate', dot = false, children, className = '' }) {
  return (
    <span
      className={`inline-flex items-center gap-1.5 px-2.5 py-0.5 rounded-full text-[11px] font-semibold border whitespace-nowrap ${
        TONES[tone] || TONES.slate
      } ${className}`}
    >
      {dot && <span className={`w-1.5 h-1.5 rounded-full ${DOT_TONES[tone] || DOT_TONES.slate}`} />}
      {children}
    </span>
  );
}
