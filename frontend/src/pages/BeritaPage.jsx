import { useEffect, useMemo, useState } from 'react';
import { useSearchParams } from 'react-router-dom';
import PageHero from '../components/PageHero.jsx';
import FilterChips from '../components/FilterChips.jsx';
import { NewsCard } from '../components/NewsCard.jsx';
import DetailModal from '../components/DetailModal.jsx';
import EmptyState from '../components/EmptyState.jsx';
import { BadgeKategori } from '../components/Badges.jsx';
import Icon from '../components/Icon.jsx';
import { supabase } from '../lib/supabase.js';
import { formatDate } from '../utils/format.js';

const KATEGORI_OPTIONS = [
  { value: 'Semua', label: 'Semua' },
  { value: 'Akademik', label: 'Akademik' },
  { value: 'Organisasi', label: 'Organisasi' },
  { value: 'Kompetisi', label: 'Kompetisi' },
  { value: 'Beasiswa', label: 'Beasiswa' },
];

export default function BeritaPage() {
  const [newsList, setNewsList] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [reloadKey, setReloadKey] = useState(0);

  const [kategori, setKategori] = useState('Semua');
  const [query, setQuery] = useState('');
  const [searchParams, setSearchParams] = useSearchParams();

  const bacaId = searchParams.get('baca');
  const [selectedNews, setSelectedNews] = useState(null);
  const [detailLoading, setDetailLoading] = useState(false);
  const [detailError, setDetailError] = useState('');

  // 1. Fetch daftar berita dari Supabase (tanpa kolom content agar payload ringan)
  useEffect(() => {
    let aktif = true;

    async function ambilDaftarBerita() {
      setLoading(true);
      setError('');

      const { data, error: err } = await supabase
        .from('berita')
        .select('id, title, date, category, image, summary')
        .order('date', { ascending: false })
        .order('id', { ascending: false });

      if (!aktif) return;

      if (err) {
        setError('Gagal memuat daftar berita. Periksa koneksi atau coba lagi.');
        setNewsList([]);
      } else {
        setNewsList(data ?? []);
      }
      setLoading(false);
    }

    ambilDaftarBerita();
    return () => {
      aktif = false;
    };
  }, [reloadKey]);

  // 2. Fetch single berita by id saat modal detail dibuka (?baca=<id>)
  useEffect(() => {
    if (!bacaId) {
      setSelectedNews(null);
      setDetailError('');
      setDetailLoading(false);
      return;
    }

    // Validasi angka agar tidak memicu error sintaks bigint di PostgreSQL
    if (!/^\d+$/.test(bacaId)) {
      setSelectedNews(null);
      setDetailError('Berita tidak ditemukan.');
      setDetailLoading(false);
      return;
    }

    let aktif = true;

    async function ambilDetailBerita() {
      setSelectedNews(null);
      setDetailError('');
      setDetailLoading(true);

      const { data, error: err } = await supabase
        .from('berita')
        .select('id, title, date, category, image, summary, content')
        .eq('id', bacaId)
        .maybeSingle();

      if (!aktif) return;

      if (err) {
        setDetailError('Gagal memuat detail berita. Coba buka kembali.');
      } else if (!data) {
        setDetailError('Berita tidak ditemukan.');
      } else {
        setSelectedNews(data);
      }
      setDetailLoading(false);
    }

    ambilDetailBerita();
    return () => {
      aktif = false;
    };
  }, [bacaId]);

  const counts = useMemo(() => {
    const map = { Semua: newsList.length };
    for (const item of newsList) {
      map[item.category] = (map[item.category] || 0) + 1;
    }
    return map;
  }, [newsList]);

  const filteredNews = useMemo(() => {
    const q = query.trim().toLowerCase();
    return newsList
      .filter((n) => kategori === 'Semua' || n.category === kategori)
      .filter(
        (n) =>
          !q ||
          n.title.toLowerCase().includes(q) ||
          n.summary.toLowerCase().includes(q)
      );
  }, [newsList, kategori, query]);

  // Data preview dari list sambil menunggu fetch detail selesai
  const previewNews = useMemo(
    () => newsList.find((n) => String(n.id) === bacaId) || null,
    [newsList, bacaId]
  );
  const modalNews = selectedNews || previewNews;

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

        {loading ? (
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-6">
            {[1, 2, 3].map((n) => (
              <div
                key={n}
                className="h-80 rounded-2xl bg-ink/10 animate-pulse"
              />
            ))}
          </div>
        ) : error ? (
          <div className="rounded-2xl border border-red-200 bg-red-50 p-6 text-center space-y-3">
            <p className="text-sm text-red-700">{error}</p>
            <button
              type="button"
              onClick={() => setReloadKey((k) => k + 1)}
              className="px-4 py-2 rounded-xl bg-teal-deep text-white text-sm font-medium hover:opacity-90"
            >
              Coba Lagi
            </button>
          </div>
        ) : (
          <>
            <p className="text-sm text-ink/65">
              Menampilkan <strong>{filteredNews.length}</strong> dari {newsList.length} berita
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
          </>
        )}
      </section>

      <DetailModal
        open={Boolean(bacaId)}
        onClose={handleCloseModal}
        image={!detailError ? modalNews?.image : undefined}
        title={
          detailError
            ? 'Berita tidak tersedia'
            : modalNews?.title || (detailLoading ? 'Memuat berita...' : '')
        }
        badges={
          !detailError &&
          modalNews && (
            <>
              <BadgeKategori kategori={modalNews.category} />
              <time dateTime={modalNews.date} className="text-sm text-ink/60">
                {formatDate(modalNews.date)}
              </time>
            </>
          )
        }
        body={
          detailError
            ? detailError
            : detailLoading
              ? 'Memuat isi lengkap berita...'
              : selectedNews?.content || modalNews?.summary || ''
        }
      />
    </>
  );
}