-- Tibi: skema database Supabase + Row Level Security.
-- Cara pakai: dashboard Supabase > SQL Editor > New query > tempel seluruh
-- berkas ini > Run. Aman dijalankan ulang (idempotent sebisa mungkin).
--
-- Prinsip akses:
-- - pasien hanya melihat dan membuat data miliknya sendiri
-- - PMO hanya pasien dampingannya
-- - petugas melihat semua pasien (untuk demo lomba; persempit per wilayah
--   tugas sebelum data nyata dipakai)
-- Tanpa kebijakan yang cocok, RLS menolak akses.

create extension if not exists pgcrypto;

do $$
begin
  if not exists (select 1 from pg_type where typname = 'user_role') then
    create type public.user_role as enum ('pasien', 'pmo', 'petugas');
  end if;
  if not exists (select 1 from pg_type where typname = 'task_status') then
    create type public.task_status as enum ('baru', 'ditindaklanjuti', 'selesai');
  end if;
end
$$;

create table if not exists public.profiles (
  id uuid primary key references auth.users (id) on delete cascade,
  role public.user_role not null,
  display_name text not null,
  created_at timestamptz not null default now()
);

create table if not exists public.patients (
  id uuid primary key default gen_random_uuid(),
  profile_id uuid references public.profiles (id) on delete set null,
  patient_code text not null unique,
  patient_label text not null,
  treatment_label text not null,
  assigned_pmo_id uuid references public.profiles (id) on delete set null,
  assigned_officer_id uuid references public.profiles (id) on delete set null,
  is_demo boolean not null default false,
  created_at timestamptz not null default now()
);

create table if not exists public.checkins (
  id uuid primary key default gen_random_uuid(),
  patient_id uuid not null references public.patients (id) on delete cascade,
  dose_status text not null check (dose_status in ('sudah', 'belum', 'terlewat')),
  missed_doses_last_7_days int not null default 0 check (missed_doses_last_7_days >= 0),
  medicine_days_left int not null check (medicine_days_left >= 0),
  days_until_control int not null check (days_until_control between -30 and 60),
  symptoms text[] not null default '{}',
  disturbance_level int not null check (disturbance_level between 0 and 3),
  barriers text[] not null default '{}',
  risk_score int not null check (risk_score between 0 and 100),
  risk_level text not null check (risk_level in ('rendah', 'sedang', 'tinggi')),
  triage_level text not null check (triage_level in ('rutin', 'perlu-tindak-lanjut', 'segera')),
  risk_factors jsonb not null default '[]'::jsonb,
  danger_symptoms text[] not null default '{}',
  needs_follow_up boolean not null default false,
  recommended_action text not null default '',
  patient_message text not null default '',
  summary text not null,
  created_at timestamptz not null default now()
);

-- Migrasi rentang kontrol untuk database yang sudah hidup: nilai negatif
-- berarti jadwal kontrol sudah terlewat. Blok ini idempoten dan tidak
-- mengasumsikan nama constraint lama; ia membaca katalog pg_constraint.
do $$
declare
  old_constraint text;
begin
  for old_constraint in
    select con.conname
    from pg_constraint con
    join pg_class rel on rel.oid = con.conrelid
    join pg_namespace nsp on nsp.oid = rel.relnamespace
    where nsp.nspname = 'public'
      and rel.relname = 'checkins'
      and con.contype = 'c'
      and pg_get_constraintdef(con.oid) ilike '%days_until_control%'
      and con.conname <> 'checkins_days_until_control_range'
  loop
    execute format(
      'alter table public.checkins drop constraint %I',
      old_constraint
    );
  end loop;

  if not exists (
    select 1
    from pg_constraint con
    join pg_class rel on rel.oid = con.conrelid
    join pg_namespace nsp on nsp.oid = rel.relnamespace
    where nsp.nspname = 'public'
      and rel.relname = 'checkins'
      and con.conname = 'checkins_days_until_control_range'
  ) then
    alter table public.checkins
      add constraint checkins_days_until_control_range
      check (days_until_control between -30 and 60);
  end if;
