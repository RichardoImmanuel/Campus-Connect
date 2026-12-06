import { useCallback, useContext, useEffect, useMemo, useState } from 'react';
import FormInput from '../../components/FormInput.jsx';
import { BadgeKategori, BadgeStatus } from '../../components/Badges.jsx';
import Icon from '../../components/Icon.jsx';
import { ToastContext } from '../../context/toast.js';
import useFormValidation from '../../hooks/useFormValidation.js';
import { supabase } from '../../lib/supabase.js';
import { eventStatus, formatDate } from '../../utils/format.js';

// Harus sama persis dengan CHECK constraint di schema.sql (tabel events dan berita).
// Nilai ini juga dipakai: (1) class CSS badge-<kategori>, (2) EventPage (filter),
// (3) query Q5 di dashboard-admin.sql (GROUP BY e.category).
// Karena itu kategori dipilih lewat dropdown, tidak boleh diketik bebas.
const KATEGORI_LIST = ['Akademik', 'Organisasi', 'Kompetisi', 'Beasiswa'];
const KATEGORI_OPTIONS = KATEGORI_LIST.map((k) => ({ value: k, label: k }));

const POLA_TANGGAL = /^\d{4}-\d{2}-\d{2}$/;
const POLA_URL = /^(https?:\/\/|\/)/i;

function hariIniISO() {
  const d = new Date();
  const p = (n) => String(n).padStart(2, '0');
  return `${d.getFullYear()}-${p(d.getMonth() + 1)}-${p(d.getDate())}`;
}

const NILAI_AWAL = {
  title: '',
  category: 'Akademik',
  date: '',
  dateEnd: '',
  time: '',
  location: '',
  image: '',
  summary: '',
  detail: '',
  kuota: '',
};

// minKuota = jumlah pendaftar event yang sedang diedit (0 untuk event baru).
// Kuota tidak boleh diturunkan di bawah jumlah pendaftar yang sudah masuk.
function buatAturan(minKuota) {
  return {
    title: (v) => {
      const t = v.trim();
      if (!t) return 'Judul event wajib diisi.';
      if (t.length < 5) return 'Judul minimal 5 karakter.';
      if (t.length > 200) return 'Judul maksimal 200 karakter.';
      return '';
    },
    category: (v) => (KATEGORI_LIST.includes(v) ? '' : 'Pilih kategori yang valid.'),
    date: (v) => (POLA_TANGGAL.test(v) ? '' : 'Tanggal mulai wajib diisi.'),
    dateEnd: (v, semua) => {
      if (!v) return '';
      if (!POLA_TANGGAL.test(v)) return 'Format tanggal selesai tidak valid.';
      if (semua?.date && v < semua.date) {
        return 'Tanggal selesai tidak boleh sebelum tanggal mulai.';
      }
      return '';
    },
    time: (v) => (v.trim().length > 50 ? 'Waktu maksimal 50 karakter.' : ''),
    location: (v) => {
      const t = v.trim();
      if (!t) return 'Lokasi wajib diisi.';
      if (t.length > 150) return 'Lokasi maksimal 150 karakter.';
      return '';
    },
    image: (v) => {
      const t = v.trim();
      if (!t) return '';
      return POLA_URL.test(t) ? '' : 'URL gambar harus diawali http://, https://, atau /.';
    },
    summary: (v) => {
      const t = v.trim();
      if (!t) return 'Deskripsi singkat wajib diisi.';
      if (t.length < 10) return 'Deskripsi singkat minimal 10 karakter.';
      return '';
    },
    detail: () => '',
    kuota: (v) => {
      const t = String(v).trim();
      if (!t) return ''; // kosong = tanpa batas (kolom kuota boleh NULL)
      if (!/^\d+$/.test(t)) return 'Kuota harus berupa bilangan bulat.';
      const n = Number(t);
      if (n < 1) return 'Kuota minimal 1 (kosongkan jika tanpa batas).';
      if (n > 100000) return 'Kuota terlalu besar.';
      if (n < minKuota) {
        return `Kuota tidak boleh kurang dari jumlah pendaftar saat ini (${minKuota}).`;
      }
      return '';
    },
  };
}

