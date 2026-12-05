import { useMemo, useState } from 'react';
import { useSearchParams } from 'react-router-dom';
import PageHero from '../components/PageHero.jsx';
import FilterChips from '../components/FilterChips.jsx';
import PrestasiCard from '../components/PrestasiCard.jsx';
import DetailModal from '../components/DetailModal.jsx';
import EmptyState from '../components/EmptyState.jsx';
import { BadgeTingkat } from '../components/Badges.jsx';
import Icon from '../components/Icon.jsx';
import { prestasiData } from '../data/data.js';

// Urutan dari tahun terbaru (seperti page-prestasi.js)
const URUT = [...prestasiData].sort((a, b) => b.tahun - a.tahun || b.id - a.id);

// Hanya tampilkan tingkat yang memang ada datanya
const TINGKAT = ['Semua', 'Internasional', 'Nasional', 'Regional', 'Universitas'].filter(
  (t) => t === 'Semua' || prestasiData.some((p) => p.tingkat === t),
);
const BIDANG = ['Semua', ...new Set(URUT.map((p) => p.kategori))];

const TINGKAT_OPTIONS = TINGKAT.map((t) => ({ value: t, label: t }));
const BIDANG_OPTIONS = BIDANG.map((b) => ({ value: b, label: b }));

const cocok = (p, tingkat, bidang) =>
  (tingkat === 'Semua' || p.tingkat === tingkat) && (bidang === 'Semua' || p.kategori === bidang);

export default function PrestasiPage() {
  const [tingkat, setTingkat] = useState('Semua');
  const [bidang, setBidang] = useState('Semua');
  const [searchParams, setSearchParams] = useSearchParams();

  // Jumlah di tiap chip mengikuti filter yang lain
  const jumlahTingkat = useMemo(
    () => Object.fromEntries(TINGKAT.map((t) => [t, URUT.filter((p) => cocok(p, t, bidang)).length])),
    [bidang],
  );
  const jumlahBidang = useMemo(
    () => Object.fromEntries(BIDANG.map((b) => [b, URUT.filter((p) => cocok(p, tingkat, b)).length])),
    [tingkat],
  );

  const hasil = useMemo(() => URUT.filter((p) => cocok(p, tingkat, bidang)), [tingkat, bidang]);

  // Detail prestasi lewat ?detail=ID (link dari PrestasiCard / Dashboard)
  const detailId = searchParams.get('detail');
  const terpilih = useMemo(() => prestasiData.find((p) => String(p.id) === detailId) || null, [detailId]);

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
            <FilterChips options={TINGKAT_OPTIONS} value={tingkat} onChange={setTingkat} counts={jumlahTingkat} label="Filter tingkat kompetisi" />
          </div>
          <div>
            <p className="text-sm font-semibold mb-2">Kategori</p>
            <FilterChips options={BIDANG_OPTIONS} value={bidang} onChange={setBidang} counts={jumlahBidang} label="Filter kategori prestasi" />
          </div>
          <button type="button" className="btn btn-outline" onClick={aturUlang}>
            <Icon name="reset" className="w-4 h-4" />Reset Filter
          </button>
        </div>

        <p className="mt-6 text-sm text-ink/70" aria-live="polite">
          Menampilkan {hasil.length} dari {prestasiData.length} prestasi
        </p>
        <div className="mt-4 grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-6">
          {hasil.length > 0 ? (
            hasil.map((p, i) => <PrestasiCard key={p.id} prestasi={p} index={Math.min(i, 8)} />)
          ) : (
            <EmptyState judul="Belum ada prestasi yang cocok" teks="Coba pilih tingkat atau kategori lain." onReset={aturUlang} />
          )}
        </div>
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
