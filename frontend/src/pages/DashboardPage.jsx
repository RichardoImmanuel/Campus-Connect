import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import StatTile from '../components/home/StatTile.jsx';
import SectionHeading from '../components/home/SectionHeading.jsx';
import Icon from '../components/Icon.jsx';
import { NewsCompact, NewsFeatured } from '../components/NewsCard.jsx';
import { EventRow } from '../components/EventCard.jsx';
import PrestasiCard from '../components/PrestasiCard.jsx';
import { supabase } from '../lib/supabase.js';
import { ambilDataDashboard } from '../lib/dashboardData.js';

const KOSONG = { berita: [], event: [], prestasi: [], jumlah: { berita: 0, event: 0, prestasi: 0 } };

/** Ringkasan: statistik, berita terbaru, event mendatang, dan prestasi terbaru (dari Supabase). */
export default function DashboardPage() {
  const [data, setData] = useState(KOSONG);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [reloadKey, setReloadKey] = useState(0);

  useEffect(() => {
    let aktif = true;

    async function muat() {
      setLoading(true);
      setError('');
      try {
        const hasil = await ambilDataDashboard(supabase);
        if (aktif) setData(hasil);
      } catch {
        if (aktif) setError('Gagal memuat data dashboard. Periksa koneksi lalu coba lagi.');
      } finally {
        if (aktif) setLoading(false);
      }
    }

    muat();
    return () => { aktif = false; };
  }, [reloadKey]);

  const { berita, event, prestasi, jumlah } = data;
  const [utama, ...lainnya] = berita;

  const STATISTIK = [
    { to: '/berita',   ikon: 'news',     label: 'Berita kampus',      jumlah: jumlah.berita,   warna: 'bg-ink/10 text-ink' },
    { to: '/event',    ikon: 'calendar', label: 'Event kampus',       jumlah: jumlah.event,    warna: 'bg-teal/15 text-teal-deep' },
    { to: '/prestasi', ikon: 'trophy',   label: 'Prestasi mahasiswa', jumlah: jumlah.prestasi, warna: 'bg-sun/30 text-ink' },
  ];

  const pesanMuat = (teks) => <p className="text-ink/70" role="status" aria-live="polite">{teks}</p>;

  const kotakError = (
    <div className="bg-white border border-red-200 rounded-2xl p-6 text-center space-y-3" role="alert">
      <p className="text-sm font-semibold text-red-700">{error}</p>
      <button type="button" className="btn btn-ink" onClick={() => setReloadKey((k) => k + 1)}>
        <Icon name="reset" className="w-4 h-4" />Coba lagi
      </button>
    </div>
  );

  return (
    <>
      <section id="statistik" className="max-w-6xl mx-auto px-4 -mt-14 relative z-10" aria-label="Ringkasan statistik">
        <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
          {STATISTIK.map((s, i) => <StatTile key={s.to} {...s} index={i} />)}
        </div>
      </section>

      <section id="berita-terbaru" className="max-w-6xl mx-auto px-4 pt-16 pb-6">
        <SectionHeading
          judul="Berita Terbaru"
          deskripsi="Informasi terkini dari lingkungan kampus."
          to="/berita"
          linkLabel="Lihat semua berita"
        />
        <div className="mt-8">
          {loading ? pesanMuat('Memuat berita...') : error ? kotakError : !utama ? (
            <p className="text-ink/70">Belum ada berita.</p>
          ) : (
            <div className="grid grid-cols-1 lg:grid-cols-5 gap-6">
              <div className="lg:col-span-3"><NewsFeatured news={utama} /></div>
              <div className="lg:col-span-2 flex flex-col gap-4">
                {lainnya.map((n, i) => <NewsCompact key={n.id} news={n} index={i + 1} />)}
              </div>
            </div>
          )}
        </div>
      </section>

      <section id="event-mendatang" className="bg-white mt-12">
        <div className="max-w-6xl mx-auto px-4 py-16 grid grid-cols-1 lg:grid-cols-3 gap-10">
          <div>
            <h2 className="font-display font-extrabold text-3xl md:text-4xl">Event Mendatang</h2>
            <p className="mt-2 text-ink/70">Jangan lewatkan agenda penting kampus bulan ini.</p>
            <Link to="/event" className="btn btn-ink mt-6">Lihat semua event</Link>
          </div>
          <div className="lg:col-span-2 min-w-0 space-y-4">
            {loading ? pesanMuat('Memuat event...') : error ? null : event.length === 0 ? (
              <p className="text-ink/70">Belum ada event mendatang. Cek lagi nanti, atau lihat semua event untuk agenda yang sudah lewat.</p>
            ) : (
              event.map((e, i) => <EventRow key={e.id} event={e} index={i} />)
            )}
          </div>
        </div>
      </section>

      <section id="prestasi-terbaru" className="max-w-6xl mx-auto px-4 py-16">
        <SectionHeading
          judul="Prestasi Mahasiswa"
          deskripsi="Pencapaian terbaru mahasiswa di tingkat universitas hingga internasional."
          to="/prestasi"
          linkLabel="Lihat semua prestasi"
        />
        <div className="mt-8">
          {loading ? pesanMuat('Memuat prestasi...') : error ? null : prestasi.length === 0 ? (
            <p className="text-ink/70">Belum ada prestasi.</p>
          ) : (
            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-6">
              {prestasi.map((p, i) => <PrestasiCard key={p.id} prestasi={p} index={i} />)}
            </div>
          )}
        </div>
      </section>
    </>
  );
}