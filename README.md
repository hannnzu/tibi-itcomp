# Tibi — Website Pendampingan Pengobatan TB

**Ketahui pasien kesulitan sebelum ia hilang kontak.**

Tibi adalah website pendampingan pengobatan tuberkulosis (TB) untuk IT
Competition 2026 cabang Web Development, tema *Empowering Innovation Through
Technology*, subtema Perkembangan Teknologi Kesehatan.

Website ini membantu pasien TB melaporkan dosis, efek samping, dan hambatan
pengobatan sejak dini. Laporan tersebut diolah menjadi angka kebutuhan bantuan yang transparan, lalu diubah menjadi daftar bantuan
PMO/petugas yang dicatat sampai bantuan selesai dan tercatat.

> **Status demo:** seluruh pasien dan laporan di dalam website adalah data
> contoh untuk lomba yang diberi label terbuka dan tersimpan di database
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

1. **Deteksi dini kesulitan pengobatan yang transparan** — angka kebutuhan bantuan dari aturan berbobot
   disertai faktor penyebab dan poin masing-masing faktor.
2. **Pemilahan keluhan terstruktur** — keluhan, tingkat gangguan, dan tanda
   bahaya dibedakan dengan arahan keselamatan yang jelas.
3. **Daftar bantuan yang tercatat sampai selesai** — laporan yang membutuhkan bantuan menjadi tugas
   PMO/petugas, tindakan dicatat, dan tugas ditandai selesai.
4. **Mode privasi aman-stigma** — istilah TB, OAT, dan PMO disamarkan pada
   tampilan pasien menjadi istilah pengobatan yang lebih netral.
5. **Capaian dan kartu kontrol mandiri** — rangkaian hari melapor, lencana
   tonggak, dan kalender kartu kontrol 28 hari dihitung dari laporan yang
   sudah tersimpan, dirancang mendorong rutinitas terutama pasien
   anak/remaja yang didampingi orang tua atau PMO. Tanpa papan peringkat
   dan tanpa poin yang dapat ditukar.

## Peran pengguna

| Peran | Halaman | Akses dan tugas |
|---|---|---|
| Pasien | `/pasien` | Mengisi laporan harian, melihat angka kebutuhan bantuan beserta alasannya, capaian rangkaian hari, lencana tonggak, kartu kontrol mandiri, dan mode privasi. Hanya data pasien itu sendiri. Segmen anak/remaja didampingi orang tua atau PMO. |
| PMO (Pengawas Minum Obat) | `/pmo` | Hanya melihat daftar bantuan pasien dampingannya, mencatat bantuan, menandai selesai atau membuka kembali, dan mengarahkan tanda bahaya segera ke petugas/fasilitas. |
| Petugas TB | `/petugas` | Melihat daftar prioritas pasien contoh wilayah, menyaring status/kebutuhan bantuan/tanda bahaya, membaca detail dan riwayat, mencatat tindakan, dan menyelesaikan tugas. |

Ketiga peran masuk melalui `/login` dengan akun contoh yang ditampilkan untuk juri. Akses dibatasi profil peran dan Row Level Security; sesi peran lain ditolak dari halaman yang tidak sesuai.

## Fitur utama

### Landing page

- Splash screen animasi logo dan ringkasan aplikasi sebelum landing page,
  dapat dilewati dan menghormati pengaturan kurangi gerakan.

- Penjelasan masalah putus berobat TB.
- Statistik Indonesia dengan label tahun dan sumber.
- Perbandingan pengingat biasa dan pendekatan produk ini.
- Cara kerja empat langkah.
- Target pengguna: pasien, PMO/keluarga, dan petugas TB.
- Edukasi pengobatan tuntas, efek samping, peran PMO, privasi, dan stigma.
- Disclaimer serta batas keamanan yang terlihat jelas.

### Laporan harian pasien

Pasien dapat melaporkan:

