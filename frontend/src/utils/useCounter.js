import { useEffect, useState } from 'react';

/** Animasi angka 0 -> target, menghormati preferensi kurangi animasi. */
export function useCounter(target, durasi = 1000) {
  const [nilai, setNilai] = useState(0);

  useEffect(() => {
    const kurangi = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    const mulai = performance.now();
    let frame = requestAnimationFrame(function langkah(sekarang) {
      const p = kurangi ? 1 : Math.min(Math.max((sekarang - mulai) / durasi, 0), 1);
      setNilai(Math.floor(p * target));
      if (p < 1) frame = requestAnimationFrame(langkah);
    });
    return () => cancelAnimationFrame(frame);
  }, [target, durasi]);

  return nilai;
}
