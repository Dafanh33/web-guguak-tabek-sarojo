import type { Metadata } from "next";
import { getUmkmProducts } from "@/lib/data-store";
import { UmkmCatalogClient } from "@/components/UmkmCatalogClient";

export const metadata: Metadata = {
  title: "Sentra Kerajinan Emas, Sulaman & UMKM Mandiri",
  description:
    "Katalog resmi produk UMKM Nagari Guguak Tabek Sarojo: perhiasan emas ukiran Minang, sulaman benang emas, baju kuruang basiba, dakak-dakak Pakan Sinayan, dan kopi lereng Singgalang.",
};

export const dynamic = "force-dynamic";

export default async function UmkmPage() {
  const products = await getUmkmProducts({ includeAll: false });

  return (
    <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-10 sm:py-12">
      <div className="max-w-3xl mb-8 space-y-2.5">
        <div className="text-xs uppercase tracking-[0.2em] text-songket font-bold">
          Pemberdayaan UMKM Mandiri &amp; Berkelanjutan
        </div>
        <h1 className="font-serif text-3xl sm:text-4xl font-bold text-paper-ink">
          Sentra Kerajinan Emas, Sulaman &amp; UMKM Nagari
        </h1>
        <p className="text-sm sm:text-base text-paper-muted leading-relaxed">
          Belanja langsung dari perajin dan pelaku usaha warga Guguak Tabek Sarojo tanpa potongan
          biaya perantara. Pelaku UMKM warga juga dapat mendaftarkan produk dan titik bengkel/toko
          usahanya secara mandiri.
        </p>
      </div>

      <UmkmCatalogClient initialProducts={products} />
    </div>
  );
}