- status dosis hari ini: sudah, belum, atau terlewat;
- jumlah dosis terlewat dalam tujuh hari terakhir;
- sisa OAT dalam hari;
- jadwal kontrol berikutnya dalam rentang −30 sampai 60 hari (nilai negatif berarti kontrol terlewat);
- keluhan/efek samping;
- tanda bahaya;
- tingkat gangguan keluhan;
- hambatan: lupa, efek samping, stigma, transportasi/biaya, merasa sembuh,
  dan dukungan yang melemah.

Tersedia contoh cepat kebutuhan bantuan rendah, sedang, perlu segera dibantu, dan tanda bahaya untuk
keperluan demonstrasi kepada juri.

### Angka kebutuhan bantuan transparan

Logika angka kebutuhan bantuan berada di `lib/risk.ts` dan menggunakan aturan berbobot yang
dapat dijelaskan:

| Angka | Tingkat |
|---:|---|
| 0–24 | Kebutuhan bantuan rendah |
| 25–54 | Kebutuhan bantuan sedang |
| 55–100 | Perlu segera dibantu |

Contoh faktor yang dinilai:

- dosis hari ini belum diminum atau terlewat;
- pola dosis terlewat dalam tujuh hari;
- sisa obat yang dapat habis sebelum kontrol;
- jadwal kontrol yang terlewat;
- keluhan dan tingkat gangguannya;
- tanda bahaya;
- hambatan psikososial dan akses yang dilaporkan pasien.

Setiap hasil menampilkan daftar alasan, poin, dan penjelasan. Angka ini adalah
alat bantu prioritas tindak lanjut manusia, **bukan AI, bukan diagnosis, dan
bukan prediksi klinis**. Bobot aturan adalah rancangan awal untuk demo dan
belum divalidasi sebagai alat medis.

### Pemilahan keluhan

- Keluhan umum dicatat dan diteruskan sebagai bahan tindak lanjut.
- Keluhan yang cukup/sangat mengganggu menaikkan prioritas.
- Tanda bahaya seperti sesak berat, batuk darah, mata/kulit menguning,
  muntah berulang, penglihatan berubah, ruam berat, atau pingsan diarahkan
  untuk segera menghubungi petugas/fasilitas kesehatan.
- Website tidak memberi instruksi mengubah atau menghentikan dosis.

### Halaman PMO dan petugas

Kedua halaman memakai logika antrean yang sama, tetapi cakupan dan
fungsinya dibedakan sesuai peran:

- **PMO (Pengawas Minum Obat, `/pmo`)** hanya melihat pasien dampingannya: ringkasan pasien
  dampingan (kode, label, fase pengobatan, status tugas terakhir),
  kepatuhan dari laporan terakhir, pengingat peran PMO, lalu tugas pasien
  dampingan saja. PMO mencatat bantuan yang diberikan dan menandai
  bantuan selesai. Bila ada tanda bahaya, halaman mengarahkan PMO segera
  menghubungi petugas TB atau fasilitas kesehatan.
- **Petugas (`/petugas`)** melihat prioritas seluruh wilayah: ringkasan
  tugas baru, perlu segera dibantu yang belum selesai, tanda bahaya yang belum selesai, dan tugas
  selesai. Daftar terurut angka kebutuhan bantuan dan dapat disaring berdasarkan
  status, tingkat kebutuhan, dan tanda bahaya. Tugas bertanda bahaya diberi
  penanda yang jelas, lengkap dengan detail laporan, alasan
  prioritas, rekomendasi tindakan, dan riwayat bantuan.
- Keduanya dapat mencatat tindak lanjut, menandai tugas selesai atau
  membukanya kembali, dan riwayat laporan, catatan tindakan, serta
  penyelesaian ditampilkan sebagai riwayat bantuan.
- Laporan harian baru yang membutuhkan bantuan masuk ke daftar bantuan.
- Seluruh data (pasien contoh, laporan harian, tugas, riwayat bantuan)
  dibaca dan ditulis ke database Supabase saat masuk dengan akun contoh.
  Bila database tidak terhubung, laporan dinyatakan tersimpan di perangkat
  ini saja dan tidak masuk daftar bantuan bersama.
