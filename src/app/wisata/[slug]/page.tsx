import Link from "next/link";
import { notFound } from "next/navigation";
import { ArrowLeft, Clock, Ticket, CheckCircle2, Sparkles, MapPin } from "lucide-react";
import { getTourismBySlug } from "@/lib/data-store";
import { WisataDetailClient } from "@/components/WisataDetailClient";

export const dynamic = "force-dynamic";

export default async function WisataDetailPage({
  params,
}: {
  params: Promise<{ slug: string }>;
}) {
  const { slug } = await params;
  const spot = await getTourismBySlug(slug);
  if (!spot) notFound();

  return (
    <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-10 sm:py-12 space-y-8">
      <Link
        href="/wisata"
        className="inline-flex items-center gap-2 text-sm font-semibold text-emeraldNagari hover:text-songket transition-colors"
      >
        <ArrowLeft className="w-4 h-4" />
        Kembali ke Daftar Wisata &amp; Eduwisata
      </Link>

      {/* Editorial Header Banner */}
      <div className="relative rounded-2xl overflow-hidden border border-stone-200 min-h-[340px] sm:min-h-[420px] flex items-end bg-paper-ink">
        <img
          src={spot.imageUrl}
          alt={spot.name}
          className="absolute inset-0 w-full h-full object-cover"
        />
        <div className="absolute inset-0 bg-gradient-to-t from-[#171513] via-[#171513]/50 to-transparent" />
        <div className="relative z-10 p-6 sm:p-10 max-w-3xl text-white space-y-2.5">
          <div className="flex flex-wrap items-center gap-2 text-xs">
            <span className="px-3 py-1 rounded-md bg-songket text-white font-semibold">
              {spot.category}
            </span>
            <span className="inline-flex items-center gap-1 text-amber-200">
              <MapPin className="w-3.5 h-3.5" />
              {spot.jorong}
            </span>
          </div>
          <h1 className="font-serif text-3xl sm:text-4xl lg:text-5xl font-bold leading-tight">
            {spot.name}
          </h1>
        </div>
      </div>

      {/* Content & Sidebar */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 items-start">
        <div className="lg:col-span-7 space-y-6">
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div className="p-4 rounded-xl bg-white border border-stone-200 flex items-start gap-3">
              <Clock className="w-5 h-5 text-emeraldNagari shrink-0 mt-0.5" />
              <div>
                <div className="text-xs text-paper-muted">Jam Operasional</div>
                <div className="font-semibold text-sm text-paper-ink mt-0.5">
                  {spot.openHours}
                </div>
              </div>
            </div>
            <div className="p-4 rounded-xl bg-white border border-stone-200 flex items-start gap-3">
              <Ticket className="w-5 h-5 text-songket shrink-0 mt-0.5" />
              <div>
                <div className="text-xs text-paper-muted">Estimasi Biaya</div>
                <div className="font-semibold text-sm text-paper-ink mt-0.5">
                  {spot.ticketInfo}
                </div>
              </div>
            </div>
          </div>

          <div className="bg-white border border-stone-200 rounded-2xl p-6 sm:p-8 space-y-4">
            <h2 className="font-serif text-2xl font-bold text-paper-ink">
              Kisah &amp; Daya Tarik Destinasi
            </h2>
            <p className="text-base text-stone-700 leading-relaxed">{spot.description}</p>
            {spot.fullStory !== spot.description && (
              <p className="text-sm sm:text-base text-stone-700 leading-relaxed">
                {spot.fullStory}
              </p>
            )}
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-6">
            <div className="bg-white border border-stone-200 rounded-2xl p-6 space-y-3">
              <h3 className="font-serif text-lg font-bold text-paper-ink flex items-center gap-2">
                <Sparkles className="w-4 h-4 text-songket" />
                Pengalaman Unggulan
              </h3>
              <ul className="space-y-2.5 text-sm text-stone-700">
                {spot.highlights.map((hl) => (
                  <li key={hl} className="flex items-start gap-2">
                    <CheckCircle2 className="w-4 h-4 text-songket shrink-0 mt-0.5" />
                    <span>{hl}</span>
                  </li>
                ))}
              </ul>
            </div>

            <div className="bg-white border border-stone-200 rounded-2xl p-6 space-y-3">
              <h3 className="font-serif text-lg font-bold text-paper-ink flex items-center gap-2">
                <CheckCircle2 className="w-4 h-4 text-emeraldNagari" />
                Fasilitas Tersedia
              </h3>
              <ul className="space-y-2.5 text-sm text-stone-700">
                {spot.facilities.map((fac) => (
                  <li key={fac} className="flex items-start gap-2">
                    <CheckCircle2 className="w-4 h-4 text-emeraldNagari shrink-0 mt-0.5" />
                    <span>{fac}</span>
                  </li>
                ))}
              </ul>
            </div>
          </div>
        </div>

        <div className="lg:col-span-5">
          <WisataDetailClient spot={spot} />
        </div>
      </div>
    </div>
  );
}
