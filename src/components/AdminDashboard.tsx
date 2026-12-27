import { ChangeEvent, FormEvent, useCallback, useEffect, useState } from 'react';
import {
  ArrowLeft,
  Calendar,
  Check,
  Copy,
  Eye,
  EyeOff,
  Gift,
  Home,
  LayoutDashboard,
  Loader2,
  LogOut,
  MapPin,
  Pencil,
  Plus,
  Search,
  Settings,
  Share2,
  Sparkles,
  Trash2,
  Upload,
} from 'lucide-react';
import {
  AdminOverview,
  Booking,
  BookingStatus,
  CustomerRecord,
  DeliverySettings,
  ReferralPromoter,
  ReferralUsage,
  Treatment,
  TreatmentCategory,
} from '../types';
import {
  createReferralPromoter,
  createTreatment,
  deleteReferralPromoter,
  deleteTreatment,
  fetchAdminAuthStatus,
  fetchAdminBookings,
  fetchAdminOverview,
  fetchAdminReferrals,
  fetchAdminSettings,
  fetchAdminTreatments,
  loginAdmin,
  logoutAdmin,
  saveAdminSettings,
  setupAdminPassword,
  updateBookingStatus,
  updateReferralPromoter,
  updateTreatment,
} from '../lib/api';
import { buildWhatsappUrl, formatDateId, formatRupiah } from '../lib/format';
import { SafeImage } from './SafeImage';
import { BrandMark } from './BrandMark';

interface AdminDashboardProps {
  onExit: () => void;
  onCatalogMutated: () => void;
}

type AdminTab = 'overview' | 'bookings' | 'treatments' | 'referrals' | 'delivery' | 'settings';

const STATUS_LABEL: Record<BookingStatus, string> = {
  new: 'Baru',
  confirmed: 'Dikonfirmasi',
  in_progress: 'Berlangsung',
  completed: 'Selesai',
  cancelled: 'Dibatalkan',
};

const STATUS_CLASS: Record<BookingStatus, string> = {
  new: 'text-[#B6382B] font-semibold',
  confirmed: 'text-[#4B2B1E] font-semibold',
  in_progress: 'text-[#9A6520] font-semibold',
  completed: 'text-[#2C6B46] font-semibold',
  cancelled: 'text-[#765546] line-through',
};

const PRESET_IMAGES = [
  { label: 'Totok Wajah', url: '/src/assets/images/treatment_totok_wajah_1798099509210.jpg' },
  { label: 'Masker Spirulina', url: '/src/assets/images/treatment_masker_spirulina_1798099508151.jpg' },
  { label: 'Cleansing / Peeling', url: '/src/assets/images/treatment_cleansing_peeling_1798099509556.jpg' },
  { label: 'V Shape / Anti Aging', url: '/src/assets/images/treatment_vshape_sculpt_1798099509913.jpg' },
  { label: 'Massage Kepala', url: '/src/assets/images/treatment_massage_kepala_1798099511496.jpg' },
  { label: 'Nail Art Pink Satin', url: '/assets/aistudio/WhatsApp_Image_2026-12-26_at_14.40.21_b186ec8d.jpeg' },
  { label: 'Burgundy Pedicure', url: '/assets/aistudio/WhatsApp_Image_2026-12-26_at_14.40.22_70169c7c.jpeg' },
];

