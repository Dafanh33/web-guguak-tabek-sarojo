import React from "react";

/**
 * Ornamen Budaya Otentik Minangkabau:
 * - Motif Batik Tanah Liek & Tenun Songket (Pucuak Rabuang, Kaluak Paku, Itiak Pulang Patang)
 * - Siluet Arsitektural Atap Gonjong Rumah Gadang
 * - Bingkai Sudut Ukiran Tiang & Gonjong
 */

export function BatikTanahLiekPattern({
  className = "",
  opacity = 0.08,
  tone = "tanah",
  id = "minang-batik-pattern",
}: {
  className?: string;
  opacity?: number;
  tone?: "tanah" | "gold" | "emerald";
  id?: string;
}) {
  const strokeColor =
    tone === "gold"
      ? "#B45309"
      : tone === "emerald"
      ? "#064E3B"
      : "#78350F";

  return (
    <svg
      aria-hidden="true"
      className={`pointer-events-none select-none ${className}`}
      style={{ opacity }}
      width="100%"
      height="100%"
    >
      <defs>
        <pattern
          id={id}
          x="0"
          y="0"
          width="96"
          height="96"
          patternUnits="userSpaceOnUse"
        >
          {/* Motif Itiak Pulang Patang (belah ketupat berirama) */}
          <path
            d="M0 48 L24 24 L48 48 L24 72 Z M48 48 L72 24 L96 48 L72 72 Z"
            fill="none"
            stroke={strokeColor}
            strokeWidth="1.2"
          />
          {/* Motif Pucuak Rabuang (rebung segitiga bertingkat) */}
          <path
            d="M24 24 L14 8 L34 8 Z M72 24 L62 8 L82 8 Z M24 72 L14 88 L34 88 Z M72 72 L62 88 L82 88 Z"
            fill={strokeColor}
            fillOpacity="0.22"
            stroke={strokeColor}
            strokeWidth="0.9"
          />
          <path
            d="M24 19 L19 11 L29 11 Z M72 19 L67 11 L77 11 Z M24 77 L19 85 L29 85 Z M72 77 L67 85 L77 85 Z"
            fill="none"
            stroke={strokeColor}
            strokeWidth="0.8"
          />
          {/* Motif Kaluak Paku (sulur paku melingkar simetris) */}
          <path
            d="M48 48 C42 40, 34 38, 30 44 C26 50, 34 56, 38 50 C40 46, 36 44, 34 47"
            fill="none"
            stroke={strokeColor}
            strokeWidth="1.1"
            strokeLinecap="round"
          />
          <path
            d="M48 48 C54 40, 62 38, 66 44 C70 50, 62 56, 58 50 C56 46, 60 44, 62 47"
            fill="none"
            stroke={strokeColor}
            strokeWidth="1.1"
            strokeLinecap="round"
          />
          <path
            d="M48 48 C42 56, 34 58, 30 52 C26 46, 34 40, 38 46"
            fill="none"
            stroke={strokeColor}
            strokeWidth="0.8"
            strokeLinecap="round"
          />
          <path
            d="M48 48 C54 56, 62 58, 66 52 C70 46, 62 40, 58 46"
            fill="none"
            stroke={strokeColor}
            strokeWidth="0.8"
            strokeLinecap="round"
          />
          {/* Titik Bunga Sarai di pusat tenun */}
          <circle cx="48" cy="48" r="2.2" fill={strokeColor} />
          <circle cx="24" cy="48" r="1.4" fill={strokeColor} fillOpacity="0.6" />
          <circle cx="72" cy="48" r="1.4" fill={strokeColor} fillOpacity="0.6" />
          <circle cx="48" cy="24" r="1.4" fill={strokeColor} fillOpacity="0.6" />
          <circle cx="48" cy="72" r="1.4" fill={strokeColor} fillOpacity="0.6" />
          {/* Garis tipis anyaman songket */}
          <path
            d="M0 0 H96 M0 96 H96 M0 48 H8 M88 48 H96"
            stroke={strokeColor}
            strokeWidth="0.6"
            strokeDasharray="3 3"
          />
        </pattern>
      </defs>
      <rect width="100%" height="100%" fill={`url(#${id})`} />
    </svg>
  );
}

export function SongketSectionDivider({
  label,
  className = "",
}: {
  label?: string;
  className?: string;
}) {
  return (
    <div
      className={`w-full flex items-center justify-center gap-3 sm:gap-5 py-2 select-none ${className}`}
      aria-hidden={!label}
    >
      {/* Left Songket Weave Line */}
      <div className="flex-1 flex items-center gap-1.5">
        <div className="h-px flex-1 bg-gradient-to-r from-transparent via-tanahLiek/40 to-songket" />
        <svg width="36" height="14" viewBox="0 0 36 14" className="shrink-0 text-songket">
          <path
            d="M0 7 L8 2 L16 7 L8 12 Z M18 7 L26 2 L34 7 L26 12 Z"
            fill="currentColor"
            fillOpacity="0.18"
            stroke="currentColor"
            strokeWidth="1"
          />
          <circle cx="8" cy="7" r="1.4" fill="#78350F" />
          <circle cx="26" cy="7" r="1.4" fill="#78350F" />
        </svg>
      </div>

      {/* Central Pucuak Rabuang Medallion */}
      <div className="inline-flex items-center gap-2 px-3 py-1 rounded-full border border-songket/40 bg-paper">
        <svg width="16" height="16" viewBox="0 0 20 20" className="text-songket shrink-0">
          <path
            d="M10 1 L19 10 L10 19 L1 10 Z"
            fill="#FEF3E2"
            stroke="#B45309"
            strokeWidth="1.4"
          />
          <path d="M10 4.5 L14.5 10 L10 15.5 L5.5 10 Z" fill="#064E3B" />
          <circle cx="10" cy="10" r="1.8" fill="#D97706" />
        </svg>
        {label && (
          <span className="text-[10px] sm:text-[11px] uppercase tracking-[0.22em] font-bold text-tanahLiek whitespace-nowrap">
            {label}
          </span>
        )}
      </div>

      {/* Right Songket Weave Line */}
      <div className="flex-1 flex items-center gap-1.5">
        <svg width="36" height="14" viewBox="0 0 36 14" className="shrink-0 text-songket">
          <path
            d="M2 7 L10 2 L18 7 L10 12 Z M20 7 L28 2 L36 7 L28 12 Z"
            fill="currentColor"
            fillOpacity="0.18"
            stroke="currentColor"
            strokeWidth="1"
          />
          <circle cx="10" cy="7" r="1.4" fill="#78350F" />
          <circle cx="28" cy="7" r="1.4" fill="#78350F" />
        </svg>
        <div className="h-px flex-1 bg-gradient-to-l from-transparent via-tanahLiek/40 to-songket" />
      </div>
    </div>
  );
}

