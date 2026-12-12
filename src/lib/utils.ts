export function formatRupiah(amount: number): string {
  if (!Number.isFinite(amount) || amount <= 0) return "Hubungi Pengelola";
  return new Intl.NumberFormat("id-ID", {
    style: "currency",
    currency: "IDR",
    maximumFractionDigits: 0,
  }).format(amount);
}

export function slugify(text: string): string {
  return text
    .toLowerCase()
    .normalize("NFD")
    .replace(/[\u0300-\u036f]/g, "")
    .replace(/[^a-z0-9\s-]/g, "")
    .trim()
    .replace(/\s+/g, "-")
    .replace(/-+/g, "-");
}

export function normalizeWhatsapp(phone: string): string {
  const digits = phone.replace(/\D/g, "");
  if (!digits) return "6282283125239";
  if (digits.startsWith("0")) return `62${digits.slice(1)}`;
  if (digits.startsWith("62")) return digits;
  return `62${digits}`;
}

export function buildWhatsappUrl(phone: string, message: string): string {
  const clean = normalizeWhatsapp(phone);
  return `https://wa.me/${clean}?text=${encodeURIComponent(message)}`;
}

export function buildGoogleMapsDirectionsUrl(lat: number, lng: number): string {
  return `https://www.google.com/maps/dir/?api=1&destination=${lat},${lng}`;
}

export function buildGoogleMapsContributeUrl(lat: number, lng: number): string {
  return `https://www.google.com/maps/@${lat},${lng},18z`;
}

/**
 * Extract latitude and longitude from:
 * - Plain coordinates: "-0.3138, 100.3595"
 * - Google Maps URLs containing @lat,lng or q=lat,lng or !3dlat!4dlng
 */
export function parseGoogleMapsCoords(input: string): { lat: number; lng: number } | null {
  const trimmed = input.trim();
  if (!trimmed) return null;

  // Pattern 1: @lat,lng (standard Google Maps URL)
  const atMatch = trimmed.match(/@(-?\d+(?:\.\d+)?),\s*(-?\d+(?:\.\d+)?)/);
  if (atMatch) {
    const lat = parseFloat(atMatch[1]);
    const lng = parseFloat(atMatch[2]);
    if (isValidCoord(lat, lng)) return { lat, lng };
  }

  // Pattern 2: !3dLAT!4dLNG (Google Maps embed/place data)
  const dataMatch = trimmed.match(/!3d(-?\d+(?:\.\d+)?)!4d(-?\d+(?:\.\d+)?)/);
  if (dataMatch) {
    const lat = parseFloat(dataMatch[1]);
    const lng = parseFloat(dataMatch[2]);
    if (isValidCoord(lat, lng)) return { lat, lng };
  }

  // Pattern 3: q=lat,lng or ll=lat,lng or destination=lat,lng
  const queryMatch = trimmed.match(/(?:q|ll|destination)=(-?\d+(?:\.\d+)?)(?:,|%2C)\s*(-?\d+(?:\.\d+)?)/i);
  if (queryMatch) {
    const lat = parseFloat(queryMatch[1]);
    const lng = parseFloat(queryMatch[2]);
    if (isValidCoord(lat, lng)) return { lat, lng };
  }

  // Pattern 4: Plain "lat, lng" or "lat lng"
  const plainMatch = trimmed.match(/^(-?\d+(?:\.\d+)?)\s*[,\s]\s*(-?\d+(?:\.\d+)?)$/);
  if (plainMatch) {
    const lat = parseFloat(plainMatch[1]);
    const lng = parseFloat(plainMatch[2]);
    if (isValidCoord(lat, lng)) return { lat, lng };
  }

  return null;
}

function isValidCoord(lat: number, lng: number): boolean {
  return Number.isFinite(lat) && Number.isFinite(lng) && lat >= -90 && lat <= 90 && lng >= -180 && lng <= 180;
}

export function formatDateId(iso: string): string {
  try {
    return new Intl.DateTimeFormat("id-ID", {
      day: "numeric",
      month: "long",
      year: "numeric",
    }).format(new Date(iso));
  } catch {
    return iso;
  }
}

export function parsePriceNumber(raw: string): number {
  const digits = raw.replace(/\D/g, "");
  const num = parseInt(digits, 10);
  return Number.isFinite(num) ? num : 0;
}
