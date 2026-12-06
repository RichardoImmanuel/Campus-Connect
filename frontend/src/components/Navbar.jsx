import { useState } from 'react';
import { Link, NavLink } from 'react-router-dom';
import Icon from './Icon.jsx';
import { MENU } from './menu.js';

const MENU_NAV = [...MENU, { to: '/admin', label: 'Admin' }];

function Tautan({ className, onClick }) {
  return MENU_NAV.map((m) => (
    <li key={m.to}>
      <NavLink to={m.to} end={m.to === '/'} className={className} onClick={onClick}>
        {m.label}
      </NavLink>
    </li>
  ));
}

export default function Navbar() {
  const [buka, setBuka] = useState(false);

  return (
    <header className="sticky top-0 z-40 bg-white/90 backdrop-blur border-b border-ink/10">
      <nav className="max-w-6xl mx-auto px-4 h-16 flex items-center justify-between" aria-label="Navigasi utama">
        <Link to="/" className="font-display font-extrabold text-xl">
          Campus<span className="text-teal">Connect</span>
        </Link>
        <ul className="hidden md:flex items-center gap-8 text-sm font-semibold">
          <Tautan className="nav-link" />
        </ul>
        <button
          type="button"
          className="md:hidden icon-btn"
          aria-expanded={buka}
          aria-controls="navMobile"
          aria-label={buka ? 'Tutup menu' : 'Buka menu'}
          onClick={() => setBuka(!buka)}
        >
          <Icon name="menu" className="w-6 h-6" />
        </button>
      </nav>
      <div id="navMobile" className={`collapsible md:hidden ${buka ? 'open' : ''}`}>
        <div>
          <ul className="max-w-6xl mx-auto px-4 pb-3 flex flex-col gap-1">
            <Tautan className="nav-link-mobile" onClick={() => setBuka(false)} />
          </ul>
        </div>
      </div>
    </header>
  );
}
