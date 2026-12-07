import { forwardRef } from 'react';

export const Card = forwardRef(function Card(
  { children, className = '', padding = 'p-5', hover = false, variant = 'default', ...rest },
  ref
) {
  const surfaceClass =
    variant === 'dark'
      ? 'bg-[#111111] border border-[#111111] text-[#EFE8DE]'
      : 'bg-white/95 backdrop-blur-sm border border-[#111111]/[0.08]';

  return (
    <div
      ref={ref}
      className={`${surfaceClass} rounded-[22px] shadow-[0_6px_24px_-8px_rgba(17,17,17,0.07)] ${hover
        ? variant === 'dark'
          ? 'transition-all duration-200 hover:shadow-[0_12px_30px_-8px_rgba(17,17,17,0.22)]'
          : 'transition-all duration-200 hover:border-[#1664B0]/35 hover:shadow-[0_12px_28px_-8px_rgba(22,100,176,0.14)]'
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
