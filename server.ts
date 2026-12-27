import crypto from 'node:crypto';
import fs from 'node:fs';
import path from 'node:path';
import dotenv from 'dotenv';
import express, { NextFunction, Request, Response } from 'express';
import { createServer as createViteServer } from 'vite';

dotenv.config();

const PORT = Number(process.env.PORT || 3000);
const DATA_DIR = path.resolve(process.cwd(), 'data');
const DB_PATH = path.resolve(DATA_DIR, 'mada-store.json');
const MAX_UPLOAD_BYTES = 2 * 1024 * 1024; // 2MB limit for base64 image uploads in admin

// In-memory admin sessions (never exposed to browser storage)
const adminSessions = new Map<string, { createdAt: number; label: string }>();
const SESSION_TTL_MS = 1000 * 60 * 60 * 12; // 12 hours

// Preset placeholder hubs based on the Soft Opening reference poster (Nglegok & Talun, Blitar)
// Clearly labeled as placeholder DEMO coordinates until the business owner pins their exact studio address.
const HUB_PRESETS = {
  nglegok: {
    originName: 'MADA TREATMENT — Hub Nglegok',
    originAddress: 'Area Kecamatan Nglegok, Kab. Blitar, Jawa Timur',
    originLat: -8.0279,
    originLng: 112.1997,
  },
  talun: {
    originName: 'MADA TREATMENT — Hub Talun',
    originAddress: 'Area Kecamatan Talun, Kab. Blitar, Jawa Timur',
    originLat: -8.0977,
    originLng: 112.2747,
  },
} as const;

interface StoredTreatment {
  id: string;
  name: string;
  slug: string;
  category: 'single' | 'package' | 'promo';
  shortDesc: string;
  description: string;
  benefits: string[];
  includes?: string[];
  price: number;
  originalPrice?: number | null;
  durationMinutes: number;
  imageUrl: string;
  isPromo: boolean;
  promoLabel?: string;
  isDemoPrice: boolean;
  isActive: boolean;
  sortOrder: number;
  featured: boolean;
}

interface StoredBooking {
  id: string;
  bookingCode: string;
  customerId: string;
  customerName: string;
  customerWhatsapp: string;
  address: string;
  notes: string;
  items: Array<{
    treatmentId: string;
    name: string;
    price: number;
    durationMinutes: number;
  }>;
  scheduleDate: string;
  scheduleSlot: string;
  locationMode: 'gps' | 'manual' | 'demo';
  distanceMode: 'manual_address' | 'area_estimate' | 'demo_simulation';
  customerLat: number | null;
  customerLng: number | null;
  distanceKm: number;
  durationText: string;
  inRange: boolean;
  referralCode: string | null;
  promoterId: string | null;
  promoterName: string | null;
  treatmentSubtotal: number;
  discountAmount: number;
  deliveryFee: number;
  totalAmount: number;
  status: 'new' | 'confirmed' | 'in_progress' | 'completed' | 'cancelled';
  createdAt: string;
  updatedAt: string;
}

interface StoredCustomer {
  id: string;
  fullName: string;
  whatsapp: string;
  address: string;
  totalBookings: number;
  totalSpent: number;
  lastBookingAt: string;
  createdAt: string;
}

interface StoredReferral {
  id: string;
  name: string;
  whatsapp: string;
  code: string;
  discountAmount: number;
  isActive: boolean;
  visitCount: number;
  codeUseCount: number;
  bookingCount: number;
  totalRevenue: number;
  createdAt: string;
}

interface StoredReferralUsage {
  id: string;
  type: 'visit' | 'code_applied' | 'booking_completed';
  code: string;
  promoterId: string;
  promoterName: string;
  bookingId?: string;
  bookingCode?: string;
  transactionAmount?: number;
  createdAt: string;
}

interface StoredDeliverySettings {
  businessName: string;
  tagline: string;
  hubPreset: 'nglegok' | 'talun' | 'custom';
  originName: string;
  originAddress: string;
  originLat: number;
  originLng: number;
  maxDistanceKm: number;
  tiers: Array<{
    id: string;
    minKm: number;
    maxKm: number;
    fee: number;
    label: string;
  }>;
  discountAppliesTo: 'treatment' | 'subtotal';
  whatsappNglegok: string;
  whatsappTalun: string;
  instagramHandle: string;
  operatingHours: string;
  isDemoConfig: boolean;
  serviceAreas: string[];
}

interface DatabaseSchema {
  adminAuth: {
    passwordHash: string | null;
    salt: string | null;
    claimedAt: string | null;
  };
  treatments: StoredTreatment[];
  customers: StoredCustomer[];
  bookings: StoredBooking[];
  referrals: StoredReferral[];
  referralUsages: StoredReferralUsage[];
  deliverySettings: StoredDeliverySettings;
  bookingSeq: number;
  migrations?: string[];
}

const IMAGE_PATHS = {
  hero: '/src/assets/images/hero_mada_editorial_1798099508688.jpg',
  totok: '/src/assets/images/treatment_totok_wajah_1798099509210.jpg',
  masker: '/src/assets/images/treatment_masker_spirulina_1798099508151.jpg',
  cleansing: '/src/assets/images/treatment_cleansing_peeling_1798099509556.jpg',
  vshape: '/src/assets/images/treatment_vshape_sculpt_1798099509913.jpg',
  kepala: '/src/assets/images/treatment_massage_kepala_1798099511496.jpg',
  nailArt: '/assets/aistudio/WhatsApp_Image_2026-12-26_at_14.40.21_b186ec8d.jpeg',
};

