import { Link } from 'react-router-dom';
import Icon from '../Icon.jsx';
import { pengumumanData } from '../../data/data.js';

/** Kartu "Pengumuman penting" di sisi kanan hero. Tiap item membuka berita terkait. */
export default function Pengumuman() {
  return (
    <aside className="hero-card lg:col-span-2 bg-white/10 border border-white/20 rounded-2xl p-6" aria-labelledby="judulPengumuman">
      <h2 id="judulPengumuman" className="font-display font-bold text-xl flex items-center gap-2">
        <Icon name="megaphone" className="w-5 h-5 text-sun" />Pengumuman penting
      </h2>
      <ul className="mt-4 divide-y divide-white/15">
        {pengumumanData.map((p) => (
          <li key={p.newsId}>
            <Link
              to={`/berita?baca=${p.newsId}`}
              className="block py-3 rounded-lg transition-colors hover:bg-white/10 -mx-2 px-2"
            >
              <span className="block font-semibold">{p.label}</span>
              <span className="block text-sm text-sun">{p.info}</span>
            </Link>
          </li>
        ))}
      </ul>
    </aside>
  );
}