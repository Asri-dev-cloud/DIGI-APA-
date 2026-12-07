import { forwardRef } from 'react';
import { Loader2 } from 'lucide-react';

const VARIANTS = {
  primary:
    'bg-[#1664B0] hover:bg-[#114F8C] text-white border border-[#111111] shadow-sm focus-visible:ring-[#1664B0]/30',
  secondary:
    'bg-white hover:bg-[#EFE8DE] text-[#111111] border border-[#D7CEC0] hover:border-[#111111] shadow-sm focus-visible:ring-[#111111]/20',
  soft:
    'bg-[#E4EEF8] hover:bg-[#D0E2F5] text-[#1664B0] border border-[#1664B0]/25 focus-visible:ring-[#1664B0]/20',
  emerald:
    'bg-[#1664B0] hover:bg-[#114F8C] text-white border border-[#111111] shadow-sm focus-visible:ring-[#1664B0]/30',
  danger:
    'bg-[#D21624] hover:bg-[#B0111D] text-white border border-[#111111] shadow-sm focus-visible:ring-[#D21624]/30',
  dangerSoft:
    'bg-[#FCE8EA] hover:bg-[#F9D5D9] text-[#D21624] border border-[#D21624]/25 focus-visible:ring-[#D21624]/20',
  ghost:
    'bg-transparent hover:bg-[#EFE8DE] text-[#111111]/75 hover:text-[#111111] border border-transparent focus-visible:ring-[#111111]/20',
};

const SIZES = {
  xs: 'text-xs px-2.5 py-1.5 rounded-lg gap-1.5',
  sm: 'text-xs px-3 py-2 rounded-lg gap-1.5',
  md: 'text-sm px-4 py-2.5 rounded-[10px] gap-2',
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
