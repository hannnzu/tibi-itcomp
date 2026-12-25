# Tibi — Website Pendampingan Pengobatan TB

**Deteksi risiko. Tindak lanjuti. Catat sampai selesai.**

Tibi adalah website pendampingan pengobatan tuberkulosis (TB) untuk IT
Competition 2026 cabang Web Development, tema *Empowering Innovation Through
Technology*, subtema Perkembangan Teknologi Kesehatan.

Website ini membantu pasien TB melaporkan dosis, efek samping, dan hambatan
pengobatan sejak dini. Laporan tersebut diolah menjadi tingkat risiko putus
berobat yang transparan, lalu diubah menjadi antrean tindak lanjut
PMO/petugas yang dapat dicatat sampai selesai (*closed-loop*).

> **Status demo:** seluruh pasien dan laporan di dalam website adalah data
> contoh/dummy yang diberi label terbuka dan tersimpan di database demo
> Supabase. Demo belum terhubung ke SITB, WhatsApp, atau fasilitas
> kesehatan mana pun.

## Tim

**Kontrakan Depan Kos Putri** — Politeknik Negeri Madiun

1. Ardhana Syah Hidayat (244311037)
2. Riyan Zakaria Zulkarnain (244311058)
3. Raihan Firdaus Alfaritsi (244311055)

## Masalah

Pasien TB sensitif obat menjalani pengobatan harian selama sekitar enam bulan.
Sebagian pasien berhenti atau hilang kontak sebelum pengobatan tuntas,
terutama ketika:

- gejala membaik sehingga pasien merasa sudah sembuh;
- efek samping muncul tanpa jalur konsultasi yang cepat;
- stigma membuat pasien enggan kontrol atau mengambil obat;
- transportasi dan biaya menghambat kesinambungan pengobatan;
- dukungan PMO/keluarga melemah;
- petugas baru mengetahui risiko setelah pasien tidak datang.

Aplikasi pengingat minum obat dan dashboard PMO sudah ada. Karena itu,
Produk ini tidak menjadikan pengingat sebagai kebaruan utama. Diferensiasinya
adalah:

1. **Deteksi dini risiko putus berobat yang transparan** — skor rule-based
   disertai faktor penyebab dan poin masing-masing faktor.
2. **Triase efek samping terstruktur** — keluhan, tingkat gangguan, dan tanda
   bahaya dibedakan dengan arahan keselamatan yang jelas.
3. **Antrean tindak lanjut closed-loop** — laporan berisiko menjadi tugas
   PMO/petugas, tindakan dicatat, dan tugas ditandai selesai.
4. **Mode diskret aman-stigma** — istilah TB, OAT, dan PMO disamarkan pada
   tampilan pasien menjadi istilah pengobatan yang lebih netral.

## Fitur utama

### Landing page

- Penjelasan masalah putus berobat TB.
- Statistik Indonesia dengan label tahun dan sumber.
- Perbandingan pengingat biasa dan pendekatan produk ini.
- Cara kerja empat langkah.
- Target pengguna: pasien, PMO/keluarga, dan petugas TB.
- Edukasi pengobatan tuntas, efek samping, peran PMO, privasi, dan stigma.
- Disclaimer serta batas keamanan yang terlihat jelas.

### Check-in pasien

Pasien dapat melaporkan:

- status dosis hari ini: sudah, belum, atau terlewat;
- jumlah dosis terlewat dalam tujuh hari terakhir;
- sisa OAT dalam hari;
- jadwal kontrol berikutnya, termasuk kontrol yang terlewat;
- keluhan/efek samping;
- tanda bahaya;
- tingkat gangguan keluhan;
- hambatan: lupa, efek samping, stigma, transportasi/biaya, merasa sembuh,
  dan dukungan yang melemah.

Tersedia contoh cepat risiko rendah, sedang, tinggi, dan tanda bahaya untuk
keperluan demonstrasi kepada juri.

### Mesin risiko transparan

Logika risiko berada di `lib/risk.ts` dan menggunakan aturan berbobot yang
dapat dijelaskan:

| Skor | Level |
|---:|---|
| 0–24 | Rendah |
| 25–54 | Sedang |
| 55–100 | Tinggi |

Contoh faktor yang dinilai:

- dosis hari ini belum diminum atau terlewat;
- pola dosis terlewat dalam tujuh hari;
- sisa obat yang dapat habis sebelum kontrol;
- jadwal kontrol yang terlewat;
- keluhan dan tingkat gangguannya;
- tanda bahaya;
- hambatan psikososial dan akses yang dilaporkan pasien.

