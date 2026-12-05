import { useMemo, useState } from 'react';
import { useSearchParams } from 'react-router-dom';
import PageHero from '../components/PageHero.jsx';
import FilterChips from '../components/FilterChips.jsx';
import { NewsCard } from '../components/NewsCard.jsx';
import DetailModal from '../components/DetailModal.jsx';
import EmptyState from '../components/EmptyState.jsx';
import { BadgeKategori } from '../components/Badges.jsx';
import Icon from '../components/Icon.jsx';
import { newsData, newsDetails } from '../data/data.js';
import { formatDate } from '../utils/format.js';

const KATEGORI_OPTIONS = [
  { value: 'Semua', label: 'Semua' },
  { value: 'Akademik', label: 'Akademik' },
  { value: 'Organisasi', label: 'Organisasi' },
  { value: 'Kompetisi', label: 'Kompetisi' },
  { value: 'Beasiswa', label: 'Beasiswa' },
];

export default function BeritaPage() {
  const [kategori, setKategori] = useState('Semua');
  const [query, setQuery] = useState('');
  const [searchParams, setSearchParams] = useSearchParams();

  const counts = useMemo(() => {
    const map = { Semua: newsData.length };
    for (const item of newsData) {
      map[item.category] = (map[item.category] || 0) + 1;
    }
    return map;
  }, []);

  const filteredNews = useMemo(() => {
    const q = query.trim().toLowerCase();
    return newsData
      .filter((n) => kategori === 'Semua' || n.category === kategori)
      .filter((n) => !q || n.title.toLowerCase().includes(q) || n.summary.toLowerCase().includes(q))
      .sort((a, b) => b.date.localeCompare(a.date));
  }, [kategori, query]);

  const bacaId = searchParams.get('baca');
  const selectedNews = useMemo(
    () => newsData.find((n) => String(n.id) === bacaId) || null,
    [bacaId]
  );

  const handleCloseModal = () => {
    const next = new URLSearchParams(searchParams);
    next.delete('baca');
    setSearchParams(next, { replace: true });
  };

  const handleReset = () => {
    setKategori('Semua');
    setQuery('');
  };

  return (
    <>
      <PageHero title="Berita Kampus">
        Informasi terkini dari lingkungan kampus.
      </PageHero>

      <section className="max-w-6xl mx-auto px-4 py-10 space-y-6">
        <div className="flex flex-col md:flex-row md:items-center justify-between gap-4">
          <FilterChips
            options={KATEGORI_OPTIONS}
            value={kategori}
            onChange={setKategori}
            counts={counts}
            label="Filter kategori berita"
          />

          <div className="relative w-full md:w-72">
            <Icon
              name="search"
              className="w-4 h-4 text-ink/50 absolute left-3.5 top-1/2 -translate-y-1/2 pointer-events-none"
            />
            <input
              type="search"
              value={query}
              onChange={(e) => setQuery(e.target.value)}
              placeholder="Cari berita..."
              aria-label="Cari berita"
              className="w-full pl-10 pr-4 py-2.5 rounded-xl bg-white border border-ink/20 text-sm focus:outline-none focus:border-teal-deep"
            />
          </div>
        </div>

        <p className="text-sm text-ink/65">
          Menampilkan <strong>{filteredNews.length}</strong> dari {newsData.length} berita
        </p>

        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-6">
          {filteredNews.length > 0 ? (
            filteredNews.map((item, idx) => (
              <NewsCard key={item.id} news={item} index={idx} />
            ))
          ) : (
            <EmptyState
              judul="Berita tidak ditemukan"
              teks="Coba ubah kata kunci pencarian atau pilih kategori lain."
              onReset={handleReset}
            />
          )}
        </div>
      </section>

      <DetailModal
        open={Boolean(selectedNews)}
        onClose={handleCloseModal}
        image={selectedNews?.image}
        title={selectedNews?.title}
        badges={
          selectedNews && (
            <>
              <BadgeKategori kategori={selectedNews.category} />
              <time dateTime={selectedNews.date} className="text-sm text-ink/60">
                {formatDate(selectedNews.date)}
              </time>
            </>
          )
        }
        body={selectedNews ? newsDetails[selectedNews.id] || selectedNews.summary : ''}
      />
    </>
  );
}