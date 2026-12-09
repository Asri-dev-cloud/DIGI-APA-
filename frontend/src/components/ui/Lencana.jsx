const TONES = {
  emerald: 'bg-emerald-50 text-emerald-700 border-emerald-200/80',
  rose: 'bg-rose-50 text-[#D21624] border-rose-200/80',
  blue: 'bg-sky-50 text-sky-700 border-sky-200/80',
  amber: 'bg-amber-50 text-amber-800 border-amber-200/80',
  orange: 'bg-[#FFF2EA] text-[#D9540E] border-[#F06418]/25',
  slate: 'bg-[#F1F5F9] text-[#3E5549] border-[#E5E7EB]',
};

const DOT_TONES = {
  emerald: 'bg-[#059669]',
  rose: 'bg-[#D21624]',
  blue: 'bg-[#F06418]',
  amber: 'bg-[#18191D]',
  orange: 'bg-[#F06418]',
  slate: 'bg-[#18191D]/60',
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
