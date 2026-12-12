import { useEffect } from 'react';
import { AnimatePresence, motion } from 'framer-motion';
import { X } from 'lucide-react';
import SmoothImage from './SmoothImage';

export default function BrosurModal({ isOpen, onClose }) {
  useEffect(() => {
    const preload = new Image();
    preload.src = '/poster.jpg';
  }, []);

  useEffect(() => {
    if (!isOpen) return;
    const handleKeyDown = (e) => {
      if (e.key === 'Escape') onClose();
    };
    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, [isOpen, onClose]);

  return (
    <AnimatePresence>
      {isOpen && (
        <motion.div
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          exit={{ opacity: 0 }}
          transition={{ duration: 0.22, ease: 'easeOut' }}
          onClick={onClose}
          className="fixed inset-0 z-[100] flex items-center justify-center bg-black/75 p-4 sm:p-6"
          role="dialog"
          aria-modal="true"
          aria-label="Brosur Edukasi SakuBumi dan Bumi Hade"
        >
          <motion.div
            initial={{ opacity: 0, scale: 0.94, y: 12 }}
            animate={{ opacity: 1, scale: 1, y: 0 }}
            exit={{ opacity: 0, scale: 0.96, y: 8 }}
            transition={{ duration: 0.28, ease: [0.22, 1, 0.36, 1] }}
            onClick={(e) => e.stopPropagation()}
            className="relative w-full max-w-md rounded-2xl bg-white p-1.5 shadow-2xl ring-1 ring-white/20 will-change-transform"
          >
            <button
              type="button"
              onClick={onClose}
              aria-label="Tutup brosur"
              className="absolute -top-3 -right-3 z-10 flex h-9 w-9 items-center justify-center rounded-full bg-white text-[#0F4C36] shadow-lg ring-1 ring-slate-200 transition-transform hover:scale-105 hover:bg-[#F06418] hover:text-white cursor-pointer"
            >
              <X className="h-5 w-5" strokeWidth={2.5} />
            </button>

            <div className="relative overflow-hidden rounded-xl brosur-glossy bg-[#FAF7E8] aspect-[3/4] max-h-[84dvh] mx-auto">
              <SmoothImage
                src="/poster.jpg"
                alt="Brosur Resmi SakuBumi x Bumi Hade - Waspada Link Palsu"
                eager
                className="w-full h-full object-contain block"
              />
            </div>
          </motion.div>
        </motion.div>
      )}
    </AnimatePresence>
  );
}
