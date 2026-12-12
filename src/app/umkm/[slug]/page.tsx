import Link from "next/link";
import { notFound } from "next/navigation";
import { ArrowLeft, MapPin, Store, Tag } from "lucide-react";
import { getUmkmBySlug, getUmkmProducts } from "@/lib/data-store";
import { formatRupiah } from "@/lib/utils";
import { UmkmDetailActions } from "@/components/UmkmDetailActions";

export const dynamic = "force-dynamic";

export default async function UmkmDetailPage({
  params,
}: {
  params: Promise<{ slug: string }>;
}) {
  const { slug } = await params;
  const product = await getUmkmBySlug(slug);
  if (!product) notFound();

  const related = (await getUmkmProducts({ includeAll: false }))
    .filter((p) => p.slug !== product.slug)
    .slice(0, 3);

  return (
    <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-10 sm:py-12 space-y-12">
      <Link
        href="/umkm"
        className="inline-flex items-center gap-2 text-sm font-semibold text-emeraldNagari hover:text-songket transition-colors"
      >
        <ArrowLeft className="w-4 h-4" />
        Kembali ke Katalog Sentra Emas &amp; UMKM
      </Link>

      <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 items-start">
        <div className="lg:col-span-6 space-y-4">
          <div className="rounded-2xl overflow-hidden border border-stone-200 bg-stone-100 shadow-sm">
            <img
              src={product.imageUrl}
              alt={product.name}
              className="w-full h-[360px] sm:h-[440px] object-cover"
            />
          </div>
          <div className="p-4 rounded-xl bg-paper-warm border border-stone-200 text-xs text-paper-muted leading-relaxed">
            Produk asli warga Nagari Guguak Tabek Sarojo. Transaksi dilakukan langsung ke perajin
            via WhatsApp tanpa potongan komisi platform.
          </div>
        </div>

        <div className="lg:col-span-6 space-y-6">
          <div className="space-y-3">
            <div className="flex flex-wrap items-center gap-2">
              <span className="inline-flex items-center gap-1 px-3 py-1 rounded-full bg-emeraldNagari-soft text-emeraldNagari text-xs font-semibold">
                <Tag className="w-3.5 h-3.5" />
                {product.category}
              </span>
              <span className="inline-flex items-center gap-1 text-xs text-paper-muted">
                <MapPin className="w-3.5 h-3.5 text-songket" />
                {product.jorong}
              </span>
            </div>

            <h1 className="font-serif text-3xl sm:text-4xl font-bold text-paper-ink leading-tight">
              {product.name}
            </h1>

            <div className="inline-flex items-center gap-2 text-sm font-semibold text-stone-700">
              <Store className="w-4 h-4 text-emeraldNagari" />
              {product.artisanName}
            </div>

            <div className="pt-2 flex items-baseline gap-2">
              <span className="font-serif text-3xl font-bold text-songket">
                {formatRupiah(product.price)}
              </span>
              <span className="text-sm text-paper-muted">/ {product.unit}</span>
            </div>

            <p className="text-sm sm:text-base text-stone-700 leading-relaxed pt-2">
              {product.description}
            </p>
          </div>

          <UmkmDetailActions product={product} />
        </div>
      </div>

      {/* Related Products */}
      {related.length > 0 && (
        <section className="pt-10 border-t border-stone-200 space-y-6">
          <h2 className="font-serif text-2xl font-bold text-paper-ink">
            Produk UMKM Guguak Tabek Sarojo Lainnya
          </h2>
          <div className="grid grid-cols-1 sm:grid-cols-3 gap-6">
            {related.map((item) => (
              <Link
                key={item.id}
                href={`/umkm/${item.slug}`}
                className="bg-white border border-stone-200 rounded-xl overflow-hidden hover:border-songket/60 transition-all"
              >
                <img
                  src={item.imageUrl}
                  alt={item.name}
                  className="w-full h-44 object-cover"
                />
                <div className="p-4">
                  <div className="text-[11px] text-paper-muted">{item.jorong}</div>
                  <div className="font-serif font-bold text-base text-paper-ink line-clamp-1 mt-0.5">
                    {item.name}
                  </div>
                  <div className="text-sm font-bold text-songket mt-1.5">
                    {formatRupiah(item.price)}
                  </div>
                </div>
              </Link>
            ))}
          </div>
        </section>
      )}
    </div>
  );
}
