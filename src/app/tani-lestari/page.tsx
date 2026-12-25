import type { Metadata } from "next";
import { getAgroZones } from "@/lib/data-store";
import { TaniLestariClient } from "@/components/TaniLestariClient";

export const metadata: Metadata = {
  title: "Tani Lestari · Peta Potensi Agro & Lab Simulasi Interaktif",
  description:
    "Pilar 4 KKN-PPM UGM Tapak Koto: Peta potensi agro, bedah sains 4 bidang (fisika, kimia, biologi, matematika agronomi), dan simulasi animasi siklus tanam–panen–pascapanen di Nagari Guguak Tabek Sarojo.",
};

export const dynamic = "force-dynamic";

export default async function TaniLestariPage({
  searchParams,
}: {
  searchParams: Promise<{ zona?: string }>;
}) {
  const [{ zona }, zones] = await Promise.all([searchParams, getAgroZones()]);

  return (
    <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-10 sm:py-12 space-y-8">
      <div className="max-w-3xl space-y-2.5">
        <div className="text-xs uppercase tracking-[0.2em] text-emeraldNagari font-bold">
          Pilar 4 · Tani Lestari &amp; Pertanian Berkelanjutan
        </div>
        <h1 className="font-serif text-3xl sm:text-4xl font-bold text-paper-ink">
          Peta Potensi Agro &amp; Lab Simulasi Ekosistem Pertanian
        </h1>
        <p className="text-sm sm:text-base text-paper-muted leading-relaxed">
          Pilih salah satu zona lahan berdasarkan ketinggian lereng Gunung Singgalang untuk
          membedah sains tanah &amp; iklim secara langsung, menghitung proyeksi panen, serta
          memutar simulasi siklus hidup tanaman hingga hilirisasi produk UMKM nagari.
        </p>
      </div>

      <TaniLestariClient zones={zones} initialSlug={zona} />
    </div>
  );
}
