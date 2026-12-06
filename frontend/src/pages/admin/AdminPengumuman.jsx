import { useCallback, useEffect, useState } from 'react';
import Modal from '../../components/Modal.jsx';
import FormInput from '../../components/FormInput.jsx';
import useFormValidation from '../../hooks/useFormValidation.js';
import { useToast } from '../../context/toast.js';
import { supabase } from '../../lib/supabase.js';

const NILAI_AWAL = { label: '', info: '', newsId: '' };

const ATURAN = {
  label: (v) => {
    const t = v.trim();
    if (!t) return 'Judul pengumuman wajib diisi.';
    if (t.length < 3) return 'Judul minimal 3 karakter.';
    if (t.length > 100) return 'Judul maksimal 100 karakter.';
    return '';
  },
  info: (v) => (v.trim().length > 150 ? 'Keterangan maksimal 150 karakter.' : ''),
  newsId: (v) => (v === '' ? 'Pilih berita yang dituju.' : ''),
};

/** Form tambah/edit. Dipasang ulang (key) tiap dibuka, jadi isiannya selalu segar. */
function FormPengumuman({ awal, daftarBerita, menyimpan, galat, onSimpan, onBatal }) {
  const { field, handleSubmit } = useFormValidation(awal, ATURAN);
  const edit = Boolean(awal.id);

  return (
    <form noValidate onSubmit={handleSubmit(onSimpan)} className="p-6">
      <h2 id="judulFormPengumuman" className="font-display font-extrabold text-2xl">
        {edit ? 'Edit pengumuman' : 'Tambah pengumuman'}
      </h2>
      <div className="mt-5">
        <FormInput label="Judul pengumuman" data-autofocus maxLength={100} {...field('label')} />
        <FormInput label="Keterangan (opsional)" placeholder="Contoh: 12–20 Okt 2026" maxLength={150} {...field('info')} />
        <FormInput
          label="Berita yang dituju"
          as="select"
          placeholderOption="Pilih berita"
          options={daftarBerita.map((b) => ({ value: String(b.id), label: b.title }))}
          {...field('newsId')}
        />
      </div>
      {galat && <p className="field-error mb-3" role="alert">{galat}</p>}
      <div className="flex justify-end gap-3">
        <button type="button" className="btn btn-outline" onClick={onBatal} disabled={menyimpan}>Batal</button>
        <button type="submit" className="btn btn-ink" disabled={menyimpan}>{menyimpan ? 'Menyimpan...' : 'Simpan'}</button>
      </div>
    </form>
  );
}

