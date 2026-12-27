import { useCallback, useEffect, useState } from 'react';
import { Loader2, Tag, X } from 'lucide-react';
import {
  Booking,
  DeliverySettings,
  PageId,
  Treatment,
  ValidatedReferral,
} from './types';
import {
  fetchPublicCatalog,
  trackReferralVisit,
  validateReferralCode,
} from './lib/api';
import { formatRupiah } from './lib/format';
import { Navbar } from './components/Navbar';
import { Footer } from './components/Footer';
import { HomeView } from './components/HomeView';
import { AboutView } from './components/AboutView';
import { TreatmentsView } from './components/TreatmentsView';
import { PromoView } from './components/PromoView';
import { HomecareView } from './components/HomecareView';
import { BookingView } from './components/BookingView';
import { TreatmentDetailModal } from './components/TreatmentDetailModal';
import { AdminDashboard } from './components/AdminDashboard';

export default function App() {
  const [page, setPage] = useState<PageId>('home');
  const [treatments, setTreatments] = useState<Treatment[]>([]);
  const [settings, setSettings] = useState<DeliverySettings | null>(null);
  const [loading, setLoading] = useState(true);
  const [loadError, setLoadError] = useState<string | null>(null);

  const [selectedTreatmentIds, setSelectedTreatmentIds] = useState<string[]>([]);
  const [detailTreatment, setDetailTreatment] = useState<Treatment | null>(null);
  const [activeReferral, setActiveReferral] = useState<ValidatedReferral | null>(null);
  const [dismissedRefBanner, setDismissedRefBanner] = useState(false);

  const refreshCatalog = useCallback(async () => {
    try {
      const data = await fetchPublicCatalog();
      setTreatments(data.treatments);
      setSettings(data.deliverySettings);
      setLoadError(null);
    } catch (err) {
      setLoadError(err instanceof Error ? err.message : 'Gagal memuat katalog MADA TREATMENT.');
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    void refreshCatalog();
  }, [refreshCatalog]);

  // Detect ?ref=CODE parameter on initial visit and preserve referral attribution safely
  useEffect(() => {
    const params = new URLSearchParams(window.location.search);
    const refParam = params.get('ref')?.trim().toUpperCase();
    const visitKeyPrefix = 'mada_ref_visited_';
    const storedCodeKey = 'mada_ref_code';

    if (refParam) {
      try {
        window.sessionStorage.setItem(storedCodeKey, refParam);
      } catch {
        // Ignore storage errors
      }
      const alreadyTracked = (() => {
        try {
          return window.sessionStorage.getItem(`${visitKeyPrefix}${refParam}`) === '1';
        } catch {
          return false;
        }
      })();

      if (!alreadyTracked) {
        trackReferralVisit(refParam)
          .then((res) => {
            if (res.tracked && res.code) {
              try {
                window.sessionStorage.setItem(`${visitKeyPrefix}${refParam}`, '1');
              } catch {
                // Ignore
              }
              setActiveReferral({
                valid: true,
                code: res.code,
                promoterName: res.promoterName,
                discountAmount: res.discountAmount,
                discountAppliesTo: res.discountAppliesTo,
              });
            }
          })
          .catch(() => undefined);
      } else {
        validateReferralCode(refParam, false)
          .then((res) => {
            if (res.valid) setActiveReferral(res);
          })
          .catch(() => undefined);
      }
      return;
    }

    // Restore attribution saved in current browser session
    try {
      const saved = window.sessionStorage.getItem(storedCodeKey);
      if (saved) {
        validateReferralCode(saved, false)
          .then((res) => {
            if (res.valid) setActiveReferral(res);
          })
          .catch(() => undefined);
      }
    } catch {
      // Ignore
    }
  }, []);

  // Optional direct #admin route entry
  useEffect(() => {
    if (window.location.hash === '#admin') {
      setPage('admin');
    }
  }, []);

  const handleToggleSelectTreatment = (treatment: Treatment) => {
    setSelectedTreatmentIds((prev) =>
      prev.includes(treatment.id)
        ? prev.filter((id) => id !== treatment.id)
        : [...prev, treatment.id]
    );
  };

  const handleBookTreatment = (treatment: Treatment) => {
    setSelectedTreatmentIds((prev) =>
      prev.includes(treatment.id) ? prev : [...prev, treatment.id]
    );
    setPage('booking');
    window.scrollTo({ top: 0, behavior: 'smooth' });
  };

  const handleBookingCreated = (_booking: Booking) => {
    void refreshCatalog();
  };

  // Dedicated full-screen Admin Dashboard view
  if (page === 'admin') {
    return (
      <AdminDashboard
        onExit={() => {
          setPage('home');
          if (window.location.hash === '#admin') {
            try {
              window.history.replaceState(null, '', window.location.pathname + window.location.search);
            } catch {
              // Ignore history errors on file:// standalone HTML
            }
          }
        }}
        onCatalogMutated={() => void refreshCatalog()}
      />
    );
  }

  return (
    <div className="min-h-screen flex flex-col bg-[#FFF0E3] text-[#4B2B1E]">
      {/* Subtle Referral Attribution Ribbon (only when ?ref=CODE active) */}
      {activeReferral?.valid && !dismissedRefBanner && (
        <div className="bg-[#4B2B1E] text-[#FFF0E3] px-4 py-2 text-xs flex items-center justify-center gap-3 relative">
          <Tag className="w-3.5 h-3.5 text-[#DDA878] shrink-0" aria-hidden="true" />
          <span className="truncate">
            Kode referral <strong className="font-mono text-[#DDA878]">{activeReferral.code}</strong>{' '}
            dari <strong>{activeReferral.promoterName}</strong> aktif (Diskon{' '}
            {formatRupiah(activeReferral.discountAmount || 0)}).
          </span>
          <button
            type="button"
            onClick={() => setPage('booking')}
            className="underline font-semibold text-[#DDA878] hover:text-white cursor-pointer shrink-0"
          >
            Pakai Sekarang
          </button>
          <button
            type="button"
            onClick={() => setDismissedRefBanner(true)}
            className="absolute right-3 text-[#FFF0E3]/70 hover:text-white cursor-pointer"
            aria-label="Tutup pemberitahuan referral"
          >
            <X className="w-3.5 h-3.5" />
          </button>
        </div>
      )}

      <Navbar
        currentPage={page}
        onNavigate={setPage}
        selectedCount={selectedTreatmentIds.length}
      />

      <main className="flex-1">
        {loading ? (
          <div className="py-28 flex flex-col items-center justify-center gap-3 text-[#765546]">
            <Loader2 className="w-6 h-6 animate-spin text-[#B6382B]" />
            <p className="font-serif text-xl">Menyiapkan pengalaman MADA TREATMENT...</p>
          </div>
        ) : loadError || !settings ? (
          <div className="max-w-lg mx-auto py-24 px-6 text-center space-y-4">
            <h1 className="font-serif text-3xl text-[#4B2B1E]">Terjadi Kendala Koneksi</h1>
            <p className="text-sm text-[#765546]">{loadError || 'Data katalog belum tersedia.'}</p>
            <button
              type="button"
              onClick={() => {
                setLoading(true);
                void refreshCatalog();
              }}
              className="px-6 py-2.5 text-xs font-semibold text-white bg-[#B6382B] rounded-full cursor-pointer"
            >
              Muat Ulang
            </button>
          </div>
        ) : (
          <>
            {page === 'home' && (
              <HomeView
                treatments={treatments}
                settings={settings}
                onNavigate={setPage}
                onSelectTreatmentToBook={handleBookTreatment}
                onOpenTreatmentDetail={setDetailTreatment}
              />
            )}
            {page === 'about' && <AboutView onNavigate={setPage} />}
            {page === 'treatments' && (
              <TreatmentsView
                treatments={treatments}
                selectedIds={selectedTreatmentIds}
                onToggleSelect={handleToggleSelectTreatment}
                onBookNow={handleBookTreatment}
                onOpenDetail={setDetailTreatment}
              />
            )}
            {page === 'promo' && (
              <PromoView
                treatments={treatments}
                onBookPromo={handleBookTreatment}
                onNavigate={setPage}
              />
            )}
            {page === 'homecare' && (
              <HomecareView settings={settings} onNavigate={setPage} />
            )}
            {page === 'booking' && (
              <BookingView
                treatments={treatments}
                settings={settings}
                selectedTreatmentIds={selectedTreatmentIds}
                onChangeSelectedTreatmentIds={setSelectedTreatmentIds}
                activeReferral={activeReferral}
                onChangeActiveReferral={setActiveReferral}
                onBookingCreated={handleBookingCreated}
              />
            )}
          </>
        )}
      </main>

      {settings && <Footer settings={settings} onNavigate={setPage} />}

      <TreatmentDetailModal
        treatment={detailTreatment}
        onClose={() => setDetailTreatment(null)}
        onBook={handleBookTreatment}
      />
    </div>
  );
}