end
$$;

create table if not exists public.followup_tasks (
  id uuid primary key default gen_random_uuid(),
  patient_id uuid not null references public.patients (id) on delete cascade,
  checkin_id uuid references public.checkins (id) on delete set null,
  status public.task_status not null default 'baru',
  followup_note text not null default '',
  completed_at timestamptz,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create index if not exists patients_profile_id_idx on public.patients (profile_id);
create index if not exists patients_assigned_pmo_id_idx on public.patients (assigned_pmo_id);
create index if not exists checkins_patient_created_idx on public.checkins (patient_id, created_at desc);
create index if not exists followup_tasks_status_created_idx on public.followup_tasks (status, created_at desc);
create index if not exists followup_tasks_patient_idx on public.followup_tasks (patient_id);

-- Peran pengguna yang sedang masuk. security definer agar membaca profiles
-- tidak memicu rekursi kebijakan RLS pada tabel profiles itu sendiri.
create or replace function public.current_app_role()
returns public.user_role
language sql
stable
security definer
set search_path = public
as $$
  select role from public.profiles where id = auth.uid()
$$;

alter table public.profiles enable row level security;
alter table public.patients enable row level security;
alter table public.checkins enable row level security;
alter table public.followup_tasks enable row level security;

-- Hapus kebijakan lama dengan nama sama agar berkas aman dijalankan ulang.
drop policy if exists "baca profil sendiri atau petugas" on public.profiles;
drop policy if exists "baca pasien sesuai peran" on public.patients;
drop policy if exists "petugas membuat pasien" on public.patients;
drop policy if exists "petugas memperbarui pasien" on public.patients;
drop policy if exists "buat checkin sesuai peran" on public.checkins;
drop policy if exists "baca checkin sesuai peran" on public.checkins;
drop policy if exists "buat tugas sesuai peran" on public.followup_tasks;
drop policy if exists "baca tugas sesuai peran" on public.followup_tasks;
drop policy if exists "perbarui tugas sesuai peran" on public.followup_tasks;

-- profiles: diri sendiri; petugas boleh membaca semua profil untuk
-- menetapkan PMO dan petugas pendamping.
create policy "baca profil sendiri atau petugas" on public.profiles
  for select using (
    id = auth.uid() or public.current_app_role() = 'petugas'
  );

-- patients: pasien dirinya, PMO dampingannya, petugas semuanya (demo).
create policy "baca pasien sesuai peran" on public.patients
  for select using (
    profile_id = auth.uid()
    or assigned_pmo_id = auth.uid()
    or public.current_app_role() = 'petugas'
  );
create policy "petugas membuat pasien" on public.patients
  for insert with check (public.current_app_role() = 'petugas');
create policy "petugas memperbarui pasien" on public.patients
  for update using (public.current_app_role() = 'petugas')
  with check (public.current_app_role() = 'petugas');

-- checkins: pasien membuat untuk dirinya; PMO/petugas membuat untuk
-- pasien dampingan/wilayahnya (termasuk baris demo DEMO-01 saat demo juri).
create policy "buat checkin sesuai peran" on public.checkins
  for insert with check (
    patient_id in (
      select id from public.patients
      where profile_id = auth.uid()
         or assigned_pmo_id = auth.uid()
         or public.current_app_role() = 'petugas'
    )
  );
create policy "baca checkin sesuai peran" on public.checkins
  for select using (
    patient_id in (
      select id from public.patients
      where profile_id = auth.uid()
         or assigned_pmo_id = auth.uid()
         or public.current_app_role() = 'petugas'
    )
  );

-- followup_tasks: dibuat bersama check-in oleh peran yang sama;
-- dibaca pasien pemilik, PMO dampingan, dan petugas;
-- diperbarui (catatan, selesai, buka kembali) oleh PMO dan petugas.
create policy "buat tugas sesuai peran" on public.followup_tasks
  for insert with check (
    patient_id in (
      select id from public.patients
      where profile_id = auth.uid()
         or assigned_pmo_id = auth.uid()
         or public.current_app_role() = 'petugas'
    )
  );
create policy "baca tugas sesuai peran" on public.followup_tasks
  for select using (
    patient_id in (
      select id from public.patients
      where profile_id = auth.uid()
         or assigned_pmo_id = auth.uid()
         or public.current_app_role() = 'petugas'
    )
  );
create policy "perbarui tugas sesuai peran" on public.followup_tasks
  for update using (
    patient_id in (
      select id from public.patients
      where assigned_pmo_id = auth.uid()
         or public.current_app_role() = 'petugas'
    )
  )
  with check (
    patient_id in (
      select id from public.patients
      where assigned_pmo_id = auth.uid()
         or public.current_app_role() = 'petugas'
    )
  );

-- Riwayat closed-loop permanen: setiap catatan dan perubahan status tugas
-- menulis satu baris event. RLS mengikuti akses tugas induknya.
create table if not exists public.followup_events (
  id uuid primary key default gen_random_uuid(),
  task_id uuid not null references public.followup_tasks (id) on delete cascade,
  actor_id uuid references public.profiles (id) on delete set null,
  event_type text not null check (event_type in ('dibuat', 'catatan', 'selesai', 'dibuka-kembali')),
  note text not null default '',
  created_at timestamptz not null default now()
);
create index if not exists followup_events_task_created_idx
  on public.followup_events (task_id, created_at);
alter table public.followup_events enable row level security;
drop policy if exists "baca riwayat sesuai tugas" on public.followup_events;
drop policy if exists "tulis riwayat sesuai tugas" on public.followup_events;
create policy "baca riwayat sesuai tugas" on public.followup_events
  for select using (
    task_id in (
      select t.id from public.followup_tasks t
      join public.patients p on p.id = t.patient_id
      where p.profile_id = auth.uid()
         or p.assigned_pmo_id = auth.uid()
         or public.current_app_role() = 'petugas'
    )
  );
create policy "tulis riwayat sesuai tugas" on public.followup_events
  for insert with check (
    actor_id = auth.uid()
    and task_id in (
      select t.id from public.followup_tasks t
      join public.patients p on p.id = t.patient_id
      where p.profile_id = auth.uid()
         or p.assigned_pmo_id = auth.uid()
         or public.current_app_role() = 'petugas'
    )
  );

-- Seed data demo: lima pasien contoh berlabel is_demo, fase dan risiko
-- beragam termasuk satu tanda bahaya (DEMO-04). Idempoten: UUID tetap dan
-- on conflict do nothing/update, aman dijalankan ulang. Penugasan PMO dan
-- petugas diambil dari akun demo bila akunnya sudah dibuat; DEMO-01 juga
-- dihubungkan ke akun pasien demo. Jalankan ulang berkas ini sesudah akun
-- demo dibuat agar penugasannya terisi.

insert into public.patients (patient_code, patient_label, treatment_label, is_demo, profile_id, assigned_pmo_id, assigned_officer_id)
values ('DEMO-01', 'Pasien Demo (data contoh)', 'Bulan ke-3 pengobatan', true, (select id from auth.users where email = 'pasien@tibi.demo'),
  (select id from auth.users where email = 'pmo@tibi.demo'),
  (select id from auth.users where email = 'petugas@tibi.demo'))
on conflict (patient_code) do update set
  patient_label = excluded.patient_label,
  treatment_label = excluded.treatment_label,
  is_demo = true,
  profile_id = coalesce(excluded.profile_id, public.patients.profile_id),
  assigned_pmo_id = coalesce(excluded.assigned_pmo_id, public.patients.assigned_pmo_id),
  assigned_officer_id = coalesce(excluded.assigned_officer_id, public.patients.assigned_officer_id);
insert into public.patients (patient_code, patient_label, treatment_label, is_demo, profile_id, assigned_pmo_id, assigned_officer_id)
values ('DEMO-02', 'Pasien B (data contoh)', 'Bulan ke-2 pengobatan', true, null,
  (select id from auth.users where email = 'pmo@tibi.demo'),
  (select id from auth.users where email = 'petugas@tibi.demo'))
on conflict (patient_code) do update set
  patient_label = excluded.patient_label,
  treatment_label = excluded.treatment_label,
  is_demo = true,
  profile_id = coalesce(excluded.profile_id, public.patients.profile_id),
  assigned_pmo_id = coalesce(excluded.assigned_pmo_id, public.patients.assigned_pmo_id),
  assigned_officer_id = coalesce(excluded.assigned_officer_id, public.patients.assigned_officer_id);
insert into public.patients (patient_code, patient_label, treatment_label, is_demo, profile_id, assigned_pmo_id, assigned_officer_id)
values ('DEMO-03', 'Pasien C (data contoh)', 'Bulan ke-5 pengobatan', true, null,
  (select id from auth.users where email = 'pmo@tibi.demo'),
  (select id from auth.users where email = 'petugas@tibi.demo'))
on conflict (patient_code) do update set
  patient_label = excluded.patient_label,
  treatment_label = excluded.treatment_label,
  is_demo = true,
  profile_id = coalesce(excluded.profile_id, public.patients.profile_id),
  assigned_pmo_id = coalesce(excluded.assigned_pmo_id, public.patients.assigned_pmo_id),
  assigned_officer_id = coalesce(excluded.assigned_officer_id, public.patients.assigned_officer_id);
insert into public.patients (patient_code, patient_label, treatment_label, is_demo, profile_id, assigned_pmo_id, assigned_officer_id)
values ('DEMO-04', 'Pasien D (data contoh)', 'Bulan ke-1 pengobatan', true, null,
  (select id from auth.users where email = 'pmo@tibi.demo'),
  (select id from auth.users where email = 'petugas@tibi.demo'))
on conflict (patient_code) do update set
  patient_label = excluded.patient_label,
  treatment_label = excluded.treatment_label,
  is_demo = true,
  profile_id = coalesce(excluded.profile_id, public.patients.profile_id),
  assigned_pmo_id = coalesce(excluded.assigned_pmo_id, public.patients.assigned_pmo_id),
  assigned_officer_id = coalesce(excluded.assigned_officer_id, public.patients.assigned_officer_id);
insert into public.patients (patient_code, patient_label, treatment_label, is_demo, profile_id, assigned_pmo_id, assigned_officer_id)
values ('DEMO-05', 'Pasien E (data contoh)', 'Bulan ke-4 pengobatan', true, null,
  (select id from auth.users where email = 'pmo@tibi.demo'),
  (select id from auth.users where email = 'petugas@tibi.demo'))
on conflict (patient_code) do update set
  patient_label = excluded.patient_label,
  treatment_label = excluded.treatment_label,
  is_demo = true,
  profile_id = coalesce(excluded.profile_id, public.patients.profile_id),
  assigned_pmo_id = coalesce(excluded.assigned_pmo_id, public.patients.assigned_pmo_id),
  assigned_officer_id = coalesce(excluded.assigned_officer_id, public.patients.assigned_officer_id);
insert into public.checkins (id, patient_id, dose_status, missed_doses_last_7_days, medicine_days_left, days_until_control, symptoms, disturbance_level, barriers, risk_score, risk_level, triage_level, risk_factors, danger_symptoms, needs_follow_up, recommended_action, patient_message, summary, created_at)
select 'd0000000-0000-4000-8000-000000000001', p.id, 'terlewat', 3, 2, 5, array['mual','nyeri-sendi']::text[], 2, array['efek-samping','merasa-sembuh']::text[], 94, 'tinggi', 'perlu-tindak-lanjut', '[{"id": "missed-last-7-days", "label": "3 dosis terlewat dalam 7 hari terakhir", "points": 20, "explanation": "Pola dosis terlewat dalam sepekan menunjukkan risiko putus berobat yang sedang terbentuk."}, {"id": "dose-missed-today", "label": "Dosis hari ini terlewat", "points": 18, "explanation": "Dosis terlewat adalah sinyal langsung bahwa pendampingan perlu diperkuat."}, {"id": "medicine-gap", "label": "Sisa obat dapat habis sebelum jadwal kontrol", "points": 14, "explanation": "Sisa obat sekitar 2 hari, sedangkan kontrol masih 5 hari lagi."}, {"id": "barrier-merasa-sembuh", "label": "Merasa sudah sembuh", "points": 14, "explanation": "Gejala dapat membaik sebelum pengobatan selesai, sehingga pasien merasa tidak perlu melanjutkan terapi."}, {"id": "barrier-efek-samping", "label": "Efek samping mengganggu", "points": 12, "explanation": "Efek samping tanpa jalur konsultasi yang cepat adalah pemicu penting pasien berhenti diam-diam."}, {"id": "disturbance", "label": "Keluhan cukup mengganggu aktivitas", "points": 10, "explanation": "Semakin besar gangguan yang dirasakan, semakin besar peluang pasien menghentikan pengobatan tanpa berkonsultasi."}, {"id": "side-effects", "label": "Keluhan dilaporkan: Mual, Nyeri sendi", "points": 6, "explanation": "Keluhan perlu dicatat dan diteruskan agar pasien mendapat arahan yang tepat, bukan berhenti sendiri."}]'::jsonb, '{}'::text[], true, 'Pendamping/petugas perlu menghubungi pasien hari ini, menggali hambatan utama, dan mencatat hasil tindak lanjutnya.', 'Terima kasih sudah jujur bercerita. Ada beberapa hambatan yang perlu dibantu segera agar pengobatan Anda tidak terputus.', 'Dosis hari ini terlewat; 3 dosis terlewat dalam 7 hari; sisa obat 2 hari; kontrol 5 hari lagi; keluhan: Mual, Nyeri sendi; hambatan: Efek samping mengganggu, Merasa sudah sembuh.', now() - interval '5 hours'
from public.patients p where p.patient_code = 'DEMO-01'
on conflict (id) do nothing;
insert into public.followup_tasks (id, patient_id, checkin_id, status, followup_note, completed_at, created_at, updated_at)
select 'd1000000-0000-4000-8000-000000000001', p.id, 'd0000000-0000-4000-8000-000000000001', 'baru'::public.task_status, '', null, now() - interval '5 hours', now() - interval '5 hours'
from public.patients p where p.patient_code = 'DEMO-01'
on conflict (id) do nothing;
insert into public.followup_events (id, task_id, actor_id, event_type, note, created_at)
values ('d2000000-0000-4000-8000-000000000001', 'd1000000-0000-4000-8000-000000000001', (select id from auth.users where email = 'petugas@tibi.demo'), 'dibuat', 'Tugas dibuat dari laporan check-in pasien (data contoh).', now() - interval '5 hours')
on conflict (id) do nothing;
insert into public.checkins (id, patient_id, dose_status, missed_doses_last_7_days, medicine_days_left, days_until_control, symptoms, disturbance_level, barriers, risk_score, risk_level, triage_level, risk_factors, danger_symptoms, needs_follow_up, recommended_action, patient_message, summary, created_at)
select 'd0000000-0000-4000-8000-000000000002', p.id, 'belum', 1, 6, 4, array['gatal-ringan']::text[], 1, array['stigma','dukungan-lemah']::text[], 39, 'sedang', 'perlu-tindak-lanjut', '[{"id": "barrier-stigma", "label": "Khawatir diketahui orang lain / stigma", "points": 10, "explanation": "Kekhawatiran stigma dapat membuat pasien menghindari kontrol atau pengambilan obat."}, {"id": "dose-not-taken-yet", "label": "Dosis hari ini belum diminum", "points": 8, "explanation": "Dosis yang belum diminum perlu diingatkan dan dipastikan pada hari yang sama."}, {"id": "barrier-dukungan-lemah", "label": "Dukungan keluarga/pendamping melemah", "points": 8, "explanation": "Dukungan pendamping yang melemah mengurangi pengawasan dan bantuan saat muncul hambatan."}, {"id": "missed-last-7-days", "label": "1 dosis terlewat dalam 7 hari terakhir", "points": 6, "explanation": "Pola dosis terlewat dalam sepekan menunjukkan risiko putus berobat yang sedang terbentuk."}, {"id": "disturbance", "label": "Keluhan sedikit mengganggu", "points": 4, "explanation": "Semakin besar gangguan yang dirasakan, semakin besar peluang pasien menghentikan pengobatan tanpa berkonsultasi."}, {"id": "side-effects", "label": "Keluhan dilaporkan: Gatal ringan", "points": 3, "explanation": "Keluhan perlu dicatat dan diteruskan agar pasien mendapat arahan yang tepat, bukan berhenti sendiri."}]'::jsonb, '{}'::text[], true, 'Pendamping/petugas perlu menindaklanjuti laporan ini dan memastikan pasien mendapat arahan yang tepat.', 'Terima kasih sudah check-in. Ada sinyal yang perlu diperhatikan bersama pendamping agar pengobatan tetap berjalan.', 'Dosis hari ini belum diminum; 1 dosis terlewat dalam 7 hari; sisa obat 6 hari; kontrol 4 hari lagi; keluhan: Gatal ringan; hambatan: Khawatir diketahui orang lain / stigma, Dukungan keluarga/pendamping melemah.', now() - interval '4 hours'
from public.patients p where p.patient_code = 'DEMO-02'
on conflict (id) do nothing;
insert into public.followup_tasks (id, patient_id, checkin_id, status, followup_note, completed_at, created_at, updated_at)
select 'd1000000-0000-4000-8000-000000000002', p.id, 'd0000000-0000-4000-8000-000000000002', 'baru'::public.task_status, '', null, now() - interval '4 hours', now() - interval '4 hours'
from public.patients p where p.patient_code = 'DEMO-02'
on conflict (id) do nothing;
insert into public.followup_events (id, task_id, actor_id, event_type, note, created_at)
values ('d2000000-0000-4000-8000-000000000002', 'd1000000-0000-4000-8000-000000000002', (select id from auth.users where email = 'petugas@tibi.demo'), 'dibuat', 'Tugas dibuat dari laporan check-in pasien (data contoh).', now() - interval '4 hours')
on conflict (id) do nothing;
insert into public.checkins (id, patient_id, dose_status, missed_doses_last_7_days, medicine_days_left, days_until_control, symptoms, disturbance_level, barriers, risk_score, risk_level, triage_level, risk_factors, danger_symptoms, needs_follow_up, recommended_action, patient_message, summary, created_at)
select 'd0000000-0000-4000-8000-000000000003', p.id, 'sudah', 2, 1, 3, '{}'::text[], 0, array['transport-biaya']::text[], 36, 'sedang', 'rutin', '[{"id": "medicine-gap", "label": "Sisa obat dapat habis sebelum jadwal kontrol", "points": 14, "explanation": "Sisa obat sekitar 1 hari, sedangkan kontrol masih 3 hari lagi."}, {"id": "missed-last-7-days", "label": "2 dosis terlewat dalam 7 hari terakhir", "points": 12, "explanation": "Pola dosis terlewat dalam sepekan menunjukkan risiko putus berobat yang sedang terbentuk."}, {"id": "barrier-transport-biaya", "label": "Transportasi atau biaya", "points": 10, "explanation": "Hambatan perjalanan dan biaya dapat memutus kesinambungan kontrol serta persediaan obat."}]'::jsonb, '{}'::text[], true, 'Pendamping/petugas perlu menindaklanjuti laporan ini dan memastikan pasien mendapat arahan yang tepat.', 'Terima kasih sudah check-in. Ada sinyal yang perlu diperhatikan bersama pendamping agar pengobatan tetap berjalan.', 'Dosis hari ini sudah diminum; 2 dosis terlewat dalam 7 hari; sisa obat 1 hari; kontrol 3 hari lagi; tidak ada keluhan yang dilaporkan; hambatan: Transportasi atau biaya.', now() - interval '3 hours'
from public.patients p where p.patient_code = 'DEMO-03'
on conflict (id) do nothing;
insert into public.followup_tasks (id, patient_id, checkin_id, status, followup_note, completed_at, created_at, updated_at)
select 'd1000000-0000-4000-8000-000000000003', p.id, 'd0000000-0000-4000-8000-000000000003', 'ditindaklanjuti'::public.task_status, 'Sudah dihubungi. Pasien terkendala ongkos; pendamping sedang mengoordinasikan jadwal pengambilan obat dan kunjungan kontrol.', null, now() - interval '3 hours', now() - interval '3 hours'
from public.patients p where p.patient_code = 'DEMO-03'
on conflict (id) do nothing;
insert into public.followup_events (id, task_id, actor_id, event_type, note, created_at)
values ('d2000000-0000-4000-8000-000000000003', 'd1000000-0000-4000-8000-000000000003', (select id from auth.users where email = 'petugas@tibi.demo'), 'dibuat', 'Tugas dibuat dari laporan check-in pasien (data contoh).', now() - interval '3 hours')
on conflict (id) do nothing;
insert into public.followup_events (id, task_id, actor_id, event_type, note, created_at)
values ('d3000000-0000-4000-8000-000000000003', 'd1000000-0000-4000-8000-000000000003', (select id from auth.users where email = 'pmo@tibi.demo'), 'catatan', 'Sudah dihubungi. Pasien terkendala ongkos; pendamping sedang mengoordinasikan jadwal pengambilan obat dan kunjungan kontrol.', now() - interval '2 hours')
on conflict (id) do nothing;
insert into public.checkins (id, patient_id, dose_status, missed_doses_last_7_days, medicine_days_left, days_until_control, symptoms, disturbance_level, barriers, risk_score, risk_level, triage_level, risk_factors, danger_symptoms, needs_follow_up, recommended_action, patient_message, summary, created_at)
select 'd0000000-0000-4000-8000-000000000004', p.id, 'sudah', 0, 12, 10, array['mata-kulit-kuning']::text[], 2, array['efek-samping']::text[], 57, 'tinggi', 'segera', '[{"id": "danger-symptoms", "label": "Tanda bahaya: Mata atau kulit menguning", "points": 35, "explanation": "Keluhan ini memerlukan penilaian segera oleh petugas atau fasilitas kesehatan."}, {"id": "barrier-efek-samping", "label": "Efek samping mengganggu", "points": 12, "explanation": "Efek samping tanpa jalur konsultasi yang cepat adalah pemicu penting pasien berhenti diam-diam."}, {"id": "disturbance", "label": "Keluhan cukup mengganggu aktivitas", "points": 10, "explanation": "Semakin besar gangguan yang dirasakan, semakin besar peluang pasien menghentikan pengobatan tanpa berkonsultasi."}]'::jsonb, array['mata-kulit-kuning']::text[], true, 'Hubungi petugas pendamping atau fasilitas kesehatan sekarang juga. Jangan mengubah atau menghentikan dosis tanpa arahan tenaga kesehatan.', 'Keluhan yang Anda laporkan perlu dinilai segera. Silakan hubungi pendamping, petugas, atau fasilitas kesehatan terdekat sekarang.', 'Dosis hari ini sudah diminum; 0 dosis terlewat dalam 7 hari; sisa obat 12 hari; kontrol 10 hari lagi; keluhan: Mata atau kulit menguning; hambatan: Efek samping mengganggu.', now() - interval '26 hours'
from public.patients p where p.patient_code = 'DEMO-04'
on conflict (id) do nothing;
insert into public.followup_tasks (id, patient_id, checkin_id, status, followup_note, completed_at, created_at, updated_at)
select 'd1000000-0000-4000-8000-000000000004', p.id, 'd0000000-0000-4000-8000-000000000004', 'baru'::public.task_status, '', null, now() - interval '26 hours', now() - interval '26 hours'
from public.patients p where p.patient_code = 'DEMO-04'
on conflict (id) do nothing;
insert into public.followup_events (id, task_id, actor_id, event_type, note, created_at)
values ('d2000000-0000-4000-8000-000000000004', 'd1000000-0000-4000-8000-000000000004', (select id from auth.users where email = 'petugas@tibi.demo'), 'dibuat', 'Tugas dibuat dari laporan check-in pasien (data contoh).', now() - interval '26 hours')
on conflict (id) do nothing;
insert into public.checkins (id, patient_id, dose_status, missed_doses_last_7_days, medicine_days_left, days_until_control, symptoms, disturbance_level, barriers, risk_score, risk_level, triage_level, risk_factors, danger_symptoms, needs_follow_up, recommended_action, patient_message, summary, created_at)
select 'd0000000-0000-4000-8000-000000000005', p.id, 'belum', 1, 9, 7, '{}'::text[], 0, array['lupa']::text[], 19, 'rendah', 'rutin', '[{"id": "dose-not-taken-yet", "label": "Dosis hari ini belum diminum", "points": 8, "explanation": "Dosis yang belum diminum perlu diingatkan dan dipastikan pada hari yang sama."}, {"id": "missed-last-7-days", "label": "1 dosis terlewat dalam 7 hari terakhir", "points": 6, "explanation": "Pola dosis terlewat dalam sepekan menunjukkan risiko putus berobat yang sedang terbentuk."}, {"id": "barrier-lupa", "label": "Sering lupa", "points": 5, "explanation": "Kelupaan yang berulang dapat berubah menjadi dosis terlewat bila tidak ada pengingat dan pendampingan."}]'::jsonb, '{}'::text[], true, 'Lanjutkan pengobatan dan check-in berikutnya. Tetap hubungi pendamping/petugas bila muncul keluhan atau hambatan baru.', 'Terima kasih sudah check-in. Kondisi yang Anda laporkan tampak terkendali; tetap lanjutkan pengobatan sampai tuntas.', 'Dosis hari ini belum diminum; 1 dosis terlewat dalam 7 hari; sisa obat 9 hari; kontrol 7 hari lagi; tidak ada keluhan yang dilaporkan; hambatan: Sering lupa.', now() - interval '30 hours'
from public.patients p where p.patient_code = 'DEMO-05'
on conflict (id) do nothing;
insert into public.followup_tasks (id, patient_id, checkin_id, status, followup_note, completed_at, created_at, updated_at)
select 'd1000000-0000-4000-8000-000000000005', p.id, 'd0000000-0000-4000-8000-000000000005', 'selesai'::public.task_status, 'Pendamping sudah mengingatkan jadwal, keluarga sepakat bergantian mengawasi dosis pagi, dan pasien mengonfirmasi dosis berikutnya.', now() - interval '29 hours', now() - interval '30 hours', now() - interval '30 hours'
from public.patients p where p.patient_code = 'DEMO-05'
on conflict (id) do nothing;
insert into public.followup_events (id, task_id, actor_id, event_type, note, created_at)
values ('d2000000-0000-4000-8000-000000000005', 'd1000000-0000-4000-8000-000000000005', (select id from auth.users where email = 'petugas@tibi.demo'), 'dibuat', 'Tugas dibuat dari laporan check-in pasien (data contoh).', now() - interval '30 hours')
on conflict (id) do nothing;
insert into public.followup_events (id, task_id, actor_id, event_type, note, created_at)
values ('d3000000-0000-4000-8000-000000000005', 'd1000000-0000-4000-8000-000000000005', (select id from auth.users where email = 'pmo@tibi.demo'), 'selesai', 'Pendamping sudah mengingatkan jadwal, keluarga sepakat bergantian mengawasi dosis pagi, dan pasien mengonfirmasi dosis berikutnya.', now() - interval '29 hours')
on conflict (id) do nothing;
