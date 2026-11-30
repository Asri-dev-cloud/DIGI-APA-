import { forwardRef } from 'react';

export const Card = forwardRef(function Card(
  { children, className = '', padding = 'p-5', hover = false, variant = 'default', ...rest },
  ref
) {
  const surfaceClass =
    variant === 'dark'
      ? 'bg-[#151719] border border-[#151719] text-white'
      : 'bg-white border border-[#E6E0D4]';

  return (
    <div
      ref={ref}
      className={`${surfaceClass} rounded-xl shadow-sm ${
        hover
          ? variant === 'dark'
            ? 'transition-all duration-150 hover:shadow-md'
            : 'transition-all duration-150 hover:border-[#D3CBB8] hover:shadow-md'
          : ''
      } ${padding} ${className}`}
      {...rest}
    >
      {children}
    </div>
  );
});

export function CardHeader({ title, subtitle, action, tooltip, className = '' }) {
  return (
    <div className={`flex flex-wrap items-start justify-between gap-2.5 sm:gap-3 ${className}`}>
      <div className="min-w-0 flex-1">
        <div className="flex items-center gap-1.5">
          <h3 className="text-sm sm:text-base font-semibold text-slate-900 tracking-tight">
            {title}
          </h3>
          {tooltip}
        </div>
        {subtitle && <p className="text-xs text-slate-500 mt-0.5">{subtitle}</p>}
      </div>
      {action && <div className="flex flex-wrap items-center gap-2">{action}</div>}
    </div>
  );
}
