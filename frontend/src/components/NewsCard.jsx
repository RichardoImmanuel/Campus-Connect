import { Link } from 'react-router-dom';
import SmartImage from './SmartImage.jsx';
import { BadgeKategori } from './Badges.jsx';
import { formatDate } from '../utils/format.js';

export function NewsCard({ news: n, index = 0 }) {
  return (
    <article className="card card-hover reveal flex flex-col" style={{ '--i': index }}>
      <div className="card-media h-44"><SmartImage src={n.image} alt={n.title} /></div>
      <div className="p-5 flex flex-col flex-1">
        <div className="flex items-center justify-between gap-2">
          <BadgeKategori kategori={n.category} />
          <time dateTime={n.date} className="text-sm text-ink/60">{formatDate(n.date)}</time>
        </div>
        <h3 className="mt-3 font-display font-bold text-lg leading-snug">{n.title}</h3>
        <p className="mt-2 text-ink/75 line-clamp-3">{n.summary}</p>
        <Link to={`/berita?baca=${n.id}`} className="link-more mt-auto pt-3 self-start">Baca selengkapnya</Link>
      </div>
    </article>
  );
}

export function NewsFeatured({ news: n }) {
  return (
    <article className="card card-hover reveal flex flex-col h-full">
      <div className="card-media h-56 sm:h-72"><SmartImage src={n.image} alt={n.title} /></div>
      <div className="p-6 flex flex-col flex-1">
        <div className="flex items-center gap-3">
          <BadgeKategori kategori={n.category} />
          <time dateTime={n.date} className="text-sm text-ink/60">{formatDate(n.date)}</time>
        </div>
        <h3 className="mt-3 font-display font-extrabold text-2xl leading-snug">{n.title}</h3>
        <p className="mt-2 text-ink/75 line-clamp-3">{n.summary}</p>
        <div className="mt-auto pt-5">
          <Link to={`/berita?baca=${n.id}`} className="btn btn-ink">Baca selengkapnya</Link>
        </div>
      </div>
    </article>
  );
}

export function NewsCompact({ news: n, index = 0 }) {
  return (
    <Link to={`/berita?baca=${n.id}`} className="card card-hover reveal flex" style={{ '--i': index }}>
      <div className="card-media w-28 sm:w-40 shrink-0"><SmartImage src={n.image} alt={n.title} /></div>
      <div className="p-4 flex flex-col min-w-0">
        <div className="flex flex-wrap items-center gap-2">
          <BadgeKategori kategori={n.category} />
          <time dateTime={n.date} className="text-xs text-ink/60">{formatDate(n.date)}</time>
        </div>
        <h3 className="mt-2 font-display font-bold leading-snug line-clamp-3">{n.title}</h3>
      </div>
    </Link>
  );
}
