const TONES = {
  emerald: 'bg-[#E4EEF8] text-[#1664B0] border-[#1664B0]/25',
  rose: 'bg-[#FCE8EA] text-[#D21624] border-[#D21624]/25',
  blue: 'bg-[#E4EEF8] text-[#1664B0] border-[#1664B0]/25',
  amber: 'bg-[#EFE8DE] text-[#111111] border-[#111111]/20',
  orange: 'bg-[#FCE8EA] text-[#D21624] border-[#D21624]/25',
  slate: 'bg-[#EFE8DE] text-[#111111] border-[#D7CEC0]',
};

const DOT_TONES = {
  emerald: 'bg-[#1664B0]',
  rose: 'bg-[#D21624]',
  blue: 'bg-[#1664B0]',
  amber: 'bg-[#111111]',
  orange: 'bg-[#D21624]',
  slate: 'bg-[#111111]/60',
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
