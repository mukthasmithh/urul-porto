import { ArrowUp } from 'lucide-react';
import { CREATOR_PROFILE } from '../data/portfolioData';

interface FooterProps {
  onNavigate: (id: string) => void;
}

export function Footer({ onNavigate }: FooterProps) {
  return (
    <footer className="border-t border-white/15 bg-[#111111] py-8 text-[#A3A39D]">
      <div className="mx-auto flex max-w-[1440px] flex-col items-start justify-between gap-4 px-5 sm:flex-row sm:items-center md:px-10 lg:px-12">
        <div className="flex flex-wrap items-center gap-x-4 gap-y-1 font-mono text-[11px]">
          <span className="font-semibold text-[#F5F5F2]">
            © {new Date().getFullYear()} {CREATOR_PROFILE.fullName}
          </span>
          <span aria-hidden="true">·</span>
          <span>Personal Creative Portfolio</span>
          <span aria-hidden="true">·</span>
          <span>{CREATOR_PROFILE.location}</span>
        </div>

        <button
          type="button"
          onClick={() => onNavigate('home')}
          aria-label="Kembali ke atas halaman"
          className="inline-flex items-center gap-1.5 whitespace-nowrap font-mono text-[11px] text-[#F5F5F2] transition-colors hover:text-[#C7FF45]"
        >
          Back to top
          <ArrowUp className="h-3.5 w-3.5" aria-hidden="true" />
        </button>
      </div>
    </footer>
  );
}
