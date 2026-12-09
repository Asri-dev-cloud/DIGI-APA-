import { forwardRef } from 'react';
import { Loader2 } from 'lucide-react';

const VARIANTS = {
  primary:
    'bg-[#A3D929] hover:bg-[#93C91E] text-[#0F4C36] border border-[#0F4C36]/10 shadow-[0_2px_10px_-2px_rgba(163,217,41,0.45)] focus-visible:ring-[#A3D929]/40',
  secondary:
    'bg-white hover:bg-[#FAF7E8] text-[#0F4C36] border border-[#E6DFCE] hover:border-[#0F4C36]/40 shadow-xs focus-visible:ring-[#0F4C36]/20',
  soft:
    'bg-[#A3D929]/25 hover:bg-[#A3D929]/40 text-[#0F4C36] border border-[#A3D929]/50 focus-visible:ring-[#A3D929]/30',
  emerald:
    'bg-[#0F4C36] hover:bg-[#146346] text-white border border-transparent shadow-[0_2px_10px_-2px_rgba(15,76,54,0.35)] focus-visible:ring-[#0F4C36]/30',
  danger:
    'bg-[#D21624] hover:bg-[#B0111D] text-white border border-transparent shadow-sm focus-visible:ring-[#D21624]/30',
  dangerSoft:
    'bg-[#FCE8EA] hover:bg-[#F9D5D9] text-[#D21624] border border-[#D21624]/20 focus-visible:ring-[#D21624]/20',
  ghost:
    'bg-transparent hover:bg-[#F1F5F9] text-[#18191D]/75 hover:text-[#18191D] border border-transparent focus-visible:ring-[#18191D]/20',
};

const SIZES = {
  xs: 'text-xs px-2.5 py-1.5 rounded-lg gap-1.5',
  sm: 'text-xs px-3 py-2 rounded-xl gap-1.5',
  md: 'text-sm px-4 py-2.5 rounded-xl gap-2',
  lg: 'text-sm px-5 py-3 rounded-xl gap-2',
};

export const Button = forwardRef(function Button(
  {
    variant = 'primary',
    size = 'md',
    loading = false,
    disabled = false,
    icon: Icon,
    children,
    className = '',
    type = 'button',
    ...rest
  },
  ref
) {
  const isDisabled = disabled || loading;

  return (
    <button
      ref={ref}
      type={type}
      disabled={isDisabled}
      className={`inline-flex items-center justify-center font-semibold transition-all duration-150 focus:outline-none focus-visible:ring-4 disabled:opacity-55 disabled:cursor-not-allowed cursor-pointer select-none ${
        VARIANTS[variant] || VARIANTS.primary
      } ${SIZES[size] || SIZES.md} ${className}`}
      {...rest}
    >
      {loading ? (
        <Loader2 className="w-4 h-4 animate-spin shrink-0" />
      ) : Icon ? (
        <Icon className="w-4 h-4 shrink-0" />
      ) : null}
      {children}
    </button>
  );
});