Setiap hasil menampilkan daftar faktor, poin, dan penjelasan. Skor ini adalah
alat bantu prioritas tindak lanjut manusia, **bukan AI, bukan diagnosis, dan
bukan prediksi klinis**. Bobot aturan adalah rancangan awal untuk demo dan
belum divalidasi sebagai alat medis.

### Triase efek samping

- Keluhan umum dicatat dan diteruskan sebagai bahan tindak lanjut.
- Keluhan yang cukup/sangat mengganggu menaikkan prioritas.
- Tanda bahaya seperti sesak berat, batuk darah, mata/kulit menguning,
  muntah berulang, penglihatan berubah, ruam berat, atau pingsan diarahkan
  untuk segera menghubungi petugas/fasilitas kesehatan.
- Website tidak memberi instruksi mengubah atau menghentikan dosis.

### Halaman PMO dan petugas

Kedua halaman memakai logika antrean yang sama, tetapi cakupan dan
fungsinya dibedakan sesuai peran:

- **PMO (`/pmo`)** hanya melihat pasien dampingannya: ringkasan pasien
  dampingan (kode, label, fase pengobatan, status tugas terakhir),
  kepatuhan dari laporan terakhir, pengingat peran PMO, lalu tugas pasien
  dampingan saja. PMO mencatat bantuan yang diberikan dan menandai
  bantuan selesai. Bila ada tanda bahaya, halaman mengarahkan PMO segera
  menghubungi petugas TB atau fasilitas kesehatan.
- **Petugas (`/petugas`)** melihat prioritas seluruh wilayah: ringkasan
  tugas baru, risiko tinggi terbuka, eskalasi tanda bahaya, dan tugas
  selesai. Antrean terurut skor risiko dan dapat disaring berdasarkan
  status, level risiko, dan tanda bahaya. Tugas bertanda bahaya diberi
  penanda eskalasi yang jelas, lengkap dengan detail laporan, alasan
  prioritas, rekomendasi tindakan, dan riwayat closed-loop.
- Keduanya dapat mencatat tindak lanjut, menandai tugas selesai atau
  membukanya kembali, dan riwayat laporan, catatan tindakan, serta
  penyelesaian ditampilkan sebagai lingkar tindak lanjut.
- Check-in baru yang berisiko masuk atau memperbarui antrean.
- Seluruh data (pasien contoh, check-in, tugas, riwayat tindak lanjut)
  dibaca dan ditulis ke database Supabase saat masuk dengan akun demo.
  `localStorage` hanya cadangan bila database tidak terhubung, dengan
  penanda yang jelas di layar.
- Tombol atur ulang hanya mengatur ulang tampilan lokal; data database
  tidak diubah. Seed awal dapat dijalankan ulang dari `supabase/schema.sql`.

### Mode diskret

Toggle mode diskret menyamarkan istilah TB, OAT, dan PMO pada tampilan pasien
menjadi istilah seperti “pengobatan harian”, “obat harian”, dan “pendamping”
tanpa mengubah data atau fungsi check-in.

## Alur demo yang disarankan

1. Buka halaman utama dan jelaskan masalah serta diferensiasi dari pengingat
   biasa.
2. Buka `/login`. Setiap kartu peran menampilkan email dan kata sandi akun
   demonya ("Login dengan Akun Demo ini"). Klik **Masuk sebagai Pasien**
   untuk masuk sungguhan memakai akun demo pasien.
3. Klik contoh **Risiko tinggi**.
4. Kirim check-in.
5. Tunjukkan skor, faktor penyebab, dan rekomendasi tindak lanjut.
6. Klik **Ganti Peran**, masuk sebagai **Petugas**, lalu saring antrean
   wilayah berdasarkan risiko atau tanda bahaya dan pilih **Pasien Demo /
   Anda**.
7. Isi catatan tindak lanjut, lalu tandai tugas selesai dan tunjukkan
   riwayat closed-loop.
8. Klik **Ganti Peran**, masuk sebagai **PMO**, dan tunjukkan ringkasan
   pasien dampingan serta catatan bantuan.
9. Aktifkan mode diskret untuk menunjukkan perlindungan dari stigma.
10. Keluar akun dari header peran bila ingin berganti peran atau mengulang presentasi.

## Teknologi

- Next.js App Router
- React
- TypeScript
- CSS responsif tanpa library UI tambahan
- `localStorage` untuk persistensi data demo
- Siap di-deploy ke Vercel free tier atau hosting Node.js sejenis

Halaman `/login` menampilkan akun demo tiap peran beserta kata sandinya
secara terbuka untuk juri: `pasien@tibi.demo`, `pmo@tibi.demo`, dan
`petugas@tibi.demo`. Tombol masuk melakukan login sungguhan ke Supabase,
lalu halaman peran (`/pasien`, `/pmo`, `/petugas`) memeriksa peran profil
dan menolak sesi peran lain. Akun demo publik ini hanya boleh menyentuh
data contoh; akses tiap peran dibatasi Row Level Security. Publishable
key tetap hanya dari environment variable, tidak ada secret lain di repo.

