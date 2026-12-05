import { useCallback, useState } from 'react';

/**
 * Hook validasi form (versi React dari validasi-form.js).
 *
 * Cara kerja sama seperti versi lama:
 * - Kolom dicek saat pengguna pindah kolom (blur).
 * - Setelah kolom pernah dicek, pesan diperbarui langsung saat mengetik.
 * - Saat submit, semua kolom dicek. Jika ada yang salah, kolom salah
 *   pertama diberi fokus dan onSubmit tidak dipanggil.
 *
 * @param {object} initialValues  contoh: { nama: '', nim: '' }
 * @param {object} rules          { namaKolom: (nilai, semuaNilai) => 'pesan error' | '' }
 * @param {object} [options]
 * @param {object} [options.sanitize] { namaKolom: (nilai) => nilaiBersih } dijalankan saat mengetik
 */
export default function useFormValidation(initialValues, rules, options = {}) {
  const { sanitize = {} } = options;
  const [values, setValues] = useState(initialValues);
  const [errors, setErrors] = useState({});
  const [touched, setTouched] = useState({}); // kolom yang sudah pernah dicek
  const [submitted, setSubmitted] = useState(false); // form sudah pernah dicoba dikirim

  const cekKolom = useCallback(
    (name, nilai, semua) => (rules[name] ? rules[name](nilai ?? '', semua) : ''),
    [rules],
  );

  const validateField = useCallback(
    (name, semua = values) => {
      const pesan = cekKolom(name, semua[name], semua);
      setErrors((e) => ({ ...e, [name]: pesan }));
      setTouched((t) => ({ ...t, [name]: true }));
      return pesan === '';
    },
    [cekKolom, values],
  );

  const handleChange = (ev) => {
    const { name } = ev.target;
    let nilai = ev.target.value;
    if (sanitize[name]) nilai = sanitize[name](nilai);
    const berikut = { ...values, [name]: nilai };
    setValues(berikut);
    // Setelah muncul error/valid, perbarui langsung saat pengguna mengetik
    if (touched[name]) setErrors((e) => ({ ...e, [name]: cekKolom(name, nilai, berikut) }));
  };

  const handleBlur = (ev) => {
    // Jika fokus pindah ke tombol submit, lewati: submit akan mengecek semua kolom.
    // (Kalau dicek di sini, pesan error muncul & tata letak bergeser sehingga klik tombol meleset.)
    const tujuan = ev.relatedTarget;
    if (tujuan && tujuan.type === 'submit' && tujuan.form === ev.target.form) return;
    validateField(ev.target.name);
  };

  /** Cek semua kolom. Mengembalikan nama kolom salah pertama, atau null jika valid. */
  const validateAll = () => {
    const hasil = {};
    let pertamaSalah = null;
    for (const name of Object.keys(rules)) {
      hasil[name] = cekKolom(name, values[name], values);
      if (hasil[name] && !pertamaSalah) pertamaSalah = name;
    }
    setErrors(hasil);
    setTouched(Object.fromEntries(Object.keys(rules).map((n) => [n, true])));
    return pertamaSalah;
  };

  /** Pembungkus onSubmit: hanya memanggil onValid jika semua kolom valid. */
  const handleSubmit = (onValid, onInvalid) => (ev) => {
    ev.preventDefault();
    setSubmitted(true);
    const salah = validateAll();
    if (salah) {
      ev.currentTarget.querySelector(`[name="${salah}"]`)?.focus();
      onInvalid?.(salah);
      return;
    }
    onValid(values);
  };

  const reset = () => {
    setValues(initialValues);
    setErrors({});
    setTouched({});
    setSubmitted(false);
  };

  /** Props siap pakai untuk <FormInput {...field('nama')} />. */
  const field = (name) => ({
    name,
    value: values[name] ?? '',
    onChange: handleChange,
    onBlur: handleBlur,
    error: errors[name] || '',
    valid: Boolean(touched[name]) && !errors[name],
  });

  const hasErrors = Object.values(errors).some(Boolean);

  return { values, errors, touched, submitted, hasErrors, setValues, handleChange, handleBlur, validateField, validateAll, handleSubmit, reset, field };
}
