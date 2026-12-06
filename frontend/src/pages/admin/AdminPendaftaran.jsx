import { useCallback, useEffect, useMemo, useState } from 'react';
import Icon from '../../components/Icon.jsx';
import { useToast } from '../../context/toast.js';
import { supabase } from '../../lib/supabase.js';

// Harus sama persis dengan CHECK constraint kolom status di migrasi-admin.sql
const STATUS_LIST = ['menunggu_verifikasi', 'terverifikasi', 'ditolak'];

const STATUS_META = {
  menunggu_verifikasi: {
    label: 'Menunggu verifikasi',
    kelas: 'bg-amber-50 text-amber-800 border-amber-200',
  },
  terverifikasi: {
    label: 'Terverifikasi',
    kelas: 'bg-emerald-50 text-emerald-800 border-emerald-200',
  },
  ditolak: {
    label: 'Ditolak',
    kelas: 'bg-red-50 text-red-700 border-red-200',
  },
};

function formatTanggalDaftar(iso) {
  if (!iso) return '-';
  const d = new Date(iso);
  if (Number.isNaN(d.getTime())) return '-';
  return d.toLocaleDateString('id-ID', {
    day: 'numeric',
    month: 'short',
    year: 'numeric',
    hour: '2-digit',
    minute: '2-digit',
  });
}

function judulEvent(item) {
  const rel = Array.isArray(item.events) ? item.events[0] : item.events;
  return rel?.title ?? `Event #${item.event_id}`;
}

function pesanErrorDb(error, aksi) {
  if (!error) return `Gagal ${aksi} pendaftaran.`;
  if (error.code === '42501') {
    return `Akses ditolak: hanya admin yang dapat ${aksi} data pendaftaran.`;
  }
  if (error.code === '23514') {
    return 'Status tidak valid menurut aturan database.';
  }
  return error.message || `Gagal ${aksi} pendaftaran.`;
}

