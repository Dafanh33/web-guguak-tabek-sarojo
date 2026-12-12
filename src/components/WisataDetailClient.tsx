"use client";

import { useState } from "react";
import dynamic from "next/dynamic";
import {
  Navigation,
  ExternalLink,
  Users,
  Calendar,
  MessageCircle,
  MapPin,
} from "lucide-react";
import type { TourismSpotItem } from "@/lib/seed-data";
import {
  buildGoogleMapsDirectionsUrl,
  buildWhatsappUrl,
} from "@/lib/utils";
import { GoogleMapsClaimModal } from "./GoogleMapsClaimModal";

const LeafletMiniView = dynamic(() => import("./LeafletMiniView"), {
  ssr: false,
  loading: () => (
    <div className="h-60 rounded-xl bg-stone-200/70 animate-pulse flex items-center justify-center text-xs text-stone-500">
      Memuat peta destinasi…
    </div>
  ),
});

export function WisataDetailClient({ spot }: { spot: TourismSpotItem }) {
  const [visitorName, setVisitorName] = useState("");
  const [visitDate, setVisitDate] = useState("");
  const [groupSize, setGroupSize] = useState("4");
  const [notes, setNotes] = useState("");
  const [claimOpen, setClaimOpen] = useState(false);

  function handleBookingSubmit(e: React.FormEvent) {
    e.preventDefault();
    const message = [
      `Assalamu'alaikum Pokdarwis Nagari Guguak Tabek Sarojo,`,
      `Saya ingin melakukan reservasi pemandu wisata lokal untuk destinasi: *${spot.name}*.`,
      "",
      `• Nama Pengunjung: ${visitorName || "-"}`,
      `• Rencana Tanggal: ${visitDate || "Menyesuaikan"}`,
      `• Jumlah Rombongan: ${groupSize} orang`,
      notes ? `• Catatan Tambahan: ${notes}` : "",
      "",
      "Mohon informasi ketersediaan pemandu dan paket eduwisata. Terima kasih!",
    ]
      .filter(Boolean)
      .join("\n");

    window.open(buildWhatsappUrl(spot.contactWhatsapp, message), "_blank");
  }

  return (
    <div className="space-y-6">
      {/* Mini Map Card */}
      <div className="bg-white border border-stone-200 rounded-2xl p-5 space-y-3.5 shadow-sm">
        <div className="flex items-start justify-between gap-2">
          <div>
            <h3 className="font-serif font-bold text-lg text-paper-ink flex items-center gap-1.5">
              <MapPin className="w-4 h-4 text-emeraldNagari" />
              Lokasi &amp; Navigasi
            </h3>
            <p className="text-xs text-paper-muted mt-0.5">{spot.address}</p>
          </div>
        </div>

        <LeafletMiniView
          lat={spot.lat}
          lng={spot.lng}
          title={spot.name}
          color="#064E3B"
          heightClass="h-56"
        />

        <div className="flex flex-col gap-2">
          <a
            href={buildGoogleMapsDirectionsUrl(spot.lat, spot.lng)}
            target="_blank"
            rel="noopener noreferrer"
            className="w-full inline-flex items-center justify-center gap-2 px-4 py-2.5 rounded-lg bg-emeraldNagari hover:bg-emeraldNagari-light text-white text-sm font-semibold transition-colors"
          >
            <Navigation className="w-4 h-4" />
            Arahkan via Google Maps
          </a>
          <button
            type="button"
            onClick={() => setClaimOpen(true)}
            className="w-full inline-flex items-center justify-center gap-2 px-4 py-2 rounded-lg border border-songket text-songket hover:bg-songket-light/50 text-xs font-semibold transition-colors"
          >
            <ExternalLink className="w-3.5 h-3.5" />
            Daftarkan/Klaim Titik Ini ke Google Maps Resmi
          </button>
        </div>
      </div>

      {/* Form Reservasi Pemandu Wisata Lokal (Pokdarwis) */}
      <div className="bg-white border border-stone-200 rounded-2xl p-5 sm:p-6 shadow-sm space-y-4">
        <div>
          <div className="text-[11px] uppercase tracking-[0.18em] text-songket font-bold">
            Pokdarwis Guguak Tabek Sarojo
          </div>
          <h3 className="font-serif text-xl font-bold text-paper-ink mt-0.5">
            Reservasi Pemandu Wisata Lokal
          </h3>
          <p className="text-xs text-paper-muted mt-1">
            Pesan pendampingan warga lokal untuk eduwisata perajin emas, trekking sawah, atau tur
            kuliner nagari.
          </p>
        </div>

        <form onSubmit={handleBookingSubmit} className="space-y-3.5">
          <div>
            <label className="block text-xs font-semibold text-paper-ink mb-1">
              Nama Lengkap / Instansi *
            </label>
            <input
              type="text"
              required
              value={visitorName}
              onChange={(e) => setVisitorName(e.target.value)}
              placeholder="Contoh: Rombongan Keluarga / Sekolah"
              className="w-full px-3.5 py-2 text-sm rounded-lg border border-stone-300 bg-paper focus:outline-none focus:border-emeraldNagari"
            />
          </div>

          <div className="grid grid-cols-2 gap-3">
            <div>
              <label className="block text-xs font-semibold text-paper-ink mb-1 flex items-center gap-1">
                <Calendar className="w-3.5 h-3.5 text-emeraldNagari" />
                Tanggal Kunjungan
              </label>
              <input
                type="date"
                required
                value={visitDate}
                onChange={(e) => setVisitDate(e.target.value)}
                className="w-full px-3 py-2 text-sm rounded-lg border border-stone-300 bg-paper focus:outline-none focus:border-emeraldNagari"
              />
            </div>

            <div>
              <label className="block text-xs font-semibold text-paper-ink mb-1 flex items-center gap-1">
                <Users className="w-3.5 h-3.5 text-songket" />
                Jumlah Orang
              </label>
              <input
                type="number"
                min={1}
                max={100}
                value={groupSize}
                onChange={(e) => setGroupSize(e.target.value)}
                className="w-full px-3 py-2 text-sm rounded-lg border border-stone-300 bg-paper focus:outline-none focus:border-emeraldNagari"
              />
            </div>
          </div>

          <div>
            <label className="block text-xs font-semibold text-paper-ink mb-1">
              Kebutuhan Khusus / Paket
            </label>
            <textarea
              rows={2}
              value={notes}
              onChange={(e) => setNotes(e.target.value)}
              placeholder="Contoh: Ingin mencoba demo sulam benang emas & sarapan di Pakan Sinayan"
              className="w-full px-3.5 py-2 text-sm rounded-lg border border-stone-300 bg-paper focus:outline-none focus:border-emeraldNagari"
            />
          </div>

          <button
            type="submit"
            className="w-full inline-flex items-center justify-center gap-2 px-4 py-2.5 rounded-lg bg-songket hover:bg-songket-gold text-white text-sm font-semibold transition-colors"
          >
            <MessageCircle className="w-4 h-4" />
            Kirim Reservasi ke Pokdarwis via WhatsApp
          </button>
        </form>
      </div>

      <GoogleMapsClaimModal
        open={claimOpen}
        onClose={() => setClaimOpen(false)}
        title={spot.name}
        lat={spot.lat}
        lng={spot.lng}
        address={spot.address}
      />
    </div>
  );
}
