import { SafeImage } from './SafeImage';

export const OFFICIAL_LOGO_URL =
  '/assets/aistudio/WhatsApp_Image_2026-12-26_at_16.29.57_c0ab81ff.jpeg';

interface BrandMarkProps {
  variant?: 'wordmark' | 'poster' | 'emblem';
  className?: string;
}

/**
 * BrandMark displays the official MADA TREATMENT logo uploaded by the business owner.
 */
export function BrandMark({ variant = 'wordmark', className = '' }: BrandMarkProps) {
  if (variant === 'emblem') {
    return (
      <div
        className={`overflow-hidden rounded-t-full rounded-b-lg border border-[#D8B84E]/55 bg-[#F4F0EB] shadow-sm shrink-0 ${className}`}
      >
        <SafeImage
          src={OFFICIAL_LOGO_URL}
          alt="Logo resmi MADA TREATMENT"
          className="w-full h-full object-cover object-[50%_58%] scale-[1.16]"
          fallbackLabel="MT"
        />
      </div>
    );
  }

  return (
    <span className={`inline-flex items-center gap-2.5 shrink-0 ${className}`}>
      <span className="w-9 h-9 sm:w-10 sm:h-10 rounded-xl overflow-hidden border border-[#D8B84E]/50 bg-[#F4F0EB] shrink-0">
        <SafeImage
          src={OFFICIAL_LOGO_URL}
          alt="Logo resmi MADA TREATMENT"
          className="w-full h-full object-cover object-[50%_58%] scale-[1.22]"
          fallbackLabel="MT"
        />
      </span>
      <span className="font-serif text-[19px] sm:text-[22px] font-semibold tracking-[0.06em] text-[#4B2B1E] whitespace-nowrap shrink-0">
        MADA TREATMENT
      </span>
    </span>
  );
}
