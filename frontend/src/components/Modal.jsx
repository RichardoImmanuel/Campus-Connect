import { useEffect, useRef } from 'react';
import { createPortal } from 'react-dom';

const FOKUS = 'button:not([disabled]), a[href], input, select, textarea';

export default function Modal({ open, onClose, labelledBy, className = 'max-w-2xl', children }) {
  const ref = useRef(null);
  const onCloseRef = useRef(onClose);

  useEffect(() => {
    onCloseRef.current = onClose;
  });

  useEffect(() => {
    if (!open) return undefined;
    const pemicu = document.activeElement;
    const el = ref.current;
    document.body.style.overflow = 'hidden';
    const frame = requestAnimationFrame(() => {
      (el.querySelector('[data-autofocus]') || el.querySelector(FOKUS))?.focus();
    });

    function onKey(ev) {
      if (ev.key === 'Escape') onCloseRef.current();
      if (ev.key !== 'Tab') return;
      const daftar = [...el.querySelectorAll(FOKUS)].filter((n) => n.offsetParent !== null);
      if (!daftar.length) return;
      const awal = daftar[0];
      const akhir = daftar[daftar.length - 1];
      if (ev.shiftKey && document.activeElement === awal) { ev.preventDefault(); akhir.focus(); }
      else if (!ev.shiftKey && document.activeElement === akhir) { ev.preventDefault(); awal.focus(); }
    }
    document.addEventListener('keydown', onKey);

    return () => {
      cancelAnimationFrame(frame);
      document.removeEventListener('keydown', onKey);
      document.body.style.overflow = '';
      pemicu?.focus?.();
    };
  }, [open]);

  if (!open) return null;

  return createPortal(
    <div
      ref={ref}
      className="modal-overlay is-open"
      role="dialog"
      aria-modal="true"
      aria-labelledby={labelledBy}
      onClick={(ev) => ev.target === ev.currentTarget && onClose()}
    >
      <div className={`modal-panel bg-white rounded-2xl w-full max-h-[90vh] overflow-y-auto relative ${className}`}>
        {children}
      </div>
    </div>,
    document.body,
  );
}