export default function AdminPengumuman() {
  const toast = useToast();
  const [daftar, setDaftar] = useState([]);
  const [berita, setBerita] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  const [formBuka, setFormBuka] = useState(false);
  const [awal, setAwal] = useState(NILAI_AWAL);
  const [menyimpan, setMenyimpan] = useState(false);
  const [galatForm, setGalatForm] = useState('');
  const [hapus, setHapus] = useState(null); // baris yang akan dihapus
  const [menghapus, setMenghapus] = useState(false);

  const muat = useCallback(async () => {
    setLoading(true);
    setError('');
    try {
      const [p, b] = await Promise.all([
        supabase.from('pengumuman').select('id, newsId, label, info').order('id', { ascending: true }),
        supabase.from('berita').select('id, title').order('id', { ascending: true }),
      ]);
      if (p.error || b.error) throw p.error || b.error;
      setDaftar(p.data ?? []);
      setBerita(b.data ?? []);
    } catch {
      setError('Gagal memuat pengumuman. Periksa koneksi lalu coba lagi.');
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    muat();
  }, [muat]);

  const judulBerita = (id) => berita.find((b) => b.id === id)?.title ?? `Berita #${id}`;

  function bukaTambah() {
    setAwal(NILAI_AWAL);
    setGalatForm('');
    setFormBuka(true);
  }

  function bukaEdit(p) {
    setAwal({ id: p.id, label: p.label, info: p.info ?? '', newsId: String(p.newsId) });
    setGalatForm('');
    setFormBuka(true);
  }

  async function simpan(nilai) {
    setMenyimpan(true);
    setGalatForm('');
    const isi = { label: nilai.label.trim(), info: nilai.info.trim() || null, newsId: Number(nilai.newsId) };
    try {
      const { error: err } = awal.id
        ? await supabase.from('pengumuman').update(isi).eq('id', awal.id)
        : await supabase.from('pengumuman').insert(isi);
      if (err) throw err;
      setFormBuka(false);
      toast(awal.id ? 'Pengumuman diperbarui.' : 'Pengumuman ditambahkan.');
      await muat();
    } catch {
      setGalatForm('Gagal menyimpan. Pastikan kamu masuk sebagai admin lalu coba lagi.');
    } finally {
      setMenyimpan(false);
    }
  }

  async function konfirmasiHapus() {
    setMenghapus(true);
    try {
      const { error: err } = await supabase.from('pengumuman').delete().eq('id', hapus.id);
      if (err) throw err;
      setHapus(null);
      toast('Pengumuman dihapus.');
      await muat();
    } catch {
      toast('Gagal menghapus pengumuman.');
    } finally {
      setMenghapus(false);
    }
  }

  return (
    <div>
      <div className="flex flex-wrap items-end justify-between gap-3">
        <div>
          <h1 className="font-display font-extrabold text-3xl">Kelola pengumuman</h1>
          <p className="mt-1 text-ink/70">Pengumuman yang tampil di beranda dan membuka berita terkait.</p>
        </div>
        <button type="button" className="btn btn-ink" onClick={bukaTambah} disabled={loading || Boolean(error)}>
          + Tambah pengumuman
        </button>
      </div>

      <div className="card mt-6 p-5">
        {loading && <p className="text-ink/70" role="status" aria-live="polite">Memuat pengumuman...</p>}

        {error && (
          <div className="text-center space-y-3" role="alert">
            <p className="font-semibold text-red-700">{error}</p>
            <button type="button" className="btn btn-ink" onClick={muat}>Coba lagi</button>
          </div>
        )}

        {!loading && !error && daftar.length === 0 && <p className="text-ink/70">Belum ada pengumuman. Klik “Tambah pengumuman” untuk membuat yang pertama.</p>}

        {!loading && !error && daftar.length > 0 && (
          <div className="overflow-x-auto">
            <table className="w-full text-sm text-left">
              <thead>
                <tr className="border-b border-ink/10 text-ink/70">
                  <th scope="col" className="py-2 pr-4 font-semibold">Judul</th>
                  <th scope="col" className="py-2 pr-4 font-semibold">Keterangan</th>
                  <th scope="col" className="py-2 pr-4 font-semibold">Berita yang dituju</th>
                  <th scope="col" className="py-2 font-semibold text-right">Aksi</th>
                </tr>
              </thead>
              <tbody>
                {daftar.map((p) => (
                  <tr key={p.id} className="border-b border-ink/5 last:border-0 align-top">
                    <td className="py-3 pr-4 font-semibold">{p.label}</td>
                    <td className="py-3 pr-4 text-ink/70">{p.info || '-'}</td>
                    <td className="py-3 pr-4">{judulBerita(p.newsId)}</td>
                    <td className="py-3 text-right whitespace-nowrap">
                      <button type="button" className="font-semibold text-teal-deep hover:underline mr-4" onClick={() => bukaEdit(p)} aria-label={`Edit ${p.label}`}>Edit</button>
                      <button type="button" className="font-semibold text-coral-deep hover:underline" onClick={() => setHapus(p)} aria-label={`Hapus ${p.label}`}>Hapus</button>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </div>

      <Modal open={formBuka} onClose={() => !menyimpan && setFormBuka(false)} labelledBy="judulFormPengumuman" className="max-w-lg">
        <FormPengumuman
          key={awal.id ?? 'baru'}
          awal={awal}
          daftarBerita={berita}
          menyimpan={menyimpan}
          galat={galatForm}
          onSimpan={simpan}
          onBatal={() => setFormBuka(false)}
        />
      </Modal>

      <Modal open={Boolean(hapus)} onClose={() => !menghapus && setHapus(null)} labelledBy="judulHapusPengumuman" className="max-w-md">
        <div className="p-6">
          <h2 id="judulHapusPengumuman" className="font-display font-extrabold text-2xl">Hapus pengumuman?</h2>
          <p className="mt-3 text-ink/80">
            “{hapus?.label}” akan dihapus dari beranda. Tindakan ini tidak bisa dibatalkan.
          </p>
          <div className="mt-6 flex justify-end gap-3">
            <button type="button" className="btn btn-outline" onClick={() => setHapus(null)} disabled={menghapus}>Batal</button>
            <button type="button" className="btn bg-coral-deep text-white" onClick={konfirmasiHapus} disabled={menghapus}>
              {menghapus ? 'Menghapus...' : 'Ya, hapus'}
            </button>
          </div>
        </div>
      </Modal>
    </div>
  );
}
