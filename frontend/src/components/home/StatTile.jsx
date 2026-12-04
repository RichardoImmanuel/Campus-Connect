import { Link } from 'react-router-dom';
import Icon from '../Icon.jsx';
import { useCounter } from '../../utils/useCounter.js';

/** Kartu statistik di dashboard: angka naik dari 0, klik untuk membuka halamannya. */
export default function StatTile({ to, ikon, label, jumlah, warna, index = 0 }) {
  const nilai = useCounter(jumlah);

  return (
    <Link to={to} className="card card-hover reveal flex items-center gap-4 p-5" style={{ '--i': index }}>
      <span className={`shrink-0 w-12 h-12 rounded-xl flex items-center justify-center ${warna}`}>
        <Icon name={ikon} className="w-6 h-6" />
      </span>
      <span className="min-w-0">
        <span className="block font-display font-extrabold text-4xl leading-none tabular-nums" aria-label={`${jumlah} ${label}`}>
          {nilai}
        </span>
        <span className="block mt-1 text-ink/70 font-semibold">{label}</span>
      </span>
    </Link>
  );
}