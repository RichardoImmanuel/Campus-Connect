import { Link } from 'react-router-dom';
import Pengumuman from '../components/home/Pengumuman.jsx';
import DashboardPage from './DashboardPage.jsx';

/**
 * Halaman utama ("/"): hero + pengumuman, lalu ringkasan dashboard.
 * Susunannya sama dengan index.html lama.
 */
export default function HomePage() {
  return (
    <>
      <section className="bg-ink text-white on-dark">
        <div className="max-w-6xl mx-auto px-4 pt-14 pb-24 md:pt-20 md:pb-28 grid grid-cols-1 lg:grid-cols-5 gap-10 items-center">
          <div className="lg:col-span-3">
            <h1 className="font-display font-extrabold text-4xl md:text-6xl leading-tight">
              Semua kabar kampus, dalam satu tempat.
            </h1>
            <p className="mt-5 text-lg text-white/80 max-w-xl">
              CampusConnect membantu mahasiswa mengikuti berita akademik, kegiatan organisasi,
              kompetisi, dan info beasiswa tanpa harus bertanya ke banyak grup chat.
            </p>
            <div className="mt-8 flex flex-wrap gap-3">
              <Link to="/berita" className="btn btn-sun px-6">Lihat berita terbaru</Link>
              <Link to="/event" className="btn btn-light px-6">Lihat event mendatang</Link>
            </div>
          </div>
          <Pengumuman />
        </div>
      </section>

      <DashboardPage />
    </>
  );
}