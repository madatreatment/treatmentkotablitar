import { ArrowRight, Clock, Home, MapPin, Shield } from 'lucide-react';
import { DeliverySettings, PageId, Treatment } from '../types';
import { formatRupiah, HERO_IMAGE_URL, NAIL_ART_GALLERY } from '../lib/format';
import { SafeImage } from './SafeImage';

interface HomeViewProps {
  treatments: Treatment[];
  settings: DeliverySettings;
  onNavigate: (page: PageId) => void;
  onSelectTreatmentToBook: (treatment: Treatment) => void;
  onOpenTreatmentDetail: (treatment: Treatment) => void;
}

const GALLERY_ITEMS = [
  {
    src: '/src/assets/images/treatment_totok_wajah_1798099509210.jpg',
    title: 'Totok Wajah Relaksasi',
    meta: 'Facial Acupressure',
  },
  {
    src: '/src/assets/images/treatment_masker_spirulina_1798099508151.jpg',
    title: 'Masker Spirulina Alami',
    meta: 'Botanical Mask Care',
  },
  {
    src: '/src/assets/images/treatment_cleansing_peeling_1798099509556.jpg',
    title: 'Double Cleansing & Peeling',
    meta: 'Gentle Skin Prep',
  },
  {
    src: '/src/assets/images/treatment_massage_kepala_1798099511496.jpg',
    title: 'Suasana Homecare Tenang',
    meta: 'Scalp & Relaxation Setup',
  },
];

const TESTIMONIALS = [
  {
    id: 'test-1',
    name: 'Alya N.',
    area: 'Nglegok',
    service: 'Paket Treatment V Shape',
    quote:
      'Sangat nyaman karena terapis datang tepat waktu ke rumah dan rangkaian perawatannya terasa menenangkan.',
  },
  {
    id: 'test-2',
    name: 'Dina R.',
    area: 'Talun',
    service: 'Paket Treatment & Massage Kepala',
    quote:
      'Suka sekali karena proses bookingnya cepat lewat HP, plus tambahan massage kepala membuat lebih rileks.',
  },
  {
    id: 'test-3',
    name: 'Sinta W.',
    area: 'Garum',
    service: 'V Shape & Totok Wajah',
    quote:
      'Proses pemesanan mudah lewat HP dan kode referral dari teman langsung memotong biaya perawatan.',
  },
];

