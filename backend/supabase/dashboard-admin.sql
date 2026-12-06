
create or replace function public.admin_dashboard()
returns jsonb
language plpgsql
stable
security definer
set search_path = ''
as $$
declare
  hasil jsonb;
begin
  if not public.is_admin() then
    raise exception 'Hanya admin yang boleh membuka dashboard' using errcode = '42501';
  end if;

  select jsonb_build_object(

    -- Q1 + Q2 + Q3: overview
    'ringkasan', (
      select jsonb_build_object(
        'total_bulan_ini', count(*) filter (
          where date_trunc('month', p.created_at at time zone 'Asia/Jakarta')
              = date_trunc('month', now() at time zone 'Asia/Jakarta')),
        'total_pendaftaran', count(*),
        'mahasiswa_unik', count(distinct p.email),
        'rata_rating', round(avg(p.rating), 2),
        'jumlah_penilai', count(p.rating),
        'menunggu_verifikasi', count(*) filter (where p.status = 'menunggu_verifikasi')
      )
      from public.pendaftaran p
    ),

    -- Q4: tren 6 bulan terakhir
    'tren', (
      select coalesce(jsonb_agg(to_jsonb(t) order by t.bulan), '[]'::jsonb)
      from (
        select to_char(b.bulan, 'YYYY-MM') as bulan, count(p.id) as jumlah_pendaftaran
        from generate_series(
               date_trunc('month', now() at time zone 'Asia/Jakarta') - interval '5 months',
               date_trunc('month', now() at time zone 'Asia/Jakarta'),
               interval '1 month') as b(bulan)
        left join public.pendaftaran p
          on date_trunc('month', p.created_at at time zone 'Asia/Jakarta') = b.bulan
        group by b.bulan
      ) t
    ),

    -- Q5: pendaftaran per kategori event
    'kategori', (
      select coalesce(jsonb_agg(to_jsonb(t) order by t.jumlah_pendaftaran desc, t.kategori), '[]'::jsonb)
      from (
        select e.category as kategori, count(p.id) as jumlah_pendaftaran
        from public.events e
        left join public.pendaftaran p on p.event_id = e.id
        group by e.category
      ) t
    ),

    -- Q6: 5 event terpopuler
    'terpopuler', (
      select coalesce(jsonb_agg(to_jsonb(t) order by t.jumlah_pendaftar desc, t.title), '[]'::jsonb)
      from (
        select e.id, e.title, count(p.id) as jumlah_pendaftar, e.kuota,
               round(100.0 * count(p.id) / nullif(e.kuota, 0), 1) as persen_kuota
        from public.events e
        left join public.pendaftaran p on p.event_id = e.id
        group by e.id, e.title, e.kuota
        order by count(p.id) desc, e.title
        limit 5
      ) t
    ),

    -- Q7: event dengan rating tertinggi (minimal 2 penilai)
    'rating_event', (
      select coalesce(jsonb_agg(to_jsonb(t) order by t.rata_rating desc, t.jumlah_penilai desc), '[]'::jsonb)
      from (
        select e.title, round(avg(p.rating), 2) as rata_rating, count(p.rating) as jumlah_penilai
        from public.events e
        join public.pendaftaran p on p.event_id = e.id
        where p.rating is not null
        group by e.id, e.title
        having count(p.rating) >= 2
      ) t
    ),

    -- Q8: pendaftaran menunggu verifikasi lebih dari 2 hari (10 terlama)
    'menunggu', (
      select coalesce(jsonb_agg(to_jsonb(t) order by t.umur_hari desc, t.id), '[]'::jsonb)
      from (
        select p.id, p.nama, p.nim, e.title as event,
               (now() at time zone 'Asia/Jakarta')::date - (p.created_at at time zone 'Asia/Jakarta')::date as umur_hari
        from public.pendaftaran p
        join public.events e on e.id = p.event_id
        where p.status = 'menunggu_verifikasi'
          and p.created_at < now() - interval '2 days'
        order by p.created_at asc
        limit 10
      ) t
    ),

    -- Q9: komposisi status pendaftaran
    'status', (
      select coalesce(jsonb_agg(to_jsonb(t) order by t.jumlah desc, t.status), '[]'::jsonb)
      from (
        select p.status, count(*) as jumlah,
               round(100.0 * count(*) / sum(count(*)) over (), 1) as persen
        from public.pendaftaran p
        group by p.status
      ) t
    ),

    -- Q10: event mendatang dengan pendaftar kurang dari 20% kuota
    'event_sepi', (
      select coalesce(jsonb_agg(to_jsonb(t) order by t.persen_kuota, t.date), '[]'::jsonb)
      from (
        select e.id, e.title, e.date, e.kuota, count(p.id) as jumlah_pendaftar,
               round(100.0 * count(p.id) / e.kuota, 1) as persen_kuota
        from public.events e
        left join public.pendaftaran p on p.event_id = e.id
        where coalesce(e."dateEnd", e.date) >= (now() at time zone 'Asia/Jakarta')::date
          and e.kuota is not null
        group by e.id, e.title, e.date, e.kuota
        having count(p.id) < 0.2 * e.kuota
        order by count(p.id)::numeric / e.kuota, e.date
        limit 5
      ) t
    )

  ) into hasil;

  return hasil;
end;
$$;

revoke all on function public.admin_dashboard() from public, anon;
grant execute on function public.admin_dashboard() to authenticated;