- Tombol Kembalikan Contoh Awal hanya mengatur ulang tampilan di perangkat ini; data database
  tidak diubah. Seed awal dapat dijalankan ulang dari `supabase/schema.sql`.

### Capaian dan kartu kontrol mandiri pasien

Panel capaian di halaman pasien menampilkan rangkaian hari berturut-turut
melapor dan dosis diminum, total hari dosis diminum, lencana tonggak
1, 7, 30, 60, 100, dan 180 hari, jarak ke tonggak berikutnya, serta
kalender kartu kontrol mandiri 28 hari. Capaian dihitung dari laporan
harian yang sudah tersimpan (`lib/gamification.ts`), tanpa tabel database
baru; satu hari Asia/Jakarta dihitung sekali walau laporan ganda, dan
rangkaian yang putus tidak menghapus lencana yang sudah diperoleh.

Kartu kontrol adalah catatan laporan pasien, bukan verifikasi pendamping
bahwa obat benar-benar diminum. Laporan tanda bahaya tidak dirayakan,
melainkan diarahkan segera menghubungi pendamping atau fasilitas
kesehatan. Mode privasi berlaku pada panel ini. Capaian dirancang
mendorong rutinitas membuka aplikasi dan melapor, tetapi belum terbukti
menaikkan kepatuhan pengobatan tanpa uji penerapan bersama tenaga
kesehatan.

### Mode privasi

Mode privasi menyamarkan istilah TB, OAT, dan PMO pada tampilan pasien
menjadi istilah seperti “pengobatan harian”, “obat harian”, dan “pendamping”
tanpa mengubah data atau fungsi laporan harian.

## Alur demo yang disarankan

1. Buka halaman utama dan jelaskan masalah serta diferensiasi dari pengingat
   biasa.
2. Buka `/login`. Setiap kartu peran menampilkan akun contohnya
   ("Akun contoh untuk masuk"). Klik **Masuk sebagai Pasien**
   untuk masuk sungguhan memakai akun contoh pasien.
3. Klik contoh **Perlu segera dibantu**.
4. Kirim laporan harian.
5. Tunjukkan angka kebutuhan bantuan, alasan, rekomendasi tindak lanjut,
   serta panel capaian dan kartu kontrol mandiri pasien.
6. Klik **Ganti Peran**, masuk sebagai **Petugas**, lalu saring daftar
   wilayah berdasarkan kebutuhan bantuan atau tanda bahaya.
7. Isi catatan tindak lanjut, lalu tandai tugas selesai dan tunjukkan
   riwayat bantuan.
8. Klik **Ganti Peran**, masuk sebagai **PMO**, dan tunjukkan ringkasan
   pasien dampingan serta catatan bantuan.
9. Aktifkan mode privasi untuk menunjukkan perlindungan dari stigma.
10. Keluar akun dari header peran bila ingin berganti peran atau mengulang presentasi.

## Arsitektur

```text
Landing + splash screen
        |
Login akun contoh per peran
        |
Pasien: laporan harian -> lib/risk.ts -> angka kebutuhan bantuan + alasan
        |                         |
        |                         +-> lib/gamification.ts -> capaian/kartu kontrol
        v
Supabase Auth + PostgreSQL + Row Level Security
profiles | patients | checkins | followup_tasks | followup_events
        |
PMO: pasien dampingan saja     Petugas: daftar prioritas wilayah
        |
Catatan tindakan -> status selesai -> riwayat bantuan tercatat
```

Pesan berhasil hanya tampil sesudah penyimpanan terbukti berhasil. Bila
penyimpanan bersama tidak terhubung atau gagal, layar menyatakan belum
tersimpan atau tersimpan di perangkat ini saja dan menyediakan coba lagi
tanpa membuat laporan ganda.

## Teknologi

- Next.js 16.5.3 App Router
- React 19.3.1
- TypeScript 5
- ESLint 9 dan konfigurasi Next.js
- Tailwind CSS 4.3.5 dengan token warna peran gaya shadcn (base Slate):
  pasien mint, PMO oranye, petugas periwinkle
