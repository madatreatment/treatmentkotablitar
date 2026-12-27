import { ArrowRight } from 'lucide-react';
import { PageId } from '../types';
import { REFERENCE_POSTERS } from '../lib/format';
import { BrandMark } from './BrandMark';
import { SafeImage } from './SafeImage';

interface AboutViewProps {
  onNavigate: (page: PageId) => void;
}

export function AboutView({ onNavigate }: AboutViewProps) {
  return (
    <div className="editorial-fade-in max-w-7xl mx-auto px-6 sm:px-8 py-14 lg:py-20 space-y-20">
      {/* Intro Split */}
      <section className="grid grid-cols-1 lg:grid-cols-12 gap-12 items-center">
        <div className="lg:col-span-6 space-y-6">
          <p className="text-xs font-medium tracking-[0.16em] uppercase text-[#765546]">
            Tentang Kami
          </p>
          <h1 className="font-serif text-4xl sm:text-5xl font-medium text-[#4B2B1E] leading-[1.08]">
            Perawatan Kecantikan yang Dekat, Hangat, dan Tenang
          </h1>
          <p className="text-[15.5px] leading-[1.75] text-[#4B2B1E]/80">
            MADA TREATMENT adalah layanan perawatan kecantikan dan relaksasi yang menghadirkan
            pengalaman homecare langsung ke rumah pelanggan. Halaman ini disusun dengan narasi
            netral sementara hingga cerita resmi dan profil pendiri dilengkapi oleh pemilik usaha.
          </p>
          <p className="text-[15.5px] leading-[1.75] text-[#4B2B1E]/80">
            Fokus utama kami adalah menciptakan waktu jeda yang nyaman—menggabungkan pembersihan
            wajah lembut, masker natural, sentuhan akupresur wajah, serta relaksasi kepala dalam
            suasana yang akrab dan tidak terburu-buru.
          </p>
          <div className="pt-2">
            <BrandMark variant="poster" />
            <p className="mt-2 text-xs text-[#765546]">
              Identitas visual dirujuk langsung dari poster Soft Opening MADA TREATMENT.
            </p>
          </div>
        </div>

        <div className="lg:col-span-6">
          <div className="aspect-[4/3] rounded-[28px] overflow-hidden bg-[#F4E1D1]">
            <SafeImage
              src="/src/assets/images/treatment_totok_wajah_1798099509210.jpg"
              alt="Sesi perawatan wajah lembut MADA TREATMENT"
              className="w-full h-full object-cover"
              fallbackLabel="MADA TREATMENT"
            />
          </div>
        </div>
      </section>

      {/* Philosophy & Values */}
      <section className="pt-14 border-t border-[#D8B84E]/40 grid grid-cols-1 md:grid-cols-3 gap-10">
        <div className="space-y-3">
          <p className="font-mono text-xs text-[#B6382B]">01.</p>
          <h2 className="font-serif text-2xl font-medium text-[#4B2B1E]">Filosofi Pelayanan</h2>
          <p className="text-sm leading-relaxed text-[#4B2B1E]/75">
            Setiap sesi dimulai dari kenyamanan pelanggan. Sentuhan lembut, kebersihan peralatan,
            dan komunikasi terbuka menjadi fondasi kunjungan homecare kami.
          </p>
        </div>
        <div className="space-y-3">
          <p className="font-mono text-xs text-[#B6382B]">02.</p>
          <h2 className="font-serif text-2xl font-medium text-[#4B2B1E]">Pendekatan Natural</h2>
          <p className="text-sm leading-relaxed text-[#4B2B1E]/75">
            Kami memprioritaskan perawatan harian yang menenangkan serta memberi rasa segar tanpa
            membuat klaim medis maupun menjanjikan hasil permanen.
          </p>
        </div>
        <div className="space-y-3">
          <p className="font-mono text-xs text-[#B6382B]">03.</p>
          <h2 className="font-serif text-2xl font-medium text-[#4B2B1E]">Kejelasan Informasi</h2>
          <p className="text-sm leading-relaxed text-[#4B2B1E]/75">
            Mulai dari cakupan layanan, perhitungan jarak tempuh homecare, hingga diskon referral
            disajikan secara transparan sebelum pemesanan dikonfirmasi.
          </p>
        </div>
      </section>

      {/* Authentic Brand Reference Archive */}
      <section className="pt-14 border-t border-[#D8B84E]/40">
        <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4 mb-10">
          <div>
            <p className="text-xs font-medium tracking-[0.16em] uppercase text-[#765546]">
              Referensi Visual Asli
            </p>
            <h2 className="mt-2 font-serif text-3xl font-medium text-[#4B2B1E]">
              Materi Identitas &amp; Poster Layanan
            </h2>
          </div>
          <button
            type="button"
            onClick={() => onNavigate('treatments')}
            className="inline-flex items-center gap-2 text-sm font-semibold text-[#B6382B] hover:text-[#962C21] cursor-pointer"
          >
            <span>Lihat katalog editorial</span>
            <ArrowRight className="w-4 h-4" aria-hidden="true" />
          </button>
        </div>

        <div className="grid grid-cols-2 lg:grid-cols-4 gap-6">
          {REFERENCE_POSTERS.map((poster) => (
            <figure key={poster.id} className="space-y-2.5">
              <div className="aspect-[3/4] rounded-2xl overflow-hidden bg-white border border-[#4B2B1E]/10">
                <SafeImage
                  src={poster.imageUrl}
                  alt={poster.title}
                  className="w-full h-full object-contain bg-[#FFF8F1]"
                  fallbackLabel={poster.title}
                />
              </div>
              <figcaption>
                <p className="text-sm font-medium text-[#4B2B1E]">{poster.title}</p>
                <p className="text-xs text-[#765546]">{poster.caption}</p>
              </figcaption>
            </figure>
          ))}
        </div>
      </section>
    </div>
  );
}
