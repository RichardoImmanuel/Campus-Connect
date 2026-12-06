import { useCallback, useContext, useEffect, useMemo, useState } from 'react';
import FormInput from '../../components/FormInput.jsx';
import { BadgeKategori } from '../../components/Badges.jsx';
import Icon from '../../components/Icon.jsx';
import { ToastContext } from '../../context/toast.js';
import useFormValidation from '../../hooks/useFormValidation.js';
import { supabase } from '../../lib/supabase.js';
import { formatDate } from '../../utils/format.js';

const KATEGORI_LIST = ['Akademik', 'Organisasi', 'Kompetisi', 'Beasiswa'];

const KATEGORI_OPTIONS = KATEGORI_LIST.map((k) => ({ value: k, label: k }));

function hariIniISO() {
  const d = new Date();
  const p = (n) => String(n).padStart(2, '0');
  return `${d.getFullYear()}-${p(d.getMonth() + 1)}-${p(d.getDate())}`;
}

const NILAI_AWAL = {
  title: '',
  category: 'Akademik',
  date: '',
  image: '',
  summary: '',
  content: '',
};

const ATURAN_FORM = {
  title: (v) => {
    const t = v.trim();
    if (!t) return 'Judul berita wajib diisi.';
    if (t.length < 5) return 'Judul minimal 5 karakter.';
    if (t.length > 200) return 'Judul maksimal 200 karakter.';
    return '';
  },
  category: (v) =>
    KATEGORI_LIST.includes(v) ? '' : 'Pilih kategori berita yang valid.',
  date: (v) =>
    /^\d{4}-\d{2}-\d{2}$/.test(v) ? '' : 'Tanggal berita wajib diisi.',
  image: (v) => {
    const t = v.trim();
    if (!t) return '';
    if (!/^(https?:\/\/|\/)/i.test(t)) {
      return 'URL gambar harus diawali http://, https://, atau /.';
    }
    return '';
  },
  summary: (v) => {
    const t = v.trim();
    if (!t) return 'Ringkasan wajib diisi.';
    if (t.length < 10) return 'Ringkasan minimal 10 karakter.';
    return '';
  },
  content: () => '',
};

function pesanErrorDb(error, aksi) {
  if (!error) return `Gagal ${aksi} berita.`;
  if (error.code === '42501') {
    return `Akses ditolak: hanya admin yang dapat ${aksi} berita.`;
  }
  if (error.code === '23514') {
    return 'Data tidak memenuhi aturan database (periksa kategori).';
  }
  if (error.code === '23502') {
    return 'Ada kolom wajib yang masih kosong.';
  }
  return error.message || `Gagal ${aksi} berita.`;
}

