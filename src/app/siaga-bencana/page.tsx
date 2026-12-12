import type { Metadata } from "next";
import { getCitizenReports, getEvacuationPoints } from "@/lib/data-store";
import { SiagaBencanaClient } from "@/components/SiagaBencanaClient";

export const metadata: Metadata = {
  title: "Pusat Siaga Bencana & Ketangguhan Nagari",
  description:
    "Peta titik kumpul aman evakuasi di 3 Jorong Nagari Guguak Tabek Sarojo, panggilan darurat BPBD Agam, UPTD Puskesmas IV Koto, Polsek IV Koto, dan pelaporan kondisi infrastruktur.",
};

export const dynamic = "force-dynamic";

export default async function SiagaBencanaPage() {
  const [evacuationPoints, reports] = await Promise.all([
    getEvacuationPoints(),
    getCitizenReports(),
  ]);

  return (
    <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-10 sm:py-12">
      <div className="max-w-3xl mb-8 space-y-2.5">
        <div className="text-xs uppercase tracking-[0.2em] text-marawa font-bold">
          Rehabilitasi Pascabencana &amp; Kesiapsiagaan Warga
        </div>
        <h1 className="font-serif text-3xl sm:text-4xl font-bold text-paper-ink">
          Pusat Siaga Bencana &amp; Ketangguhan Nagari
        </h1>
        <p className="text-sm sm:text-base text-paper-muted leading-relaxed">
          Informasi terpadu titik kumpul aman evakuasi gempa bumi, cuaca ekstrem, dan jalur aman
          galodo di seluruh jorong Nagari Guguak Tabek Sarojo, kontak darurat 1-klik, dan kanal
          pelaporan infrastruktur warga.
        </p>
      </div>

      <SiagaBencanaClient
        evacuationPoints={evacuationPoints}
        initialReports={reports}
      />
    </div>
  );
}
