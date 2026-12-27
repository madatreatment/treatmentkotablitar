import { useEffect, useRef, useState } from 'react';
import {
  ArrowLeft,
  ArrowRight,
  Calendar,
  Check,
  CheckCircle2,
  Loader2,
  MessageCircle,
  Tag,
  X,
} from 'lucide-react';
import {
  Booking,
  DeliverySettings,
  Treatment,
  ValidatedReferral,
} from '../types';
import {
  fetchAvailability,
  submitBooking,
  validateReferralCode,
} from '../lib/api';
import {
  AVAILABLE_TIME_SLOTS,
  buildWhatsappUrl,
  formatDateId,
  formatRupiah,
  getTomorrowIso,
} from '../lib/format';

interface BookingViewProps {
  treatments: Treatment[];
  settings: DeliverySettings;
  selectedTreatmentIds: string[];
  onChangeSelectedTreatmentIds: (ids: string[]) => void;
  activeReferral: ValidatedReferral | null;
  onChangeActiveReferral: (ref: ValidatedReferral | null) => void;
  onBookingCreated: (booking: Booking) => void;
}

const STEP_LABELS = [
  { num: 1, label: 'Treatment' },
  { num: 2, label: 'Jadwal' },
  { num: 3, label: 'Data & Alamat' },
  { num: 4, label: 'Referral' },
  { num: 5, label: 'Rincian' },
  { num: 6, label: 'Konfirmasi' },
];

function buildBookingWaMessage(booking: Booking): string {
  return [
    `Halo MADA TREATMENT (Ngilma Fadqia), saya mengonfirmasi pesanan homecare:`,
    `ID Pesanan: ${booking.bookingCode}`,
    `Nama: ${booking.customerName}`,
    `No. WA: ${booking.customerWhatsapp}`,
    `Treatment: ${booking.items.map((i) => i.name).join(', ')}`,
    `Jadwal: ${formatDateId(booking.scheduleDate)} · ${booking.scheduleSlot} WIB`,
    `Alamat Lengkap: ${booking.address}`,
    booking.notes ? `Catatan: ${booking.notes}` : '',
    booking.referralCode
      ? `Referral: ${booking.referralCode} (${booking.promoterName})`
      : '',
    `Subtotal Treatment: ${formatRupiah(booking.treatmentSubtotal)}`,
    booking.discountAmount > 0
      ? `Diskon Referral: - ${formatRupiah(booking.discountAmount)}`
      : '',
    `Ongkir Kunjungan: Konfirmasi via WA sesuai alamat`,
    `Total Treatment: ${formatRupiah(booking.totalAmount)} (belum termasuk ongkir)`,
    `Mohon konfirmasi jadwal dan ongkirnya, terima kasih.`,
  ]
    .filter(Boolean)
    .join('\n');
}

