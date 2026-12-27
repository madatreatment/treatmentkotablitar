import { ArrowRight, Tag } from 'lucide-react';
import { PageId, Treatment } from '../types';
import { formatRupiah } from '../lib/format';
import { SafeImage } from './SafeImage';

interface PromoViewProps {
  treatments: Treatment[];
  onBookPromo: (treatment: Treatment) => void;
  onNavigate: (page: PageId) => void;
}

export function PromoView({ treatments, onBookPromo, onNavigate }: PromoViewProps) {
  const promos = treatments.filter(
    (t) => t.isActive && t.price >= 75000 && (t.isPromo || t.category === 'promo' || t.category === 'package')
  );

  return (
    <div className="editorial-fade-in max-w-7xl mx-auto px-6 sm:px-8 py-14 lg:py-20 space-y-16">
      <div className="max-w-2xl">
        <p className="text-xs font-medium tracking-[0.16em] uppercase text-[#B6382B]">
          Promo &amp; Paket Terbatas
        </p>
        <h1 className="mt-2 font-serif text-4xl sm:text-5xl font-medium text-[#4B2B1E]">
          Penawaran Spesial MADA TREATMENT
        </h1>
        <p className="mt-3 text-base text-[#4B2B1E]/75 leading-relaxed">
          Menampilkan promo dan paket pilihan mulai Rp75.000 ke atas. Seluruh promo, foto, dan
          harga dapat diunggah atau diubah langsung melalui Admin Dashboard.
        </p>
      </div>

      {promos.length === 0 ? (
        <div className="bg-white rounded-2xl p-12 text-center border border-[#D8B84E]/40">
          <p className="font-serif text-2xl text-[#4B2B1E]">Belum ada promo aktif saat ini.</p>
          <button
            type="button"
            onClick={() => onNavigate('treatments')}
            className="mt-4 px-6 py-2.5 text-xs font-semibold text-white bg-[#B6382B] rounded-full cursor-pointer"
          >
            Lihat Katalog Layanan
          </button>
        </div>
      ) : (
        <div className="space-y-8">
          {promos.map((promo, index) => (
            <article
              key={promo.id}
              className={`grid grid-cols-1 lg:grid-cols-12 rounded-3xl overflow-hidden border ${
                index === 0
                  ? 'bg-[#4B2B1E] text-[#FFF0E3] border-[#4B2B1E]'
                  : 'bg-white text-[#4B2B1E] border-[#D8B84E]/45'
              }`}
            >
              <div className="lg:col-span-5 aspect-[4/3] lg:aspect-auto bg-[#F4E1D1]">
                <SafeImage
                  src={promo.imageUrl}
                  alt={promo.name}
                  className="w-full h-full object-cover"
                  fallbackLabel={promo.name}
                />
              </div>
              <div className="lg:col-span-7 p-8 sm:p-10 flex flex-col justify-between gap-6">
                <div>
                  <div
                    className={`flex items-center gap-2 text-xs ${
                      index === 0 ? 'text-[#DDA878]' : 'text-[#B6382B]'
                    }`}
                  >
                    <Tag className="w-3.5 h-3.5" aria-hidden="true" />
                    <span>{promo.promoLabel || 'Promo Paket'}</span>
                    <span aria-hidden="true">·</span>
                    <span>{promo.durationMinutes} menit</span>
                  </div>
                  <h2 className="mt-3 font-serif text-3xl sm:text-4xl font-medium">
                    {promo.name}
                  </h2>
                  <p
                    className={`mt-3 text-sm leading-relaxed ${
                      index === 0 ? 'text-[#FFF0E3]/80' : 'text-[#4B2B1E]/75'
                    }`}
                  >
                    {promo.description}
                  </p>
                  {promo.includes && promo.includes.length > 0 && (
                    <div className="mt-5">
                      <p
                        className={`text-xs font-semibold uppercase tracking-wider mb-2 ${
                          index === 0 ? 'text-[#DDA878]' : 'text-[#765546]'
                        }`}
                      >
                        Termasuk dalam paket:
                      </p>
                      <ul className="grid grid-cols-1 sm:grid-cols-2 gap-y-1.5 gap-x-4 text-sm">
                        {promo.includes.map((inc) => (
                          <li key={inc} className="flex items-center gap-2">
                            <span
                              className={`w-1.5 h-1.5 rounded-full shrink-0 ${
                                index === 0 ? 'bg-[#D8B84E]' : 'bg-[#B6382B]'
                              }`}
                            />
                            <span>{inc}</span>
                          </li>
                        ))}
                      </ul>
                    </div>
                  )}
                </div>

                <div
                  className={`pt-6 border-t flex flex-wrap items-center justify-between gap-4 ${
                    index === 0 ? 'border-[#D8B84E]/30' : 'border-[#D8B84E]/40'
                  }`}
                >
                  <div>
                    {promo.originalPrice && (
                      <span
                        className={`block text-xs line-through font-mono tabular-nums ${
                          index === 0 ? 'text-[#FFF0E3]/55' : 'text-[#765546]'
                        }`}
                      >
                        {formatRupiah(promo.originalPrice)}
                      </span>
                    )}
                    <span
                      className={`font-mono text-2xl sm:text-3xl font-medium tabular-nums ${
                        index === 0 ? 'text-[#DDA878]' : 'text-[#4B2B1E]'
                      }`}
                    >
                      {formatRupiah(promo.price)}
                    </span>
                  </div>
                  <button
                    type="button"
                    onClick={() => onBookPromo(promo)}
                    className={`inline-flex items-center gap-2 px-7 py-3 text-xs font-semibold rounded-full transition-colors cursor-pointer whitespace-nowrap ${
                      index === 0
                        ? 'bg-[#FFF0E3] text-[#4B2B1E] hover:bg-white'
                        : 'bg-[#B6382B] text-white hover:bg-[#962C21]'
                    }`}
                  >
                    <span>Pesan Sekarang</span>
                    <ArrowRight className="w-4 h-4" aria-hidden="true" />
                  </button>
                </div>
              </div>
            </article>
          ))}
        </div>
      )}

      {/* Referral Callout */}
      <section className="rounded-3xl bg-[#F8EAE0] p-8 sm:p-10 border border-[#D8B84E]/45 flex flex-col md:flex-row items-start md:items-center justify-between gap-6">
        <div className="max-w-xl">
          <p className="text-xs font-medium tracking-[0.16em] uppercase text-[#765546]">
            Program Referral
          </p>
          <h2 className="mt-2 font-serif text-3xl font-medium text-[#4B2B1E]">
            Have a Referral Code?
          </h2>
          <p className="mt-2 text-sm text-[#4B2B1E]/75 leading-relaxed">
            Masukkan kode dari promotor resmi seperti <span className="font-mono font-semibold">ILZAM</span>{' '}
            atau <span className="font-mono font-semibold">NGILMA</span> saat melakukan booking
            untuk mendapatkan potongan biaya treatment.
          </p>
        </div>
        <button
          type="button"
          onClick={() => onNavigate('booking')}
          className="px-7 py-3.5 text-sm font-semibold text-white bg-[#4B2B1E] hover:bg-[#3A2016] rounded-full transition-colors cursor-pointer whitespace-nowrap shrink-0"
        >
          Gunakan di Booking
        </button>
      </section>
    </div>
  );
}
