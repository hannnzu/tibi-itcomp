import DemoClient from "@/components/DemoClient";

const STATS = [
  {
    value: "1,09 juta",
    label: "estimasi kasus TB di Indonesia",
    source:
      "Dirujuk Kemenkes ke Global Tuberculosis Report 2024; Indonesia disebut peringkat kedua dunia.",
    href: "https://kemkes.go.id/id/menkes-dan-mendagri-tegaskan-komitmen-percepatan-eliminasi-tuberkulosis-tbc-dengan-dukungan-pemerintah-daerah",
  },
  {
    value: "125 ribu",
    label: "estimasi kematian akibat TB per tahun",
    source:
      "Angka yang dirujuk Kemenkes ke Global Tuberculosis Report 2024, bukan data tahun 2025.",
    href: "https://kemkes.go.id/id/menkes-dan-mendagri-tegaskan-komitmen-percepatan-eliminasi-tuberkulosis-tbc-dengan-dukungan-pemerintah-daerah",
  },
  {
    value: "85,5%",
    label: "keberhasilan pengobatan TB",
    source:
      "Profil Kesehatan Indonesia 2024; capaian ini masih berada di bawah target 90%.",
    href: "https://kemkes.go.id/id/profil-kesehatan-indonesia-2024",
  },
];

const JOURNEY = [
  {
    number: "01",
    title: "Pasien check-in",
    description:
      "Dosis, sisa OAT, jadwal kontrol, keluhan, dan hambatan dilaporkan dalam bahasa yang sederhana.",
  },
  {
    number: "02",
    title: "Sinyal risiko dijelaskan",
    description:
      "Aturan transparan mengubah laporan menjadi level risiko beserta faktor penyebabnya, bukan skor misterius.",
  },
  {
    number: "03",
    title: "Triase diarahkan",
    description:
      "Keluhan berat dan tanda bahaya diprioritaskan untuk segera menghubungi petugas atau fasilitas kesehatan.",
  },
  {
    number: "04",
    title: "Tindak lanjut ditutup",
    description:
      "PMO/petugas menerima antrean prioritas, mencatat tindakan, lalu menandai tugas selesai secara tercatat.",
  },
];

const USERS = [
  {
    title: "Pasien TB",
    description:
      "Melaporkan dosis dan hambatan tanpa harus menunggu jadwal kontrol, dengan mode diskret untuk mengurangi risiko stigma.",
  },
  {
    title: "PMO dan keluarga",
    description:
      "Melihat siapa yang membutuhkan perhatian lebih dulu dan mencatat bantuan yang sudah diberikan.",
  },
  {
    title: "Petugas TB",
    description:
      "Memprioritaskan pasien berisiko, menindaklanjuti efek samping, dan memastikan tidak ada laporan yang hilang tanpa penutup.",
  },
];

const EDUCATION = [
  {
    title: "Mengapa pengobatan harus tuntas?",
    description:
      "Gejala dapat membaik sebelum pengobatan selesai. Berhenti terlalu dini meningkatkan risiko kegagalan terapi, kekambuhan, penularan berlanjut, dan resistansi obat. Karena itu dosis perlu dilanjutkan sesuai arahan tenaga kesehatan sampai dinyatakan selesai.",
  },
  {
    title: "Bila efek samping muncul",
    description:
      "Catat keluhan dan tingkat gangguannya, lalu hubungi PMO, petugas TB, apoteker, atau fasilitas kesehatan. Jangan mengubah atau menghentikan dosis sendiri. Keluhan berat dan tanda bahaya perlu dinilai segera.",
  },
  {
    title: "Peran PMO",
    description:
      "Pengawas Minum Obat membantu mengingatkan, mengamati, memberi dukungan, dan menghubungkan pasien dengan petugas saat muncul hambatan. Dukungan yang konsisten sangat penting selama pengobatan berbulan-bulan.",
  },
  {
    title: "Privasi dan stigma",
    description:
      "Status kesehatan adalah informasi pribadi. Mode diskret website ini menyamarkan istilah TB, OAT, dan PMO pada tampilan pasien agar layar lebih aman bila terlihat orang lain.",
  },
];

