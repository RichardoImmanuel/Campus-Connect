import { Link } from 'react-router-dom';
import SmartImage from './SmartImage.jsx';
import Icon from './Icon.jsx';
import { BadgeKategori, BadgeStatus } from './Badges.jsx';
import { dayAndMonth, eventStatus, formatDate } from '../utils/format.js';

export function EventCard({ event: e, index = 0, onDaftar }) {
  const status = eventStatus(e);
  const tutup = status === 'selesai';
  const fakta = [['calendar', formatDate(e.date)], ['clock', e.time], ['pin', e.location]];

  return (
    <article className="card card-hover reveal flex flex-col" style={{ '--i': index }}>
      <div className="card-media h-44 relative">
        <SmartImage src={e.image} alt={e.title} />
        <span className="absolute top-3 left-3"><BadgeStatus status={status} /></span>
      </div>
      <div className="p-5 flex flex-col flex-1">
        <div className="self-start"><BadgeKategori kategori={e.category} /></div>
        <h3 className="mt-3 font-display font-bold text-lg leading-snug">{e.title}</h3>
        <ul className="mt-3 space-y-1.5 text-sm text-ink/75">
          {fakta.map(([ikon, teks]) => (
            <li key={ikon} className="flex items-center gap-2">
              <Icon name={ikon} className="w-4 h-4 shrink-0 text-teal-deep" /><span>{teks}</span>
            </li>
          ))}
        </ul>
        <p className="mt-3 text-ink/75 line-clamp-2">{e.summary}</p>
        <div className="mt-auto pt-5 grid grid-cols-2 gap-2">
          <Link to={`/event?detail=${e.id}`} className="btn btn-outline">Lihat detail</Link>
          <button type="button" className="btn btn-sun" disabled={tutup} onClick={() => onDaftar?.(e)}>
            {tutup ? 'Selesai' : 'Daftar Event'}
          </button>
        </div>
      </div>
    </article>
  );
}

export function EventRow({ event: e, index = 0 }) {
  const t = dayAndMonth(e.date);
  return (
    <Link to={`/event?detail=${e.id}`} className="card card-hover reveal flex items-center gap-4 p-4" style={{ '--i': index }}>
      <div className="shrink-0 w-16 rounded-xl bg-ink text-white text-center py-2">
        <div className="font-display font-extrabold text-2xl leading-none">{t.hari}</div>
        <div className="text-xs mt-1">{t.bulan}</div>
      </div>
      <div className="min-w-0 flex-1">
        <div className="flex flex-wrap items-center gap-2">
          <BadgeKategori kategori={e.category} />
          <BadgeStatus status={eventStatus(e)} />
        </div>
        <h3 className="mt-1.5 font-display font-bold leading-snug">{e.title}</h3>
        <p className="mt-1 text-sm text-ink/70 flex items-center gap-1.5">
          <Icon name="pin" className="w-4 h-4 shrink-0" />
          <span className="truncate">{e.location} · {e.time}</span>
        </p>
      </div>
    </Link>
  );
}
