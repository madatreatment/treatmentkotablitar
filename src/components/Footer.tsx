import { Instagram, MessageCircle, ShieldCheck } from 'lucide-react';
import { DeliverySettings, PageId } from '../types';
import { buildWhatsappUrl } from '../lib/format';
import { OFFICIAL_LOGO_URL } from './BrandMark';
import { SafeImage } from './SafeImage';

interface FooterProps {
  settings: DeliverySettings;
  onNavigate: (page: PageId) => void;
}

export function Footer({ settings, onNavigate }: FooterProps) {
  const nav = (page: PageId) => {
    onNavigate(page);
    window.scrollTo({ top: 0, behavior: 'smooth' });
  };

  return (
    <footer className="bg-[#3B2117] text-[#FFF0E3] mt-24">
      <div className="max-w-7xl mx-auto px-6 sm:px-8 pt-16 pb-10">
        <div className="grid grid-cols-1 md:grid-cols-12 gap-12 pb-12 border-b border-[#D8B84E]/25">
          {/* Brand Column */}
          <div className="md:col-span-5 space-y-5">
            <div className="flex items-center gap-4">
              <div className="w-16 h-20 rounded-t-full rounded-b-lg overflow-hidden border border-[#D8B84E]/60 bg-[#F4F0EB] shrink-0">
                <SafeImage
                  src={OFFICIAL_LOGO_URL}
                  alt="Logo resmi MADA TREATMENT"
                  className="w-full h-full object-cover object-[50%_58%] scale-[1.16]"
                  fallbackLabel="MT"
                />
              </div>
              <div>
                <span className="font-serif text-2xl sm:text-3xl font-semibold tracking-[0.06em] text-[#FFF0E3]">
                  {settings.businessName}
                </span>
                <p className="mt-1 text-sm italic font-serif text-[#DDA878]">
                  {settings.tagline}
                </p>
              </div>
            </div>
            <p className="text-sm text-[#FFF0E3]/75 leading-relaxed max-w-sm">
              Layanan perawatan kecantikan alami dan kunjungan homecare yang tenang langsung ke
              rumah Anda. Jadwal fleksibel dengan konfirmasi WhatsApp terlebih dahulu.
            </p>
            <div className="flex items-center gap-5 pt-1 text-xs text-[#FFF0E3]/70">
              <a
                href={`https://www.instagram.com/${encodeURIComponent(
                  settings.instagramHandle.replace(/^@/, '').trim()
                )}/`}
                target="_blank"
                rel="noopener noreferrer"
                className="inline-flex items-center gap-1.5 hover:text-white transition-colors"
              >
                <Instagram className="w-4 h-4 text-[#DDA878]" aria-hidden="true" />
                {settings.instagramHandle}
              </a>
              <span aria-hidden="true">·</span>
              <span>{settings.operatingHours}</span>
            </div>
          </div>

          {/* Navigation Column */}
          <div className="md:col-span-3 space-y-4">
            <h3 className="font-sans text-xs font-semibold tracking-[0.14em] uppercase text-[#DDA878]">
              Navigasi
            </h3>
            <ul className="space-y-2.5 text-sm text-[#FFF0E3]/80">
              <li>
                <button type="button" onClick={() => nav('home')} className="hover:text-white cursor-pointer">
                  Beranda
                </button>
              </li>
              <li>
                <button type="button" onClick={() => nav('about')} className="hover:text-white cursor-pointer">
                  Tentang Kami
                </button>
              </li>
              <li>
                <button type="button" onClick={() => nav('treatments')} className="hover:text-white cursor-pointer">
                  Katalog Layanan
                </button>
              </li>
              <li>
                <button type="button" onClick={() => nav('promo')} className="hover:text-white cursor-pointer">
                  Promo &amp; Paket
                </button>
              </li>
              <li>
                <button type="button" onClick={() => nav('homecare')} className="hover:text-white cursor-pointer">
                  Layanan Homecare
                </button>
              </li>
              <li>
                <button type="button" onClick={() => nav('booking')} className="hover:text-white cursor-pointer">
                  Form Booking
                </button>
              </li>
            </ul>
          </div>

          {/* Contact Column */}
          <div className="md:col-span-4 space-y-4">
            <h3 className="font-sans text-xs font-semibold tracking-[0.14em] uppercase text-[#DDA878]">
              Kontak Homecare
            </h3>
            <div className="space-y-3 text-sm">
              <a
                href={buildWhatsappUrl(
                  settings.whatsappNglegok,
                  'Halo Ngilma Fadqia (MADA TREATMENT), saya ingin konsultasi jadwal homecare area Blitar.'
                )}
                target="_blank"
                rel="noopener noreferrer"
                className="flex items-center justify-between gap-3 py-2.5 border-b border-[#FFF0E3]/10 text-[#FFF0E3]/85 hover:text-white transition-colors"
              >
                <span className="inline-flex items-center gap-2">
                  <MessageCircle className="w-4 h-4 text-[#DDA878] shrink-0" aria-hidden="true" />
                  <span>Ngilma Fadqia</span>
                </span>
                <span className="font-mono text-xs tabular-nums underline decoration-[#DDA878]/50 underline-offset-4">
                  {settings.whatsappNglegok}
                </span>
              </a>
              <a
                href={buildWhatsappUrl(
                  settings.whatsappTalun,
                  'Halo MADA TREATMENT Area Blitar, saya ingin konsultasi jadwal homecare.'
                )}
                target="_blank"
                rel="noopener noreferrer"
                className="flex items-center justify-between gap-3 py-2.5 border-b border-[#FFF0E3]/10 text-[#FFF0E3]/85 hover:text-white transition-colors"
              >
                <span className="inline-flex items-center gap-2">
                  <MessageCircle className="w-4 h-4 text-[#DDA878] shrink-0" aria-hidden="true" />
                  <span>Admin 2 (Area Blitar)</span>
                </span>
                <span className="font-mono text-xs tabular-nums underline decoration-[#DDA878]/50 underline-offset-4">
                  {settings.whatsappTalun}
                </span>
              </a>
            </div>
            <p className="text-xs text-[#FFF0E3]/60 pt-1">
              Harap konfirmasi waktu melalui WhatsApp. Syarat &amp; ketentuan berlaku untuk layanan
              kunjungan homecare.
            </p>
          </div>
        </div>

        <div className="pt-8 flex flex-col sm:flex-row items-start sm:items-center justify-between gap-4 text-xs text-[#FFF0E3]/60">
          <div className="flex flex-wrap items-center gap-x-3 gap-y-1">
            <span>© {new Date().getFullYear()} {settings.businessName}</span>
            <span aria-hidden="true">·</span>
            <span>Area Blitar &amp; Sekitarnya</span>
          </div>
          <button
            type="button"
            onClick={() => nav('admin')}
            className="inline-flex items-center gap-1.5 text-[#DDA878] hover:text-white transition-colors cursor-pointer whitespace-nowrap"
          >
            <ShieldCheck className="w-3.5 h-3.5" aria-hidden="true" />
            <span>Admin Portal</span>
          </button>
        </div>
      </div>
    </footer>
  );
}
