// Validasi form pendaftaran event.
// TODO: samakan aturan dengan validasi-form.js versi lama jika berbeda.

const EMAIL = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

/** Mengembalikan { field, pesan } untuk kesalahan pertama, atau null jika valid. */
export function validasiPendaftaran({ nama, nim, email, eventId }) {
  if (!nama.trim()) return { field: 'nama', pesan: 'Nama lengkap wajib diisi.' };
  if (!nim.trim()) return { field: 'nim', pesan: 'NIM wajib diisi.' };
  if (!/^\d+$/.test(nim.trim())) return { field: 'nim', pesan: 'NIM hanya boleh berisi angka.' };
  if (!email.trim()) return { field: 'email', pesan: 'Email wajib diisi.' };
  if (!EMAIL.test(email.trim())) return { field: 'email', pesan: 'Format email tidak valid.' };
  if (!eventId) return { field: 'pilihanEvent', pesan: 'Pilih event yang ingin diikuti.' };
  return null;
}
