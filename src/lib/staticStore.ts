import {
  AdminOverview,
  Booking,
  BookingStatus,
  CustomerRecord,
  DeliverySettings,
  ReferralPromoter,
  ReferralUsage,
  Treatment,
  ValidatedReferral,
} from '../types';
import { computeDeliveryFeeLocal } from './format';

const STORAGE_KEY = 'mada_static_db_v6';
const LEGACY_V5_STORAGE_KEY = 'mada_static_db_v5';
const LEGACY_V4_STORAGE_KEY = 'mada_static_db_v4';
const LEGACY_V3_STORAGE_KEY = 'mada_static_db_v3';
const LEGACY_V2_STORAGE_KEY = 'mada_static_db_v2';
const LEGACY_STORAGE_KEY = 'mada_static_db_v1';

const NEW_PROMO_PACKAGES_2026: Treatment[] = [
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
    imageUrl: '/src/assets/images/treatment_vshape_sculpt_1798099509913.jpg',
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
    imageUrl: '/src/assets/images/treatment_massage_kepala_1798099511496.jpg',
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
    imageUrl: '/assets/aistudio/WhatsApp_Image_2026-12-26_at_14.40.21_b186ec8d.jpeg',
    isPromo: true,
    promoLabel: 'Paket Lengkap · Hemat 50K',
    isDemoPrice: false,
    isActive: true,
    sortOrder: 5,
    featured: true,
  },
];

interface StaticDb {
  adminHash: string | null;
  treatments: Treatment[];
  customers: CustomerRecord[];
  bookings: Booking[];
  referrals: ReferralPromoter[];
  referralUsages: ReferralUsage[];
  deliverySettings: DeliverySettings;
  bookingSeq: number;
}

export const STATIC_HUB_PRESETS = {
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
};

