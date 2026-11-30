import { forwardRef } from 'react';
import { Loader2 } from 'lucide-react';

const VARIANTS = {
  primary:
    'bg-orange-500 hover:bg-orange-600 text-white border border-orange-500 hover:border-orange-600 shadow-sm focus-visible:ring-orange-500/30',
  secondary:
    'bg-white hover:bg-slate-50 text-slate-700 border border-slate-200 hover:border-slate-300 shadow-sm focus-visible:ring-slate-400/20',
  soft:
    'bg-orange-50 hover:bg-orange-100 text-orange-700 border border-orange-200 focus-visible:ring-orange-500/20',
  emerald:
    'bg-emerald-600 hover:bg-emerald-700 text-white border border-emerald-600 shadow-sm focus-visible:ring-emerald-500/30',
  danger:
    'bg-rose-600 hover:bg-rose-700 text-white border border-rose-600 shadow-sm focus-visible:ring-rose-500/30',
  dangerSoft:
    'bg-rose-50 hover:bg-rose-100 text-rose-700 border border-rose-200 focus-visible:ring-rose-500/20',
  ghost:
    'bg-transparent hover:bg-slate-100 text-slate-600 hover:text-slate-900 border border-transparent focus-visible:ring-slate-400/20',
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