function pesanErrorDb(error, aksi) {
  if (!error) return `Gagal ${aksi} event.`;
  if (error.code === '42501') return `Akses ditolak: hanya admin yang dapat ${aksi} event.`;
  if (error.code === '23514') {
    return 'Data tidak memenuhi aturan database (periksa kategori dan kuota).';
  }
  if (error.code === '23502') return 'Ada kolom wajib yang masih kosong.';
  return error.message || `Gagal ${aksi} event.`;
}

// Hasil embed `pendaftaran(count)` dari PostgREST berbentuk [{ count: N }]
const jumlahPendaftar = (e) => e.pendaftaran?.[0]?.count ?? 0;

function KuotaSel({ item }) {
  const n = jumlahPendaftar(item);
  if (item.kuota == null) {
    return (
      <div>
        <p className="font-semibold text-ink">{n} pendaftar</p>
        <p className="text-xs text-ink/55">Tanpa batas kuota</p>
      </div>
    );
  }
  const persen = Math.min(100, Math.round((n / item.kuota) * 100));
  const penuh = n >= item.kuota;
  return (
    <div className="min-w-[8rem]">
      <p className="font-semibold text-ink">
        {n} / {item.kuota}{' '}
        {penuh && (
          <span className="ml-1 text-[11px] font-semibold text-red-700 bg-red-50 border border-red-200 rounded-full px-1.5 py-0.5">
            Penuh
          </span>
        )}
      </p>
      <div
        className="mt-1.5 h-1.5 rounded-full bg-ink/10 overflow-hidden"
        role="progressbar"
        aria-valuenow={persen}
        aria-valuemin={0}
        aria-valuemax={100}
        aria-label={`Kuota terisi ${persen}%`}
      >
        <div
          className={`h-full rounded-full ${penuh ? 'bg-red-500' : 'bg-teal-deep'}`}
          style={{ width: `${persen}%` }}
        />
      </div>
    </div>
  );
}