- Plus Jakarta Sans
- Lenis 1.3.32 untuk lazy-scroll halus (nonaktif pada `prefers-reduced-motion`)
- Supabase JavaScript client 2.121, Supabase Auth, database PostgreSQL, Row Level Security) sebagai sumber
  data utama; bila tidak terhubung, aplikasi menyatakan laporan tersimpan
  di perangkat ini saja
- Siap di-deploy ke Vercel free tier atau hosting Node.js sejenis

Halaman `/login` menampilkan akun contoh tiap peran beserta kata sandinya
secara terbuka untuk juri: `pasien@tibi.demo`, `pmo@tibi.demo`, dan
`petugas@tibi.demo`. Tombol masuk melakukan login sungguhan ke Supabase,
lalu halaman peran (`/pasien`, `/pmo`, `/petugas`) memeriksa peran profil
dan menolak sesi peran lain. Akun contoh publik ini hanya boleh menyentuh
data contoh; akses tiap peran dibatasi Row Level Security. Publishable
key tetap hanya dari environment variable, tidak ada secret lain di repo.

## Instalasi dan menjalankan lokal

Prasyarat:

- Node.js 20 atau lebih baru
- npm

Clone repositori, lalu jalankan:

```bash
npm install
cp .env.example .env.local
```

Isi `.env.local` dari dashboard Supabase (Project Settings > API), sesudah
menjalankan `supabase/schema.sql` dan membuat akun contoh seperti pada bagian
Supabase di bawah:

```bash
NEXT_PUBLIC_SUPABASE_URL=<Project URL Supabase>
NEXT_PUBLIC_SUPABASE_ANON_KEY=<publishable/anon key Supabase>
```

Jangan commit `.env.local` dan jangan memakai service role key di browser.
Tanpa kedua variabel itu aplikasi tetap berjalan dengan contoh di perangkat
ini saja. Kemudian jalankan:

```bash
npm run dev
```

Buka <http://localhost:3000> di browser.

Perintah lain:

```bash
npm run lint
npm run typecheck
npm run test:risk
npm run test:gamification
npm run build
npm run start
```

`npm run start` digunakan setelah `npm run build` untuk menjalankan versi
produksi secara lokal.

## Struktur proyek

```text
app/
  globals.css       Token warna peran dan sistem visual
  icon.svg          Favicon website pendampingan pengobatan TB
  layout.tsx        Metadata, Open Graph, dan kerangka halaman
  page.tsx          Landing page, edukasi, statistik, dan sumber
  login/            Pilih peran dan masuk akun contoh
  pasien/           Laporan harian, hasil kebutuhan bantuan, mode privasi
  pmo/              Daftar bantuan pasien dampingan PMO
  petugas/          Daftar prioritas wilayah petugas
components/
  LoginClient.tsx   Kartu peran dan masuk akun contoh
  RoleHeader.tsx    Header per peran
  GamificationPanel.tsx Panel capaian dan kartu kontrol pasien
  SmoothScroll.tsx  Lazy-scroll Lenis
  SplashScreen.tsx  Splash screen logo dan ringkasan aplikasi
  TbSupportDemo.tsx Laporan harian, hasil, mode privasi, daftar bantuan
lib/
  data/             Akses data Supabase dan cadangan lokal
  gamification.ts   Mesin capaian dan kartu kontrol mandiri
  risk.ts           Label keluhan/hambatan dan aturan angka kebutuhan bantuan
  roles.ts          Definisi peran dan warna peran
  seed.ts           Data pasien contoh untuk daftar bantuan
  supabase/         Klien Supabase dari environment variable
  types.ts          Tipe data laporan, kebutuhan bantuan, dan tugas
public/
  og.svg            Gambar pratinjau sosial
scripts/
  test-gamification.mjs Pengujian capaian dan kartu kontrol
  test-risk.mjs     Pengujian skenario logika risiko
supabase/
  schema.sql        Skema, Row Level Security, dan seed DEMO-01 sampai DEMO-05
TESTING.md          Catatan pengujian dan checklist QA
```

## Data dan sumber

### Data contoh

