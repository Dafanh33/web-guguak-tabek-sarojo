"use client";

import { useState } from "react";
import dynamic from "next/dynamic";
import { MessageCircle, Navigation, ExternalLink, MapPin } from "lucide-react";
import type { UmkmProductItem } from "@/lib/seed-data";
import {
  buildGoogleMapsDirectionsUrl,
  buildWhatsappUrl,
  formatRupiah,
} from "@/lib/utils";
import { GoogleMapsClaimModal } from "./GoogleMapsClaimModal";

const LeafletMiniView = dynamic(() => import("./LeafletMiniView"), {
  ssr: false,
  loading: () => (
    <div className="h-56 rounded-xl bg-stone-200/70 animate-pulse flex items-center justify-center text-xs text-stone-500">
      Memuat lokasi bengkel/toko…
    </div>
  ),
});

export function UmkmDetailActions({ product }: { product: UmkmProductItem }) {
  const [claimOpen, setClaimOpen] = useState(false);

  const waMessage = `Assalamu'alaikum ${product.artisanName}, saya tertarik dengan produk "${product.name}" (${formatRupiah(product.price)} / ${product.unit}) dari Portal Resmi Nagari Guguak Tabek Sarojo. Mohon informasi ketersediaan dan pemesanan.`;

  return (
    <div className="space-y-6">
      <div className="flex flex-col sm:flex-row gap-3">
        <a
          href={buildWhatsappUrl(product.whatsapp, waMessage)}
          target="_blank"
          rel="noopener noreferrer"
          className="flex-1 inline-flex items-center justify-center gap-2 px-5 py-3 rounded-xl bg-emeraldNagari hover:bg-emeraldNagari-light text-white font-semibold text-sm shadow-sm transition-colors"
        >
          <MessageCircle className="w-4 h-4 text-amber-300" />
          Pesan Langsung via WhatsApp
        </a>
        <a
          href={buildGoogleMapsDirectionsUrl(product.lat, product.lng)}
          target="_blank"
          rel="noopener noreferrer"
          className="inline-flex items-center justify-center gap-2 px-5 py-3 rounded-xl border border-stone-300 bg-white hover:bg-stone-50 text-paper-ink font-semibold text-sm transition-colors"
        >
          <Navigation className="w-4 h-4 text-songket" />
          Rute Google Maps
        </a>
      </div>

      <div className="bg-white border border-stone-200 rounded-2xl p-5 space-y-3">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <div>
            <h3 className="font-serif font-bold text-base text-paper-ink flex items-center gap-1.5">
              <MapPin className="w-4 h-4 text-songket" />
              Lokasi Bengkel / Kios UMKM
            </h3>
            <p className="text-xs text-paper-muted mt-0.5">
              {product.address} · {product.jorong}
            </p>
          </div>
          <button
            type="button"
            onClick={() => setClaimOpen(true)}
            className="inline-flex items-center gap-1.5 text-xs font-semibold text-songket hover:underline"
          >
            <ExternalLink className="w-3.5 h-3.5" />
            Klaim di Google Maps Resmi
          </button>
        </div>

        <LeafletMiniView
          lat={product.lat}
          lng={product.lng}
          title={product.artisanName}
          color="#B45309"
          heightClass="h-56"
        />
      </div>

      <GoogleMapsClaimModal
        open={claimOpen}
        onClose={() => setClaimOpen(false)}
        title={`${product.artisanName} — ${product.name}`}
        lat={product.lat}
        lng={product.lng}
        address={product.address}
      />
    </div>
  );
}
