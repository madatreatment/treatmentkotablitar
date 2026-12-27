import { useState } from 'react';
import { Check, Clock } from 'lucide-react';
import { Treatment, TreatmentCategory } from '../types';
import { formatRupiah } from '../lib/format';
import { SafeImage } from './SafeImage';

interface TreatmentsViewProps {
  treatments: Treatment[];
  selectedIds: string[];
  onToggleSelect: (treatment: Treatment) => void;
  onBookNow: (treatment: Treatment) => void;
  onOpenDetail: (treatment: Treatment) => void;
}

type FilterKey = 'all' | TreatmentCategory;

const FILTERS: Array<{ id: FilterKey; label: string }> = [
  { id: 'all', label: 'Semua Layanan' },
  { id: 'single', label: 'Satuan' },
  { id: 'package', label: 'Paket' },
  { id: 'promo', label: 'Promo' },
];

export function TreatmentsView({
  treatments,
  selectedIds,
  onToggleSelect,
  onBookNow,
  onOpenDetail,
}: TreatmentsViewProps) {
  const [filter, setFilter] = useState<FilterKey>('all');

  const eligibleTreatments = treatments.filter((t) => t.price >= 50000);
  const visible =
    filter === 'all' ? eligibleTreatments : eligibleTreatments.filter((t) => t.category === filter);

  return (
    <div className="editorial-fade-in max-w-7xl mx-auto px-6 sm:px-8 py-14 lg:py-20">
      <div className="flex flex-col lg:flex-row lg:items-end justify-between gap-8 pb-10 border-b border-[#D8B84E]/40">
        <div className="max-w-2xl">
          <p className="text-xs font-medium tracking-[0.16em] uppercase text-[#765546]">
            Katalog Layanan
          </p>
          <h1 className="mt-2 font-serif text-4xl sm:text-5xl font-medium text-[#4B2B1E]">
            Pilihan Perawatan Wajah, Relaksasi &amp; Nail Art
          </h1>
          <p className="mt-3 text-sm sm:text-base text-[#4B2B1E]/75 leading-relaxed">
            Seluruh layanan dan paket tersedia mulai Rp50.000 ke atas; promo unggulan di Beranda
            khusus pilihan Rp75.000 ke atas.
          </p>
        </div>

        {/* Interactive segmented filter tabs */}
        <div
          className="inline-flex flex-wrap items-center gap-1 p-1 bg-[#F4E1D1] rounded-full self-start"
          role="tablist"
          aria-label="Filter kategori layanan"
        >
          {FILTERS.map((f) => {
            const active = filter === f.id;
            return (
              <button
                key={f.id}
                type="button"
                role="tab"
                aria-selected={active}
                onClick={() => setFilter(f.id)}
                className={`px-4 py-2 text-xs font-semibold rounded-full transition-colors cursor-pointer whitespace-nowrap ${
                  active
                    ? 'bg-[#4B2B1E] text-[#FFF0E3]'
                    : 'text-[#4B2B1E]/75 hover:text-[#4B2B1E]'
                }`}
              >
                {f.label}
              </button>
            );
          })}
        </div>
      </div>

      {visible.length === 0 ? (
        <div className="py-20 text-center">
          <p className="font-serif text-2xl text-[#4B2B1E]">Belum ada layanan pada kategori ini.</p>
          <button
            type="button"
            onClick={() => setFilter('all')}
            className="mt-4 text-sm font-semibold text-[#B6382B] cursor-pointer"
          >
            Tampilkan semua layanan
          </button>
        </div>
      ) : (
        <div className="mt-12 grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-8">
          {visible.map((item) => {
            const isSelected = selectedIds.includes(item.id);
            return (
              <article
                key={item.id}
                className={`flex flex-col bg-white rounded-2xl overflow-hidden border transition-all duration-200 ${
                  isSelected ? 'border-[#B6382B]' : 'border-[#4B2B1E]/10 hover:border-[#DDA878]'
                }`}
              >
                <div className="aspect-[4/3] overflow-hidden bg-[#F4E1D1]">
                  <SafeImage
                    src={item.imageUrl}
                    alt={item.name}
                    className="w-full h-full object-cover transition-transform duration-500 hover:scale-[1.03]"
                    fallbackLabel={item.name}
                  />
                </div>

                <div className="flex flex-col flex-1 p-6">
                  <div className="flex flex-wrap items-center gap-2 text-xs text-[#765546]">
                    <span className="inline-flex items-center gap-1">
                      <Clock className="w-3.5 h-3.5" aria-hidden="true" />
                      {item.durationMinutes} menit
                    </span>
                    <span aria-hidden="true">·</span>
                    <span>
                      {item.category === 'promo'
                        ? 'Promo'
                        : item.category === 'package'
                        ? 'Paket'
                        : 'Satuan'}
                    </span>
                  </div>

                  <h2 className="mt-2 font-serif text-2xl font-medium text-[#4B2B1E]">
                    {item.name}
                  </h2>

                  {item.promoLabel && (
                    <p className="mt-1 text-xs font-medium text-[#B6382B]">{item.promoLabel}</p>
                  )}

                  <p className="mt-2.5 text-sm text-[#4B2B1E]/75 leading-relaxed flex-1">
                    {item.shortDesc}
                  </p>

                  {item.includes && item.includes.length > 0 && (
                    <p className="mt-3 text-xs text-[#765546] leading-relaxed">
                      Termasuk: {item.includes.slice(0, 4).join(', ')}
                      {item.includes.length > 4 ? ` +${item.includes.length - 4} lainnya` : ''}
                    </p>
                  )}

                  <div className="mt-6 pt-4 border-t border-[#D8B84E]/35 flex items-baseline justify-between gap-2">
                    <div>
                      {item.originalPrice && (
                        <span className="mr-2 text-xs line-through text-[#765546] font-mono tabular-nums">
                          {formatRupiah(item.originalPrice)}
                        </span>
                      )}
                      <span className="font-mono text-lg font-medium text-[#4B2B1E] tabular-nums">
                        {formatRupiah(item.price)}
                      </span>
                    </div>
                    <button
                      type="button"
                      onClick={() => onOpenDetail(item)}
                      className="text-xs font-medium text-[#765546] hover:text-[#4B2B1E] underline underline-offset-4 cursor-pointer"
                    >
                      Lihat detail
                    </button>
                  </div>

                  <div className="mt-4 grid grid-cols-2 gap-2.5">
                    <button
                      type="button"
                      onClick={() => onToggleSelect(item)}
                      className={`inline-flex items-center justify-center gap-1.5 py-2.5 px-3 text-xs font-semibold rounded-full border transition-colors cursor-pointer whitespace-nowrap ${
                        isSelected
                          ? 'bg-[#4B2B1E] text-[#FFF0E3] border-[#4B2B1E]'
                          : 'text-[#4B2B1E] border-[#4B2B1E]/25 hover:border-[#4B2B1E]'
                      }`}
                    >
                      {isSelected && <Check className="w-3.5 h-3.5" aria-hidden="true" />}
                      <span>{isSelected ? 'Dipilih' : 'Tambah'}</span>
                    </button>
                    <button
                      type="button"
                      onClick={() => onBookNow(item)}
                      className="py-2.5 px-3 text-xs font-semibold text-white bg-[#B6382B] hover:bg-[#962C21] rounded-full transition-colors cursor-pointer whitespace-nowrap"
                    >
                      Booking
                    </button>
                  </div>
                </div>
              </article>
            );
          })}
        </div>
      )}
    </div>
  );
}
