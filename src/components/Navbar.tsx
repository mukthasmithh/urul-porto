import { useEffect, useState } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import { ArrowUpRight, Menu, X } from 'lucide-react';
import { CREATOR_PROFILE } from '../data/portfolioData';

const NAV_LINKS = [
  { id: 'home', label: 'Home' },
  { id: 'work', label: 'Work' },
  { id: 'about', label: 'About' },
  { id: 'services', label: 'Services' },
  { id: 'experience', label: 'Experience' },
];

interface NavbarProps {
  activeSection: string;
  onNavigate: (sectionId: string) => void;
}

export function Navbar({ activeSection, onNavigate }: NavbarProps) {
  const [scrolled, setScrolled] = useState(false);
  const [menuOpen, setMenuOpen] = useState(false);

  useEffect(() => {
    const handleScroll = () => {
      setScrolled(window.scrollY > 36);
    };
    handleScroll();
    window.addEventListener('scroll', handleScroll, { passive: true });
    return () => window.removeEventListener('scroll', handleScroll);
  }, []);

  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') setMenuOpen(false);
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, []);

  const go = (id: string) => {
    setMenuOpen(false);
    onNavigate(id);
  };

  return (
    <>
      <header
        className={`fixed top-0 left-0 right-0 z-50 transition-colors duration-300 ${
          scrolled
            ? 'border-b border-[#D8D8D3] bg-[#F5F5F2]/95'
            : 'border-b border-transparent bg-transparent'
        }`}
      >
        {/* Strict 3-zone Top Bar Contract */}
        <div className="mx-auto flex h-16 max-w-[1440px] items-center justify-between gap-8 px-5 md:h-[72px] md:px-10 lg:px-12">
          {/* Zone 1: Single-line brand wordmark */}
          <a
            href="#home"
            onClick={(e) => {
              e.preventDefault();
              go('home');
            }}
            className="whitespace-nowrap shrink-0 font-display text-xl font-extrabold tracking-tight text-[#111111] focus-visible:outline-2 focus-visible:outline-[#111111]"
          >
            {CREATOR_PROFILE.brandWordmark}
          </a>

          {/* Zone 2: 5 concise single-line navigation links */}
          <nav
            aria-label="Navigasi utama"
            className="hidden md:flex items-center gap-7 text-sm font-medium text-[#5F5F5B]"
          >
            {NAV_LINKS.map((link) => {
              const isActive = activeSection === link.id;
              return (
                <a
                  key={link.id}
                  href={`#${link.id}`}
                  onClick={(e) => {
                    e.preventDefault();
                    go(link.id);
                  }}
                  className={`group relative whitespace-nowrap shrink-0 py-1 transition-colors hover:text-[#111111] focus-visible:outline-2 focus-visible:outline-[#111111] ${
                    isActive ? 'text-[#111111] font-semibold' : ''
                  }`}
                >
                  {link.label}
                  <span
                    className={`absolute bottom-0 left-0 h-[1.5px] w-full origin-left bg-[#111111] transition-transform duration-200 ${
                      isActive ? 'scale-x-100' : 'scale-x-0 group-hover:scale-x-100'
                    }`}
                  />
                </a>
              );
            })}
          </nav>

          {/* Zone 3: 1 primary action (desktop) / Menu trigger (mobile) */}
          <div className="flex items-center gap-3 shrink-0">
            <a
              href="#contact"
              onClick={(e) => {
                e.preventDefault();
                go('contact');
              }}
              className="hidden md:inline-flex items-center gap-1.5 whitespace-nowrap shrink-0 rounded-full bg-[#111111] px-4 py-2 text-xs font-semibold text-[#F5F5F2] transition-colors hover:bg-[#C7FF45] hover:text-[#111111] focus-visible:outline-2 focus-visible:outline-[#111111]"
            >
              Contact
              <ArrowUpRight className="h-3.5 w-3.5" aria-hidden="true" />
            </a>

            <button
              type="button"
              onClick={() => setMenuOpen(true)}
              aria-label="Buka menu navigasi"
              aria-expanded={menuOpen}
              className="inline-flex h-10 w-10 items-center justify-center rounded-full border border-[#D8D8D3] bg-[#F5F5F2] text-[#111111] transition-colors hover:bg-[#EAEAE6] md:hidden"
            >
              <Menu className="h-4.5 w-4.5" aria-hidden="true" />
            </button>
          </div>
        </div>
      </header>

      {/* Fullscreen Mobile Editorial Menu Overlay */}
      <AnimatePresence>
        {menuOpen && (
          <motion.div
            key="mobile-menu"
            role="dialog"
            aria-modal="true"
            aria-label="Menu navigasi fullscreen"
            initial={{ clipPath: 'inset(0% 0% 100% 0%)' }}
            animate={{ clipPath: 'inset(0% 0% 0% 0%)' }}
            exit={{ clipPath: 'inset(0% 0% 100% 0%)' }}
            transition={{ duration: 0.45, ease: [0.76, 0, 0.24, 1] }}
            className="fixed inset-0 z-[70] flex flex-col justify-between bg-[#111111] px-6 py-5 text-[#F5F5F2]"
          >
            <div className="flex items-center justify-between">
              <span className="font-display text-xl font-extrabold tracking-tight">
                {CREATOR_PROFILE.brandWordmark}
              </span>
              <button
                type="button"
                onClick={() => setMenuOpen(false)}
                aria-label="Tutup menu navigasi"
                className="inline-flex h-11 w-11 items-center justify-center rounded-full border border-white/20 text-[#F5F5F2] transition-colors hover:bg-[#C7FF45] hover:text-[#111111]"
              >
                <X className="h-5 w-5" aria-hidden="true" />
              </button>
            </div>

            <nav className="flex flex-col gap-3" aria-label="Menu mobile">
              {[...NAV_LINKS, { id: 'contact', label: 'Contact' }].map((item, idx) => (
                <button
                  key={item.id}
                  type="button"
                  onClick={() => go(item.id)}
                  className="group flex items-baseline gap-4 border-b border-white/10 py-3 text-left transition-colors hover:text-[#C7FF45]"
                >
                  <span className="font-mono text-xs tabular-nums text-[#8F8F8A]">
                    0{idx + 1}
                  </span>
                  <span className="font-display text-4xl font-extrabold tracking-tight">
                    {item.label}
                  </span>
                </button>
              ))}
            </nav>

            <div className="flex flex-col gap-1 font-mono text-xs text-[#A3A39D]">
              <span>{CREATOR_PROFILE.location}</span>
              <span className="text-[#C7FF45]">{CREATOR_PROFILE.email}</span>
            </div>
          </motion.div>
        )}
      </AnimatePresence>
    </>
  );
}