## Instalasi dan menjalankan lokal

Prasyarat:

- Node.js 20 atau lebih baru
- npm

Clone repositori, lalu jalankan:

```bash
npm install
npm run dev
```

Buka <http://localhost:3000> di browser.

Perintah lain:

```bash
npm run lint
npm run typecheck
npm run test:risk
npm run build
npm run start
```

`npm run start` digunakan setelah `npm run build` untuk menjalankan versi
produksi secara lokal.

## Struktur proyek

```text
app/
  globals.css       Seluruh sistem visual dan layout responsif
  icon.svg          Favicon website pendampingan pengobatan TB
  layout.tsx        Metadata, Open Graph, dan kerangka halaman
  page.tsx          Landing page, edukasi, statistik, dan sumber
components/
  TbSupportDemo.tsx  Check-in, hasil risiko, mode diskret, dan antrean
lib/
  risk.ts           Label keluhan/hambatan dan mesin risiko transparan
  seed.ts           Data pasien contoh untuk antrean demo
  types.ts          Tipe data check-in, risiko, dan tugas
public/
  og.svg            Gambar pratinjau sosial
scripts/
  test-risk.mjs     Pengujian skenario logika risiko
TESTING.md          Catatan pengujian dan checklist QA
```

## Data dan sumber

### Data demo

Semua nama pasien, laporan, skor, dan catatan tindak lanjut adalah data contoh
yang dibuat untuk demonstrasi. Data check-in yang dimasukkan selama demo hanya
tersimpan di `localStorage` browser pengguna dan tidak dikirim ke server.

### Statistik

- Estimasi **1,09 juta kasus**, **125 ribu kematian per tahun**, dan Indonesia
  sebagai negara dengan beban TB peringkat kedua dirujuk Kemenkes ke
  *Global Tuberculosis Report 2024*:
  <https://kemkes.go.id/id/menkes-dan-mendagri-tegaskan-komitmen-percepatan-eliminasi-tuberkulosis-tbc-dengan-dukungan-pemerintah-daerah>
- Keberhasilan pengobatan **85,5%** (seluruh kasus TB) dengan target **90%**
  dirujuk dari *Profil Kesehatan Indonesia 2024*:
  <https://kemkes.go.id/id/profil-kesehatan-indonesia-2024>
- Angka tersebut berbeda kohort dengan keberhasilan pengobatan TB sensitif
  obat **83%** yang dirilis Kemenkes Ditjen P2 pada 9 Mei 2025. Kedua angka
  tidak boleh dipertukarkan tanpa menyebut kohortnya.

Angka 1,09 juta tidak disebut sebagai data tahun 2025.

## Disclaimer dan batas keamanan

Website ini adalah alat bantu pendampingan dan prioritas tindak lanjut. Website
ini:

- bukan alat diagnosis;
- bukan pengganti dokter, apoteker, PMO, atau petugas TB;
- tidak memberi instruksi mengubah atau menghentikan dosis;
- tidak mengklaim skor risiko sebagai prediksi klinis;
- belum divalidasi sebagai alat medis;
- belum terhubung ke SITB, WhatsApp, atau sistem fasilitas kesehatan.

Keluhan berat atau tanda bahaya harus segera dinilai oleh petugas atau
fasilitas kesehatan.

## Keterbatasan saat ini

- Tanpa konfigurasi Supabase, data hanya tersimpan di browser melalui
  `localStorage` dan tidak ada sinkronisasi antarperangkat.
- Integrasi Supabase (autentikasi per peran, database, RLS) sudah disiapkan
  di kode dan `supabase/schema.sql`, tetapi baru aktif sesudah tim membuat
  project Supabase sendiri dan mengisi environment variable. Lihat bagian
  Supabase di bawah.
- Belum ada notifikasi WhatsApp atau pengingat otomatis.
- Bobot risiko masih rancangan awal dan memerlukan validasi bersama tenaga
  kesehatan serta data program yang sah.
- Belum ada integrasi SITB, WhatsApp, peta fasilitas, atau jadwal kontrol
  resmi.
- Mode diskret menyamarkan istilah pada tampilan pasien, tetapi bukan
  pengganti keamanan akun dan perlindungan data produksi.

## Potensi pengembangan

