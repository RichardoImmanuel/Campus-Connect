// Aturan validasi dari validasi-form.js versi lama.
// Setiap fungsi mengembalikan teks error, atau "" jika isian valid.

export const POLA_NAMA = /^[\p{L} .,'-]+$/u; // huruf, spasi, titik, koma, apostrof, strip
export const POLA_NIM = /^\d{8,12}$/;         // 8 sampai 12 digit angka
export const POLA_EMAIL = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

export function cekNama(nilai) {
  const nama = nilai.trim();
  if (nama === '') return 'Nama wajib diisi.';
  if (nama.length < 3) return 'Nama minimal 3 karakter.';
  if (nama.length > 100) return 'Nama maksimal 100 karakter.';
  if (!POLA_NAMA.test(nama)) return 'Nama hanya boleh berisi huruf dan spasi.';
  return '';
}

export function cekNim(nilai) {
  const nim = nilai.trim();
  if (nim === '') return 'NIM wajib diisi.';
  if (!/^\d+$/.test(nim)) return 'NIM hanya boleh berisi angka.';
  if (!POLA_NIM.test(nim)) return 'NIM harus 8 sampai 12 digit.';
  return '';
}

export function cekEmail(nilai) {
  const email = nilai.trim();
  if (email === '') return 'Email wajib diisi.';
  if (email.length > 100) return 'Email maksimal 100 karakter.';
  if (!POLA_EMAIL.test(email)) return 'Format email tidak valid, contoh: nama@kampus.ac.id.';
  return '';
}

export function cekPilihanEvent(nilai) {
  return nilai === '' ? 'Pilih salah satu event.' : '';
}

/** Aturan untuk form pendaftaran event (dipakai bersama useFormValidation). */
export const ATURAN_PENDAFTARAN = {
  nama: cekNama,
  nim: cekNim,
  email: cekEmail,
  eventId: cekPilihanEvent,
};

/** NIM: buang semua karakter selain angka saat mengetik. */
export const hanyaAngka = (nilai) => nilai.replace(/\D/g, '');