export function GonjongRoofSilhouette({
  className = "",
  variant = "hero",
}: {
  className?: string;
  variant?: "hero" | "footer" | "divider";
}) {
  const isFooter = variant === "footer";
  const stroke = isFooter ? "#B45309" : "#FAF9F6";
  const fill = isFooter ? "#171513" : "#FAF9F6";
  const fillOpacity = isFooter ? 1 : variant === "divider" ? 0.08 : 0.11;

  return (
    <svg
      viewBox="0 0 1440 120"
      preserveAspectRatio="none"
      aria-hidden="true"
      className={`pointer-events-none select-none w-full ${className}`}
    >
      {/* Siluet Atap Gonjong Rumah Gadang 6 Puncak */}
      <path
        d="M0 120 L0 94
           Q90 92, 165 82
           Q225 74, 255 40
           Q270 72, 330 82
           Q380 90, 415 58
           Q435 80, 495 86
           Q550 92, 590 36
           Q618 76, 675 82
           Q710 86, 720 18
           Q730 86, 765 82
           Q822 76, 850 36
           Q890 92, 945 86
           Q1005 80, 1025 58
           Q1060 90, 1110 82
           Q1170 72, 1185 40
           Q1215 74, 1275 82
           Q1350 92, 1440 94
           L1440 120 Z"
        fill={fill}
        fillOpacity={fillOpacity}
      />
      {/* Garis Lis Songket Halus Mengikuti Lengkung Gonjong */}
      <path
        d="M0 94
           Q90 92, 165 82
           Q225 74, 255 40
           Q270 72, 330 82
           Q380 90, 415 58
           Q435 80, 495 86
           Q550 92, 590 36
           Q618 76, 675 82
           Q710 86, 720 18
           Q730 86, 765 82
           Q822 76, 850 36
           Q890 92, 945 86
           Q1005 80, 1025 58
           Q1060 90, 1110 82
           Q1170 72, 1185 40
           Q1215 74, 1275 82
           Q1350 92, 1440 94"
        fill="none"
        stroke={stroke}
        strokeOpacity={isFooter ? 0.6 : 0.45}
        strokeWidth="1.6"
      />
      {/* Garis Balok Ukiran Tiang Horizontal */}
      <line
        x1="0"
        y1="108"
        x2="1440"
        y2="108"
        stroke={stroke}
        strokeOpacity={isFooter ? 0.35 : 0.25}
        strokeWidth="1"
        strokeDasharray="6 6"
      />
      {/* Aksen Tiang Rumah Gadang halus di bawah puncak utama */}
      {[255, 415, 590, 720, 850, 1025, 1185].map((x) => (
        <line
          key={x}
          x1={x}
          y1="92"
          x2={x}
          y2="118"
          stroke={stroke}
          strokeOpacity={isFooter ? 0.3 : 0.22}
          strokeWidth="1.2"
        />
      ))}
    </svg>
  );
}

export function MinangCornerFrame({
  className = "",
  color = "#B45309",
  size = 28,
}: {
  className?: string;
  color?: string;
  size?: number;
}) {
  const corner = (posClass: string, transform: string) => (
    <svg
      width={size}
      height={size}
      viewBox="0 0 36 36"
      aria-hidden="true"
      className={`pointer-events-none select-none absolute ${posClass} z-20 ${className}`}
      style={{ transform }}
    >
      {/* Ukiran Siku Tiang & Pucuak Rabuang */}
      <path
        d="M2 34 V8 Q2 2 8 2 H34"
        fill="none"
        stroke={color}
        strokeWidth="2.4"
        strokeLinecap="round"
      />
      <path
        d="M7 28 V11 Q7 7 11 7 H28"
        fill="none"
        stroke={color}
        strokeOpacity="0.6"
        strokeWidth="1.2"
      />
      <path d="M2 2 L12 12" stroke={color} strokeWidth="1.2" strokeOpacity="0.7" />
      <circle cx="11" cy="11" r="2.2" fill={color} />
      <path
        d="M16 7 L20 2 L24 7"
        fill="none"
        stroke={color}
        strokeWidth="1.2"
        strokeOpacity="0.8"
      />
    </svg>
  );

  return (
    <>
      {corner("top-1.5 left-1.5", "none")}
      {corner("top-1.5 right-1.5", "scaleX(-1)")}
      {corner("bottom-1.5 left-1.5", "scaleY(-1)")}
      {corner("bottom-1.5 right-1.5", "scale(-1, -1)")}
    </>
  );
}
