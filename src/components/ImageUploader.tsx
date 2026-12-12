"use client";

import { useState, useRef } from "react";
import { Upload, X, ImageIcon, Loader2 } from "lucide-react";

interface ImageUploaderProps {
  value: string;
  onChange: (url: string) => void;
  label?: string;
  helperText?: string;
}

async function compressImageToFile(file: File): Promise<File> {
  return new Promise((resolve) => {
    const reader = new FileReader();
    reader.onload = (event) => {
      const img = new Image();
      img.onload = () => {
        const maxWidth = 1100;
        const scale = img.width > maxWidth ? maxWidth / img.width : 1;
        const width = Math.round(img.width * scale);
        const height = Math.round(img.height * scale);

        const canvas = document.createElement("canvas");
        canvas.width = width;
        canvas.height = height;
        const ctx = canvas.getContext("2d");
        if (!ctx) {
          resolve(file);
          return;
        }
        ctx.drawImage(img, 0, 0, width, height);
        canvas.toBlob(
          (blob) => {
            if (!blob) {
              resolve(file);
              return;
            }
            const compressed = new File(
              [blob],
              file.name.replace(/\.[^.]+$/, ".jpg"),
              { type: "image/jpeg" }
            );
            resolve(compressed);
          },
          "image/jpeg",
          0.78
        );
      };
      img.onerror = () => resolve(file);
      img.src = String(event.target?.result || "");
    };
    reader.onerror = () => resolve(file);
    reader.readAsDataURL(file);
  });
}

export function ImageUploader({
  value,
  onChange,
  label = "Foto Tempat / Produk",
  helperText = "Format JPG/PNG/WebP. Otomatis dikompresi agar cepat dimuat.",
}: ImageUploaderProps) {
  const [uploading, setUploading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const inputRef = useRef<HTMLInputElement>(null);

  async function handleFileChange(e: React.ChangeEvent<HTMLInputElement>) {
    const file = e.target.files?.[0];
    if (!file) return;
    setError(null);
    setUploading(true);

    try {
      const compressed = await compressImageToFile(file);
      const formData = new FormData();
      formData.append("file", compressed);

      const res = await fetch("/api/upload", {
        method: "POST",
        body: formData,
      });
      const data = await res.json();
      if (!res.ok) {
        throw new Error(data.error || "Gagal mengunggah foto.");
      }
      onChange(data.url);
    } catch (err) {
      setError(err instanceof Error ? err.message : "Gagal mengunggah foto.");
    } finally {
      setUploading(false);
      if (inputRef.current) inputRef.current.value = "";
    }
  }

  return (
    <div className="space-y-2">
      <label className="block text-sm font-semibold text-paper-ink">{label}</label>

      {value ? (
        <div className="relative rounded-xl overflow-hidden border border-stone-300 bg-stone-100">
          <img
            src={value}
            alt="Pratinjau foto yang diunggah"
            className="w-full h-48 object-cover"
          />
          <button
            type="button"
            onClick={() => onChange("")}
            className="absolute top-2.5 right-2.5 inline-flex items-center gap-1 px-2.5 py-1 rounded-full bg-paper-ink/80 hover:bg-marawa text-white text-xs font-medium transition-colors"
          >
            <X className="w-3.5 h-3.5" />
            Ganti Foto
          </button>
        </div>
      ) : (
        <div
          onClick={() => inputRef.current?.click()}
          className="cursor-pointer border-2 border-dashed border-stone-300 hover:border-emeraldNagari rounded-xl p-6 text-center bg-paper-warm/50 hover:bg-emeraldNagari-soft/40 transition-colors"
        >
          <div className="mx-auto w-11 h-11 rounded-full bg-white border border-stone-200 flex items-center justify-center mb-2.5">
            {uploading ? (
              <Loader2 className="w-5 h-5 animate-spin text-emeraldNagari" />
            ) : (
              <Upload className="w-5 h-5 text-emeraldNagari" />
            )}
          </div>
          <div className="text-sm font-semibold text-paper-ink">
            {uploading ? "Mengompresi & mengunggah foto…" : "Klik untuk memilih foto dari HP/Komputer"}
          </div>
          <p className="text-xs text-paper-muted mt-1">{helperText}</p>
        </div>
      )}

      <input
        ref={inputRef}
        type="file"
        accept="image/jpeg,image/png,image/webp"
        onChange={handleFileChange}
        className="hidden"
      />

      {error && (
        <p className="text-xs text-marawa font-medium flex items-center gap-1">
          <ImageIcon className="w-3.5 h-3.5" />
          {error}
        </p>
      )}
    </div>
  );
}
