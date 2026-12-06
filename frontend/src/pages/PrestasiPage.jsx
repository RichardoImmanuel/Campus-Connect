import { useEffect, useMemo, useState } from 'react';
import { useSearchParams } from 'react-router-dom';
import PageHero from '../components/PageHero.jsx';
import FilterChips from '../components/FilterChips.jsx';
import PrestasiCard from '../components/PrestasiCard.jsx';
import DetailModal from '../components/DetailModal.jsx';
import EmptyState from '../components/EmptyState.jsx';
import { BadgeTingkat } from '../components/Badges.jsx';
import Icon from '../components/Icon.jsx';
import { supabase } from '../lib/supabase.js';

const URUTAN_TINGKAT = ['Semua', 'Internasional', 'Nasional', 'Regional', 'Universitas'];

const cocok = (p, tingkat, bidang) =>
  (tingkat === 'Semua' || p.tingkat === tingkat) && (bidang === 'Semua' || p.kategori === bidang);

export default function PrestasiPage() {
  const [prestasi, setPrestasi] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [reloadKey, setReloadKey] = useState(0);
  const [tingkat, setTingkat] = useState('Semua');
  const [bidang, setBidang] = useState('Semua');
  const [searchParams, setSearchParams] = useSearchParams();

  useEffect(() => {
    let aktif = true;

    async function ambilPrestasi() {
      setLoading(true);
      setError('');

      try {
        const { data, error: err } = await supabase
          .from('prestasi')
          .select('*')
          .order('tahun', { ascending: false })
          .order('id', { ascending: false });

        if (!aktif) return;
        if (err) {
          setError('Gagal memuat data prestasi. Periksa koneksi lalu coba lagi.');
        } else {
          setPrestasi(data ?? []);
        }
      } catch {
        if (!aktif) return;
        setError('Tidak dapat terhubung ke server. Periksa koneksi internetmu lalu coba lagi.');
      } finally {
        if (aktif) setLoading(false);
      }
    }

    ambilPrestasi();
    return () => { aktif = false; };
  }, [reloadKey]);

  // Hanya tampilkan tingkat yang memang ada datanya
  const tingkatList = useMemo(
    () => URUTAN_TINGKAT.filter((t) => t === 'Semua' || prestasi.some((p) => p.tingkat === t)),
    [prestasi],
  );
  const bidangList = useMemo(() => ['Semua', ...new Set(prestasi.map((p) => p.kategori))], [prestasi]);

  const tingkatOptions = useMemo(() => tingkatList.map((t) => ({ value: t, label: t })), [tingkatList]);
  const bidangOptions = useMemo(() => bidangList.map((b) => ({ value: b, label: b })), [bidangList]);

  // Jumlah di tiap chip mengikuti filter yang lain
  const jumlahTingkat = useMemo(
    () => Object.fromEntries(tingkatList.map((t) => [t, prestasi.filter((p) => cocok(p, t, bidang)).length])),
    [prestasi, tingkatList, bidang],
  );
  const jumlahBidang = useMemo(
    () => Object.fromEntries(bidangList.map((b) => [b, prestasi.filter((p) => cocok(p, tingkat, b)).length])),
    [prestasi, bidangList, tingkat],
  );

  const hasil = useMemo(() => prestasi.filter((p) => cocok(p, tingkat, bidang)), [prestasi, tingkat, bidang]);

  // Detail prestasi lewat ?detail=ID (link dari PrestasiCard / Dashboard)
  const detailId = searchParams.get('detail');
  const terpilih = useMemo(() => prestasi.find((p) => String(p.id) === detailId) || null, [prestasi, detailId]);

  const tutupDetail = () => {
    const next = new URLSearchParams(searchParams);
    next.delete('detail');
    setSearchParams(next, { replace: true });
  };

  const aturUlang = () => {
    setTingkat('Semua');
    setBidang('Semua');
  };

  return (
    <>
      <PageHero title="Prestasi Mahasiswa">
        Berbagai pencapaian mahasiswa dalam bidang akademik, teknologi, kreativitas, dan pengabdian kepada masyarakat.
      </PageHero>

      <section id="prestasi" className="max-w-6xl mx-auto px-4 py-10">
        <div className="bg-white border border-ink/10 rounded-2xl p-4 sm:p-5 space-y-4">
          <div>
            <p className="text-sm font-semibold mb-2">Tingkat kompetisi</p>
            <FilterChips options={tingkatOptions} value={tingkat} onChange={setTingkat} counts={jumlahTingkat} label="Filter tingkat kompetisi" />
          </div>
          <div>
            <p className="text-sm font-semibold mb-2">Kategori</p>
            <FilterChips options={bidangOptions} value={bidang} onChange={setBidang} counts={jumlahBidang} label="Filter kategori prestasi" />
          </div>
          <button type="button" className="btn btn-outline" onClick={aturUlang}>
            <Icon name="reset" className="w-4 h-4" />Reset Filter
          </button>
        </div>

        {loading ? (
          <p className="mt-6 text-sm text-ink/70" role="status" aria-live="polite">
            Memuat data prestasi...
          </p>
        ) : error ? (
          <div className="mt-6 bg-white border border-red-200 rounded-2xl p-6 text-center space-y-3" role="alert">
            <p className="text-sm font-semibold text-red-700">{error}</p>
            <button type="button" className="btn btn-ink" onClick={() => setReloadKey((k) => k + 1)}>
              <Icon name="reset" className="w-4 h-4" />Coba lagi
            </button>
          </div>
        ) : (
          <>
            <p className="mt-6 text-sm text-ink/70" aria-live="polite">
              Menampilkan {hasil.length} dari {prestasi.length} prestasi
            </p>
            <div className="mt-4 grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-6">
              {hasil.length > 0 ? (
                hasil.map((p, i) => <PrestasiCard key={p.id} prestasi={p} index={Math.min(i, 8)} />)
              ) : (
                <EmptyState judul="Belum ada prestasi yang cocok" teks="Coba pilih tingkat atau kategori lain." onReset={aturUlang} />
              )}
            </div>
          </>
        )}
      </section>

      <DetailModal
        open={Boolean(terpilih)}
        onClose={tutupDetail}
        image={terpilih?.image}
        alt={terpilih?.lomba}
        title={terpilih?.nama}
        badges={
          terpilih && (
            <>
              <span className="badge badge-beasiswa">{terpilih.peringkat}</span>
              <BadgeTingkat tingkat={terpilih.tingkat} />
              <span className="badge badge-netral">{terpilih.kategori}</span>
            </>
          )
        }
        facts={terpilih ? [['award', 'Lomba', terpilih.lomba], ['calendar', 'Tahun', String(terpilih.tahun)]] : []}
        body={terpilih ? terpilih.deskripsi : ''}
      />
    </>
  );
}
