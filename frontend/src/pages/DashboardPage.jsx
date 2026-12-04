import { Link } from 'react-router-dom';
import StatTile from '../components/home/StatTile.jsx';
import SectionHeading from '../components/home/SectionHeading.jsx';
import { NewsCompact, NewsFeatured } from '../components/NewsCard.jsx';
import { EventRow } from '../components/EventCard.jsx';
import PrestasiCard from '../components/PrestasiCard.jsx';
import { eventsData, newsData, prestasiData } from '../data/data.js';
import { eventStatus, parseDate } from '../utils/format.js';

// Data diurutkan sekali di luar komponen (data bersifat statis).
const beritaTerbaru = [...newsData].sort((a, b) => parseDate(b.date) - parseDate(a.date)).slice(0, 4);
const eventUrut = [...eventsData].sort((a, b) => parseDate(a.date) - parseDate(b.date));
const prestasiTerbaru = [...prestasiData].sort((a, b) => b.tahun - a.tahun || b.id - a.id).slice(0, 3);

const STATISTIK = [
  { to: '/berita',   ikon: 'news',     label: 'Berita kampus',      jumlah: newsData.length,     warna: 'bg-ink/10 text-ink' },
  { to: '/event',    ikon: 'calendar', label: 'Event kampus',       jumlah: eventsData.length,   warna: 'bg-teal/15 text-teal-deep' },
  { to: '/prestasi', ikon: 'trophy',   label: 'Prestasi mahasiswa', jumlah: prestasiData.length, warna: 'bg-sun/30 text-ink' },
];

/** Ringkasan: statistik, berita terbaru, event mendatang, dan prestasi terbaru. */
export default function DashboardPage() {
  const [utama, ...lainnya] = beritaTerbaru;

  // Event yang belum selesai. Jika semuanya sudah lewat, tampilkan 3 event terakhir sebagai gantinya.
  const mendatang = eventUrut.filter((e) => eventStatus(e) !== 'selesai').slice(0, 3);
  const adaMendatang = mendatang.length > 0;
  const eventTampil = adaMendatang ? mendatang : eventUrut.slice(-3).reverse();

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
        <div className="mt-8 grid grid-cols-1 lg:grid-cols-5 gap-6">
          <div className="lg:col-span-3"><NewsFeatured news={utama} /></div>
          <div className="lg:col-span-2 flex flex-col gap-4">
            {lainnya.map((n, i) => <NewsCompact key={n.id} news={n} index={i + 1} />)}
          </div>
        </div>
      </section>

      <section id="event-mendatang" className="bg-white mt-12">
        <div className="max-w-6xl mx-auto px-4 py-16 grid grid-cols-1 lg:grid-cols-3 gap-10">
          <div>
            <h2 className="font-display font-extrabold text-3xl md:text-4xl">
              {adaMendatang ? 'Event Mendatang' : 'Event Terbaru'}
            </h2>
            <p className="mt-2 text-ink/70">
              {adaMendatang
                ? 'Jangan lewatkan agenda penting kampus bulan ini.'
                : 'Belum ada event mendatang. Ini agenda kampus yang baru berlalu.'}
            </p>
            <Link to="/event" className="btn btn-ink mt-6">Lihat semua event</Link>
          </div>
          <div className="lg:col-span-2 min-w-0 space-y-4">
            {eventTampil.map((e, i) => <EventRow key={e.id} event={e} index={i} />)}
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
        <div className="mt-8 grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-6">
          {prestasiTerbaru.map((p, i) => <PrestasiCard key={p.id} prestasi={p} index={i} />)}
        </div>
      </section>
    </>
  );
}