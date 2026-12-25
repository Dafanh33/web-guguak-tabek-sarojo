"use client";

import { useState } from "react";
import { BookOpen, Printer, Share2, Check, Compass, Sparkles } from "lucide-react";
import type { TourismSpotItem } from "@/lib/seed-data";
import {
  BatikTanahLiekPattern,
  MinangCornerFrame,
  SongketSectionDivider,
} from "./MinangHeritageOrnaments";

const GUIDEBOOK_CHAPTERS = [
  {
    id: "pengantar",
    title: "Selayang Pandang",
    heading: "Pintu Gerbang IV Koto di Kaki Gunung Singgalang",
    content: [
      "Nagari Guguak Tabek Sarojo menyimpan perpaduan langka antara keahlian tempa emas tradisional, kehalusan sulaman benang emas Bundo Kanduang, udara sejuk 930 mdpl, serta kehangatan pasar rakyat Pakan Sinayan.",
      "Terhubung langsung dengan Kota Bukittinggi melalui Jembatan Gantung bersejarah, nagari ini menjadi persinggahan utama wisatawan sebelum melanjutkan penjelajahan ke Koto Gadang, Sianok Anam Suku, hingga Kelok 44 & Danau Maninjau.",
    ],
    tips: [
      "Waktu terbaik berkunjung: 06.30–10.30 WIB untuk kabut pagi dan suasana pasar hangat.",
      "Gunakan sepatu jalan nyaman bila berencana menempuh Jalur Trekking Sawah 3,2 km.",
      "Bawa uang tunai secukupnya untuk berbelanja langsung di dapur kuliner & bengkel warga.",
    ],
  },
  {
    id: "itinerary",
    title: "Rencana Sehari",
    heading: "Rute Wisata Satu Hari Penuh Makna",
    content: [
      "06.45 WIB — Menikmati kabut pagi dan fotografi lanskap di Jembatan Gantung Guguak Tabek Sarojo – Bukittinggi.",
      "08.00 WIB — Sarapan katupek gulai paku, bubur kampiun, dan dakak-dakak hangat di Wisata Kuliner Pasar Pakan Sinayan.",
      "10.00 WIB — Belajar langsung proses tempa ukiran emas Pucuak Rabuang dan mencoba jahit sulam benang emas bersama Bundo Kanduang.",
      "13.30 WIB — Trekking santai menyusuri sawah berundak dan kebun kopi rakyat di Jorong Guguak Tinggi dengan latar Gunung Singgalang.",
      "16.00 WIB — Singgah membeli oleh-oleh keripik balado, kopi bubuk lereng Singgalang, serta gula semut aren & jahe merah.",
    ],
    tips: [
      "Reservasi pemandu lokal Pokdarwis Sarojo Maju minimal H-1 untuk rombongan.",
      "Hormati adat dan busana sopan ketika berkunjung ke surau, rumah adat, dan bengkel keluarga.",
    ],
  },
  {
    id: "etika",
    title: "Etika & Kontak",
    heading: "Wisata Berkelanjutan & Informasi Penting",
    content: [
      "Setiap kunjungan Anda ke Nagari Guguak Tabek Sarojo mendukung kemandirian pengrajin lokal, pelestarian lingkungan lereng Singgalang, serta penguatan ekonomi masyarakat pascabencana.",
      "Kanal resmi promosi & dokumentasi nagari: Portal Kecamatan Tapak Koto (tapakkoto.vercel.app) serta jejaring sosial Pokdarwis Sarojo Maju.",
    ],
    tips: [
      "IGD UPTD Puskesmas IV Koto (24 Jam): 0752-625119",
      "BPBD Kabupaten Agam: 0752-76395",
      "Polsek IV Koto: 0752-625110",
    ],
  },
];

