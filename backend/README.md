# Backend (Supabase)

1. Buat project di supabase.com.
2. SQL Editor: jalankan `supabase/schema.sql`, lalu `supabase/seed.sql`.
3. Salin `frontend/.env.example` menjadi `frontend/.env.local`, isi URL dan kunci anon.
4. Isi dua variabel yang sama di pengaturan hosting.

## Nama tabel dan kolom
- `berita`: id, title, date, category, image, summary, content
- `events`: id, title, category, date, dateEnd, time, location, image, summary, detail
- `prestasi`: id, nama, peringkat, lomba, tingkat, tahun, kategori, image, deskripsi
- `pengumuman`: id, newsId, label, info
- `pendaftaran`: id, nama, nim, email, event_id, created_at

## Contoh
    import { supabase } from '../lib/supabase.js';

    const { data, error } = await supabase.from('berita').select('*').order('date', { ascending: false });

    // Pendaftaran: jangan tambahkan .select(), pengunjung tidak boleh membaca tabel ini
    const { error } = await supabase.from('pendaftaran').insert({ nama, nim, email, event_id: Number(eventId) });
    // error.code === '23505' berarti NIM sudah terdaftar di event itu

## Admin
Buat user di Authentication > Users, lalu jalankan:

    insert into public.admins (user_id) select id from auth.users where email = 'EMAIL_ADMIN';
