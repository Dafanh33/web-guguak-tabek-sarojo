import Link from "next/link";
import { MapPin, Phone, ArrowUpRight, ShieldAlert, Compass } from "lucide-react";
import { GonjongRoofSilhouette } from "./MinangHeritageOrnaments";

export function Footer() {
  return (
    <footer className="relative bg-[#171513] text-stone-300 mt-20">
      {/* Siluet Arsitektural Atap Gonjong Rumah Gadang */}
      <div className="-mt-12 sm:-mt-16 w-full overflow-hidden leading-none pointer-events-none select-none">
        <GonjongRoofSilhouette variant="footer" className="h-14 sm:h-20 block" />
      </div>
      <div className="border-t-2 border-songket/70 max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-14">
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-10">
          {/* Kolom 1: Identitas */}
          <div className="space-y-4">
            <div className="text-[11px] uppercase tracking-[0.2em] text-amber-400 font-semibold">
              Pemerintah Nagari Resmi
            </div>
            <h3 className="font-serif text-2xl font-bold text-white leading-snug">
              Nagari Guguak Tabek Sarojo
            </h3>
            <p className="text-sm text-stone-400 leading-relaxed">
              Optimalisasi Potensi Nagari dan Rehabilitasi Pascabencana Melalui Integrasi
              Pariwisata Berbasis Digital Serta Pemberdayaan UMKM yang Mandiri dan Berkelanjutan.
            </p>
            <div className="flex items-start gap-2.5 text-sm text-stone-300 pt-1">
              <MapPin className="w-4 h-4 text-amber-400 shrink-0 mt-0.5" />
              <span>
                Kantor Wali Nagari Guguak Tabek Sarojo, Jorong Pakan Sinayan, Kecamatan IV Koto,
                Kabupaten Agam, Sumatera Barat 26161
              </span>
            </div>
          </div>

          {/* Kolom 2: Navigasi Portal */}
          <div>
            <h4 className="font-serif text-base font-semibold text-white mb-4">
              Jelajah Portal Nagari
            </h4>
            <ul className="space-y-2.5 text-sm">
              <li>
                <Link href="/" className="hover:text-amber-300 transition-colors">
                  Beranda Editorial & 3 Jorong
                </Link>
              </li>
              <li>
                <Link href="/drone-3d" className="text-amber-300 hover:text-white font-medium transition-colors">
                  Simulasi Jelajah Drone 3D (Agam &amp; IV Koto)
                </Link>
              </li>
              <li>
                <Link href="/peta" className="hover:text-amber-300 transition-colors">
                  Peta Multi-Layer &amp; Penitikan Lokasi
                </Link>
              </li>
              <li>
                <Link href="/tani-lestari" className="hover:text-amber-300 transition-colors">
                  Tani Lestari &amp; Lab Simulasi Agro
                </Link>
              </li>
              <li>
                <Link href="/umkm" className="hover:text-amber-300 transition-colors">
                  Sentra Kerajinan Emas, Sulaman & UMKM
                </Link>
              </li>
              <li>
                <Link href="/wisata" className="hover:text-amber-300 transition-colors">
                  Destinasi Wisata & Eduwisata
                </Link>
              </li>
              <li>
                <Link href="/layanan-publik" className="hover:text-amber-300 transition-colors">
                  Layanan Surat, Pendidikan & Kesehatan
                </Link>
              </li>
              <li>
                <Link href="/siaga-bencana" className="hover:text-amber-300 transition-colors">
                  Pusat Siaga Bencana & Evakuasi
                </Link>
              </li>
            </ul>
          </div>

          {/* Kolom 3: Kontak Darurat & Publik */}
          <div>
            <h4 className="font-serif text-base font-semibold text-white mb-4 flex items-center gap-2">
              <ShieldAlert className="w-4 h-4 text-red-400" />
              Nomor Penting & Darurat
            </h4>
            <ul className="space-y-3 text-sm">
              <li className="flex items-center justify-between border-b border-stone-800 pb-2">
                <span className="text-stone-400">BPBD Kabupaten Agam</span>
                <a
                  href="tel:075276395"
                  className="font-semibold text-amber-300 hover:text-white"
                >
                  0752-76395
                </a>
              </li>
              <li className="flex items-center justify-between border-b border-stone-800 pb-2">
                <span className="text-stone-400">UPTD Puskesmas IV Koto</span>
                <a
                  href="tel:0752625119"
                  className="font-semibold text-amber-300 hover:text-white"
                >
                  0752-625119
                </a>
              </li>
              <li className="flex items-center justify-between border-b border-stone-800 pb-2">
                <span className="text-stone-400">Polsek IV Koto</span>
                <a
                  href="tel:0752625110"
                  className="font-semibold text-amber-300 hover:text-white"
                >
                  0752-625110
                </a>
              </li>
              <li className="pt-1">
                <a
                  href="https://tapakkoto.vercel.app"
                  target="_blank"
                  rel="noopener noreferrer"
                  className="inline-flex items-center gap-1.5 text-emerald-400 hover:text-emerald-300 font-medium"
                >
                  <Compass className="w-4 h-4" />
                  Kembali ke Portal Tapak Koto
                  <ArrowUpRight className="w-3.5 h-3.5" />
                </a>
              </li>
            </ul>
          </div>

          {/* Kolom 4: Kredit KKN & Pelaporan Teknis */}
          <div className="space-y-4">
            <h4 className="font-serif text-base font-semibold text-white">
              Pengembangan & Dukungan
            </h4>
            <div className="p-4 rounded-lg bg-stone-900/90 border border-stone-800 space-y-2.5 text-xs leading-relaxed">
              <div className="text-amber-400 font-semibold uppercase tracking-wider">
                KKN-PPM UGM Periode II 2027
              </div>
              <p className="text-stone-300">
                Dikembangkan oleh Tim <strong>KKN-PPM Universitas Gadjah Mada Periode II 2027
                &ldquo;Tapak Koto&rdquo;</strong> bersama Pemerintah Nagari Guguak Tabek Sarojo
                (Wali Nagari Nasdi Azis), KAN, Bamus Nagari, dan Pokdarwis setempat.
              </p>
            </div>
            <div className="text-xs text-stone-400 space-y-1">
              <div className="font-semibold text-stone-200">Pelaporan Teknis Portal:</div>
              <a
                href="https://wa.me/6282283125239"
                target="_blank"
                rel="noopener noreferrer"
                className="inline-flex items-center gap-1.5 text-amber-300 hover:text-white transition-colors"
              >
                <Phone className="w-3.5 h-3.5" />
                Dafa Novran Hasjrullah · 082283125239
              </a>
            </div>
          </div>
        </div>

        <div className="mt-12 pt-6 border-t border-stone-800 flex flex-col sm:flex-row items-center justify-between gap-4 text-xs text-stone-500">
          <p>
            © {new Date().getFullYear()} Pemerintah Nagari Guguak Tabek Sarojo · Kecamatan IV Koto,
            Kabupaten Agam, Sumatera Barat.
          </p>
          <div className="flex items-center gap-4">
            <Link href="/admin" className="hover:text-stone-300 transition-colors">
              Masuk Admin Nagari
            </Link>
            <span>·</span>
            <span>Adat Basandi Syarak, Syarak Basandi Kitabullah</span>
          </div>
        </div>
      </div>
    </footer>
  );
}
