import { DeliverySettings, DemoLandmark } from '../types';

export const AVAILABLE_TIME_SLOTS = [
  '09:00',
  '10:30',
  '13:00',
  '15:00',
  '17:00',
];

export const HERO_IMAGE_URL = '/src/assets/images/hero_mada_editorial_1798099508688.jpg';

export const REFERENCE_POSTERS = [
  {
    id: 'poster-soft-opening',
    title: 'Referensi Soft Opening',
    caption: 'Identitas visual asli & kontak area Nglegok / Talun',
    imageUrl: '/assets/aistudio/WhatsApp_Image_2026-12-24_at_14.44.44__3__08863975.jpeg',
  },
  {
    id: 'poster-vshape',
    title: 'Referensi V Shape Treatment',
    caption: 'Dokumentasi perawatan kontur wajah',
    imageUrl: '/assets/aistudio/WhatsApp_Image_2026-12-24_at_14.44.44__2__23ddd9cc.jpeg',
  },
  {
    id: 'poster-massage',
    title: 'Referensi Massage Kepala',
    caption: 'Layanan baru dengan perangkat relaksasi MHCA',
    imageUrl: '/assets/aistudio/WhatsApp_Image_2026-12-24_at_14.44.44_9d3c1a71.jpeg',
  },
  {
    id: 'poster-ig-mada',
    title: 'Postingan Instagram @mada_treatment',
    caption: 'Perawatan wajah hingga Massage Kepala · Blitar',
    imageUrl: '/assets/aistudio/WhatsApp_Image_2026-12-25_at_20.36.44_c4d1324c.jpeg',
  },
];

export const NAIL_ART_GALLERY = [
  {
    id: 'nail-pink-satin',
    title: 'Floral & Polka Dot Pink',
    meta: 'Gel Almond · Soft Satin Finish',
    imageUrl: '/assets/aistudio/WhatsApp_Image_2026-12-26_at_14.40.21_b186ec8d.jpeg',
  },
  {
    id: 'nail-pink-pastel',
    title: 'Blush Petal & Dot Set',
    meta: 'Custom Floral & Pearl Accent',
    imageUrl: '/assets/aistudio/WhatsApp_Image_2026-12-26_at_14.40.20_e07aee38.jpeg',
  },
  {
    id: 'nail-burgundy-pedi',
    title: 'Burgundy Pearl Pedicure',
    meta: 'Glossy Maroon · Mutiara Minimalis',
    imageUrl: '/assets/aistudio/WhatsApp_Image_2026-12-26_at_14.40.22_70169c7c.jpeg',
  },
  {
    id: 'nail-monochrome-custom',
    title: 'Custom Monochrome Graphic',
    meta: 'Hand-Painted Black & White Art',
    imageUrl: '/assets/aistudio/WhatsApp_Image_2026-12-26_at_14.40.19_8af75b4c.jpeg',
  },
];

// Preset service-area landmarks for quick distance estimation when live Maps / GPS is unavailable
export const DEMO_LANDMARKS: DemoLandmark[] = [
  {
    id: 'lm-nglegok-pasar',
    name: 'Dekat Pasar Nglegok',
    area: 'Nglegok',
    lat: -8.0294,
    lng: 112.2036,
    address: 'Sekitar Pasar Nglegok, Kab. Blitar',
    note: 'Estimasi dekat (~0–3 km, Gratis Ongkir)',
  },
  {
    id: 'lm-penataran',
    name: 'Area Desa Penataran',
    area: 'Nglegok',
    lat: -8.0172,
    lng: 112.2099,
    address: 'Jl. Raya Penataran, Nglegok, Blitar',
    note: 'Estimasi dekat (~2–4 km)',
  },
  {
    id: 'lm-modangan',
    name: 'Area Modangan / Garum',
    area: 'Garum / Nglegok',
    lat: -8.0468,
    lng: 112.2282,
    address: 'Kawasan Modangan, Kab. Blitar',
    note: 'Estimasi sedang (~4–6 km)',
  },
  {
    id: 'lm-blitar-kota',
    name: 'Pusat Kota Blitar',
    area: 'Blitar Kota',
    lat: -8.0955,
    lng: 112.1609,
    address: 'Alun-Alun Kota Blitar',
    note: 'Estimasi ~8–10 km tergantung titik layanan',
  },
  {
    id: 'lm-talun-pusat',
    name: 'Area Kecamatan Talun',
    area: 'Talun',
    lat: -8.0977,
    lng: 112.2747,
    address: 'Jl. Raya Talun, Kab. Blitar',
    note: 'Area layanan Blitar timur / Hub Talun',
  },
];

