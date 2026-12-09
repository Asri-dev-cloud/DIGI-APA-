import { forwardRef } from 'react';

export const Card = forwardRef(function Card(
  { children, className = '', padding = 'p-5', hover = false, variant = 'default', ...rest },
  ref
) {
  const surfaceClass =
    variant === 'dark'
      ? 'bg-gradient-to-br from-[#F06418] via-[#E5580D] to-[#C2410C] border border-[#F06418]/20 text-white'
      : 'bg-white border border-[#E6DFCE]';

  return (
    <div
      ref={ref}
      className={`${surfaceClass} rounded-2xl shadow-[0_1px_3px_rgba(28,25,23,0.03),0_8px_24px_-12px_rgba(240,100,24,0.08)] ${hover
        ? variant === 'dark'
          ? 'transition-all duration-200 hover:shadow-[0_16px_36px_-10px_rgba(240,100,24,0.38)]'
          : 'transition-all duration-200 hover:border-[#F06418]/45 hover:shadow-[0_12px_28px_-10px_rgba(240,100,24,0.14)]'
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
          <h3 className="text-sm sm:text-base font-bold text-[#18191D] tracking-tight">
            {title}
          </h3>
          {tooltip}
        </div>
        {subtitle && <p className="text-xs text-[#64748B] mt-0.5">{subtitle}</p>}
      </div>
      {action && <div className="flex flex-wrap items-center gap-2">{action}</div>}
    </div>
  );
}
