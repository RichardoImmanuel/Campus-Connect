import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import Icon from '../Icon.jsx';
import { supabase } from '../../lib/supabase.js';

/** Kartu "Pengumuman penting" di sisi kanan hero (data dari tabel pengumuman). */
export default function Pengumuman() {
  const [daftar, setDaftar] = useState([]);
  const [status, setStatus] = useState('loading'); // loading | ok | error

  useEffect(() => {
    let aktif = true;

    async function ambil() {
      try {
        const { data, error } = await supabase
          .from('pengumuman')
          .select('id, newsId, label, info')
          .order('id', { ascending: true })
          .limit(3);
        if (!aktif) return;
        if (error) {
          setStatus('error');
        } else {
          setDaftar(data ?? []);
          setStatus('ok');
        }
      } catch {
        if (aktif) setStatus('error');
      }
    }

    ambil();
    return () => { aktif = false; };
  }, []);

  return (
    <aside className="hero-card lg:col-span-2 bg-white/10 border border-white/20 rounded-2xl p-6" aria-labelledby="judulPengumuman">
      <h2 id="judulPengumuman" className="font-display font-bold text-xl flex items-center gap-2">
        <Icon name="megaphone" className="w-5 h-5 text-sun" />Pengumuman penting
      </h2>

      {status === 'loading' && <p className="mt-4 text-white/70" role="status">Memuat pengumuman...</p>}
      {status === 'error' && <p className="mt-4 text-white/70" role="alert">Pengumuman belum bisa dimuat.</p>}
      {status === 'ok' && daftar.length === 0 && <p className="mt-4 text-white/70">Belum ada pengumuman.</p>}

      {status === 'ok' && daftar.length > 0 && (
        <ul className="mt-4 divide-y divide-white/15">
          {daftar.map((p) => (
            <li key={p.id}>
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
      )}
    </aside>
  );
}