import { MoveHorizontal } from 'lucide-react';

/**
 * Mobile-only banner above horizontally scrollable tables.
 */
export default function MobileScrollHint({ className = '' }) {
  return (
    <div
      className={`md:hidden no-print flex items-center justify-between gap-2 px-3.5 py-2 bg-gradient-to-r from-pink-50 to-rose-50 border-b border-pink-100 text-[11px] font-bold text-pink-700 ${className}`}
    >
      <span className="flex items-center gap-1.5">
        <MoveHorizontal className="w-3.5 h-3.5 text-pink-500 shrink-0" />
        <span>Geser tabel ke kanan / kiri untuk melihat semua kolom</span>
      </span>
      <span className="shrink-0 text-[10px] font-extrabold uppercase tracking-wider text-rose-600">
        ← Geser →
      </span>
    </div>
  );
}
