// Pengambilan data untuk Dashboard (Home) dari Supabase.
// Client dikirim sebagai parameter supaya fungsi ini mudah dites.

// Tanggal hari ini (zona waktu lokal) dalam format YYYY-MM-DD.
export function hariIniISO(sekarang = new Date()) {
  const p = (n) => String(n).padStart(2, '0');
  return `${sekarang.getFullYear()}-${p(sekarang.getMonth() + 1)}-${p(sekarang.getDate())}`;
}

const hitung = (db, tabel) => db.from(tabel).select('*', { count: 'exact', head: true });

/** 3 event yang belum selesai: mulai hari ini/nanti, atau masih berlangsung (dateEnd >= hari ini). */
async function ambilEventMendatang(db, hariIni) {
  const [mulaiNanti, masihJalan] = await Promise.all([
    db.from('events').select('*').gte('date', hariIni).order('date', { ascending: true }).limit(3),
    db.from('events').select('*').gte('dateEnd', hariIni).order('date', { ascending: true }).limit(3),
  ]);
  const error = mulaiNanti.error || masihJalan.error;
  if (error) return { data: null, error };

  const unik = new Map();
  [...(mulaiNanti.data ?? []), ...(masihJalan.data ?? [])].forEach((e) => unik.set(e.id, e));
  const data = [...unik.values()].sort((a, b) => a.date.localeCompare(b.date) || a.id - b.id).slice(0, 3);
  return { data, error: null };
}

/**
 * Mengambil semua yang dibutuhkan Dashboard sekaligus:
 * 3 berita terbaru, 3 event mendatang, 3 prestasi terbaru, dan jumlah tiap tabel.
 * Melempar error Supabase kalau salah satu permintaan gagal.
 */
export async function ambilDataDashboard(db, sekarang = new Date()) {
  const hariIni = hariIniISO(sekarang);

  const [berita, event, prestasi, nBerita, nEvent, nPrestasi] = await Promise.all([
    db.from('berita').select('*').order('date', { ascending: false }).order('id', { ascending: false }).limit(3),
    ambilEventMendatang(db, hariIni),
    db.from('prestasi').select('*').order('tahun', { ascending: false }).order('id', { ascending: false }).limit(3),
    hitung(db, 'berita'),
    hitung(db, 'events'),
    hitung(db, 'prestasi'),
  ]);

  const gagal = [berita, event, prestasi, nBerita, nEvent, nPrestasi].find((r) => r.error);
  if (gagal) throw gagal.error;

  return {
    berita: berita.data ?? [],
    event: event.data ?? [],
    prestasi: prestasi.data ?? [],
    jumlah: { berita: nBerita.count ?? 0, event: nEvent.count ?? 0, prestasi: nPrestasi.count ?? 0 },
  };
}