"use client";

import { useState } from "react";
import Link from "next/link";
import {
  ShoppingBag,
  Plus,
  Minus,
  Trash2,
  MapPin,
  Search,
  PlusCircle,
  MessageCircle,
  X,
  ArrowRight,
  Navigation,
  Sprout,
  Handshake,
} from "lucide-react";
import {
  UMKM_CATEGORIES,
  type UmkmPartnershipItem,
  type UmkmProductItem,
} from "@/lib/seed-data";
import {
  buildGoogleMapsDirectionsUrl,
  buildWhatsappUrl,
  formatRupiah,
} from "@/lib/utils";
import { SubmitLocationModal } from "./SubmitLocationModal";
import { SongketSectionDivider } from "./MinangHeritageOrnaments";

interface CartEntry {
  product: UmkmProductItem;
  qty: number;
}

interface UmkmCatalogClientProps {
  initialProducts: UmkmProductItem[];
  partnerships: UmkmPartnershipItem[];
}

export function UmkmCatalogClient({
  initialProducts,
  partnerships,
}: UmkmCatalogClientProps) {
  const [products] = useState<UmkmProductItem[]>(initialProducts);
  const [selectedCategory, setSelectedCategory] = useState<string>("Semua");
  const [search, setSearch] = useState("");
  const [cart, setCart] = useState<CartEntry[]>([]);
  const [cartOpen, setCartOpen] = useState(false);
  const [buyerName, setBuyerName] = useState("");
  const [buyerNote, setBuyerNote] = useState("");
  const [submitModalOpen, setSubmitModalOpen] = useState(false);

  const filtered = products.filter((p) => {
    const matchCat =
      selectedCategory === "Semua"
        ? true
        : selectedCategory === "Hilirisasi Pertanian Nagari"
        ? Boolean(p.isAgroBased) || p.category === "Pertanian & Olahan"
        : p.category === selectedCategory;
    const q = search.trim().toLowerCase();
    const matchSearch =
      !q ||
      p.name.toLowerCase().includes(q) ||
      p.artisanName.toLowerCase().includes(q) ||
      p.jorong.toLowerCase().includes(q) ||
      p.description.toLowerCase().includes(q);
    return matchCat && matchSearch;
  });

  function addToCart(product: UmkmProductItem) {
    setCart((prev) => {
      const existing = prev.find((c) => c.product.id === product.id);
      if (existing) {
        return prev.map((c) =>
          c.product.id === product.id ? { ...c, qty: c.qty + 1 } : c
        );
      }
      return [...prev, { product, qty: 1 }];
    });
    setCartOpen(true);
  }

  function updateQty(productId: string, delta: number) {
    setCart((prev) =>
      prev
        .map((c) =>
          c.product.id === productId ? { ...c, qty: c.qty + delta } : c
        )
        .filter((c) => c.qty > 0)
    );
  }

  function removeFromCart(productId: string) {
    setCart((prev) => prev.filter((c) => c.product.id !== productId));
  }

  const totalItems = cart.reduce((sum, item) => sum + item.qty, 0);
  const totalAmount = cart.reduce(
    (sum, item) => sum + item.product.price * item.qty,
    0
  );

  // Group cart by artisan WhatsApp so checkout reaches the artisan directly (0% commission)
  const groupedByArtisan = cart.reduce<Record<string, CartEntry[]>>((acc, entry) => {
    const key = entry.product.whatsapp;
    if (!acc[key]) acc[key] = [];
    acc[key].push(entry);
    return acc;
  }, {});

  function buildCheckoutLink(whatsapp: string, entries: CartEntry[]) {
    const subtotal = entries.reduce(
      (sum, e) => sum + e.product.price * e.qty,
      0
    );
    const lines = entries.map(
      (e, i) =>
        `${i + 1}. ${e.product.name} (${e.qty} x ${formatRupiah(e.product.price)})`
    );
    const msg = [
      `Assalamu'alaikum ${entries[0].product.artisanName},`,
      `Saya ${buyerName.trim() || "pembeli"} ingin memesan produk UMKM Nagari Guguak Tabek Sarojo melalui Portal Resmi Nagari:`,
      "",
      ...lines,
      "",
      `Estimasi Total: ${formatRupiah(subtotal)}`,
      buyerNote.trim() ? `Catatan: ${buyerNote.trim()}` : "",
      "Mohon konfirmasi ketersediaan & pengiriman. Terima kasih!",
    ]
      .filter(Boolean)
      .join("\n");
    return buildWhatsappUrl(whatsapp, msg);
  }

  return (
    <div className="space-y-8">
      {/* Toolbar: Category Filter + Search + Add UMKM + Cart Button */}
      <div className="bg-white border border-stone-200 rounded-2xl p-4 sm:p-5 shadow-sm space-y-4">
        <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-4">
          <div className="flex flex-wrap items-center gap-2">
            {["Semua", "Hilirisasi Pertanian Nagari", ...UMKM_CATEGORIES].map((cat) => {
              const active = selectedCategory === cat;
              const isAgro = cat === "Hilirisasi Pertanian Nagari";
              return (
                <button
                  key={cat}
                  type="button"
                  onClick={() => setSelectedCategory(cat)}
                  className={`inline-flex items-center gap-1.5 px-3.5 py-2 rounded-lg text-xs sm:text-sm font-semibold border transition-colors ${
                    active
                      ? isAgro
                        ? "bg-tanahLiek text-white border-tanahLiek"
                        : "bg-emeraldNagari text-white border-emeraldNagari"
                      : isAgro
                      ? "bg-tanahLiek-soft text-tanahLiek border-songket/40 hover:bg-amber-100"
                      : "bg-paper text-stone-700 border-stone-200 hover:border-emeraldNagari/50"
                  }`}
                >
                  {isAgro && <Sprout className="w-3.5 h-3.5" />}
                  {cat}
                </button>
              );
            })}
          </div>

          <div className="flex flex-wrap items-center gap-2.5">
            <button
              type="button"
              onClick={() => setSubmitModalOpen(true)}
              className="inline-flex items-center gap-2 px-4 py-2.5 rounded-lg bg-songket hover:bg-songket-gold text-white text-xs sm:text-sm font-semibold transition-colors"
            >
              <PlusCircle className="w-4 h-4" />
              Tambah UMKM &amp; Produk Mandiri
            </button>
            <button
              type="button"
              onClick={() => setCartOpen(true)}
              className="relative inline-flex items-center gap-2 px-4 py-2.5 rounded-lg bg-emeraldNagari hover:bg-emeraldNagari-light text-white text-xs sm:text-sm font-semibold transition-colors"
            >
              <ShoppingBag className="w-4 h-4 text-amber-300" />
              Keranjang
              {totalItems > 0 && (
                <span className="px-1.5 py-0.5 rounded-full bg-amber-400 text-paper-ink text-[11px] font-bold">
                  {totalItems}
                </span>
              )}
            </button>
          </div>
        </div>

        <div className="relative max-w-md">
          <Search className="w-4 h-4 text-stone-400 absolute left-3 top-1/2 -translate-y-1/2" />
          <input
            type="text"
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            placeholder="Cari emas ukiran, sulaman, dakak-dakak, kopi…"
            className="w-full pl-9 pr-3 py-2 text-sm rounded-lg border border-stone-300 bg-paper focus:outline-none focus:border-emeraldNagari"
          />
        </div>
      </div>

      {/* Product Grid */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-6">
        {filtered.map((product) => (
          <article
            key={product.id}
            className="bg-white border border-stone-200 rounded-2xl overflow-hidden shadow-sm hover:shadow-md hover:border-songket/60 transition-all flex flex-col"
          >
            <Link
              href={`/umkm/${product.slug}`}
              className="relative h-56 overflow-hidden bg-stone-100 block group"
            >
              <img
                src={product.imageUrl}
                alt={product.name}
                className="w-full h-full object-cover group-hover:scale-105 transition-transform duration-500"
              />
              <span className="absolute top-3 left-3 px-2.5 py-1 rounded-md bg-paper/95 text-[11px] font-semibold text-emeraldNagari border border-stone-200">
                {product.category}
              </span>
            </Link>

            <div className="p-5 flex-1 flex flex-col justify-between space-y-4">
              <div className="space-y-1.5">
                <div className="flex items-center justify-between text-xs text-paper-muted">
                  <span className="inline-flex items-center gap-1">
                    <MapPin className="w-3.5 h-3.5 text-songket" />
                    {product.jorong}
                  </span>
                  <a
                    href={buildGoogleMapsDirectionsUrl(product.lat, product.lng)}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="inline-flex items-center gap-1 text-emeraldNagari hover:underline font-medium"
                  >
                    <Navigation className="w-3 h-3" />
                    Peta
                  </a>
                </div>

                <Link href={`/umkm/${product.slug}`}>
                  <h2 className="font-serif text-lg font-bold text-paper-ink hover:text-emeraldNagari transition-colors leading-snug">
                    {product.name}
                  </h2>
                </Link>

                <div className="text-xs font-semibold text-stone-600">
                  {product.artisanName}
                </div>

                <p className="text-xs sm:text-sm text-paper-muted line-clamp-2 leading-relaxed">
                  {product.description}
                </p>
              </div>

              <div className="pt-3 border-t border-stone-100 space-y-3">
                <div className="flex items-baseline justify-between">
                  <span className="font-serif text-xl font-bold text-songket">
                    {formatRupiah(product.price)}
                  </span>
                  <span className="text-xs text-paper-muted">/ {product.unit}</span>
                </div>

                <div className="grid grid-cols-2 gap-2">
                  <button
                    type="button"
                    onClick={() => addToCart(product)}
                    className="inline-flex items-center justify-center gap-1.5 px-3 py-2 rounded-lg bg-emeraldNagari hover:bg-emeraldNagari-light text-white text-xs font-semibold transition-colors"
                  >
                    <ShoppingBag className="w-3.5 h-3.5" />
                    + Keranjang
                  </button>
                  <Link
                    href={`/umkm/${product.slug}`}
                    className="inline-flex items-center justify-center gap-1 px-3 py-2 rounded-lg border border-stone-300 bg-paper hover:bg-stone-100 text-paper-ink text-xs font-semibold transition-colors"
                  >
                    Detail
                    <ArrowRight className="w-3.5 h-3.5" />
                  </Link>
                </div>
              </div>
            </div>
          </article>
        ))}
      </div>

      {filtered.length === 0 && (
        <div className="text-center py-14 bg-white border border-stone-200 rounded-2xl text-paper-muted">
          Belum ada produk UMKM yang sesuai dengan pencarian Anda.
        </div>
      )}

      {/* Keranjang Belanja & Direct WhatsApp Checkout Drawer */}
      {cartOpen && (
        <div className="fixed inset-0 z-50 bg-paper-ink/60 backdrop-blur-sm flex justify-end">
          <div className="bg-paper w-full max-w-md h-full shadow-2xl border-l border-stone-300 flex flex-col">
            <div className="bg-emeraldNagari text-white px-5 py-4 flex items-center justify-between">
              <div>
                <h3 className="font-serif text-lg font-bold flex items-center gap-2">
                  <ShoppingBag className="w-5 h-5 text-amber-300" />
                  Keranjang Belanja UMKM
                </h3>
                <p className="text-[11px] text-emerald-200">
                  Direct WhatsApp Checkout · 0% potongan perantara untuk perajin
                </p>
              </div>
              <button
                type="button"
                onClick={() => setCartOpen(false)}
                className="p-1.5 rounded-lg hover:bg-emeraldNagari-dark"
                aria-label="Tutup keranjang"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            <div className="flex-1 overflow-y-auto p-5 space-y-4">
              {cart.length === 0 ? (
                <div className="py-16 text-center space-y-2 text-paper-muted">
                  <ShoppingBag className="w-10 h-10 mx-auto text-stone-300" />
                  <p className="text-sm font-medium">Keranjang belanja masih kosong.</p>
                  <p className="text-xs">
                    Pilih kerajinan emas, sulaman, atau kuliner khas Guguak Tabek Sarojo untuk
                    memesan langsung ke perajin.
                  </p>
                </div>
              ) : (
                <>
                  <div className="space-y-3">
                    {cart.map((entry) => (
                      <div
                        key={entry.product.id}
                        className="p-3.5 rounded-xl bg-white border border-stone-200 flex gap-3"
                      >
                        <img
                          src={entry.product.imageUrl}
                          alt={entry.product.name}
                          className="w-16 h-16 rounded-lg object-cover shrink-0"
                        />
                        <div className="flex-1 min-w-0">
                          <div className="font-serif font-bold text-sm text-paper-ink line-clamp-1">
                            {entry.product.name}
                          </div>
                          <div className="text-[11px] text-paper-muted">
                            {entry.product.artisanName}
                          </div>
                          <div className="text-xs font-bold text-songket mt-1">
                            {formatRupiah(entry.product.price * entry.qty)}
                          </div>
                          <div className="flex items-center justify-between mt-2">
                            <div className="inline-flex items-center border border-stone-300 rounded-md overflow-hidden">
                              <button
                                type="button"
                                onClick={() => updateQty(entry.product.id, -1)}
                                className="px-2 py-1 hover:bg-stone-100"
                                aria-label="Kurangi jumlah"
                              >
                                <Minus className="w-3 h-3" />
                              </button>
                              <span className="px-2.5 text-xs font-semibold">
                                {entry.qty}
                              </span>
                              <button
                                type="button"
                                onClick={() => updateQty(entry.product.id, 1)}
                                className="px-2 py-1 hover:bg-stone-100"
                                aria-label="Tambah jumlah"
                              >
                                <Plus className="w-3 h-3" />
                              </button>
                            </div>
                            <button
                              type="button"
                              onClick={() => removeFromCart(entry.product.id)}
                              className="text-stone-400 hover:text-marawa p-1"
                              aria-label="Hapus item"
                            >
                              <Trash2 className="w-4 h-4" />
                            </button>
                          </div>
                        </div>
                      </div>
                    ))}
                  </div>

                  <div className="p-4 rounded-xl bg-paper-warm border border-stone-200 space-y-3">
                    <div>
                      <label className="block text-xs font-semibold text-paper-ink mb-1">
                        Nama Pemesan (Opsional)
                      </label>
                      <input
                        type="text"
                        value={buyerName}
                        onChange={(e) => setBuyerName(e.target.value)}
                        placeholder="Nama Anda"
                        className="w-full px-3 py-2 text-sm rounded-lg border border-stone-300 bg-white"
                      />
                    </div>
                    <div>
                      <label className="block text-xs font-semibold text-paper-ink mb-1">
                        Catatan Pengiriman / Ukuran
                      </label>
                      <input
                        type="text"
                        value={buyerNote}
                        onChange={(e) => setBuyerNote(e.target.value)}
                        placeholder="Contoh: Ambil di Pakan Sinayan / Kirim via JNE"
                        className="w-full px-3 py-2 text-sm rounded-lg border border-stone-300 bg-white"
                      />
                    </div>
                  </div>
                </>
              )}
            </div>

            {cart.length > 0 && (
              <div className="p-5 bg-white border-t border-stone-200 space-y-3">
                <div className="flex items-center justify-between">
                  <span className="text-sm text-paper-muted">Estimasi Total ({totalItems} item)</span>
                  <span className="font-serif text-xl font-bold text-paper-ink">
                    {formatRupiah(totalAmount)}
                  </span>
                </div>

                <div className="space-y-2">
                  {Object.entries(groupedByArtisan).map(([wa, entries]) => (
                    <a
                      key={wa}
                      href={buildCheckoutLink(wa, entries)}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="w-full inline-flex items-center justify-center gap-2 px-4 py-2.5 rounded-lg bg-emeraldNagari hover:bg-emeraldNagari-light text-white text-sm font-semibold transition-colors"
                    >
                      <MessageCircle className="w-4 h-4 text-amber-300" />
                      Pesan via WhatsApp ({entries[0].product.artisanName})
                    </a>
                  ))}
                </div>
              </div>
            )}
          </div>
        </div>
      )}

      <SongketSectionDivider label="Peta Kemitraan & Rantai Pasok" className="pt-4" />

      {/* Pemetaan Kemitraan UMKM (UMKM Partnership Mapping) */}
      <section className="space-y-5">
        <div className="max-w-3xl space-y-1.5">
          <div className="text-xs font-bold uppercase tracking-[0.2em] text-tanahLiek inline-flex items-center gap-1.5">
            <Handshake className="w-4 h-4 text-songket" />
            UMKM Partnership Mapping · Pilar 2
          </div>
          <h2 className="font-serif text-2xl sm:text-3xl font-bold text-paper-ink">
            Jejaring Kemitraan Bahan Baku hingga Mitra Pasar
          </h2>
          <p className="text-sm text-paper-muted">
            Visualisasi alur kemitraan yang menghubungkan pemasok lokal, perajin &amp; pengolah
            UMKM Nagari Guguak Tabek Sarojo, serta mitra pemasaran regional.
          </p>
        </div>

        <div className="grid grid-cols-1 lg:grid-cols-2 gap-5">
          {partnerships.map((prt) => (
            <div
              key={prt.id}
              className="bg-white border border-stone-200 rounded-2xl p-5 sm:p-6 shadow-sm space-y-4"
            >
              <div className="flex items-center justify-between gap-2 text-xs">
                <span className="px-2.5 py-0.5 rounded-full bg-songket-light text-songket font-bold">
                  {prt.sector}
                </span>
                <span className="text-paper-muted">{prt.jorong}</span>
              </div>

              {/* 3-Node Value Chain Flow */}
              <div className="grid grid-cols-1 sm:grid-cols-3 gap-2.5 items-stretch">
                <div className="p-3 rounded-xl bg-tanahLiek-soft/70 border border-tanahLiek/25 text-xs">
                  <div className="text-[10px] font-bold uppercase text-tanahLiek">
                    1. Pemasok Bahan
                  </div>
                  <div className="font-semibold text-paper-ink mt-1 leading-snug">
                    {prt.supplierName}
                  </div>
                  <div className="text-[11px] text-paper-muted mt-1">{prt.supplierRole}</div>
                </div>

                <div className="p-3 rounded-xl bg-emeraldNagari text-white text-xs">
                  <div className="text-[10px] font-bold uppercase text-amber-300">
                    2. Perajin / Pengolah
                  </div>
                  <div className="font-serif font-bold mt-1 leading-snug">
                    {prt.umkmName}
                  </div>
                </div>

                <div className="p-3 rounded-xl bg-paper-warm border border-emeraldNagari/30 text-xs">
                  <div className="text-[10px] font-bold uppercase text-emeraldNagari">
                    3. Mitra Pasar
                  </div>
                  <div className="font-semibold text-paper-ink mt-1 leading-snug">
                    {prt.marketPartner}
                  </div>
                  <div className="text-[11px] text-paper-muted mt-1">{prt.marketRole}</div>
                </div>
              </div>

              <p className="text-xs sm:text-sm text-stone-700 leading-relaxed">
                {prt.valueChainSummary}
              </p>

              <div className="flex flex-wrap items-center gap-2 pt-2 border-t border-stone-100">
                <a
                  href={buildWhatsappUrl(
                    prt.whatsapp,
                    `Assalamu'alaikum, saya tertarik menjalin kemitraan/pemesanan dengan ${prt.umkmName}.`
                  )}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-lg bg-emeraldNagari hover:bg-emeraldNagari-light text-white text-xs font-semibold"
                >
                  <MessageCircle className="w-3.5 h-3.5" />
                  Jalin Kemitraan via WA
                </a>
                <a
                  href={buildGoogleMapsDirectionsUrl(prt.lat, prt.lng)}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-lg border border-stone-300 bg-paper text-xs font-semibold hover:bg-stone-100"
                >
                  <Navigation className="w-3.5 h-3.5 text-songket" />
                  Titik Lokasi
                </a>
              </div>
            </div>
          ))}
        </div>
      </section>

      {/* Modal Tambah UMKM Mandiri */}
      <SubmitLocationModal
        open={submitModalOpen}
        onClose={() => setSubmitModalOpen(false)}
        defaultType="UMKM"
      />
    </div>
  );
}
