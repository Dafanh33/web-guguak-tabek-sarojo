"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { useState, useRef, useEffect } from "react";
import { Menu, X, ShieldCheck } from "lucide-react";

const NAV_LINKS = [
  { href: "/", label: "Beranda" },
  { href: "/drone-3d", label: "Jelajah Drone 3D" },
  { href: "/peta", label: "Peta Nagari" },
  { href: "/umkm", label: "UMKM" },
  { href: "/wisata", label: "Wisata & Budaya" },
  { href: "/tani-lestari", label: "Tani Lestari" },
  { href: "/siaga-bencana", label: "Siaga Bencana" },
  { href: "/layanan-publik", label: "Layanan Publik" },
];

function AgamEmblemFallback() {
  return (
    <svg
      viewBox="0 0 64 64"
      className="w-11 h-11 shrink-0"
      aria-label="Lambang Kabupaten Agam"
    >
      <path
        d="M32 4 L56 12 V32 C56 46.5 45.2 56.2 32 60 C18.8 56.2 8 46.5 8 32 V12 L32 4 Z"
        fill="#064E3B"
        stroke="#D97706"
        strokeWidth="2.5"
      />
      <path
        d="M16 34 C20 26 24 22 32 16 C40 22 44 26 48 34 L42 36 C38 30 35 28 32 25 C29 28 26 30 22 36 Z"
        fill="#FBBF24"
      />
      <path
        d="M19 39 H45 L42 46 H22 Z"
        fill="#7F1D1D"
        stroke="#FDE68A"
        strokeWidth="1.2"
      />
      <circle cx="32" cy="13" r="2.6" fill="#FDE68A" />
      <path
        d="M21 50 Q32 54 43 50"
        fill="none"
        stroke="#FDE68A"
        strokeWidth="1.6"
        strokeLinecap="round"
      />
    </svg>
  );
}

export function Navbar() {
  const pathname = usePathname();
  const [mobileOpen, setMobileOpen] = useState(false);
  const [logoFailed, setLogoFailed] = useState(false);
  const imgRef = useRef<HTMLImageElement>(null);

  useEffect(() => {
    const img = imgRef.current;
    if (img && img.complete && img.naturalWidth === 0) {
      setLogoFailed(true);
    }
  }, []);

  return (
    <header className="sticky top-0 z-40 bg-paper/95 backdrop-blur-md border-b border-stone-200 shadow-[0_1px_2px_rgba(28,25,23,0.04)]">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
        <div className="flex items-center justify-between h-20 gap-3">
          {/* Official Nagari Identity */}
          <Link href="/" className="flex items-center gap-2.5 shrink-0 group">
            {!logoFailed ? (
              <img
                ref={imgRef}
                src="/images/logo-agam.png"
                alt="Logo Kabupaten Agam"
                className="w-10 h-10 object-contain shrink-0"
                onError={() => setLogoFailed(true)}
              />
            ) : (
              <AgamEmblemFallback />
            )}
            <div>
              <div className="font-serif font-bold text-sm sm:text-[15px] xl:text-base tracking-tight text-paper-ink leading-tight group-hover:text-emeraldNagari transition-colors whitespace-nowrap">
                NAGARI GUGUAK TABEK SAROJO
              </div>
              <div className="text-[10px] text-paper-muted whitespace-nowrap">
                IV Koto · Kabupaten Agam, Sumatera Barat
              </div>
            </div>
          </Link>

          {/* Desktop Navigation */}
          <nav className="hidden lg:flex items-center gap-0.5">
            {NAV_LINKS.map((item) => {
              const active =
                item.href === "/"
                  ? pathname === "/"
                  : pathname.startsWith(item.href);
              const isDrone = item.href === "/drone-3d";
              return (
                <Link
                  key={item.href}
                  href={item.href}
                  className={`px-2 xl:px-2.5 py-1.5 text-[12px] xl:text-[13px] font-medium rounded-md transition-colors whitespace-nowrap ${
                    active
                      ? "text-emeraldNagari bg-emeraldNagari-soft font-semibold"
                      : isDrone
                      ? "text-tanahLiek bg-tanahLiek-soft/70 hover:bg-tanahLiek-soft border border-songket/30 font-semibold"
                      : "text-stone-700 hover:text-emeraldNagari hover:bg-stone-100/80"
                  }`}
                >
                  {item.label}
                </Link>
              );
            })}

            <Link
              href="/admin"
              className={`ml-1 inline-flex items-center gap-1 px-2.5 py-1.5 text-[12px] xl:text-[13px] font-semibold rounded-md border transition-colors whitespace-nowrap ${
                pathname.startsWith("/admin")
                  ? "bg-emeraldNagari text-white border-emeraldNagari"
                  : "border-stone-300 text-paper-ink hover:border-emeraldNagari hover:text-emeraldNagari bg-white"
              }`}
            >
              <ShieldCheck className="w-3.5 h-3.5" />
              Admin
            </Link>
          </nav>

          {/* Mobile Menu Toggle */}
          <button
            type="button"
            onClick={() => setMobileOpen((prev) => !prev)}
            className="lg:hidden p-2 rounded-md border border-stone-200 text-stone-700 hover:bg-stone-100"
            aria-label="Buka menu navigasi"
          >
            {mobileOpen ? <X className="w-5 h-5" /> : <Menu className="w-5 h-5" />}
          </button>
        </div>
      </div>

      {/* Mobile Drawer */}
      {mobileOpen && (
        <div className="lg:hidden border-t border-stone-200 bg-paper px-4 py-4 space-y-1.5 shadow-lg">
          {NAV_LINKS.map((item) => {
            const active =
              item.href === "/"
                ? pathname === "/"
                : pathname.startsWith(item.href);
            return (
              <Link
                key={item.href}
                href={item.href}
                onClick={() => setMobileOpen(false)}
                className={`block px-3.5 py-2.5 rounded-md text-sm font-medium ${
                  active
                    ? "bg-emeraldNagari text-white font-semibold"
                    : "text-stone-700 hover:bg-stone-100"
                }`}
              >
                {item.label}
              </Link>
            );
          })}
          <div className="pt-2 border-t border-stone-200">
            <Link
              href="/admin"
              onClick={() => setMobileOpen(false)}
              className="flex items-center justify-center gap-2 w-full px-3.5 py-2.5 rounded-md text-sm font-semibold border border-emeraldNagari text-emeraldNagari hover:bg-emeraldNagari hover:text-white transition-colors"
            >
              <ShieldCheck className="w-4 h-4" />
              Panel Admin Nagari
            </Link>
          </div>
        </div>
      )}
    </header>
  );
}