const NEW_PROMO_PACKAGES_2026: StoredTreatment[] = [
  {
    id: 'trt-paket-vshape',
    name: 'Paket Treatment V Shape',
    slug: 'paket-v-shape',
    category: 'package',
    shortDesc: 'Harga promo Rp75.000 (dari Rp100.000) sudah mencakup V Shape Treatment & perawatan wajah lengkap.',
    description:
      'Paket hemat perawatan wajah lengkap yang sudah mencakup V Shape Treatment untuk membantu wajah terasa lebih rileks, segar, dan terawat. Cocok untuk kunjungan homecare area Blitar dan sekitarnya.',
    benefits: [
      'Sudah termasuk V Shape Treatment',
      'Hemat Rp25.000 dari harga normal Rp100.000',
      'Tersedia untuk layanan homecare',
    ],
    includes: [
      'Double Cleansing',
      'Peeling Lembut',
      'Totok Wajah',
      'Masker Wajah',
      'V Shape Treatment',
    ],
    price: 75000,
    originalPrice: 100000,
    durationMinutes: 60,
    imageUrl: IMAGE_PATHS.vshape,
    isPromo: true,
    promoLabel: 'Promo Spesial · Hemat 25%',
    isDemoPrice: false,
    isActive: true,
    sortOrder: 3,
    featured: true,
  },
  {
    id: 'trt-paket-massage-kepala',
    name: 'Paket Treatment & Massage Kepala',
    slug: 'paket-massage-kepala',
    category: 'package',
    shortDesc: 'Harga promo Rp100.000 (dari Rp125.000) mencakup rangkaian wajah lengkap dan Massage Kepala (MHCA).',
    description:
      'Kombinasi perawatan wajah menyeluruh dengan sesi relaksasi Massage Kepala menggunakan perangkat MHCA. Membantu meredakan rasa pegal ringan di kepala serta tengkuk sekaligus menyegarkan kulit wajah.',
    benefits: [
      'Sudah termasuk Massage Kepala (MHCA)',
      'Hemat Rp25.000 dari harga normal Rp125.000',
      'Relaksasi dari wajah hingga kepala di rumah',
    ],
    includes: [
      'Double Cleansing',
      'Masker Spirulina',
      'Peeling Lembut',
      'Totok Wajah',
      'Anti Aging Care',
      'V Shape Treatment',
      'Massage Kepala (MHCA)',
    ],
    price: 100000,
    originalPrice: 125000,
    durationMinutes: 90,
    imageUrl: IMAGE_PATHS.kepala,
    isPromo: true,
    promoLabel: 'Hemat Rp25.000 · Massage Kepala',
    isDemoPrice: false,
    isActive: true,
    sortOrder: 4,
    featured: true,
  },
  {
    id: 'trt-paket-nail-art',
    name: 'Paket Treatment & Nail Art',
    slug: 'paket-treatment-nail-art',
    category: 'package',
    shortDesc: 'Harga promo Rp150.000 (dari Rp200.000) mencakup perawatan wajah dan layanan Nail Art cantik.',
    description:
      'Paket lengkap kecantikan dari wajah hingga kuku. Dapatkan rangkaian perawatan wajah relaksasi sekaligus Nail Art custom (gel manicure atau pedicure sesuai pilihan desain) dalam satu sesi hemat.',
    benefits: [
      'Mencakup treatment wajah dan Nail Art sekaligus',
      'Hemat Rp50.000 dari harga normal Rp200.000',
      'Tersedia berbagai pilihan desain floral, pearl, hingga custom',
    ],
    includes: [
      'Rangkaian Treatment Wajah Pilihan',
      'Totok Wajah & Masker',
      'V Shape Treatment',
      'Nail Art Custom (Gel Manicure / Pedicure)',
    ],
    price: 150000,
    originalPrice: 200000,
    durationMinutes: 120,
    imageUrl: IMAGE_PATHS.nailArt,
    isPromo: true,
    promoLabel: 'Paket Lengkap · Hemat 50K',
    isDemoPrice: false,
    isActive: true,
    sortOrder: 5,
    featured: true,
  },
];

function getInitialDatabase(): DatabaseSchema {
  const now = new Date().toISOString();
  const futureDate = new Date(Date.now() + 86400000 * 2).toISOString().slice(0, 10);

  return {
    adminAuth: {
      passwordHash: null,
      salt: null,
      claimedAt: null,
    },
    deliverySettings: {
      businessName: 'MADA TREATMENT',
      tagline: 'Your Beauty, Our Care',
      hubPreset: 'nglegok',
      originName: HUB_PRESETS.nglegok.originName,
      originAddress: HUB_PRESETS.nglegok.originAddress,
      originLat: HUB_PRESETS.nglegok.originLat,
      originLng: HUB_PRESETS.nglegok.originLng,
      maxDistanceKm: 10,
      tiers: [
        { id: 'tier-1', minKm: 0, maxKm: 3, fee: 0, label: '0 – 3 km (Gratis)' },
        { id: 'tier-2', minKm: 3.01, maxKm: 5, fee: 5000, label: '> 3 – 5 km' },
        { id: 'tier-3', minKm: 5.01, maxKm: 10, fee: 10000, label: '> 5 – 10 km' },
      ],
      discountAppliesTo: 'treatment',
      whatsappNglegok: '085649779534',
      whatsappTalun: '085645522317',
      instagramHandle: '@mada_treatment',
      operatingHours: '09.00 – 19.00 WIB (Dengan Reservasi)',
      isDemoConfig: false,
      serviceAreas: ['Blitar dan sekitarnya'],
    },
    treatments: [
      {
        id: 'trt-soft-opening',
        name: 'Paket Soft Opening',
        slug: 'paket-soft-opening',
        category: 'promo',
        shortDesc: 'Rangkaian lengkap 5 tahap perawatan wajah dengan harga spesial Soft Opening.',
        description:
          'Penawaran khusus pembukaan MADA TREATMENT bagi pelanggan baru maupun homecare. Menggabungkan teknik relaksasi wajah dan perawatan kulit lembut untuk memberikan rasa segar serta nyaman. Berlaku dengan konfirmasi jadwal terlebih dahulu (S&K berlaku).',
        benefits: [
          'Membantu menyegarkan dan merilekskan kulit wajah',
          'Rangkaian terpadu dari pembersihan hingga masker wajah',
          'Tersedia untuk layanan kunjungan homecare',
        ],
        includes: [
          'Totok Wajah',
          'Masker Wajah',
          'Double Chin Treatment',
          'V Shape Treatment',
          'Anti Aging & Perawatan Garis Halus',
        ],
        price: 50000,
        originalPrice: 100000,
        durationMinutes: 60,
        imageUrl: IMAGE_PATHS.totok,
        isPromo: false,
        promoLabel: 'Soft Opening · Hemat 50%',
        isDemoPrice: false,
        isActive: false,
        sortOrder: 9,
        featured: false,
      },
      ...NEW_PROMO_PACKAGES_2026,
      {
        id: 'trt-vshape',
        name: 'V Shape Treatment',
        slug: 'v-shape-treatment',
        category: 'single',
        shortDesc: 'Perawatan kontur dan pijat rahang lembut agar area dagu tampak lebih segar dan terdefinisi sementara.',
        description:
          'Kombinasi pijatan terarah dan perangkat kecantikan untuk membantu merilekskan area pipi serta garis rahang, memberikan kesan kontur wajah yang lebih segar dan terawat.',
        benefits: [
          'Membantu merilekskan ketegangan area rahang dan pipi',
          'Memberikan kesan kontur wajah lebih segar dan rapi sementara',
          'Dapat dipadukan dengan Totok Wajah & Masker',
        ],
        price: 55000,
        durationMinutes: 35,
        imageUrl: IMAGE_PATHS.vshape,
        isPromo: false,
        isDemoPrice: false,
        isActive: true,
        sortOrder: 7,
        featured: false,
      },
      {
        id: 'trt-anti-aging',
        name: 'Anti Aging Treatment',
        slug: 'anti-aging-treatment',
        category: 'single',
        shortDesc: 'Perawatan hidrasi dan elastisitas kulit untuk menjaga wajah terasa kenyal serta lembut.',
        description:
          'Rangkaian nutrisi wajah dan pijatan lembut yang difokuskan pada hidrasi serta kenyamanan kulit dewasa. Membantu menyamarkan tampilan kusam dan memberikan kesan kulit yang lebih lembap dan terawat.',
        benefits: [
          'Menjaga kelembapan dan kelembutan kulit wajah',
          'Memberikan kesan wajah yang lebih kenyal dan segar',
          'Nyaman dinikmati sebagai perawatan rutin berkala',
        ],
        price: 50000,
        durationMinutes: 35,
        imageUrl: IMAGE_PATHS.vshape,
        isPromo: false,
        isDemoPrice: false,
        isActive: true,
        sortOrder: 8,
        featured: false,
      },
    ],
    customers: [],
    referrals: [
      {
        id: 'prom-ilzam',
        name: 'Ilzam',
        whatsapp: '085600000001',
        code: 'ILZAM',
        discountAmount: 5000,
        isActive: true,
        visitCount: 0,
        codeUseCount: 0,
        bookingCount: 0,
        totalRevenue: 0,
        createdAt: now,
      },
      {
        id: 'prom-ngilma',
        name: 'Ngilma',
        whatsapp: '085649779534',
        code: 'NGILMA',
        discountAmount: 5000,
        isActive: true,
        visitCount: 0,
        codeUseCount: 0,
        bookingCount: 0,
        totalRevenue: 0,
        createdAt: now,
      },
    ],
    referralUsages: [],
    bookings: [],
    bookingSeq: 1000,
  };
}

