import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import Icon from '../../components/Icon.jsx';
import { supabase } from '../../lib/supabase.js';
import { useCounter } from '../../utils/useCounter.js';

const NAMA_BULAN = ['Jan', 'Feb', 'Mar', 'Apr', 'Mei', 'Jun', 'Jul', 'Agu', 'Sep', 'Okt', 'Nov', 'Des'];
const LABEL_STATUS = { terverifikasi: 'Terverifikasi', menunggu_verifikasi: 'Menunggu verifikasi', ditolak: 'Ditolak' };
const WARNA_STATUS = { terverifikasi: 'bg-teal', menunggu_verifikasi: 'bg-sun', ditolak: 'bg-coral' };

const labelBulan = (ym) => {
  const [tahun, bulan] = ym.split('-');
  return `${NAMA_BULAN[Number(bulan) - 1]} ${tahun.slice(2)}`;
};

/** Kotak angka. Angka naik dari 0 saat data tiba. */
function KotakAngka({ label, nilai, catatan, desimal = 0, index = 0 }) {
  const animasi = useCounter(Number(nilai) || 0);
  const tampil = nilai === null || nilai === undefined ? '-' : desimal ? Number(nilai).toFixed(desimal) : animasi;
  return (
    <div className="card reveal p-5" style={{ '--i': index }}>
      <p className="text-sm font-semibold text-ink/70">{label}</p>
      <p className="mt-2 font-display font-extrabold text-4xl leading-none tabular-nums">{tampil}</p>
      {catatan && <p className="mt-2 text-sm text-ink/60">{catatan}</p>}
    </div>
  );
}

function Kartu({ judul, deskripsi, children, className = '' }) {
  return (
    <section className={`card p-5 ${className}`}>
      <h2 className="font-display font-bold text-lg">{judul}</h2>
      {deskripsi && <p className="text-sm text-ink/60 mt-1">{deskripsi}</p>}
      <div className="mt-4">{children}</div>
    </section>
  );
}

const Kosong = ({ teks }) => <p className="text-sm text-ink/60">{teks}</p>;

/** Grafik batang tren pendaftaran per bulan. */
function GrafikTren({ data }) {
  const maks = Math.max(1, ...data.map((d) => d.jumlah_pendaftaran));
  return (
    <div className="flex items-end gap-3 h-48" role="img" aria-label={`Pendaftaran per bulan: ${data.map((d) => `${labelBulan(d.bulan)} ${d.jumlah_pendaftaran}`).join(', ')}`}>
      {data.map((d) => (
        <div key={d.bulan} className="flex-1 flex flex-col items-center justify-end h-full min-w-0">
          <span className="text-sm font-bold tabular-nums">{d.jumlah_pendaftaran}</span>
          <div
            className="w-full max-w-14 rounded-t-lg bg-teal mt-1"
            style={{ height: `${(d.jumlah_pendaftaran / maks) * 100}%`, minHeight: d.jumlah_pendaftaran ? 6 : 2, opacity: d.jumlah_pendaftaran ? 1 : 0.25 }}
          />
          <span className="mt-2 text-xs text-ink/70 whitespace-nowrap">{labelBulan(d.bulan)}</span>
        </div>
      ))}
    </div>
  );
}

/** Batang mendatar untuk perbandingan antarkategori. */
function BatangKategori({ data }) {
  const maks = Math.max(1, ...data.map((d) => d.jumlah_pendaftaran));
  return (
    <ul className="space-y-3">
      {data.map((d) => (
        <li key={d.kategori}>
          <div className="flex justify-between text-sm font-semibold">
            <span>{d.kategori}</span>
            <span className="tabular-nums">{d.jumlah_pendaftaran}</span>
          </div>
          <div className="mt-1 h-3 rounded-full bg-ink/10 overflow-hidden">
            <div className="h-full rounded-full bg-ink" style={{ width: `${(d.jumlah_pendaftaran / maks) * 100}%` }} />
          </div>
        </li>
      ))}
    </ul>
  );
}