export default function AdminPendaftaran() {
  const toast = useToast();

  const [daftar, setDaftar] = useState([]);
  const [loading, setLoading] = useState(true);
  const [errorMuat, setErrorMuat] = useState('');

  const [filterStatus, setFilterStatus] = useState('Semua');
  const [filterEvent, setFilterEvent] = useState('Semua');
  const [cari, setCari] = useState('');

  const [mengubahId, setMengubahId] = useState(null);
  const [targetHapus, setTargetHapus] = useState(null);
  const [menghapus, setMenghapus] = useState(false);

  // READ: ambil seluruh pendaftaran beserta judul event-nya lewat FK event_id
  const muatPendaftaran = useCallback(async () => {
    setLoading(true);
    setErrorMuat('');

    const { data, error } = await supabase
      .from('pendaftaran')
      .select('id, nama, nim, email, event_id, status, rating, created_at, events(id, title)')
      .order('created_at', { ascending: false })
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
    muatPendaftaran();
  }, [muatPendaftaran]);

  // Tutup modal konfirmasi dengan tombol Escape
  useEffect(() => {
    const onKeyDown = (e) => {
      if (e.key === 'Escape' && targetHapus && !menghapus) {
        setTargetHapus(null);
      }
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [targetHapus, menghapus]);

  // Ringkasan jumlah per status (terhubung dengan query Q8 & Q9 di dashboard)
  const ringkasan = useMemo(() => {
    const hitungan = {
      total: daftar.length,
      menunggu_verifikasi: 0,
      terverifikasi: 0,
      ditolak: 0,
    };
    for (const p of daftar) {
      if (p.status in hitungan) hitungan[p.status] += 1;
    }
    return hitungan;
  }, [daftar]);

  // Daftar event unik untuk dropdown filter
  const daftarEvent = useMemo(() => {
    const peta = new Map();
    for (const p of daftar) {
      if (!peta.has(p.event_id)) {
        peta.set(p.event_id, judulEvent(p));
      }
    }
    return Array.from(peta.entries()).map(([id, title]) => ({
      id: String(id),
      title,
    }));
  }, [daftar]);

  const pendaftaranTersaring = useMemo(() => {
    const q = cari.trim().toLowerCase();
    return daftar
      .filter((p) => filterStatus === 'Semua' || p.status === filterStatus)
      .filter((p) => filterEvent === 'Semua' || String(p.event_id) === filterEvent)
      .filter(
        (p) =>
          !q ||
          p.nama.toLowerCase().includes(q) ||
          p.nim.toLowerCase().includes(q) ||
          p.email.toLowerCase().includes(q) ||
          judulEvent(p).toLowerCase().includes(q),
      );
  }, [daftar, filterStatus, filterEvent, cari]);

  // UPDATE STATUS: menunggu_verifikasi | terverifikasi | ditolak
  const ubahStatus = async (item, statusBaru) => {
    if (statusBaru === item.status) return;
    setMengubahId(item.id);

    const { data, error } = await supabase
      .from('pendaftaran')
      .update({ status: statusBaru })
      .eq('id', item.id)
      .select('id');

    setMengubahId(null);
    if (error) {
      toast?.(pesanErrorDb(error, 'mengubah status'));
      return;
    }
    if (!data || data.length === 0) {
      toast?.('Perubahan ditolak: pastikan akun memiliki hak admin.');
      return;
    }

    setDaftar((prev) =>
      prev.map((p) => (p.id === item.id ? { ...p, status: statusBaru } : p)),
    );
    toast?.(
      `Status ${item.nama} diubah menjadi "${STATUS_META[statusBaru]?.label ?? statusBaru}".`,
    );
  };

  // DELETE
  const konfirmasiHapus = async () => {
    if (!targetHapus) return;
    setMenghapus(true);

    const { data, error } = await supabase
      .from('pendaftaran')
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
    toast?.('Data pendaftaran berhasil dihapus.');
  };

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h1 className="text-2xl font-bold text-ink">Kelola Pendaftaran</h1>
          <p className="text-sm text-ink/65 mt-1">
            Verifikasi, ubah status, atau hapus pendaftar event kampus ({ringkasan.total} total
            pendaftaran).
          </p>
        </div>

        <button
          type="button"
          onClick={muatPendaftaran}
          disabled={loading}
          className="inline-flex items-center justify-center gap-2 px-4 py-2 rounded-xl border border-ink/20 bg-white text-ink text-sm font-medium hover:border-teal-deep hover:text-teal-deep transition disabled:opacity-60 cursor-pointer"
        >
          Muat Ulang
        </button>
      </div>

      {/* Ringkasan Status */}
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-3">
        <div className="rounded-2xl border border-ink/15 bg-white p-4">
          <p className="text-xs font-medium text-ink/60">Total Pendaftar</p>
          <p className="text-2xl font-bold text-ink mt-1">{ringkasan.total}</p>
        </div>
        <div className="rounded-2xl border border-amber-200 bg-amber-50/70 p-4">
          <p className="text-xs font-medium text-amber-800">Menunggu Verifikasi</p>
          <p className="text-2xl font-bold text-amber-900 mt-1">
            {ringkasan.menunggu_verifikasi}
          </p>
        </div>
        <div className="rounded-2xl border border-emerald-200 bg-emerald-50/70 p-4">
          <p className="text-xs font-medium text-emerald-800">Terverifikasi</p>
          <p className="text-2xl font-bold text-emerald-900 mt-1">
            {ringkasan.terverifikasi}
          </p>
        </div>
        <div className="rounded-2xl border border-red-200 bg-red-50/70 p-4">
          <p className="text-xs font-medium text-red-700">Ditolak</p>
          <p className="text-2xl font-bold text-red-800 mt-1">{ringkasan.ditolak}</p>
        </div>
      </div>

      {/* Filter & Pencarian */}
      <div className="flex flex-col gap-3">
        <div className="flex flex-wrap gap-2">
          {['Semua', ...STATUS_LIST].map((st) => {
            const aktif = filterStatus === st;
            const label = st === 'Semua' ? 'Semua' : STATUS_META[st].label;
            return (
              <button
                key={st}
                type="button"
                onClick={() => setFilterStatus(st)}
                className={`px-3.5 py-1.5 rounded-xl text-sm font-medium border transition cursor-pointer ${
                  aktif
                    ? 'bg-teal-deep text-white border-teal-deep'
                    : 'bg-white text-ink/80 border-ink/20 hover:border-teal-deep'
                }`}
              >
                {label}
              </button>
            );
          })}
        </div>

        <div className="flex flex-col sm:flex-row gap-3">
          <select
            value={filterEvent}
            onChange={(e) => setFilterEvent(e.target.value)}
            aria-label="Filter berdasarkan event"
            className="px-3.5 py-2 rounded-xl bg-white border border-ink/20 text-sm text-ink focus:outline-none focus:border-teal-deep sm:w-64"
          >
            <option value="Semua">Semua Event</option>
            {daftarEvent.map((ev) => (
              <option key={ev.id} value={ev.id}>
                {ev.title}
              </option>
            ))}
          </select>

          <div className="relative flex-1 sm:max-w-xs">
            <Icon
              name="search"
              className="w-4 h-4 text-ink/50 absolute left-3.5 top-1/2 -translate-y-1/2 pointer-events-none"
            />
            <input
              type="search"
              value={cari}
              onChange={(e) => setCari(e.target.value)}
              placeholder="Cari nama, NIM, email, event..."
              aria-label="Cari pendaftar"
              className="w-full pl-10 pr-4 py-2 rounded-xl bg-white border border-ink/20 text-sm focus:outline-none focus:border-teal-deep"
            />
          </div>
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
            onClick={muatPendaftaran}
            className="px-4 py-2 rounded-xl bg-teal-deep text-white text-sm font-medium hover:opacity-90 cursor-pointer"
          >
            Coba Lagi
          </button>
        </div>
      ) : pendaftaranTersaring.length === 0 ? (
        <div className="rounded-2xl border border-ink/15 bg-white p-10 text-center space-y-2">
          <p className="font-semibold text-ink">Tidak ada data pendaftaran ditemukan</p>
          <p className="text-sm text-ink/60">
            Ubah filter status, pilihan event, atau kata kunci pencarian.
          </p>
        </div>
      ) : (
        <div className="rounded-2xl border border-ink/15 bg-white overflow-hidden">
          <div className="overflow-x-auto">
            <table className="w-full text-left border-collapse">
              <thead>
                <tr className="border-b border-ink/15 bg-ink/5 text-xs uppercase tracking-wider text-ink/65">
                  <th className="py-3.5 px-4">Pendaftar</th>
                  <th className="py-3.5 px-4 whitespace-nowrap">NIM</th>
                  <th className="py-3.5 px-4">Event</th>
                  <th className="py-3.5 px-4 whitespace-nowrap">Tanggal Daftar</th>
                  <th className="py-3.5 px-4 whitespace-nowrap">Status</th>
                  <th className="py-3.5 px-4 text-right whitespace-nowrap">Aksi</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-ink/10 text-sm">
                {pendaftaranTersaring.map((item) => {
                  const meta = STATUS_META[item.status] ?? {
                    label: item.status,
                    kelas: 'bg-ink/5 text-ink border-ink/20',
                  };
                  const sedangUbah = mengubahId === item.id;

                  return (
                    <tr key={item.id} className="hover:bg-ink/[0.02]">
                      <td className="py-3.5 px-4">
                        <p className="font-semibold text-ink">{item.nama}</p>
                        <p className="text-xs text-ink/60 mt-0.5">{item.email}</p>
                      </td>
                      <td className="py-3.5 px-4 whitespace-nowrap font-mono text-xs text-ink/80">
                        {item.nim}
                      </td>
                      <td className="py-3.5 px-4 max-w-xs">
                        <p className="font-medium text-ink line-clamp-2">
                          {judulEvent(item)}
                        </p>
                      </td>
                      <td className="py-3.5 px-4 whitespace-nowrap text-xs text-ink/75">
                        {formatTanggalDaftar(item.created_at)}
                      </td>
                      <td className="py-3.5 px-4 whitespace-nowrap">
                        <select
                          value={item.status}
                          disabled={sedangUbah}
                          onChange={(e) => ubahStatus(item, e.target.value)}
                          aria-label={`Ubah status pendaftaran ${item.nama}`}
                          className={`px-2.5 py-1.5 rounded-lg border text-xs font-semibold focus:outline-none focus:ring-2 focus:ring-teal-deep/30 disabled:opacity-60 cursor-pointer ${meta.kelas}`}
                        >
                          {STATUS_LIST.map((st) => (
                            <option
                              key={st}
                              value={st}
                              className="bg-white text-ink font-normal"
                            >
                              {STATUS_META[st].label}
                            </option>
                          ))}
                        </select>
                      </td>
                      <td className="py-3.5 px-4 whitespace-nowrap text-right">
                        <button
                          type="button"
                          onClick={() => setTargetHapus(item)}
                          disabled={sedangUbah}
                          className="px-3 py-1.5 rounded-lg border border-red-200 bg-red-50 text-xs font-medium text-red-700 hover:bg-red-100 disabled:opacity-60 transition cursor-pointer"
                        >
                          Hapus
                        </button>
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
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
            aria-labelledby="judul-modal-hapus-pendaftaran"
            onClick={(e) => e.stopPropagation()}
          >
            <h2
              id="judul-modal-hapus-pendaftaran"
              className="text-lg font-bold text-ink"
            >
              Hapus Data Pendaftaran?
            </h2>
            <p className="text-sm text-ink/75">
              Anda akan menghapus pendaftaran{' '}
              <strong className="text-ink">{targetHapus.nama}</strong> (NIM{' '}
              <code>{targetHapus.nim}</code>) pada event{' '}
              <strong className="text-ink">“{judulEvent(targetHapus)}”</strong>.
              Tindakan ini tidak dapat dibatalkan.
            </p>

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
                disabled={menghapus}
                className="px-4 py-2 rounded-xl bg-red-600 text-white text-sm font-medium hover:bg-red-700 disabled:opacity-60 cursor-pointer"
              >
                {menghapus ? 'Menghapus...' : 'Ya, Hapus'}
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}