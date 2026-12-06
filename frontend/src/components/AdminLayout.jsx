import { Link, NavLink, Outlet } from 'react-router-dom';
import { useAuth } from '../context/auth.js';
import { MENU_ADMIN } from './menuAdmin.js';

const kelasTautan = ({ isActive }) =>
  `block whitespace-nowrap rounded-lg px-3 py-2 text-sm font-semibold transition-colors ${isActive ? 'bg-ink text-white' : 'text-ink hover:bg-ink/10'}`;

export default function AdminLayout() {
  const { user, signOut } = useAuth();

  return (
    <div className="min-h-screen flex flex-col md:flex-row bg-paper">
      <aside className="md:w-60 md:shrink-0 bg-white border-b md:border-b-0 md:border-r border-ink/10 md:min-h-screen md:sticky md:top-0 md:self-start">
        <div className="px-4 pt-4 md:pt-6">
          <Link to="/admin" className="font-display font-extrabold text-xl">Campus<span className="text-teal">Connect</span></Link>
          <p className="text-xs text-ink/60 mt-0.5">Panel admin</p>
        </div>
        <nav aria-label="Menu admin" className="mt-3 px-3 pb-3 md:mt-6">
          <ul className="flex md:flex-col gap-1 overflow-x-auto">
            {MENU_ADMIN.map((m) => (
              <li key={m.to}><NavLink to={m.to} end={m.end} className={kelasTautan}>{m.label}</NavLink></li>
            ))}
          </ul>
        </nav>
        <div className="hidden md:block px-4 pt-4 mt-4 border-t border-ink/10 text-sm">
          <p className="truncate text-ink/70" title={user?.email}>{user?.email}</p>
          <Link to="/" className="block mt-3 font-semibold text-teal-deep hover:underline">Lihat situs</Link>
          <button type="button" onClick={signOut} className="mt-3 font-semibold text-coral-deep hover:underline">Keluar</button>
        </div>
        <div className="md:hidden flex items-center justify-between px-4 pb-3 text-sm">
          <Link to="/" className="font-semibold text-teal-deep">Lihat situs</Link>
          <button type="button" onClick={signOut} className="font-semibold text-coral-deep">Keluar</button>
        </div>
      </aside>
      <main className="flex-1 min-w-0 p-4 sm:p-8">
        <Outlet />
      </main>
    </div>
  );
}
