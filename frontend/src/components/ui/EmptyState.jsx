import { Sparkles } from 'lucide-react';
import { Button } from './Button';

export function EmptyState({
  icon: Icon,
  title,
  description,
  actionLabel,
  onAction,
  actionIcon,
  onSeedDemo,
  seedingDemo = false,
  demoLabel = 'Muat Data Sampel',
  className = '',
}) {
  return (
    <div
      className={`flex flex-col items-center justify-center text-center py-12 px-6 ${className}`}
    >
      {Icon && (
        <div className="w-14 h-14 rounded-2xl bg-[#E4EEF8] border border-[#1664B0]/25 text-[#1664B0] flex items-center justify-center mb-4">
          <Icon className="w-7 h-7 stroke-[1.75]" />
        </div>
      )}
      <h3 className="text-base font-semibold text-slate-900">{title}</h3>
      {description && (
        <p className="text-sm text-slate-500 max-w-md mt-1.5 leading-relaxed">{description}</p>
      )}
      {(actionLabel || onSeedDemo) && (
        <div className="mt-5 flex flex-wrap items-center justify-center gap-2.5">
          {actionLabel && onAction && (
            <Button variant="primary" size="md" icon={actionIcon} onClick={onAction}>
              {actionLabel}
            </Button>
          )}
          {onSeedDemo && (
            <Button
              variant="secondary"
              size="md"
              icon={Sparkles}
              loading={seedingDemo}
              onClick={onSeedDemo}
            >
              {demoLabel}
            </Button>
          )}
        </div>
      )}
    </div>
  );
}
