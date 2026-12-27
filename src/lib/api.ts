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
import { staticStore } from './staticStore';

export interface PublicCatalogResponse {
  treatments: Treatment[];
  deliverySettings: DeliverySettings;
  bookedSlotsByDate: Record<string, string[]>;
}

export interface CreateBookingPayload {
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
}

class StaticHostError extends Error {
  constructor(message = 'Backend API tidak tersedia pada host statis.') {
    super(message);
    this.name = 'StaticHostError';
  }
}

let staticMode =
  typeof window !== 'undefined' && window.location.protocol === 'file:';

function isStaticToken(token?: string | null): boolean {
  return Boolean(token && token.startsWith('static-'));
}

async function fetchJson<T>(url: string, init?: RequestInit): Promise<T> {
  let res: Response;
  try {
    res = await fetch(url, init);
  } catch {
    staticMode = true;
    throw new StaticHostError();
  }

  const contentType = res.headers.get('content-type') || '';
  if (res.status === 405 || res.status === 501 || !contentType.includes('application/json')) {
    staticMode = true;
    throw new StaticHostError();
  }

  const data = (await res.json().catch(() => {
    throw new StaticHostError();
  })) as T & { error?: string; message?: string };

  if (!res.ok) {
    throw new Error(data.error || data.message || `Permintaan gagal (${res.status})`);
  }
  return data;
}

async function apiOrStatic<T>(
  apiCall: () => Promise<T>,
  staticCall: () => T | Promise<T>,
  forceStatic = false
): Promise<T> {
  if (staticMode || forceStatic) {
    return staticCall();
  }
  try {
    return await apiCall();
  } catch (err) {
    if (err instanceof StaticHostError) {
      staticMode = true;
      return staticCall();
    }
    throw err;
  }
}

export async function fetchPublicCatalog(): Promise<PublicCatalogResponse> {
  return apiOrStatic(
    () => fetchJson<PublicCatalogResponse>('/api/public/catalog'),
    () => staticStore.getPublicCatalog()
  );
}

export async function fetchAvailability(date: string): Promise<{ date: string; takenSlots: string[] }> {
  return apiOrStatic(
    () => fetchJson<{ date: string; takenSlots: string[] }>(`/api/bookings/availability?date=${encodeURIComponent(date)}`),
    () => staticStore.getAvailability(date)
  );
}

export async function validateReferralCode(
  code: string,
  trackApply = false
): Promise<ValidatedReferral> {
  return apiOrStatic(
    () =>
      fetchJson<ValidatedReferral>('/api/referrals/validate', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ code, trackApply }),
      }),
    () => staticStore.validateReferral(code, trackApply)
  );
}

export async function trackReferralVisit(code: string): Promise<{
  tracked: boolean;
  code?: string;
  promoterName?: string;
  discountAmount?: number;
  discountAppliesTo?: 'treatment' | 'subtotal';
}> {
  return apiOrStatic(
    () =>
      fetchJson('/api/referrals/track-visit', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ code }),
      }),
    () => staticStore.trackVisit(code)
  );
}

export async function submitBooking(payload: CreateBookingPayload): Promise<{ booking: Booking }> {
  return apiOrStatic(
    () =>
      fetchJson<{ booking: Booking }>('/api/bookings', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(payload),
      }),
    () => staticStore.createBooking(payload)
  );
}

// Admin API helpers (Bearer token kept strictly in JS/React memory)
function authHeaders(token: string): HeadersInit {
  return {
    'Content-Type': 'application/json',
    Authorization: `Bearer ${token}`,
  };
}

export async function fetchAdminAuthStatus(
  token?: string | null
): Promise<{ mode: 'env' | 'claimed' | 'unclaimed'; authenticated: boolean }> {
  return apiOrStatic(
    () => {
      const headers: HeadersInit = token ? { Authorization: `Bearer ${token}` } : {};
      return fetchJson<{ mode: 'env' | 'claimed' | 'unclaimed'; authenticated: boolean }>(
        '/api/admin/auth-status',
        { headers }
      );
    },
    () => {
      const status = staticStore.getAdminAuthStatus();
      return {
        mode: status.mode,
        authenticated: isStaticToken(token),
      };
    },
    isStaticToken(token)
  );
}

export async function setupAdminPassword(
  password: string
): Promise<{ token: string; mode: 'claimed' }> {
  return apiOrStatic(
    () =>
      fetchJson('/api/admin/setup', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ password }),
      }),
    () => staticStore.setupAdmin(password)
  );
}

export async function loginAdmin(password: string): Promise<{ token: string; mode: string }> {
  return apiOrStatic(
    () =>
      fetchJson('/api/admin/login', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ password }),
      }),
    () => staticStore.loginAdmin(password)
  );
}

export async function logoutAdmin(token: string): Promise<void> {
  if (staticMode || isStaticToken(token)) return;
  await fetch('/api/admin/logout', {
    method: 'POST',
    headers: authHeaders(token),
  }).catch(() => undefined);
}