export default function AdminEvent() {
  const toast = useContext(ToastContext);

  const [daftar, setDaftar] = useState([]);
  const [loading, setLoading] = useState(true);
  const [errorMuat, setErrorMuat] = useState('');

  const [filterKategori, setFilterKategori] = useState('Semua');
  const [cari, setCari] = useState('');

  const [modalFormBuka, setModalFormBuka] = useState(false);
  const [editingId, setEditingId] = useState(null);
  const [pendaftarEdit, setPendaftarEdit] = useState(0);
  const [menyimpan, setMenyimpan] = useState(false);

  const [targetHapus, setTargetHapus] = useState(null);
  const [pendaftarHapus, setPendaftarHapus] = useState(null); // null = sedang dihitung
  const [menghapus, setMenghapus] = useState(false);

  const aturan = useMemo(() => buatAturan(pendaftarEdit), [pendaftarEdit]);
  const { values, setValues, handleSubmit, reset, field } = useFormValidation(NILAI_AWAL, aturan);

  // READ: events + jumlah pendaftar per event dalam satu query.
  // `pendaftaran(count)` memakai foreign key pendaftaran.event_id -> events.id.
  const muatEvent = useCallback(async () => {
    setLoading(true);
    setErrorMuat('');

    const { data, error } = await supabase
      .from('events')
      .select('id, title, category, date, dateEnd, time, location, image, summary, detail, kuota, pendaftaran(count)')
      .order('date', { ascending: false })
      .order('id', { ascending: false });

    if (error) {
      setErrorMuat(pesanErrorDb(error, 'memuat'));
      setDaftar([]);
    } else {
      setDaftar(data ?? []);
    }
    setLoading(false);
  }, []);

  useEffect(() => {
    muatEvent();
  }, [muatEvent]);

  // Saat dialog hapus dibuka, hitung ulang pendaftar langsung dari database
  // supaya peringatan cascade tidak memakai angka yang sudah basi.
  useEffect(() => {
    if (!targetHapus) return undefined;
    let aktif = true;
    supabase
      .from('pendaftaran')
      .select('id', { count: 'exact', head: true })
      .eq('event_id', targetHapus.id)
      .then(({ count, error }) => {
        if (!aktif) return;
        setPendaftarHapus(error ? jumlahPendaftar(targetHapus) : (count ?? 0));
      });
    return () => {
      aktif = false;
    };
  }, [targetHapus]);

  useEffect(() => {
    const onKeyDown = (e) => {
      if (e.key !== 'Escape') return;
      if (targetHapus && !menghapus) setTargetHapus(null);
      else if (modalFormBuka && !menyimpan) setModalFormBuka(false);
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [modalFormBuka, menyimpan, targetHapus, menghapus]);

  const eventTersaring = useMemo(() => {
    const q = cari.trim().toLowerCase();
    return daftar
      .filter((e) => filterKategori === 'Semua' || e.category === filterKategori)
      .filter(
        (e) =>
          !q ||
          e.title.toLowerCase().includes(q) ||
          (e.location ?? '').toLowerCase().includes(q)
      );
  }, [daftar, filterKategori, cari]);

  const totalPendaftar = useMemo(
    () => daftar.reduce((jml, e) => jml + jumlahPendaftar(e), 0),
    [daftar]
  );

  const bukaHapus = (item) => {
    setPendaftarHapus(null);
    setTargetHapus(item);
  };

  const bukaTambah = () => {
    setEditingId(null);
    setPendaftarEdit(0);
    reset();
    setValues({ ...NILAI_AWAL, date: hariIniISO() });
    setModalFormBuka(true);
  };

  const bukaEdit = (item) => {
    setEditingId(item.id);
    setPendaftarEdit(jumlahPendaftar(item));
    reset();
    setValues({
      title: item.title ?? '',
      category: item.category ?? 'Akademik',
      date: item.date ?? hariIniISO(),
      dateEnd: item.dateEnd ?? '',
      time: item.time ?? '',
      location: item.location ?? '',
      image: item.image ?? '',
      summary: item.summary ?? '',
      detail: item.detail ?? '',
      kuota: item.kuota == null ? '' : String(item.kuota),
    });
    setModalFormBuka(true);
  };

  const tutupModalForm = () => {
    if (menyimpan) return;
    setModalFormBuka(false);
    setEditingId(null);
  };

  // CREATE & UPDATE
  const simpanEvent = async (dataForm) => {
    setMenyimpan(true);

    const payload = {
      title: dataForm.title.trim(),
      category: dataForm.category,
      date: dataForm.date,
      dateEnd: dataForm.dateEnd || null,
      time: dataForm.time.trim() || null,
      location: dataForm.location.trim(),
      image: dataForm.image.trim() || null,
      summary: dataForm.summary.trim(),
      detail: dataForm.detail.trim() || null,
      kuota: String(dataForm.kuota).trim() === '' ? null : Number(dataForm.kuota),
    };

    if (editingId === null) {
      const { error } = await supabase.from('events').insert(payload).select('id').single();

      setMenyimpan(false);
      if (error) {
        toast?.(pesanErrorDb(error, 'menambah'));
        return;
      }

      toast?.('Event berhasil ditambahkan.');
      setModalFormBuka(false);
      muatEvent();
      return;
    }

    // .select('id') agar penolakan diam-diam oleh RLS (0 baris) tetap terdeteksi
    const { data, error } = await supabase
      .from('events')
      .update(payload)
      .eq('id', editingId)
      .select('id');

    setMenyimpan(false);
    if (error) {
      toast?.(pesanErrorDb(error, 'memperbarui'));
      return;
    }
    if (!data || data.length === 0) {
      toast?.('Perubahan ditolak: pastikan akun memiliki hak admin.');
      return;
    }

    toast?.('Event berhasil diperbarui.');
    setModalFormBuka(false);
    setEditingId(null);
    muatEvent();
  };

  // DELETE: pendaftaran milik event ini ikut terhapus (ON DELETE CASCADE di schema.sql)
  const konfirmasiHapus = async () => {
    if (!targetHapus) return;
    setMenghapus(true);

    const { data, error } = await supabase
      .from('events')
      .delete()
      .eq('id', targetHapus.id)
      .select('id');

    setMenghapus(false);
    if (error) {
      toast?.(pesanErrorDb(error, 'menghapus'));
      return;
    }
    if (!data || data.length === 0) {
      toast?.('Penghapusan ditolak: pastikan akun memiliki hak admin.');
      return;
    }

    setDaftar((prev) => prev.filter((item) => item.id !== targetHapus.id));
    setTargetHapus(null);
    toast?.(
      pendaftarHapus > 0
        ? `Event dan ${pendaftarHapus} data pendaftarnya berhasil dihapus.`
        : 'Event berhasil dihapus.'
    );
  };

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h1 className="text-2xl font-bold text-ink">Kelola Event</h1>
          <p className="text-sm text-ink/65 mt-1">
            Tambah, ubah, atau hapus event kampus ({daftar.length} event, {totalPendaftar} total
            pendaftar).
          </p>
        </div>

        <button
          type="button"
          onClick={bukaTambah}
          className="inline-flex items-center justify-center gap-2 px-4 py-2.5 rounded-xl bg-teal-deep text-white text-sm font-medium hover:opacity-90 transition cursor-pointer"
        >
          + Tambah Event
        </button>
      </div>

      {/* Filter & Pencarian */}
      <div className="flex flex-col md:flex-row md:items-center justify-between gap-3">
        <div className="flex flex-wrap gap-2">
          {['Semua', ...KATEGORI_LIST].map((kat) => {
            const aktif = filterKategori === kat;
            return (
              <button
                key={kat}
                type="button"
                onClick={() => setFilterKategori(kat)}
                className={`px-3.5 py-1.5 rounded-xl text-sm font-medium border transition cursor-pointer ${
                  aktif
                    ? 'bg-teal-deep text-white border-teal-deep'
                    : 'bg-white text-ink/80 border-ink/20 hover:border-teal-deep'
                }`}
              >
                {kat}
              </button>
            );
          })}
        </div>

        <div className="relative w-full md:w-72">
          <Icon
            name="search"
            className="w-4 h-4 text-ink/50 absolute left-3.5 top-1/2 -translate-y-1/2 pointer-events-none"
          />
          <input
            type="search"
            value={cari}
            onChange={(e) => setCari(e.target.value)}
            placeholder="Cari judul atau lokasi..."
            aria-label="Cari event"
            className="w-full pl-10 pr-4 py-2 rounded-xl bg-white border border-ink/20 text-sm focus:outline-none focus:border-teal-deep"
          />
        </div>
      </div>

      {/* Konten Tabel */}
      {loading ? (
        <div className="space-y-3">
          {[1, 2, 3, 4].map((n) => (
            <div key={n} className="h-16 rounded-xl bg-ink/10 animate-pulse" />
          ))}
        </div>
      ) : errorMuat ? (
        <div className="rounded-2xl border border-red-200 bg-red-50 p-6 text-center space-y-3">
          <p className="text-sm text-red-700">{errorMuat}</p>
          <button
            type="button"
            onClick={muatEvent}
            className="px-4 py-2 rounded-xl bg-teal-deep text-white text-sm font-medium hover:opacity-90 cursor-pointer"
          >
            Coba Lagi
          </button>
        </div>
      ) : eventTersaring.length === 0 ? (
        <div className="rounded-2xl border border-ink/15 bg-white p-10 text-center space-y-2">
          <p className="font-semibold text-ink">Tidak ada event ditemukan</p>
          <p className="text-sm text-ink/60">
            Ubah kata kunci pencarian, pilih kategori lain, atau tambah event baru.
          </p>
        </div>
      ) : (
        <div className="rounded-2xl border border-ink/15 bg-white overflow-hidden">
          <div className="overflow-x-auto">
            <table className="w-full text-left border-collapse">
              <thead>
                <tr className="border-b border-ink/15 bg-ink/5 text-xs uppercase tracking-wider text-ink/65">
                  <th className="py-3.5 px-4">Event</th>
                  <th className="py-3.5 px-4 whitespace-nowrap">Kategori</th>
                  <th className="py-3.5 px-4 whitespace-nowrap">Tanggal</th>
                  <th className="py-3.5 px-4 whitespace-nowrap">Pendaftar / Kuota</th>
                  <th className="py-3.5 px-4 text-right whitespace-nowrap">Aksi</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-ink/10 text-sm">
                {eventTersaring.map((item) => (
                  <tr key={item.id} className="hover:bg-ink/[0.02]">
                    <td className="py-3.5 px-4 max-w-md">
                      <div className="flex items-start gap-3">
                        {item.image && (
                          <img
                            src={item.image}
                            alt=""
                            className="w-14 h-10 rounded-lg object-cover shrink-0 bg-ink/10 hidden sm:block"
                            loading="lazy"
                          />
                        )}
                        <div className="min-w-0">
                          <p className="font-semibold text-ink line-clamp-1">{item.title}</p>
                          <p className="text-xs text-ink/60 line-clamp-1 mt-0.5">
                            {item.location}
                          </p>
                        </div>
                      </div>
                    </td>
                    <td className="py-3.5 px-4 whitespace-nowrap">
                      <BadgeKategori kategori={item.category} />
                    </td>
                    <td className="py-3.5 px-4 whitespace-nowrap text-ink/75">
                      <p>{formatDate(item.date)}</p>
                      <div className="mt-1">
                        <BadgeStatus status={eventStatus(item)} />
                      </div>
                    </td>
                    <td className="py-3.5 px-4 whitespace-nowrap">
                      <KuotaSel item={item} />
                    </td>
                    <td className="py-3.5 px-4 whitespace-nowrap text-right">
                      <div className="inline-flex items-center gap-2">
                        <button
                          type="button"
                          onClick={() => bukaEdit(item)}
                          className="px-3 py-1.5 rounded-lg border border-ink/20 text-xs font-medium text-ink hover:border-teal-deep hover:text-teal-deep transition cursor-pointer"
                        >
                          Edit
                        </button>
                        <button
                          type="button"
                          onClick={() => bukaHapus(item)}
                          className="px-3 py-1.5 rounded-lg border border-red-200 bg-red-50 text-xs font-medium text-red-700 hover:bg-red-100 transition cursor-pointer"
                        >
                          Hapus
                        </button>
                      </div>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      )}

      {/* Modal Tambah / Edit Event */}
      {modalFormBuka && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center bg-black/50 p-4"
          onClick={tutupModalForm}
        >
          <div
            className="w-full max-w-2xl max-h-[90vh] overflow-y-auto rounded-2xl bg-white p-6 shadow-xl space-y-5"
            role="dialog"
            aria-modal="true"
            aria-labelledby="judul-modal-event"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="flex items-center justify-between border-b border-ink/10 pb-3">
              <h2 id="judul-modal-event" className="text-lg font-bold text-ink">
                {editingId === null ? 'Tambah Event Baru' : 'Edit Event'}
              </h2>
              <button
                type="button"
                onClick={tutupModalForm}
                disabled={menyimpan}
                className="text-sm text-ink/60 hover:text-ink cursor-pointer"
              >
                Tutup
              </button>
            </div>

            <form onSubmit={handleSubmit(simpanEvent)} noValidate className="space-y-4">
              <FormInput
                label="Judul Event *"
                placeholder="Contoh: Workshop Web Development"
                maxLength={200}
                {...field('title')}
              />

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <FormInput
                  label="Kategori *"
                  as="select"
                  options={KATEGORI_OPTIONS}
                  {...field('category')}
                />
                <FormInput
                  label="Kuota Peserta (kosong = tanpa batas)"
                  type="number"
                  inputMode="numeric"
                  min={1}
                  placeholder="Contoh: 100"
                  {...field('kuota')}
                />
              </div>

              {editingId !== null && pendaftarEdit > 0 && (
                <p className="text-xs text-ink/60 -mt-2">
                  Saat ini sudah ada {pendaftarEdit} pendaftar, jadi kuota tidak boleh lebih kecil
                  dari angka itu.
                </p>
              )}

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <FormInput label="Tanggal Mulai *" type="date" {...field('date')} />
                <FormInput label="Tanggal Selesai (opsional)" type="date" {...field('dateEnd')} />
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <FormInput
                  label="Waktu (opsional)"
                  placeholder="09.00 – 12.00 WIB"
                  maxLength={50}
                  {...field('time')}
                />
                <FormInput
                  label="Lokasi *"
                  placeholder="Contoh: Aula Utama Kampus"
                  maxLength={150}
                  {...field('location')}
                />
              </div>

              <FormInput
                label="URL Gambar (opsional)"
                type="url"
                placeholder="https://picsum.photos/seed/event/600/400"
                {...field('image')}
              />

              {values.image.trim() && POLA_URL.test(values.image.trim()) && (
                <div className="rounded-xl overflow-hidden border border-ink/15 max-h-40">
                  <img
                    src={values.image.trim()}
                    alt="Pratinjau gambar"
                    className="w-full h-40 object-cover"
                  />
                </div>
              )}

              <FormInput
                label="Deskripsi Singkat *"
                as="textarea"
                rows={3}
                placeholder="Ringkasan yang tampil di kartu event..."
                {...field('summary')}
              />

              <FormInput
                label="Deskripsi Lengkap (opsional)"
                as="textarea"
                rows={6}
                placeholder="Detail acara yang tampil saat modal detail dibuka..."
                {...field('detail')}
              />

              <div className="flex items-center justify-end gap-3 pt-2 border-t border-ink/10">
                <button
                  type="button"
                  onClick={tutupModalForm}
                  disabled={menyimpan}
                  className="px-4 py-2 rounded-xl border border-ink/20 text-sm font-medium text-ink/80 hover:bg-ink/5 cursor-pointer"
                >
                  Batal
                </button>
                <button
                  type="submit"
                  disabled={menyimpan}
                  className="px-5 py-2 rounded-xl bg-teal-deep text-white text-sm font-medium hover:opacity-90 disabled:opacity-60 cursor-pointer"
                >
                  {menyimpan
                    ? 'Menyimpan...'
                    : editingId === null
                      ? 'Simpan Event'
                      : 'Simpan Perubahan'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* Modal Konfirmasi Hapus */}
      {targetHapus && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center bg-black/50 p-4"
          onClick={() => !menghapus && setTargetHapus(null)}
        >
          <div
            className="w-full max-w-md rounded-2xl bg-white p-6 shadow-xl space-y-4"
            role="dialog"
            aria-modal="true"
            aria-labelledby="judul-modal-hapus-event"
            onClick={(e) => e.stopPropagation()}
          >
            <h2 id="judul-modal-hapus-event" className="text-lg font-bold text-ink">
              Hapus Event?
            </h2>
            <p className="text-sm text-ink/75">
              Anda akan menghapus event{' '}
              <strong className="text-ink">“{targetHapus.title}”</strong>. Tindakan ini tidak
              dapat dibatalkan.
            </p>

            {pendaftarHapus === null ? (
              <p className="text-xs rounded-xl bg-ink/5 border border-ink/10 text-ink/70 p-3">
                Memeriksa jumlah pendaftar...
              </p>
            ) : pendaftarHapus > 0 ? (
              <p className="text-xs rounded-xl bg-red-50 border border-red-200 text-red-800 p-3">
                <strong>Peringatan:</strong> event ini punya {pendaftarHapus} pendaftar. Karena{' '}
                <code>pendaftaran.event_id</code> memakai <code>ON DELETE CASCADE</code>, seluruh
                data pendaftar tersebut (beserta status verifikasi dan ratingnya) akan ikut
                terhapus permanen.
              </p>
            ) : (
              <p className="text-xs rounded-xl bg-amber-50 border border-amber-200 text-amber-900 p-3">
                Event ini belum memiliki pendaftar, jadi tidak ada data lain yang ikut terhapus.
              </p>
            )}

            <div className="flex items-center justify-end gap-3 pt-2">
              <button
                type="button"
                onClick={() => setTargetHapus(null)}
                disabled={menghapus}
                className="px-4 py-2 rounded-xl border border-ink/20 text-sm font-medium text-ink/80 hover:bg-ink/5 cursor-pointer"
              >
                Batal
              </button>
              <button
                type="button"
                onClick={konfirmasiHapus}
                disabled={menghapus || pendaftarHapus === null}
                className="px-4 py-2 rounded-xl bg-red-600 text-white text-sm font-medium hover:bg-red-700 disabled:opacity-60 cursor-pointer"
              >
                {menghapus
                  ? 'Menghapus...'
                  : pendaftarHapus > 0
                    ? 'Ya, Hapus Semuanya'
                    : 'Ya, Hapus'}
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}