export function BookingView({
  treatments,
  settings,
  selectedTreatmentIds,
  onChangeSelectedTreatmentIds,
  activeReferral,
  onChangeActiveReferral,
  onBookingCreated,
}: BookingViewProps) {
  const [step, setStep] = useState(1);
  const [scheduleDate, setScheduleDate] = useState(getTomorrowIso());
  const [scheduleSlot, setScheduleSlot] = useState('');
  const [takenSlots, setTakenSlots] = useState<string[]>([]);
  const [loadingSlots, setLoadingSlots] = useState(false);

  const [customerName, setCustomerName] = useState('');
  const [customerWhatsapp, setCustomerWhatsapp] = useState('');
  const [address, setAddress] = useState('');
  const [notes, setNotes] = useState('');

  const [referralInput, setReferralInput] = useState(activeReferral?.code || '');
  const [referralLoading, setReferralLoading] = useState(false);
  const [referralError, setReferralError] = useState<string | null>(null);

  const [submitting, setSubmitting] = useState(false);
  const [submitError, setSubmitError] = useState<string | null>(null);
  const [confirmedBooking, setConfirmedBooking] = useState<Booking | null>(null);
  const [waRedirectState, setWaRedirectState] = useState<'idle' | 'redirecting' | 'done'>('idle');
  const redirectTimerRef = useRef<number | null>(null);

  const ngilmaWhatsapp = '085649779534';

  useEffect(() => {
    return () => {
      if (redirectTimerRef.current !== null) {
        window.clearTimeout(redirectTimerRef.current);
      }
    };
  }, []);

  // Keep referral input synced when auto-read from ?ref=
  useEffect(() => {
    if (activeReferral?.valid && activeReferral.code) {
      setReferralInput(activeReferral.code);
    }
  }, [activeReferral]);

  // Fetch live slot availability when date changes
  useEffect(() => {
    if (!scheduleDate) return;
    let active = true;
    setLoadingSlots(true);
    fetchAvailability(scheduleDate)
      .then((res) => {
        if (!active) return;
        setTakenSlots(res.takenSlots || []);
        if (scheduleSlot && res.takenSlots?.includes(scheduleSlot)) {
          setScheduleSlot('');
        }
        setLoadingSlots(false);
      })
      .catch(() => {
        if (!active) return;
        setLoadingSlots(false);
      });
    return () => {
      active = false;
    };
  }, [scheduleDate, scheduleSlot]);

  const selectedTreatments = treatments.filter((t) => selectedTreatmentIds.includes(t.id));
  const treatmentSubtotal = selectedTreatments.reduce((sum, t) => sum + t.price, 0);
  const totalDuration = selectedTreatments.reduce((sum, t) => sum + t.durationMinutes, 0);

  const rawDiscount = activeReferral?.valid ? activeReferral.discountAmount || 0 : 0;
  const discountAmount = Math.min(rawDiscount, treatmentSubtotal);
  const totalAmount = Math.max(0, treatmentSubtotal - discountAmount);

  const toggleTreatment = (id: string) => {
    if (selectedTreatmentIds.includes(id)) {
      onChangeSelectedTreatmentIds(selectedTreatmentIds.filter((item) => item !== id));
    } else {
      onChangeSelectedTreatmentIds([...selectedTreatmentIds, id]);
    }
  };

  const handleApplyReferral = async () => {
    setReferralError(null);
    const cleaned = referralInput.trim().toUpperCase();
    if (!cleaned) {
      setReferralError('Masukkan kode referral terlebih dahulu.');
      return;
    }
    setReferralLoading(true);
    try {
      const res = await validateReferralCode(cleaned, true);
      if (res.valid) {
        onChangeActiveReferral(res);
        setReferralInput(res.code);
      } else {
        onChangeActiveReferral(null);
        setReferralError(res.reason || 'Kode referral tidak valid.');
      }
    } catch (err) {
      setReferralError(err instanceof Error ? err.message : 'Gagal memeriksa kode referral.');
    } finally {
      setReferralLoading(false);
    }
  };

  const handleRemoveReferral = () => {
    onChangeActiveReferral(null);
    setReferralInput('');
    setReferralError(null);
    try {
      window.sessionStorage.removeItem('mada_ref_code');
    } catch {
      // Ignore storage error
    }
  };

  const validateStep = (targetStep: number): string | null => {
    if (targetStep === 1 && selectedTreatments.length === 0) {
      return 'Pilih minimal satu layanan treatment terlebih dahulu.';
    }
    if (targetStep === 2 && (!scheduleDate || !scheduleSlot)) {
      return 'Pilih tanggal dan jam kunjungan yang tersedia.';
    }
    if (targetStep === 3) {
      if (customerName.trim().length < 2) return 'Nama lengkap wajib diisi.';
      if (customerWhatsapp.replace(/[^0-9]/g, '').length < 9) {
        return 'Nomor WhatsApp aktif wajib diisi dengan benar.';
      }
      if (address.trim().length < 5) return 'Alamat kunjungan lengkap wajib diisi.';
    }
    return null;
  };

  const handleNext = () => {
    const err = validateStep(step);
    if (err) {
      setSubmitError(err);
      return;
    }
    setSubmitError(null);
    setStep((prev) => Math.min(6, prev + 1));
    window.scrollTo({ top: 0, behavior: 'smooth' });
  };

  const handleBack = () => {
    setSubmitError(null);
    setStep((prev) => Math.max(1, prev - 1));
  };

  const handleConfirmBooking = async () => {
    if (address.trim().length < 5) {
      setSubmitError('Alamat kunjungan lengkap wajib diisi terlebih dahulu.');
      return;
    }
    setSubmitting(true);
    setSubmitError(null);
    try {
      const res = await submitBooking({
        treatmentIds: selectedTreatmentIds,
        scheduleDate,
        scheduleSlot,
        customerName: customerName.trim(),
        customerWhatsapp: customerWhatsapp.trim(),
        address: address.trim(),
        notes: notes.trim(),
        locationMode: 'manual',
        distanceMode: 'manual_address',
        customerLat: null,
        customerLng: null,
        distanceKm: 0,
        durationText: 'Konfirmasi via WA',
        referralCode: activeReferral?.valid ? activeReferral.code : undefined,
      });
      const waUrl = buildWhatsappUrl(
        ngilmaWhatsapp,
        buildBookingWaMessage(res.booking)
      );
      setConfirmedBooking(res.booking);
      setWaRedirectState('redirecting');
      onBookingCreated(res.booking);
      onChangeSelectedTreatmentIds([]);
      window.scrollTo({ top: 0, behavior: 'smooth' });

      if (redirectTimerRef.current !== null) {
        window.clearTimeout(redirectTimerRef.current);
      }
      redirectTimerRef.current = window.setTimeout(() => {
        redirectTimerRef.current = null;
        setWaRedirectState('done');
        let inIframe = false;
        try {
          inIframe = window.self !== window.top;
        } catch {
          inIframe = true;
        }
        if (inIframe) {
          const link = document.createElement('a');
          link.href = waUrl;
          link.target = '_blank';
          link.rel = 'noopener noreferrer';
          document.body.appendChild(link);
          link.click();
          document.body.removeChild(link);
        } else {
          window.location.assign(waUrl);
        }
      }, 450);
    } catch (err) {
      setSubmitError(err instanceof Error ? err.message : 'Gagal menyimpan booking.');
    } finally {
      setSubmitting(false);
    }
  };


  if (confirmedBooking) {
    const waText = buildBookingWaMessage(confirmedBooking);

    return (
      <div className="editorial-fade-in max-w-3xl mx-auto px-6 sm:px-8 py-16">
        <div className="bg-white rounded-3xl border border-[#D8B84E]/55 p-8 sm:p-12 space-y-8">
          <div className="text-center space-y-3">
            <CheckCircle2 className="w-12 h-12 text-[#4B2B1E] mx-auto stroke-[1.4]" aria-hidden="true" />
            <p className="text-xs font-medium tracking-[0.16em] uppercase text-[#B6382B]">
              Booking Tersimpan
            </p>
            <h1 className="font-serif text-4xl font-medium text-[#4B2B1E]">
              Terima Kasih, {confirmedBooking.customerName}
            </h1>
            <p className="text-sm text-[#765546]">
              ID Pesanan Unik:{' '}
              <span className="font-mono font-semibold text-[#4B2B1E]">
                {confirmedBooking.bookingCode}
              </span>
            </p>
            {waRedirectState === 'redirecting' && (
              <p className="inline-flex items-center justify-center gap-2 text-xs font-medium text-[#B6382B] pt-1">
                <Loader2 className="w-3.5 h-3.5 animate-spin" aria-hidden="true" />
                <span>Mengalihkan otomatis ke WhatsApp Ngilma Fadqia ({ngilmaWhatsapp})...</span>
              </p>
            )}
            {waRedirectState === 'done' && (
              <p className="text-xs text-[#765546] pt-1">
                Jika aplikasi WhatsApp belum terbuka otomatis, silakan tekan tombol{' '}
                <span className="font-semibold text-[#4B2B1E]">Kirim ke WA Ngilma Fadqia</span> di bawah.
              </p>
            )}
          </div>

          <div className="space-y-3 pt-6 border-t border-[#D8B84E]/40 text-sm">
            <div className="flex justify-between gap-4">
              <span className="text-[#765546]">Layanan</span>
              <span className="text-right font-medium text-[#4B2B1E]">
                {confirmedBooking.items.map((i) => i.name).join(', ')}
              </span>
            </div>
            <div className="flex justify-between gap-4">
              <span className="text-[#765546]">Jadwal Kunjungan</span>
              <span className="text-right text-[#4B2B1E]">
                {formatDateId(confirmedBooking.scheduleDate)} · {confirmedBooking.scheduleSlot} WIB
              </span>
            </div>
            <div className="flex justify-between gap-4">
              <span className="text-[#765546]">Alamat Lengkap</span>
              <span className="text-right text-[#4B2B1E] max-w-sm">
                {confirmedBooking.address}
              </span>
            </div>
            {confirmedBooking.referralCode && (
              <div className="flex justify-between gap-4">
                <span className="text-[#765546]">Referral</span>
                <span className="text-[#4B2B1E]">
                  <span className="font-mono font-semibold">{confirmedBooking.referralCode}</span>{' '}
                  ({confirmedBooking.promoterName})
                </span>
              </div>
            )}
          </div>

          <div className="space-y-2 pt-5 border-t border-[#D8B84E]/40 text-sm">
            <div className="flex justify-between">
              <span className="text-[#765546]">Harga Treatment</span>
              <span className="font-mono tabular-nums">{formatRupiah(confirmedBooking.treatmentSubtotal)}</span>
            </div>
            <div className="flex justify-between">
              <span className="text-[#765546]">Diskon Referral</span>
              <span className="font-mono tabular-nums text-[#B6382B]">
                - {formatRupiah(confirmedBooking.discountAmount)}
              </span>
            </div>
            <div className="flex justify-between">
              <span className="text-[#765546]">Ongkir Kunjungan</span>
              <span className="text-xs font-medium text-[#765546]">
                Konfirmasi via WA
              </span>
            </div>
            <div className="flex justify-between pt-3 border-t border-[#4B2B1E]/15 text-base font-semibold text-[#4B2B1E]">
              <span>Total Treatment</span>
              <span className="font-mono tabular-nums">{formatRupiah(confirmedBooking.totalAmount)}</span>
            </div>
          </div>

          <div className="space-y-3 pt-2">
            <a
              href={buildWhatsappUrl(ngilmaWhatsapp, waText)}
              target="_blank"
              rel="noopener noreferrer"
              className="w-full inline-flex items-center justify-center gap-2 py-3.5 px-6 text-sm font-semibold text-white bg-[#B6382B] hover:bg-[#962C21] rounded-full transition-colors"
            >
              <MessageCircle className="w-4 h-4 shrink-0" aria-hidden="true" />
              <span>Kirim ke WA Ngilma Fadqia ({ngilmaWhatsapp})</span>
            </a>
            <button
              type="button"
              onClick={() => {
                if (redirectTimerRef.current !== null) {
                  window.clearTimeout(redirectTimerRef.current);
                  redirectTimerRef.current = null;
                }
                setWaRedirectState('idle');
                setConfirmedBooking(null);
                setStep(1);
                setScheduleSlot('');
              }}
              className="w-full py-3.5 px-6 text-sm font-medium text-[#4B2B1E] border border-[#4B2B1E]/25 hover:border-[#4B2B1E] rounded-full transition-colors cursor-pointer"
            >
              Buat Booking Baru
            </button>
          </div>
        </div>
      </div>
    );
  }

  return (
    <div className="editorial-fade-in max-w-7xl mx-auto px-6 sm:px-8 py-12 lg:py-16">
      {/* Header */}
      <div className="max-w-2xl mb-10">
        <p className="text-xs font-medium tracking-[0.16em] uppercase text-[#765546]">
          Reservasi Online
        </p>
        <h1 className="mt-2 font-serif text-4xl sm:text-5xl font-medium text-[#4B2B1E]">
          Book Homecare
        </h1>
        <p className="mt-2 text-sm text-[#765546]">
          Ikuti 6 langkah singkat untuk memesan jadwal perawatan langsung ke rumah Anda.
        </p>
      </div>

      {/* Stepper Bar */}
      <div className="mb-10 overflow-x-auto pb-2">
        <ol className="flex items-center gap-2 min-w-max">
          {STEP_LABELS.map((s) => {
            const active = step === s.num;
            const done = step > s.num;
            return (
              <li key={s.num} className="flex items-center gap-2">
                <button
                  type="button"
                  onClick={() => {
                    if (s.num <= step) {
                      setStep(s.num);
                      setSubmitError(null);
                    }
                  }}
                  className={`inline-flex items-center gap-2 px-3.5 py-2 text-xs font-semibold rounded-full transition-colors whitespace-nowrap ${
                    active
                      ? 'bg-[#4B2B1E] text-[#FFF0E3] cursor-pointer'
                      : done
                      ? 'bg-[#F4E1D1] text-[#4B2B1E] cursor-pointer'
                      : 'text-[#765546] bg-white/60 cursor-default'
                  }`}
                >
                  <span className="font-mono">{done ? '✓' : s.num}</span>
                  <span>{s.label}</span>
                </button>
                {s.num < 6 && <span className="w-4 h-px bg-[#D8B84E]/50" aria-hidden="true" />}
              </li>
            );
          })}
        </ol>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 items-start">
        {/* Main Step Area */}
        <div className="lg:col-span-8 bg-white rounded-3xl border border-[#D8B84E]/45 p-6 sm:p-8 space-y-6">
          {/* STEP 1: TREATMENT */}
          {step === 1 && (
            <div className="space-y-5">
              <div>
                <h2 className="font-serif text-3xl font-medium text-[#4B2B1E]">
                  1. Pilih Treatment
                </h2>
                <p className="mt-1 text-sm text-[#765546]">
                  Anda dapat memilih satu layanan satuan, paket hemat, atau beberapa perawatan
                  sekaligus.
                </p>
              </div>
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3.5">
                {treatments.map((t) => {
                  const selected = selectedTreatmentIds.includes(t.id);
                  return (
                    <button
                      key={t.id}
                      type="button"
                      onClick={() => toggleTreatment(t.id)}
                      className={`text-left p-4 rounded-2xl border transition-colors cursor-pointer ${
                        selected
                          ? 'bg-[#FFF0E3] border-[#B6382B]'
                          : 'bg-[#FFF8F1] border-[#4B2B1E]/10 hover:border-[#DDA878]'
                      }`}
                    >
                      <div className="flex items-start justify-between gap-3">
                        <div className="min-w-0">
                          <p className="font-serif text-xl font-medium text-[#4B2B1E] truncate">
                            {t.name}
                          </p>
                          <p className="text-xs text-[#765546] mt-0.5">
                            {t.durationMinutes} menit
                          </p>
                        </div>
                        <span
                          className={`w-6 h-6 rounded-full border flex items-center justify-center shrink-0 mt-0.5 ${
                            selected
                              ? 'bg-[#B6382B] border-[#B6382B] text-white'
                              : 'border-[#4B2B1E]/25 bg-white'
                          }`}
                        >
                          {selected && <Check className="w-3.5 h-3.5" />}
                        </span>
                      </div>
                      <p className="mt-3 font-mono text-sm font-semibold text-[#4B2B1E] tabular-nums">
                        {formatRupiah(t.price)}
                      </p>
                    </button>
                  );
                })}
              </div>
            </div>
          )}

          {/* STEP 2: JADWAL */}
          {step === 2 && (
            <div className="space-y-6">
              <div>
                <h2 className="font-serif text-3xl font-medium text-[#4B2B1E]">
                  2. Pilih Jadwal Kunjungan
                </h2>
                <p className="mt-1 text-sm text-[#765546]">
                  Slot yang sudah dipesan otomatis dinonaktifkan agar tidak bentrok.
                </p>
              </div>

              <div className="space-y-2">
                <label
                  htmlFor="booking-date"
                  className="block text-xs font-semibold uppercase tracking-wider text-[#765546]"
                >
                  Tanggal Kunjungan
                </label>
                <div className="relative max-w-xs">
                  <Calendar className="w-4 h-4 text-[#765546] absolute left-3.5 top-3.5 pointer-events-none" />
                  <input
                    id="booking-date"
                    type="date"
                    min={new Date().toISOString().slice(0, 10)}
                    value={scheduleDate}
                    onChange={(e) => setScheduleDate(e.target.value)}
                    className="w-full pl-10 pr-4 py-3 text-sm bg-[#FFF8F1] border border-[#4B2B1E]/20 rounded-xl text-[#4B2B1E]"
                  />
                </div>
                <p className="text-xs text-[#765546]">{formatDateId(scheduleDate)}</p>
              </div>

              <div className="space-y-2.5">
                <p className="text-xs font-semibold uppercase tracking-wider text-[#765546]">
                  Pilih Jam Tersedia (WIB)
                </p>
                {loadingSlots ? (
                  <div className="flex items-center gap-2 text-xs text-[#765546] py-3">
                    <Loader2 className="w-4 h-4 animate-spin text-[#B6382B]" />
                    <span>Memeriksa ketersediaan jadwal...</span>
                  </div>
                ) : (
                  <div className="grid grid-cols-2 sm:grid-cols-5 gap-3">
                    {AVAILABLE_TIME_SLOTS.map((slot) => {
                      const taken = takenSlots.includes(slot);
                      const selected = scheduleSlot === slot;
                      return (
                        <button
                          key={slot}
                          type="button"
                          disabled={taken}
                          onClick={() => setScheduleSlot(slot)}
                          className={`py-3 px-3 rounded-xl border text-center transition-colors ${
                            taken
                              ? 'bg-[#F4E1D1]/50 text-[#9A7B6D] border-transparent line-through cursor-not-allowed'
                              : selected
                              ? 'bg-[#4B2B1E] text-[#FFF0E3] border-[#4B2B1E] font-semibold cursor-pointer'
                              : 'bg-[#FFF8F1] text-[#4B2B1E] border-[#4B2B1E]/15 hover:border-[#B6382B] cursor-pointer'
                          }`}
                        >
                          <span className="font-mono text-sm tabular-nums">{slot}</span>
                          <span className="block text-[10px] mt-0.5">
                            {taken ? 'Terisi' : 'Tersedia'}
                          </span>
                        </button>
                      );
                    })}
                  </div>
                )}
              </div>
            </div>
          )}

          {/* STEP 3: DATA PELANGGAN */}
          {step === 3 && (
            <div className="space-y-5">
              <div>
                <h2 className="font-serif text-3xl font-medium text-[#4B2B1E]">
                  3. Data Pelanggan &amp; Alamat Lengkap
                </h2>
                <p className="mt-1 text-sm text-[#765546]">
                  Tulis nama, nomor WhatsApp aktif, dan alamat rumah lengkap agar terapis mudah menemukan lokasi Anda.
                </p>
              </div>
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <div className="space-y-1.5">
                  <label htmlFor="cust-name" className="text-xs font-semibold text-[#4B2B1E]">
                    Nama Lengkap *
                  </label>
                  <input
                    id="cust-name"
                    type="text"
                    value={customerName}
                    onChange={(e) => setCustomerName(e.target.value)}
                    placeholder="Contoh: Nadia Rahma"
                    className="w-full px-4 py-3 text-sm bg-[#FFF8F1] border border-[#4B2B1E]/20 rounded-xl text-[#4B2B1E]"
                  />
                </div>
                <div className="space-y-1.5">
                  <label htmlFor="cust-wa" className="text-xs font-semibold text-[#4B2B1E]">
                    Nomor WhatsApp *
                  </label>
                  <input
                    id="cust-wa"
                    type="tel"
                    value={customerWhatsapp}
                    onChange={(e) => setCustomerWhatsapp(e.target.value)}
                    placeholder="08xxxxxxxxxx"
                    className="w-full px-4 py-3 text-sm bg-[#FFF8F1] border border-[#4B2B1E]/20 rounded-xl text-[#4B2B1E] font-mono"
                  />
                </div>
              </div>
              <div className="space-y-1.5">
                <label htmlFor="cust-address" className="text-xs font-semibold text-[#4B2B1E]">
                  Alamat Kunjungan Lengkap *
                </label>
                <textarea
                  id="cust-address"
                  rows={3}
                  value={address}
                  onChange={(e) => setAddress(e.target.value)}
                  placeholder="Nama jalan, nomor rumah, RT/RW, desa/kelurahan, dan patokan terdekat"
                  className="w-full px-4 py-3 text-sm bg-[#FFF8F1] border border-[#4B2B1E]/20 rounded-xl text-[#4B2B1E]"
                />
              </div>
              <div className="space-y-1.5">
                <label htmlFor="cust-notes" className="text-xs font-semibold text-[#4B2B1E]">
                  Catatan Tambahan (Opsional)
                </label>
                <input
                  id="cust-notes"
                  type="text"
                  value={notes}
                  onChange={(e) => setNotes(e.target.value)}
                  placeholder="Contoh: Kondisi kulit sensitif atau permintaan khusus"
                  className="w-full px-4 py-3 text-sm bg-[#FFF8F1] border border-[#4B2B1E]/20 rounded-xl text-[#4B2B1E]"
                />
              </div>
            </div>
          )}

          {/* STEP 4: REFERRAL */}
          {step === 4 && (
            <div className="space-y-6">
              <div>
                <h2 className="font-serif text-3xl font-medium text-[#4B2B1E]">
                  4. Have a Referral Code?
                </h2>
                <p className="mt-1 text-sm text-[#765546]">
                  Masukkan kode referral promotor atau gunakan kode yang terdeteksi otomatis dari
                  tautan undangan.
                </p>
              </div>

              {activeReferral?.valid ? (
                <div className="p-5 rounded-2xl bg-[#FFF0E3] border border-[#D8B84E] flex flex-wrap items-center justify-between gap-4">
                  <div className="flex items-start gap-3">
                    <Tag className="w-5 h-5 text-[#B6382B] shrink-0 mt-0.5" aria-hidden="true" />
                    <div>
                      <p className="text-sm font-semibold text-[#4B2B1E]">
                        Kode <span className="font-mono">{activeReferral.code}</span> aktif
                      </p>
                      <p className="text-xs text-[#765546] mt-0.5">
                        Promotor: <span className="font-medium text-[#4B2B1E]">{activeReferral.promoterName}</span> ·
                        Diskon {formatRupiah(activeReferral.discountAmount || 0)} pada{' '}
                        {settings.discountAppliesTo === 'subtotal'
                          ? 'total tagihan'
                          : 'harga treatment'}
                      </p>
                    </div>
                  </div>
                  <button
                    type="button"
                    onClick={handleRemoveReferral}
                    className="inline-flex items-center gap-1.5 px-4 py-2 text-xs font-semibold text-[#B6382B] border border-[#B6382B]/35 rounded-full hover:bg-white transition-colors cursor-pointer"
                  >
                    <X className="w-3.5 h-3.5" aria-hidden="true" />
                    <span>Remove Code</span>
                  </button>
                </div>
              ) : (
                <div className="space-y-3">
                  <div className="flex flex-col sm:flex-row gap-3">
                    <input
                      type="text"
                      value={referralInput}
                      onChange={(e) => setReferralInput(e.target.value.toUpperCase())}
                      placeholder="Contoh: ILZAM atau NGILMA"
                      className="flex-1 px-4 py-3 text-sm bg-[#FFF8F1] border border-[#4B2B1E]/20 rounded-xl text-[#4B2B1E] font-mono uppercase tracking-wider"
                    />
                    <button
                      type="button"
                      onClick={() => void handleApplyReferral()}
                      disabled={referralLoading}
                      className="px-6 py-3 text-xs font-semibold text-white bg-[#4B2B1E] hover:bg-[#3A2016] disabled:opacity-60 rounded-xl transition-colors cursor-pointer whitespace-nowrap"
                    >
                      {referralLoading ? 'Memeriksa...' : 'Apply Code'}
                    </button>
                  </div>
                  {referralError && (
                    <p className="text-xs text-[#B6382B] font-medium">{referralError}</p>
                  )}
                  <p className="text-xs text-[#765546]">
                    Langkah ini bersifat opsional—Anda dapat langsung melanjutkan bila tidak memiliki
                    kode.
                  </p>
                </div>
              )}
            </div>
          )}

          {/* STEP 5: RINCIAN BIAYA */}
          {step === 5 && (
            <div className="space-y-6">
              <div>
                <h2 className="font-serif text-3xl font-medium text-[#4B2B1E]">
                  5. Rincian Biaya
                </h2>
                <p className="mt-1 text-sm text-[#765546]">
                  Ongkir kunjungan akan diinformasikan sesuai alamat lengkap saat konfirmasi WhatsApp.
                </p>
              </div>

              <div className="divide-y divide-[#4B2B1E]/10 text-sm">
                {selectedTreatments.map((t) => (
                  <div key={t.id} className="py-3 flex justify-between gap-4">
                    <span className="text-[#4B2B1E]">
                      {t.name}{' '}
                      <span className="text-xs text-[#765546]">({t.durationMinutes} mnt)</span>
                    </span>
                    <span className="font-mono tabular-nums text-[#4B2B1E]">
                      {formatRupiah(t.price)}
                    </span>
                  </div>
                ))}
                <div className="py-3 flex justify-between">
                  <span className="font-medium text-[#4B2B1E]">Subtotal Treatment</span>
                  <span className="font-mono font-medium tabular-nums">
                    {formatRupiah(treatmentSubtotal)}
                  </span>
                </div>
                <div className="py-3 flex justify-between">
                  <span className="text-[#765546]">
                    Diskon Referral{' '}
                    {activeReferral?.valid ? `(${activeReferral.code})` : ''}
                  </span>
                  <span className="font-mono tabular-nums text-[#B6382B]">
                    - {formatRupiah(discountAmount)}
                  </span>
                </div>
                <div className="py-3 flex justify-between">
                  <span className="text-[#765546]">Ongkir Kunjungan</span>
                  <span className="text-xs font-medium text-[#765546]">
                    Konfirmasi via WA
                  </span>
                </div>
                <div className="py-4 flex justify-between text-lg font-semibold text-[#4B2B1E]">
                  <span>Total Treatment</span>
                  <span className="font-mono tabular-nums">{formatRupiah(totalAmount)}</span>
                </div>
              </div>
              <p className="text-xs text-[#765546]">
                Total di atas belum termasuk ongkir kunjungan (jika ada), yang akan dikonfirmasi sesuai
                alamat rumah Anda melalui WhatsApp.
              </p>
            </div>
          )}

          {/* STEP 6: KONFIRMASI */}
          {step === 6 && (
            <div className="space-y-6">
              <div>
                <h2 className="font-serif text-3xl font-medium text-[#4B2B1E]">
                  6. Konfirmasi Booking
                </h2>
                <p className="mt-1 text-sm text-[#765546]">
                  Periksa kembali seluruh informasi pesanan Anda sebelum mengirim.
                </p>
              </div>

              <div className="space-y-3 text-sm bg-[#FFF8F1] rounded-2xl p-5 border border-[#D8B84E]/40">
                <div className="flex justify-between gap-4">
                  <span className="text-[#765546]">Nama &amp; WA</span>
                  <span className="text-right font-medium text-[#4B2B1E]">
                    {customerName} · {customerWhatsapp}
                  </span>
                </div>
                <div className="flex justify-between gap-4">
                  <span className="text-[#765546]">Jadwal</span>
                  <span className="text-right text-[#4B2B1E]">
                    {formatDateId(scheduleDate)} · {scheduleSlot} WIB
                  </span>
                </div>
                <div className="flex justify-between gap-4">
                  <span className="text-[#765546]">Alamat Lengkap</span>
                  <span className="text-right text-[#4B2B1E] max-w-sm">{address}</span>
                </div>
                <div className="flex justify-between gap-4">
                  <span className="text-[#765546]">Treatment</span>
                  <span className="text-right text-[#4B2B1E]">
                    {selectedTreatments.map((t) => t.name).join(', ')}
                  </span>
                </div>
                <div className="flex justify-between gap-4">
                  <span className="text-[#765546]">Ongkir Kunjungan</span>
                  <span className="text-right text-xs font-medium text-[#765546]">
                    Konfirmasi via WA sesuai alamat
                  </span>
                </div>
                {activeReferral?.valid && (
                  <div className="flex justify-between gap-4">
                    <span className="text-[#765546]">Kode Referral</span>
                    <span className="text-right text-[#B6382B] font-medium">
                      {activeReferral.code} ({activeReferral.promoterName})
                    </span>
                  </div>
                )}
                <div className="flex justify-between gap-4 pt-3 border-t border-[#D8B84E]/40 text-base font-semibold text-[#4B2B1E]">
                  <span>Total Treatment</span>
                  <span className="font-mono tabular-nums">{formatRupiah(totalAmount)}</span>
                </div>
              </div>

              <div className="p-4 rounded-xl bg-[#FFF0E3] border border-[#D8B84E]/50 text-xs text-[#4B2B1E] flex items-start gap-2.5">
                <MessageCircle className="w-4 h-4 text-[#B6382B] shrink-0 mt-0.5" aria-hidden="true" />
                <span>
                  Setelah Anda menekan tombol konfirmasi, pesanan otomatis tersimpan dan langsung
                  mengarahkan ke WhatsApp <span className="font-semibold">Ngilma Fadqia ({ngilmaWhatsapp})</span>{' '}
                  dengan rincian pesanan siap kirim.
                </span>
              </div>
            </div>
          )}

          {submitError && (
            <p className="text-xs font-medium text-[#B6382B] bg-[#FDF2F0] px-4 py-3 rounded-xl border border-[#B6382B]/25">
              {submitError}
            </p>
          )}

          {/* Navigation Controls */}
          <div className="pt-5 border-t border-[#D8B84E]/35 flex items-center justify-between gap-4">
            <button
              type="button"
              onClick={handleBack}
              disabled={step === 1}
              className="inline-flex items-center gap-2 px-5 py-2.5 text-xs font-semibold text-[#4B2B1E] border border-[#4B2B1E]/20 hover:border-[#4B2B1E] disabled:opacity-35 rounded-full transition-colors cursor-pointer disabled:cursor-not-allowed"
            >
              <ArrowLeft className="w-4 h-4" aria-hidden="true" />
              <span>Kembali</span>
            </button>

            {step < 6 ? (
              <button
                type="button"
                onClick={handleNext}
                className="inline-flex items-center gap-2 px-6 py-3 text-xs font-semibold text-white bg-[#B6382B] hover:bg-[#962C21] rounded-full transition-colors cursor-pointer"
              >
                <span>Lanjutkan</span>
                <ArrowRight className="w-4 h-4" aria-hidden="true" />
              </button>
            ) : (
              <button
                type="button"
                onClick={() => void handleConfirmBooking()}
                disabled={submitting || address.trim().length < 5}
                className="inline-flex items-center gap-2 px-7 py-3 text-xs font-semibold text-white bg-[#B6382B] hover:bg-[#962C21] disabled:opacity-45 rounded-full transition-colors cursor-pointer disabled:cursor-not-allowed"
              >
                {submitting ? (
                  <Loader2 className="w-4 h-4 animate-spin" aria-hidden="true" />
                ) : (
                  <MessageCircle className="w-4 h-4" aria-hidden="true" />
                )}
                <span>{submitting ? 'Menyimpan...' : 'Konfirmasi & Kirim ke WA'}</span>
              </button>
            )}
          </div>
        </div>

        {/* Sticky Live Summary Sidebar */}
        <aside className="lg:col-span-4 lg:sticky lg:top-24 bg-[#FFF8F1] rounded-3xl border border-[#D8B84E]/45 p-6 space-y-5">
          <div className="pb-3 border-b border-[#D8B84E]/35">
            <h3 className="font-serif text-2xl font-medium text-[#4B2B1E]">Ringkasan Pesanan</h3>
            <p className="text-xs text-[#765546] mt-0.5">
              {selectedTreatments.length} layanan · {totalDuration} menit
            </p>
          </div>

          {selectedTreatments.length === 0 ? (
            <p className="text-xs text-[#765546] py-3">
              Belum ada treatment yang dipilih. Pilih minimal satu layanan pada langkah 1.
            </p>
          ) : (
            <ul className="space-y-2.5 text-sm">
              {selectedTreatments.map((t) => (
                <li key={t.id} className="flex justify-between gap-2">
                  <span className="text-[#4B2B1E] truncate">{t.name}</span>
                  <span className="font-mono text-xs tabular-nums text-[#4B2B1E] shrink-0">
                    {formatRupiah(t.price)}
                  </span>
                </li>
              ))}
            </ul>
          )}

          <div className="pt-4 border-t border-[#D8B84E]/35 space-y-2 text-xs">
            <div className="flex justify-between">
              <span className="text-[#765546]">Subtotal Treatment</span>
              <span className="font-mono tabular-nums">{formatRupiah(treatmentSubtotal)}</span>
            </div>
            {activeReferral?.valid && (
              <div className="flex justify-between text-[#B6382B]">
                <span>Diskon ({activeReferral.code})</span>
                <span className="font-mono tabular-nums">- {formatRupiah(discountAmount)}</span>
              </div>
            )}
            <div className="flex justify-between">
              <span className="text-[#765546]">Ongkir</span>
              <span className="text-[#765546]">Konfirmasi via WA</span>
            </div>
            <div className="flex justify-between pt-3 border-t border-[#4B2B1E]/15 text-sm font-semibold text-[#4B2B1E]">
              <span>Estimasi Treatment</span>
              <span className="font-mono tabular-nums">{formatRupiah(totalAmount)}</span>
            </div>
          </div>

          <p className="text-[11px] text-[#765546] leading-relaxed">
            Pembayaran diselesaikan setelah konfirmasi jadwal melalui WhatsApp resmi MADA TREATMENT.
          </p>
        </aside>
      </div>
    </div>
  );
}
