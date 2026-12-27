import { useEffect } from 'react';
import { Clock, X } from 'lucide-react';
import { Treatment } from '../types';
import { formatRupiah } from '../lib/format';
import { SafeImage } from './SafeImage';

interface TreatmentDetailModalProps {
  treatment: Treatment | null;
  onClose: () => void;
  onBook: (treatment: Treatment) => void;
}

export function TreatmentDetailModal({
  treatment,
  onClose,
  onBook,
}: TreatmentDetailModalProps) {
  useEffect(() => {
    if (!treatment) return;
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onClose();
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [treatment, onClose]);

  if (!treatment) return null;

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center p-4 sm:p-6 bg-[#2A1710]/60 backdrop-blur-sm editorial-fade-in"
      role="dialog"
      aria-modal="true"
      aria-labelledby="treatment-modal-title"
      onClick={onClose}
    >
      <div
        className="w-full max-w-2xl max-h-[90vh] overflow-y-auto bg-[#FFF8F1] rounded-3xl border border-[#D8B84E]/45 shadow-2xl"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="relative aspect-[16/10] bg-[#F4E1D1] overflow-hidden">
          <SafeImage
            src={treatment.imageUrl}
            alt={treatment.name}
            className="w-full h-full object-cover"
            fallbackLabel={treatment.name}
          />
          <button
            type="button"
            onClick={onClose}
            className="absolute top-4 right-4 w-10 h-10 rounded-full bg-[#FFF8F1]/90 hover:bg-white text-[#4B2B1E] flex items-center justify-center transition-colors cursor-pointer"
            aria-label="Tutup detail layanan"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        <div className="p-6 sm:p-8 space-y-6">
          <div>
            <div className="flex flex-wrap items-center gap-2 text-xs text-[#765546]">
              <span className="inline-flex items-center gap-1">
                <Clock className="w-3.5 h-3.5" aria-hidden="true" />
                {treatment.durationMinutes} menit
              </span>
              {treatment.promoLabel && (
                <>
                  <span aria-hidden="true">·</span>
                  <span className="text-[#B6382B] font-medium">{treatment.promoLabel}</span>
                </>
              )}
            </div>
            <h2
              id="treatment-modal-title"
              className="mt-2 font-serif text-3xl sm:text-4xl font-medium text-[#4B2B1E]"
            >
              {treatment.name}
            </h2>
            <p className="mt-3 text-sm sm:text-[15px] leading-relaxed text-[#4B2B1E]/80">
              {treatment.description}
            </p>
          </div>

          {treatment.includes && treatment.includes.length > 0 && (
            <div className="pt-4 border-t border-[#D8B84E]/35">
              <h3 className="font-sans text-xs font-semibold uppercase tracking-wider text-[#765546] mb-3">
                Rangkaian Termasuk
              </h3>
              <ul className="grid grid-cols-1 sm:grid-cols-2 gap-2 text-sm text-[#4B2B1E]">
                {treatment.includes.map((inc) => (
                  <li key={inc} className="flex items-center gap-2">
                    <span className="w-1.5 h-1.5 rounded-full bg-[#B6382B] shrink-0" />
                    <span>{inc}</span>
                  </li>
                ))}
              </ul>
            </div>
          )}

          {treatment.benefits.length > 0 && (
            <div className="pt-4 border-t border-[#D8B84E]/35">
              <h3 className="font-sans text-xs font-semibold uppercase tracking-wider text-[#765546] mb-3">
                Manfaat Perawatan &amp; Relaksasi
              </h3>
              <ul className="space-y-1.5 text-sm text-[#4B2B1E]/85">
                {treatment.benefits.map((b) => (
                  <li key={b} className="flex items-start gap-2.5">
                    <span className="w-1.5 h-1.5 rounded-full bg-[#D8B84E] shrink-0 mt-2" />
                    <span>{b}</span>
                  </li>
                ))}
              </ul>
              <p className="mt-3 text-[11px] text-[#765546]">
                Catatan: Hasil setiap individu dapat berbeda. Layanan ini merupakan perawatan
                kecantikan &amp; relaksasi non-medis.
              </p>
            </div>
          )}

          <div className="pt-5 border-t border-[#D8B84E]/40 flex flex-wrap items-center justify-between gap-4">
            <div>
              {treatment.originalPrice && (
                <span className="block text-xs line-through text-[#765546] font-mono tabular-nums">
                  {formatRupiah(treatment.originalPrice)}
                </span>
              )}
              <span className="font-mono text-2xl font-medium text-[#4B2B1E] tabular-nums">
                {formatRupiah(treatment.price)}
              </span>
            </div>
            <div className="flex items-center gap-3">
              <button
                type="button"
                onClick={onClose}
                className="px-5 py-2.5 text-xs font-medium text-[#4B2B1E] border border-[#4B2B1E]/25 rounded-full cursor-pointer"
              >
                Tutup
              </button>
              <button
                type="button"
                onClick={() => {
                  onBook(treatment);
                  onClose();
                }}
                className="px-6 py-2.5 text-xs font-semibold text-white bg-[#B6382B] hover:bg-[#962C21] rounded-full transition-colors cursor-pointer"
              >
                Booking Layanan Ini
              </button>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