function createSeedDb(): StaticDb {
  const now = new Date().toISOString();
  const futureDate = new Date(Date.now() + 86400000 * 2).toISOString().slice(0, 10);

  return {
    adminHash: null,
    deliverySettings: {
      businessName: 'MADA TREATMENT',
      tagline: 'Your Beauty, Our Care',
      hubPreset: 'nglegok',
      originName: STATIC_HUB_PRESETS.nglegok.originName,
      originAddress: STATIC_HUB_PRESETS.nglegok.originAddress,
      originLat: STATIC_HUB_PRESETS.nglegok.originLat,
      originLng: STATIC_HUB_PRESETS.nglegok.originLng,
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
        imageUrl: '/src/assets/images/treatment_totok_wajah_1798099509210.jpg',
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
        imageUrl: '/src/assets/images/treatment_vshape_sculpt_1798099509913.jpg',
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
        imageUrl: '/src/assets/images/treatment_vshape_sculpt_1798099509913.jpg',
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

function migrateCatalogToMin50kAndHome75k(db: StaticDb): StaticDb {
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
        ['trt-paket-vshape', 'trt-paket-massage-kepala', 'trt-paket-nail-art'].includes(t.id)
      ) {
        return { ...t, isActive: true, featured: true, isPromo: true };
      }
      return t;
    });
  const priorityIds = [
    'trt-paket-vshape',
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
  return db;
}

function stripDemoRecords(db: StaticDb): StaticDb {
  const hadDemoBooking = db.bookings.some((b) => b.id === 'bk-demo-1');
  db.bookings = db.bookings.filter((b) => b.id !== 'bk-demo-1');
  db.customers = db.customers.filter((c) => c.id !== 'cust-demo-1');
  db.referralUsages = db.referralUsages.filter((u) => !u.id.startsWith('ru-demo-'));
  if (hadDemoBooking) {
    db.referrals = db.referrals.map((r) => {
      if (r.id === 'prom-ilzam' || r.id === 'prom-ngilma') {
        return { ...r, visitCount: 0, codeUseCount: 0, bookingCount: 0, totalRevenue: 0 };
      }
      return r;
    });
  }
  db.treatments = db.treatments
    .filter((t) => t.id !== 'trt-low-budget' && t.slug !== 'paket-low-budget')
    .map((t) => ({ ...t, isDemoPrice: false }));
  db.treatments.forEach((t, idx) => {
    t.sortOrder = idx + 1;
  });
  db.deliverySettings.isDemoConfig = false;
  db.deliverySettings.whatsappNglegok = '085649779534';
  db.deliverySettings.originName = db.deliverySettings.originName
    .replace(/\s*\(Placeholder DEMO\)/gi, '')
    .trim();
  db.deliverySettings.originAddress = db.deliverySettings.originAddress
    .replace(/\s*\(Titik Awal DEMO\)/gi, '')
    .trim();
  if (db.bookings.length === 0 && db.bookingSeq === 1001) {
    db.bookingSeq = 1000;
  }
  return db;
}

function loadStaticDb(): StaticDb {
  try {
    const raw = window.localStorage.getItem(STORAGE_KEY);
    if (raw) {
      return JSON.parse(raw) as StaticDb;
    }
    const legacyV5Raw = window.localStorage.getItem(LEGACY_V5_STORAGE_KEY);
    if (legacyV5Raw) {
      const db = stripDemoRecords(migrateCatalogToMin50kAndHome75k(JSON.parse(legacyV5Raw) as StaticDb));
      saveStaticDb(db);
      return db;
    }
    const legacyV4Raw = window.localStorage.getItem(LEGACY_V4_STORAGE_KEY);
    if (legacyV4Raw) {
      const db = stripDemoRecords(migrateCatalogToMin50kAndHome75k(JSON.parse(legacyV4Raw) as StaticDb));
      saveStaticDb(db);
      return db;
    }
    const legacyV3Raw = window.localStorage.getItem(LEGACY_V3_STORAGE_KEY);
    if (legacyV3Raw) {
      const db = stripDemoRecords(migrateCatalogToMin50kAndHome75k(JSON.parse(legacyV3Raw) as StaticDb));
      db.deliverySettings.serviceAreas = ['Blitar dan sekitarnya'];
      saveStaticDb(db);
      return db;
    }
    const legacyV2Raw = window.localStorage.getItem(LEGACY_V2_STORAGE_KEY);
    if (legacyV2Raw) {
      const db = stripDemoRecords(migrateCatalogToMin50kAndHome75k(JSON.parse(legacyV2Raw) as StaticDb));
      db.deliverySettings.serviceAreas = ['Blitar dan sekitarnya'];
      saveStaticDb(db);
      return db;
    }
    const legacyRaw = window.localStorage.getItem(LEGACY_STORAGE_KEY);
    if (legacyRaw) {
      const db = JSON.parse(legacyRaw) as StaticDb;
      let insertAt = db.treatments.findIndex((t) => t.id === 'trt-low-budget');
      insertAt = insertAt >= 0 ? insertAt + 1 : db.treatments.length;
      for (const pkg of NEW_PROMO_PACKAGES_2026) {
        if (!db.treatments.some((t) => t.id === pkg.id)) {
          db.treatments.splice(insertAt, 0, { ...pkg });
          insertAt += 1;
        }
      }
      stripDemoRecords(migrateCatalogToMin50kAndHome75k(db));
      if (db.deliverySettings.instagramHandle === '@madatreatment') {
        db.deliverySettings.instagramHandle = '@mada_treatment';
      }
      db.deliverySettings.serviceAreas = ['Blitar dan sekitarnya'];
      saveStaticDb(db);
      return db;
    }
  } catch {
    // Ignore storage read error
  }
  const seed = createSeedDb();
  saveStaticDb(seed);
  return seed;
}

function saveStaticDb(db: StaticDb): void {
  try {
    window.localStorage.setItem(STORAGE_KEY, JSON.stringify(db));
  } catch {
    // Ignore quota errors
  }
}

function uid(prefix: string): string {
  return `${prefix}-${Math.random().toString(36).slice(2, 10)}`;
}

async function sha256(text: string): Promise<string> {
  if (window.crypto?.subtle) {
    const data = new TextEncoder().encode(text);
    const hash = await window.crypto.subtle.digest('SHA-256', data);
    return Array.from(new Uint8Array(hash))
      .map((b) => b.toString(16).padStart(2, '0'))
      .join('');
  }
  return text;
}

export const staticStore = {
  getPublicCatalog() {
    const db = loadStaticDb();
    return {
      treatments: [...db.treatments]
        .filter((t) => t.isActive && t.price >= 50000)
        .sort((a, b) => a.sortOrder - b.sortOrder),
      deliverySettings: db.deliverySettings,
      bookedSlotsByDate: db.bookings
        .filter((b) => b.status !== 'cancelled')
        .reduce<Record<string, string[]>>((acc, b) => {
          if (!acc[b.scheduleDate]) acc[b.scheduleDate] = [];
          acc[b.scheduleDate].push(b.scheduleSlot);
          return acc;
        }, {}),
    };
  },

  getAvailability(date: string) {
    const db = loadStaticDb();
    return {
      date,
      takenSlots: db.bookings
        .filter((b) => b.scheduleDate === date && b.status !== 'cancelled')
        .map((b) => b.scheduleSlot),
    };
  },

  validateReferral(codeRaw: string, trackApply = false): ValidatedReferral {
    const code = codeRaw.trim().toUpperCase().replace(/[^A-Z0-9_-]/g, '').slice(0, 24);
    if (!code) return { valid: false, code: '', reason: 'Masukkan kode referral terlebih dahulu.' };
    const db = loadStaticDb();
    const promoter = db.referrals.find((r) => r.code.toUpperCase() === code);
    if (!promoter) return { valid: false, code, reason: 'Kode referral tidak ditemukan.' };
    if (!promoter.isActive) return { valid: false, code, reason: 'Kode referral ini sedang tidak aktif.' };
    if (trackApply) {
      promoter.codeUseCount += 1;
      db.referralUsages.unshift({
        id: uid('ru'),
        type: 'code_applied',
        code: promoter.code,
        promoterId: promoter.id,
        promoterName: promoter.name,
        createdAt: new Date().toISOString(),
      });
      saveStaticDb(db);
    }
    return {
      valid: true,
      code: promoter.code,
      promoterId: promoter.id,
      promoterName: promoter.name,
      discountAmount: promoter.discountAmount,
      discountAppliesTo: db.deliverySettings.discountAppliesTo,
    };
  },

  trackVisit(codeRaw: string) {
    const code = codeRaw.trim().toUpperCase().replace(/[^A-Z0-9_-]/g, '').slice(0, 24);
    const db = loadStaticDb();
    const promoter = db.referrals.find((r) => r.code.toUpperCase() === code && r.isActive);
    if (!promoter) return { tracked: false };
    promoter.visitCount += 1;
    db.referralUsages.unshift({
      id: uid('ru'),
      type: 'visit',
      code: promoter.code,
      promoterId: promoter.id,
      promoterName: promoter.name,
      createdAt: new Date().toISOString(),
    });
    saveStaticDb(db);
    return {
      tracked: true,
      code: promoter.code,
      promoterName: promoter.name,
      discountAmount: promoter.discountAmount,
      discountAppliesTo: db.deliverySettings.discountAppliesTo,
    };
  },

  createBooking(payload: {
    treatmentIds: string[];
    scheduleDate: string;
    scheduleSlot: string;
    customerName: string;
    customerWhatsapp: string;
    address: string;
    notes: string;
    locationMode: 'gps' | 'manual' | 'demo';
    distanceMode: 'manual_address' | 'area_estimate' | 'demo_simulation';
    customerLat: number | null;
    customerLng: number | null;
    distanceKm: number;
    durationText: string;
    referralCode?: string;
  }): { booking: Booking } {
    const db = loadStaticDb();
    const conflict = db.bookings.some(
      (b) => b.scheduleDate === payload.scheduleDate && b.scheduleSlot === payload.scheduleSlot && b.status !== 'cancelled'
    );
    if (conflict) {
      throw new Error(`Jadwal ${payload.scheduleDate} pukul ${payload.scheduleSlot} sudah terisi.`);
    }
    const items = payload.treatmentIds
      .map((id) => db.treatments.find((t) => t.id === id && t.isActive))
      .filter((t): t is Treatment => Boolean(t))
      .map((t) => ({
        treatmentId: t.id,
        name: t.name,
        price: t.price,
        durationMinutes: t.durationMinutes,
      }));
    if (items.length === 0) throw new Error('Pilih minimal satu layanan.');

    const isManualAddress = payload.distanceMode === 'manual_address';
    const feeRes = isManualAddress
      ? { fee: 0, inRange: true, label: 'Konfirmasi via WA' }
      : computeDeliveryFeeLocal(payload.distanceKm, db.deliverySettings);
    if (!feeRes.inRange) {
      throw new Error('Lokasi di luar jangkauan layanan homecare.');
    }

    const treatmentSubtotal = items.reduce((s, i) => s + i.price, 0);
    let referralCode: string | null = null;
    let promoterId: string | null = null;
    let promoterName: string | null = null;
    let discountAmount = 0;

    if (payload.referralCode) {
      const code = payload.referralCode.trim().toUpperCase();
      const promoter = db.referrals.find((r) => r.code.toUpperCase() === code && r.isActive);
      if (promoter) {
        referralCode = promoter.code;
        promoterId = promoter.id;
        promoterName = promoter.name;
        const base =
          db.deliverySettings.discountAppliesTo === 'subtotal'
            ? treatmentSubtotal + feeRes.fee
            : treatmentSubtotal;
        discountAmount = Math.min(promoter.discountAmount, base);
      }
    }

    const totalAmount = Math.max(0, treatmentSubtotal - discountAmount + feeRes.fee);
    const now = new Date().toISOString();

    let customer = db.customers.find((c) => c.whatsapp === payload.customerWhatsapp);
    if (customer) {
      customer.fullName = payload.customerName;
      customer.address = payload.address;
      customer.totalBookings += 1;
      customer.totalSpent += totalAmount;
      customer.lastBookingAt = now;
    } else {
      customer = {
        id: uid('cust'),
        fullName: payload.customerName,
        whatsapp: payload.customerWhatsapp,
        address: payload.address,
        totalBookings: 1,
        totalSpent: totalAmount,
        lastBookingAt: now,
        createdAt: now,
      };
      db.customers.unshift(customer);
    }

    db.bookingSeq += 1;
    const booking: Booking = {
      id: uid('bk'),
      bookingCode: `MDT-${new Date().getFullYear()}-${db.bookingSeq}`,
      customerId: customer.id,
      customerName: payload.customerName,
      customerWhatsapp: payload.customerWhatsapp,
      address: payload.address,
      notes: payload.notes,
      items,
      scheduleDate: payload.scheduleDate,
      scheduleSlot: payload.scheduleSlot,
      locationMode: payload.locationMode,
      distanceMode: payload.distanceMode,
      customerLat: payload.customerLat,
      customerLng: payload.customerLng,
      distanceKm: payload.distanceKm,
      durationText: payload.durationText,
      inRange: true,
      referralCode,
      promoterId,
      promoterName,
      treatmentSubtotal,
      discountAmount,
      deliveryFee: feeRes.fee,
      totalAmount,
      status: 'new',
      createdAt: now,
      updatedAt: now,
    };
    db.bookings.unshift(booking);

    if (promoterId && referralCode && promoterName) {
      const promoter = db.referrals.find((r) => r.id === promoterId);
      if (promoter) {
        promoter.bookingCount += 1;
        promoter.totalRevenue += totalAmount;
      }
      db.referralUsages.unshift({
        id: uid('ru'),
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

    saveStaticDb(db);
    return { booking };
  },

  getAdminAuthStatus() {
    const db = loadStaticDb();
    return { mode: (db.adminHash ? 'claimed' : 'unclaimed') as 'claimed' | 'unclaimed', authenticated: false };
  },

  async setupAdmin(password: string) {
    const db = loadStaticDb();
    db.adminHash = await sha256(`mada-static:${password}`);
    saveStaticDb(db);
    return { token: `static-${uid('tok')}`, mode: 'claimed' as const };
  },

  async loginAdmin(password: string) {
    const db = loadStaticDb();
    const candidate = await sha256(`mada-static:${password}`);
    if (!db.adminHash || candidate !== db.adminHash) {
      throw new Error('Password admin tidak sesuai.');
    }
    return { token: `static-${uid('tok')}`, mode: 'claimed' };
  },

  getOverview(): AdminOverview {
    const db = loadStaticDb();
    const nonCancelled = db.bookings.filter((b) => b.status !== 'cancelled');
    return {
      totalBookings: db.bookings.length,
      newBookings: db.bookings.filter((b) => b.status === 'new').length,
      confirmedBookings: db.bookings.filter((b) => b.status === 'confirmed').length,
      completedBookings: db.bookings.filter((b) => b.status === 'completed').length,
      cancelledBookings: db.bookings.filter((b) => b.status === 'cancelled').length,
      totalRevenue: nonCancelled.reduce((s, b) => s + b.totalAmount, 0),
      activePromoters: db.referrals.filter((r) => r.isActive).length,
      totalReferralVisits: db.referrals.reduce((s, r) => s + r.visitCount, 0),
      totalReferralUses: db.referrals.reduce((s, r) => s + r.codeUseCount, 0),
      totalReferralBookings: db.referrals.reduce((s, r) => s + r.bookingCount, 0),
      recentBookings: db.bookings.slice(0, 8),
      pendingSlotsCount: db.bookings.filter((b) => b.status === 'new' || b.status === 'confirmed').length,
    };
  },

  getBookings() {
    const db = loadStaticDb();
    return { bookings: db.bookings, customers: db.customers };
  },

  updateBookingStatus(id: string, status: BookingStatus) {
    const db = loadStaticDb();
    const b = db.bookings.find((item) => item.id === id);
    if (!b) throw new Error('Booking tidak ditemukan.');
    const wasCancelled = b.status === 'cancelled';
    const willBeCancelled = status === 'cancelled';
    if (wasCancelled !== willBeCancelled) {
      const delta = willBeCancelled ? -1 : 1;
      if (b.promoterId) {
        const promoter = db.referrals.find((r) => r.id === b.promoterId);
        if (promoter) {
          promoter.bookingCount = Math.max(0, promoter.bookingCount + delta);
          promoter.totalRevenue = Math.max(0, promoter.totalRevenue + delta * b.totalAmount);
        }
      }
      const customer = db.customers.find((c) => c.id === b.customerId);
      if (customer) {
        customer.totalBookings = Math.max(0, customer.totalBookings + delta);
        customer.totalSpent = Math.max(0, customer.totalSpent + delta * b.totalAmount);
      }
    }
    b.status = status;
    b.updatedAt = new Date().toISOString();
    saveStaticDb(db);
    return { booking: b };
  },

  getTreatments() {
    const db = loadStaticDb();
    return { treatments: [...db.treatments].sort((a, b) => a.sortOrder - b.sortOrder) };
  },

  createTreatment(data: Partial<Treatment>) {
    const db = loadStaticDb();
    const item: Treatment = {
      id: uid('trt'),
      name: data.name || 'Layanan Baru',
      slug: (data.name || 'layanan').toLowerCase().replace(/[^a-z0-9]+/g, '-'),
      category: data.category || 'single',
      shortDesc: data.shortDesc || '',
      description: data.description || '',
      benefits: data.benefits || [],
      includes: data.includes,
      price: Number(data.price || 0),
      originalPrice: data.originalPrice ?? null,
      durationMinutes: Number(data.durationMinutes || 30),
      imageUrl: data.imageUrl || '/src/assets/images/treatment_totok_wajah_1798099509210.jpg',
      isPromo: Boolean(data.isPromo),
      promoLabel: data.promoLabel,
      isDemoPrice: Boolean(data.isDemoPrice),
      isActive: data.isActive !== false,
      sortOrder: db.treatments.length + 1,
      featured: Boolean(data.featured),
    };
    db.treatments.push(item);
    saveStaticDb(db);
    return { treatment: item };
  },

  updateTreatment(id: string, data: Partial<Treatment>) {
    const db = loadStaticDb();
    const idx = db.treatments.findIndex((t) => t.id === id);
    if (idx === -1) throw new Error('Layanan tidak ditemukan.');
    db.treatments[idx] = { ...db.treatments[idx], ...data };
    saveStaticDb(db);
    return { treatment: db.treatments[idx] };
  },

  deleteTreatment(id: string) {
    const db = loadStaticDb();
    db.treatments = db.treatments.filter((t) => t.id !== id);
    saveStaticDb(db);
  },

  getReferrals() {
    const db = loadStaticDb();
    return {
      referrals: db.referrals,
      usages: db.referralUsages.slice(0, 100),
      bookings: db.bookings.filter((b) => Boolean(b.referralCode)),
    };
  },

  createPromoter(data: { name: string; whatsapp: string; code: string; discountAmount: number; isActive: boolean }) {
    const db = loadStaticDb();
    const code = (data.code || `${data.name.replace(/\s+/g, '').slice(0, 6)}${Math.floor(10 + Math.random() * 89)}`)
      .toUpperCase()
      .replace(/[^A-Z0-9_-]/g, '');
    if (db.referrals.some((r) => r.code.toUpperCase() === code)) {
      throw new Error(`Kode referral ${code} sudah digunakan.`);
    }
    const promoter: ReferralPromoter = {
      id: uid('prom'),
      name: data.name,
      whatsapp: data.whatsapp,
      code,
      discountAmount: Number(data.discountAmount || 5000),
      isActive: data.isActive !== false,
      visitCount: 0,
      codeUseCount: 0,
      bookingCount: 0,
      totalRevenue: 0,
      createdAt: new Date().toISOString(),
    };
    db.referrals.unshift(promoter);
    saveStaticDb(db);
    return { promoter };
  },

  updatePromoter(id: string, data: Partial<ReferralPromoter>) {
    const db = loadStaticDb();
    const idx = db.referrals.findIndex((r) => r.id === id);
    if (idx === -1) throw new Error('Promotor tidak ditemukan.');
    const current = db.referrals[idx];

    let nextCode = current.code;
    if (typeof data.code === 'string') {
      const cleaned = data.code.trim().toUpperCase().replace(/[^A-Z0-9_-]/g, '').slice(0, 24);
      if (!cleaned) throw new Error('Kode referral tidak valid.');
      if (db.referrals.some((r) => r.id !== id && r.code.toUpperCase() === cleaned)) {
        throw new Error(`Kode referral ${cleaned} sudah digunakan promotor lain.`);
      }
      nextCode = cleaned;
    }

    db.referrals[idx] = {
      ...current,
      name: typeof data.name === 'string' && data.name.trim() ? data.name.trim().slice(0, 80) : current.name,
      whatsapp: typeof data.whatsapp === 'string' ? data.whatsapp.replace(/[^\d+]/g, '').slice(0, 20) : current.whatsapp,
      code: nextCode,
      discountAmount:
        typeof data.discountAmount === 'number' && Number.isFinite(data.discountAmount)
          ? Math.max(0, Math.round(data.discountAmount))
          : current.discountAmount,
      isActive: typeof data.isActive === 'boolean' ? data.isActive : current.isActive,
    };
    saveStaticDb(db);
    return { promoter: db.referrals[idx] };
  },

  deletePromoter(id: string) {
    const db = loadStaticDb();
    db.referrals = db.referrals.filter((r) => r.id !== id);
    saveStaticDb(db);
  },

  getSettings() {
    const db = loadStaticDb();
    return { deliverySettings: db.deliverySettings, hubPresets: STATIC_HUB_PRESETS };
  },

  saveSettings(deliverySettings: DeliverySettings) {
    const db = loadStaticDb();
    db.deliverySettings = deliverySettings;
    saveStaticDb(db);
    return { deliverySettings };
  },
};