Semua nama pasien, laporan, angka, dan catatan tindak lanjut adalah data contoh
yang dibuat untuk demonstrasi. Saat masuk dengan akun contoh, laporan harian, tugas,
dan riwayat tindak lanjut tersimpan di database demo Supabase dan dibatasi
Row Level Security per peran; jangan pernah memasukkan data medis pribadi.
Bila database tidak terhubung, aplikasi berjalan dengan contoh di perangkat
ini dan menyatakannya di layar; laporan tidak masuk daftar bantuan bersama.

### Statistik

- Menurut *Global Tuberculosis Report 2026* WHO, Indonesia menyumbang
  sekitar **10% kasus TB dunia pada 2025**, peringkat kedua, dengan
  estimasi insidensi **371 per 100.000 penduduk** pada tahun data 2025.
  Laporan terbit November 2026; angka itu bukan angka tahun 2026:
  <https://www.who.int/publications/i/item/9789240126480>
- Keberhasilan pengobatan **85,5%** (seluruh kasus TB) dengan target **90%**
  dirujuk dari *Profil Kesehatan Indonesia 2024*:
  <https://kemkes.go.id/id/profil-kesehatan-indonesia-2024>
- Angka tersebut berbeda kohort dengan keberhasilan pengobatan TB sensitif
  obat **83%** yang dirilis Kemenkes Ditjen P2 pada 9 Mei 2025. Kedua angka
  tidak boleh dipertukarkan tanpa menyebut kohortnya.

## Disclaimer dan batas keamanan

Website ini adalah alat bantu pendampingan dan prioritas tindak lanjut. Website
ini:

- bukan alat diagnosis;
- bukan pengganti dokter, apoteker, PMO, atau petugas TB;
- tidak memberi instruksi mengubah atau menghentikan dosis;
- tidak mengklaim angka kebutuhan bantuan sebagai prediksi klinis;
- belum divalidasi sebagai alat medis;
- belum terhubung ke SITB, WhatsApp, atau sistem fasilitas kesehatan.

Keluhan berat atau tanda bahaya harus segera dinilai oleh petugas atau
fasilitas kesehatan.

## Keterbatasan saat ini

- Tanpa konfigurasi Supabase, data hanya tersimpan di perangkat ini dan
  tidak ada sinkronisasi antarperangkat. Database adalah sumber data
  utama; mode perangkat ini hanya cadangan berpenanda.
- Akun contoh ditampilkan terbuka di halaman login untuk juri, jadi project
  Supabase ini hanya boleh berisi data contoh, bukan data pasien nyata.
- Belum ada notifikasi WhatsApp atau pengingat otomatis.
- Bobot angka kebutuhan bantuan masih rancangan awal dan memerlukan validasi bersama tenaga
  kesehatan serta data program yang sah.
- Belum ada integrasi SITB, WhatsApp, peta fasilitas, atau jadwal kontrol
  resmi.
- Mode privasi menyamarkan istilah pada tampilan pasien, tetapi bukan
  pengganti keamanan akun dan perlindungan data produksi.
- Capaian dan kartu kontrol mandiri adalah catatan laporan pasien, bukan
  verifikasi minum obat, dan efektivitasnya mendorong kepatuhan belum
  diuji bersama tenaga kesehatan.

## Potensi pengembangan

1. Notifikasi dan integrasi program melalui WhatsApp atau kanal lain, serta
   pertukaran data dengan sistem pencatatan program TB yang berlaku, dengan
   persetujuan dan standar interoperabilitas Kementerian Kesehatan.
2. Segmen pasien lain: TB resistan obat, pasien TB anak melalui pengasuh,
   dan terapi pencegahan TB bagi kontak serumah.
3. Kanal akses rendah melalui WhatsApp atau pesan singkat bagi pasien tanpa
   ponsel pintar atau dengan keterbatasan literasi digital.
4. Kalibrasi aturan angka kebutuhan bantuan bersama petugas TB berdasarkan data penerapan
   nyata; angka tetap alat bantu prioritas, bukan keputusan klinis
   otomatis.