export function formatRupiah(value: number): string {
  return new Intl.NumberFormat('id-ID', {
    style: 'currency',
    currency: 'IDR',
    minimumFractionDigits: 0,
    maximumFractionDigits: 0,
  }).format(Math.round(value));
}

export function formatDateId(isoDate: string): string {
  if (!isoDate) return '—';
  try {
    const parsed = new Date(`${isoDate}T00:00:00`);
    return new Intl.DateTimeFormat('id-ID', {
      weekday: 'long',
      day: 'numeric',
      month: 'long',
      year: 'numeric',
    }).format(parsed);
  } catch {
    return isoDate;
  }
}

export function normalizeWaPhone(phone: string): string {
  const digits = phone.replace(/[^0-9]/g, '');
  if (digits.startsWith('0')) return `62${digits.slice(1)}`;
  if (digits.startsWith('62')) return digits;
  return digits;
}

export function buildWhatsappUrl(phone: string, message: string): string {
  const normalized = normalizeWaPhone(phone);
  return `https://wa.me/${normalized}?text=${encodeURIComponent(message)}`;
}

export function computeDeliveryFeeLocal(
  distanceKm: number,
  settings: DeliverySettings
): { fee: number; inRange: boolean; label: string } {
  if (!Number.isFinite(distanceKm) || distanceKm < 0) {
    return { fee: 0, inRange: false, label: 'Jarak belum dihitung' };
  }
  if (distanceKm > settings.maxDistanceKm) {
    return {
      fee: 0,
      inRange: false,
      label: `Di luar jangkauan (> ${settings.maxDistanceKm} km)`,
    };
  }
  const sorted = [...settings.tiers].sort((a, b) => a.maxKm - b.maxKm);
  for (const tier of sorted) {
    if (distanceKm <= tier.maxKm) {
      return { fee: tier.fee, inRange: true, label: tier.label };
    }
  }
  return {
    fee: 0,
    inRange: false,
    label: `Di luar jangkauan (> ${settings.maxDistanceKm} km)`,
  };
}

/**
 * Estimates local travel distance and duration between two area coordinates
 * using Haversine distance with a road-factor multiplier.
 */
export function estimateDemoRoadDistanceKm(
  lat1: number,
  lng1: number,
  lat2: number,
  lng2: number
): { distanceKm: number; durationMinutes: number } {
  const R = 6371;
  const dLat = ((lat2 - lat1) * Math.PI) / 180;
  const dLng = ((lng2 - lng1) * Math.PI) / 180;
  const a =
    Math.sin(dLat / 2) * Math.sin(dLat / 2) +
    Math.cos((lat1 * Math.PI) / 180) *
      Math.cos((lat2 * Math.PI) / 180) *
      Math.sin(dLng / 2) *
      Math.sin(dLng / 2);
  const c = 2 * Math.atan2(Math.sqrt(a), Math.sqrt(1 - a));
  const straight = R * c;
  // Road winding factor for simulation only
  const simulatedRoad = Math.max(0.4, Math.round(straight * 1.28 * 10) / 10);
  const durationMinutes = Math.max(4, Math.round(simulatedRoad * 2.8));
  return { distanceKm: simulatedRoad, durationMinutes };
}

export function getTomorrowIso(): string {
  const d = new Date();
  d.setDate(d.getDate() + 1);
  return d.toISOString().slice(0, 10);
}