export function AdminDashboard({ onExit, onCatalogMutated }: AdminDashboardProps) {
  const [authMode, setAuthMode] = useState<'env' | 'claimed' | 'unclaimed' | 'loading'>('loading');
  const [token, setToken] = useState<string | null>(null);
  const [passwordInput, setPasswordInput] = useState('');
  const [confirmInput, setConfirmInput] = useState('');
  const [authError, setAuthError] = useState<string | null>(null);
  const [authSubmitting, setAuthSubmitting] = useState(false);

  const [activeTab, setActiveTab] = useState<AdminTab>('overview');
  const [toast, setToast] = useState<string | null>(null);
  const [loadingData, setLoadingData] = useState(false);

  const [overview, setOverview] = useState<AdminOverview | null>(null);
  const [bookings, setBookings] = useState<Booking[]>([]);
  const [customers, setCustomers] = useState<CustomerRecord[]>([]);
  const [treatments, setTreatments] = useState<Treatment[]>([]);
  const [referrals, setReferrals] = useState<ReferralPromoter[]>([]);
  const [referralUsages, setReferralUsages] = useState<ReferralUsage[]>([]);
  const [referralBookings, setReferralBookings] = useState<Booking[]>([]);
  const [settings, setSettings] = useState<DeliverySettings | null>(null);
  const [hubPresets, setHubPresets] = useState<
    Record<string, { originName: string; originAddress: string; originLat: number; originLng: number }>
  >({});

  // Filters
  const [bookingSearch, setBookingSearch] = useState('');
  const [bookingStatusFilter, setBookingStatusFilter] = useState<'all' | BookingStatus>('all');
  const [selectedBooking, setSelectedBooking] = useState<Booking | null>(null);

  // Treatment modal form & filter
  const [treatmentSubFilter, setTreatmentSubFilter] = useState<'all' | 'home' | 'promo' | 'package' | 'single'>('all');
  const [editingTreatment, setEditingTreatment] = useState<Partial<Treatment> | null>(null);
  const [includesDraft, setIncludesDraft] = useState('');
  const [savingTreatment, setSavingTreatment] = useState(false);

  // Promoter modal form
  const [newPromoter, setNewPromoter] = useState({
    name: '',
    whatsapp: '',
    code: '',
    discountAmount: 5000,
    isActive: true,
  });
  const [showAddPromoter, setShowAddPromoter] = useState(false);
  const [editingPromoter, setEditingPromoter] = useState<{
    id: string;
    name: string;
    whatsapp: string;
    code: string;
    discountAmount: number;
  } | null>(null);
  const [savingPromoter, setSavingPromoter] = useState(false);
  const [copiedId, setCopiedId] = useState<string | null>(null);

  const showToast = useCallback((msg: string) => {
    setToast(msg);
    window.setTimeout(() => setToast((cur) => (cur === msg ? null : cur)), 3200);
  }, []);

  useEffect(() => {
    let active = true;
    fetchAdminAuthStatus(token)
      .then((res) => {
        if (!active) return;
        setAuthMode(res.mode);
        if (!res.authenticated) setToken(null);
      })
      .catch(() => {
        if (!active) return;
        setAuthMode('claimed');
      });
    return () => {
      active = false;
    };
  }, [token]);

  const loadAllAdminData = useCallback(async (authToken: string) => {
    setLoadingData(true);
    try {
      const [ov, bk, trt, ref, st] = await Promise.all([
        fetchAdminOverview(authToken),
        fetchAdminBookings(authToken),
        fetchAdminTreatments(authToken),
        fetchAdminReferrals(authToken),
        fetchAdminSettings(authToken),
      ]);
      setOverview(ov);
      setBookings(bk.bookings);
      setCustomers(bk.customers);
      setTreatments(trt.treatments);
      setReferrals(ref.referrals);
      setReferralUsages(ref.usages);
      setReferralBookings(ref.bookings);
      setSettings(st.deliverySettings);
      setHubPresets(st.hubPresets);
    } catch (err) {
      showToast(err instanceof Error ? err.message : 'Gagal memuat data dashboard.');
    } finally {
      setLoadingData(false);
    }
  }, [showToast]);

  useEffect(() => {
    if (token) {
      void loadAllAdminData(token);
    }
  }, [token, loadAllAdminData]);

  const handleAuthSubmit = async (e: FormEvent) => {
    e.preventDefault();
    setAuthError(null);
    if (authMode === 'unclaimed') {
      if (passwordInput.length < 6) {
        setAuthError('Password minimal 6 karakter.');
        return;
      }
      if (passwordInput !== confirmInput) {
        setAuthError('Konfirmasi password belum cocok.');
        return;
      }
      setAuthSubmitting(true);
      try {
        const res = await setupAdminPassword(passwordInput);
        setAuthMode(res.mode);
        setToken(res.token);
        setPasswordInput('');
        setConfirmInput('');
      } catch (err) {
        setAuthError(err instanceof Error ? err.message : 'Gagal membuat password admin.');
      } finally {
        setAuthSubmitting(false);
      }
    } else {
      setAuthSubmitting(true);
      try {
        const res = await loginAdmin(passwordInput);
        setToken(res.token);
        setPasswordInput('');
      } catch (err) {
        setAuthError(err instanceof Error ? err.message : 'Password admin salah.');
      } finally {
        setAuthSubmitting(false);
      }
    }
  };

  const handleLogout = async () => {
    if (token) {
      await logoutAdmin(token);
    }
    setToken(null);
    setOverview(null);
  };

  const handleBookingStatusChange = async (id: string, status: BookingStatus) => {
    if (!token) return;
    try {
      await updateBookingStatus(token, id, status);
      setBookings((prev) => prev.map((b) => (b.id === id ? { ...b, status } : b)));
      if (selectedBooking?.id === id) {
        setSelectedBooking({ ...selectedBooking, status });
      }
      const ov = await fetchAdminOverview(token);
      setOverview(ov);
      onCatalogMutated();
      showToast(`Status pesanan diubah menjadi ${STATUS_LABEL[status]}.`);
    } catch (err) {
      showToast(err instanceof Error ? err.message : 'Gagal memperbarui status.');
    }
  };

  const openTreatmentEditor = (item: Partial<Treatment>) => {
    setEditingTreatment(item);
    setIncludesDraft((item.includes || []).join('\n'));
  };

  const handleSaveTreatment = async (e: FormEvent) => {
    e.preventDefault();
    if (!token || !editingTreatment) return;
    const price = Number(editingTreatment.price || 0);
    if (!Number.isFinite(price) || price < 50000) {
      showToast('Harga layanan minimal Rp50.000.');
      return;
    }
    const parsedIncludes = includesDraft
      .split('\n')
      .map((line) => line.trim())
      .filter(Boolean);
    const shouldFeatureOnHome = Boolean(editingTreatment.featured) && price >= 75000;
    const payload: Partial<Treatment> = {
      ...editingTreatment,
      price: Math.round(price),
      includes: parsedIncludes,
      featured: shouldFeatureOnHome,
    };

    setSavingTreatment(true);
    try {
      if (editingTreatment.id) {
        await updateTreatment(token, editingTreatment.id, payload);
        showToast(
          editingTreatment.featured && price < 75000
            ? 'Disimpan, namun belum tampil di Beranda (min. Rp75.000).'
            : 'Layanan/promo berhasil diperbarui.'
        );
      } else {
        await createTreatment(token, payload);
        showToast(
          editingTreatment.featured && price < 75000
            ? 'Ditambahkan, namun belum tampil di Beranda (min. Rp75.000).'
            : 'Promo/layanan baru berhasil ditambahkan.'
        );
      }
      const trt = await fetchAdminTreatments(token);
      setTreatments(trt.treatments);
      setEditingTreatment(null);
      setIncludesDraft('');
      onCatalogMutated();
    } catch (err) {
      showToast(err instanceof Error ? err.message : 'Gagal menyimpan layanan.');
    } finally {
      setSavingTreatment(false);
    }
  };

  const handleToggleHomeFeatured = async (item: Treatment) => {
    if (!token) return;
    const nextFeatured = !item.featured;
    if (nextFeatured && item.price < 75000) {
      showToast('Hanya promo/paket harga Rp75.000 ke atas yang dapat tampil di Beranda.');
      return;
    }
    if (nextFeatured && !item.isActive) {
      showToast('Aktifkan layanan terlebih dahulu di menu Edit agar tampil di Beranda.');
      return;
    }
    try {
      await updateTreatment(token, item.id, { featured: nextFeatured });
      setTreatments((prev) =>
        prev.map((t) => (t.id === item.id ? { ...t, featured: nextFeatured } : t))
      );
      onCatalogMutated();
      showToast(
        nextFeatured
          ? `"${item.name}" sekarang tampil di Beranda.`
          : `"${item.name}" disembunyikan dari Beranda.`
      );
    } catch (err) {
      showToast(err instanceof Error ? err.message : 'Gagal mengubah status Beranda.');
    }
  };

  const handleDeleteTreatment = async (id: string, name: string) => {
    if (!token) return;
    try {
      await deleteTreatment(token, id);
      setTreatments((prev) => prev.filter((t) => t.id !== id));
      onCatalogMutated();
      showToast(`Layanan "${name}" telah dihapus.`);
    } catch (err) {
      showToast(err instanceof Error ? err.message : 'Gagal menghapus layanan.');
    }
  };

  const handleUploadImageFile = (e: ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file || !editingTreatment) return;
    if (file.size > 1.5 * 1024 * 1024) {
      showToast('Ukuran foto maksimal 1.5 MB.');
      return;
    }
    const reader = new FileReader();
    reader.onload = () => {
      if (typeof reader.result === 'string') {
        setEditingTreatment({ ...editingTreatment, imageUrl: reader.result });
      }
    };
    reader.readAsDataURL(file);
  };

  const handleAddPromoter = async (e: FormEvent) => {
    e.preventDefault();
    if (!token) return;
    try {
      await createReferralPromoter(token, newPromoter);
      setNewPromoter({ name: '', whatsapp: '', code: '', discountAmount: 5000, isActive: true });
      setShowAddPromoter(false);
      const [ref, ov] = await Promise.all([
        fetchAdminReferrals(token),
        fetchAdminOverview(token),
      ]);
      setReferrals(ref.referrals);
      setReferralUsages(ref.usages);
      setOverview(ov);
      showToast('Promotor referral berhasil ditambahkan.');
    } catch (err) {
      showToast(err instanceof Error ? err.message : 'Gagal menambahkan promotor.');
    }
  };

  const handleUpdatePromoter = async (e: FormEvent) => {
    e.preventDefault();
    if (!token || !editingPromoter) return;
    setSavingPromoter(true);
    try {
      await updateReferralPromoter(token, editingPromoter.id, {
        name: editingPromoter.name.trim(),
        whatsapp: editingPromoter.whatsapp.trim(),
        code: editingPromoter.code.trim().toUpperCase(),
        discountAmount: Math.max(0, Math.round(Number(editingPromoter.discountAmount) || 0)),
      });
      const [ref, ov] = await Promise.all([
        fetchAdminReferrals(token),
        fetchAdminOverview(token),
      ]);
      setReferrals(ref.referrals);
      setReferralUsages(ref.usages);
      setReferralBookings(ref.bookings);
      setOverview(ov);
      setEditingPromoter(null);
      showToast('Data & kode referral berhasil diperbarui.');
    } catch (err) {
      showToast(err instanceof Error ? err.message : 'Gagal memperbarui kode referral.');
    } finally {
      setSavingPromoter(false);
    }
  };

  const handleTogglePromoterActive = async (p: ReferralPromoter) => {
    if (!token) return;
    try {
      await updateReferralPromoter(token, p.id, { isActive: !p.isActive });
      const [ref, ov] = await Promise.all([
        fetchAdminReferrals(token),
        fetchAdminOverview(token),
      ]);
      setReferrals(ref.referrals);
      setOverview(ov);
      showToast(`Kode ${p.code} ${!p.isActive ? 'diaktifkan' : 'dinonaktifkan'}.`);
    } catch (err) {
      showToast(err instanceof Error ? err.message : 'Gagal memperbarui status promotor.');
    }
  };

  const handleDeletePromoter = async (id: string, code: string) => {
    if (!token) return;
    try {
      await deleteReferralPromoter(token, id);
      const [ref, ov] = await Promise.all([
        fetchAdminReferrals(token),
        fetchAdminOverview(token),
      ]);
      setReferrals(ref.referrals);
      setOverview(ov);
      showToast(`Promotor ${code} dihapus.`);
    } catch (err) {
      showToast(err instanceof Error ? err.message : 'Gagal menghapus promotor.');
    }
  };

  const copyText = (key: string, text: string, label: string) => {
    const onSuccess = () => {
      setCopiedId(key);
      showToast(`${label} berhasil disalin.`);
      window.setTimeout(() => setCopiedId((cur) => (cur === key ? null : cur)), 1800);
    };
    const fallbackCopy = () => {
      try {
        const ta = document.createElement('textarea');
        ta.value = text;
        ta.style.position = 'fixed';
        ta.style.opacity = '0';
        document.body.appendChild(ta);
        ta.focus();
        ta.select();
        const ok = document.execCommand('copy');
        document.body.removeChild(ta);
        if (ok) {
          onSuccess();
        } else {
          showToast(`Gagal menyalin otomatis. Salin manual: ${text}`);
        }
      } catch {
        showToast(`Gagal menyalin otomatis. Salin manual: ${text}`);
      }
    };
    if (navigator.clipboard?.writeText) {
      navigator.clipboard.writeText(text).then(onSuccess).catch(fallbackCopy);
    } else {
      fallbackCopy();
    }
  };

  const handleSaveSettings = async (e: FormEvent) => {
    e.preventDefault();
    if (!token || !settings) return;
    try {
      const res = await saveAdminSettings(token, settings);
      setSettings(res.deliverySettings);
      onCatalogMutated();
      showToast('Pengaturan berhasil disimpan.');
    } catch (err) {
      showToast(err instanceof Error ? err.message : 'Gagal menyimpan pengaturan.');
    }
  };

  const buildReferralLink = (code: string) => {
    const base = `${window.location.origin}${window.location.pathname}`;
    return `${base}?ref=${encodeURIComponent(code)}`;
  };

  // =========================================================
  // AUTH GATE (Unclaimed first-run setup OR login form)
  // =========================================================
  if (!token) {
    return (
      <div className="min-h-screen bg-[#FFF0E3] flex flex-col items-center justify-center px-6 py-16">
        <div className="w-full max-w-md bg-white rounded-3xl border border-[#D8B84E]/50 p-8 sm:p-10 space-y-6">
          <div className="text-center space-y-2">
            <BrandMark variant="emblem" className="w-16 h-20 mx-auto mb-2" />
            <h1 className="font-serif text-3xl font-medium text-[#4B2B1E]">
              Admin Dashboard
            </h1>
            <p className="text-xs text-[#765546] leading-relaxed">
              {authMode === 'loading'
                ? 'Memeriksa status autentikasi server...'
                : authMode === 'unclaimed'
                ? 'Setup Pertama: Buat password pemilik usaha untuk mengunci akses dashboard ini (disimpan terenkripsi scrypt di server).'
                : 'Masukkan password admin untuk mengelola pesanan, katalog layanan, promotor referral, dan tarif homecare.'}
            </p>
          </div>

          {authMode !== 'loading' && (
            <form onSubmit={(e) => void handleAuthSubmit(e)} className="space-y-4">
              <div className="space-y-1.5">
                <label htmlFor="admin-pass" className="text-xs font-semibold text-[#4B2B1E]">
                  {authMode === 'unclaimed' ? 'Password Admin Baru' : 'Password Admin'}
                </label>
                <input
                  id="admin-pass"
                  type="password"
                  value={passwordInput}
                  onChange={(e) => setPasswordInput(e.target.value)}
                  placeholder="Minimal 6 karakter"
                  autoComplete={authMode === 'unclaimed' ? 'new-password' : 'current-password'}
                  className="w-full px-4 py-3 text-sm bg-[#FFF8F1] border border-[#4B2B1E]/20 rounded-xl text-[#4B2B1E]"
                />
              </div>

              {authMode === 'unclaimed' && (
                <div className="space-y-1.5">
                  <label htmlFor="admin-pass-confirm" className="text-xs font-semibold text-[#4B2B1E]">
                    Konfirmasi Password
                  </label>
                  <input
                    id="admin-pass-confirm"
                    type="password"
                    value={confirmInput}
                    onChange={(e) => setConfirmInput(e.target.value)}
                    placeholder="Ulangi password"
                    autoComplete="new-password"
                    className="w-full px-4 py-3 text-sm bg-[#FFF8F1] border border-[#4B2B1E]/20 rounded-xl text-[#4B2B1E]"
                  />
                </div>
              )}

              {authError && (
                <p className="text-xs text-[#B6382B] font-medium">{authError}</p>
              )}

              <button
                type="submit"
                disabled={authSubmitting}
                className="w-full py-3.5 text-xs font-semibold text-white bg-[#4B2B1E] hover:bg-[#3A2016] disabled:opacity-60 rounded-full transition-colors cursor-pointer"
              >
                {authSubmitting
                  ? 'Memproses...'
                  : authMode === 'unclaimed'
                  ? 'Simpan & Buka Dashboard'
                  : 'Masuk ke Admin'}
              </button>
            </form>
          )}

          <button
            type="button"
            onClick={onExit}
            className="w-full inline-flex items-center justify-center gap-1.5 text-xs text-[#765546] hover:text-[#4B2B1E] cursor-pointer pt-2"
          >
            <ArrowLeft className="w-3.5 h-3.5" aria-hidden="true" />
            <span>Kembali ke Website Pelanggan</span>
          </button>
        </div>
      </div>
    );
  }

  const filteredBookings = bookings.filter((b) => {
    const matchesStatus = bookingStatusFilter === 'all' || b.status === bookingStatusFilter;
    const q = bookingSearch.trim().toLowerCase();
    const matchesQuery =
      !q ||
      b.bookingCode.toLowerCase().includes(q) ||
      b.customerName.toLowerCase().includes(q) ||
      b.customerWhatsapp.includes(q) ||
      (b.referralCode || '').toLowerCase().includes(q);
    return matchesStatus && matchesQuery;
  });

  const navItems: Array<{ id: AdminTab; label: string; icon: typeof LayoutDashboard }> = [
    { id: 'overview', label: 'Overview', icon: LayoutDashboard },
    { id: 'bookings', label: 'Bookings', icon: Calendar },
    { id: 'treatments', label: 'Treatment & Promo', icon: Sparkles },
    { id: 'referrals', label: 'Referral Funnel', icon: Gift },
    { id: 'delivery', label: 'Delivery Settings', icon: MapPin },
    { id: 'settings', label: 'Profil Usaha', icon: Settings },
  ];

  return (
    <div className="min-h-screen bg-[#FAF7F4] text-[#4B2B1E] flex flex-col lg:flex-row">
      {/* Toast */}
      {toast && (
        <div className="fixed bottom-5 right-5 z-50 bg-[#4B2B1E] text-[#FFF0E3] px-5 py-3 rounded-xl shadow-lg text-xs font-medium editorial-fade-in">
          {toast}
        </div>
      )}

      {/* Sidebar */}
      <aside className="lg:w-64 bg-white border-b lg:border-b-0 lg:border-r border-[#4B2B1E]/10 flex flex-col shrink-0">
        <div className="px-6 py-5 border-b border-[#4B2B1E]/10">
          <p className="font-serif text-xl font-semibold tracking-[0.04em] text-[#4B2B1E]">
            MADA TREATMENT
          </p>
          <p className="text-[11px] text-[#765546] mt-0.5">Admin Console</p>
        </div>

        <nav className="flex lg:flex-col overflow-x-auto lg:overflow-visible gap-1 p-3 flex-1">
          {navItems.map((item) => {
            const Icon = item.icon;
            const active = activeTab === item.id;
            return (
              <button
                key={item.id}
                type="button"
                onClick={() => setActiveTab(item.id)}
                className={`inline-flex items-center gap-2.5 px-3.5 py-2.5 rounded-xl text-xs font-medium transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
                  active
                    ? 'bg-[#FFF0E3] text-[#4B2B1E] font-semibold'
                    : 'text-[#765546] hover:bg-[#FAF7F4] hover:text-[#4B2B1E]'
                }`}
              >
                <Icon className="w-4 h-4 shrink-0" aria-hidden="true" />
                <span>{item.label}</span>
              </button>
            );
          })}
        </nav>

        <div className="hidden lg:flex flex-col gap-1 p-3 border-t border-[#4B2B1E]/10">
          <button
            type="button"
            onClick={onExit}
            className="inline-flex items-center gap-2 px-3.5 py-2 text-xs text-[#765546] hover:text-[#4B2B1E] rounded-lg cursor-pointer"
          >
            <ArrowLeft className="w-4 h-4" />
            <span>Lihat Website</span>
          </button>
          <button
            type="button"
            onClick={() => void handleLogout()}
            className="inline-flex items-center gap-2 px-3.5 py-2 text-xs text-[#B6382B] hover:bg-[#FDF2F0] rounded-lg cursor-pointer"
          >
            <LogOut className="w-4 h-4" />
            <span>Keluar</span>
          </button>
        </div>
      </aside>

      {/* Main Content */}
      <main className="flex-1 min-w-0">
        {/* Top bar */}
        <header className="bg-white border-b border-[#4B2B1E]/10 px-6 sm:px-8 h-16 flex items-center justify-between gap-4">
          <div className="text-sm font-medium text-[#4B2B1E]">
            Admin / <span className="text-[#765546]">{navItems.find((n) => n.id === activeTab)?.label}</span>
          </div>
          <div className="flex items-center gap-3">
            <button
              type="button"
              onClick={onExit}
              className="lg:hidden text-xs font-medium text-[#765546] hover:text-[#4B2B1E] cursor-pointer whitespace-nowrap"
            >
              Website
            </button>
            <button
              type="button"
              onClick={() => void handleLogout()}
              className="lg:hidden text-xs font-semibold text-[#B6382B] cursor-pointer whitespace-nowrap"
            >
              Keluar
            </button>
          </div>
        </header>

        <div className="p-6 sm:p-8 max-w-6xl space-y-8">
          {loadingData && !overview ? (
            <div className="flex items-center gap-2 text-sm text-[#765546] py-12">
              <Loader2 className="w-4 h-4 animate-spin text-[#B6382B]" />
              <span>Memuat data operasional...</span>
            </div>
          ) : null}

          {/* ================= TAB 1: OVERVIEW ================= */}
          {activeTab === 'overview' && overview && (
            <div className="space-y-8 editorial-fade-in">
              <div className="grid grid-cols-2 lg:grid-cols-5 gap-4">
                <div className="bg-white rounded-2xl border border-[#4B2B1E]/10 p-5">
                  <p className="text-xs text-[#765546]">Total Booking</p>
                  <p className="mt-2 font-mono text-2xl font-semibold tabular-nums text-[#4B2B1E]">
                    {overview.totalBookings}
                  </p>
                </div>
                <div className="bg-white rounded-2xl border border-[#4B2B1E]/10 p-5">
                  <p className="text-xs text-[#765546]">Booking Baru</p>
                  <p className="mt-2 font-mono text-2xl font-semibold tabular-nums text-[#B6382B]">
                    {overview.newBookings}
                  </p>
                </div>
                <div className="bg-white rounded-2xl border border-[#4B2B1E]/10 p-5">
                  <p className="text-xs text-[#765546]">Selesai</p>
                  <p className="mt-2 font-mono text-2xl font-semibold tabular-nums text-[#2C6B46]">
                    {overview.completedBookings}
                  </p>
                </div>
                <div className="bg-white rounded-2xl border border-[#4B2B1E]/10 p-5">
                  <p className="text-xs text-[#765546]">Total Transaksi</p>
                  <p className="mt-2 font-mono text-xl font-semibold tabular-nums text-[#4B2B1E]">
                    {formatRupiah(overview.totalRevenue)}
                  </p>
                </div>
                <div className="bg-white rounded-2xl border border-[#4B2B1E]/10 p-5">
                  <p className="text-xs text-[#765546]">Promotor Aktif</p>
                  <p className="mt-2 font-mono text-2xl font-semibold tabular-nums text-[#4B2B1E]">
                    {overview.activePromoters}
                  </p>
                </div>
              </div>

              {/* Funnel summary strip */}
              <div className="bg-white rounded-2xl border border-[#4B2B1E]/10 p-6">
                <h2 className="font-serif text-2xl font-medium text-[#4B2B1E] mb-4">
                  Ringkasan Konversi Referral
                </h2>
                <div className="grid grid-cols-1 sm:grid-cols-3 gap-6 text-sm">
                  <div className="pt-3 border-t border-[#D8B84E]/40">
                    <p className="text-xs text-[#765546]">Kunjungan Link (?ref=)</p>
                    <p className="mt-1 font-mono text-2xl font-semibold tabular-nums">
                      {overview.totalReferralVisits}
                    </p>
                  </div>
                  <div className="pt-3 border-t border-[#D8B84E]/40">
                    <p className="text-xs text-[#765546]">Penggunaan Kode Manual</p>
                    <p className="mt-1 font-mono text-2xl font-semibold tabular-nums">
                      {overview.totalReferralUses}
                    </p>
                  </div>
                  <div className="pt-3 border-t border-[#D8B84E]/40">
                    <p className="text-xs text-[#765546]">Booking Berhasil Referral</p>
                    <p className="mt-1 font-mono text-2xl font-semibold tabular-nums text-[#B6382B]">
                      {overview.totalReferralBookings}
                    </p>
                  </div>
                </div>
              </div>

              {/* Recent bookings */}
              <div className="bg-white rounded-2xl border border-[#4B2B1E]/10 overflow-hidden">
                <div className="px-6 py-4 border-b border-[#4B2B1E]/10 flex items-center justify-between">
                  <h2 className="font-serif text-2xl font-medium text-[#4B2B1E]">Pesanan Terbaru</h2>
                  <button
                    type="button"
                    onClick={() => setActiveTab('bookings')}
                    className="text-xs font-semibold text-[#B6382B] cursor-pointer"
                  >
                    Kelola semua
                  </button>
                </div>
                <div className="overflow-x-auto">
                  <table className="w-full text-left border-collapse text-xs">
                    <thead>
                      <tr className="bg-[#FAF7F4] text-[#765546] border-b border-[#4B2B1E]/10">
                        <th className="py-3 px-5 font-semibold">ID</th>
                        <th className="py-3 px-5 font-semibold">Pelanggan</th>
                        <th className="py-3 px-5 font-semibold">Jadwal</th>
                        <th className="py-3 px-5 font-semibold">Referral</th>
                        <th className="py-3 px-5 font-semibold text-right">Total</th>
                        <th className="py-3 px-5 font-semibold">Status</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-[#4B2B1E]/8">
                      {overview.recentBookings.map((b) => (
                        <tr key={b.id} className="hover:bg-[#FFF8F1]/60">
                          <td className="py-3 px-5 font-mono font-medium">{b.bookingCode}</td>
                          <td className="py-3 px-5">{b.customerName}</td>
                          <td className="py-3 px-5 tabular-nums">
                            {b.scheduleDate} · {b.scheduleSlot}
                          </td>
                          <td className="py-3 px-5 font-mono">{b.referralCode || '—'}</td>
                          <td className="py-3 px-5 text-right font-mono tabular-nums">
                            {formatRupiah(b.totalAmount)}
                          </td>
                          <td className={`py-3 px-5 ${STATUS_CLASS[b.status]}`}>
                            {STATUS_LABEL[b.status]}
                          </td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              </div>
            </div>
          )}

          {/* ================= TAB 2: BOOKINGS ================= */}
          {activeTab === 'bookings' && (
            <div className="space-y-6 editorial-fade-in">
              <div className="flex flex-col sm:flex-row gap-3 justify-between">
                <div className="relative flex-1 max-w-sm">
                  <Search className="w-4 h-4 text-[#765546] absolute left-3.5 top-3 pointer-events-none" />
                  <input
                    type="text"
                    value={bookingSearch}
                    onChange={(e) => setBookingSearch(e.target.value)}
                    placeholder="Cari ID, nama, WA, atau kode referral..."
                    className="w-full pl-10 pr-4 py-2.5 text-xs bg-white border border-[#4B2B1E]/15 rounded-xl"
                  />
                </div>
                <select
                  value={bookingStatusFilter}
                  onChange={(e) => setBookingStatusFilter(e.target.value as 'all' | BookingStatus)}
                  className="px-4 py-2.5 text-xs bg-white border border-[#4B2B1E]/15 rounded-xl"
                >
                  <option value="all">Semua Status</option>
                  <option value="new">Baru</option>
                  <option value="confirmed">Dikonfirmasi</option>
                  <option value="in_progress">Berlangsung</option>
                  <option value="completed">Selesai</option>
                  <option value="cancelled">Dibatalkan</option>
                </select>
              </div>

              <div className="bg-white rounded-2xl border border-[#4B2B1E]/10 overflow-hidden">
                <div className="overflow-x-auto">
                  <table className="w-full text-left border-collapse text-xs">
                    <thead>
                      <tr className="bg-[#FAF7F4] text-[#765546] border-b border-[#4B2B1E]/10">
                        <th className="py-3 px-4 font-semibold">Booking ID</th>
                        <th className="py-3 px-4 font-semibold">Pelanggan</th>
                        <th className="py-3 px-4 font-semibold">Treatment</th>
                        <th className="py-3 px-4 font-semibold">Jadwal</th>
                        <th className="py-3 px-4 font-semibold">Jarak / Ongkir</th>
                        <th className="py-3 px-4 font-semibold">Referral</th>
                        <th className="py-3 px-4 font-semibold text-right">Total</th>
                        <th className="py-3 px-4 font-semibold">Status</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-[#4B2B1E]/8">
                      {filteredBookings.length === 0 ? (
                        <tr>
                          <td colSpan={8} className="py-10 text-center text-[#765546]">
                            Tidak ada pesanan yang sesuai filter.
                          </td>
                        </tr>
                      ) : (
                        filteredBookings.map((b) => (
                          <tr
                            key={b.id}
                            className="hover:bg-[#FFF8F1]/60 cursor-pointer"
                            onClick={() => setSelectedBooking(b)}
                          >
                            <td className="py-3 px-4 font-mono font-semibold">{b.bookingCode}</td>
                            <td className="py-3 px-4">
                              <div className="font-medium text-[#4B2B1E]">{b.customerName}</div>
                              <div className="text-[11px] text-[#765546] font-mono">
                                {b.customerWhatsapp}
                              </div>
                            </td>
                            <td className="py-3 px-4 max-w-[180px] truncate">
                              {b.items.map((i) => i.name).join(', ')}
                            </td>
                            <td className="py-3 px-4 tabular-nums whitespace-nowrap">
                              {b.scheduleDate} · {b.scheduleSlot}
                            </td>
                            <td className="py-3 px-4 font-mono tabular-nums whitespace-nowrap">
                              {b.distanceKm.toFixed(1)} km ·{' '}
                              {b.deliveryFee === 0 ? 'Gratis' : formatRupiah(b.deliveryFee)}
                            </td>
                            <td className="py-3 px-4">
                              {b.referralCode ? (
                                <span>
                                  <span className="font-mono font-semibold text-[#B6382B]">
                                    {b.referralCode}
                                  </span>{' '}
                                  <span className="text-[#765546]">({b.promoterName})</span>
                                </span>
                              ) : (
                                '—'
                              )}
                            </td>
                            <td className="py-3 px-4 text-right font-mono tabular-nums font-medium">
                              {formatRupiah(b.totalAmount)}
                            </td>
                            <td className="py-3 px-4" onClick={(e) => e.stopPropagation()}>
                              <select
                                value={b.status}
                                onChange={(e) =>
                                  void handleBookingStatusChange(b.id, e.target.value as BookingStatus)
                                }
                                className="px-2.5 py-1.5 text-[11px] bg-[#FAF7F4] border border-[#4B2B1E]/15 rounded-lg"
                              >
                                <option value="new">Baru</option>
                                <option value="confirmed">Dikonfirmasi</option>
                                <option value="in_progress">Berlangsung</option>
                                <option value="completed">Selesai</option>
                                <option value="cancelled">Dibatalkan</option>
                              </select>
                            </td>
                          </tr>
                        ))
                      )}
                    </tbody>
                  </table>
                </div>
              </div>

              {selectedBooking && (
                <div className="bg-white rounded-2xl border border-[#D8B84E]/50 p-6 space-y-4">
                  <div className="flex items-start justify-between gap-4 border-b border-[#4B2B1E]/10 pb-3">
                    <div>
                      <p className="font-mono text-xs text-[#B6382B]">{selectedBooking.bookingCode}</p>
                      <h3 className="font-serif text-2xl font-medium">
                        {selectedBooking.customerName}
                      </h3>
                    </div>
                    <button
                      type="button"
                      onClick={() => setSelectedBooking(null)}
                      className="text-xs text-[#765546] hover:text-[#4B2B1E] cursor-pointer"
                    >
                      Tutup detail
                    </button>
                  </div>
                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 text-xs">
                    <div>
                      <p className="text-[#765546]">WhatsApp</p>
                      <p className="font-mono font-medium">{selectedBooking.customerWhatsapp}</p>
                    </div>
                    <div>
                      <p className="text-[#765546]">Jadwal</p>
                      <p>
                        {formatDateId(selectedBooking.scheduleDate)} · {selectedBooking.scheduleSlot} WIB
                      </p>
                    </div>
                    <div className="sm:col-span-2">
                      <p className="text-[#765546]">Alamat</p>
                      <p>{selectedBooking.address}</p>
                    </div>
                    <div>
                      <p className="text-[#765546]">Ongkir / Lokasi</p>
                      <p className="font-mono">
                        {selectedBooking.distanceMode === 'manual_address'
                          ? 'Alamat manual (Ongkir konfirmasi via WA)'
                          : `± ${selectedBooking.distanceKm.toFixed(1)} km · ${selectedBooking.durationText}`}
                      </p>
                    </div>
                    <div>
                      <p className="text-[#765546]">Atribusi Referral</p>
                      <p>
                        {selectedBooking.referralCode
                          ? `${selectedBooking.referralCode} — Promotor: ${selectedBooking.promoterName} (Diskon ${formatRupiah(selectedBooking.discountAmount)})`
                          : 'Tanpa kode referral'}
                      </p>
                    </div>
                    {selectedBooking.notes && (
                      <div className="sm:col-span-2">
                        <p className="text-[#765546]">Catatan</p>
                        <p>{selectedBooking.notes}</p>
                      </div>
                    )}
                  </div>
                </div>
              )}

              <div className="text-xs text-[#765546]">
                Total pelanggan terdaftar: <span className="font-mono font-semibold text-[#4B2B1E]">{customers.length}</span>
              </div>
            </div>
          )}

          {/* ================= TAB 3: TREATMENTS & PROMO ================= */}
          {activeTab === 'treatments' && (() => {
            const liveHomeCount = treatments.filter(
              (t) => t.isActive && t.featured && t.price >= 75000
            ).length;
            const visibleAdminTreatments = treatments.filter((t) => {
              if (treatmentSubFilter === 'home') return t.isActive && t.featured && t.price >= 75000;
              if (treatmentSubFilter === 'promo') return t.isPromo || t.category === 'promo';
              if (treatmentSubFilter === 'package') return t.category === 'package';
              if (treatmentSubFilter === 'single') return t.category === 'single';
              return true;
            });

            return (
              <div className="space-y-6 editorial-fade-in">
                <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
                  <div>
                    <h2 className="font-serif text-2xl font-medium">Kelola Katalog &amp; Promo Beranda</h2>
                    <p className="text-xs text-[#765546] mt-0.5">
                      Minimal harga katalog <span className="font-mono font-semibold">Rp50.000</span>.
                      Saat ini{' '}
                      <span className="font-mono font-semibold text-[#B6382B]">{liveHomeCount}</span>{' '}
                      promo/paket tampil di Beranda (khusus harga ≥ Rp75.000).
                    </p>
                  </div>
                  <div className="flex flex-wrap items-center gap-2">
                    <button
                      type="button"
                      onClick={() =>
                        openTreatmentEditor({
                          name: '',
                          category: 'promo',
                          shortDesc: '',
                          description: '',
                          benefits: [],
                          includes: [],
                          price: 75000,
                          originalPrice: 100000,
                          durationMinutes: 60,
                          imageUrl: PRESET_IMAGES[3].url,
                          isPromo: true,
                          promoLabel: 'Promo Spesial',
                          isDemoPrice: false,
                          isActive: true,
                          featured: true,
                        })
                      }
                      className="inline-flex items-center gap-1.5 px-4 py-2.5 text-xs font-semibold text-white bg-[#B6382B] hover:bg-[#962C21] rounded-full cursor-pointer whitespace-nowrap"
                    >
                      <Plus className="w-4 h-4" />
                      <span>Buat Promo Beranda</span>
                    </button>
                    <button
                      type="button"
                      onClick={() =>
                        openTreatmentEditor({
                          name: '',
                          category: 'single',
                          shortDesc: '',
                          description: '',
                          benefits: [],
                          includes: [],
                          price: 50000,
                          durationMinutes: 45,
                          imageUrl: PRESET_IMAGES[0].url,
                          isPromo: false,
                          isDemoPrice: false,
                          isActive: true,
                          featured: false,
                        })
                      }
                      className="inline-flex items-center gap-1.5 px-4 py-2.5 text-xs font-semibold text-[#4B2B1E] bg-white border border-[#4B2B1E]/25 hover:bg-[#FFF8F1] rounded-full cursor-pointer whitespace-nowrap"
                    >
                      <Plus className="w-4 h-4" />
                      <span>Tambah Layanan</span>
                    </button>
                  </div>
                </div>

                {/* Sub-filter tabs */}
                <div className="flex flex-wrap items-center gap-2">
                  {(
                    [
                      { id: 'all', label: `Semua (${treatments.length})` },
                      { id: 'home', label: `Tampil di Beranda (${liveHomeCount})` },
                      {
                        id: 'promo',
                        label: `Promo (${treatments.filter((t) => t.isPromo || t.category === 'promo').length})`,
                      },
                      {
                        id: 'package',
                        label: `Paket (${treatments.filter((t) => t.category === 'package').length})`,
                      },
                      {
                        id: 'single',
                        label: `Satuan (${treatments.filter((t) => t.category === 'single').length})`,
                      },
                    ] as const
                  ).map((tab) => {
                    const active = treatmentSubFilter === tab.id;
                    return (
                      <button
                        key={tab.id}
                        type="button"
                        onClick={() => setTreatmentSubFilter(tab.id)}
                        className={`px-3.5 py-1.5 text-xs font-medium rounded-full border transition-colors cursor-pointer whitespace-nowrap ${
                          active
                            ? 'bg-[#4B2B1E] text-[#FFF0E3] border-[#4B2B1E]'
                            : 'bg-white text-[#4B2B1E]/75 border-[#4B2B1E]/15 hover:border-[#4B2B1E]/40'
                        }`}
                      >
                        {tab.label}
                      </button>
                    );
                  })}
                </div>

                <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-5">
                  {visibleAdminTreatments.length === 0 ? (
                    <div className="md:col-span-2 lg:col-span-3 bg-white rounded-2xl border border-[#4B2B1E]/10 p-10 text-center text-xs text-[#765546]">
                      Belum ada layanan/promo pada filter ini.
                    </div>
                  ) : (
                    visibleAdminTreatments.map((t) => {
                      const isLiveOnHome = t.isActive && t.featured && t.price >= 75000;
                      const eligibleForHome = t.price >= 75000;
                      return (
                        <div
                          key={t.id}
                          className={`bg-white rounded-2xl border overflow-hidden flex flex-col ${
                            isLiveOnHome ? 'border-[#D8B84E]' : 'border-[#4B2B1E]/10'
                          }`}
                        >
                          <div className="aspect-[16/10] bg-[#F4E1D1] relative">
                            <SafeImage
                              src={t.imageUrl}
                              alt={t.name}
                              className="w-full h-full object-cover"
                              fallbackLabel={t.name}
                            />
                            {isLiveOnHome && (
                              <span className="absolute top-3 left-3 inline-flex items-center gap-1 px-2.5 py-1 text-[10px] font-semibold bg-[#4B2B1E]/90 text-[#FFF0E3] rounded-full">
                                <Home className="w-3 h-3" />
                                Tampil di Beranda
                              </span>
                            )}
                            {!t.isActive && (
                              <span className="absolute top-3 left-3 px-2.5 py-1 text-[10px] font-semibold bg-[#765546]/90 text-white rounded-full">
                                Nonaktif
                              </span>
                            )}
                          </div>
                          <div className="p-4 flex flex-col flex-1 gap-2">
                            <div className="text-[11px] text-[#765546] flex flex-wrap items-center gap-1.5">
                              <span className="capitalize">{t.category}</span>
                              <span>·</span>
                              <span>{t.durationMinutes} mnt</span>
                              {t.isPromo && (
                                <>
                                  <span>·</span>
                                  <span className="text-[#B6382B] font-medium">Promo</span>
                                </>
                              )}
                            </div>
                            <h3 className="font-serif text-xl font-medium text-[#4B2B1E]">{t.name}</h3>
                            {t.promoLabel && (
                              <p className="text-[11px] text-[#B6382B] font-medium">{t.promoLabel}</p>
                            )}
                            <div className="flex items-baseline gap-2">
                              {t.originalPrice && (
                                <span className="font-mono text-xs line-through text-[#765546] tabular-nums">
                                  {formatRupiah(t.originalPrice)}
                                </span>
                              )}
                              <p className="font-mono text-sm font-semibold tabular-nums">
                                {formatRupiah(t.price)}
                              </p>
                            </div>
                            {!eligibleForHome && (
                              <p className="text-[10px] text-[#765546]">
                                Tidak tampil di Beranda (harga di bawah Rp75.000).
                              </p>
                            )}
                            <div className="mt-auto pt-3 space-y-2">
                              <button
                                type="button"
                                onClick={() => void handleToggleHomeFeatured(t)}
                                className={`w-full inline-flex items-center justify-center gap-1.5 py-2 text-[11px] font-semibold rounded-xl border transition-colors cursor-pointer ${
                                  isLiveOnHome
                                    ? 'bg-[#FFF0E3] border-[#D8B84E] text-[#4B2B1E] hover:bg-[#F4E1D1]'
                                    : eligibleForHome && t.isActive
                                    ? 'bg-white border-[#4B2B1E]/20 text-[#4B2B1E] hover:bg-[#FFF8F1]'
                                    : 'bg-[#FAF7F4] border-[#4B2B1E]/10 text-[#765546]'
                                }`}
                              >
                                {isLiveOnHome ? (
                                  <>
                                    <EyeOff className="w-3.5 h-3.5" />
                                    <span>Sembunyikan dari Beranda</span>
                                  </>
                                ) : (
                                  <>
                                    <Eye className="w-3.5 h-3.5" />
                                    <span>Tampilkan di Beranda</span>
                                  </>
                                )}
                              </button>
                              <div className="flex items-center gap-2">
                                <button
                                  type="button"
                                  onClick={() => openTreatmentEditor(t)}
                                  className="flex-1 py-2 text-xs font-semibold border border-[#4B2B1E]/20 rounded-xl hover:bg-[#FFF8F1] cursor-pointer"
                                >
                                  Edit / Ubah Foto
                                </button>
                                <button
                                  type="button"
                                  onClick={() => void handleDeleteTreatment(t.id, t.name)}
                                  className="p-2 text-[#B6382B] border border-[#B6382B]/25 rounded-xl hover:bg-[#FDF2F0] cursor-pointer"
                                  aria-label={`Hapus ${t.name}`}
                                >
                                  <Trash2 className="w-4 h-4" />
                                </button>
                              </div>
                            </div>
                          </div>
                        </div>
                      );
                    })
                  )}
                </div>

                {editingTreatment && (
                  <div className="fixed inset-0 z-50 bg-[#2A1710]/60 backdrop-blur-sm flex items-center justify-center p-4">
                    <form
                      onSubmit={(e) => void handleSaveTreatment(e)}
                      className="w-full max-w-xl max-h-[90vh] overflow-y-auto bg-white rounded-3xl p-6 sm:p-8 space-y-4"
                    >
                      <h3 className="font-serif text-2xl font-medium">
                        {editingTreatment.id ? 'Edit Layanan / Promo' : 'Buat Promo / Layanan Baru'}
                      </h3>
                      <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 text-xs">
                        <label className="space-y-1 sm:col-span-2">
                          <span className="font-semibold">Nama Layanan / Promo *</span>
                          <input
                            required
                            value={editingTreatment.name || ''}
                            onChange={(e) =>
                              setEditingTreatment({ ...editingTreatment, name: e.target.value })
                            }
                            placeholder="Contoh: Promo Paket Glowing & Massage"
                            className="w-full px-3.5 py-2.5 bg-[#FAF7F4] border border-[#4B2B1E]/15 rounded-xl"
                          />
                        </label>
                        <label className="space-y-1">
                          <span className="font-semibold">Kategori</span>
                          <select
                            value={editingTreatment.category || 'single'}
                            onChange={(e) =>
                              setEditingTreatment({
                                ...editingTreatment,
                                category: e.target.value as TreatmentCategory,
                              })
                            }
                            className="w-full px-3.5 py-2.5 bg-[#FAF7F4] border border-[#4B2B1E]/15 rounded-xl"
                          >
                            <option value="promo">Promo</option>
                            <option value="package">Paket</option>
                            <option value="single">Satuan</option>
                          </select>
                        </label>
                        <label className="space-y-1">
                          <span className="font-semibold">Durasi (Menit)</span>
                          <input
                            type="number"
                            min={5}
                            value={editingTreatment.durationMinutes || 30}
                            onChange={(e) =>
                              setEditingTreatment({
                                ...editingTreatment,
                                durationMinutes: Number(e.target.value),
                              })
                            }
                            className="w-full px-3.5 py-2.5 bg-[#FAF7F4] border border-[#4B2B1E]/15 rounded-xl font-mono"
                          />
                        </label>
                        <label className="space-y-1">
                          <span className="font-semibold">Harga (Rp) * (Min. 50.000)</span>
                          <input
                            type="number"
                            min={50000}
                            step={1000}
                            required
                            value={editingTreatment.price ?? 75000}
                            onChange={(e) =>
                              setEditingTreatment({
                                ...editingTreatment,
                                price: Number(e.target.value),
                              })
                            }
                            className="w-full px-3.5 py-2.5 bg-[#FAF7F4] border border-[#4B2B1E]/15 rounded-xl font-mono"
                          />
                        </label>
                        <label className="space-y-1">
                          <span className="font-semibold">Harga Coret (Opsional)</span>
                          <input
                            type="number"
                            min={0}
                            step={1000}
                            value={editingTreatment.originalPrice ?? ''}
                            onChange={(e) =>
                              setEditingTreatment({
                                ...editingTreatment,
                                originalPrice: e.target.value ? Number(e.target.value) : null,
                              })
                            }
                            placeholder="Contoh: 100000"
                            className="w-full px-3.5 py-2.5 bg-[#FAF7F4] border border-[#4B2B1E]/15 rounded-xl font-mono"
                          />
                        </label>
                        <label className="space-y-1 sm:col-span-2">
                          <span className="font-semibold">Ringkasan Singkat</span>
                          <input
                            value={editingTreatment.shortDesc || ''}
                            onChange={(e) =>
                              setEditingTreatment({ ...editingTreatment, shortDesc: e.target.value })
                            }
                            placeholder="Tampil di kartu Beranda & katalog"
                            className="w-full px-3.5 py-2.5 bg-[#FAF7F4] border border-[#4B2B1E]/15 rounded-xl"
                          />
                        </label>
                        <label className="space-y-1 sm:col-span-2">
                          <span className="font-semibold">Deskripsi Lengkap</span>
                          <textarea
                            rows={2}
                            value={editingTreatment.description || ''}
                            onChange={(e) =>
                              setEditingTreatment({ ...editingTreatment, description: e.target.value })
                            }
                            className="w-full px-3.5 py-2.5 bg-[#FAF7F4] border border-[#4B2B1E]/15 rounded-xl"
                          />
                        </label>
                        <label className="space-y-1 sm:col-span-2">
                          <span className="font-semibold">Isi Paket / Rangkaian (1 baris per item)</span>
                          <textarea
                            rows={3}
                            value={includesDraft}
                            onChange={(e) => setIncludesDraft(e.target.value)}
                            placeholder={'Totok Wajah\nMasker Spirulina\nV Shape Treatment'}
                            className="w-full px-3.5 py-2.5 bg-[#FAF7F4] border border-[#4B2B1E]/15 rounded-xl"
                          />
                        </label>
                        <label className="space-y-1 sm:col-span-2">
                          <span className="font-semibold">Label Promo (Opsional)</span>
                          <input
                            value={editingTreatment.promoLabel || ''}
                            onChange={(e) =>
                              setEditingTreatment({ ...editingTreatment, promoLabel: e.target.value })
                            }
                            placeholder="Contoh: Promo Spesial · Hemat 25%"
                            className="w-full px-3.5 py-2.5 bg-[#FAF7F4] border border-[#4B2B1E]/15 rounded-xl"
                          />
                        </label>
                        <div className="sm:col-span-2 space-y-2">
                          <span className="font-semibold block">Foto Promo / Layanan</span>
                          <div className="flex flex-col sm:flex-row gap-3 items-start">
                            <div className="w-32 aspect-[4/3] rounded-xl overflow-hidden bg-[#F4E1D1] border border-[#4B2B1E]/10 shrink-0">
                              <SafeImage
                                src={editingTreatment.imageUrl || PRESET_IMAGES[0].url}
                                alt="Preview foto promo"
                                className="w-full h-full object-cover"
                                fallbackLabel="Preview"
                              />
                            </div>
                            <div className="flex flex-wrap gap-2 flex-1">
                              {PRESET_IMAGES.map((img) => (
                                <button
                                  key={img.url}
                                  type="button"
                                  onClick={() =>
                                    setEditingTreatment({ ...editingTreatment, imageUrl: img.url })
                                  }
                                  className={`px-3 py-1.5 rounded-lg border text-[11px] cursor-pointer ${
                                    editingTreatment.imageUrl === img.url
                                      ? 'bg-[#4B2B1E] text-white border-[#4B2B1E]'
                                      : 'bg-[#FAF7F4] border-[#4B2B1E]/15'
                                  }`}
                                >
                                  {img.label}
                                </button>
                              ))}
                              <label className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg border border-[#B6382B]/40 text-[#B6382B] text-[11px] font-semibold cursor-pointer bg-[#FFF8F1]">
                                <Upload className="w-3.5 h-3.5" />
                                <span>Upload Foto Sendiri</span>
                                <input
                                  type="file"
                                  accept="image/jpeg,image/png,image/webp"
                                  onChange={handleUploadImageFile}
                                  className="hidden"
                                />
                              </label>
                              <p className="w-full text-[10px] text-[#765546]">
                                Format JPG/PNG/WebP maks. 1.5 MB.
                              </p>
                            </div>
                          </div>
                        </div>
                        <label className="inline-flex items-center gap-2 cursor-pointer sm:col-span-2 bg-[#FFF8F1] border border-[#D8B84E]/45 rounded-xl px-3.5 py-2.5">
                          <input
                            type="checkbox"
                            checked={Boolean(editingTreatment.featured)}
                            onChange={(e) =>
                              setEditingTreatment({
                                ...editingTreatment,
                                featured: e.target.checked,
                              })
                            }
                          />
                          <span className="font-semibold text-[#4B2B1E]">
                            Tampilkan di Beranda (khusus harga Rp75.000 ke atas)
                          </span>
                        </label>
                        {Boolean(editingTreatment.featured) && Number(editingTreatment.price || 0) < 75000 && (
                          <p className="sm:col-span-2 text-[11px] text-[#B6382B]">
                            Catatan: Harga saat ini di bawah Rp75.000, sehingga belum akan muncul di
                            preview Beranda.
                          </p>
                        )}
                        <label className="inline-flex items-center gap-2 cursor-pointer">
                          <input
                            type="checkbox"
                            checked={Boolean(editingTreatment.isPromo)}
                            onChange={(e) =>
                              setEditingTreatment({ ...editingTreatment, isPromo: e.target.checked })
                            }
                          />
                          <span>Tandai sebagai Promo</span>
                        </label>
                        <label className="inline-flex items-center gap-2 cursor-pointer">
                          <input
                            type="checkbox"
                            checked={editingTreatment.isActive !== false}
                            onChange={(e) =>
                              setEditingTreatment({ ...editingTreatment, isActive: e.target.checked })
                            }
                          />
                          <span>Aktif di Katalog</span>
                        </label>
                      </div>
                      <div className="flex justify-end gap-2 pt-3">
                        <button
                          type="button"
                          onClick={() => {
                            setEditingTreatment(null);
                            setIncludesDraft('');
                          }}
                          className="px-5 py-2.5 text-xs font-medium border border-[#4B2B1E]/20 rounded-full cursor-pointer"
                        >
                          Batal
                        </button>
                        <button
                          type="submit"
                          disabled={savingTreatment}
                          className="px-6 py-2.5 text-xs font-semibold text-white bg-[#B6382B] rounded-full cursor-pointer"
                        >
                          {savingTreatment ? 'Menyimpan...' : 'Simpan'}
                        </button>
                      </div>
                    </form>
                  </div>
                )}
              </div>
            );
          })()}

          {/* ================= TAB 4: REFERRAL MANAGEMENT ================= */}
          {activeTab === 'referrals' && (
            <div className="space-y-8 editorial-fade-in">
              <div className="flex flex-wrap items-center justify-between gap-4">
                <div>
                  <h2 className="font-serif text-2xl font-medium">Promotor &amp; Laporan Referral</h2>
                  <p className="text-xs text-[#765546] mt-0.5">
                    Kunjungan tautan, penggunaan kode manual, dan booking berhasil dicatat terpisah.
                  </p>
                </div>
                <button
                  type="button"
                  onClick={() => setShowAddPromoter((p) => !p)}
                  className="inline-flex items-center gap-1.5 px-4 py-2.5 text-xs font-semibold text-white bg-[#B6382B] hover:bg-[#962C21] rounded-full cursor-pointer"
                >
                  <Plus className="w-4 h-4" />
                  <span>Tambah Promotor</span>
                </button>
              </div>

              {showAddPromoter && (
                <form
                  onSubmit={(e) => void handleAddPromoter(e)}
                  className="bg-white rounded-2xl border border-[#D8B84E]/50 p-6 grid grid-cols-1 sm:grid-cols-4 gap-3 items-end text-xs"
                >
                  <label className="space-y-1">
                    <span className="font-semibold">Nama Promotor *</span>
                    <input
                      required
                      value={newPromoter.name}
                      onChange={(e) => setNewPromoter({ ...newPromoter, name: e.target.value })}
                      placeholder="Contoh: Sari"
                      className="w-full px-3.5 py-2.5 bg-[#FAF7F4] border border-[#4B2B1E]/15 rounded-xl"
                    />
                  </label>
                  <label className="space-y-1">
                    <span className="font-semibold">No. WhatsApp</span>
                    <input
                      value={newPromoter.whatsapp}
                      onChange={(e) => setNewPromoter({ ...newPromoter, whatsapp: e.target.value })}
                      placeholder="08xxxxxxxxxx"
                      className="w-full px-3.5 py-2.5 bg-[#FAF7F4] border border-[#4B2B1E]/15 rounded-xl font-mono"
                    />
                  </label>
                  <label className="space-y-1">
                    <span className="font-semibold">Kode Unik (Kosong=Otomatis)</span>
                    <input
                      value={newPromoter.code}
                      onChange={(e) =>
                        setNewPromoter({ ...newPromoter, code: e.target.value.toUpperCase() })
                      }
                      placeholder="SARI"
                      className="w-full px-3.5 py-2.5 bg-[#FAF7F4] border border-[#4B2B1E]/15 rounded-xl font-mono uppercase"
                    />
                  </label>
                  <label className="space-y-1">
                    <span className="font-semibold">Diskon (Rp)</span>
                    <input
                      type="number"
                      min={0}
                      value={newPromoter.discountAmount}
                      onChange={(e) =>
                        setNewPromoter({ ...newPromoter, discountAmount: Number(e.target.value) })
                      }
                      className="w-full px-3.5 py-2.5 bg-[#FAF7F4] border border-[#4B2B1E]/15 rounded-xl font-mono"
                    />
                  </label>
                  <div className="sm:col-span-4 flex justify-end gap-2 pt-1">
                    <button
                      type="button"
                      onClick={() => setShowAddPromoter(false)}
                      className="px-4 py-2 border border-[#4B2B1E]/20 rounded-full cursor-pointer"
                    >
                      Batal
                    </button>
                    <button
                      type="submit"
                      className="px-5 py-2 font-semibold text-white bg-[#4B2B1E] rounded-full cursor-pointer"
                    >
                      Simpan Promotor
                    </button>
                  </div>
                </form>
              )}

              <div className="space-y-4">
                {referrals.map((p) => {
                  const link = buildReferralLink(p.code);
                  return (
                    <div
                      key={p.id}
                      className="bg-white rounded-2xl border border-[#4B2B1E]/10 p-6 space-y-5"
                    >
                      <div className="flex flex-wrap items-start justify-between gap-4">
                        <div>
                          <div className="flex items-center gap-2 text-xs">
                            <span className="font-mono font-semibold text-[#B6382B]">{p.code}</span>
                            <span>·</span>
                            <span className={p.isActive ? 'text-[#2C6B46]' : 'text-[#765546]'}>
                              {p.isActive ? 'Aktif' : 'Nonaktif'}
                            </span>
                            <span>·</span>
                            <span className="font-mono tabular-nums">
                              Diskon {formatRupiah(p.discountAmount)}
                            </span>
                          </div>
                          <h3 className="mt-1 font-serif text-2xl font-medium text-[#4B2B1E]">
                            {p.name}
                          </h3>
                          <p className="text-xs text-[#765546] font-mono">
                            WA: {p.whatsapp || '—'} · Link: {link}
                          </p>
                        </div>

                        <div className="flex flex-wrap items-center gap-2 text-xs">
                          <button
                            type="button"
                            onClick={() => copyText(`code-${p.id}`, p.code, 'Kode referral')}
                            className="inline-flex items-center gap-1.5 px-3 py-2 border border-[#4B2B1E]/20 rounded-xl hover:bg-[#FFF8F1] cursor-pointer"
                          >
                            {copiedId === `code-${p.id}` ? (
                              <Check className="w-3.5 h-3.5 text-[#2C6B46]" />
                            ) : (
                              <Copy className="w-3.5 h-3.5" />
                            )}
                            <span>Copy Code</span>
                          </button>
                          <button
                            type="button"
                            onClick={() => copyText(`link-${p.id}`, link, 'Link referral')}
                            className="inline-flex items-center gap-1.5 px-3 py-2 border border-[#4B2B1E]/20 rounded-xl hover:bg-[#FFF8F1] cursor-pointer"
                          >
                            {copiedId === `link-${p.id}` ? (
                              <Check className="w-3.5 h-3.5 text-[#2C6B46]" />
                            ) : (
                              <Copy className="w-3.5 h-3.5" />
                            )}
                            <span>Copy Link</span>
                          </button>
                          <a
                            href={buildWhatsappUrl(
                              p.whatsapp || '',
                              `Halo! Gunakan kode referral *${p.code}* saat booking homecare di MADA TREATMENT untuk diskon ${formatRupiah(
                                p.discountAmount
                              )}. Pesan lewat: ${link}`
                            )}
                            target="_blank"
                            rel="noopener noreferrer"
                            className="inline-flex items-center gap-1.5 px-3 py-2 bg-[#4B2B1E] text-[#FFF0E3] rounded-xl"
                          >
                            <Share2 className="w-3.5 h-3.5" />
                            <span>Share WA</span>
                          </a>
                          <button
                            type="button"
                            onClick={() =>
                              setEditingPromoter(
                                editingPromoter?.id === p.id
                                  ? null
                                  : {
                                      id: p.id,
                                      name: p.name,
                                      whatsapp: p.whatsapp,
                                      code: p.code,
                                      discountAmount: p.discountAmount,
                                    }
                              )
                            }
                            className="inline-flex items-center gap-1.5 px-3 py-2 border border-[#4B2B1E]/20 rounded-xl hover:bg-[#FFF8F1] text-[#4B2B1E] cursor-pointer"
                          >
                            <Pencil className="w-3.5 h-3.5" />
                            <span>Edit</span>
                          </button>
                          <button
                            type="button"
                            onClick={() => void handleTogglePromoterActive(p)}
                            className="px-3 py-2 border border-[#D8B84E] rounded-xl text-[#4B2B1E] cursor-pointer"
                          >
                            {p.isActive ? 'Nonaktifkan' : 'Aktifkan'}
                          </button>
                          <button
                            type="button"
                            onClick={() => void handleDeletePromoter(p.id, p.code)}
                            className="p-2 text-[#B6382B] hover:bg-[#FDF2F0] rounded-xl cursor-pointer"
                            aria-label={`Hapus ${p.name}`}
                          >
                            <Trash2 className="w-4 h-4" />
                          </button>
                        </div>
                      </div>

                      {editingPromoter?.id === p.id && (
                        <form
                          onSubmit={(e) => void handleUpdatePromoter(e)}
                          className="p-4 rounded-xl bg-[#FFF8F1] border border-[#D8B84E]/50 grid grid-cols-1 sm:grid-cols-4 gap-3 items-end text-xs"
                        >
                          <label className="space-y-1">
                            <span className="font-semibold">Nama Promotor *</span>
                            <input
                              required
                              value={editingPromoter.name}
                              onChange={(e) =>
                                setEditingPromoter({ ...editingPromoter, name: e.target.value })
                              }
                              className="w-full px-3 py-2 bg-white border border-[#4B2B1E]/15 rounded-xl"
                            />
                          </label>
                          <label className="space-y-1">
                            <span className="font-semibold">No. WhatsApp</span>
                            <input
                              value={editingPromoter.whatsapp}
                              onChange={(e) =>
                                setEditingPromoter({ ...editingPromoter, whatsapp: e.target.value })
                              }
                              className="w-full px-3 py-2 bg-white border border-[#4B2B1E]/15 rounded-xl font-mono"
                            />
                          </label>
                          <label className="space-y-1">
                            <span className="font-semibold">Kode Referral *</span>
                            <input
                              required
                              value={editingPromoter.code}
                              onChange={(e) =>
                                setEditingPromoter({
                                  ...editingPromoter,
                                  code: e.target.value.toUpperCase().replace(/[^A-Z0-9_-]/g, ''),
                                })
                              }
                              placeholder="KODEBARU"
                              className="w-full px-3 py-2 bg-white border border-[#4B2B1E]/15 rounded-xl font-mono uppercase"
                            />
                          </label>
                          <label className="space-y-1">
                            <span className="font-semibold">Diskon (Rp)</span>
                            <input
                              type="number"
                              min={0}
                              value={editingPromoter.discountAmount}
                              onChange={(e) =>
                                setEditingPromoter({
                                  ...editingPromoter,
                                  discountAmount: Number(e.target.value),
                                })
                              }
                              className="w-full px-3 py-2 bg-white border border-[#4B2B1E]/15 rounded-xl font-mono"
                            />
                          </label>
                          <div className="sm:col-span-4 flex flex-wrap items-center justify-between gap-2 pt-1">
                            <span className="text-[11px] text-[#765546]">
                              Riwayat kunjungan &amp; booking promotor tetap tersimpan. Link lama dengan kode sebelumnya tidak akan aktif lagi.
                            </span>
                            <div className="flex gap-2">
                              <button
                                type="button"
                                onClick={() => setEditingPromoter(null)}
                                className="px-4 py-1.5 border border-[#4B2B1E]/20 rounded-full bg-white cursor-pointer"
                              >
                                Batal
                              </button>
                              <button
                                type="submit"
                                disabled={savingPromoter}
                                className="px-4 py-1.5 font-semibold text-white bg-[#4B2B1E] rounded-full cursor-pointer disabled:opacity-60"
                              >
                                {savingPromoter ? 'Menyimpan...' : 'Simpan Perubahan'}
                              </button>
                            </div>
                          </div>
                        </form>
                      )}

                      {/* Strict separated funnel metrics */}
                      <div className="grid grid-cols-2 sm:grid-cols-4 gap-4 pt-4 border-t border-[#4B2B1E]/8 text-xs">
                        <div>
                          <p className="text-[#765546]">Kunjungan Link</p>
                          <p className="font-mono text-lg font-semibold tabular-nums">
                            {p.visitCount}
                          </p>
                        </div>
                        <div>
                          <p className="text-[#765546]">Penggunaan Kode</p>
                          <p className="font-mono text-lg font-semibold tabular-nums">
                            {p.codeUseCount}
                          </p>
                        </div>
                        <div>
                          <p className="text-[#765546]">Booking Berhasil</p>
                          <p className="font-mono text-lg font-semibold tabular-nums text-[#B6382B]">
                            {p.bookingCount}
                          </p>
                        </div>
                        <div>
                          <p className="text-[#765546]">Total Transaksi</p>
                          <p className="font-mono text-lg font-semibold tabular-nums">
                            {formatRupiah(p.totalRevenue)}
                          </p>
                        </div>
                      </div>
                    </div>
                  );
                })}
              </div>

              {/* Referral Usage Event Log */}
              <div className="bg-white rounded-2xl border border-[#4B2B1E]/10 overflow-hidden">
                <div className="px-6 py-4 border-b border-[#4B2B1E]/10">
                  <h3 className="font-serif text-xl font-medium">
                    Riwayat Aktivitas &amp; Pesanan Referral ({referralBookings.length} booking)
                  </h3>
                </div>
                <div className="overflow-x-auto">
                  <table className="w-full text-left border-collapse text-xs">
                    <thead>
                      <tr className="bg-[#FAF7F4] text-[#765546] border-b border-[#4B2B1E]/10">
                        <th className="py-3 px-5 font-semibold">Waktu</th>
                        <th className="py-3 px-5 font-semibold">Jenis Event</th>
                        <th className="py-3 px-5 font-semibold">Kode</th>
                        <th className="py-3 px-5 font-semibold">Promotor</th>
                        <th className="py-3 px-5 font-semibold text-right">Booking / Nilai</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-[#4B2B1E]/8">
                      {referralUsages.slice(0, 25).map((u) => (
                        <tr key={u.id}>
                          <td className="py-2.5 px-5 font-mono tabular-nums text-[#765546]">
                            {u.createdAt.slice(0, 16).replace('T', ' ')}
                          </td>
                          <td className="py-2.5 px-5 font-medium">
                            {u.type === 'visit'
                              ? 'Kunjungan Link'
                              : u.type === 'code_applied'
                              ? 'Apply Kode Manual'
                              : 'Booking Berhasil'}
                          </td>
                          <td className="py-2.5 px-5 font-mono font-semibold">{u.code}</td>
                          <td className="py-2.5 px-5">{u.promoterName}</td>
                          <td className="py-2.5 px-5 text-right font-mono tabular-nums">
                            {u.bookingCode
                              ? `${u.bookingCode} (${formatRupiah(u.transactionAmount || 0)})`
                              : '—'}
                          </td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              </div>
            </div>
          )}

          {/* ================= TAB 5: DELIVERY SETTINGS ================= */}
          {activeTab === 'delivery' && settings && (
            <form
              onSubmit={(e) => void handleSaveSettings(e)}
              className="bg-white rounded-2xl border border-[#4B2B1E]/10 p-6 sm:p-8 space-y-6 editorial-fade-in text-xs"
            >
              <div>
                <h2 className="font-serif text-2xl font-medium">Lokasi Pusat &amp; Tarif Ongkir</h2>
                <p className="text-[#765546] mt-0.5">
                  Konfigurasi titik layanan dan tarif ongkir area Blitar dan sekitarnya.
                </p>
              </div>

              <div className="flex flex-wrap gap-2">
                {(['nglegok', 'talun'] as const).map((presetKey) => (
                  <button
                    key={presetKey}
                    type="button"
                    onClick={() => {
                      const p = hubPresets[presetKey];
                      if (!p) return;
                      setSettings({
                        ...settings,
                        hubPreset: presetKey,
                        originName: p.originName,
                        originAddress: p.originAddress,
                        originLat: p.originLat,
                        originLng: p.originLng,
                      });
                    }}
                    className={`px-4 py-2 rounded-full border font-semibold capitalize cursor-pointer ${
                      settings.hubPreset === presetKey
                        ? 'bg-[#4B2B1E] text-white border-[#4B2B1E]'
                        : 'border-[#4B2B1E]/20'
                    }`}
                  >
                    Preset Hub {presetKey}
                  </button>
                ))}
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <label className="space-y-1 sm:col-span-2">
                  <span className="font-semibold">Nama Lokasi Pusat</span>
                  <input
                    value={settings.originName}
                    onChange={(e) => setSettings({ ...settings, originName: e.target.value })}
                    className="w-full px-3.5 py-2.5 bg-[#FAF7F4] border border-[#4B2B1E]/15 rounded-xl"
                  />
                </label>
                <label className="space-y-1 sm:col-span-2">
                  <span className="font-semibold">Alamat Pusat</span>
                  <input
                    value={settings.originAddress}
                    onChange={(e) => setSettings({ ...settings, originAddress: e.target.value })}
                    className="w-full px-3.5 py-2.5 bg-[#FAF7F4] border border-[#4B2B1E]/15 rounded-xl"
                  />
                </label>
                <label className="space-y-1">
                  <span className="font-semibold">Latitude</span>
                  <input
                    type="number"
                    step="0.0001"
                    value={settings.originLat}
                    onChange={(e) =>
                      setSettings({
                        ...settings,
                        hubPreset: 'custom',
                        originLat: Number(e.target.value),
                      })
                    }
                    className="w-full px-3.5 py-2.5 bg-[#FAF7F4] border border-[#4B2B1E]/15 rounded-xl font-mono"
                  />
                </label>
                <label className="space-y-1">
                  <span className="font-semibold">Longitude</span>
                  <input
                    type="number"
                    step="0.0001"
                    value={settings.originLng}
                    onChange={(e) =>
                      setSettings({
                        ...settings,
                        hubPreset: 'custom',
                        originLng: Number(e.target.value),
                      })
                    }
                    className="w-full px-3.5 py-2.5 bg-[#FAF7F4] border border-[#4B2B1E]/15 rounded-xl font-mono"
                  />
                </label>
                <label className="space-y-1">
                  <span className="font-semibold">Batas Jangkauan Maksimal (km)</span>
                  <input
                    type="number"
                    min={1}
                    max={100}
                    value={settings.maxDistanceKm}
                    onChange={(e) =>
                      setSettings({ ...settings, maxDistanceKm: Number(e.target.value) })
                    }
                    className="w-full px-3.5 py-2.5 bg-[#FAF7F4] border border-[#4B2B1E]/15 rounded-xl font-mono"
                  />
                </label>
                <label className="space-y-1">
                  <span className="font-semibold">Target Diskon Referral</span>
                  <select
                    value={settings.discountAppliesTo}
                    onChange={(e) =>
                      setSettings({
                        ...settings,
                        discountAppliesTo: e.target.value as 'treatment' | 'subtotal',
                      })
                    }
                    className="w-full px-3.5 py-2.5 bg-[#FAF7F4] border border-[#4B2B1E]/15 rounded-xl"
                  >
                    <option value="treatment">Harga Treatment saja (Direkomendasikan)</option>
                    <option value="subtotal">Treatment + Ongkir</option>
                  </select>
                </label>
              </div>

              <div className="space-y-3 pt-4 border-t border-[#4B2B1E]/10">
                <p className="font-semibold">Tabel Tarif Ongkir Otomatis</p>
                {settings.tiers.map((tier, idx) => (
                  <div key={tier.id} className="grid grid-cols-3 gap-3">
                    <input
                      value={tier.label}
                      onChange={(e) => {
                        const next = [...settings.tiers];
                        next[idx] = { ...tier, label: e.target.value };
                        setSettings({ ...settings, tiers: next });
                      }}
                      className="px-3 py-2 bg-[#FAF7F4] border border-[#4B2B1E]/15 rounded-lg"
                    />
                    <input
                      type="number"
                      step="0.5"
                      value={tier.maxKm}
                      onChange={(e) => {
                        const next = [...settings.tiers];
                        next[idx] = { ...tier, maxKm: Number(e.target.value) };
                        setSettings({ ...settings, tiers: next });
                      }}
                      placeholder="Maks km"
                      className="px-3 py-2 bg-[#FAF7F4] border border-[#4B2B1E]/15 rounded-lg font-mono"
                    />
                    <input
                      type="number"
                      step="1000"
                      value={tier.fee}
                      onChange={(e) => {
                        const next = [...settings.tiers];
                        next[idx] = { ...tier, fee: Number(e.target.value) };
                        setSettings({ ...settings, tiers: next });
                      }}
                      placeholder="Ongkir Rp"
                      className="px-3 py-2 bg-[#FAF7F4] border border-[#4B2B1E]/15 rounded-lg font-mono"
                    />
                  </div>
                ))}
              </div>

              <div className="flex items-center justify-end pt-4 border-t border-[#4B2B1E]/10">
                <button
                  type="submit"
                  className="px-6 py-2.5 text-xs font-semibold text-white bg-[#B6382B] rounded-full cursor-pointer"
                >
                  Simpan Konfigurasi
                </button>
              </div>
            </form>
          )}

          {/* ================= TAB 6: ADMIN / BUSINESS SETTINGS ================= */}
          {activeTab === 'settings' && settings && (
            <form
              onSubmit={(e) => void handleSaveSettings(e)}
              className="bg-white rounded-2xl border border-[#4B2B1E]/10 p-6 sm:p-8 space-y-5 editorial-fade-in text-xs"
            >
              <h2 className="font-serif text-2xl font-medium">Profil Usaha &amp; Kontak Resmi</h2>
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <label className="space-y-1">
                  <span className="font-semibold">Nama Brand</span>
                  <input
                    value={settings.businessName}
                    onChange={(e) => setSettings({ ...settings, businessName: e.target.value })}
                    className="w-full px-3.5 py-2.5 bg-[#FAF7F4] border border-[#4B2B1E]/15 rounded-xl"
                  />
                </label>
                <label className="space-y-1">
                  <span className="font-semibold">Tagline</span>
                  <input
                    value={settings.tagline}
                    onChange={(e) => setSettings({ ...settings, tagline: e.target.value })}
                    className="w-full px-3.5 py-2.5 bg-[#FAF7F4] border border-[#4B2B1E]/15 rounded-xl"
                  />
                </label>
                <label className="space-y-1">
                  <span className="font-semibold">WhatsApp Ngilma Fadqia (Admin 1)</span>
                  <input
                    value={settings.whatsappNglegok}
                    onChange={(e) => setSettings({ ...settings, whatsappNglegok: e.target.value })}
                    className="w-full px-3.5 py-2.5 bg-[#FAF7F4] border border-[#4B2B1E]/15 rounded-xl font-mono"
                  />
                </label>
                <label className="space-y-1">
                  <span className="font-semibold">WhatsApp Area Blitar (Admin 2)</span>
                  <input
                    value={settings.whatsappTalun}
                    onChange={(e) => setSettings({ ...settings, whatsappTalun: e.target.value })}
                    className="w-full px-3.5 py-2.5 bg-[#FAF7F4] border border-[#4B2B1E]/15 rounded-xl font-mono"
                  />
                </label>
                <label className="space-y-1">
                  <span className="font-semibold">Instagram</span>
                  <input
                    value={settings.instagramHandle}
                    onChange={(e) => setSettings({ ...settings, instagramHandle: e.target.value })}
                    className="w-full px-3.5 py-2.5 bg-[#FAF7F4] border border-[#4B2B1E]/15 rounded-xl"
                  />
                </label>
                <label className="space-y-1">
                  <span className="font-semibold">Jam Operasional</span>
                  <input
                    value={settings.operatingHours}
                    onChange={(e) => setSettings({ ...settings, operatingHours: e.target.value })}
                    className="w-full px-3.5 py-2.5 bg-[#FAF7F4] border border-[#4B2B1E]/15 rounded-xl"
                  />
                </label>
              </div>
              <div className="flex justify-end pt-3">
                <button
                  type="submit"
                  className="px-6 py-2.5 text-xs font-semibold text-white bg-[#B6382B] rounded-full cursor-pointer"
                >
                  Simpan Profil
                </button>
              </div>
            </form>
          )}
        </div>
      </main>
    </div>
  );
}
