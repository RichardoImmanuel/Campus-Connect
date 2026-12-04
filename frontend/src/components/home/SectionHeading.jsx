import { Link } from 'react-router-dom';

/** Judul bagian + tautan "lihat semua" (dipakai Berita & Prestasi di dashboard). */
export default function SectionHeading({ id, judul, deskripsi, to, linkLabel }) {
  return (
    <div className="flex flex-wrap items-end justify-between gap-x-6">
      <div>
        <h2 id={id} className="font-display font-extrabold text-3xl md:text-4xl">{judul}</h2>
        <p className="mt-2 text-ink/70">{deskripsi}</p>
      </div>
      <Link to={to} className="link-more">{linkLabel}</Link>
    </div>
  );
}