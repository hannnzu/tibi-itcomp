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
  days_until_control int not null check (days_until_control >= 0),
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

-- Baris pasien demo yang dipakai formulir check-in (patient_code DEMO-01).
-- Berlabel data contoh dan tidak terhubung ke akun mana pun sampai tim
-- menghubungkannya ke akun pasien demo (lihat README bagian Supabase).
insert into public.patients (patient_code, patient_label, treatment_label, is_demo)
values ('DEMO-01', 'Pasien Demo (data contoh)', 'Check-in dari formulir demo', true)
on conflict (patient_code) do nothing;
