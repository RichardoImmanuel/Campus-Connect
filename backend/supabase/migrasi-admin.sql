-- CampusConnect: perubahan skema untuk fitur admin (login, kelola pendaftaran, kuota, rating).
-- 1. Kolom baru
alter table public.events
  add column if not exists kuota int check (kuota is null or kuota > 0);

alter table public.pendaftaran
  add column if not exists status text not null default 'menunggu_verifikasi'
    check (status in ('menunggu_verifikasi', 'terverifikasi', 'ditolak')),
  add column if not exists rating smallint check (rating between 1 and 5);

-- 2. Pengunjung hanya boleh mendaftar sebagai "menunggu_verifikasi" tanpa rating.
drop policy if exists "siapa pun mendaftar" on public.pendaftaran;
create policy "siapa pun mendaftar" on public.pendaftaran
  for insert to anon, authenticated
  with check (status = 'menunggu_verifikasi' and rating is null);

-- 3. Kuota contoh untuk 5 event
update public.events set kuota = 100 where id = 1;
update public.events set kuota = 50  where id = 2;
update public.events set kuota = 30  where id = 3;
update public.events set kuota = 80  where id = 4;
update public.events set kuota = 150 where id = 5;

-- 4. Data pendaftaran contoh (35 baris, tersebar Sep-Des 2026) untuk dashboard
insert into public.pendaftaran (nama, nim, email, event_id, status, rating, created_at) values
  ('Andi Saputra', '251401012', 'andi0@students.usu.ac.id', 2, 'terverifikasi', 5, '2026-09-12 17:03+07'),
  ('Budi Hartono', '251401015', 'budi1@students.usu.ac.id', 2, 'terverifikasi', 4, '2026-09-18 14:03+07'),
  ('Budi Hartono', '251401014', 'budi1@students.usu.ac.id', 1, 'menunggu_verifikasi', null, '2026-09-08 18:40+07'),
  ('Citra Lestari', '251401017', 'citra2@students.usu.ac.id', 1, 'terverifikasi', 5, '2026-10-10 14:09+07'),
  ('Citra Lestari', '251401020', 'citra2@students.usu.ac.id', 4, 'terverifikasi', 5, '2026-10-04 17:36+07'),
  ('Dewi Anggraini', '251401021', 'dewi3@students.usu.ac.id', 2, 'terverifikasi', null, '2026-09-20 11:31+07'),
  ('Dewi Anggraini', '251401022', 'dewi3@students.usu.ac.id', 3, 'menunggu_verifikasi', null, '2026-12-03 15:37+07'),
  ('Eko Prasetyo', '251401025', 'eko4@students.usu.ac.id', 3, 'terverifikasi', null, '2026-10-03 17:19+07'),
  ('Fajar Nugroho', '251401029', 'fajar5@students.usu.ac.id', 4, 'menunggu_verifikasi', null, '2026-11-20 09:07+07'),
  ('Fajar Nugroho', '251401028', 'fajar5@students.usu.ac.id', 3, 'terverifikasi', 4, '2026-10-16 14:02+07'),
  ('Gita Permata', '251401029', 'gita6@students.usu.ac.id', 1, 'terverifikasi', 5, '2026-12-01 09:17+07'),
  ('Gita Permata', '251401031', 'gita6@students.usu.ac.id', 3, 'terverifikasi', 3, '2026-11-21 17:43+07'),
  ('Hendra Wijaya', '251401034', 'hendra7@students.usu.ac.id', 3, 'menunggu_verifikasi', null, '2026-11-01 15:22+07'),
  ('Indah Sari', '251401039', 'indah8@students.usu.ac.id', 5, 'terverifikasi', 4, '2026-10-24 11:25+07'),
  ('Joko Santoso', '251401041', 'joko9@students.usu.ac.id', 4, 'terverifikasi', 5, '2026-11-05 14:55+07'),
  ('Kartika Putri', '251401043', 'kartika10@students.usu.ac.id', 3, 'ditolak', null, '2026-12-02 10:05+07'),
  ('Kartika Putri', '251401044', 'kartika10@students.usu.ac.id', 4, 'terverifikasi', 4, '2026-09-16 17:11+07'),
  ('Lukman Hakim', '251401046', 'lukman11@students.usu.ac.id', 3, 'terverifikasi', 4, '2026-11-05 19:54+07'),
  ('Maya Sinaga', '251401051', 'maya12@students.usu.ac.id', 5, 'terverifikasi', null, '2026-12-04 14:25+07'),
  ('Maya Sinaga', '251401047', 'maya12@students.usu.ac.id', 1, 'terverifikasi', 3, '2026-10-03 11:28+07'),
  ('Nanda Pratama', '251401050', 'nanda13@students.usu.ac.id', 1, 'terverifikasi', 3, '2026-10-18 09:23+07'),
  ('Oki Siregar', '251401053', 'oki14@students.usu.ac.id', 1, 'menunggu_verifikasi', null, '2026-12-02 18:16+07'),
  ('Oki Siregar', '251401057', 'oki14@students.usu.ac.id', 5, 'ditolak', null, '2026-11-16 09:07+07'),
  ('Putri Handayani', '251401059', 'putri15@students.usu.ac.id', 4, 'terverifikasi', 4, '2026-09-24 13:47+07'),
  ('Rizky Ramadhan', '251401062', 'rizky16@students.usu.ac.id', 4, 'menunggu_verifikasi', null, '2026-10-17 08:13+07'),
  ('Sari Nasution', '251401064', 'sari17@students.usu.ac.id', 3, 'menunggu_verifikasi', null, '2026-09-25 16:19+07'),
  ('Sari Nasution', '251401063', 'sari17@students.usu.ac.id', 2, 'ditolak', null, '2026-09-23 12:33+07'),
  ('Tono Simanjuntak', '251401066', 'tono18@students.usu.ac.id', 2, 'terverifikasi', 5, '2026-11-21 11:39+07'),
  ('Umar Lubis', '251401069', 'umar19@students.usu.ac.id', 2, 'menunggu_verifikasi', null, '2026-10-07 16:31+07'),
  ('Vina Marpaung', '251401071', 'vina20@students.usu.ac.id', 1, 'ditolak', null, '2026-11-16 12:12+07'),
  ('Wahyu Hidayat', '251401078', 'wahyu21@students.usu.ac.id', 5, 'terverifikasi', null, '2026-11-12 09:14+07'),
  ('Wahyu Hidayat', '251401076', 'wahyu21@students.usu.ac.id', 3, 'terverifikasi', 4, '2026-10-16 17:57+07'),
  ('Yosef Tambunan', '251401077', 'yosef22@students.usu.ac.id', 1, 'ditolak', null, '2026-11-26 18:05+07'),
  ('Yosef Tambunan', '251401080', 'yosef22@students.usu.ac.id', 4, 'menunggu_verifikasi', null, '2026-09-13 20:45+07'),
  ('Zahra Batubara', '251401083', 'zahra23@students.usu.ac.id', 4, 'menunggu_verifikasi', null, '2026-12-03 09:51+07')
on conflict (nim, event_id) do nothing;

-- 5. Akun admin pertama.
--    a) Supabase > Authentication > Users > Add user > Create new user
--       (isi email dan password, centang "Auto Confirm User").
--    b) Ganti EMAIL_ADMIN di bawah dengan email itu, hapus "--", lalu Run.
-- insert into public.admins (user_id)
--   select id from auth.users where email = 'EMAIL_ADMIN';
