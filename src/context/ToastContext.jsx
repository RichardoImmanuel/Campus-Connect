import { useCallback, useRef, useState } from 'react';
import { ToastContext } from './toast.js';

export function ToastProvider({ children }) {
  const [pesan, setPesan] = useState('');
  const [tampil, setTampil] = useState(false);
  const timer = useRef(null);

  const toast = useCallback((teks) => {
    setPesan(teks);
    setTampil(true);
    clearTimeout(timer.current);
    timer.current = setTimeout(() => setTampil(false), 4000);
  }, []);

  return (
    <ToastContext.Provider value={toast}>
      {children}
      <div className={`toast ${tampil ? 'show' : ''}`} role="status" aria-live="polite">{pesan}</div>
    </ToastContext.Provider>
  );
}
