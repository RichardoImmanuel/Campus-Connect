import { useId } from 'react';
import Modal from './Modal.jsx';
import Icon from './Icon.jsx';
import SmartImage from './SmartImage.jsx';

/** facts: [[namaIkon, label, nilai]] */
export default function DetailModal({ open, onClose, image, alt, title, badges, facts = [], body, actions }) {
  const titleId = useId();
  return (
    <Modal open={open} onClose={onClose} labelledBy={titleId}>
      <button type="button" onClick={onClose} aria-label="Tutup" className="absolute top-3 right-3 z-10 bg-white rounded-full w-11 h-11 shadow flex items-center justify-center text-ink">
        <Icon name="x" />
      </button>
      {image && <div className="card-media h-56 sm:h-72"><SmartImage src={image} alt={alt || title} /></div>}
      <div className="p-6 sm:p-8">
        <div className="flex flex-wrap items-center gap-2">{badges}</div>
        <h2 id={titleId} className="font-display font-extrabold text-2xl sm:text-3xl mt-3 leading-snug">{title}</h2>
        <dl className="mt-3 space-y-1.5 text-sm text-ink/75">
          {facts.map(([ikon, label, nilai]) => (
            <div key={label} className="flex items-start gap-2">
              <Icon name={ikon} className="w-4 h-4 mt-1 shrink-0 text-teal-deep" />
              <div><dt className="sr-only">{label}</dt><dd>{nilai}</dd></div>
            </div>
          ))}
        </dl>
        <div className="mt-5 text-ink/80 leading-7 whitespace-pre-line">{body}</div>
        <div className="mt-6 flex flex-wrap gap-3">
          {actions || <button type="button" className="btn btn-ink" onClick={onClose}>Tutup</button>}
        </div>
      </div>
    </Modal>
  );
}
