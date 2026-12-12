import type { Metadata } from "next";
import {
  FileText,
  GraduationCap,
  HeartPulse,
  CheckCircle2,
  Clock,
  PhoneCall,
  MapPin,
  Navigation,
  Building2,
} from "lucide-react";
import { getPublicServices } from "@/lib/data-store";
import { buildGoogleMapsDirectionsUrl } from "@/lib/utils";

export const metadata: Metadata = {
  title: "Layanan Publik, Pendidikan & Kesehatan Nagari",
  description:
    "Panduan administrasi surat di Kantor Wali Nagari Guguak Tabek Sarojo (SKU, Domisili, Nikah, Kependudukan), direktori sekolah, dan informasi UPTD Puskesmas IV Koto (0752-625119).",
};

export const dynamic = "force-dynamic";

export default async function LayananPublikPage() {
  const services = await getPublicServices();
  const suratList = services.filter((s) => s.category === "Administrasi Surat");
  const pendidikanList = services.filter((s) => s.category === "Pendidikan");
  const kesehatanList = services.filter((s) => s.category === "Kesehatan");
  const puskesmas = kesehatanList[0];

  return (
    <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-10 sm:py-12 space-y-14">
      {/* Header */}
      <div className="max-w-3xl space-y-2.5">
        <div className="text-xs uppercase tracking-[0.2em] text-songket font-bold">
          Transparansi Pelayanan Masyarakat
        </div>
        <h1 className="font-serif text-3xl sm:text-4xl font-bold text-paper-ink">
          Layanan Publik, Pendidikan &amp; Kesehatan Nagari
        </h1>
        <p className="text-sm sm:text-base text-paper-muted leading-relaxed">
          Panduan lengkap syarat administrasi surat di Kantor Wali Nagari Guguak Tabek Sarojo,
          direktori sekolah di wilayah nagari, serta layanan kesehatan terpadu UPTD Puskesmas IV
          Koto.
        </p>
      </div>

      {/* Section 1: Administrasi Surat Kantor Wali Nagari */}
      <section className="space-y-6">
        <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-3 border-b border-stone-200 pb-4">
          <div>
            <div className="inline-flex items-center gap-2 text-xs font-bold uppercase tracking-wider text-emeraldNagari">
              <FileText className="w-4 h-4" />
              Kantor Wali Nagari Guguak Tabek Sarojo
            </div>
            <h2 className="font-serif text-2xl sm:text-3xl font-bold text-paper-ink mt-1">
              Panduan Administrasi Surat Menyurat
            </h2>
          </div>
          <div className="text-xs text-paper-muted flex items-center gap-2 bg-paper-warm px-3.5 py-2 rounded-lg border border-stone-200">
            <Clock className="w-4 h-4 text-songket shrink-0" />
            Senin – Jumat, 08.00 – 15.30 WIB · Seluruh Layanan Surat Gratis (Rp 0)
          </div>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
          {suratList.map((item) => (
            <div
              key={item.id}
              className="bg-white border border-stone-200 rounded-2xl p-6 shadow-sm flex flex-col justify-between space-y-5"
            >
              <div className="space-y-3">
                <div className="flex items-center justify-between gap-2">
                  <span className="px-2.5 py-1 rounded-md bg-emeraldNagari-soft text-emeraldNagari text-xs font-bold">
                    {item.code}
                  </span>
                  <span className="text-xs font-semibold text-songket">{item.fee}</span>
                </div>
                <h3 className="font-serif text-xl font-bold text-paper-ink">
                  {item.name}
                </h3>
                <p className="text-sm text-stone-700 leading-relaxed">
                  {item.description}
                </p>

                <div className="pt-2">
                  <div className="text-xs font-bold uppercase tracking-wider text-stone-500 mb-2">
                    Berkas Persyaratan
                  </div>
                  <ul className="space-y-2">
                    {item.requirements.map((req) => (
                      <li
                        key={req}
                        className="flex items-start gap-2 text-xs sm:text-sm text-stone-700"
                      >
                        <CheckCircle2 className="w-4 h-4 text-emeraldNagari shrink-0 mt-0.5" />
                        <span>{req}</span>
                      </li>
                    ))}
                  </ul>
                </div>
              </div>

              <div className="pt-4 border-t border-stone-100 flex items-center justify-between text-xs text-paper-muted">
                <span className="inline-flex items-center gap-1.5">
                  <Clock className="w-3.5 h-3.5 text-songket" />
                  Estimasi: <strong className="text-paper-ink">{item.processTime}</strong>
                </span>
                <span className="inline-flex items-center gap-1">
                  <Building2 className="w-3.5 h-3.5 text-emeraldNagari" />
                  {item.jorong}
                </span>
              </div>
            </div>
          ))}
        </div>
      </section>

      {/* Section 2: UPTD Puskesmas IV Koto */}
      {puskesmas && (
        <section className="rounded-2xl bg-emeraldNagari text-white p-7 sm:p-10 shadow-sm grid grid-cols-1 lg:grid-cols-12 gap-8 items-center">
          <div className="lg:col-span-7 space-y-4">
            <div className="inline-flex items-center gap-2 px-3 py-1 rounded-full bg-white/15 border border-amber-300/40 text-amber-200 text-xs font-semibold">
              <HeartPulse className="w-4 h-4" />
              Fasilitas Kesehatan Utama Kecamatan IV Koto
            </div>
            <h2 className="font-serif text-3xl sm:text-4xl font-bold leading-tight">
              {puskesmas.name}
            </h2>
            <p className="text-sm sm:text-base text-emerald-100/95 leading-relaxed">
              {puskesmas.description}
            </p>
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 pt-2 text-xs sm:text-sm">
              <div className="p-3.5 rounded-xl bg-emeraldNagari-dark/70 border border-emerald-700/60">
                <div className="text-amber-300 font-semibold">Layanan Tersedia</div>
                <div className="text-stone-100 mt-1">
                  IGD 24 Jam, Poli Umum, Poli Gigi, KIA/KB, Laboratorium, Imunisasi &amp; Posyandu
                </div>
              </div>
              <div className="p-3.5 rounded-xl bg-emeraldNagari-dark/70 border border-emerald-700/60">
                <div className="text-amber-300 font-semibold">Jadwal &amp; Lokasi</div>
                <div className="text-stone-100 mt-1">
                  {puskesmas.openHours} · {puskesmas.jorong}
                </div>
              </div>
            </div>
          </div>

          <div className="lg:col-span-5 bg-paper text-paper-ink rounded-2xl p-6 space-y-4 shadow-lg">
            <div className="text-xs font-bold uppercase tracking-wider text-songket">
              Kontak Cepat &amp; Persyaratan Kunjungan
            </div>
            <ul className="space-y-2 text-sm text-stone-700">
              {puskesmas.requirements.map((req) => (
                <li key={req} className="flex items-start gap-2">
                  <CheckCircle2 className="w-4 h-4 text-emeraldNagari shrink-0 mt-0.5" />
                  <span>{req}</span>
                </li>
              ))}
            </ul>
            <div className="pt-2 space-y-2.5">
              <a
                href="tel:0752625119"
                className="w-full inline-flex items-center justify-center gap-2 px-4 py-3 rounded-xl bg-marawa hover:bg-red-900 text-white font-bold text-sm transition-colors"
              >
                <PhoneCall className="w-4 h-4" />
                Hubungi UPTD Puskesmas IV Koto: 0752-625119
              </a>
              <a
                href={buildGoogleMapsDirectionsUrl(puskesmas.lat, puskesmas.lng)}
                target="_blank"
                rel="noopener noreferrer"
                className="w-full inline-flex items-center justify-center gap-2 px-4 py-2.5 rounded-xl border border-stone-300 bg-white hover:bg-stone-50 text-paper-ink font-semibold text-sm transition-colors"
              >
                <Navigation className="w-4 h-4 text-emeraldNagari" />
                Arahkan ke Puskesmas via Google Maps
              </a>
            </div>
          </div>
        </section>
      )}

      {/* Section 3: Direktori Institusi Pendidikan */}
      <section className="space-y-6">
        <div className="border-b border-stone-200 pb-4">
          <div className="inline-flex items-center gap-2 text-xs font-bold uppercase tracking-wider text-songket">
            <GraduationCap className="w-4 h-4" />
            Pendidikan Nagari Guguak Tabek Sarojo
          </div>
          <h2 className="font-serif text-2xl sm:text-3xl font-bold text-paper-ink mt-1">
            Direktori Sekolah &amp; Madrasah
          </h2>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
          {pendidikanList.map((school) => (
            <div
              key={school.id}
              className="bg-white border border-stone-200 rounded-2xl p-6 shadow-sm flex flex-col justify-between space-y-4"
            >
              <div className="space-y-2.5">
                <div className="w-11 h-11 rounded-xl bg-songket-light text-songket flex items-center justify-center">
                  <GraduationCap className="w-5 h-5" />
                </div>
                <div className="text-xs font-semibold text-emeraldNagari">
                  {school.jorong}
                </div>
                <h3 className="font-serif text-xl font-bold text-paper-ink leading-snug">
                  {school.name}
                </h3>
                <p className="text-xs sm:text-sm text-stone-700 leading-relaxed">
                  {school.description}
                </p>
              </div>

              <div className="space-y-3 pt-3 border-t border-stone-100">
                <div className="text-xs text-paper-muted space-y-1">
                  <div className="flex items-center gap-1.5">
                    <Clock className="w-3.5 h-3.5 text-songket" />
                    {school.openHours}
                  </div>
                  <div className="flex items-center gap-1.5 font-mono">
                    <MapPin className="w-3.5 h-3.5 text-emeraldNagari" />
                    {school.lat.toFixed(4)}, {school.lng.toFixed(4)}
                  </div>
                </div>
                <a
                  href={buildGoogleMapsDirectionsUrl(school.lat, school.lng)}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="w-full inline-flex items-center justify-center gap-1.5 px-3.5 py-2 rounded-lg border border-stone-300 bg-paper hover:bg-emeraldNagari hover:text-white hover:border-emeraldNagari text-xs font-semibold transition-colors"
                >
                  <Navigation className="w-3.5 h-3.5" />
                  Buka Lokasi di Google Maps
                </a>
              </div>
            </div>
          ))}
        </div>
      </section>
    </div>
  );
}
