import { useCallback, useEffect, useMemo, useState } from 'react';
import FormInput from '../../components/FormInput.jsx';
import { BadgeTingkat } from '../../components/Badges.jsx';
import Icon from '../../components/Icon.jsx';
import { useToast } from '../../context/toast.js';
import useFormValidation from '../../hooks/useFormValidation.js';
import { supabase } from '../../lib/supabase.js';

// Harus sama persis dengan CHECK constraint tabel prestasi di schema.sql
const TINGKAT_LIST = ['Internasional', 'Nasional', 'Regional', 'Universitas'];
const TINGKAT_OPTIONS = TINGKAT_LIST.map((t) => ({ value: t, label: t }));

// Saran kategori mengikuti data seed.sql agar filter di PrestasiPage konsisten
const KATEGORI_SARAN = [
  'Teknologi',
  'Akademik',
  'Inovasi',
  'Kreativitas',
  'Komunikasi',
  'Pengabdian',
];

const POLA_URL = /^(https?:\/\/|\/)/i;

function tahunSekarang() {
  return String(new Date().getFullYear());
}

const NILAI_AWAL = {
  nama: '',
  peringkat: '',
  lomba: '',
  tingkat: 'Nasional',
  tahun: tahunSekarang(),
  kategori: '',
  image: '',
  deskripsi: '',
};

const ATURAN_FORM = {
  nama: (v) => {
    const t = v.trim();
    if (!t) return 'Nama mahasiswa / tim wajib diisi.';
    if (t.length < 2) return 'Nama minimal 2 karakter.';
    if (t.length > 150) return 'Nama maksimal 150 karakter.';
    return '';
  },
  peringkat: (v) => {
    const t = v.trim();
    if (!t) return 'Peringkat / capaian wajib diisi.';
    if (t.length > 80) return 'Peringkat maksimal 80 karakter.';
    return '';
  },
  lomba: (v) => {
    const t = v.trim();
    if (!t) return 'Nama lomba / kompetisi wajib diisi.';
    if (t.length < 3) return 'Nama lomba minimal 3 karakter.';
    if (t.length > 200) return 'Nama lomba maksimal 200 karakter.';
    return '';
  },
  tingkat: (v) =>
    TINGKAT_LIST.includes(v) ? '' : 'Pilih tingkat kompetisi yang valid.',
  tahun: (v) => {
    const t = String(v).trim();
    if (!t) return 'Tahun wajib diisi.';
    if (!/^\d{4}$/.test(t)) return 'Tahun harus 4 digit angka (contoh: 2026).';
    const n = Number(t);
    if (n < 2000 || n > 2100) return 'Masukkan tahun antara 2000 hingga 2100.';
    return '';
  },
  kategori: (v) => {
    const t = v.trim();
    if (!t) return 'Kategori bidang wajib diisi.';
    if (t.length > 80) return 'Kategori maksimal 80 karakter.';
    return '';
  },
  image: (v) => {
    const t = v.trim();
    if (!t) return '';
    return POLA_URL.test(t)
      ? ''
      : 'URL gambar harus diawali http://, https://, atau /.';
  },
  deskripsi: () => '',
};

function pesanErrorDb(error, aksi) {
  if (!error) return `Gagal ${aksi} prestasi.`;
  if (error.code === '42501') {
    return `Akses ditolak: hanya admin yang dapat ${aksi} prestasi.`;
  }
  if (error.code === '23514') {
    return 'Data tidak memenuhi aturan database (periksa kolom tingkat).';
  }
  if (error.code === '23502') {
    return 'Ada kolom wajib yang masih kosong.';
  }
  return error.message || `Gagal ${aksi} prestasi.`;
}

