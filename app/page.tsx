import SplashScreen from "@/components/SplashScreen";
import TibiIcon from "@/components/TibiIcon";
import { ROLES, ROLE_STYLES } from "@/lib/roles";

const STATS = [
  {
    value: "1,09 juta",
    label: "perkiraan jumlah kasus TB di Indonesia",
    source: "Dirujuk Kemenkes ke Global Tuberculosis Report 2024. Indonesia disebut peringkat kedua dunia.",
    href: "https://kemkes.go.id/id/menkes-dan-mendagri-tegaskan-komitmen-percepatan-eliminasi-tuberkulosis-tbc-dengan-dukungan-pemerintah-daerah",
  },
  {
    value: "125 ribu",
    label: "perkiraan kematian akibat TB per tahun",
    source: "Angka yang dirujuk Kemenkes ke Global Tuberculosis Report 2024, bukan catatan tahun 2025.",
    href: "https://kemkes.go.id/id/menkes-dan-mendagri-tegaskan-komitmen-percepatan-eliminasi-tuberkulosis-tbc-dengan-dukungan-pemerintah-daerah",
  },
  {
    value: "85,5%",
    label: "keberhasilan pengobatan seluruh kasus TB",
    source: "Profil Kesehatan Indonesia 2024. Capaian ini masih di bawah target 90%.",
    href: "https://kemkes.go.id/id/profil-kesehatan-indonesia-2024",
  },
];

const STEPS = [
  ["Pasien mengisi laporan harian", "Dosis, sisa obat anti-TB (OAT), jadwal kontrol, keluhan, dan hambatan dilaporkan dengan bahasa sederhana."],
  ["Alasan kebutuhan bantuan ditampilkan", "Aturan yang jelas mengubah laporan menjadi tingkat kebutuhan bantuan beserta alasan-alasannya."],
  ["Keluhan penting tidak menunggu", "Tanda bahaya diarahkan untuk segera menghubungi petugas atau fasilitas kesehatan."],
  ["Bantuan dicatat sampai selesai", "PMO atau petugas menerima daftar pasien yang perlu dibantu lebih dulu, mencatat tindakan, lalu menandai tugas selesai."],
];

const USERS = [
  ["Pasien TB", "Melaporkan dosis dan hambatan tanpa menunggu jadwal kontrol. Mode privasi membantu mengurangi rasa khawatir diketahui orang lain."],
  ["PMO (Pengawas Minum Obat) dan keluarga", "Melihat siapa yang membutuhkan perhatian lebih dulu dan mencatat bantuan yang sudah diberikan."],
  ["Petugas TB", "Mendahulukan pasien yang paling membutuhkan bantuan dan memastikan setiap laporan ditindaklanjuti sampai selesai."],
];

const EDUCATION = [
  ["Mengapa pengobatan harus tuntas?", "Gejala dapat membaik sebelum pengobatan selesai. Berhenti terlalu dini dapat membuat pengobatan gagal, penyakit kambuh, penularan berlanjut, dan obat menjadi tidak mempan (resistansi obat)."],
  ["Bila keluhan setelah minum obat muncul", "Catat keluhan dan tingkat gangguannya, lalu hubungi PMO, petugas TB, apoteker, atau fasilitas kesehatan. Jangan mengubah atau menghentikan dosis sendiri."],
  ["Peran PMO", "PMO (Pengawas Minum Obat) membantu mengingatkan, mengamati, memberi dukungan, dan menghubungkan pasien dengan petugas saat muncul hambatan."],
  ["Privasi pasien", "Mode privasi menyembunyikan istilah TB, OAT, dan PMO pada tampilan pasien agar layar lebih aman bila terlihat orang lain."],
];

const NAV = [
  ["#masalah", "Masalah"],
  ["#cara-kerja", "Cara Kerja"],
  ["/login", "Coba Contohnya"],
  ["#edukasi", "Edukasi"],
  ["#sumber", "Sumber"],
];