function readDb(): DatabaseSchema {
  if (!fs.existsSync(DATA_DIR)) {
    fs.mkdirSync(DATA_DIR, { recursive: true });
  }
  if (!fs.existsSync(DB_PATH)) {
    const initial = getInitialDatabase();
    fs.writeFileSync(DB_PATH, JSON.stringify(initial, null, 2), 'utf8');
    return initial;
  }
  try {
    const raw = fs.readFileSync(DB_PATH, 'utf8');
    const db = JSON.parse(raw) as DatabaseSchema;
    const migrations = Array.isArray(db.migrations) ? db.migrations : [];
    const MIGRATION_ID = '2026-12-26-packages-nail-art';
    if (!migrations.includes(MIGRATION_ID)) {
      let insertAt = db.treatments.findIndex((t) => t.id === 'trt-low-budget');
      insertAt = insertAt >= 0 ? insertAt + 1 : db.treatments.length;
      for (const pkg of NEW_PROMO_PACKAGES_2026) {
        if (!db.treatments.some((t) => t.id === pkg.id)) {
          db.treatments.splice(insertAt, 0, { ...pkg });
          insertAt += 1;
        }
      }
      db.treatments.forEach((t, idx) => {
        t.sortOrder = idx + 1;
      });
      if (db.deliverySettings.instagramHandle === '@madatreatment') {
        db.deliverySettings.instagramHandle = '@mada_treatment';
      }
      db.migrations = [...migrations, MIGRATION_ID];
      fs.writeFileSync(DB_PATH, JSON.stringify(db, null, 2), 'utf8');
    }
    const AREA_MIGRATION_ID = '2026-12-26-area-blitar';
    const currentMigrations = Array.isArray(db.migrations) ? db.migrations : [];
    if (!currentMigrations.includes(AREA_MIGRATION_ID)) {
      db.deliverySettings.serviceAreas = ['Blitar dan sekitarnya'];
      db.migrations = [...currentMigrations, AREA_MIGRATION_ID];
      fs.writeFileSync(DB_PATH, JSON.stringify(db, null, 2), 'utf8');
    }
    const PRICE_MIGRATION_ID = '2026-12-26-min-price-50k-home-75k';
    const postAreaMigrations = Array.isArray(db.migrations) ? db.migrations : [];
    if (!postAreaMigrations.includes(PRICE_MIGRATION_ID)) {
      db.treatments = db.treatments
        .filter((t) => t.price >= 50000)
        .map((t) => {
          if (t.id === 'trt-soft-opening') {
            return { ...t, isActive: false, featured: false, isPromo: false };
          }
          if (t.price < 75000) {
            return { ...t, featured: false };
          }
          if (
            ['trt-paket-vshape', 'trt-low-budget', 'trt-paket-massage-kepala', 'trt-paket-nail-art'].includes(t.id)
          ) {
            return { ...t, isActive: true, featured: true, isPromo: true };
          }
          return t;
        });
      const priorityIds = [
        'trt-paket-vshape',
        'trt-low-budget',
        'trt-paket-massage-kepala',
        'trt-paket-nail-art',
      ];
      db.treatments.sort((a, b) => {
        const ia = priorityIds.indexOf(a.id);
        const ib = priorityIds.indexOf(b.id);
        if (ia >= 0 && ib >= 0) return ia - ib;
        if (ia >= 0) return -1;
        if (ib >= 0) return 1;
        return a.sortOrder - b.sortOrder;
      });
      db.treatments.forEach((t, idx) => {
        t.sortOrder = idx + 1;
      });
      db.migrations = [...postAreaMigrations, PRICE_MIGRATION_ID];
      fs.writeFileSync(DB_PATH, JSON.stringify(db, null, 2), 'utf8');
    }
    const FINAL_CLEAN_MIGRATION_ID = '2026-12-26-final-no-demo';
    const postPriceMigrations = Array.isArray(db.migrations) ? db.migrations : [];
    if (!postPriceMigrations.includes(FINAL_CLEAN_MIGRATION_ID)) {
      const hadDemoBooking = db.bookings.some((b) => b.id === 'bk-demo-1');
      db.bookings = db.bookings.filter((b) => b.id !== 'bk-demo-1');
      db.customers = db.customers.filter((c) => c.id !== 'cust-demo-1');
      db.referralUsages = db.referralUsages.filter((u) => !u.id.startsWith('ru-demo-'));
      if (hadDemoBooking) {
        db.referrals = db.referrals.map((r) => {
          if (r.id === 'prom-ilzam' || r.id === 'prom-ngilma') {
            return {
              ...r,
              visitCount: 0,
              codeUseCount: 0,
              bookingCount: 0,
              totalRevenue: 0,
            };
          }
          return r;
        });
      }
      db.treatments = db.treatments.map((t) => ({ ...t, isDemoPrice: false }));
      db.deliverySettings.isDemoConfig = false;
      db.deliverySettings.originName = db.deliverySettings.originName
        .replace(/\s*\(Placeholder DEMO\)/gi, '')
        .trim();
      db.deliverySettings.originAddress = db.deliverySettings.originAddress
        .replace(/\s*\(Titik Awal DEMO\)/gi, '')
        .trim();
      if (db.bookings.length === 0 && db.bookingSeq === 1001) {
        db.bookingSeq = 1000;
      }
      db.migrations = [...postPriceMigrations, FINAL_CLEAN_MIGRATION_ID];
      fs.writeFileSync(DB_PATH, JSON.stringify(db, null, 2), 'utf8');
    }
    const REMOVE_LOW_BUDGET_MIGRATION_ID = '2026-12-27-remove-low-budget-and-lock-wa';
    const postFinalMigrations = Array.isArray(db.migrations) ? db.migrations : [];
    if (!postFinalMigrations.includes(REMOVE_LOW_BUDGET_MIGRATION_ID)) {
      db.treatments = db.treatments.filter(
        (t) => t.id !== 'trt-low-budget' && t.slug !== 'paket-low-budget'
      );
      db.treatments.forEach((t, idx) => {
        t.sortOrder = idx + 1;
      });
      db.deliverySettings.whatsappNglegok = '085649779534';
      db.migrations = [...postFinalMigrations, REMOVE_LOW_BUDGET_MIGRATION_ID];
      fs.writeFileSync(DB_PATH, JSON.stringify(db, null, 2), 'utf8');
    }
    return db;
  } catch {
    const fallback = getInitialDatabase();
    fallback.migrations = [
      '2026-12-26-packages-nail-art',
      '2026-12-26-area-blitar',
      '2026-12-26-min-price-50k-home-75k',
      '2026-12-26-final-no-demo',
      '2026-12-27-remove-low-budget-and-lock-wa',
    ];
    fs.writeFileSync(DB_PATH, JSON.stringify(fallback, null, 2), 'utf8');
    return fallback;
  }
}

