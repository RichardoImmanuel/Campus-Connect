import { Link } from 'react-router-dom';
import SmartImage from './SmartImage.jsx';
import { BadgeTingkat } from './Badges.jsx';

export default function PrestasiCard({ prestasi: p, index = 0 }) {
  return (
    <article className="card card-hover reveal flex flex-col" style={{ '--i': index }}>
      <div className="card-media h-48 relative">
        <SmartImage src={p.image} alt={p.lomba} />
        <span className="absolute top-3 left-3"><BadgeTingkat tingkat={p.tingkat} /></span>
      </div>
      <div className="p-5 flex flex-col flex-1">
        <div className="flex items-center justify-between gap-2">
          <span className="badge badge-beasiswa">{p.peringkat}</span>
          <span className="text-sm font-semibold text-ink/60">{p.tahun}</span>
        </div>
        <h3 className="mt-3 font-display font-bold text-lg leading-snug">{p.nama}</h3>
        <p className="mt-1 text-sm font-semibold text-teal-deep">{p.lomba}</p>
        <p className="mt-2 text-sm text-ink/75 leading-relaxed line-clamp-2">{p.deskripsi}</p>
        <div className="mt-auto pt-4 flex items-center justify-between gap-2">
          <span className="badge badge-netral">{p.kategori}</span>
          <Link to={`/prestasi?detail=${p.id}`} className="link-more">Lihat detail</Link>
        </div>
      </div>
    </article>
  );
}