export function DigitalGuidebook({ spots }: { spots: TourismSpotItem[] }) {
  const [chapterIdx, setChapterIdx] = useState(0);
  const [copied, setCopied] = useState(false);

  const active = GUIDEBOOK_CHAPTERS[chapterIdx];

  function handleShare() {
    const url = typeof window !== "undefined" ? `${window.location.origin}/wisata#buku-panduan` : "";
    if (navigator.clipboard && url) {
      navigator.clipboard.writeText(url).catch(() => {});
      setCopied(true);
      setTimeout(() => setCopied(false), 2000);
    }
  }

  return (
    <section
      id="buku-panduan"
      className="relative rounded-2xl bg-paper border-2 border-songket/40 shadow-md overflow-hidden print-card"
    >
      <MinangCornerFrame color="#B45309" size={32} />

      {/* Header Buku Panduan berhias Motif Batik Tanah Liek & Sulam Emas */}
      <div className="relative bg-emeraldNagari text-white px-6 sm:px-10 py-8 overflow-hidden">
        <BatikTanahLiekPattern
          id="guidebook-header-batik"
          tone="gold"
          opacity={0.12}
          className="absolute inset-0"
        />
        <div className="relative z-10 flex flex-col md:flex-row md:items-center justify-between gap-4">
          <div className="space-y-1.5">
            <div className="inline-flex items-center gap-2 text-[11px] font-bold uppercase tracking-[0.22em] text-amber-300">
              <BookOpen className="w-4 h-4" />
              Buku Panduan Wisata Digital
            </div>
            <h2 className="font-serif text-2xl sm:text-3xl font-bold leading-snug">
              Majalah Perjalanan Nagari Guguak Tabek Sarojo
            </h2>
            <p className="text-xs sm:text-sm text-emerald-100 max-w-xl">
              Edisi Terintegrasi KKN-PPM UGM Periode II 2027 &ldquo;Tapak Koto&rdquo; · Siap dibaca
              interaktif, dibagikan, maupun dicetak sebagai panduan saku PDF.
            </p>
          </div>

          <div className="flex flex-wrap items-center gap-2 no-print">
            <button
              type="button"
              onClick={handleShare}
              className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-lg bg-white/10 hover:bg-white/20 border border-amber-300/40 text-xs font-semibold text-amber-200 transition-colors"
            >
              {copied ? <Check className="w-4 h-4" /> : <Share2 className="w-4 h-4" />}
              {copied ? "Tautan Tersalin" : "Bagikan Panduan"}
            </button>
            <button
              type="button"
              onClick={() => window.print()}
              className="inline-flex items-center gap-1.5 px-4 py-2 rounded-lg bg-songket-gold hover:bg-tanahLiek text-white text-xs font-semibold shadow transition-colors"
            >
              <Printer className="w-4 h-4" />
              Unduh / Cetak PDF
            </button>
          </div>
        </div>
      </div>

      {/* Isi Majalah Digital */}
      <div className="p-6 sm:p-10 space-y-6">
        <div className="flex flex-wrap gap-2 no-print">
          {GUIDEBOOK_CHAPTERS.map((ch, i) => (
            <button
              key={ch.id}
              type="button"
              onClick={() => setChapterIdx(i)}
              className={`px-4 py-2 rounded-full text-xs sm:text-sm font-semibold border transition-colors ${
                chapterIdx === i
                  ? "bg-tanahLiek text-white border-tanahLiek"
                  : "bg-white text-stone-700 border-stone-300 hover:border-songket"
              }`}
            >
              Bab 0{i + 1}: {ch.title}
            </button>
          ))}
        </div>

        <SongketSectionDivider label={`Bab 0${chapterIdx + 1} · ${active.title}`} />

        <div className="grid grid-cols-1 lg:grid-cols-12 gap-7 items-start">
          <div className="lg:col-span-7 space-y-4">
            <h3 className="font-serif text-2xl font-bold text-paper-ink leading-snug">
              {active.heading}
            </h3>
            <div className="space-y-3 text-sm sm:text-base text-stone-700 leading-relaxed">
              {active.content.map((para) => (
                <p key={para}>{para}</p>
              ))}
            </div>
          </div>

          <div className="lg:col-span-5 bg-paper-warm border border-songket/30 rounded-2xl p-5 space-y-3">
            <div className="inline-flex items-center gap-1.5 text-xs font-bold uppercase tracking-wider text-songket">
              <Sparkles className="w-4 h-4" />
              Catatan Penting Pelancong
            </div>
            <ul className="space-y-2.5 text-xs sm:text-sm text-stone-700 leading-relaxed">
              {active.tips.map((tip) => (
                <li key={tip} className="flex items-start gap-2">
                  <Compass className="w-4 h-4 text-emeraldNagari shrink-0 mt-0.5" />
                  <span>{tip}</span>
                </li>
              ))}
            </ul>
            <div className="pt-3 border-t border-stone-200 text-[11px] text-paper-muted">
              Total Destinasi Tercatat: <strong>{spots.length} objek wisata &amp; agrowisata</strong> ·
              Ikuti promosi digital nagari melalui Portal Tapak Koto.
            </div>
          </div>
        </div>
      </div>
    </section>
  );
}
