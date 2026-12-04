// "2026-10-12" -> Date lokal (hindari pergeseran zona waktu)
export function parseDate(iso) {
  const [y, m, d] = iso.split('-').map(Number);
  return new Date(y, m - 1, d);
}

export function formatDate(iso) {
  return parseDate(iso).toLocaleDateString('id-ID', { day: 'numeric', month: 'long', year: 'numeric' });
}

export function dayAndMonth(iso) {
  const d = parseDate(iso);
  return { hari: String(d.getDate()), bulan: d.toLocaleDateString('id-ID', { month: 'short' }) };
}

export const STATUS_LABEL = { akan: 'Akan datang', berlangsung: 'Sedang berlangsung', selesai: 'Selesai' };

export function eventStatus(e) {
  const sekarang = new Date();
  const mulai = parseDate(e.date);
  const akhir = parseDate(e.dateEnd || e.date);
  akhir.setHours(23, 59, 59, 999);
  if (sekarang < mulai) return 'akan';
  if (sekarang > akhir) return 'selesai';
  return 'berlangsung';
}
