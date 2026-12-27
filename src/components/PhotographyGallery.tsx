import { useEffect, useState } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import { ChevronLeft, ChevronRight, X } from 'lucide-react';
import { PHOTOGRAPHY_ITEMS } from '../data/portfolioData';
import { wrapIndex } from '../utils/portfolioHelpers';
import { SafeImage } from './SafeImage';

interface PhotographyGalleryProps {
  reducedMotion: boolean;
  onCursorStateChange: (label: string | null) => void;
}

export function PhotographyGallery({
  reducedMotion,
  onCursorStateChange,
}: PhotographyGalleryProps) {
  const [lightboxIdx, setLightboxIdx] = useState<number | null>(null);
  const activePhoto = lightboxIdx !== null ? PHOTOGRAPHY_ITEMS[lightboxIdx] : null;

  useEffect(() => {
    if (lightboxIdx === null) return;
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') setLightboxIdx(null);
      if (e.key === 'ArrowRight') {
        setLightboxIdx((prev) =>
          prev === null ? null : wrapIndex(prev + 1, PHOTOGRAPHY_ITEMS.length)
        );
      }
      if (e.key === 'ArrowLeft') {
        setLightboxIdx((prev) =>
          prev === null ? null : wrapIndex(prev - 1, PHOTOGRAPHY_ITEMS.length)
        );
      }
    };
    window.addEventListener('keydown', onKey);
    document.body.style.overflow = 'hidden';
    return () => {
      window.removeEventListener('keydown', onKey);
      document.body.style.overflow = '';
    };
  }, [lightboxIdx]);

  return (
    <section
      id="photography"
      aria-labelledby="photography-heading"
      className="border-t border-[#D8D8D3] bg-[#EAEAE6] py-20 md:py-28 lg:py-32"
    >
      <div className="mx-auto max-w-[1440px] px-5 md:px-10 lg:px-12">
        <div className="flex flex-col justify-between gap-4 border-b border-[#CECEC7] pb-10 md:flex-row md:items-end">
          <div>
            <p className="mb-3 font-mono text-xs text-[#5F5F5B]">03. Arsip Fotografi</p>
            <h2
              id="photography-heading"
              className="font-display text-[clamp(2.2rem,5vw,4.4rem)] font-extrabold leading-[0.98] tracking-[-0.04em] text-[#111111]"
            >
              Capturing Moments.
            </h2>
          </div>
          <p className="max-w-xs font-mono text-[11px] leading-relaxed text-[#5F5F5B]">
            Portrait · Landscape · Street · Commercial · Creative — klik foto untuk membuka lightbox fullscreen.
          </p>
        </div>

        {/* Editorial Masonry Layout via CSS columns */}
        <div className="mt-12 columns-1 gap-6 sm:columns-2 lg:columns-3">
          {PHOTOGRAPHY_ITEMS.map((photo, idx) => (
            <motion.figure
              key={photo.id}
              initial={reducedMotion ? false : { opacity: 0, y: 20 }}
              whileInView={{ opacity: 1, y: 0 }}
              viewport={{ once: true, amount: 0.15 }}
              transition={{ duration: 0.6, delay: (idx % 3) * 0.08, ease: [0.16, 1, 0.3, 1] }}
              className="mb-8 break-inside-avoid"
            >
              <button
                type="button"
                onClick={() => setLightboxIdx(idx)}
                onMouseEnter={() => onCursorStateChange('EXPAND')}
                onMouseLeave={() => onCursorStateChange(null)}
                aria-label={`Perbesar foto ${photo.title}`}
                className="group block w-full overflow-hidden rounded-2xl bg-[#DCDCD6] focus-visible:outline-2 focus-visible:outline-[#111111]"
              >
                <div className={`w-full overflow-hidden ${photo.aspectClass}`}>
                  <SafeImage
                    src={photo.src}
                    alt={photo.title}
                    style={photo.filter ? { filter: photo.filter } : undefined}
                    className="h-full w-full object-cover transition-transform duration-700 ease-out group-hover:scale-[1.05]"
                  />
                </div>
              </button>
              <figcaption className="mt-3 flex items-baseline justify-between gap-2">
                <div>
                  <span className="font-display text-sm font-bold text-[#111111]">
                    {photo.title}
                  </span>
                  <span className="ml-2 font-mono text-[10px] text-[#5F5F5B]">
                    {photo.genre}
                  </span>
                </div>
                <span className="font-mono text-[10px] tabular-nums text-[#5F5F5B]">
                  {photo.year}
                </span>
              </figcaption>
            </motion.figure>
          ))}
        </div>
      </div>

      {/* Fullscreen Dark Lightbox */}
      <AnimatePresence>
        {activePhoto && lightboxIdx !== null && (
          <motion.div
            key="lightbox"
            role="dialog"
            aria-modal="true"
            aria-label={`Lightbox foto ${activePhoto.title}`}
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            transition={{ duration: 0.25 }}
            onClick={() => setLightboxIdx(null)}
            className="fixed inset-0 z-[90] flex flex-col justify-between bg-[#0B0B0B]/96 p-5 text-[#F5F5F2] md:p-8"
          >
            <div
              className="flex items-center justify-between"
              onClick={(e) => e.stopPropagation()}
            >
              <div className="font-mono text-xs text-[#A8A8A2]">
                <span className="tabular-nums text-[#C7FF45]">
                  {String(lightboxIdx + 1).padStart(2, '0')}
                </span>
                <span className="mx-1.5">/</span>
                <span className="tabular-nums">
                  {String(PHOTOGRAPHY_ITEMS.length).padStart(2, '0')}
                </span>
                <span className="mx-3 hidden sm:inline">·</span>
                <span className="hidden sm:inline">{activePhoto.genre}</span>
              </div>

              <button
                type="button"
                onClick={() => setLightboxIdx(null)}
                aria-label="Tutup lightbox"
                className="inline-flex h-10 w-10 items-center justify-center rounded-full border border-white/25 text-[#F5F5F2] transition-colors hover:bg-[#C7FF45] hover:border-[#C7FF45] hover:text-[#111111]"
              >
                <X className="h-4.5 w-4.5" aria-hidden="true" />
              </button>
            </div>

            <div
              className="relative my-4 flex flex-1 items-center justify-center overflow-hidden"
              onClick={(e) => e.stopPropagation()}
            >
              <button
                type="button"
                onClick={() =>
                  setLightboxIdx(wrapIndex(lightboxIdx - 1, PHOTOGRAPHY_ITEMS.length))
                }
                aria-label="Foto sebelumnya"
                className="absolute left-0 z-10 inline-flex h-12 w-12 items-center justify-center rounded-full bg-black/55 text-[#F5F5F2] transition-colors hover:bg-[#C7FF45] hover:text-[#111111]"
              >
                <ChevronLeft className="h-5 w-5" aria-hidden="true" />
              </button>

              <motion.div
                key={activePhoto.id}
                initial={{ opacity: 0, scale: 0.96 }}
                animate={{ opacity: 1, scale: 1 }}
                transition={{ duration: 0.3, ease: [0.16, 1, 0.3, 1] }}
                className="max-h-[72vh] max-w-[82vw] overflow-hidden rounded-xl"
              >
                <SafeImage
                  src={activePhoto.src}
                  alt={activePhoto.title}
                  className="max-h-[72vh] max-w-full object-contain"
                />
              </motion.div>

              <button
                type="button"
                onClick={() =>
                  setLightboxIdx(wrapIndex(lightboxIdx + 1, PHOTOGRAPHY_ITEMS.length))
                }
                aria-label="Foto berikutnya"
                className="absolute right-0 z-10 inline-flex h-12 w-12 items-center justify-center rounded-full bg-black/55 text-[#F5F5F2] transition-colors hover:bg-[#C7FF45] hover:text-[#111111]"
              >
                <ChevronRight className="h-5 w-5" aria-hidden="true" />
              </button>
            </div>

            <div
              className="flex flex-wrap items-center justify-between gap-3 border-t border-white/15 pt-4"
              onClick={(e) => e.stopPropagation()}
            >
              <div>
                <h3 className="font-display text-lg font-bold text-[#F5F5F2]">
                  {activePhoto.title}
                </h3>
                <p className="font-mono text-[11px] text-[#A8A8A2]">
                  {activePhoto.camera} · {activePhoto.settings}
                </p>
              </div>
              <span className="font-mono text-[11px] text-[#A8A8A2]">
                Tekan ESC untuk menutup
              </span>
            </div>
          </motion.div>
        )}
      </AnimatePresence>
    </section>
  );
}