export default function AdminBerita() {
  const toast = useContext(ToastContext);

  const [daftar, setDaftar] = useState([]);
  const [loading, setLoading] = useState(true);
  const [errorMuat, setErrorMuat] = useState('');

  const [filterKategori, setFilterKategori] = useState('Semua');
  const [cari, setCari] = useState('');

  const [modalFormBuka, setModalFormBuka] = useState(false);
  const [editingId, setEditingId] = useState(null);
  const [menyimpan, setMenyimpan] = useState(false);

  const [targetHapus, setTargetHapus] = useState(null);
  const [menghapus, setMenghapus] = useState(false);

  const { values, setValues, handleSubmit, reset, field } = useFormValidation(
    NILAI_AWAL,
    ATURAN_FORM
  );

  // READ: ambil semua berita dari Supabase
  const muatBerita = useCallback(async () => {
    setLoading(true);
    setErrorMuat('');

    const { data, error } = await supabase
      .from('berita')
      .select('id, title, date, category, image, summary, content')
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
    muatBerita();
  }, [muatBerita]);

  // Tutup modal dengan tombol Escape
  useEffect(() => {
    const onKeyDown = (e) => {
      if (e.key !== 'Escape') return;
      if (targetHapus && !menghapus) setTargetHapus(null);
      else if (modalFormBuka && !menyimpan) setModalFormBuka(false);
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [modalFormBuka, menyimpan, targetHapus, menghapus]);

  const beritaTersaring = useMemo(() => {
    const q = cari.trim().toLowerCase();
    return daftar
      .filter((b) => filterKategori === 'Semua' || b.category === filterKategori)
      .filter(
        (b) =>
          !q ||
          b.title.toLowerCase().includes(q) ||
          b.summary.toLowerCase().includes(q)
      );
  }, [daftar, filterKategori, cari]);

  const bukaTambah = () => {
    setEditingId(null);
    reset();
    setValues({ ...NILAI_AWAL, date: hariIniISO() });
    setModalFormBuka(true);
  };

  const bukaEdit = (item) => {
    setEditingId(item.id);
    reset();
    setValues({
      title: item.title ?? '',
      category: item.category ?? 'Akademik',
      date: item.date ?? hariIniISO(),
      image: item.image ?? '',
      summary: item.summary ?? '',
      content: item.content ?? '',
    });
    setModalFormBuka(true);
  };

  const tutupModalForm = () => {
    if (menyimpan) return;
    setModalFormBuka(false);
    setEditingId(null);
  };

  // CREATE & UPDATE
  const simpanBerita = async (dataForm) => {
    setMenyimpan(true);

    const payload = {
      title: dataForm.title.trim(),
      category: dataForm.category,
      date: dataForm.date,
      image: dataForm.image.trim() || null,
      summary: dataForm.summary.trim(),
      content: dataForm.content.trim() || null,
    };

    if (editingId === null) {
      const { error } = await supabase
        .from('berita')
        .insert(payload)
        .select('id')
        .single();

      setMenyimpan(false);
      if (error) {
        toast?.(pesanErrorDb(error, 'menambah'));
        return;
      }

      toast?.('Berita berhasil ditambahkan.');
      setModalFormBuka(false);
      muatBerita();
      return;
    }

    // Pakai .select('id') agar jika ditolak diam-diam oleh RLS (0 baris), tetap terdeteksi gagal
    const { data, error } = await supabase
      .from('berita')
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

    toast?.('Berita berhasil diperbarui.');
    setModalFormBuka(false);
    setEditingId(null);
    muatBerita();
  };

  // DELETE
  const konfirmasiHapus = async () => {
    if (!targetHapus) return;
    setMenghapus(true);

    // Pakai .select('id') agar penolakan diam-diam RLS (0 baris) tidak dianggap sukses
    const { data, error } = await supabase
      .from('berita')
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
    toast?.('Berita berhasil dihapus.');
  };

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h1 className="text-2xl font-bold text-ink">Kelola Berita</h1>
          <p className="text-sm text-ink/65 mt-1">
            Tambah, ubah, atau hapus berita kampus ({daftar.length} total berita).
          </p>
        </div>

        <button
          type="button"
          onClick={bukaTambah}
          className="inline-flex items-center justify-center gap-2 px-4 py-2.5 rounded-xl bg-teal-deep text-white text-sm font-medium hover:opacity-90 transition cursor-pointer"
        >
          + Tambah Berita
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
            placeholder="Cari judul atau ringkasan..."
            aria-label="Cari berita"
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
            onClick={muatBerita}
            className="px-4 py-2 rounded-xl bg-teal-deep text-white text-sm font-medium hover:opacity-90 cursor-pointer"
          >
            Coba Lagi
          </button>
        </div>
      ) : beritaTersaring.length === 0 ? (
        <div className="rounded-2xl border border-ink/15 bg-white p-10 text-center space-y-2">
          <p className="font-semibold text-ink">Tidak ada berita ditemukan</p>
          <p className="text-sm text-ink/60">
            Ubah kata kunci pencarian, pilih kategori lain, atau tambah berita baru.
          </p>
        </div>
      ) : (
        <div className="rounded-2xl border border-ink/15 bg-white overflow-hidden">
          <div className="overflow-x-auto">
            <table className="w-full text-left border-collapse">
              <thead>
                <tr className="border-b border-ink/15 bg-ink/5 text-xs uppercase tracking-wider text-ink/65">
                  <th className="py-3.5 px-4">Berita</th>
                  <th className="py-3.5 px-4 whitespace-nowrap">Kategori</th>
                  <th className="py-3.5 px-4 whitespace-nowrap">Tanggal</th>
                  <th className="py-3.5 px-4 text-right whitespace-nowrap">Aksi</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-ink/10 text-sm">
                {beritaTersaring.map((item) => (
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
                          <p className="font-semibold text-ink line-clamp-1">
                            {item.title}
                          </p>
                          <p className="text-xs text-ink/60 line-clamp-1 mt-0.5">
                            {item.summary}
                          </p>
                        </div>
                      </div>
                    </td>
                    <td className="py-3.5 px-4 whitespace-nowrap">
                      <BadgeKategori kategori={item.category} />
                    </td>
                    <td className="py-3.5 px-4 whitespace-nowrap text-ink/75">
                      {formatDate(item.date)}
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
                          onClick={() => setTargetHapus(item)}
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

      {/* Modal Tambah / Edit Berita */}
      {modalFormBuka && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center bg-black/50 p-4"
          onClick={tutupModalForm}
        >
          <div
            className="w-full max-w-2xl max-h-[90vh] overflow-y-auto rounded-2xl bg-white p-6 shadow-xl space-y-5"
            role="dialog"
            aria-modal="true"
            aria-labelledby="judul-modal-berita"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="flex items-center justify-between border-b border-ink/10 pb-3">
              <h2 id="judul-modal-berita" className="text-lg font-bold text-ink">
                {editingId === null ? 'Tambah Berita Baru' : 'Edit Berita'}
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

            <form
              onSubmit={handleSubmit(simpanBerita)}
              noValidate
              className="space-y-4"
            >
              <FormInput
                label="Judul Berita *"
                placeholder="Contoh: Pendaftaran Beasiswa Semester Genap Dibuka"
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
                  label="Tanggal *"
                  type="date"
                  {...field('date')}
                />
              </div>

              <FormInput
                label="URL Gambar (opsional)"
                type="url"
                placeholder="https://picsum.photos/seed/berita/600/400"
                {...field('image')}
              />

              {values.image.trim() && /^(https?:\/\/|\/)/i.test(values.image.trim()) && (
                <div className="rounded-xl overflow-hidden border border-ink/15 max-h-40">
                  <img
                    src={values.image.trim()}
                    alt="Pratinjau gambar"
                    className="w-full h-40 object-cover"
                  />
                </div>
              )}

              <FormInput
                label="Ringkasan (Summary) *"
                as="textarea"
                rows={3}
                placeholder="Ringkasan singkat yang tampil di kartu berita..."
                {...field('summary')}
              />

              <FormInput
                label="Isi Lengkap Berita (opsional)"
                as="textarea"
                rows={6}
                placeholder="Tulis isi lengkap berita yang tampil saat modal detail dibuka..."
                {...field('content')}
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
                      ? 'Simpan Berita'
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
            aria-labelledby="judul-modal-hapus"
            onClick={(e) => e.stopPropagation()}
          >
            <h2 id="judul-modal-hapus" className="text-lg font-bold text-ink">
              Hapus Berita?
            </h2>
            <p className="text-sm text-ink/75">
              Anda akan menghapus berita{' '}
              <strong className="text-ink">“{targetHapus.title}”</strong>.
              Tindakan ini tidak dapat dibatalkan.
            </p>
            <p className="text-xs rounded-xl bg-amber-50 border border-amber-200 text-amber-900 p-3">
              Catatan: jika berita ini tertaut dengan data di tabel{' '}
              <code>pengumuman</code>, pengumuman terkait juga akan ikut terhapus
              otomatis (<code>ON DELETE CASCADE</code>).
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