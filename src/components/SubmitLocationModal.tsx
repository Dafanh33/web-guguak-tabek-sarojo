"use client";

import { useState, useEffect } from "react";
import dynamic from "next/dynamic";
import {
  X,
  MapPin,
  Crosshair,
  Link2,
  CheckCircle2,
  Loader2,
  Store,
  Mountain,
} from "lucide-react";
import {
  JORONG_LIST,
  NAGARI_COORDS,
  TOURISM_CATEGORIES,
  UMKM_CATEGORIES,
  type PinType,
} from "@/lib/seed-data";
import { parseGoogleMapsCoords } from "@/lib/utils";
import { ImageUploader } from "./ImageUploader";

const LeafletMiniPicker = dynamic(() => import("./LeafletMiniPicker"), {
  ssr: false,
  loading: () => (
    <div className="h-60 rounded-xl bg-stone-200/70 animate-pulse flex items-center justify-center text-xs text-stone-500">
      Memuat peta penitikan interaktif…
    </div>
  ),
});

interface SubmitLocationModalProps {
  open: boolean;
  onClose: () => void;
  defaultType?: PinType;
  initialLat?: number;
  initialLng?: number;
  onSubmitted?: () => void;
}

export function SubmitLocationModal({
  open,
  onClose,
  defaultType = "UMKM",
  initialLat,
  initialLng,
  onSubmitted,
}: SubmitLocationModalProps) {
  const [type, setType] = useState<PinType>(defaultType);
  const [title, setTitle] = useState("");
  const [subCategory, setSubCategory] = useState<string>(
    defaultType === "UMKM" ? UMKM_CATEGORIES[0] : TOURISM_CATEGORIES[0]
  );
  const [jorong, setJorong] = useState<string>(JORONG_LIST[2]);
  const [address, setAddress] = useState("");
  const [submitterName, setSubmitterName] = useState("");
  const [whatsapp, setWhatsapp] = useState("");
  const [priceOrTicket, setPriceOrTicket] = useState("");
  const [description, setDescription] = useState("");
  const [imageUrl, setImageUrl] = useState("");
  const [lat, setLat] = useState<number>(initialLat ?? NAGARI_COORDS.lat);
  const [lng, setLng] = useState<number>(initialLng ?? NAGARI_COORDS.lng);
  const [mapsPaste, setMapsPaste] = useState("");
  const [gpsStatus, setGpsStatus] = useState<string | null>(null);
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [successMessage, setSuccessMessage] = useState<string | null>(null);

  useEffect(() => {
    if (open) {
      setType(defaultType);
      setSubCategory(
        defaultType === "UMKM" ? UMKM_CATEGORIES[0] : TOURISM_CATEGORIES[0]
      );
      if (typeof initialLat === "number" && typeof initialLng === "number") {
        setLat(initialLat);
        setLng(initialLng);
      }
      setError(null);
      setSuccessMessage(null);
    }
  }, [open, defaultType, initialLat, initialLng]);

  if (!open) return null;

  function handleTypeSwitch(next: PinType) {
    setType(next);
    setSubCategory(
      next === "UMKM" ? UMKM_CATEGORIES[0] : TOURISM_CATEGORIES[0]
    );
  }

  function handleUseGps() {
    if (!navigator.geolocation) {
      setGpsStatus("Browser tidak mendukung GPS. Silakan klik titik langsung di peta.");
      return;
    }
    setGpsStatus("Mengambil koordinat GPS perangkat Anda…");
    navigator.geolocation.getCurrentPosition(
      (pos) => {
        const nextLat = Number(pos.coords.latitude.toFixed(6));
        const nextLng = Number(pos.coords.longitude.toFixed(6));
        setLat(nextLat);
        setLng(nextLng);
        setGpsStatus(`Berhasil mengunci lokasi GPS (${nextLat}, ${nextLng}).`);
      },
      () => {
        setGpsStatus(
          "Izin lokasi ditolak atau GPS tidak aktif. Silakan klik peta atau tempel link Google Maps."
        );
      },
      { enableHighAccuracy: true, timeout: 10000 }
    );
  }

  function handleApplyMapsLink() {
    const parsed = parseGoogleMapsCoords(mapsPaste);
    if (!parsed) {
      setGpsStatus(
        "Koordinat tidak terbaca. Tempel link Google Maps yang memuat @lat,lng atau ketik misal: -0.3138, 100.3595"
      );
      return;
    }
    setLat(Number(parsed.lat.toFixed(6)));
    setLng(Number(parsed.lng.toFixed(6)));
    setGpsStatus(
      `Koordinat berhasil dibaca: ${parsed.lat.toFixed(6)}, ${parsed.lng.toFixed(6)}.`
    );
  }

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    setError(null);

    if (!title.trim() || !description.trim()) {
      setError("Mohon lengkapi nama tempat dan deskripsi singkat.");
      return;
    }

    setSubmitting(true);
    try {
      const res = await fetch("/api/submissions", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          title,
          type,
          subCategory,
          jorong,
          address: address || jorong,
          submitterName: submitterName || title,
          whatsapp,
          priceOrTicket,
          description,
          imageUrl,
          lat,
          lng,
        }),
      });
      const data = await res.json();
      if (!res.ok) {
        throw new Error(data.error || "Gagal mengirim pengajuan.");
      }

      setSuccessMessage(
        data.message ||
          "Pengajuan titik lokasi berhasil dikirim! Menunggu persetujuan Wali Nagari / Tim KKN."
      );
      onSubmitted?.();
    } catch (err) {
      setError(err instanceof Error ? err.message : "Gagal mengirim data.");
    } finally {
      setSubmitting(false);
    }
  }

  function resetAndClose() {
    setTitle("");
    setAddress("");
    setSubmitterName("");
    setWhatsapp("");
    setPriceOrTicket("");
    setDescription("");
    setImageUrl("");
    setMapsPaste("");
    setGpsStatus(null);
    setSuccessMessage(null);
    setError(null);
    onClose();
  }

  const categories = type === "UMKM" ? UMKM_CATEGORIES : TOURISM_CATEGORIES;

  return (
    <div className="fixed inset-0 z-50 bg-paper-ink/60 backdrop-blur-sm flex items-center justify-center p-3 sm:p-5 overflow-y-auto">
      <div className="bg-paper border border-stone-300 rounded-2xl max-w-3xl w-full shadow-2xl overflow-hidden my-auto max-h-[92vh] flex flex-col">
        {/* Header */}
        <div className="bg-emeraldNagari text-white px-6 py-4 flex items-center justify-between shrink-0">
          <div>
            <div className="text-[11px] uppercase tracking-[0.18em] text-amber-300 font-semibold">
              Pemetaan Partisipatif Nagari
            </div>
            <h3 className="font-serif text-xl font-bold">
              Ajukan Titik Lokasi Baru ke Peta Nagari
            </h3>
          </div>
          <button
            type="button"
            onClick={resetAndClose}
            className="p-1.5 rounded-lg hover:bg-emeraldNagari-dark"
            aria-label="Tutup formulir"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        {/* Body */}
        <div className="overflow-y-auto p-6">
          {successMessage ? (
            <div className="py-8 text-center space-y-4">
              <div className="w-16 h-16 rounded-full bg-emeraldNagari-soft text-emeraldNagari mx-auto flex items-center justify-center">
                <CheckCircle2 className="w-9 h-9" />
              </div>
              <h4 className="font-serif text-2xl font-bold text-paper-ink">
                Pengajuan Diterima untuk Verifikasi
              </h4>
              <p className="text-sm text-paper-muted max-w-md mx-auto leading-relaxed">
                {successMessage} Setelah disetujui di Panel Admin Nagari, lokasi Anda akan langsung
                muncul di Peta Publik Nagari beserta tombol navigasi & klaim Google Maps.
              </p>
              <div className="inline-flex items-center gap-2 px-4 py-2 rounded-lg bg-paper-warm border border-stone-200 text-xs font-mono text-emeraldNagari">
                <MapPin className="w-4 h-4" />
                Koordinat Tercatat: {lat.toFixed(6)}, {lng.toFixed(6)} · Status: PENDING
              </div>
              <div className="pt-3">
                <button
                  type="button"
                  onClick={resetAndClose}
                  className="px-6 py-2.5 rounded-lg bg-emeraldNagari hover:bg-emeraldNagari-light text-white font-semibold text-sm"
                >
                  Selesai & Kembali
                </button>
              </div>
            </div>
          ) : (
            <form onSubmit={handleSubmit} className="space-y-6">
              {/* Pilihan Jenis Lokasi */}
              <div className="space-y-2">
                <label className="block text-sm font-semibold text-paper-ink">
                  Jenis Lokasi yang Diajukan
                </label>
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                  <button
                    type="button"
                    onClick={() => handleTypeSwitch("UMKM")}
                    className={`flex items-center gap-3 p-3.5 rounded-xl border text-left transition-all ${
                      type === "UMKM"
                        ? "border-songket bg-songket-light/50 ring-1 ring-songket"
                        : "border-stone-200 bg-white hover:border-stone-300"
                    }`}
                  >
                    <div className="w-10 h-10 rounded-lg bg-songket/15 text-songket flex items-center justify-center shrink-0">
                      <Store className="w-5 h-5" />
                    </div>
                    <div>
                      <div className="font-semibold text-sm text-paper-ink">
                        Sentra Emas / UMKM
                      </div>
                      <div className="text-xs text-paper-muted">
                        Bengkel emas, sulaman, kuliner, atau produk tani
                      </div>
                    </div>
                  </button>

                  <button
                    type="button"
                    onClick={() => handleTypeSwitch("WISATA")}
                    className={`flex items-center gap-3 p-3.5 rounded-xl border text-left transition-all ${
                      type === "WISATA"
                        ? "border-emeraldNagari bg-emeraldNagari-soft/70 ring-1 ring-emeraldNagari"
                        : "border-stone-200 bg-white hover:border-stone-300"
                    }`}
                  >
                    <div className="w-10 h-10 rounded-lg bg-emeraldNagari/15 text-emeraldNagari flex items-center justify-center shrink-0">
                      <Mountain className="w-5 h-5" />
                    </div>
                    <div>
                      <div className="font-semibold text-sm text-paper-ink">
                        Destinasi Wisata / Eduwisata
                      </div>
                      <div className="text-xs text-paper-muted">
                        Spot alam, jembatan, trekking, sanggar, atau kuliner
                      </div>
                    </div>
                  </button>
                </div>
              </div>

              {/* 3 Cara Penitikan Koordinat */}
              <div className="p-4 rounded-xl bg-paper-warm border border-stone-200 space-y-3.5">
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <div>
                    <div className="text-sm font-bold text-paper-ink flex items-center gap-1.5">
                      <MapPin className="w-4 h-4 text-songket" />
                      Tentukan Titik Koordinat Lokasi (3 Cara Mudah)
                    </div>
                    <p className="text-xs text-paper-muted">
                      Klik langsung di peta, geser pin, pakai GPS, atau tempel tautan Google Maps.
                    </p>
                  </div>
                  <button
                    type="button"
                    onClick={handleUseGps}
                    className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-emeraldNagari hover:bg-emeraldNagari-light text-white text-xs font-semibold transition-colors"
                  >
                    <Crosshair className="w-3.5 h-3.5" />
                    Gunakan Lokasi GPS Saya Saat Ini
                  </button>
                </div>

                {/* Paste Google Maps Link / Coords */}
                <div className="flex flex-col sm:flex-row gap-2">
                  <div className="relative flex-1">
                    <Link2 className="w-4 h-4 text-stone-400 absolute left-3 top-1/2 -translate-y-1/2" />
                    <input
                      type="text"
                      value={mapsPaste}
                      onChange={(e) => setMapsPaste(e.target.value)}
                      placeholder="Tempel link Google Maps atau koordinat (cth: -0.3138, 100.3595)"
                      className="w-full pl-9 pr-3 py-2 text-xs rounded-lg border border-stone-300 bg-white focus:outline-none focus:border-emeraldNagari"
                    />
                  </div>
                  <button
                    type="button"
                    onClick={handleApplyMapsLink}
                    className="px-3.5 py-2 rounded-lg border border-stone-300 bg-white hover:bg-stone-100 text-xs font-semibold text-paper-ink shrink-0"
                  >
                    Terapkan Link / Koordinat
                  </button>
                </div>

                {gpsStatus && (
                  <p className="text-xs text-emeraldNagari font-medium">{gpsStatus}</p>
                )}

                <LeafletMiniPicker
                  lat={lat}
                  lng={lng}
                  onChange={(nextLat, nextLng) => {
                    setLat(nextLat);
                    setLng(nextLng);
                  }}
                  heightClass="h-56"
                />

                <div className="grid grid-cols-2 gap-3 text-xs">
                  <div>
                    <label className="text-paper-muted font-medium">Latitude</label>
                    <input
                      type="number"
                      step="0.000001"
                      value={lat}
                      onChange={(e) => setLat(Number(e.target.value))}
                      className="mt-1 w-full px-3 py-1.5 rounded-md border border-stone-300 bg-white font-mono"
                    />
                  </div>
                  <div>
                    <label className="text-paper-muted font-medium">Longitude</label>
                    <input
                      type="number"
                      step="0.000001"
                      value={lng}
                      onChange={(e) => setLng(Number(e.target.value))}
                      className="mt-1 w-full px-3 py-1.5 rounded-md border border-stone-300 bg-white font-mono"
                    />
                  </div>
                </div>
              </div>

              {/* Detail Informasi */}
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <div>
                  <label className="block text-sm font-semibold text-paper-ink mb-1">
                    {type === "UMKM" ? "Nama Usaha / Produk UMKM *" : "Nama Destinasi Wisata *"}
                  </label>
                  <input
                    type="text"
                    required
                    value={title}
                    onChange={(e) => setTitle(e.target.value)}
                    placeholder={
                      type === "UMKM"
                        ? "Contoh: Bengkel Emas & Perak Pak Buyuang"
                        : "Contoh: Panorama Pematang Sawah Guguak"
                    }
                    className="w-full px-3.5 py-2.5 text-sm rounded-lg border border-stone-300 bg-white focus:outline-none focus:border-emeraldNagari"
                  />
                </div>

                <div>
                  <label className="block text-sm font-semibold text-paper-ink mb-1">
                    Kategori
                  </label>
                  <select
                    value={subCategory}
                    onChange={(e) => setSubCategory(e.target.value)}
                    className="w-full px-3.5 py-2.5 text-sm rounded-lg border border-stone-300 bg-white focus:outline-none focus:border-emeraldNagari"
                  >
                    {categories.map((cat) => (
                      <option key={cat} value={cat}>
                        {cat}
                      </option>
                    ))}
                  </select>
                </div>

                <div>
                  <label className="block text-sm font-semibold text-paper-ink mb-1">
                    Wilayah Jorong *
                  </label>
                  <select
                    value={jorong}
                    onChange={(e) => setJorong(e.target.value)}
                    className="w-full px-3.5 py-2.5 text-sm rounded-lg border border-stone-300 bg-white focus:outline-none focus:border-emeraldNagari"
                  >
                    {JORONG_LIST.map((j) => (
                      <option key={j} value={j}>
                        {j}
                      </option>
                    ))}
                  </select>
                </div>

                <div>
                  <label className="block text-sm font-semibold text-paper-ink mb-1">
                    Nomor WhatsApp Pengelola *
                  </label>
                  <input
                    type="tel"
                    required
                    value={whatsapp}
                    onChange={(e) => setWhatsapp(e.target.value)}
                    placeholder="Contoh: 081267401101"
                    className="w-full px-3.5 py-2.5 text-sm rounded-lg border border-stone-300 bg-white focus:outline-none focus:border-emeraldNagari"
                  />
                </div>

                <div>
                  <label className="block text-sm font-semibold text-paper-ink mb-1">
                    Nama Pemilik / Pengaju
                  </label>
                  <input
                    type="text"
                    value={submitterName}
                    onChange={(e) => setSubmitterName(e.target.value)}
                    placeholder="Nama perajin / pengelola"
                    className="w-full px-3.5 py-2.5 text-sm rounded-lg border border-stone-300 bg-white focus:outline-none focus:border-emeraldNagari"
                  />
                </div>

                <div>
                  <label className="block text-sm font-semibold text-paper-ink mb-1">
                    {type === "UMKM" ? "Estimasi Harga (Rp)" : "Estimasi Biaya / Tiket"}
                  </label>
                  <input
                    type="text"
                    value={priceOrTicket}
                    onChange={(e) => setPriceOrTicket(e.target.value)}
                    placeholder={
                      type === "UMKM" ? "Contoh: 50000" : "Contoh: Gratis / Parkir Rp 3.000"
                    }
                    className="w-full px-3.5 py-2.5 text-sm rounded-lg border border-stone-300 bg-white focus:outline-none focus:border-emeraldNagari"
                  />
                </div>
              </div>

              <div>
                <label className="block text-sm font-semibold text-paper-ink mb-1">
                  Alamat Lengkap / Patokan Lokasi
                </label>
                <input
                  type="text"
                  value={address}
                  onChange={(e) => setAddress(e.target.value)}
                  placeholder="Contoh: 100m timur Simpang Pasar Pakan Sinayan"
                  className="w-full px-3.5 py-2.5 text-sm rounded-lg border border-stone-300 bg-white focus:outline-none focus:border-emeraldNagari"
                />
              </div>

              <div>
                <label className="block text-sm font-semibold text-paper-ink mb-1">
                  Deskripsi Singkat Tempat / Produk *
                </label>
                <textarea
                  rows={3}
                  required
                  value={description}
                  onChange={(e) => setDescription(e.target.value)}
                  placeholder="Jelaskan keunikan produk, jam operasional, atau daya tarik wisata…"
                  className="w-full px-3.5 py-2.5 text-sm rounded-lg border border-stone-300 bg-white focus:outline-none focus:border-emeraldNagari"
                />
              </div>

              <ImageUploader
                value={imageUrl}
                onChange={setImageUrl}
                label="Upload Foto Tempat / Produk"
                helperText="Foto akan tampil di preview moderasi Admin dan kartu Peta Publik."
              />

              {error && (
                <div className="p-3 rounded-lg bg-marawa-light border border-red-200 text-sm text-marawa font-medium">
                  {error}
                </div>
              )}

              <div className="flex flex-col sm:flex-row items-center justify-between gap-3 pt-2 border-t border-stone-200">
                <p className="text-xs text-paper-muted">
                  Status awal: <strong>PENDING</strong> (verifikasi Wali Nagari / Tim KKN).
                </p>
                <div className="flex items-center gap-2.5 w-full sm:w-auto">
                  <button
                    type="button"
                    onClick={resetAndClose}
                    className="flex-1 sm:flex-none px-4 py-2.5 rounded-lg border border-stone-300 bg-white hover:bg-stone-50 text-sm font-medium"
                  >
                    Batal
                  </button>
                  <button
                    type="submit"
                    disabled={submitting}
                    className="flex-1 sm:flex-none inline-flex items-center justify-center gap-2 px-5 py-2.5 rounded-lg bg-emeraldNagari hover:bg-emeraldNagari-light text-white text-sm font-semibold disabled:opacity-60"
                  >
                    {submitting && <Loader2 className="w-4 h-4 animate-spin" />}
                    Kirim Pengajuan Lokasi
                  </button>
                </div>
              </div>
            </form>
          )}
        </div>
      </div>
    </div>
  );
}
