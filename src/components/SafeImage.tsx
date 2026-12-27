import { useEffect, useState } from 'react';
import { Flower2 } from 'lucide-react';
import { resolveImageUrl } from '../lib/clientAssets';

interface SafeImageProps {
  src: string;
  alt: string;
  className?: string;
  fallbackLabel?: string;
}

export function SafeImage({ src, alt, className = '', fallbackLabel }: SafeImageProps) {
  const resolvedSrc = resolveImageUrl(src);
  const [failed, setFailed] = useState(false);

  useEffect(() => {
    setFailed(false);
  }, [resolvedSrc]);

  if (!resolvedSrc || failed) {
    return (
      <div
        role="img"
        aria-label={alt}
        className={`flex flex-col items-center justify-center bg-gradient-to-br from-[#F6E5D5] via-[#FFF0E3] to-[#EBD3BE] text-[#4B2B1E]/70 p-6 text-center ${className}`}
      >
        <Flower2 className="w-7 h-7 mb-2 stroke-[1.35] text-[#B6382B]/70" aria-hidden="true" />
        <span className="font-serif text-lg tracking-wide text-[#4B2B1E]">
          {fallbackLabel || 'MADA TREATMENT'}
        </span>
      </div>
    );
  }

  return (
    <img
      src={resolvedSrc}
      alt={alt}
      referrerPolicy="no-referrer"
      onError={() => setFailed(true)}
      className={className}
      loading="lazy"
    />
  );
}