export default function AdminPrestasi() {
  const toast = useToast();

  const [daftar, setDaftar] = useState([]);
  const [loading, setLoading] = useState(true);
  const [errorMuat, setErrorMuat] = useState('');

  const [filterTingkat, setFilterTingkat] = useState('Semua');
  const [cari, setCari] = useState('');

  const [modalFormBuka, setModalFormBuka] = useState(false);
  const [editingId, setEditingId] = useState(null);
  const [menyimpan, setMenyimpan] = useState(false);

  const [targetHapus, setTargetHapus] = useState(null);
  const [menghapus, setMenghapus] = useState(false);

  const { values, setValues, handleSubmit, reset, field } = useFormValidation(
    NILAI_AWAL,
    ATURAN_FORM,
  );

  // READ: ambil semua data prestasi dari Supabase
  const muatPrestasi = useCallback(async () => {
    setLoading(true);
    setErrorMuat('');

    const { data, error } = await supabase
      .from('prestasi')
      .select('id, nama, peringkat, lomba, tingkat, tahun, kategori, image, deskripsi')
      .order('tahun', { ascending: false })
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
    muatPrestasi();
  }, [muatPrestasi]);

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

  const prestasiTersaring = useMemo(() => {
    const q = cari.trim().toLowerCase();
    return daftar
      .filter((p) => filterTingkat === 'Semua' || p.tingkat === filterTingkat)
      .filter(
        (p) =>
          !q ||
          p.nama.toLowerCase().includes(q) ||
          p.lomba.toLowerCase().includes(q) ||
          p.peringkat.toLowerCase().includes(q) ||
          p.kategori.toLowerCase().includes(q),
      );
  }, [daftar, filterTingkat, cari]);

  const bukaTambah = () => {
    setEditingId(null);
    reset();
    setValues({ ...NILAI_AWAL, tahun: tahunSekarang() });
    setModalFormBuka(true);
  };

  const bukaEdit = (item) => {
    setEditingId(item.id);
    reset();
    setValues({
      nama: item.nama ?? '',
      peringkat: item.peringkat ?? '',
      lomba: item.lomba ?? '',
      tingkat: item.tingkat ?? 'Nasional',
      tahun: item.tahun == null ? tahunSekarang() : String(item.tahun),
      kategori: item.kategori ?? '',
      image: item.image ?? '',
      deskripsi: item.deskripsi ?? '',
    });
    setModalFormBuka(true);
  };

  const tutupModalForm = () => {
    if (menyimpan) return;
    setModalFormBuka(false);
    setEditingId(null);
  };

  // CREATE & UPDATE
  const simpanPrestasi = async (dataForm) => {
    setMenyimpan(true);

    const payload = {
      nama: dataForm.nama.trim(),
      peringkat: dataForm.peringkat.trim(),
      lomba: dataForm.lomba.trim(),
      tingkat: dataForm.tingkat,
      tahun: Number(dataForm.tahun),
      kategori: dataForm.kategori.trim(),
      image: dataForm.image.trim() || null,
      deskripsi: dataForm.deskripsi.trim() || null,
    };

    if (editingId === null) {
      const { error } = await supabase
        .from('prestasi')
        .insert(payload)
        .select('id')
        .single();

      setMenyimpan(false);
      if (error) {
        toast?.(pesanErrorDb(error, 'menambah'));
        return;
      }

      toast?.('Prestasi berhasil ditambahkan.');
      setModalFormBuka(false);
      muatPrestasi();
      return;
    }

    // Pakai .select('id') agar jika ditolak diam-diam oleh RLS (0 baris), tetap terdeteksi gagal
    const { data, error } = await supabase
      .from('prestasi')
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

    toast?.('Prestasi berhasil diperbarui.');
    setModalFormBuka(false);
    setEditingId(null);
    muatPrestasi();
  };

  // DELETE
  const konfirmasiHapus = async () => {
    if (!targetHapus) return;
    setMenghapus(true);

    const { data, error } = await supabase
      .from('prestasi')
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
    toast?.('Prestasi berhasil dihapus.');
  };

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h1 className="text-2xl font-bold text-ink">Kelola Prestasi</h1>
          <p className="text-sm text-ink/65 mt-1">
            Tambah, ubah, atau hapus data prestasi mahasiswa ({daftar.length} total prestasi).
          </p>
        </div>

        <button
          type="button"
          onClick={bukaTambah}
          className="inline-flex items-center justify-center gap-2 px-4 py-2.5 rounded-xl bg-teal-deep text-white text-sm font-medium hover:opacity-90 transition cursor-pointer"
        >
          + Tambah Prestasi
        </button>
      </div>

      {/* Filter & Pencarian */}
      <div className="flex flex-col md:flex-row md:items-center justify-between gap-3">
        <div className="flex flex-wrap gap-2">
          {['Semua', ...TINGKAT_LIST].map((tingkat) => {
            const aktif = filterTingkat === tingkat;
            return (
              <button
                key={tingkat}
                type="button"
                onClick={() => setFilterTingkat(tingkat)}
                className={`px-3.5 py-1.5 rounded-xl text-sm font-medium border transition cursor-pointer ${
                  aktif
                    ? 'bg-teal-deep text-white border-teal-deep'
                    : 'bg-white text-ink/80 border-ink/20 hover:border-teal-deep'
                }`}
              >
                {tingkat}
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
            placeholder="Cari nama, lomba, kategori..."
            aria-label="Cari prestasi"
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
            onClick={muatPrestasi}
            className="px-4 py-2 rounded-xl bg-teal-deep text-white text-sm font-medium hover:opacity-90 cursor-pointer"
          >
            Coba Lagi
          </button>
        </div>
      ) : prestasiTersaring.length === 0 ? (
        <div className="rounded-2xl border border-ink/15 bg-white p-10 text-center space-y-2">
          <p className="font-semibold text-ink">Tidak ada prestasi ditemukan</p>
          <p className="text-sm text-ink/60">
            Ubah kata kunci pencarian, pilih tingkat lain, atau tambah prestasi baru.
          </p>
        </div>
      ) : (
        <div className="rounded-2xl border border-ink/15 bg-white overflow-hidden">
          <div className="overflow-x-auto">
            <table className="w-full text-left border-collapse">
              <thead>
                <tr className="border-b border-ink/15 bg-ink/5 text-xs uppercase tracking-wider text-ink/65">
                  <th className="py-3.5 px-4">Mahasiswa / Lomba</th>
                  <th className="py-3.5 px-4 whitespace-nowrap">Peringkat</th>
                  <th className="py-3.5 px-4 whitespace-nowrap">Tingkat</th>
                  <th className="py-3.5 px-4 whitespace-nowrap">Kategori</th>
                  <th className="py-3.5 px-4 whitespace-nowrap">Tahun</th>
                  <th className="py-3.5 px-4 text-right whitespace-nowrap">Aksi</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-ink/10 text-sm">
                {prestasiTersaring.map((item) => (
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
                            {item.nama}
                          </p>
                          <p className="text-xs text-ink/60 line-clamp-1 mt-0.5">
                            {item.lomba}
                          </p>
                        </div>
                      </div>
                    </td>
                    <td className="py-3.5 px-4 whitespace-nowrap">
                      <span className="badge badge-beasiswa">{item.peringkat}</span>
                    </td>
                    <td className="py-3.5 px-4 whitespace-nowrap">
                      <BadgeTingkat tingkat={item.tingkat} />
                    </td>
                    <td className="py-3.5 px-4 whitespace-nowrap">
                      <span className="badge badge-netral">{item.kategori}</span>
                    </td>
                    <td className="py-3.5 px-4 whitespace-nowrap text-ink/75 font-medium">
                      {item.tahun}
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

      {/* Modal Tambah / Edit Prestasi */}
      {modalFormBuka && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center bg-black/50 p-4"
          onClick={tutupModalForm}
        >
          <div
            className="w-full max-w-2xl max-h-[90vh] overflow-y-auto rounded-2xl bg-white p-6 shadow-xl space-y-5"
            role="dialog"
            aria-modal="true"
            aria-labelledby="judul-modal-prestasi"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="flex items-center justify-between border-b border-ink/10 pb-3">
              <h2 id="judul-modal-prestasi" className="text-lg font-bold text-ink">
                {editingId === null ? 'Tambah Prestasi Baru' : 'Edit Prestasi'}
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
              onSubmit={handleSubmit(simpanPrestasi)}
              noValidate
              className="space-y-4"
            >
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <FormInput
                  label="Nama Mahasiswa / Tim *"
                  placeholder="Contoh: Andi Pratama"
                  maxLength={150}
                  {...field('nama')}
                />
                <FormInput
                  label="Peringkat / Capaian *"
                  placeholder="Contoh: Juara 1, Medali Perak, Finalis"
                  maxLength={80}
                  {...field('peringkat')}
                />
              </div>

              <FormInput
                label="Nama Lomba / Kompetisi *"
                placeholder="Contoh: Lomba Pemrograman GemasTIK XVIII"
                maxLength={200}
                {...field('lomba')}
              />

              <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
                <FormInput
                  label="Tingkat *"
                  as="select"
                  options={TINGKAT_OPTIONS}
                  {...field('tingkat')}
                />
                <FormInput
                  label="Kategori *"
                  placeholder="Contoh: Teknologi"
                  list="daftar-kategori-prestasi"
                  maxLength={80}
                  {...field('kategori')}
                />
                <FormInput
                  label="Tahun *"
                  type="number"
                  inputMode="numeric"
                  min={2000}
                  max={2100}
                  placeholder="2026"
                  {...field('tahun')}
                />
              </div>

              <datalist id="daftar-kategori-prestasi">
                {KATEGORI_SARAN.map((k) => (
                  <option key={k} value={k} />
                ))}
              </datalist>

              <FormInput
                label="URL Gambar (opsional)"
                type="url"
                placeholder="https://images.unsplash.com/..."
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
                label="Deskripsi (opsional)"
                as="textarea"
                rows={4}
                placeholder="Deskripsi singkat tentang kompetisi atau pencapaian..."
                {...field('deskripsi')}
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
                      ? 'Simpan Prestasi'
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
            aria-labelledby="judul-modal-hapus-prestasi"
            onClick={(e) => e.stopPropagation()}
          >
            <h2 id="judul-modal-hapus-prestasi" className="text-lg font-bold text-ink">
              Hapus Prestasi?
            </h2>
            <p className="text-sm text-ink/75">
              Anda akan menghapus prestasi{' '}
              <strong className="text-ink">“{targetHapus.nama}”</strong> ({targetHapus.lomba}).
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