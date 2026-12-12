import Link from "next/link";
import {
  MapPin,
  Store,
  Mountain,
  ShieldAlert,
  ArrowRight,
  Landmark,
  Users,
  Compass,
  Building2,
  Sparkles,
  PhoneCall,
} from "lucide-react";
import { getJorongs, getTourismSpots, getUmkmProducts } from "@/lib/data-store";
import { formatRupiah } from "@/lib/utils";
import { JorongExplorer } from "@/components/JorongExplorer";

export const dynamic = "force-dynamic";

export default async function HomePage() {
  const [jorongs, umkmProducts, tourismSpots] = await Promise.all([
    getJorongs(),
    getUmkmProducts({ includeAll: false }),
    getTourismSpots({ includeAll: false }),
  ]);

  const featuredUmkm = umkmProducts.slice(0, 4);
  const featuredWisata = tourismSpots.slice(0, 4);

  return (
    <div className="bg-paper">
      {/* 1. HERO SECTION SINEMATIK & BERWIBAWA */}
      <section className="relative min-h-[600px] lg:min-h-[660px] flex items-end overflow-hidden bg-paper-ink">
        <img
          src="/images/hero-nagari.jpg"
          alt="Pemandangan perbukitan Nagari Guguak Tabek Sarojo dan Jembatan Gantung menuju Bukittinggi"
          className="absolute inset-0 w-full h-full object-cover object-center scale-[1.01]"
        />
        {/* Subtle Editorial Vignette Overlay */}
        <div className="absolute inset-0 bg-gradient-to-t from-[#171513] via-[#171513]/65 to-[#064E3B]/35" />

        <div className="relative z-10 max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-14 sm:py-20 w-full">
          <div className="max-w-3xl space-y-5">
            <div className="inline-flex items-center gap-2 px-3.5 py-1.5 rounded-full bg-paper/15 backdrop-blur-md border border-amber-300/40 text-amber-200 text-xs font-semibold tracking-wide">
              <Sparkles className="w-3.5 h-3.5 text-amber-300" />
              Portal Digital Resmi · KKN-PPM UGM Periode II 2027 &ldquo;Tapak Koto&rdquo;
            </div>

            <h1 className="font-serif text-3xl sm:text-5xl lg:text-[3.35rem] font-bold text-white leading-[1.12] tracking-tight">
              Guguak Tabek Sarojo: Pintu Gerbang IV Koto, Sentra Perajin Emas &amp; Warisan Budaya
            </h1>

            <p className="text-stone-200 text-base sm:text-lg leading-relaxed max-w-2xl">
              Optimalisasi Potensi Nagari dan Rehabilitasi Pascabencana Melalui Integrasi
              Pariwisata Berbasis Digital Serta Pemberdayaan UMKM yang Mandiri dan Berkelanjutan di
              lereng Bukik Barisan, Kabupaten Agam.
            </p>

            <div className="flex flex-wrap items-center gap-3 pt-2">
              <Link
                href="/peta"
                className="inline-flex items-center gap-2 px-5 py-3 rounded-lg bg-songket-gold hover:bg-songket text-white font-semibold text-sm shadow-lg transition-colors"
              >
                <MapPin className="w-4 h-4" />
                Jelajahi Peta &amp; Titik Lokasi
              </Link>
              <Link
                href="/umkm"
                className="inline-flex items-center gap-2 px-5 py-3 rounded-lg bg-emeraldNagari hover:bg-emeraldNagari-light text-white font-semibold text-sm border border-emerald-500/40 transition-colors"
              >
                <Store className="w-4 h-4" />
                Katalog Emas &amp; UMKM
              </Link>
              <Link
                href="/wisata"
                className="inline-flex items-center gap-2 px-5 py-3 rounded-lg bg-white/10 hover:bg-white/20 backdrop-blur-md text-white font-semibold text-sm border border-white/30 transition-colors"
              >
                <Mountain className="w-4 h-4" />
                Wisata &amp; Eduwisata
              </Link>
            </div>
          </div>

          {/* Profile Key Metrics Strip */}
          <div className="mt-10 pt-7 border-t border-white/20 grid grid-cols-2 md:grid-cols-4 gap-4 sm:gap-6">
            <div>
              <div className="text-xs uppercase tracking-wider text-amber-300 font-semibold">
                Luas Wilayah
              </div>
              <div className="font-serif text-2xl sm:text-3xl font-bold text-white mt-0.5">
                2,90 km²
              </div>
              <div className="text-xs text-stone-300">Pintu Gerbang IV Koto</div>
            </div>
            <div>
              <div className="text-xs uppercase tracking-wider text-amber-300 font-semibold">
                Jumlah Penduduk
              </div>
              <div className="font-serif text-2xl sm:text-3xl font-bold text-white mt-0.5">
                ±4.244 Jiwa
              </div>
              <div className="text-xs text-stone-300">Tersebar di 3 Jorong</div>
            </div>
            <div>
              <div className="text-xs uppercase tracking-wider text-amber-300 font-semibold">
                Ketinggian Wilayah
              </div>
              <div className="font-serif text-2xl sm:text-3xl font-bold text-white mt-0.5">
                ±930 mdpl
              </div>
              <div className="text-xs text-stone-300">Sejuk Lereng Singgalang</div>
            </div>
            <div>
              <div className="text-xs uppercase tracking-wider text-amber-300 font-semibold">
                Identitas Ekonomi
              </div>
              <div className="font-serif text-2xl sm:text-3xl font-bold text-white mt-0.5">
                Sentra Emas
              </div>
              <div className="text-xs text-stone-300">Sulaman, Kuliner &amp; Tani</div>
            </div>
          </div>
        </div>
      </section>

      {/* 2. SAMBUTAN WALI NAGARI & STRUKTUR PEMERINTAHAN NAGARI */}
      <section className="py-16 sm:py-20 max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-10 items-start">
          {/* Editorial Sambutan Wali Nagari */}
          <div className="lg:col-span-7 bg-white border border-stone-200 rounded-2xl p-7 sm:p-10 shadow-sm space-y-6">
            <div className="flex flex-wrap items-center justify-between gap-3 pb-5 border-b border-stone-200">
              <div>
                <div className="text-xs uppercase tracking-[0.2em] text-songket font-bold">
                  Sambutan Wali Nagari
                </div>
                <h2 className="font-serif text-2xl sm:text-3xl font-bold text-paper-ink mt-1">
                  Nasdi Azis
                </h2>
                <p className="text-xs sm:text-sm text-paper-muted">
                  Wali Nagari Guguak Tabek Sarojo · Kecamatan IV Koto, Kabupaten Agam
                </p>
              </div>
              <div className="w-14 h-14 rounded-full bg-emeraldNagari text-amber-200 font-serif text-xl font-bold flex items-center justify-center border-2 border-songket-gold shrink-0">
                NA
              </div>
            </div>

            <blockquote className="font-serif text-lg sm:text-xl text-emeraldNagari italic leading-relaxed border-l-4 border-songket-gold pl-5">
              &ldquo;Assalamu&apos;alaikum warahmatullahi wabarakatuh. Salamaik datang di ruang
              digital resmi Nagari Guguak Tabek Sarojo — nagari yang menyatukan keahlian tempa
              emas, halusnya sulaman Bundo Kanduang, kesuburan lereng Singgalang, serta ketangguhan
              masyarakat pascabencana.&rdquo;
            </blockquote>

            <div className="space-y-3 text-sm sm:text-base text-stone-700 leading-relaxed">
              <p>
                Sebagai pintu gerbang Kecamatan IV Koto yang terhubung langsung dengan Kota
                Bukittinggi melalui Jembatan Gantung bersejarah, Nagari Guguak Tabek Sarojo
                berkomitmen membuka akses seluas-luasnya bagi pelaku UMKM, perajin emas, petani
                hortikultura, dan kelompok sadar wisata agar tampil mandiri di era digital.
              </p>
              <p>
                Bersama seluruh unsur <strong>Kerapatan Adat Nagari (KAN)</strong>,{" "}
                <strong>Badan Permusyawaratan (Bamus) Nagari</strong>, perangkat jorong, serta
                sinergi mahasiswa <strong>KKN-PPM UGM Periode II 2027 &ldquo;Tapak Koto&rdquo;</strong>,
                portal ini menghadirkan peta partisipatif warga, etalase UMKM tanpa perantara,
                transparansi layanan surat, dan pusat informasi siaga bencana bagi seluruh sanak
                di ranah maupun di rantau.
              </p>
            </div>

            <div className="pt-4 border-t border-stone-200 flex flex-wrap items-center justify-between gap-4">
              <div>
                <div className="font-serif font-bold text-paper-ink">Nasdi Azis</div>
                <div className="text-xs text-paper-muted">Wali Nagari Guguak Tabek Sarojo</div>
              </div>
              <Link
                href="/layanan-publik"
                className="inline-flex items-center gap-1.5 text-sm font-semibold text-emeraldNagari hover:text-songket transition-colors"
              >
                Panduan Layanan Kantor Wali Nagari
                <ArrowRight className="w-4 h-4" />
              </Link>
            </div>
          </div>

          {/* Struktur Pemerintahan & Sinergi Tungku Tigo Sajarangan */}
          <div className="lg:col-span-5 space-y-4">
            <div className="p-6 rounded-2xl bg-emeraldNagari text-white space-y-3">
              <div className="text-[11px] uppercase tracking-[0.2em] text-amber-300 font-semibold">
                Sinergi Kelembagaan Nagari
              </div>
              <h3 className="font-serif text-2xl font-bold">
                Pemerintah Nagari, KAN &amp; Bamus Nagari
              </h3>
              <p className="text-sm text-emerald-100/90 leading-relaxed">
                Tata kelola Nagari Guguak Tabek Sarojo bertumpu pada musyawarah mufakat dan
                falsafah <em>Adat Basandi Syarak, Syarak Basandi Kitabullah</em>.
              </p>
            </div>

            <div className="bg-white border border-stone-200 rounded-xl p-5 flex items-start gap-4">
              <div className="w-10 h-10 rounded-lg bg-emeraldNagari-soft text-emeraldNagari flex items-center justify-center shrink-0">
                <Building2 className="w-5 h-5" />
              </div>
              <div>
                <h4 className="font-serif font-bold text-base text-paper-ink">
                  Pemerintahan Nagari &amp; 3 Kepala Jorong
                </h4>
                <p className="text-xs sm:text-sm text-paper-muted mt-1 leading-relaxed">
                  Dipimpin Wali Nagari <strong>Nasdi Azis</strong>, dibantu Sekretaris Nagari,
                  Kasi Pemerintahan/Pelayanan, Kaur Keuangan, serta Kepala Jorong Guguak Randah,
                  Guguak Tinggi, dan Pakan Sinayan.
                </p>
              </div>
            </div>

            <div className="bg-white border border-stone-200 rounded-xl p-5 flex items-start gap-4">
              <div className="w-10 h-10 rounded-lg bg-songket-light text-songket flex items-center justify-center shrink-0">
                <Landmark className="w-5 h-5" />
              </div>
              <div>
                <h4 className="font-serif font-bold text-base text-paper-ink">
                  Kerapatan Adat Nagari (KAN)
                </h4>
                <p className="text-xs sm:text-sm text-paper-muted mt-1 leading-relaxed">
                  Lembaga permusyawaratan Niniak Mamak penjaga marwah adat, pelestarian pusaka,
                  penyelesaian sako-pusako, dan penuntun etika sosial masyarakat nagari.
                </p>
              </div>
            </div>

            <div className="bg-white border border-stone-200 rounded-xl p-5 flex items-start gap-4">
              <div className="w-10 h-10 rounded-lg bg-marawa-light text-marawa flex items-center justify-center shrink-0">
                <Users className="w-5 h-5" />
              </div>
              <div>
                <h4 className="font-serif font-bold text-base text-paper-ink">
                  Bamus Nagari, Bundo Kanduang &amp; Pokdarwis
                </h4>
                <p className="text-xs sm:text-sm text-paper-muted mt-1 leading-relaxed">
                  Mitra legislasi &amp; pengawasan pembangunan nagari bersama Bundo Kanduang
                  (penggerak sulaman/UMKM) serta Pokdarwis dan Kelompok Siaga Bencana (KSB).
                </p>
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* 3. INTERACTIVE 3 JORONG EXPLORER */}
      <JorongExplorer jorongs={jorongs} />

      {/* 4. ETALASE SENTRA EMAS & UMKM UNGGULAN */}
      <section className="py-16 sm:py-20 max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
        <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4 mb-10">
          <div>
            <div className="text-xs uppercase tracking-[0.2em] text-songket font-bold mb-2">
              Pemberdayaan Ekonomi Mandiri
            </div>
            <h2 className="font-serif text-3xl sm:text-4xl font-bold text-paper-ink">
              Sentra Perajin Emas, Sulaman &amp; UMKM
            </h2>
          </div>
          <Link
            href="/umkm"
            className="inline-flex items-center gap-2 text-sm font-semibold text-emeraldNagari hover:text-songket transition-colors"
          >
            Lihat Semua {umkmProducts.length} Produk UMKM
            <ArrowRight className="w-4 h-4" />
          </Link>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-6">
          {featuredUmkm.map((product) => (
            <Link
              key={product.id}
              href={`/umkm/${product.slug}`}
              className="group bg-white border border-stone-200 rounded-2xl overflow-hidden hover:border-songket/60 hover:shadow-md transition-all flex flex-col"
            >
              <div className="relative h-48 overflow-hidden bg-stone-100">
                <img
                  src={product.imageUrl}
                  alt={product.name}
                  className="w-full h-full object-cover group-hover:scale-105 transition-transform duration-500"
                />
                <span className="absolute top-3 left-3 px-2.5 py-1 rounded-md bg-paper/95 text-[11px] font-semibold text-emeraldNagari border border-stone-200">
                  {product.category}
                </span>
              </div>
              <div className="p-4 flex-1 flex flex-col justify-between space-y-3">
                <div>
                  <div className="text-[11px] text-paper-muted flex items-center gap-1 mb-1">
                    <MapPin className="w-3 h-3 text-songket" />
                    {product.jorong}
                  </div>
                  <h3 className="font-serif font-bold text-base text-paper-ink group-hover:text-emeraldNagari transition-colors line-clamp-2">
                    {product.name}
                  </h3>
                  <p className="text-xs text-paper-muted mt-1 line-clamp-2">
                    {product.artisanName}
                  </p>
                </div>
                <div className="pt-2 border-t border-stone-100 flex items-baseline justify-between">
                  <span className="font-bold text-sm text-songket">
                    {formatRupiah(product.price)}
                  </span>
                  <span className="text-[11px] text-paper-muted">/ {product.unit}</span>
                </div>
              </div>
            </Link>
          ))}
        </div>
      </section>

      {/* 5. DESTINASI WISATA & EDUWISATA */}
      <section className="py-16 sm:py-20 bg-paper-warm border-t border-stone-200">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4 mb-10">
            <div>
              <div className="text-xs uppercase tracking-[0.2em] text-emeraldNagari font-bold mb-2">
                Pariwisata Berbasis Digital
              </div>
              <h2 className="font-serif text-3xl sm:text-4xl font-bold text-paper-ink">
                Destinasi Wisata &amp; Eduwisata Nagari
              </h2>
            </div>
            <Link
              href="/wisata"
              className="inline-flex items-center gap-2 text-sm font-semibold text-emeraldNagari hover:text-songket transition-colors"
            >
              Jelajahi Semua Destinasi
              <ArrowRight className="w-4 h-4" />
            </Link>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
            {featuredWisata.map((spot) => (
              <Link
                key={spot.id}
                href={`/wisata/${spot.slug}`}
                className="group bg-paper border border-stone-200 rounded-2xl overflow-hidden hover:border-emeraldNagari/60 hover:shadow-md transition-all grid grid-cols-1 sm:grid-cols-12"
              >
                <div className="sm:col-span-5 relative min-h-[200px]">
                  <img
                    src={spot.imageUrl}
                    alt={spot.name}
                    className="w-full h-full object-cover absolute inset-0 group-hover:scale-105 transition-transform duration-500"
                  />
                </div>
                <div className="sm:col-span-7 p-5 flex flex-col justify-between space-y-3">
                  <div>
                    <div className="text-[11px] font-bold uppercase tracking-wider text-songket">
                      {spot.category} · {spot.jorong}
                    </div>
                    <h3 className="font-serif text-xl font-bold text-paper-ink group-hover:text-emeraldNagari mt-1 leading-snug">
                      {spot.name}
                    </h3>
                    <p className="text-xs sm:text-sm text-paper-muted mt-2 line-clamp-3 leading-relaxed">
                      {spot.description}
                    </p>
                  </div>
                  <div className="pt-2 border-t border-stone-200 flex items-center justify-between text-xs">
                    <span className="text-stone-600 font-medium">{spot.ticketInfo}</span>
                    <span className="font-semibold text-emeraldNagari inline-flex items-center gap-1">
                      Detail
                      <ArrowRight className="w-3.5 h-3.5" />
                    </span>
                  </div>
                </div>
              </Link>
            ))}
          </div>
        </div>
      </section>

      {/* 6. CALLOUT PARTISIPASI PETA & SIAGA BENCANA */}
      <section className="py-16 max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
        <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
          {/* Peta Partisipatif */}
          <div className="rounded-2xl bg-emeraldNagari text-white p-7 sm:p-9 flex flex-col justify-between space-y-6">
            <div className="space-y-3">
              <div className="inline-flex items-center gap-1.5 text-xs uppercase tracking-[0.18em] text-amber-300 font-semibold">
                <Compass className="w-4 h-4" />
                Pemetaan Mandiri &amp; Google Maps
              </div>
              <h3 className="font-serif text-2xl sm:text-3xl font-bold leading-snug">
                Punya Bengkel Emas, Kedai Kuliner, atau Spot Wisata di Nagari?
              </h3>
              <p className="text-sm text-emerald-100/90 leading-relaxed">
                Tambahkan titik lokasi usaha atau destinasi Anda secara mandiri lewat Peta
                Interaktif Nagari (klik peta, GPS, atau link Google Maps), lengkap dengan panduan
                indeksasi permanen ke Google Maps resmi.
              </p>
            </div>
            <div>
              <Link
                href="/peta"
                className="inline-flex items-center gap-2 px-5 py-3 rounded-lg bg-songket-gold hover:bg-songket text-white font-semibold text-sm transition-colors"
              >
                <MapPin className="w-4 h-4" />
                Ajukan Titik Lokasi ke Peta
              </Link>
            </div>
          </div>

          {/* Siaga Bencana */}
          <div className="rounded-2xl bg-marawa text-white p-7 sm:p-9 flex flex-col justify-between space-y-6">
            <div className="space-y-3">
              <div className="inline-flex items-center gap-1.5 text-xs uppercase tracking-[0.18em] text-amber-200 font-semibold">
                <ShieldAlert className="w-4 h-4" />
                Rehabilitasi &amp; Ketangguhan Pascabencana
              </div>
              <h3 className="font-serif text-2xl sm:text-3xl font-bold leading-snug">
                Pusat Siaga Bencana &amp; Titik Evakuasi 3 Jorong
              </h3>
              <p className="text-sm text-red-100/90 leading-relaxed">
                Akses cepat titik kumpul aman gempa, cuaca ekstrem, dan jalur aman galodo, lengkap
                dengan panggilan darurat 1-klik ke BPBD Agam, UPTD Puskesmas IV Koto, dan Polsek
                IV Koto.
              </p>
            </div>
            <div className="flex flex-wrap gap-3">
              <Link
                href="/siaga-bencana"
                className="inline-flex items-center gap-2 px-5 py-3 rounded-lg bg-white text-marawa hover:bg-stone-100 font-semibold text-sm transition-colors"
              >
                <ShieldAlert className="w-4 h-4" />
                Buka Pusat Siaga Bencana
              </Link>
              <a
                href="tel:0752625119"
                className="inline-flex items-center gap-2 px-4 py-3 rounded-lg border border-red-300/50 hover:bg-red-900/50 text-white font-semibold text-sm transition-colors"
              >
                <PhoneCall className="w-4 h-4 text-amber-200" />
                IGD Puskesmas: 0752-625119
              </a>
            </div>
          </div>
        </div>
      </section>
    </div>
  );
}
