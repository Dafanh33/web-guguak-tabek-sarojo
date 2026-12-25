import type { Metadata } from "next";
import {
  getCitizenReports,
  getCommunityDialogs,
  getEvacuationPoints,
  getHazardZones,
} from "@/lib/data-store";
import { SiagaBencanaClient } from "@/components/SiagaBencanaClient";

export const metadata: Metadata = {
  title: "Nagari Siaga · Peta Rawan, Evakuasi & Forum Dialog Warga",
  description:
    "Pilar 3 Nagari Siaga: Peta zona rawan bencana & jalur evakuasi partisipatif, titik kumpul aman 3 jorong, panggilan darurat, dan Forum Dialog Warga Pascabencana.",
};

export const dynamic = "force-dynamic";

export default async function SiagaBencanaPage() {
  const [evacuationPoints, reports, hazardZones, dialogs] = await Promise.all([
    getEvacuationPoints(),
    getCitizenReports(),
    getHazardZones(),
    getCommunityDialogs(),
  ]);

  return (
    <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-10 sm:py-12">
      <div className="max-w-3xl mb-8 space-y-2.5">
        <div className="text-xs uppercase tracking-[0.2em] text-marawa font-bold">
          Pilar 3 · Nagari Siaga &amp; Rehabilitasi Pascabencana
        </div>
        <h1 className="font-serif text-3xl sm:text-4xl font-bold text-paper-ink">
          Pusat Siaga Bencana &amp; Forum Dialog Warga
        </h1>
        <p className="text-sm sm:text-base text-paper-muted leading-relaxed">
          Peta zona rawan bencana, garis jalur evakuasi menuju titik kumpul aman di 3 jorong,
          kontak darurat 1-klik, pelaporan infrastruktur, serta ruang musyawarah pascabencana.
        </p>
      </div>

      <SiagaBencanaClient
        evacuationPoints={evacuationPoints}
        initialReports={reports}
        hazardZones={hazardZones}
        initialDialogs={dialogs}
      />
    </div>
  );
}
