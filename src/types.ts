export type TreatmentCategory = 'single' | 'package' | 'promo';

export interface Treatment {
  id: string;
  name: string;
  slug: string;
  category: TreatmentCategory;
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

export interface DeliveryTier {
  id: string;
  minKm: number;
  maxKm: number;
  fee: number;
  label: string;
}

export type HubPreset = 'nglegok' | 'talun' | 'custom';

export interface DeliverySettings {
  businessName: string;
  tagline: string;
  hubPreset: HubPreset;
  originName: string;
  originAddress: string;
  originLat: number;
  originLng: number;
  maxDistanceKm: number;
  tiers: DeliveryTier[];
  discountAppliesTo: 'treatment' | 'subtotal';
  whatsappNglegok: string;
  whatsappTalun: string;
  instagramHandle: string;
  operatingHours: string;
  isDemoConfig: boolean;
  serviceAreas: string[];
}

export type BookingStatus = 'new' | 'confirmed' | 'in_progress' | 'completed' | 'cancelled';

export interface BookingItem {
  treatmentId: string;
  name: string;
  price: number;
  durationMinutes: number;
}

export interface Booking {
  id: string;
  bookingCode: string;
  customerId: string;
  customerName: string;
  customerWhatsapp: string;
  address: string;
  notes: string;
  items: BookingItem[];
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
  status: BookingStatus;
  createdAt: string;
  updatedAt: string;
}

export interface CustomerRecord {
  id: string;
  fullName: string;
  whatsapp: string;
  address: string;
  totalBookings: number;
  totalSpent: number;
  lastBookingAt: string;
  createdAt: string;
}

export interface ReferralPromoter {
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

export type ReferralUsageType = 'visit' | 'code_applied' | 'booking_completed';

export interface ReferralUsage {
  id: string;
  type: ReferralUsageType;
  code: string;
  promoterId: string;
  promoterName: string;
  bookingId?: string;
  bookingCode?: string;
  transactionAmount?: number;
  createdAt: string;
}

export interface ValidatedReferral {
  valid: boolean;
  code: string;
  promoterId?: string;
  promoterName?: string;
  discountAmount?: number;
  discountAppliesTo?: 'treatment' | 'subtotal';
  reason?: string;
}

export interface AdminOverview {
  totalBookings: number;
  newBookings: number;
  confirmedBookings: number;
  completedBookings: number;
  cancelledBookings: number;
  totalRevenue: number;
  activePromoters: number;
  totalReferralVisits: number;
  totalReferralUses: number;
  totalReferralBookings: number;
  recentBookings: Booking[];
  pendingSlotsCount: number;
}

export type PageId =
  | 'home'
  | 'about'
  | 'treatments'
  | 'promo'
  | 'homecare'
  | 'booking'
  | 'admin';

export interface DemoLandmark {
  id: string;
  name: string;
  area: string;
  lat: number;
  lng: number;
  address: string;
  note: string;
}
