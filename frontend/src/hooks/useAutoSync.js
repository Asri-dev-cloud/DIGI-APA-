import { useEffect, useRef } from 'react';

/**
 * Sinkronisasi data otomatis saat tab kembali fokus/terlihat
 * dan secara berkala di latar belakang tanpa mengganggu UI.
 */
export function useAutoSync(callback, intervalMs = 15000, enabled = true) {
  const cbRef = useRef(callback);
  cbRef.current = callback;

  useEffect(() => {
    if (!enabled) return undefined;

    const trigger = () => {
      if (document.visibilityState === 'hidden') return;
      cbRef.current?.();
    };

    const onVisibility = () => {
      if (document.visibilityState === 'visible') trigger();
    };

    window.addEventListener('focus', trigger);
    document.addEventListener('visibilitychange', onVisibility);
    const timer = setInterval(trigger, intervalMs);

    return () => {
      window.removeEventListener('focus', trigger);
      document.removeEventListener('visibilitychange', onVisibility);
      clearInterval(timer);
    };
  }, [intervalMs, enabled]);
}
