# Tibi — Website Pendampingan Pengobatan TB

> **Ketahui pasien kesulitan sebelum ia hilang kontak.**

Pasien melaporkan dosis, keluhan, dan hambatan. Tibi menghitung seberapa mendesak bantuan yang dibutuhkan, menjelaskan alasannya, lalu meneruskannya ke pendamping dan petugas sampai tindakannya tercatat.

**[Coba demo](https://tibi-itcomp.vercel.app/)** · IT Competition 2026, Web Development · Subtema Perkembangan Teknologi Kesehatan

> [!IMPORTANT]
> Ini demo lomba berisi **data contoh**, bukan alat diagnosis atau alat medis. Jangan memasukkan data pasien asli.

![Halaman pasien Tibi: laporan harian, angka kebutuhan bantuan beserta alasannya, dan mode privasi](docs/screenshot-pasien.png)

**Daftar isi:** [Masalah](#masalah) · [Cara kerja](#cara-kerja) · [Fitur](#fitur) · [Coba dalam 3 menit](#coba-dalam-3-menit) · [Perhitungan](#cara-angka-dihitung) · [Teknologi](#teknologi) · [Instalasi](#instalasi) · [Batasan](#batasan)

## Masalah

Pengobatan TB sensitif obat berlangsung sekitar enam bulan. Pasien bisa berhenti di tengah jalan karena merasa sudah sembuh, terganggu efek samping, takut stigma, atau terkendala biaya, dan petugas sering terlambat mengetahuinya.

| Data | Nilai |
|---|---|
| Porsi Indonesia dari kasus TB dunia, 2025 (peringkat kedua) | sekitar 10% |
| Insidensi per 100.000 penduduk, 2025 | 371 |
| Keberhasilan pengobatan, seluruh kasus (target 90%) | 85,5% |
| Keberhasilan pengobatan, TB sensitif obat | 83% |

Dua angka keberhasilan berasal dari kelompok pasien berbeda dan tidak boleh dipertukarkan. Sumber: [WHO Global TB Report 2026](https://www.who.int/publications/i/item/9789240126480), [Profil Kesehatan Indonesia 2024](https://kemkes.go.id/id/profil-kesehatan-indonesia-2024), dan Kemenkes Ditjen P2 (9 Mei 2025).

## Cara kerja

```mermaid
flowchart LR
    A[Pasien melapor] --> B[Angka kebutuhan bantuan + alasan]
    B -->|perlu bantuan| C[PMO / petugas]
    C --> D[Tindakan dicatat]
    D --> E[Selesai]
```

Pengingat minum obat sudah banyak tersedia. Fokus Tibi ada pada prioritas yang **alasannya bisa dibaca** dan tindak lanjut yang **tercatat**.

## Fitur

| Peran | Halaman | Yang bisa dilakukan |
|---|---|---|
| Pasien | `/pasien` | Lapor harian, lihat angka dan alasannya, capaian, kartu kontrol, mode privasi |
| PMO (Pengawas Minum Obat) | `/pmo` | Lihat pasien dampingan, catat bantuan, selesaikan atau buka kembali tugas |
| Petugas TB | `/petugas` | Lihat prioritas seluruh pasien contoh, saring, baca riwayat, tindak lanjuti |

- **Splash screen.** Logo dan ringkasan aplikasi tampil dengan animasi singkat sebelum landing page, dapat dilewati, dan tidak muncul lagi dalam sesi yang sama.
- **Pemilahan keluhan.** Tanda bahaya (misalnya sesak berat, batuk darah, mata atau kulit menguning) langsung diarahkan ke petugas atau fasilitas kesehatan. Tibi tidak pernah menyuruh mengubah atau menghentikan dosis.
- **Mode privasi.** Istilah TB, OAT, dan PMO di layar pasien diganti istilah netral.
- **Capaian dan kartu kontrol mandiri.** Rangkaian hari, lencana 1, 7, 30, 60, 100, dan 180 hari, serta kalender 28 hari, dirancang mendorong rutinitas melapor terutama bagi pasien anak dan remaja yang didampingi orang tua atau PMO. Tanpa papan peringkat dan tanpa perbandingan antar pasien. Ini catatan laporan pasien, bukan bukti obat diminum, dan laporan bertanda bahaya tidak dirayakan sebagai capaian melainkan diarahkan segera kepada PMO atau fasilitas kesehatan.
- **Status simpan yang jujur.** Jika penyimpanan gagal, layar memberi tahu dan menyediakan coba lagi.

## Coba dalam 3 menit

1. Buka `/login`. Akun contoh tiap peran tampil di halaman tersebut.
2. Masuk sebagai **Pasien**, pilih contoh **Perlu segera dibantu**, lalu kirim laporan.
3. Baca angka, alasan, dan panel capaian.
4. **Ganti Peran** ke **Petugas**, catat tindak lanjut, lalu tandai selesai.
5. **Ganti Peran** ke **PMO** untuk melihat pasien dampingan.

## Cara angka dihitung

Aturan berbobot di `lib/risk.ts`, bukan AI. Total poin dibatasi 100.

| Faktor | Poin |
|---|---|
| Dosis hari ini belum diminum / terlewat | 8 / 18 |
| Dosis terlewat 7 hari terakhir: 1, 2, 3 atau lebih | 6, 12, 20 |
| Jadwal dan sisa obat (hanya satu yang berlaku): kontrol terlewat; obat habis sebelum kontrol; obat tinggal 3 hari atau kurang; kontrol 2 hari lagi atau kurang | 16; 14; 8; 4 |
| Keluhan umum | 3 per keluhan, maksimal 9 |
| Tanda bahaya | 35 |
| Gangguan aktivitas: sedikit, cukup, sangat | 4, 10, 18 |
| Hambatan: lupa; dukungan melemah | 5; 8 |
| Hambatan: stigma; transportasi atau biaya | 10 masing-masing |
| Hambatan: efek samping; merasa sembuh | 12; 14 |

| Angka | Tingkat |
|---|---|
| 0–24 | Rendah |
| 25–54 | Sedang |
| 55–100 | Perlu segera dibantu |

Tanda bahaya selalu masuk tingkat **Perlu segera dibantu**. Tugas bantuan terbuka dibuat jika tingkatnya sedang atau perlu segera dibantu, pemilahan keluhannya bukan rutin, atau dosis hari ini belum diminum atau terlewat. Laporan tingkat rendah yang rutin dengan dosis sudah diminum tetap tercatat, tetapi langsung berstatus selesai dan tidak masuk daftar bantuan terbuka. Bobot ini rancangan awal dan **belum divalidasi tenaga kesehatan**.

## Teknologi

Next.js 16.5.3, React 19.3.1, TypeScript, Tailwind CSS 4, Lenis, dan Supabase (Auth, PostgreSQL, Row Level Security).

```text
app/          halaman: landing, login, pasien, pmo, petugas
components/   antarmuka
lib/          aturan angka, capaian, peran, akses data
scripts/      pengujian
supabase/     skema, kebijakan akses, data contoh
```

## Instalasi

Perlu Node.js 20+ dan npm.

```bash
git clone https://github.com/hannnzu/tibi-itcomp.git
cd tibi-itcomp
npm install
cp .env.example .env.local
npm run dev
```

Buka <http://localhost:3000>. Tanpa konfigurasi Supabase, data hanya tersimpan di perangkat.

<details>
<summary><strong>Menyiapkan Supabase</strong></summary>

1. Buat project di [supabase.com](https://supabase.com) (region Singapore).
2. Jalankan seluruh `supabase/schema.sql` di **SQL Editor**.
3. Di **Authentication > Users**, buat `pasien@tibi.demo`, `pmo@tibi.demo`, dan `petugas@tibi.demo` (centang auto-confirm).
4. Di tabel `profiles`, tambahkan satu baris per akun: `id` (UUID akun), `role` (`pasien`, `pmo`, `petugas`), dan `display_name`.
5. Jalankan `schema.sql` sekali lagi agar data contoh terhubung ke akun.
6. Isi `.env.local`, lalu jalankan ulang aplikasi:

```bash
NEXT_PUBLIC_SUPABASE_URL=<Project URL>
NEXT_PUBLIC_SUPABASE_ANON_KEY=<publishable/anon key>
```

Jangan memakai service role key di browser dan jangan commit `.env.local`. Untuk Vercel, isi kedua variabel di lingkungan **Production**, lalu deploy ulang. Uji pembatasan akses sesuai `TESTING.md`.

</details>

### Pengujian

```bash
npm run lint
npm run typecheck
npm run test:risk
npm run test:gamification
npm run build
```

## Batasan

- Pasien yang berhenti melapor sama sekali belum terdeteksi otomatis; deteksi dini Tibi bekerja dari laporan yang masuk, bukan dari ketiadaan laporan.
- Belum terhubung ke SITB, WhatsApp, atau fasilitas kesehatan; belum ada notifikasi otomatis.
- Akun contoh bersifat publik, jadi database hanya boleh berisi data contoh.
- Petugas dapat membaca semua pasien contoh; akses harus dipersempit sebelum dipakai nyata.
- Belum ada audit log lengkap, alur persetujuan pasien, atau kebijakan retensi data.
- Efek capaian terhadap kepatuhan belum diuji.

## Rencana pengembangan

Notifikasi dan integrasi program TB, validasi bobot bersama petugas, uji coba di puskesmas, kanal tanpa ponsel pintar, validasi efektivitas capaian anak dan remaja bersama tenaga kesehatan, serta perluasan ke TB resistan obat dan kontak serumah.

## Tim Kontrakan Depan Kos Putri

Politeknik Negeri Madiun: Ardhana Syah Hidayat (244311037), Riyan Zakaria Zulkarnain (244311058), Raihan Firdaus Alfaritsi (244311055).

<sub>Dibuat untuk IT Competition 2026. Statistik dan tautan sumber milik penerbit masing-masing.</sub>