1. Backend dan database dengan autentikasi berbasis peran.
2. Enkripsi, audit log, persetujuan pasien, dan kebijakan retensi data.
3. Notifikasi WhatsApp untuk pasien tanpa aplikasi khusus.
4. Integrasi resmi dengan SITB dan sistem fasilitas kesehatan.
5. Validasi serta kalibrasi model risiko bersama petugas TB dan peneliti.
6. Dukungan pasien pindah fasilitas, TB anak melalui pengasuh, kontak
   serumah, dan terapi pencegahan.
7. Mode luring dan antarmuka yang lebih ringan untuk perangkat serta jaringan
   terbatas.
8. Dashboard program agregat yang menjaga privasi pasien.

## Supabase (sumber data utama, setup sekitar 10 menit)

Database Supabase adalah sumber data utama demo: pasien contoh, check-in,
tugas tindak lanjut, dan riwayat closed-loop (`followup_events`) semuanya
di sana. Tanpa konfigurasi ini aplikasi tetap berjalan sebagai demo data
lokal cadangan dengan penanda di layar. Bila koneksi atau hak akses gagal,
demo otomatis kembali ke data lokal cadangan.

1. Buat project baru di https://supabase.com (New project, region Singapore).
   Simpan kata sandi database di pengelola kata sandi, bukan di repo.
2. Buka **SQL Editor > New query**, tempel seluruh isi
   `supabase/schema.sql`, klik **Run**. Skema ini membuat tabel `profiles`,
   `patients`, `checkins`, `followup_tasks`, `followup_events`,
   mengaktifkan Row Level Security, dan men-seed lima pasien demo
   (`DEMO-01` sampai `DEMO-05`) beserta check-in, tugas, dan riwayat awal.
   Berkas aman dijalankan ulang.
3. Buka **Authentication > Users > Add user** dan buat tiga akun demo
   (centang auto-confirm): pasien, PMO, dan petugas. Akun auth tidak
   di-seed dari SQL karena kata sandi tidak boleh masuk repo.
4. Buka **Table Editor > profiles**, tambahkan satu baris per akun:
   `id` diisi UUID akun dari menu Authentication, `role` diisi `pasien`,
   `pmo`, atau `petugas`, `display_name` diisi nama tampilan.
5. Jalankan ulang `supabase/schema.sql` sekali lagi sesudah akun demo dan
   profilnya dibuat, agar seed menghubungkan `DEMO-01` ke akun pasien dan
   menetapkan PMO serta petugas pendamping untuk kelima pasien demo.

6. Buka **Project Settings > API**, salin **Project URL** dan
   **anon public key**. Service role key tidak boleh masuk kode browser
   atau repo.
7. Salin `.env.example` menjadi `.env.local`, isi kedua nilai itu, lalu
   jalankan ulang `npm run dev`. Buka `/login` dan masuk memakai akun demo
   peran yang ingin didemokan.
8. Untuk produksi, isi variabel yang sama di Vercel pada
   **Project Settings > Environment Variables**, lalu deploy ulang.
9. Uji RLS dengan dua akun berbeda (checklist di `TESTING.md`): pasien A
   tidak boleh membaca check-in pasien B, PMO tidak boleh membaca pasien
   di luar dampingannya. Bila uji gagal dan tidak beres dalam setengah
   hari, kosongkan environment variable dan kembali ke mode
   `localStorage` untuk lomba.

Catatan keamanan: akun demo dan kata sandinya ditampilkan terbuka di
halaman login untuk juri, jadi project ini hanya boleh berisi data contoh.
Kebijakan petugas saat ini membaca semua pasien demi demo lomba. Persempit
per wilayah tugas sebelum data nyata dipakai, ganti seluruh kata sandi,
dan jangan pernah memasukkan data medis pribadi ke project demo.

## Deploy

Proyek ini siap di-deploy sebagai aplikasi Next.js standar. Contoh langkah
umum di Vercel:

1. Push source code ke repositori publik GitHub/GitLab.
2. Impor repositori ke Vercel.
3. Gunakan framework preset **Next.js**.
4. Build command: `npm run build`.
5. Tidak ada environment variable yang wajib diisi untuk demo
   `localStorage`. Untuk mode Supabase, isi variabel pada bagian Supabase
   di atas.
6. Setelah deploy, buka URL live dalam mode incognito dan uji alur check-in
   sampai penyelesaian tugas.

Sesuai guidebook IT Competition 2026, source code yang dikumpulkan harus sama
dengan website yang dipresentasikan dan **tidak diubah setelah waktu
pengumpulan berakhir**. Karena itu, lakukan feature freeze, pengujian akhir,
dan pembekuan versi repositori sebelum pengumpulan.

## Lisensi dan atribusi

Kode demo ini dibuat untuk keperluan IT Competition 2026. Statistik dan tautan
sumber tetap merupakan milik penerbit masing-masing dan dicantumkan sebagai
referensi.
