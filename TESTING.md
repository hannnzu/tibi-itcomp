# Catatan Pengujian Website Pendampingan Pengobatan TB

Dokumen ini mencatat pengujian yang dijalankan untuk MVP demo.

## Hasil verifikasi lokal — 19 Desember 2026

- `npm run lint` — lulus tanpa error.
- `npm run typecheck` — lulus tanpa error.
- `npm run test:risk` — lulus untuk skenario rendah, sedang, tinggi, tanda
  bahaya, dan batas skor 100.
- `npm run build` — lulus; route `/` dan `/icon.svg` ter-prerender sebagai
  konten statis.
- Smoke test server produksi lokal — halaman utama, favicon, dan gambar OG
  mengembalikan HTTP 200; konten website serta statistik 1,09 juta dan 85,5%
  ditemukan pada HTML.
- Pemindaian berkas — tidak ditemukan `.env`, secret, atau sisa konsep lama.
- Pemeriksaan visual dan klik interaktif pada lebar 360/768/1280 px belum
  dilakukan pada tanggal ini; lihat hasil QA visual 21 Desember 2026 di bawah.

## Hasil QA visual lokal — 21 Desember 2026

- Build produksi dan `npm run test:risk` lulus.
- Alur contoh **Risiko tinggi** menghasilkan skor 94/100 dan masuk antrean
  sebagai DEMO-01.
- Mode diskret menyamarkan istilah pada tampilan pasien.
- Tidak ada gulir horizontal pada lebar 768 dan 1280 px.
- Temuan: header pada lebar 360 px membungkus kurang rapi (tombol "Coba demo"
  turun baris dan menu "Cara kerja" terbelah).
- Screenshot landing/demo pada 360/768/1280 px, hasil risiko tinggi, dan
  antrean sudah diambil dari build lokal. Screenshot dan smoke test pada URL
  live tetap harus diulang setelah deploy, termasuk menyetel `metadataBase`.

## Pengujian logika risiko

Perintah:

```bash
npm run test:risk
```

Skenario yang diuji:

- Risiko rendah: dosis teratur, tanpa keluhan dan hambatan.
- Risiko sedang: dosis belum diminum, satu dosis terlewat, keluhan ringan,
  stigma, dan dukungan melemah.
- Risiko tinggi: dosis terlewat berulang, sisa obat menipis, efek samping,
  dan merasa sudah sembuh.
- Tanda bahaya: mata/kulit menguning dan muntah berulang menghasilkan triase
  segera.
- Batas skor: kombinasi faktor maksimum dibatasi pada 100.

## Checklist fungsional manual

- [ ] Landing page terbuka dan semua tautan navigasi menuju bagian yang benar.
- [ ] Contoh risiko rendah, sedang, tinggi, dan tanda bahaya mengisi formulir.
- [ ] Check-in berisiko masuk atau memperbarui antrean PMO/petugas.
- [ ] Hasil menampilkan skor, level, faktor penyebab, dan rekomendasi.
- [ ] Tanda bahaya menampilkan peringatan penilaian segera.
- [ ] Filter antrean semua/terbuka/selesai bekerja.
- [ ] Detail tugas menampilkan ringkasan dan alasan prioritas.
- [ ] Catatan tindak lanjut dapat disimpan.
- [ ] Tugas tidak dapat diselesaikan tanpa catatan tindakan.
- [ ] Tugas selesai berpindah ke riwayat closed-loop.
- [ ] Tugas selesai dapat dibuka kembali.
- [ ] Mode diskret menyamarkan istilah TB, OAT, dan PMO pada tampilan pasien.
- [ ] Reset mengembalikan data contoh awal.
- [ ] Data demo tetap ada setelah halaman dimuat ulang.
- [ ] Label data contoh dan disclaimer terlihat.
- [ ] Tautan sumber Kemenkes terbuka.

## Checklist responsif dan aksesibilitas

- [ ] Lebar 360 px: tidak ada gulir horizontal, formulir satu kolom.
- [ ] Lebar 768 px: navigasi dan kartu tetap terbaca.
- [ ] Lebar 1280 px: demo dua kolom dan antrean terbaca jelas.
- [ ] Semua input memiliki label.
- [ ] Fokus keyboard terlihat.
- [ ] Target sentuh utama minimal sekitar 44 px.
- [ ] Kontras teks utama memadai.
- [ ] Gerakan menghormati `prefers-reduced-motion`.

## Perintah verifikasi

```bash
npm run lint
npm run typecheck
npm run test:risk
npm run build
```

Smoke test lokal dilakukan dengan menjalankan server produksi dan meminta
halaman utama melalui HTTP.
