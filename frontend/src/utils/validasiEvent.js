// Validasi form pendaftaran event.
// Aturan sekarang ada di aturanValidasi.js (sama dengan validasi-form.js versi lama)
// dan dipakai lewat hook useFormValidation. Fungsi ini dipertahankan agar
// kode lain yang masih mengimpornya tetap jalan.
import { ATURAN_PENDAFTARAN } from './aturanValidasi.js';

const ID_KOLOM = { nama: 'nama', nim: 'nim', email: 'email', eventId: 'pilihanEvent' };

/** Mengembalikan { field, pesan } untuk kesalahan pertama, atau null jika valid. */
export function validasiPendaftaran(values) {
  for (const [kunci, cek] of Object.entries(ATURAN_PENDAFTARAN)) {
    const pesan = cek(values[kunci] ?? '');
    if (pesan) return { field: ID_KOLOM[kunci], pesan };
  }
  return null;
}
