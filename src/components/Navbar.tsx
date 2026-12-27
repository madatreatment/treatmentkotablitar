import { useState } from 'react';
import { Menu, X } from 'lucide-react';
import { PageId } from '../types';
import { BrandMark } from './BrandMark';

interface NavbarProps {
  currentPage: PageId;
  onNavigate: (page: PageId) => void;
  selectedCount: number;
}

const NAV_ITEMS: Array<{ id: PageId; label: string }> = [
  { id: 'home', label: 'Beranda' },
  { id: 'about', label: 'Tentang' },
  { id: 'treatments', label: 'Layanan' },
  { id: 'promo', label: 'Promo' },
  { id: 'homecare', label: 'Homecare' },
];

export function Navbar({ currentPage, onNavigate, selectedCount }: NavbarProps) {
  const [mobileOpen, setMobileOpen] = useState(false);

  const handleNav = (page: PageId) => {
    onNavigate(page);
    setMobileOpen(false);
    window.scrollTo({ top: 0, behavior: 'smooth' });
  };

  return (
    <header className="sticky top-0 z-40 bg-[#FFF0E3]/95 backdrop-blur-md border-b border-[#D8B84E]/35">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 h-16 flex items-center justify-between gap-4 lg:gap-8">
        {/* Zone 1: Single-line Brand Wordmark */}
        <button
          type="button"
          onClick={() => handleNav('home')}
          className="cursor-pointer whitespace-nowrap shrink-0 focus-visible:outline-2 focus-visible:outline-offset-4 rounded-sm"
          aria-label="Kembali ke beranda MADA TREATMENT"
        >
          <BrandMark />
        </button>

        {/* Zone 2: 5 concise single-line text nav links */}
        <nav className="hidden lg:flex items-center gap-6 xl:gap-7" aria-label="Navigasi utama">
          {NAV_ITEMS.map((item) => {
            const active = currentPage === item.id;
            return (
              <button
                key={item.id}
                type="button"
                onClick={() => handleNav(item.id)}
                className={`relative py-1 text-sm whitespace-nowrap shrink-0 transition-colors cursor-pointer ${
                  active
                    ? 'text-[#B6382B] font-semibold'
                    : 'text-[#4B2B1E]/80 hover:text-[#4B2B1E] font-medium'
                }`}
              >
                {item.label}
                <span
                  className={`absolute left-0 right-0 bottom-0 h-[1.5px] bg-[#B6382B] transition-opacity duration-200 ${
                    active ? 'opacity-100' : 'opacity-0'
                  }`}
                />
              </button>
            );
          })}
        </nav>

        {/* Zone 3: 1 primary CTA action */}
        <div className="flex items-center gap-3 shrink-0">
          <button
            type="button"
            onClick={() => handleNav('booking')}
            className="hidden sm:inline-flex items-center gap-2 px-5 py-2.5 text-xs font-semibold tracking-wide text-white bg-[#B6382B] hover:bg-[#962C21] rounded-full transition-colors cursor-pointer whitespace-nowrap shrink-0"
          >
            <span>Book Homecare</span>
            {selectedCount > 0 && (
              <span className="tabular-nums text-[11px] bg-white/20 px-1.5 py-0.5 rounded-full">
                {selectedCount}
              </span>
            )}
          </button>

          <button
            type="button"
            onClick={() => setMobileOpen((prev) => !prev)}
            className="lg:hidden inline-flex items-center justify-center w-10 h-10 text-[#4B2B1E] hover:bg-[#F4E1D1] rounded-full transition-colors cursor-pointer"
            aria-label={mobileOpen ? 'Tutup menu' : 'Buka menu'}
            aria-expanded={mobileOpen}
          >
            {mobileOpen ? <X className="w-5 h-5" /> : <Menu className="w-5 h-5" />}
          </button>
        </div>
      </div>

      {/* Mobile navigation drawer */}
      {mobileOpen && (
        <div className="lg:hidden border-t border-[#D8B84E]/30 bg-[#FFF8F1] px-6 py-5 editorial-fade-in">
          <nav className="flex flex-col gap-1" aria-label="Navigasi mobile">
            {NAV_ITEMS.map((item) => {
              const active = currentPage === item.id;
              return (
                <button
                  key={item.id}
                  type="button"
                  onClick={() => handleNav(item.id)}
                  className={`text-left py-3 text-base border-b border-[#4B2B1E]/8 transition-colors cursor-pointer ${
                    active ? 'text-[#B6382B] font-semibold' : 'text-[#4B2B1E]'
                  }`}
                >
                  {item.label}
                </button>
              );
            })}
            <button
              type="button"
              onClick={() => handleNav('booking')}
              className="mt-4 w-full py-3.5 text-sm font-semibold text-white bg-[#B6382B] hover:bg-[#962C21] rounded-full transition-colors cursor-pointer"
            >
              Book Homecare{selectedCount > 0 ? ` (${selectedCount})` : ''}
            </button>
            <button
              type="button"
              onClick={() => handleNav('admin')}
              className="mt-2 py-2.5 text-xs text-[#765546] hover:text-[#4B2B1E] text-center cursor-pointer"
            >
              Admin Portal
            </button>
          </nav>
        </div>
      )}
    </header>
  );
}
