import type { Metadata } from "next";
import { getUmkmPartnerships, getUmkmProducts } from "@/lib/data-store";
import { UmkmCatalogClient } from "@/components/UmkmCatalogClient";

export const metadata: Metadata = {
  title: "Sentra Emas, Hilirisasi Pertanian & Kemitraan UMKM",
  description:
    "Pilar 2 UMKM Naik Kelas: Katalog produk UMKM Nagari Guguak Tabek Sarojo, filter hilirisasi pertanian nagari, serta pemetaan kemitraan rantai pasok.",
};

export const dynamic = "force-dynamic";

export default async function UmkmPage() {
  const [products, partnerships] = await Promise.all([
    getUmkmProducts({ includeAll: false }),
    getUmkmPartnerships(),
  ]);

  return (
    <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-10 sm:py-12">
      <div className="max-w-3xl mb-8 space-y-2.5">
        <div className="text-xs uppercase tracking-[0.2em] text-songket font-bold">
          Pilar 2 · UMKM Naik Kelas &amp; Hilirisasi Pertanian
        </div>
        <h1 className="font-serif text-3xl sm:text-4xl font-bold text-paper-ink">
          Sentra Emas, Sulaman &amp; Kemitraan UMKM Nagari
        </h1>
        <p className="text-sm sm:text-base text-paper-muted leading-relaxed">
          Belanja langsung produk kerajinan dan hilirisasi pertanian warga Guguak Tabek Sarojo
          tanpa perantara, serta telusuri jejaring kemitraan bahan baku hingga mitra pasar.
        </p>
      </div>

      <UmkmCatalogClient initialProducts={products} partnerships={partnerships} />
    </div>
  );
}
