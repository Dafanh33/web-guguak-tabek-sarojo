"use client";

import { useState } from "react";
import { X, ExternalLink, Copy, Check, MapPin, CheckCircle2 } from "lucide-react";
import { buildGoogleMapsContributeUrl } from "@/lib/utils";

interface GoogleMapsClaimModalProps {
  open: boolean;
  onClose: () => void;
  title: string;
  lat: number;
  lng: number;
  address?: string;
}

export function GoogleMapsClaimModal({
  open,
  onClose,
  title,
  lat,
  lng,
  address,
}: GoogleMapsClaimModalProps) {
  const [copied, setCopied] = useState(false);

  if (!open) return null;

  const coordText = `${lat.toFixed(6)}, ${lng.toFixed(6)}`;
  const mapsUrl = buildGoogleMapsContributeUrl(lat, lng);

  async function copyCoords() {
    try {
      await navigator.clipboard.writeText(coordText);
      setCopied(true);
      setTimeout(() => setCopied(false), 2000);
    } catch {}
  }

  return (
    <div className="fixed inset-0 z-50 bg-paper-ink/60 backdrop-blur-sm flex items-center justify-center p-4">
      <div className="bg-paper border border-stone-300 rounded-2xl max-w-lg w-full shadow-2xl overflow-hidden">
        <div className="bg-emeraldNagari text-white px-6 py-4 flex items-center justify-between">
          <div>
            <div className="text-[11px] uppercase tracking-[0.16em] text-amber-300 font-semibold">
              Panduan Indeksasi Publik
            </div>
            <h3 className="font-serif text-lg font-bold">
              Daftarkan / Klaim ke Google Maps Resmi
            </h3>
          </div>
          <button
            type="button"
            onClick={onClose}
            className="p-1.5 rounded-lg hover:bg-emeraldNagari-dark"
            aria-label="Tutup panduan"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        <div className="p-6 space-y-5">
          <div className="p-4 rounded-xl bg-paper-warm border border-stone-200 space-y-1.5">
            <div className="font-serif font-bold text-base text-paper-ink">{title}</div>
            {address && <div className="text-xs text-paper-muted">{address}</div>}
            <div className="flex items-center justify-between pt-2">
              <span className="inline-flex items-center gap-1.5 text-xs font-mono text-emeraldNagari font-semibold">
                <MapPin className="w-3.5 h-3.5" />
                {coordText}
              </span>
              <button
                type="button"
                onClick={copyCoords}
                className="inline-flex items-center gap-1 text-xs px-2.5 py-1 rounded-md border border-stone-300 bg-white hover:bg-stone-50 font-medium"
              >
                {copied ? (
                  <>
                    <Check className="w-3.5 h-3.5 text-emeraldNagari" />
                    Tersalin
                  </>
                ) : (
                  <>
                    <Copy className="w-3.5 h-3.5" />
                    Salin Koordinat
                  </>
                )}
              </button>
            </div>
          </div>

          <div className="space-y-3">
            <div className="text-xs font-bold uppercase tracking-wider text-songket">
              3 Langkah Mudah Agar Usaha / Wisata Terindeks Permanen di Google Maps
            </div>
            <ol className="space-y-3 text-sm text-stone-700">
              <li className="flex items-start gap-3">
                <span className="w-6 h-6 rounded-full bg-emeraldNagari text-white text-xs font-bold flex items-center justify-center shrink-0 mt-0.5">
                  1
                </span>
                <div>
                  <strong>Buka Titik di Google Maps:</strong> Klik tombol di bawah ini untuk
                  langsung membuka koordinat presisi lokasi Anda pada tampilan zoom 18x di Google
                  Maps.
                </div>
              </li>
              <li className="flex items-start gap-3">
                <span className="w-6 h-6 rounded-full bg-emeraldNagari text-white text-xs font-bold flex items-center justify-center shrink-0 mt-0.5">
                  2
                </span>
                <div>
                  <strong>Pilih &ldquo;Tambahkan Tempat yang Belum Ada&rdquo;:</strong> Tekan lama
                  titik lokasi di peta (atau klik menu <em>Kontribusi → Tambah Tempat</em>), lalu
                  masukkan nama usaha/wisata, kategori, jam buka, dan nomor WhatsApp aktif.
                </div>
              </li>
              <li className="flex items-start gap-3">
                <span className="w-6 h-6 rounded-full bg-emeraldNagari text-white text-xs font-bold flex items-center justify-center shrink-0 mt-0.5">
                  3
                </span>
                <div>
                  <strong>Unggah Foto Asli & Verifikasi Profil Bisnis:</strong> Unggah 2–3 foto
                  tampak depan usaha/wisata agar cepat disetujui Google (biasanya 1–3 hari kerja)
                  dan muncul di pencarian wisatawan seluruh dunia.
                </div>
              </li>
            </ol>
          </div>

          <div className="flex flex-col sm:flex-row gap-2.5 pt-2">
            <a
              href={mapsUrl}
              target="_blank"
              rel="noopener noreferrer"
              className="flex-1 inline-flex items-center justify-center gap-2 px-4 py-2.5 rounded-lg bg-emeraldNagari hover:bg-emeraldNagari-light text-white font-semibold text-sm transition-colors"
            >
              <ExternalLink className="w-4 h-4" />
              Buka Google Maps di Titik Ini
            </a>
            <button
              type="button"
              onClick={onClose}
              className="inline-flex items-center justify-center gap-1.5 px-4 py-2.5 rounded-lg border border-stone-300 bg-white hover:bg-stone-50 text-sm font-medium text-paper-ink"
            >
              <CheckCircle2 className="w-4 h-4 text-emeraldNagari" />
              Saya Mengerti
            </button>
          </div>
        </div>
      </div>
    </div>
  );
}