5. Uji coba terbatas bersama puskesmas, validasi pemilahan keluhan oleh tenaga
   kesehatan, dan pendampingan PMO.
6. Enkripsi, audit log, persetujuan pasien, dan kebijakan retensi data
   sebelum data nyata dipakai.

## Supabase (sumber data utama, setup sekitar 10 menit)

Database Supabase adalah sumber data utama: pasien contoh, laporan harian,
tugas tindak lanjut, dan riwayat bantuan (`followup_events`) semuanya
di sana. Tanpa konfigurasi ini aplikasi tetap berjalan dengan contoh di
perangkat ini dan menyatakannya di layar. Pesan berhasil hanya ditampilkan
sesudah penyimpanan bersama terbukti berhasil; bila gagal, layar menyatakan
belum tersimpan dan menyediakan Coba Simpan Lagi tanpa membuat laporan ganda.

1. Buat project baru di https://supabase.com (New project, region Singapore).
   Simpan kata sandi database di pengelola kata sandi, bukan di repo.
2. Buka **SQL Editor > New query**, tempel seluruh isi
   `supabase/schema.sql`, klik **Run**. Skema ini membuat tabel `profiles`,
   `patients`, `checkins`, `followup_tasks`, `followup_events`,
   mengaktifkan Row Level Security, dan men-seed lima pasien contoh
   (`DEMO-01` sampai `DEMO-05`) beserta laporan, tugas, dan riwayat awal.
   Rentang jadwal kontrol pada skema adalah −30 sampai 60 hari.
   Berkas aman dijalankan ulang.
3. Buka **Authentication > Users > Add user** dan buat tiga akun contoh
   (centang auto-confirm): pasien, PMO, dan petugas. Akun auth tidak
   di-seed dari SQL karena kata sandi tidak boleh masuk repo.
4. Buka **Table Editor > profiles**, tambahkan satu baris per akun:
   `id` diisi UUID akun dari menu Authentication, `role` diisi `pasien`,
   `pmo`, atau `petugas`, `display_name` diisi nama tampilan.
5. Jalankan ulang `supabase/schema.sql` sekali lagi sesudah akun contoh dan
   profilnya dibuat, agar seed menghubungkan `DEMO-01` ke akun pasien dan
   menetapkan PMO serta petugas pendamping untuk kelima pasien contoh.

6. Buka **Project Settings > API**, salin **Project URL** dan
   **anon public key**. Service role key tidak boleh masuk kode browser
   atau repo.
7. Salin `.env.example` menjadi `.env.local`, isi kedua nilai itu, lalu
   jalankan ulang `npm run dev`. Buka `/login` dan masuk memakai akun contoh
   peran yang ingin didemokan.
8. Untuk produksi, isi variabel yang sama di Vercel pada
   **Project Settings > Environment Variables**, lalu deploy ulang.
9. Uji RLS dengan dua akun berbeda (checklist di `TESTING.md`): pasien A
   tidak boleh membaca laporan pasien B, PMO tidak boleh membaca pasien
   di luar dampingannya.

Catatan keamanan: akun contoh dan kata sandinya ditampilkan terbuka di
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
5. Isi environment variable Supabase yang sama seperti `.env.local`
   (Project URL dan publishable/anon key) pada lingkungan **Production**
   agar demo live membaca database. Tanpa variabel itu aplikasi tetap jalan,
   tetapi hanya dengan contoh di perangkat pengunjung.
6. Setelah deploy, buka URL live dalam mode incognito dan uji alur laporan harian
   sampai penyelesaian tugas.

Sesuai guidebook IT Competition 2026, source code yang dikumpulkan harus sama
dengan website yang dipresentasikan dan **tidak diubah setelah waktu
pengumpulan berakhir**. Karena itu, lakukan feature freeze, pengujian akhir,
dan pembekuan versi repositori sebelum pengumpulan.

## Lisensi dan atribusi

Kode demo ini dibuat untuk keperluan IT Competition 2026. Statistik dan tautan
sumber tetap merupakan milik penerbit masing-masing dan dicantumkan sebagai
referensi.