export default function Home() {
  return (
    <>
      <header className="site-header">
        <a className="brand" href="#beranda" aria-label="Website Pendampingan Pengobatan TB, kembali ke beranda">
          <span className="brand-mark" aria-hidden="true">
            <span />
          </span>
          <span>
            <strong>Website Pendampingan Pengobatan TB</strong>
            <small>Deteksi risiko, tindak lanjuti, catat sampai selesai</small>
          </span>
        </a>
        <nav aria-label="Navigasi utama">
          <a href="#masalah">Masalah</a>
          <a href="#cara-kerja">Cara kerja</a>
          <a href="#demo">Demo</a>
          <a href="#edukasi">Edukasi</a>
          <a href="#sumber">Sumber</a>
        </nav>
        <a className="header-cta" href="#demo">
          Coba demo
        </a>
      </header>

      <main id="beranda">
        <section className="hero section-shell">
          <div className="hero-copy">
            <p className="eyebrow">Teknologi kesehatan untuk pengobatan yang tuntas</p>
            <h1>Jangan tunggu pasien hilang kontak untuk tahu ia sedang kesulitan.</h1>
            <p className="hero-lead">
              Website ini membantu pasien TB melaporkan dosis, efek samping, dan hambatan
              sejak dini. Sinyal risiko diterjemahkan menjadi antrean tindak lanjut
              PMO/petugas yang jelas, terprioritas, dan dapat ditutup secara tercatat.
            </p>
            <div className="hero-actions">
              <a className="primary-button" href="#demo">
                Masuk ke demo interaktif
              </a>
              <a className="secondary-link" href="#cara-kerja">
                Lihat cara kerjanya
              </a>
            </div>
            <ul className="hero-points" aria-label="Keunggulan utama">
              <li>Risiko transparan</li>
              <li>Triase efek samping</li>
              <li>Closed-loop PMO/petugas</li>
              <li>Mode diskret aman-stigma</li>
            </ul>
          </div>

          <div className="hero-visual" aria-label="Ilustrasi alur pendampingan pengobatan TB">
            <div className="journey-card journey-card-main">
              <span className="journey-label">Check-in hari ini</span>
              <strong>Dosis terlewat + mual mengganggu</strong>
              <p>Pasien merasa sudah sembuh dan mulai ragu melanjutkan pengobatan.</p>
              <div className="mini-meter" aria-hidden="true">
                <span />
              </div>
              <div className="journey-row">
                <span>Risiko tinggi</span>
                <strong>94/100</strong>
              </div>
            </div>
            <div className="journey-arrow" aria-hidden="true">
              ↓
            </div>
            <div className="journey-card journey-card-action">
              <span className="journey-label">Tugas PMO/petugas</span>
              <strong>Hubungi pasien hari ini</strong>
              <p>Gali hambatan, arahkan konsultasi efek samping, catat hasilnya.</p>
              <span className="closed-loop-badge">✓ Selesai tercatat</span>
            </div>
            <p className="visual-note">
              Ilustrasi alur dengan data contoh, bukan data pasien nyata.
            </p>
          </div>
        </section>

        <section id="masalah" className="section-shell problem-section">
          <div className="section-heading">
            <p className="eyebrow">Masalahnya bukan sekadar lupa</p>
            <h2>Pengobatan sekitar enam bulan membutuhkan pendampingan yang peka sinyal.</h2>
            <p>
              Pasien TB sensitif obat dapat berhenti atau hilang kontak ketika gejala
              membaik, efek samping muncul, stigma terasa, transportasi sulit, atau
              pengawasan PMO melemah. Pengingat saja tidak menjawab semua pemicu itu.
            </p>
          </div>

          <div className="stats-grid">
            {STATS.map((stat) => (
              <article key={stat.value} className="stat-card">
                <strong>{stat.value}</strong>
                <h3>{stat.label}</h3>
                <p>{stat.source}</p>
                <a href={stat.href} target="_blank" rel="noreferrer">
                  Baca sumber Kemenkes
                </a>
              </article>
            ))}
          </div>

          <div
            className="comparison-grid"
            aria-label="Perbandingan pengingat biasa dan produk ini"
          >
            <article className="comparison-card muted-card">
              <p className="eyebrow">Pengingat biasa</p>
              <h3>Mengingatkan, lalu berhenti di notifikasi</h3>
              <ul>
                <li>Tidak menggali alasan dosis terlewat</li>
                <li>Efek samping tidak terstruktur</li>
                <li>Petugas tidak tahu siapa harus diprioritaskan</li>
                <li>Tidak ada bukti tindak lanjut selesai</li>
              </ul>
            </article>
            <article className="comparison-card featured-card">
              <p className="eyebrow">Pendampingan pengobatan TB</p>
              <h3>Mendeteksi sinyal, lalu memastikan ada manusia yang menindaklanjuti</h3>
              <ul>
                <li>Skor risiko rule-based dengan alasan yang terbuka</li>
                <li>Triase keluhan dan tanda bahaya</li>
                <li>Antrean PMO/petugas berdasarkan prioritas</li>
                <li>Catatan tindakan sampai tugas ditutup</li>
                <li>Mode diskret untuk mengurangi risiko stigma</li>
              </ul>
            </article>
          </div>
        </section>

        <section id="cara-kerja" className="section-shell">
          <div className="section-heading centered-heading">
            <p className="eyebrow">Satu alur, tiga peran</p>
            <h2>Dari laporan pasien sampai tindak lanjut selesai</h2>
            <p>
              Teknologi tidak menggantikan pendamping manusia. Ia membantu manusia yang
              tepat bertindak lebih awal dan dengan informasi yang lebih jelas.
            </p>
          </div>

          <div className="journey-grid">
            {JOURNEY.map((step) => (
              <article key={step.number} className="journey-step">
                <span>{step.number}</span>
                <h3>{step.title}</h3>
                <p>{step.description}</p>
              </article>
            ))}
          </div>

          <div className="users-grid">
            {USERS.map((user) => (
              <article key={user.title} className="user-card">
                <h3>{user.title}</h3>
                <p>{user.description}</p>
              </article>
            ))}
          </div>
        </section>

        <section id="demo" className="demo-section">
          <div className="section-shell">
            <div className="section-heading demo-heading">
              <p className="eyebrow">Demo interaktif</p>
              <h2>Coba journey lengkapnya dalam satu halaman</h2>
              <p>
                Pilih contoh risiko tinggi, kirim check-in, lihat faktor penyebabnya, lalu
                buka antrean PMO/petugas untuk mencatat dan menyelesaikan tindak lanjut.
                Data tersimpan hanya di browser ini melalui localStorage.
              </p>
            </div>
            <DemoClient />
          </div>
        </section>

        <section id="edukasi" className="section-shell">
          <div className="section-heading">
            <p className="eyebrow">Edukasi singkat</p>
            <h2>Informasi yang membantu pasien bertahan sampai tuntas</h2>
          </div>
          <div className="education-grid">
            {EDUCATION.map((item) => (
              <article key={item.title} className="education-card">
                <h3>{item.title}</h3>
                <p>{item.description}</p>
              </article>
            ))}
          </div>

          <div className="safety-box" role="note">
            <strong>Batas keamanan website ini</strong>
            <p>
              Website ini adalah alat bantu pendampingan dan prioritas tindak lanjut,
              bukan alat diagnosis, bukan pengganti dokter/apoteker/petugas TB, dan tidak
              memberi instruksi mengubah atau menghentikan dosis. Skor risiko bukan
              prediksi klinis dan belum divalidasi sebagai alat medis. Keluhan berat atau
              tanda bahaya harus segera dinilai oleh fasilitas kesehatan.
            </p>
          </div>
        </section>

        <section id="sumber" className="section-shell sources-section">
          <div className="section-heading">
            <p className="eyebrow">Sumber dan kejujuran data</p>
            <h2>Angka diberi label, data demo tidak disamarkan sebagai data nyata</h2>
          </div>
          <div className="sources-grid">
            <article>
              <h3>Statistik TB Indonesia</h3>
              <p>
                Estimasi 1,09 juta kasus, 125 ribu kematian per tahun, dan posisi Indonesia
                sebagai negara dengan beban TB peringkat kedua dirujuk Kemenkes ke Global
                Tuberculosis Report 2024.
              </p>
              <a
                href="https://kemkes.go.id/id/menkes-dan-mendagri-tegaskan-komitmen-percepatan-eliminasi-tuberkulosis-tbc-dengan-dukungan-pemerintah-daerah"
                target="_blank"
                rel="noreferrer"
              >
                Sumber Kemenkes tentang eliminasi TBC
              </a>
            </article>
            <article>
              <h3>Keberhasilan pengobatan</h3>
              <p>
                Keberhasilan pengobatan sebesar 85,5% dirujuk dari Profil Kesehatan
                Indonesia 2024 dan dibandingkan dengan target 90%.
              </p>
              <a
                href="https://kemkes.go.id/id/profil-kesehatan-indonesia-2024"
                target="_blank"
                rel="noreferrer"
              >
                Profil Kesehatan Indonesia 2024
              </a>
            </article>
            <article>
              <h3>Data pada demo</h3>
              <p>
                Nama pasien, laporan check-in, skor, dan catatan tindak lanjut adalah data
                contoh yang dibuat untuk demonstrasi. Demo ini belum terhubung ke SITB,
                WhatsApp, database produksi, atau fasilitas kesehatan mana pun.
              </p>
            </article>
          </div>
        </section>
      </main>

      <footer className="site-footer">
        <div>
          <strong>Website Pendampingan Pengobatan TB</strong>
          <p>
            Website pendampingan pengobatan TB untuk IT Competition 2026, subtema
            Perkembangan Teknologi Kesehatan.
          </p>
        </div>
        <p>
          Informasi edukatif dan alat bantu tindak lanjut. Bukan diagnosis atau pengganti
          tenaga kesehatan.
        </p>
      </footer>
    </>
  );
}
