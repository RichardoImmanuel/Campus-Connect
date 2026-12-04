import { Link } from 'react-router-dom';
import { MENU } from './menu.js';

export default function Footer() {
  return (
    <footer className="bg-ink text-white/60 text-sm on-dark">
      <div className="max-w-6xl mx-auto px-4 py-6 flex flex-col sm:flex-row sm:items-center sm:justify-between gap-3">
        <p>&copy; 2026 CampusConnect – Portal Informasi Mahasiswa</p>
        <ul className="flex flex-wrap gap-x-5">
          {MENU.map((m) => (
            <li key={m.to}>
              <Link to={m.to} className="inline-block py-1 hover:text-white">{m.label}</Link>
            </li>
          ))}
        </ul>
      </div>
    </footer>
  );
}