function SectionHeading({ title, children }: { title: string; children?: React.ReactNode }) {
  return (
    <div className="max-w-2xl">
      <h2 className="text-[30px] font-bold leading-[1.2] tracking-[-0.02em] text-ink sm:text-[34px]">{title}</h2>
      {children ? <p className="mt-3 text-base text-ink-secondary">{children}</p> : null}
    </div>
  );
}

export default function Home() {
  return (
    <>
      <SplashScreen />
      <header className="sticky top-0 z-20 border-b border-border-subtle bg-surface">
        <div className="mx-auto flex h-16 max-w-[1200px] items-center justify-between gap-4 px-4 sm:px-6">
          <a href="#beranda" className="flex min-h-12 items-center gap-2.5" aria-label="Tibi, kembali ke beranda">
            <TibiIcon className="h-9 w-9 shrink-0" />
            <span className="leading-tight">
              <strong className="block text-lg font-bold text-ink">Tibi</strong>
              <small className="hidden text-xs text-ink-muted min-[420px]:block">Pendampingan Pengobatan TB</small>
            </span>
          </a>
          <nav aria-label="Navigasi utama" className="hidden items-center gap-1 lg:flex">
            {NAV.map(([href, label]) => (
              <a key={href} href={href} className="flex min-h-12 items-center rounded-control px-3 text-sm font-medium text-ink-secondary transition-colors duration-150 hover:bg-surface-subtle hover:text-ink">
                {label}
              </a>
            ))}
          </nav>
          <a href="/login" className="flex h-12 shrink-0 items-center rounded-control bg-accent px-4 text-sm font-semibold text-white transition-colors duration-150 hover:bg-accent-hover active:scale-[0.98] motion-reduce:transition-none">
            Coba Contohnya
          </a>
        </div>
      </header>

      <main id="beranda">
        <section className="mx-auto grid max-w-[1200px] gap-10 px-4 py-14 sm:px-6 lg:grid-cols-2 lg:items-center lg:py-20">
          <div>
            <h1 className="animate-rise max-w-[15ch] text-[40px] font-bold leading-[1.08] tracking-[-0.03em] text-ink sm:text-[56px]">
              Ketahui pasien kesulitan sebelum ia hilang kontak.
            </h1>
            <p className="animate-rise mt-6 max-w-[58ch] text-lg leading-relaxed text-ink-secondary" style={{ animationDelay: "90ms" }}>
              Tibi membantu pasien TB (tuberkulosis) melaporkan dosis obat, keluhan setelah minum obat, dan hambatan sejak dini.
              Laporan yang membutuhkan bantuan menjadi tugas bagi PMO (Pengawas Minum Obat) atau petugas dan dicatat sampai selesai.
            </p>
            <div className="animate-rise mt-8 flex flex-wrap gap-3" style={{ animationDelay: "180ms" }}>
              <a href="/login" className="flex h-12 items-center rounded-control bg-accent px-5 font-semibold text-white transition-colors duration-150 hover:bg-accent-hover active:scale-[0.98] motion-reduce:transition-none">
                Pilih Peran Contoh
              </a>
              <a href="#cara-kerja" className="flex h-12 items-center rounded-control border border-border-strong bg-surface px-5 font-semibold text-ink transition-colors duration-150 hover:bg-surface-subtle">
                Lihat Cara Kerja
              </a>
            </div>
            <ul className="mt-7 flex flex-wrap gap-2 text-sm text-ink-secondary" aria-label="Fitur utama">
              {["Alasan bantuan jelas", "Keluhan penting didahulukan", "Bantuan tercatat sampai selesai", "Mode privasi"].map((item) => (
                <li key={item} className="rounded-full border border-border-subtle bg-surface px-3 py-1.5">{item}</li>
              ))}
            </ul>
          </div>

          <div className="animate-rise rounded-panel border border-border-subtle bg-surface p-6 shadow-[0_18px_40px_-24px_rgb(15_23_42/0.35)] transition duration-300 hover:-translate-y-1 motion-reduce:transition-none motion-reduce:hover:translate-y-0" style={{ animationDelay: "140ms" }} aria-label="Contoh alur pendampingan">
            <p className="text-sm font-semibold text-ink-secondary">Contoh laporan harian</p>
            <p className="mt-2 text-xl font-semibold text-ink">Dosis terlewat dan mual mengganggu</p>
            <p className="mt-1 text-sm text-ink-secondary">Pasien merasa sudah sembuh dan mulai ragu melanjutkan pengobatan.</p>
            <div className="mt-5 flex items-center justify-between border-t border-border-subtle pt-4">
              <span className="rounded-full bg-error-bg px-3 py-1 text-xs font-semibold text-error">Perlu segera dibantu</span>
              <strong className="font-mono text-3xl font-bold tabular-nums text-ink">94<span className="text-sm font-medium text-ink-muted">/100</span></strong>
            </div>
            <div className="mt-5 rounded-card bg-accent-subtle p-4">
              <p className="text-sm font-semibold text-accent-hover">Tugas PMO atau petugas</p>
              <p className="mt-1 font-semibold text-ink">Hubungi pasien hari ini</p>
              <p className="mt-1 text-sm text-ink-secondary">Gali hambatan, arahkan konsultasi efek samping, lalu catat hasilnya.</p>
            </div>
            <p className="mt-4 text-xs text-ink-muted">Ilustrasi alur dengan data contoh, bukan data pasien nyata.</p>
          </div>
        </section>

        <section id="masalah" className="border-t border-border-subtle bg-surface">
          <div className="mx-auto max-w-[1200px] px-4 py-16 sm:py-20 sm:px-6" data-reveal>
            <SectionHeading title="Pengobatan enam bulan membutuhkan pendampingan yang peka terhadap kesulitan pasien">
              Pasien TB yang obatnya masih mempan dapat berhenti ketika gejala membaik, keluhan setelah minum obat muncul, rasa khawatir diketahui orang lain terasa,
              transportasi sulit, atau pengawasan PMO melemah. Pengingat saja tidak menjawab semua penyebab itu.
            </SectionHeading>
            <div className="mt-8 grid gap-4 md:grid-cols-3">
              {STATS.map((stat) => (
                <article key={stat.value} className="rounded-card border border-border-subtle bg-canvas p-6 transition duration-200 hover:-translate-y-1 hover:border-accent motion-reduce:transition-none motion-reduce:hover:translate-y-0">
                  <strong className="font-mono text-4xl font-bold tabular-nums tracking-tight text-ink">{stat.value}</strong>
                  <h3 className="mt-2 font-semibold text-ink">{stat.label}</h3>
                  <p className="mt-2 text-sm text-ink-secondary">{stat.source}</p>
                  <a href={stat.href} target="_blank" rel="noreferrer" className="mt-3 inline-flex min-h-12 items-center text-sm font-semibold text-accent hover:text-accent-hover">
                    Baca Sumber Kemenkes
                  </a>
                </article>
              ))}
            </div>
            <div className="mt-4 grid gap-4 md:grid-cols-2">
              <article className="rounded-card border border-border-subtle p-6">
                <h3 className="text-xl font-semibold text-ink">Pengingat biasa berhenti di notifikasi</h3>
                <ul className="mt-4 list-disc space-y-2 pl-5 text-ink-secondary">
                  <li>Tidak menggali alasan dosis terlewat</li>
                  <li>Keluhan setelah minum obat tidak tercatat rapi</li>
                  <li>Petugas tidak tahu siapa yang harus dibantu lebih dulu</li>
                  <li>Tidak ada bukti tindak lanjut selesai</li>
                </ul>
              </article>
              <article className="rounded-card border border-accent bg-accent-subtle p-6">
                <h3 className="text-xl font-semibold text-ink">Tibi memastikan ada manusia yang menindaklanjuti</h3>
                <ul className="mt-4 list-disc space-y-2 pl-5 text-ink-secondary">
                  <li>Tingkat kebutuhan bantuan dihitung dengan aturan yang jelas dan alasannya ditampilkan</li>
                  <li>Keluhan dan tanda bahaya dipilah agar yang penting segera ditangani</li>
                  <li>Daftar tugas PMO dan petugas diurutkan dari yang paling membutuhkan bantuan</li>
                  <li>Catatan bantuan sampai tugas selesai</li>
                  <li>Mode privasi untuk mengurangi rasa khawatir diketahui orang lain</li>
                </ul>
              </article>
            </div>
          </div>
        </section>

        <section id="cara-kerja" className="mx-auto max-w-[1200px] px-4 py-16 sm:py-20 sm:px-6" data-reveal>
          <SectionHeading title="Dari laporan pasien sampai tindak lanjut selesai">
            Teknologi tidak menggantikan pendamping manusia. Ia membantu manusia yang tepat bertindak lebih awal.
          </SectionHeading>
          <ol className="mt-8 grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
            {STEPS.map(([title, description], index) => (
              <li key={title} className="rounded-card border border-border-subtle bg-surface p-6 transition duration-200 hover:-translate-y-1 hover:border-border-strong motion-reduce:transition-none motion-reduce:hover:translate-y-0">
                <span className="flex h-8 w-8 items-center justify-center rounded-full bg-accent-subtle text-sm font-bold tabular-nums text-accent-hover">{index + 1}</span>
                <h3 className="mt-4 font-semibold text-ink">{title}</h3>
                <p className="mt-2 text-sm text-ink-secondary">{description}</p>
              </li>
            ))}
          </ol>
          <div className="mt-4 grid gap-4 md:grid-cols-3">
            {USERS.map(([title, description]) => (
              <article key={title} className="rounded-card border border-border-subtle bg-surface p-6 transition duration-200 hover:-translate-y-1 hover:border-border-strong motion-reduce:transition-none motion-reduce:hover:translate-y-0">
                <h3 className="font-semibold text-ink">{title}</h3>
                <p className="mt-2 text-sm text-ink-secondary">{description}</p>
              </article>
            ))}
          </div>
        </section>

        <section id="demo" className="border-y border-border-subtle bg-surface-subtle">
          <div className="mx-auto max-w-[1200px] px-4 py-16 sm:py-20 sm:px-6" data-reveal>
            <SectionHeading title="Coba contohnya sesuai peran Anda">
              Masuk dengan akun contoh yang ditampilkan di halaman masuk. Pasien mengisi
              laporan harian dan melihat seberapa cepat ia perlu dibantu, PMO mencatat bantuan,
              dan petugas mendahulukan pasien yang paling membutuhkan bantuan.
            </SectionHeading>
            <div className="mt-8 grid gap-4 md:grid-cols-3">
              {ROLES.map((role) => (
                <article key={role.id} className={`rounded-card border border-border-subtle bg-surface p-6 transition duration-200 hover:-translate-y-1 motion-reduce:transition-none motion-reduce:hover:translate-y-0 ${ROLE_STYLES[role.id].cardHover}`}>
                  <span className={`rounded-full px-3 py-1 text-xs font-semibold ${ROLE_STYLES[role.id].badge}`}>Peran {role.label}</span>
                  <h3 className="mt-3 font-semibold text-ink">{role.label}</h3>
                  <p className="mt-2 text-sm text-ink-secondary">{role.description}</p>
                </article>
              ))}
            </div>
            <a href="/login" className="mt-6 inline-flex h-12 items-center rounded-control bg-accent px-5 font-semibold text-white transition-colors duration-150 hover:bg-accent-hover active:scale-[0.98] motion-reduce:transition-none">
              Pilih Peran Contoh
            </a>
          </div>
        </section>

        <section id="edukasi" className="mx-auto max-w-[1200px] px-4 py-16 sm:py-20 sm:px-6" data-reveal>
          <SectionHeading title="Informasi yang membantu pasien bertahan sampai tuntas" />
          <div className="mt-8 grid gap-4 md:grid-cols-2">
            {EDUCATION.map(([title, description]) => (
              <article key={title} className="rounded-card border border-border-subtle bg-surface p-6 transition duration-200 hover:-translate-y-1 hover:border-border-strong motion-reduce:transition-none motion-reduce:hover:translate-y-0">
                <h3 className="font-semibold text-ink">{title}</h3>
                <p className="mt-2 text-sm text-ink-secondary">{description}</p>
              </article>
            ))}
          </div>
          <div className="mt-4 rounded-card border border-warning bg-warning-bg p-6" role="note">
            <strong className="text-ink">Batas keamanan Tibi</strong>
            <p className="mt-2 text-sm text-ink-secondary">
              Tibi adalah alat bantu pendampingan untuk menentukan siapa yang perlu dibantu lebih dulu, bukan alat diagnosis dan bukan
              pengganti dokter, apoteker, atau petugas TB. Angka kebutuhan bantuan bukan ramalan medis. Keluhan berat
              atau tanda bahaya harus segera dinilai oleh fasilitas kesehatan.
            </p>
          </div>
        </section>

        <section id="sumber" className="border-t border-border-subtle bg-surface">
          <div className="mx-auto max-w-[1200px] px-4 py-16 sm:py-20 sm:px-6" data-reveal>
            <SectionHeading title="Angka diberi keterangan, data contoh dinyatakan dengan jelas" />
            <div className="mt-8 grid gap-4 md:grid-cols-3">
              <article className="rounded-card border border-border-subtle p-6">
                <h3 className="font-semibold text-ink">Angka TB Indonesia</h3>
                <p className="mt-2 text-sm text-ink-secondary">Perkiraan 1,09 juta kasus dan 125 ribu kematian per tahun dirujuk Kemenkes ke Global Tuberculosis Report 2024.</p>
                <a className="mt-3 inline-flex min-h-12 items-center text-sm font-semibold text-accent hover:text-accent-hover" target="_blank" rel="noreferrer" href="https://kemkes.go.id/id/menkes-dan-mendagri-tegaskan-komitmen-percepatan-eliminasi-tuberkulosis-tbc-dengan-dukungan-pemerintah-daerah">Baca Sumber Kemenkes</a>
              </article>
              <article className="rounded-card border border-border-subtle p-6">
                <h3 className="font-semibold text-ink">Keberhasilan pengobatan</h3>
                <p className="mt-2 text-sm text-ink-secondary">Keberhasilan pengobatan seluruh kasus TB sebesar 85,5% dirujuk dari Profil Kesehatan Indonesia 2024, dengan target 90%.</p>
                <a className="mt-3 inline-flex min-h-12 items-center text-sm font-semibold text-accent hover:text-accent-hover" target="_blank" rel="noreferrer" href="https://kemkes.go.id/id/profil-kesehatan-indonesia-2024">Baca Profil Kesehatan 2024</a>
              </article>
              <article className="rounded-card border border-border-subtle p-6">
                <h3 className="font-semibold text-ink">Data pada contoh lomba ini</h3>
                <p className="mt-2 text-sm text-ink-secondary">Nama pasien, laporan, angka, dan catatan adalah data contoh untuk lomba, bukan pasien nyata. Contoh ini belum terhubung ke WhatsApp atau fasilitas kesehatan.</p>
              </article>
            </div>
          </div>
        </section>
      </main>

      <footer className="border-t border-border-subtle bg-surface">
        <div className="mx-auto flex max-w-[1200px] flex-col gap-4 px-4 py-8 sm:px-6 md:flex-row md:items-center md:justify-between">
          <div className="flex items-center gap-3">
            <TibiIcon className="h-10 w-10" />
            <div>
              <strong className="block text-ink">Tibi</strong>
              <p className="text-sm text-ink-secondary">Pendampingan pengobatan TB untuk IT Competition 2026.</p>
            </div>
          </div>
          <p className="max-w-md text-sm text-ink-muted">Informasi edukatif dan alat bantu tindak lanjut. Bukan diagnosis atau pengganti tenaga kesehatan.</p>
        </div>
      </footer>
    </>
  );
}
