import heroImg from '../assets/images/hero_mada_editorial_1798099508688.jpg';
import totokImg from '../assets/images/treatment_totok_wajah_1798099509210.jpg';
import maskerImg from '../assets/images/treatment_masker_spirulina_1798099508151.jpg';
import cleansingImg from '../assets/images/treatment_cleansing_peeling_1798099509556.jpg';
import vshapeImg from '../assets/images/treatment_vshape_sculpt_1798099509913.jpg';
import kepalaImg from '../assets/images/treatment_massage_kepala_1798099511496.jpg';

const BUNDLED_IMAGE_MAP: Record<string, string> = {
  '/src/assets/images/hero_mada_editorial_1798099508688.jpg': heroImg,
  '/src/assets/images/treatment_totok_wajah_1798099509210.jpg': totokImg,
  '/src/assets/images/treatment_masker_spirulina_1798099508151.jpg': maskerImg,
  '/src/assets/images/treatment_cleansing_peeling_1798099509556.jpg': cleansingImg,
  '/src/assets/images/treatment_vshape_sculpt_1798099509913.jpg': vshapeImg,
  '/src/assets/images/treatment_massage_kepala_1798099511496.jpg': kepalaImg,
};

/**
 * Resolves generated image URLs and public poster paths so they render both
 * in full-stack dev/prod servers and on GitHub Pages subpaths.
 */
export function resolveImageUrl(rawUrl: string): string {
  if (!rawUrl) return '';
  if (BUNDLED_IMAGE_MAP[rawUrl]) {
    return BUNDLED_IMAGE_MAP[rawUrl];
  }
  if (rawUrl.startsWith('/assets/')) {
    const base = import.meta.env.BASE_URL || './';
    const normalizedBase = base.endsWith('/') ? base : `${base}/`;
    return `${normalizedBase}${rawUrl.slice(1)}`;
  }
  return rawUrl;
}
