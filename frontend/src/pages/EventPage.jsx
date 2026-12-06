import { useEffect, useMemo, useState } from 'react';
import { useSearchParams } from 'react-router-dom';
import PageHero from '../components/PageHero.jsx';
import FilterChips from '../components/FilterChips.jsx';
import { EventCard } from '../components/EventCard.jsx';
import EventModal from '../components/EventModal.jsx';
import EventRegisterModal from '../components/EventRegisterModal.jsx';
import EmptyState from '../components/EmptyState.jsx';
import Icon from '../components/Icon.jsx';
import { useToast } from '../context/toast.js';
import { supabase } from '../lib/supabase.js';
import { STATUS_LABEL, eventStatus } from '../utils/format.js';

const DAFTAR_STATUS = ['Semua', 'akan', 'berlangsung', 'selesai'];
const STATUS_OPTIONS = DAFTAR_STATUS.map((s) => ({ value: s, label: s === 'Semua' ? 'Semua Status' : STATUS_LABEL[s] }));

export default function EventPage() {
  const [kategori, setKategori] = useState('Semua');
  const [status, setStatus] = useState('Semua');
  const [daftarId, setDaftarId] = useState(null); // id event yang didaftari; null = form tertutup
  const [searchParams, setSearchParams] = useSearchParams();
  const toast = useToast();
  const [events, setEvents] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [reloadKey, setReloadKey] = useState(0);

  useEffect(() => {
    let aktif = true;

    async function ambilEvent() {
      setLoading(true);
      setError('');
      try {
        const { data, error: err } = await supabase
          .from('events')
          .select('*')
          .order('date', { ascending: true })
          .order('id', { ascending: true });

        if (!aktif) return;
        if (err) setError('Gagal memuat data event. Periksa koneksi lalu coba lagi.');
        else setEvents(data ?? []);
      } catch {
        if (!aktif) return;
        setError('Tidak dapat terhubung ke server. Periksa koneksi internetmu lalu coba lagi.');
      } finally {
        if (aktif) setLoading(false);
      }
    }

    ambilEvent();
    return () => { aktif = false; };
  }, [reloadKey]);

  // Tambahkan status (dihitung di sisi klien)
  const items = useMemo(
    () => events.map((e) => ({ e, status: eventStatus(e) })),
    [events],
  );

  const kategoriList = useMemo(() => ['Semua', ...new Set(items.map(({ e }) => e.category))], [items]);
  const kategoriOptions = useMemo(
    () => kategoriList.map((k) => ({ value: k, label: k === 'Semua' ? 'Semua Kategori' : k })),
    [kategoriList],
  );

  // Jumlah per chip mengikuti filter lain (seperti versi lama)
  const cocokKategori = (e, k) => k === 'Semua' || e.category === k;
  const cocokStatus = (s, st) => st === 'Semua' || s === st;

  const jumlahKategori = useMemo(() => {
    const map = {};
    for (const k of kategoriList) map[k] = items.filter(({ e, status: s }) => cocokKategori(e, k) && cocokStatus(s, status)).length;
    return map;
  }, [items, kategoriList, status]);

  const jumlahStatus = useMemo(() => {
    const map = {};
    for (const st of DAFTAR_STATUS) map[st] = items.filter(({ e, status: s }) => cocokStatus(s, st) && cocokKategori(e, kategori)).length;
    return map;
  }, [items, kategori]);

  const hasil = useMemo(
    () => items.filter(({ e, status: s }) => cocokKategori(e, kategori) && cocokStatus(s, status)).map(({ e }) => e),
    [items, kategori, status],
  );

  // Detail event lewat ?detail=ID
  const detailId = searchParams.get('detail');
  const selectedEvent = useMemo(
    () => events.find((e) => String(e.id) === detailId) || null,
    [events, detailId],
  );

  const tutupDetail = () => {
    const next = new URLSearchParams(searchParams);
    next.delete('detail');
    setSearchParams(next, { replace: true });
  };

  const bukaDaftar = (e) => {
    if (detailId) tutupDetail();
    setDaftarId(e.id);
  };

  const handleSukses = (nama, acara) => {
    setDaftarId(null);
    toast(`Pendaftaran berhasil! ${nama} terdaftar di ${acara}.`);
  };

  const handleReset = () => {
    setKategori('Semua');
    setStatus('Semua');
  };

  return (
    <>
      <PageHero title="Event Kampus">Jangan lewatkan agenda penting kampus bulan ini.</PageHero>

      <section id="upcoming-events" className="max-w-6xl mx-auto px-4 py-10">
        <div className="bg-white border border-ink/10 rounded-2xl p-4 sm:p-5 space-y-4">
          <div>
            <p className="text-sm font-semibold mb-2">Kategori</p>
            <FilterChips options={kategoriOptions} value={kategori} onChange={setKategori} counts={jumlahKategori} label="Filter kategori event" />
          </div>
          <div>
            <p className="text-sm font-semibold mb-2">Status</p>
            <FilterChips options={STATUS_OPTIONS} value={status} onChange={setStatus} counts={jumlahStatus} label="Filter status event" />
          </div>
          <button type="button" className="btn btn-outline" onClick={handleReset}>
            <Icon name="reset" className="w-4 h-4" />Reset Filter
          </button>
        </div>

        {!loading && !error && (
          <p className="mt-6 text-sm text-ink/70" aria-live="polite">
            Menampilkan {hasil.length} dari {events.length} event
          </p>
        )}
        <div className="mt-4 grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-6">
          {loading ? (
            <p className="col-span-full text-center text-ink/70" role="status">Memuat event...</p>
          ) : error ? (
            <div className="col-span-full text-center">
              <p className="error-text" role="alert">{error}</p>
              <button type="button" className="btn btn-outline mt-3" onClick={() => setReloadKey((k) => k + 1)}>
                Coba lagi
              </button>
            </div>
          ) : hasil.length > 0 ? (
            hasil.map((e, i) => <EventCard key={e.id} event={e} index={Math.min(i, 8)} onDaftar={bukaDaftar} />)
          ) : (
            <EmptyState judul="Belum ada event yang cocok" teks="Coba pilih kategori atau status lain." onReset={handleReset} />
          )}
        </div>
      </section>

      <EventModal event={selectedEvent} onClose={tutupDetail} onDaftar={bukaDaftar} />
      <EventRegisterModal
        open={daftarId !== null}
        events={events}
        eventId={daftarId}
        onClose={() => setDaftarId(null)}
        onSuccess={handleSukses}
      />
    </>
  );
}