export function HomeView({
  treatments,
  settings,
  onNavigate,
  onSelectTreatmentToBook,
  onOpenTreatmentDetail,
}: HomeViewProps) {
  const HERO_PRIORITY_SLUGS = [
    'paket-v-shape',
    'paket-massage-kepala',
    'paket-treatment-nail-art',
  ];
  const HERO_SHORT_DESC: Record<string, string> = {
    'paket-v-shape': 'Paket V Shape',
    'paket-massage-kepala': 'Paket Massage Kepala',
    'paket-treatment-nail-art': 'Paket Treatment & Nail Art',
  };

  const eligibleTreatments = treatments.filter((t) => t.isActive && t.price >= 50000);
  const homePromos = treatments
    .filter((t) => t.isActive && t.price >= 75000 && t.featured)
    .sort((a, b) => {
      const ia = HERO_PRIORITY_SLUGS.indexOf(a.slug);
      const ib = HERO_PRIORITY_SLUGS.indexOf(b.slug);
      if (ia >= 0 && ib >= 0) return ia - ib;
      if (ia >= 0) return -1;
      if (ib >= 0) return 1;
      return a.sortOrder - b.sortOrder;
    });
  const heroPromos = homePromos.slice(0, 2);
  const gridPromos = homePromos.slice(2);
  const heroStripItems = homePromos.slice(0, 3);

  return (
    <div className="editorial-fade-in">
      {/* HERO SECTION — Balanced 2-Column Editorial Split */}
      <section className="max-w-7xl mx-auto px-6 sm:px-8 pt-10 pb-14 lg:pt-14 lg:pb-16">
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-10 lg:gap-12 items-stretch">
          <div className="lg:col-span-6 flex flex-col justify-center space-y-7 py-2">
            <p className="text-xs font-medium tracking-[0.16em] uppercase text-[#765546]">
              Beauty Treatment · Homecare Service
            </p>
            <h1 className="font-serif text-[clamp(2.75rem,5vw,4.5rem)] leading-[1.03] font-medium text-[#4B2B1E] tracking-[-0.015em]">
              Your Beauty, <br />
              <span className="italic text-[#B6382B]">Our Care</span>
            </h1>
            <p className="text-[16px] leading-[1.7] text-[#4B2B1E]/80 max-w-lg">
              Perawatan wajah dan relaksasi alami dengan sentuhan lembut yang dapat Anda nikmati
              langsung di kenyamanan rumah. Melayani reservasi area Blitar dan sekitarnya.
            </p>

            <div className="flex flex-wrap items-center gap-4 pt-2">
              <button
                type="button"
                onClick={() => onNavigate('booking')}
                className="inline-flex items-center gap-2.5 px-7 py-3.5 text-sm font-semibold text-white bg-[#B6382B] hover:bg-[#962C21] rounded-full transition-colors cursor-pointer whitespace-nowrap"
              >
                <span>Book Homecare</span>
                <ArrowRight className="w-4 h-4" aria-hidden="true" />
              </button>
              <button
                type="button"
                onClick={() => onNavigate('treatments')}
                className="inline-flex items-center gap-2 px-6 py-3.5 text-sm font-medium text-[#4B2B1E] border border-[#4B2B1E]/25 hover:border-[#4B2B1E] rounded-full transition-colors cursor-pointer whitespace-nowrap"
              >
                <span>Explore Treatment</span>
              </button>
            </div>

            <div className="pt-4 border-t border-[#D8B84E]/40 space-y-2.5">
              {heroStripItems.length > 0 ? (
                heroStripItems.map((item) => (
                  <button
                    key={item.id}
                    type="button"
                    onClick={() => onSelectTreatmentToBook(item)}
                    className="w-full text-left flex flex-wrap items-baseline gap-x-2 gap-y-0.5 text-[13px] leading-snug text-[#4B2B1E]/85 hover:text-[#B6382B] transition-colors cursor-pointer group"
                  >
                    <span
                      className="w-1.5 h-1.5 rounded-full bg-[#B6382B] shrink-0 self-center"
                      aria-hidden="true"
                    />
                    {item.originalPrice && (
                      <span className="font-mono text-xs line-through decoration-[#B6382B]/70 text-[#765546] tabular-nums">
                        {formatRupiah(item.originalPrice)}
                      </span>
                    )}
                    <span className="font-mono font-semibold text-[#B6382B] tabular-nums">
                      {formatRupiah(item.price)}
                    </span>
                    <span className="text-[#765546] group-hover:text-[#4B2B1E]">
                      {HERO_SHORT_DESC[item.slug] || item.name}
                    </span>
                  </button>
                ))
              ) : (
                <p className="text-xs text-[#765546]">Promo pilihan mulai Rp75.000</p>
              )}
            </div>
          </div>

          <div className="lg:col-span-6 relative min-h-[340px] lg:min-h-[520px]">
            <div className="w-full h-full rounded-[28px] overflow-hidden bg-[#F4E1D1] shadow-[0_24px_60px_-28px_rgba(75,43,30,0.35)]">
              <SafeImage
                src={HERO_IMAGE_URL}
                alt="Meja persiapan perawatan wajah alami MADA TREATMENT dengan mangkuk masker keramik dan handuk hangat"
                className="w-full h-full object-cover object-[76%_center]"
                fallbackLabel="MADA TREATMENT"
              />
            </div>
          </div>
        </div>

        {/* Full-width 4-column editorial highlight row */}
        <div className="mt-14 pt-8 border-t border-[#D8B84E]/40 grid grid-cols-2 lg:grid-cols-4 gap-8">
          <div>
            <p className="font-mono text-2xl font-medium text-[#4B2B1E] tabular-nums">
              {eligibleTreatments.length}
            </p>
            <p className="mt-1 text-sm text-[#765546]">Layanan &amp; paket tersedia</p>
          </div>
          <div>
            <p className="font-mono text-2xl font-medium text-[#4B2B1E] tabular-nums">75K</p>
            <p className="mt-1 text-sm text-[#765546]">Mulai promo preview beranda</p>
          </div>
          <div>
            <p className="font-mono text-2xl font-medium text-[#4B2B1E] tabular-nums">0–10 km</p>
            <p className="mt-1 text-sm text-[#765546]">Jangkauan {settings.serviceAreas[0] || 'Blitar'}</p>
          </div>
          <div>
            <p className="font-mono text-2xl font-medium text-[#4B2B1E] tabular-nums">100%</p>
            <p className="mt-1 text-sm text-[#765546]">Transparansi ongkir &amp; referral</p>
          </div>
        </div>
      </section>

      {/* PROMO & PREVIEW BERANDA — Strictly Rp75.000+ & Admin-Featured */}
      <section className="bg-white py-20 lg:py-24">
        <div className="max-w-7xl mx-auto px-6 sm:px-8">
          <div className="flex flex-col md:flex-row md:items-end justify-between gap-6 mb-12">
            <div className="max-w-xl">
              <p className="text-xs font-medium tracking-[0.16em] uppercase text-[#B6382B]">
                Promo &amp; Paket Unggulan
              </p>
              <h2 className="mt-2 font-serif text-3xl sm:text-4xl font-medium text-[#4B2B1E]">
                Pilihan Paket Mulai Rp75.000 untuk Homecare
              </h2>
            </div>
            <button
              type="button"
              onClick={() => onNavigate('treatments')}
              className="inline-flex items-center gap-2 text-sm font-semibold text-[#B6382B] hover:text-[#962C21] cursor-pointer whitespace-nowrap"
            >
              <span>Lihat semua layanan</span>
              <ArrowRight className="w-4 h-4" aria-hidden="true" />
            </button>
          </div>

          {homePromos.length === 0 ? (
            <div className="bg-[#FFF8F1] rounded-3xl border border-[#D8B84E]/40 p-10 text-center space-y-4">
              <p className="font-serif text-2xl text-[#4B2B1E]">
                Belum ada promo beranda yang ditampilkan saat ini.
              </p>
              <p className="text-sm text-[#765546]">
                Admin dapat memilih atau mengunggah promo baru (minimal Rp75.000) melalui Admin
                Dashboard.
              </p>
              <button
                type="button"
                onClick={() => onNavigate('treatments')}
                className="px-6 py-3 text-xs font-semibold text-white bg-[#B6382B] hover:bg-[#962C21] rounded-full cursor-pointer"
              >
                Lihat Katalog Layanan
              </button>
            </div>
          ) : (
            <>
              <div className={`grid grid-cols-1 ${heroPromos.length > 1 ? 'lg:grid-cols-2' : ''} gap-8 items-stretch`}>
                {heroPromos.map((promo, idx) => {
                  const isDark = idx === 0;
                  return (
                    <article
                      key={promo.id}
                      className={`flex flex-col rounded-3xl overflow-hidden border ${
                        isDark
                          ? 'bg-[#4B2B1E] text-[#FFF0E3] border-[#4B2B1E]'
                          : 'bg-[#FFF8F1] text-[#4B2B1E] border-[#D8B84E]/45'
                      }`}
                    >
                      <div className="aspect-[16/9] overflow-hidden bg-[#F4E1D1]">
                        <SafeImage
                          src={promo.imageUrl}
                          alt={promo.name}
                          className="w-full h-full object-cover transition-transform duration-500 hover:scale-[1.03]"
                          fallbackLabel={promo.name}
                        />
                      </div>
                      <div className="flex flex-col flex-1 justify-between p-8 sm:p-10">
                        <div>
                          <p
                            className={`text-xs tracking-[0.14em] uppercase ${
                              isDark ? 'text-[#DDA878]' : 'text-[#B6382B]'
                            }`}
                          >
                            {promo.promoLabel || 'Promo Unggulan'} · {promo.durationMinutes} menit
                          </p>
                          <h3
                            className={`mt-3 font-serif text-3xl sm:text-4xl font-medium ${
                              isDark ? 'text-[#FFF0E3]' : 'text-[#4B2B1E]'
                            }`}
                          >
                            {promo.name}
                          </h3>
                          <p
                            className={`mt-3 text-sm leading-relaxed max-w-md ${
                              isDark ? 'text-[#FFF0E3]/80' : 'text-[#4B2B1E]/75'
                            }`}
                          >
                            {promo.shortDesc}
                          </p>
                          {promo.includes && promo.includes.length > 0 && (
                            <ul
                              className={`mt-6 grid grid-cols-1 sm:grid-cols-2 gap-y-2 gap-x-4 text-sm ${
                                isDark ? 'text-[#FFF0E3]/90' : 'text-[#4B2B1E]/85'
                              }`}
                            >
                              {promo.includes.map((inc) => (
                                <li key={inc} className="flex items-center gap-2">
                                  <span
                                    className={`w-1.5 h-1.5 rounded-full shrink-0 ${
                                      isDark ? 'bg-[#D8B84E]' : 'bg-[#B6382B]/70'
                                    }`}
                                  />
                                  <span>{inc}</span>
                                </li>
                              ))}
                            </ul>
                          )}
                        </div>
                        <div
                          className={`mt-8 pt-6 border-t flex flex-wrap items-end justify-between gap-4 ${
                            isDark ? 'border-[#D8B84E]/30' : 'border-[#D8B84E]/40'
                          }`}
                        >
                          <div>
                            {promo.originalPrice && (
                              <span
                                className={`block text-xs line-through font-mono tabular-nums ${
                                  isDark ? 'text-[#FFF0E3]/50' : 'text-[#765546]'
                                }`}
                              >
                                {formatRupiah(promo.originalPrice)}
                              </span>
                            )}
                            <span
                              className={`font-mono text-2xl sm:text-3xl font-medium tabular-nums ${
                                isDark ? 'text-[#DDA878]' : 'text-[#4B2B1E]'
                              }`}
                            >
                              {formatRupiah(promo.price)}
                            </span>
                          </div>
                          <div className="flex items-center gap-4">
                            <button
                              type="button"
                              onClick={() => onOpenTreatmentDetail(promo)}
                              className={`text-xs font-semibold cursor-pointer ${
                                isDark
                                  ? 'text-[#FFF0E3]/80 hover:text-white'
                                  : 'text-[#765546] hover:text-[#4B2B1E]'
                              }`}
                            >
                              Detail
                            </button>
                            <button
                              type="button"
                              onClick={() => onSelectTreatmentToBook(promo)}
                              className={`px-6 py-3 text-xs font-semibold rounded-full transition-colors cursor-pointer whitespace-nowrap ${
                                isDark
                                  ? 'text-[#4B2B1E] bg-[#FFF0E3] hover:bg-white'
                                  : 'text-white bg-[#B6382B] hover:bg-[#962C21]'
                              }`}
                            >
                              Pesan Promo Ini
                            </button>
                          </div>
                        </div>
                      </div>
                    </article>
                  );
                })}
              </div>

              {gridPromos.length > 0 && (
                <div
                  className={`mt-10 grid grid-cols-1 md:grid-cols-2 ${
                    gridPromos.length >= 3 ? 'lg:grid-cols-3' : ''
                  } gap-6 items-stretch`}
                >
                  {gridPromos.map((pkg) => (
                    <article
                      key={pkg.id}
                      className="flex flex-col bg-[#FFF8F1] rounded-3xl overflow-hidden border border-[#D8B84E]/45 hover:border-[#B6382B]/40 transition-colors"
                    >
                      <div className="aspect-[4/3] overflow-hidden bg-[#F4E1D1]">
                        <SafeImage
                          src={pkg.imageUrl}
                          alt={pkg.name}
                          className="w-full h-full object-cover transition-transform duration-500 hover:scale-[1.03]"
                          fallbackLabel={pkg.name}
                        />
                      </div>
                      <div className="flex flex-col flex-1 p-6">
                        <p className="text-[11px] font-medium tracking-[0.14em] uppercase text-[#B6382B]">
                          {pkg.promoLabel || 'Paket Promo'} · {pkg.durationMinutes} menit
                        </p>
                        <h3 className="mt-2 font-serif text-2xl font-medium text-[#4B2B1E]">
                          {pkg.name}
                        </h3>
                        <p className="mt-2 text-sm text-[#4B2B1E]/75 leading-relaxed flex-1">
                          {pkg.shortDesc}
                        </p>
                        <div className="mt-6 pt-4 border-t border-[#D8B84E]/35 flex items-end justify-between gap-3">
                          <div>
                            {pkg.originalPrice && (
                              <span className="block text-xs line-through text-[#765546] font-mono tabular-nums">
                                {formatRupiah(pkg.originalPrice)}
                              </span>
                            )}
                            <span className="font-mono text-xl font-semibold text-[#4B2B1E] tabular-nums">
                              {formatRupiah(pkg.price)}
                            </span>
                          </div>
                          <div className="flex items-center gap-3">
                            <button
                              type="button"
                              onClick={() => onOpenTreatmentDetail(pkg)}
                              className="text-xs font-semibold text-[#765546] hover:text-[#4B2B1E] cursor-pointer"
                            >
                              Detail
                            </button>
                            <button
                              type="button"
                              onClick={() => onSelectTreatmentToBook(pkg)}
                              className="px-5 py-2.5 text-xs font-semibold text-white bg-[#B6382B] hover:bg-[#962C21] rounded-full transition-colors cursor-pointer whitespace-nowrap"
                            >
                              Pesan
                            </button>
                          </div>
                        </div>
                      </div>
                    </article>
                  ))}
                </div>
              )}
            </>
          )}
        </div>
      </section>

      {/* WHY CHOOSE MADA TREATMENT */}
      <section className="bg-white py-20 lg:py-24 border-y border-[#D8B84E]/25">
        <div className="max-w-7xl mx-auto px-6 sm:px-8">
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-12 items-start">
            <div className="lg:col-span-4 space-y-3">
              <p className="text-xs font-medium tracking-[0.16em] uppercase text-[#765546]">
                Mengapa MADA TREATMENT
              </p>
              <h2 className="font-serif text-3xl sm:text-4xl font-medium text-[#4B2B1E]">
                Hangat, Rapi, dan Transparan dari Awal
              </h2>
              <p className="text-sm text-[#4B2B1E]/75 leading-relaxed pt-2">
                Kami merancang pengalaman perawatan agar terasa sederhana sejak Anda memilih layanan
                hingga terapis tiba di rumah Anda.
              </p>
            </div>

            <div className="lg:col-span-8 grid grid-cols-1 sm:grid-cols-2 gap-x-10 gap-y-10">
              <div className="space-y-2.5 pt-4 border-t border-[#D8B84E]/45">
                <Home className="w-5 h-5 text-[#B6382B] stroke-[1.6]" aria-hidden="true" />
                <h3 className="font-serif text-2xl font-medium text-[#4B2B1E]">
                  Kenyamanan Homecare
                </h3>
                <p className="text-sm text-[#4B2B1E]/75 leading-relaxed">
                  Hemat waktu perjalanan dan nikmati sesi perawatan wajah maupun pijat kepala dalam
                  suasana rumah yang akrab dan privat.
                </p>
              </div>
              <div className="space-y-2.5 pt-4 border-t border-[#D8B84E]/45">
                <MapPin className="w-5 h-5 text-[#B6382B] stroke-[1.6]" aria-hidden="true" />
                <h3 className="font-serif text-2xl font-medium text-[#4B2B1E]">
                  Ongkir Berbasis Rute
                </h3>
                <p className="text-sm text-[#4B2B1E]/75 leading-relaxed">
                  Hitung jarak tempuh kendaraan dari titik layanan ke rumah Anda secara terbuka
                  sebelum mengonfirmasi jadwal.
                </p>
              </div>
              <div className="space-y-2.5 pt-4 border-t border-[#D8B84E]/45">
                <Clock className="w-5 h-5 text-[#B6382B] stroke-[1.6]" aria-hidden="true" />
                <h3 className="font-serif text-2xl font-medium text-[#4B2B1E]">
                  Penjadwalan Teratur
                </h3>
                <p className="text-sm text-[#4B2B1E]/75 leading-relaxed">
                  Slot waktu tervalidasi otomatis agar tidak bertabrakan dan dikonfirmasi kembali
                  melalui WhatsApp resmi area layanan.
                </p>
              </div>
              <div className="space-y-2.5 pt-4 border-t border-[#D8B84E]/45">
                <Shield className="w-5 h-5 text-[#B6382B] stroke-[1.6]" aria-hidden="true" />
                <h3 className="font-serif text-2xl font-medium text-[#4B2B1E]">
                  Pendekatan Aman &amp; Jujur
                </h3>
                <p className="text-sm text-[#4B2B1E]/75 leading-relaxed">
                  Perawatan kecantikan dan relaksasi harian tanpa klaim berlebihan, dengan rincian
                  harga dan diskon referral yang jelas.
                </p>
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* GALLERY */}
      <section className="max-w-7xl mx-auto px-6 sm:px-8 py-20 lg:py-24">
        <div className="flex items-end justify-between gap-6 mb-10">
          <div>
            <p className="text-xs font-medium tracking-[0.16em] uppercase text-[#765546]">
              Galeri Editorial
            </p>
            <h2 className="mt-2 font-serif text-3xl sm:text-4xl font-medium text-[#4B2B1E]">
              Nuansa Tenang dalam Setiap Sesi
            </h2>
          </div>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-6">
          {GALLERY_ITEMS.map((g) => (
            <figure key={g.title} className="space-y-3">
              <div className="aspect-[4/3] rounded-2xl overflow-hidden bg-[#F4E1D1]">
                <SafeImage
                  src={g.src}
                  alt={g.title}
                  className="w-full h-full object-cover transition-transform duration-500 hover:scale-[1.04]"
                  fallbackLabel={g.title}
                />
              </div>
              <figcaption>
                <p className="font-serif text-lg font-medium text-[#4B2B1E]">{g.title}</p>
                <p className="text-xs text-[#765546]">{g.meta}</p>
              </figcaption>
            </figure>
          ))}
        </div>
      </section>

      {/* NAIL ART GALLERY */}
      <section className="max-w-7xl mx-auto px-6 sm:px-8 pb-20 lg:pb-24">
        <div className="flex flex-col md:flex-row md:items-end justify-between gap-6 mb-10">
          <div>
            <p className="text-xs font-medium tracking-[0.16em] uppercase text-[#B6382B]">
              Nail Art Portfolio
            </p>
            <h2 className="mt-2 font-serif text-3xl sm:text-4xl font-medium text-[#4B2B1E]">
              Hasil Karya Nail Art MADA TREATMENT
            </h2>
          </div>
          <button
            type="button"
            onClick={() => {
              const nailPkg = treatments.find((t) => t.slug === 'paket-treatment-nail-art');
              if (nailPkg) {
                onSelectTreatmentToBook(nailPkg);
              } else {
                onNavigate('booking');
              }
            }}
            className="inline-flex items-center gap-2 text-sm font-semibold text-[#B6382B] hover:text-[#962C21] cursor-pointer whitespace-nowrap"
          >
            <span>Pesan Paket Treatment &amp; Nail Art (150K)</span>
            <ArrowRight className="w-4 h-4" aria-hidden="true" />
          </button>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-6">
          {NAIL_ART_GALLERY.map((item) => (
            <figure key={item.id} className="space-y-3">
              <div className="aspect-[4/5] rounded-2xl overflow-hidden bg-[#F4E1D1] border border-[#4B2B1E]/8">
                <SafeImage
                  src={item.imageUrl}
                  alt={item.title}
                  className="w-full h-full object-cover transition-transform duration-500 hover:scale-[1.04]"
                  fallbackLabel={item.title}
                />
              </div>
              <figcaption>
                <p className="font-serif text-lg font-medium text-[#4B2B1E]">{item.title}</p>
                <p className="text-xs text-[#765546]">{item.meta}</p>
              </figcaption>
            </figure>
          ))}
        </div>
      </section>

      {/* TESTIMONIALS */}
      <section className="bg-[#F8EAE0] py-20">
        <div className="max-w-7xl mx-auto px-6 sm:px-8">
          <div className="max-w-2xl mb-12">
            <p className="text-xs font-medium tracking-[0.16em] uppercase text-[#765546]">
              Testimoni Pelanggan
            </p>
            <h2 className="mt-2 font-serif text-3xl sm:text-4xl font-medium text-[#4B2B1E]">
              Pengalaman Layanan Homecare
            </h2>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-3 gap-8">
            {TESTIMONIALS.map((t) => (
              <blockquote
                key={t.id}
                className="flex flex-col justify-between pt-6 border-t border-[#D8B84E]/55"
              >
                <p className="font-serif text-xl italic leading-relaxed text-[#4B2B1E]">
                  “{t.quote}”
                </p>
                <footer className="mt-6 text-xs text-[#765546]">
                  <span className="font-semibold text-[#4B2B1E]">{t.name}</span>
                  <span aria-hidden="true"> · </span>
                  <span>{t.area}</span>
                  <span aria-hidden="true"> · </span>
                  <span>{t.service}</span>
                </footer>
              </blockquote>
            ))}
          </div>
        </div>
      </section>
    </div>
  );
}