/** Satu batang bertumpuk untuk komposisi status + legenda. */
function KomposisiStatus({ data }) {
  const total = data.reduce((a, d) => a + d.jumlah, 0);
  if (!total) return <Kosong teks="Belum ada pendaftaran." />;
  return (
    <>
      <div className="flex h-5 rounded-full overflow-hidden bg-ink/10" role="img" aria-label={data.map((d) => `${LABEL_STATUS[d.status] ?? d.status} ${d.persen}%`).join(', ')}>
        {data.map((d) => <div key={d.status} className={WARNA_STATUS[d.status] ?? 'bg-ink'} style={{ width: `${d.persen}%` }} />)}
      </div>
      <ul className="mt-4 space-y-2 text-sm">
        {data.map((d) => (
          <li key={d.status} className="flex items-center gap-2">
            <span className={`w-3 h-3 rounded-sm ${WARNA_STATUS[d.status] ?? 'bg-ink'}`} aria-hidden="true" />
            <span className="flex-1">{LABEL_STATUS[d.status] ?? d.status}</span>
            <span className="tabular-nums font-semibold">{d.jumlah} ({d.persen}%)</span>
          </li>
        ))}
      </ul>
    </>
  );
}

/** Tabel sederhana yang bisa digulir ke samping di layar kecil. */
function Tabel({ kolom, baris, kunci }) {
  return (
    <div className="overflow-x-auto">
      <table className="w-full text-sm text-left">
        <thead>
          <tr className="border-b border-ink/10 text-ink/70">
            {kolom.map((k) => <th key={k.judul} scope="col" className={`py-2 pr-4 font-semibold ${k.kanan ? 'text-right' : ''}`}>{k.judul}</th>)}
          </tr>
        </thead>
        <tbody>
          {baris.map((b) => (
            <tr key={b[kunci]} className="border-b border-ink/5 last:border-0">
              {kolom.map((k) => <td key={k.judul} className={`py-2 pr-4 ${k.kanan ? 'text-right tabular-nums' : ''}`}>{k.isi(b)}</td>)}
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  );
}

export default function AdminDashboard() {
  const [data, setData] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [reloadKey, setReloadKey] = useState(0);

  useEffect(() => {
    let aktif = true;

    async function muat() {
      setLoading(true);
      setError('');
      try {
        const { data: hasil, error: err } = await supabase.rpc('admin_dashboard');
        if (!aktif) return;
        if (err) setError(err.code === '42501' ? 'Akun ini bukan admin.' : 'Gagal memuat dashboard. Pastikan dashboard-admin.sql sudah dijalankan di Supabase.');
        else setData(hasil);
      } catch {
        if (aktif) setError('Tidak dapat terhubung ke server. Periksa koneksi lalu coba lagi.');
      } finally {
        if (aktif) setLoading(false);
      }
    }

    muat();
    return () => { aktif = false; };
  }, [reloadKey]);

  if (loading) return <p className="text-ink/70" role="status" aria-live="polite">Memuat dashboard...</p>;

  if (error) {
    return (
      <div className="card p-6 text-center space-y-3 max-w-lg" role="alert">
        <p className="font-semibold text-red-700">{error}</p>
        <button type="button" className="btn btn-ink" onClick={() => setReloadKey((k) => k + 1)}>
          <Icon name="reset" className="w-4 h-4" />Coba lagi
        </button>
      </div>
    );
  }

  const r = data.ringkasan;

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-end justify-between gap-3">
        <div>
          <h1 className="font-display font-extrabold text-3xl">Ringkasan</h1>
          <p className="mt-1 text-ink/70">Ikhtisar pendaftaran event kampus.</p>
        </div>
        <button type="button" className="btn btn-outline" onClick={() => setReloadKey((k) => k + 1)}>
          <Icon name="reset" className="w-4 h-4" />Muat ulang
        </button>
      </div>

      {/* Overview */}
      <div className="grid grid-cols-1 sm:grid-cols-2 xl:grid-cols-4 gap-4">
        <KotakAngka index={0} label="Pendaftaran bulan ini" nilai={r.total_bulan_ini} catatan={`${r.total_pendaftaran} pendaftaran sepanjang waktu`} />
        <KotakAngka index={1} label="Mahasiswa unik" nilai={r.mahasiswa_unik} catatan="Berdasarkan email berbeda" />
        <KotakAngka index={2} label="Rata-rata rating" nilai={r.rata_rating} desimal={2} catatan={`Dari ${r.jumlah_penilai} penilai`} />
        <KotakAngka index={3} label="Menunggu verifikasi" nilai={r.menunggu_verifikasi} catatan="Perlu ditindaklanjuti admin" />
      </div>

      {/* Trend + Category + Status */}
      <div className="grid grid-cols-1 xl:grid-cols-3 gap-4">
        <Kartu className="xl:col-span-2" judul="Pendaftaran per bulan" deskripsi="Enam bulan terakhir.">
          <GrafikTren data={data.tren} />
        </Kartu>
        <Kartu judul="Komposisi status" deskripsi="Status seluruh pendaftaran.">
          <KomposisiStatus data={data.status} />
        </Kartu>
      </div>

      <div className="grid grid-cols-1 xl:grid-cols-2 gap-4">
        <Kartu judul="Pendaftaran per kategori" deskripsi="Kategori event yang paling diminati.">
          {data.kategori.length ? <BatangKategori data={data.kategori} /> : <Kosong teks="Belum ada data." />}
        </Kartu>
        <Kartu judul="5 event terpopuler" deskripsi="Berdasarkan jumlah pendaftar.">
          {data.terpopuler.length ? (
            <Tabel
              kunci="id"
              kolom={[
                { judul: 'Event', isi: (b) => b.title },
                { judul: 'Pendaftar', kanan: true, isi: (b) => b.jumlah_pendaftar },
                { judul: 'Kuota terisi', kanan: true, isi: (b) => (b.persen_kuota === null ? '-' : `${b.persen_kuota}%`) },
              ]}
              baris={data.terpopuler}
            />
          ) : <Kosong teks="Belum ada event." />}
        </Kartu>
      </div>

      {/* Status operasional */}
      <Kartu judul="Menunggu verifikasi lebih dari 2 hari" deskripsi="Sepuluh yang paling lama menunggu.">
        {data.menunggu.length ? (
          <>
            <Tabel
              kunci="id"
              kolom={[
                { judul: 'Nama', isi: (b) => b.nama },
                { judul: 'NIM', isi: (b) => b.nim },
                { judul: 'Event', isi: (b) => b.event },
                { judul: 'Menunggu', kanan: true, isi: (b) => `${b.umur_hari} hari` },
              ]}
              baris={data.menunggu}
            />
            <Link to="/admin/pendaftaran" className="link-more mt-4 inline-block">Buka halaman pendaftaran</Link>
          </>
        ) : <Kosong teks="Tidak ada pendaftaran yang tertunda. Semuanya sudah ditangani." />}
      </Kartu>

      <div className="grid grid-cols-1 xl:grid-cols-2 gap-4">
        <Kartu judul="Rating event tertinggi" deskripsi="Minimal 2 penilai.">
          {data.rating_event.length ? (
            <Tabel
              kunci="title"
              kolom={[
                { judul: 'Event', isi: (b) => b.title },
                { judul: 'Rating', kanan: true, isi: (b) => Number(b.rata_rating).toFixed(2) },
                { judul: 'Penilai', kanan: true, isi: (b) => b.jumlah_penilai },
              ]}
              baris={data.rating_event}
            />
          ) : <Kosong teks="Belum ada event dengan minimal 2 penilai." />}
        </Kartu>
        <Kartu judul="Event mendatang yang sepi" deskripsi="Pendaftar kurang dari 20% kuota, perlu dipromosikan.">
          {data.event_sepi.length ? (
            <Tabel
              kunci="id"
              kolom={[
                { judul: 'Event', isi: (b) => b.title },
                { judul: 'Pendaftar', kanan: true, isi: (b) => `${b.jumlah_pendaftar}/${b.kuota}` },
                { judul: 'Terisi', kanan: true, isi: (b) => `${b.persen_kuota}%` },
              ]}
              baris={data.event_sepi}
            />
          ) : <Kosong teks="Tidak ada event mendatang yang sepi." />}
        </Kartu>
      </div>
    </div>
  );
}