export async function fetchAdminOverview(token: string): Promise<AdminOverview> {
  return apiOrStatic(
    () => fetchJson('/api/admin/overview', { headers: authHeaders(token) }),
    () => staticStore.getOverview(),
    isStaticToken(token)
  );
}

export async function fetchAdminBookings(
  token: string
): Promise<{ bookings: Booking[]; customers: CustomerRecord[] }> {
  return apiOrStatic(
    () => fetchJson('/api/admin/bookings', { headers: authHeaders(token) }),
    () => staticStore.getBookings(),
    isStaticToken(token)
  );
}

export async function updateBookingStatus(
  token: string,
  id: string,
  status: BookingStatus
): Promise<{ booking: Booking }> {
  return apiOrStatic(
    () =>
      fetchJson(`/api/admin/bookings/${encodeURIComponent(id)}/status`, {
        method: 'PATCH',
        headers: authHeaders(token),
        body: JSON.stringify({ status }),
      }),
    () => staticStore.updateBookingStatus(id, status),
    isStaticToken(token)
  );
}

export async function fetchAdminTreatments(token: string): Promise<{ treatments: Treatment[] }> {
  return apiOrStatic(
    () => fetchJson('/api/admin/treatments', { headers: authHeaders(token) }),
    () => staticStore.getTreatments(),
    isStaticToken(token)
  );
}

export async function createTreatment(
  token: string,
  data: Partial<Treatment>
): Promise<{ treatment: Treatment }> {
  return apiOrStatic(
    () =>
      fetchJson('/api/admin/treatments', {
        method: 'POST',
        headers: authHeaders(token),
        body: JSON.stringify(data),
      }),
    () => staticStore.createTreatment(data),
    isStaticToken(token)
  );
}

export async function updateTreatment(
  token: string,
  id: string,
  data: Partial<Treatment>
): Promise<{ treatment: Treatment }> {
  return apiOrStatic(
    () =>
      fetchJson(`/api/admin/treatments/${encodeURIComponent(id)}`, {
        method: 'PATCH',
        headers: authHeaders(token),
        body: JSON.stringify(data),
      }),
    () => staticStore.updateTreatment(id, data),
    isStaticToken(token)
  );
}

export async function deleteTreatment(token: string, id: string): Promise<void> {
  return apiOrStatic(
    async () => {
      await fetchJson(`/api/admin/treatments/${encodeURIComponent(id)}`, {
        method: 'DELETE',
        headers: authHeaders(token),
      });
    },
    () => {
      staticStore.deleteTreatment(id);
    },
    isStaticToken(token)
  );
}

export async function fetchAdminReferrals(token: string): Promise<{
  referrals: ReferralPromoter[];
  usages: ReferralUsage[];
  bookings: Booking[];
}> {
  return apiOrStatic(
    () => fetchJson('/api/admin/referrals', { headers: authHeaders(token) }),
    () => staticStore.getReferrals(),
    isStaticToken(token)
  );
}

export async function createReferralPromoter(
  token: string,
  data: { name: string; whatsapp: string; code: string; discountAmount: number; isActive: boolean }
): Promise<{ promoter: ReferralPromoter }> {
  return apiOrStatic(
    () =>
      fetchJson('/api/admin/referrals', {
        method: 'POST',
        headers: authHeaders(token),
        body: JSON.stringify(data),
      }),
    () => staticStore.createPromoter(data),
    isStaticToken(token)
  );
}

export async function updateReferralPromoter(
  token: string,
  id: string,
  data: Partial<ReferralPromoter>
): Promise<{ promoter: ReferralPromoter }> {
  return apiOrStatic(
    () =>
      fetchJson(`/api/admin/referrals/${encodeURIComponent(id)}`, {
        method: 'PATCH',
        headers: authHeaders(token),
        body: JSON.stringify(data),
      }),
    () => staticStore.updatePromoter(id, data),
    isStaticToken(token)
  );
}

export async function deleteReferralPromoter(token: string, id: string): Promise<void> {
  return apiOrStatic(
    async () => {
      await fetchJson(`/api/admin/referrals/${encodeURIComponent(id)}`, {
        method: 'DELETE',
        headers: authHeaders(token),
      });
    },
    () => {
      staticStore.deletePromoter(id);
    },
    isStaticToken(token)
  );
}

export async function fetchAdminSettings(token: string): Promise<{
  deliverySettings: DeliverySettings;
  hubPresets: Record<string, { originName: string; originAddress: string; originLat: number; originLng: number }>;
}> {
  return apiOrStatic(
    () => fetchJson('/api/admin/settings', { headers: authHeaders(token) }),
    () => staticStore.getSettings(),
    isStaticToken(token)
  );
}

export async function saveAdminSettings(
  token: string,
  deliverySettings: DeliverySettings
): Promise<{ deliverySettings: DeliverySettings }> {
  return apiOrStatic(
    () =>
      fetchJson('/api/admin/settings', {
        method: 'PUT',
        headers: authHeaders(token),
        body: JSON.stringify({ deliverySettings }),
      }),
    () => staticStore.saveSettings(deliverySettings),
    isStaticToken(token)
  );
}