function writeDb(db: DatabaseSchema): void {
  if (!fs.existsSync(DATA_DIR)) {
    fs.mkdirSync(DATA_DIR, { recursive: true });
  }
  fs.writeFileSync(DB_PATH, JSON.stringify(db, null, 2), 'utf8');
}

function hashPassword(password: string, salt: string): string {
  return crypto.scryptSync(password, salt, 64).toString('hex');
}

function safeCompareStrings(a: string, b: string): boolean {
  const bufA = Buffer.from(a);
  const bufB = Buffer.from(b);
  if (bufA.length !== bufB.length) return false;
  return crypto.timingSafeEqual(bufA, bufB);
}

function sanitizeText(input: unknown, maxLen = 300): string {
  if (typeof input !== 'string') return '';
  return input.trim().slice(0, maxLen);
}

function sanitizePhone(input: unknown): string {
  if (typeof input !== 'string') return '';
  return input.replace(/[^0-9+]/g, '').slice(0, 20);
}

function sanitizeCode(input: unknown): string {
  if (typeof input !== 'string') return '';
  return input
    .toUpperCase()
    .replace(/[^A-Z0-9_-]/g, '')
    .slice(0, 24);
}

function sanitizeImageUrl(input: unknown, fallback = ''): string {
  if (typeof input !== 'string') return fallback;
  const trimmed = input.trim();
  if (!trimmed) return fallback;
  if (trimmed.startsWith('/src/assets/') || trimmed.startsWith('/assets/')) return trimmed;
  if (trimmed.startsWith('https://') || trimmed.startsWith('http://')) return trimmed.slice(0, 500);
  if (trimmed.startsWith('data:image/jpeg;base64,') || trimmed.startsWith('data:image/png;base64,') || trimmed.startsWith('data:image/webp;base64,')) {
    if (Buffer.byteLength(trimmed, 'utf8') <= MAX_UPLOAD_BYTES) return trimmed;
  }
  return fallback;
}

