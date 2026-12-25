"use client";

import { useState } from "react";
import Link from "next/link";
import {
  Clock,
  Ticket,
  MapPin,
  Navigation,
  ArrowRight,
  PlusCircle,
  Search,
  Users,
  MessageCircle,
} from "lucide-react";
import {
  TOURISM_CATEGORIES,
  type TourismSpotItem,
  type TourismStakeholderItem,
} from "@/lib/seed-data";
import { buildGoogleMapsDirectionsUrl, buildWhatsappUrl } from "@/lib/utils";
import { SubmitLocationModal } from "./SubmitLocationModal";
import { DigitalGuidebook } from "./DigitalGuidebook";
import { SongketSectionDivider } from "./MinangHeritageOrnaments";

export function WisataCatalogClient({
  initialSpots,
  stakeholders,
}: {
  initialSpots: TourismSpotItem[];
  stakeholders: TourismStakeholderItem[];
}) {
  const [selectedCat, setSelectedCat] = useState("Semua");
  const [search, setSearch] = useState("");
  const [submitOpen, setSubmitOpen] = useState(false);

  const filtered = initialSpots.filter((spot) => {
    const matchCat = selectedCat === "Semua" || spot.category === selectedCat;
    const q = search.trim().toLowerCase();
    const matchQ =
      !q ||
      spot.name.toLowerCase().includes(q) ||
      spot.jorong.toLowerCase().includes(q) ||
      spot.description.toLowerCase().includes(q);
    return matchCat && matchQ;
  });

  return (
    <div className="space-y-8">
      {/* Filter & Citizen Submit Bar */}
      <div className="bg-white border border-stone-200 rounded-2xl p-4 sm:p-5 shadow-sm space-y-4">
        <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-4">
          <div className="flex flex-wrap items-center gap-2">
            {["Semua", ...TOURISM_CATEGORIES].map((cat) => (
              <button
                key={cat}
                type="button"
                onClick={() => setSelectedCat(cat)}
                className={`px-3.5 py-2 rounded-lg text-xs sm:text-sm font-semibold border transition-colors ${
                  selectedCat === cat
                    ? "bg-emeraldNagari text-white border-emeraldNagari"
                    : "bg-paper text-stone-700 border-stone-200 hover:border-emeraldNagari/50"
                }`}
              >
                {cat}
              </button>
            ))}
          </div>

          <button
            type="button"
            onClick={() => setSubmitOpen(true)}
            className="inline-flex items-center justify-center gap-2 px-4 py-2.5 rounded-lg bg-songket hover:bg-songket-gold text-white text-xs sm:text-sm font-semibold transition-colors shrink-0"
          >
            <PlusCircle className="w-4 h-4" />
            Ajukan Destinasi Wisata / Eduwisata Baru
          </button>
        </div>

        <div className="relative max-w-md">
          <Search className="w-4 h-4 text-stone-400 absolute left-3 top-1/2 -translate-y-1/2" />
          <input
            type="text"
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            placeholder="Cari Jembatan Gantung, sentra emas, trekking sawah…"
            className="w-full pl-9 pr-3 py-2 text-sm rounded-lg border border-stone-300 bg-paper focus:outline-none focus:border-emeraldNagari"
          />
        </div>
      </div>

      {/* Editorial Cards */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-7">
        {filtered.map((spot) => (
          <article
            key={spot.id}
            className="bg-white border border-stone-200 rounded-2xl overflow-hidden shadow-sm hover:shadow-md hover:border-emeraldNagari/50 transition-all flex flex-col"
          >
            <Link
              href={`/wisata/${spot.slug}`}
              className="relative h-64 overflow-hidden bg-stone-100 block group"
            >
              <img
                src={spot.imageUrl}
                alt={spot.name}
                className="w-full h-full object-cover group-hover:scale-105 transition-transform duration-500"
              />
              <span className="absolute top-3.5 left-3.5 px-3 py-1 rounded-md bg-emeraldNagari/90 text-white text-xs font-semibold">
                {spot.category}
              </span>
            </Link>

            <div className="p-6 flex-1 flex flex-col justify-between space-y-5">
              <div className="space-y-2.5">
                <div className="text-xs font-semibold text-songket flex items-center gap-1.5">
                  <MapPin className="w-3.5 h-3.5" />
                  {spot.jorong} · {spot.address}
                </div>
                <Link href={`/wisata/${spot.slug}`}>
                  <h2 className="font-serif text-2xl font-bold text-paper-ink hover:text-emeraldNagari transition-colors leading-snug">
                    {spot.name}
                  </h2>
                </Link>
                <p className="text-sm text-stone-700 leading-relaxed">
                  {spot.description}
                </p>
              </div>

              <div className="space-y-4">
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5 p-3.5 rounded-xl bg-paper-warm border border-stone-200 text-xs">
                  <div className="flex items-start gap-2">
                    <Clock className="w-4 h-4 text-emeraldNagari shrink-0 mt-0.5" />
                    <div>
                      <div className="text-paper-muted">Jam Buka</div>
                      <div className="font-semibold text-paper-ink">{spot.openHours}</div>
                    </div>
                  </div>
                  <div className="flex items-start gap-2">
                    <Ticket className="w-4 h-4 text-songket shrink-0 mt-0.5" />
                    <div>
                      <div className="text-paper-muted">Estimasi Biaya</div>
                      <div className="font-semibold text-paper-ink">{spot.ticketInfo}</div>
                    </div>
                  </div>
                </div>

                <div className="flex flex-wrap items-center gap-2.5">
                  <Link
                    href={`/wisata/${spot.slug}`}
                    className="flex-1 inline-flex items-center justify-center gap-2 px-4 py-2.5 rounded-lg bg-emeraldNagari hover:bg-emeraldNagari-light text-white text-xs sm:text-sm font-semibold transition-colors"
                  >
                    Detail &amp; Reservasi Pemandu
                    <ArrowRight className="w-4 h-4" />
                  </Link>
                  <a
                    href={buildGoogleMapsDirectionsUrl(spot.lat, spot.lng)}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="inline-flex items-center justify-center gap-1.5 px-4 py-2.5 rounded-lg border border-stone-300 bg-paper hover:bg-stone-100 text-paper-ink text-xs sm:text-sm font-semibold transition-colors"
                  >
                    <Navigation className="w-4 h-4 text-songket" />
                    Arahkan via Google Maps
                  </a>
                </div>
              </div>
            </div>
          </article>
        ))}
      </div>

      <SongketSectionDivider label="Jejaring Pengelola Wisata" className="pt-4" />

      {/* Pemetaan Jejaring Pengelola Wisata (Stakeholder Mapping) */}
      <section className="space-y-5">
        <div className="max-w-3xl space-y-1.5">
          <div className="text-xs font-bold uppercase tracking-[0.2em] text-songket inline-flex items-center gap-1.5">
            <Users className="w-4 h-4" />
            Tourism Stakeholder Mapping · Pilar 1
          </div>
          <h2 className="font-serif text-2xl sm:text-3xl font-bold text-paper-ink">
            Jejaring Pengelola Wisata &amp; Pelaku Budaya Nagari
          </h2>
          <p className="text-sm text-paper-muted">
            Kolaborasi terpadu Pokdarwis, sanggar sulaman, pemandu jalur sawah, paguyuban kuliner,
            dan komunitas perajin emas Guguak Tabek Sarojo.
          </p>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-5">
          {stakeholders.map((stk) => (
            <div
              key={stk.id}
              className="bg-white border border-stone-200 rounded-2xl p-5 shadow-sm flex flex-col justify-between space-y-4"
            >
              <div className="space-y-2">
                <div className="flex items-center justify-between gap-2 text-[11px]">
                  <span className="px-2.5 py-0.5 rounded-full bg-emeraldNagari-soft text-emeraldNagari font-bold">
                    {stk.organizationType}
                  </span>
                  <span className="text-paper-muted">{stk.jorong}</span>
                </div>
                <h3 className="font-serif text-lg font-bold text-paper-ink leading-snug">
                  {stk.name}
                </h3>
                <div className="text-xs font-semibold text-songket">{stk.role}</div>
                <p className="text-xs text-stone-700 leading-relaxed">{stk.description}</p>
                <div className="p-2.5 rounded-lg bg-paper-warm border border-stone-200 text-[11px] text-stone-700">
                  <strong>Mitra Kolaborasi:</strong> {stk.collaborationWith}
                </div>
              </div>

              <div className="flex items-center gap-2 pt-2 border-t border-stone-100">
                <a
                  href={buildWhatsappUrl(
                    stk.whatsapp,
                    `Assalamu'alaikum ${stk.name}, saya ingin berkoordinasi mengenai kunjungan wisata di Nagari Guguak Tabek Sarojo.`
                  )}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="flex-1 inline-flex items-center justify-center gap-1.5 px-3 py-2 rounded-lg bg-emeraldNagari hover:bg-emeraldNagari-light text-white text-xs font-semibold"
                >
                  <MessageCircle className="w-3.5 h-3.5" />
                  Hubungi via WA
                </a>
                <a
                  href={buildGoogleMapsDirectionsUrl(stk.lat, stk.lng)}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="inline-flex items-center justify-center gap-1 px-3 py-2 rounded-lg border border-stone-300 bg-paper text-xs font-semibold hover:bg-stone-100"
                >
                  <Navigation className="w-3.5 h-3.5 text-songket" />
                  Lokasi
                </a>
              </div>
            </div>
          ))}
        </div>
      </section>

      <SongketSectionDivider label="Buku Panduan Digital" className="pt-2" />

      {/* Digital Tourism Guidebook */}
      <DigitalGuidebook spots={initialSpots} />

      <SubmitLocationModal
        open={submitOpen}
        onClose={() => setSubmitOpen(false)}
        defaultType="WISATA"
      />
    </div>
  );
}