function calculateDeliveryFee(distanceKm: number, settings: StoredDeliverySettings): { fee: number; inRange: boolean; label: string } {
  if (!Number.isFinite(distanceKm) || distanceKm < 0) {
    return { fee: 0, inRange: false, label: 'Jarak belum valid' };
  }
  if (distanceKm > settings.maxDistanceKm) {
    return {
      fee: 0,
      inRange: false,
      label: `Di luar jangkauan (> ${settings.maxDistanceKm} km)`,
    };
  }
  const sortedTiers = [...settings.tiers].sort((a, b) => a.maxKm - b.maxKm);
  for (const tier of sortedTiers) {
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

function getAdminAuthMode(db: DatabaseSchema): 'env' | 'claimed' | 'unclaimed' {
  if (process.env.ADMIN_PASSWORD && process.env.ADMIN_PASSWORD.trim().length > 0) {
    return 'env';
  }
  if (db.adminAuth.passwordHash && db.adminAuth.salt) {
    return 'claimed';
  }
  return 'unclaimed';
}

function issueSession(label: string): string {
  const token = crypto.randomBytes(32).toString('hex');
  adminSessions.set(token, { createdAt: Date.now(), label });
  return token;
}

function requireAdmin(req: Request, res: Response, next: NextFunction): void {
  const authHeader = req.headers.authorization;
  if (!authHeader || !authHeader.startsWith('Bearer ')) {
    res.status(401).json({ error: 'Sesi admin diperlukan.' });
    return;
  }
  const token = authHeader.slice(7).trim();
  const session = adminSessions.get(token);
  if (!session || Date.now() - session.createdAt > SESSION_TTL_MS) {
    if (session) adminSessions.delete(token);
    res.status(401).json({ error: 'Sesi admin telah berakhir. Silakan masuk kembali.' });
    return;
  }
  next();
}

async function startServer() {
  const app = express();
  app.use(express.json({ limit: '3mb' }));

  // Health check
  app.get('/api/health', (_req, res) => {
    res.json({ status: 'ok', service: 'mada-treatment' });
  });

  // Public bootstrap data (never exposes customers, bookings PII, or promoter WhatsApp numbers)
  app.get('/api/public/catalog', (_req, res) => {
    const db = readDb();
    const activeTreatments = [...db.treatments]
      .filter((t) => t.isActive && t.price >= 50000)
      .sort((a, b) => a.sortOrder - b.sortOrder);

    res.json({
      treatments: activeTreatments,
      deliverySettings: db.deliverySettings,
      bookedSlotsByDate: db.bookings
        .filter((b) => b.status !== 'cancelled')
        .reduce<Record<string, string[]>>((acc, b) => {
          if (!acc[b.scheduleDate]) acc[b.scheduleDate] = [];
          acc[b.scheduleDate].push(b.scheduleSlot);
          return acc;
        }, {}),
    });
  });

  // Check slot availability for a date
  app.get('/api/bookings/availability', (req, res) => {
    const date = sanitizeText(req.query.date, 20);
    if (!/^\d{4}-\d{2}-\d{2}$/.test(date)) {
      res.status(400).json({ error: 'Format tanggal tidak valid.' });
      return;
    }
    const db = readDb();
    const takenSlots = db.bookings
      .filter((b) => b.scheduleDate === date && b.status !== 'cancelled')
      .map((b) => b.scheduleSlot);
    res.json({ date, takenSlots });
  });

  // Validate referral code (returns only minimal public info, NO promoter phone!)
  app.post('/api/referrals/validate', (req, res) => {
    const code = sanitizeCode(req.body?.code);
    const trackApply = Boolean(req.body?.trackApply);
    if (!code) {
      res.status(400).json({ valid: false, code: '', reason: 'Masukkan kode referral terlebih dahulu.' });
      return;
    }

    const db = readDb();
    const promoter = db.referrals.find((r) => r.code.toUpperCase() === code);
    if (!promoter) {
      res.json({ valid: false, code, reason: 'Kode referral tidak ditemukan.' });
      return;
    }
    if (!promoter.isActive) {
      res.json({ valid: false, code, reason: 'Kode referral ini sedang tidak aktif.' });
      return;
    }

    if (trackApply) {
      promoter.codeUseCount += 1;
      db.referralUsages.unshift({
        id: `ru-${crypto.randomUUID().slice(0, 8)}`,
        type: 'code_applied',
        code: promoter.code,
        promoterId: promoter.id,
        promoterName: promoter.name,
        createdAt: new Date().toISOString(),
      });
      writeDb(db);
    }

    res.json({
      valid: true,
      code: promoter.code,
      promoterId: promoter.id,
      promoterName: promoter.name,
      discountAmount: promoter.discountAmount,
      discountAppliesTo: db.deliverySettings.discountAppliesTo,
    });
  });

  // Track referral URL visit (?ref=CODE) separately from code application and booking completion
  app.post('/api/referrals/track-visit', (req, res) => {
    const code = sanitizeCode(req.body?.code);
    if (!code) {
      res.json({ tracked: false });
      return;
    }
    const db = readDb();
    const promoter = db.referrals.find((r) => r.code.toUpperCase() === code && r.isActive);
    if (!promoter) {
      res.json({ tracked: false });
      return;
    }
    promoter.visitCount += 1;
    db.referralUsages.unshift({
      id: `ru-${crypto.randomUUID().slice(0, 8)}`,
      type: 'visit',
      code: promoter.code,
      promoterId: promoter.id,
      promoterName: promoter.name,
      createdAt: new Date().toISOString(),
    });
    writeDb(db);
    res.json({
      tracked: true,
      code: promoter.code,
      promoterName: promoter.name,
      discountAmount: promoter.discountAmount,
      discountAppliesTo: db.deliverySettings.discountAppliesTo,
    });
  });

  // Create booking (server recomputes subtotal, discount, delivery fee, and total to prevent tampering)
  app.post('/api/bookings', (req, res) => {
    const db = readDb();
    const treatmentIds = Array.isArray(req.body?.treatmentIds)
      ? req.body.treatmentIds.filter((id: unknown): id is string => typeof id === 'string').slice(0, 12)
      : [];
    const scheduleDate = sanitizeText(req.body?.scheduleDate, 20);
    const scheduleSlot = sanitizeText(req.body?.scheduleSlot, 10);
    const customerName = sanitizeText(req.body?.customerName, 120);
    const customerWhatsapp = sanitizePhone(req.body?.customerWhatsapp);
    const address = sanitizeText(req.body?.address, 400);
    const notes = sanitizeText(req.body?.notes, 500);
    const locationMode =
      req.body?.locationMode === 'gps' || req.body?.locationMode === 'manual' ? req.body.locationMode : 'demo';
    const distanceMode: 'manual_address' | 'area_estimate' | 'demo_simulation' =
      req.body?.distanceMode === 'manual_address'
        ? 'manual_address'
        : req.body?.distanceMode === 'demo_simulation'
        ? 'demo_simulation'
        : 'area_estimate';
    const customerLat =
      typeof req.body?.customerLat === 'number' && Number.isFinite(req.body.customerLat)
        ? req.body.customerLat
        : null;
    const customerLng =
      typeof req.body?.customerLng === 'number' && Number.isFinite(req.body.customerLng)
        ? req.body.customerLng
        : null;
    const distanceKm =
      typeof req.body?.distanceKm === 'number' && Number.isFinite(req.body.distanceKm)
        ? Math.round(req.body.distanceKm * 100) / 100
        : -1;
    const durationText = sanitizeText(req.body?.durationText, 60) || '—';
    const referralCodeInput = sanitizeCode(req.body?.referralCode);

    if (treatmentIds.length === 0) {
      res.status(400).json({ error: 'Pilih minimal satu layanan treatment.' });
      return;
    }
    if (!/^\d{4}-\d{2}-\d{2}$/.test(scheduleDate) || !/^\d{2}:\d{2}$/.test(scheduleSlot)) {
      res.status(400).json({ error: 'Pilih tanggal dan jam kunjungan yang valid.' });
      return;
    }
    if (customerName.length < 2) {
      res.status(400).json({ error: 'Nama lengkap minimal 2 karakter.' });
      return;
    }
    if (customerWhatsapp.length < 9) {
      res.status(400).json({ error: 'Nomor WhatsApp tidak valid.' });
      return;
    }
    if (address.length < 5) {
      res.status(400).json({ error: 'Alamat kunjungan wajib diisi lengkap.' });
      return;
    }

    // Slot conflict check
    const conflict = db.bookings.some(
      (b) => b.scheduleDate === scheduleDate && b.scheduleSlot === scheduleSlot && b.status !== 'cancelled'
    );
    if (conflict) {
      res.status(409).json({
        error: `Jadwal ${scheduleDate} pukul ${scheduleSlot} sudah terisi. Silakan pilih slot jam lain.`,
      });
      return;
    }

    // Authoritative treatment lookup
    const items = (treatmentIds as string[])
      .map((id: string) => db.treatments.find((t) => t.id === id && t.isActive))
      .filter((t: StoredTreatment | undefined): t is StoredTreatment => Boolean(t))
      .map((t: StoredTreatment) => ({
        treatmentId: t.id,
        name: t.name,
        price: t.price,
        durationMinutes: t.durationMinutes,
      }));

    if (items.length === 0) {
      res.status(400).json({ error: 'Layanan yang dipilih tidak tersedia.' });
      return;
    }

    // Authoritative delivery range & fee computation (skipped for manual address entries confirmed via WA)
    const isManualAddress = distanceMode === 'manual_address';
    const feeResult = isManualAddress
      ? { fee: 0, inRange: true, label: 'Konfirmasi via WA' }
      : calculateDeliveryFee(distanceKm, db.deliverySettings);
    if (!feeResult.inRange) {
      res.status(400).json({
        error: 'Lokasi di luar jangkauan layanan homecare. Silakan hubungi WhatsApp untuk permintaan khusus.',
      });
      return;
    }

    const treatmentSubtotal = items.reduce((sum: number, item: { price: number }) => sum + item.price, 0);

    // Authoritative referral discount validation
    let referralCode: string | null = null;
    let promoterId: string | null = null;
    let promoterName: string | null = null;
    let discountAmount = 0;

    if (referralCodeInput) {
      const promoter = db.referrals.find((r) => r.code.toUpperCase() === referralCodeInput && r.isActive);
      if (promoter) {
        referralCode = promoter.code;
        promoterId = promoter.id;
        promoterName = promoter.name;
        const maxDiscountBase =
          db.deliverySettings.discountAppliesTo === 'subtotal'
            ? treatmentSubtotal + feeResult.fee
            : treatmentSubtotal;
        discountAmount = Math.min(promoter.discountAmount, maxDiscountBase);
      }
    }

    const totalAmount = Math.max(0, treatmentSubtotal - discountAmount + feeResult.fee);
    const now = new Date().toISOString();

    // Upsert customer record
    let customer = db.customers.find((c) => c.whatsapp === customerWhatsapp);
    if (customer) {
      customer.fullName = customerName;
      customer.address = address;
      customer.totalBookings += 1;
      customer.totalSpent += totalAmount;
      customer.lastBookingAt = now;
    } else {
      customer = {
        id: `cust-${crypto.randomUUID().slice(0, 8)}`,
        fullName: customerName,
        whatsapp: customerWhatsapp,
        address,
        totalBookings: 1,
        totalSpent: totalAmount,
        lastBookingAt: now,
        createdAt: now,
      };
      db.customers.unshift(customer);
    }

    db.bookingSeq += 1;
    const year = new Date().getFullYear();
    const bookingCode = `MDT-${year}-${db.bookingSeq}`;
    const booking: StoredBooking = {
      id: `bk-${crypto.randomUUID().slice(0, 8)}`,
      bookingCode,
      customerId: customer.id,
      customerName,
      customerWhatsapp,
      address,
      notes,
      items,
      scheduleDate,
      scheduleSlot,
      locationMode,
      distanceMode,
      customerLat,
      customerLng,
      distanceKm,
      durationText,
      inRange: true,
      referralCode,
      promoterId,
      promoterName,
      treatmentSubtotal,
      discountAmount,
      deliveryFee: feeResult.fee,
      totalAmount,
      status: 'new',
      createdAt: now,
      updatedAt: now,
    };

    db.bookings.unshift(booking);

    // Record completed referral conversion separately from visits & code uses
    if (promoterId && referralCode && promoterName) {
      const promoter = db.referrals.find((r) => r.id === promoterId);
      if (promoter) {
        promoter.bookingCount += 1;
        promoter.totalRevenue += totalAmount;
      }
      db.referralUsages.unshift({
        id: `ru-${crypto.randomUUID().slice(0, 8)}`,
        type: 'booking_completed',
        code: referralCode,
        promoterId,
        promoterName,
        bookingId: booking.id,
        bookingCode: booking.bookingCode,
        transactionAmount: totalAmount,
        createdAt: now,
      });
    }

    writeDb(db);
    res.status(201).json({ booking });
  });

  // ==========================================================
  // ADMIN AUTH ROUTES (Server-side scrypt hash + Bearer memory token)
  // ==========================================================

  app.get('/api/admin/auth-status', (req, res) => {
    const db = readDb();
    const mode = getAdminAuthMode(db);
    const authHeader = req.headers.authorization;
    let authenticated = false;
    if (authHeader && authHeader.startsWith('Bearer ')) {
      const token = authHeader.slice(7).trim();
      const session = adminSessions.get(token);
      authenticated = Boolean(session && Date.now() - session.createdAt <= SESSION_TTL_MS);
    }
    res.json({ mode, authenticated });
  });

  app.post('/api/admin/setup', (req, res) => {
    const db = readDb();
    const mode = getAdminAuthMode(db);
    if (mode !== 'unclaimed') {
      res.status(403).json({ error: 'Password admin sudah dikonfigurasi.' });
      return;
    }
    const password = typeof req.body?.password === 'string' ? req.body.password : '';
    if (password.length < 6 || password.length > 100) {
      res.status(400).json({ error: 'Password minimal 6 karakter.' });
      return;
    }
    const salt = crypto.randomBytes(16).toString('hex');
    const hash = hashPassword(password, salt);
    db.adminAuth = {
      passwordHash: hash,
      salt,
      claimedAt: new Date().toISOString(),
    };
    writeDb(db);
    const token = issueSession('owner');
    res.status(201).json({ token, mode: 'claimed' });
  });

  app.post('/api/admin/login', (req, res) => {
    const db = readDb();
    const mode = getAdminAuthMode(db);
    const password = typeof req.body?.password === 'string' ? req.body.password : '';
    if (!password) {
      res.status(400).json({ error: 'Masukkan password admin.' });
      return;
    }

    if (mode === 'unclaimed') {
      res.status(409).json({ error: 'Akun admin belum diatur. Buat password pertama kali terlebih dahulu.' });
      return;
    }

    let valid = false;
    if (mode === 'env' && process.env.ADMIN_PASSWORD) {
      valid = safeCompareStrings(password, process.env.ADMIN_PASSWORD.trim());
    } else if (db.adminAuth.passwordHash && db.adminAuth.salt) {
      const candidate = hashPassword(password, db.adminAuth.salt);
      valid = safeCompareStrings(candidate, db.adminAuth.passwordHash);
    }

    if (!valid) {
      res.status(401).json({ error: 'Password admin tidak sesuai.' });
      return;
    }

    const token = issueSession('admin');
    res.json({ token, mode });
  });

  app.post('/api/admin/logout', (req, res) => {
    const authHeader = req.headers.authorization;
    if (authHeader && authHeader.startsWith('Bearer ')) {
      adminSessions.delete(authHeader.slice(7).trim());
    }
    res.json({ ok: true });
  });

  // ==========================================================
  // PROTECTED ADMIN DATA ROUTES
  // ==========================================================

  app.get('/api/admin/overview', requireAdmin, (_req, res) => {
    const db = readDb();
    const nonCancelled = db.bookings.filter((b) => b.status !== 'cancelled');
    res.json({
      totalBookings: db.bookings.length,
      newBookings: db.bookings.filter((b) => b.status === 'new').length,
      confirmedBookings: db.bookings.filter((b) => b.status === 'confirmed').length,
      completedBookings: db.bookings.filter((b) => b.status === 'completed').length,
      cancelledBookings: db.bookings.filter((b) => b.status === 'cancelled').length,
      totalRevenue: nonCancelled.reduce((sum, b) => sum + b.totalAmount, 0),
      activePromoters: db.referrals.filter((r) => r.isActive).length,
      totalReferralVisits: db.referrals.reduce((sum, r) => sum + r.visitCount, 0),
      totalReferralUses: db.referrals.reduce((sum, r) => sum + r.codeUseCount, 0),
      totalReferralBookings: db.referrals.reduce((sum, r) => sum + r.bookingCount, 0),
      recentBookings: db.bookings.slice(0, 8),
      pendingSlotsCount: db.bookings.filter((b) => b.status === 'new' || b.status === 'confirmed').length,
    });
  });

  app.get('/api/admin/bookings', requireAdmin, (_req, res) => {
    const db = readDb();
    res.json({ bookings: db.bookings, customers: db.customers });
  });

  app.patch('/api/admin/bookings/:id/status', requireAdmin, (req, res) => {
    const id = sanitizeText(req.params.id, 60);
    const status = req.body?.status;
    const allowedStatuses = ['new', 'confirmed', 'in_progress', 'completed', 'cancelled'];
    if (!allowedStatuses.includes(status)) {
      res.status(400).json({ error: 'Status booking tidak valid.' });
      return;
    }
    const db = readDb();
    const booking = db.bookings.find((b) => b.id === id);
    if (!booking) {
      res.status(404).json({ error: 'Booking tidak ditemukan.' });
      return;
    }
    const wasCancelled = booking.status === 'cancelled';
    const willBeCancelled = status === 'cancelled';
    if (wasCancelled !== willBeCancelled) {
      const delta = willBeCancelled ? -1 : 1;
      if (booking.promoterId) {
        const promoter = db.referrals.find((r) => r.id === booking.promoterId);
        if (promoter) {
          promoter.bookingCount = Math.max(0, promoter.bookingCount + delta);
          promoter.totalRevenue = Math.max(0, promoter.totalRevenue + delta * booking.totalAmount);
        }
      }
      const customer = db.customers.find((c) => c.id === booking.customerId);
      if (customer) {
        customer.totalBookings = Math.max(0, customer.totalBookings + delta);
        customer.totalSpent = Math.max(0, customer.totalSpent + delta * booking.totalAmount);
      }
    }
    booking.status = status;
    booking.updatedAt = new Date().toISOString();
    writeDb(db);
    res.json({ booking });
  });

  app.get('/api/admin/treatments', requireAdmin, (_req, res) => {
    const db = readDb();
    res.json({
      treatments: [...db.treatments].sort((a, b) => a.sortOrder - b.sortOrder),
    });
  });

  app.post('/api/admin/treatments', requireAdmin, (req, res) => {
    const db = readDb();
    const name = sanitizeText(req.body?.name, 100);
    const price = Number(req.body?.price);
    const durationMinutes = Number(req.body?.durationMinutes || 30);
    if (!name || !Number.isFinite(price) || price < 0) {
      res.status(400).json({ error: 'Nama layanan dan harga valid wajib diisi.' });
      return;
    }
    const slug = name
      .toLowerCase()
      .replace(/[^a-z0-9]+/g, '-')
      .replace(/^-|-$/g, '')
      .slice(0, 60);

    const newTreatment: StoredTreatment = {
      id: `trt-${crypto.randomUUID().slice(0, 8)}`,
      name,
      slug,
      category:
        req.body?.category === 'package' || req.body?.category === 'promo' ? req.body.category : 'single',
      shortDesc: sanitizeText(req.body?.shortDesc, 220),
      description: sanitizeText(req.body?.description, 800),
      benefits: Array.isArray(req.body?.benefits)
        ? req.body.benefits.map((b: unknown) => sanitizeText(b, 160)).filter(Boolean).slice(0, 8)
        : [],
      includes: Array.isArray(req.body?.includes)
        ? req.body.includes.map((i: unknown) => sanitizeText(i, 120)).filter(Boolean).slice(0, 12)
        : undefined,
      price: Math.round(price),
      originalPrice:
        req.body?.originalPrice && Number.isFinite(Number(req.body.originalPrice))
          ? Math.round(Number(req.body.originalPrice))
          : null,
      durationMinutes: Number.isFinite(durationMinutes) && durationMinutes > 0 ? Math.round(durationMinutes) : 30,
      imageUrl: sanitizeImageUrl(req.body?.imageUrl, IMAGE_PATHS.totok),
      isPromo: Boolean(req.body?.isPromo),
      promoLabel: sanitizeText(req.body?.promoLabel, 60) || undefined,
      isDemoPrice: Boolean(req.body?.isDemoPrice),
      isActive: req.body?.isActive !== false,
      sortOrder: db.treatments.length + 1,
      featured: Boolean(req.body?.featured),
    };

    db.treatments.push(newTreatment);
    writeDb(db);
    res.status(201).json({ treatment: newTreatment });
  });

  app.patch('/api/admin/treatments/:id', requireAdmin, (req, res) => {
    const id = sanitizeText(req.params.id, 60);
    const db = readDb();
    const trt = db.treatments.find((t) => t.id === id);
    if (!trt) {
      res.status(404).json({ error: 'Layanan tidak ditemukan.' });
      return;
    }

    if (typeof req.body?.name === 'string') trt.name = sanitizeText(req.body.name, 100) || trt.name;
    if (req.body?.category === 'single' || req.body?.category === 'package' || req.body?.category === 'promo') {
      trt.category = req.body.category;
    }
    if (typeof req.body?.shortDesc === 'string') trt.shortDesc = sanitizeText(req.body.shortDesc, 220);
    if (typeof req.body?.description === 'string') trt.description = sanitizeText(req.body.description, 800);
    if (Array.isArray(req.body?.benefits)) {
      trt.benefits = req.body.benefits.map((b: unknown) => sanitizeText(b, 160)).filter(Boolean).slice(0, 8);
    }
    if (Array.isArray(req.body?.includes)) {
      trt.includes = req.body.includes.map((i: unknown) => sanitizeText(i, 120)).filter(Boolean).slice(0, 12);
    }
    if (req.body?.price !== undefined && Number.isFinite(Number(req.body.price))) {
      trt.price = Math.max(0, Math.round(Number(req.body.price)));
    }
    if (req.body?.originalPrice !== undefined) {
      trt.originalPrice =
        req.body.originalPrice && Number.isFinite(Number(req.body.originalPrice))
          ? Math.max(0, Math.round(Number(req.body.originalPrice)))
          : null;
    }
    if (req.body?.durationMinutes !== undefined && Number.isFinite(Number(req.body.durationMinutes))) {
      trt.durationMinutes = Math.max(5, Math.round(Number(req.body.durationMinutes)));
    }
    if (typeof req.body?.imageUrl === 'string') {
      trt.imageUrl = sanitizeImageUrl(req.body.imageUrl, trt.imageUrl);
    }
    if (typeof req.body?.isPromo === 'boolean') trt.isPromo = req.body.isPromo;
    if (typeof req.body?.promoLabel === 'string') trt.promoLabel = sanitizeText(req.body.promoLabel, 60) || undefined;
    if (typeof req.body?.isDemoPrice === 'boolean') trt.isDemoPrice = req.body.isDemoPrice;
    if (typeof req.body?.isActive === 'boolean') trt.isActive = req.body.isActive;
    if (typeof req.body?.featured === 'boolean') trt.featured = req.body.featured;

    writeDb(db);
    res.json({ treatment: trt });
  });

  app.delete('/api/admin/treatments/:id', requireAdmin, (req, res) => {
    const id = sanitizeText(req.params.id, 60);
    const db = readDb();
    const index = db.treatments.findIndex((t) => t.id === id);
    if (index === -1) {
      res.status(404).json({ error: 'Layanan tidak ditemukan.' });
      return;
    }
    db.treatments.splice(index, 1);
    writeDb(db);
    res.json({ deleted: true });
  });

  app.get('/api/admin/referrals', requireAdmin, (_req, res) => {
    const db = readDb();
    res.json({
      referrals: db.referrals,
      usages: db.referralUsages.slice(0, 100),
      bookings: db.bookings.filter((b) => Boolean(b.referralCode)),
    });
  });

  app.post('/api/admin/referrals', requireAdmin, (req, res) => {
    const db = readDb();
    const name = sanitizeText(req.body?.name, 80);
    const whatsapp = sanitizePhone(req.body?.whatsapp);
    const rawCode = sanitizeCode(req.body?.code);
    const code = rawCode || sanitizeCode(`${name.replace(/\s+/g, '').slice(0, 6)}${Math.floor(10 + Math.random() * 89)}`);
    const discountAmount = Number(req.body?.discountAmount ?? 5000);

    if (!name || !code) {
      res.status(400).json({ error: 'Nama promotor dan kode referral wajib diisi.' });
      return;
    }
    if (db.referrals.some((r) => r.code.toUpperCase() === code)) {
      res.status(409).json({ error: `Kode referral ${code} sudah digunakan promotor lain.` });
      return;
    }

    const promoter: StoredReferral = {
      id: `prom-${crypto.randomUUID().slice(0, 8)}`,
      name,
      whatsapp,
      code,
      discountAmount: Number.isFinite(discountAmount) && discountAmount >= 0 ? Math.round(discountAmount) : 5000,
      isActive: req.body?.isActive !== false,
      visitCount: 0,
      codeUseCount: 0,
      bookingCount: 0,
      totalRevenue: 0,
      createdAt: new Date().toISOString(),
    };

    db.referrals.unshift(promoter);
    writeDb(db);
    res.status(201).json({ promoter });
  });

  app.patch('/api/admin/referrals/:id', requireAdmin, (req, res) => {
    const id = sanitizeText(req.params.id, 60);
    const db = readDb();
    const promoter = db.referrals.find((r) => r.id === id);
    if (!promoter) {
      res.status(404).json({ error: 'Promotor tidak ditemukan.' });
      return;
    }

    if (typeof req.body?.name === 'string') promoter.name = sanitizeText(req.body.name, 80) || promoter.name;
    if (typeof req.body?.whatsapp === 'string') promoter.whatsapp = sanitizePhone(req.body.whatsapp);
    if (typeof req.body?.code === 'string') {
      const nextCode = sanitizeCode(req.body.code);
      if (!nextCode) {
        res.status(400).json({ error: 'Kode referral tidak valid.' });
        return;
      }
      if (db.referrals.some((r) => r.id !== id && r.code.toUpperCase() === nextCode)) {
        res.status(409).json({ error: `Kode ${nextCode} sudah digunakan.` });
        return;
      }
      promoter.code = nextCode;
    }
    if (req.body?.discountAmount !== undefined && Number.isFinite(Number(req.body.discountAmount))) {
      promoter.discountAmount = Math.max(0, Math.round(Number(req.body.discountAmount)));
    }
    if (typeof req.body?.isActive === 'boolean') promoter.isActive = req.body.isActive;

    writeDb(db);
    res.json({ promoter });
  });

  app.delete('/api/admin/referrals/:id', requireAdmin, (req, res) => {
    const id = sanitizeText(req.params.id, 60);
    const db = readDb();
    const idx = db.referrals.findIndex((r) => r.id === id);
    if (idx === -1) {
      res.status(404).json({ error: 'Promotor tidak ditemukan.' });
      return;
    }
    db.referrals.splice(idx, 1);
    writeDb(db);
    res.json({ deleted: true });
  });

  app.get('/api/admin/settings', requireAdmin, (_req, res) => {
    const db = readDb();
    res.json({ deliverySettings: db.deliverySettings, hubPresets: HUB_PRESETS });
  });

  app.put('/api/admin/settings', requireAdmin, (req, res) => {
    const db = readDb();
    const s = req.body?.deliverySettings;
    if (!s || typeof s !== 'object') {
      res.status(400).json({ error: 'Data konfigurasi tidak valid.' });
      return;
    }

    db.deliverySettings = {
      businessName: sanitizeText(s.businessName, 100) || db.deliverySettings.businessName,
      tagline: sanitizeText(s.tagline, 120) || db.deliverySettings.tagline,
      hubPreset: s.hubPreset === 'nglegok' || s.hubPreset === 'talun' ? s.hubPreset : 'custom',
      originName: sanitizeText(s.originName, 160) || db.deliverySettings.originName,
      originAddress: sanitizeText(s.originAddress, 300) || db.deliverySettings.originAddress,
      originLat: Number.isFinite(Number(s.originLat)) ? Number(s.originLat) : db.deliverySettings.originLat,
      originLng: Number.isFinite(Number(s.originLng)) ? Number(s.originLng) : db.deliverySettings.originLng,
      maxDistanceKm:
        Number.isFinite(Number(s.maxDistanceKm)) && Number(s.maxDistanceKm) > 0
          ? Number(s.maxDistanceKm)
          : db.deliverySettings.maxDistanceKm,
      tiers: Array.isArray(s.tiers)
        ? s.tiers.slice(0, 8).map((t: Record<string, unknown>, i: number) => ({
            id: sanitizeText(t.id, 40) || `tier-${i + 1}`,
            minKm: Math.max(0, Number(t.minKm) || 0),
            maxKm: Math.max(0.1, Number(t.maxKm) || 3),
            fee: Math.max(0, Math.round(Number(t.fee) || 0)),
            label: sanitizeText(t.label, 80) || `Tier ${i + 1}`,
          }))
        : db.deliverySettings.tiers,
      discountAppliesTo: s.discountAppliesTo === 'subtotal' ? 'subtotal' : 'treatment',
      whatsappNglegok: sanitizePhone(s.whatsappNglegok) || db.deliverySettings.whatsappNglegok,
      whatsappTalun: sanitizePhone(s.whatsappTalun) || db.deliverySettings.whatsappTalun,
      instagramHandle: sanitizeText(s.instagramHandle, 60) || db.deliverySettings.instagramHandle,
      operatingHours: sanitizeText(s.operatingHours, 100) || db.deliverySettings.operatingHours,
      isDemoConfig: Boolean(s.isDemoConfig),
      serviceAreas: Array.isArray(s.serviceAreas)
        ? s.serviceAreas.map((a: unknown) => sanitizeText(a, 50)).filter(Boolean).slice(0, 12)
        : db.deliverySettings.serviceAreas,
    };

    writeDb(db);
    res.json({ deliverySettings: db.deliverySettings });
  });

  // Direct download for the standalone single-file HTML bundle
  app.get('/download/mada-treatment.html', (_req, res) => {
    const filePath = path.resolve(process.cwd(), 'mada-treatment.html');
    if (!fs.existsSync(filePath)) {
      res.status(404).json({
        error: 'File mada-treatment.html belum tersedia. Jalankan npm run build:single terlebih dahulu.',
      });
      return;
    }
    res.download(filePath, 'mada-treatment.html');
  });

  // Frontend middleware / static production serving
  if (process.env.NODE_ENV !== 'production') {
    const vite = await createViteServer({
      server: { middlewareMode: true, hmr: false, ws: false },
      appType: 'spa',
    });
    app.get('/@vite/client', async (_req, res, next) => {
      try {
        const result = await vite.transformRequest('/@vite/client');
        if (!result) {
          next();
          return;
        }
        // Keep Vite's real client exports (updateStyle/removeStyle/ErrorOverlay/createHotContext)
        // while skipping the disabled HMR WebSocket handshake that logs errors in proxied previews.
        const patched = result.code.replace(
          'await wsTransport.connect(handlers);',
          'return;'
        );
        res.type('application/javascript').send(patched);
      } catch {
        next();
      }
    });
    app.use(vite.middlewares);
  } else {
    const distPath = path.resolve(process.cwd(), 'dist');
    app.use(express.static(distPath));
    app.get('*', (_req, res) => {
      res.sendFile(path.resolve(distPath, 'index.html'));
    });
  }

  app.listen(PORT, '0.0.0.0', () => {
    console.log(`MADA TREATMENT server running on http://localhost:${PORT}`);
  });
}

void startServer();
