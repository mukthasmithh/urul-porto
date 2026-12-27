import { useEffect, useState } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import { Pause, Play, X } from 'lucide-react';
import { VIDEO_ITEMS, type VideoItem } from '../data/portfolioData';
import { SafeImage } from './SafeImage';

interface VideoGalleryProps {
  reducedMotion: boolean;
  onCursorStateChange: (label: string | null) => void;
}

export function VideoGallery({
  reducedMotion,
  onCursorStateChange,
}: VideoGalleryProps) {
  const [activeVideo, setActiveVideo] = useState<VideoItem | null>(null);
  const [isPlaying, setIsPlaying] = useState(true);
  const [elapsedPct, setElapsedPct] = useState(0);

  useEffect(() => {
    if (!activeVideo) return;
    setIsPlaying(true);
    setElapsedPct(0);

    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') setActiveVideo(null);
      if (e.key === ' ') {
        e.preventDefault();
        setIsPlaying((p) => !p);
      }
    };
    window.addEventListener('keydown', onKey);
    document.body.style.overflow = 'hidden';
    return () => {
      window.removeEventListener('keydown', onKey);
      document.body.style.overflow = '';
    };
  }, [activeVideo]);

  useEffect(() => {
    if (!activeVideo || !isPlaying) return;
    const timer = window.setInterval(() => {
      setElapsedPct((prev) => (prev >= 100 ? 0 : prev + 0.8));
    }, 120);
    return () => window.clearInterval(timer);
  }, [activeVideo, isPlaying]);

  return (
    <section
      id="videography"
      aria-labelledby="video-heading"
      className="bg-[#111111] py-20 text-[#F5F5F2] md:py-28 lg:py-32"
    >
      <div className="mx-auto max-w-[1440px] px-5 md:px-10 lg:px-12">
        <div className="flex flex-col justify-between gap-4 border-b border-white/15 pb-10 md:flex-row md:items-end">
          <div>
            <p className="mb-3 font-mono text-xs text-[#C7FF45]">04. Sinematografi &amp; Video</p>
            <h2
              id="video-heading"
              className="font-display text-[clamp(2.2rem,5vw,4.4rem)] font-extrabold leading-[0.98] tracking-[-0.04em]"
            >
              Every Frame Tells a Story.
            </h2>
          </div>
          <p className="max-w-xs text-sm leading-relaxed text-[#A8A8A2]">
            Format sinematik 16:9 dan reels vertikal 9:16. Klik thumbnail untuk membuka pemutar preview fullscreen.
          </p>
        </div>

        {/* Cinematic Gallery — preserves 16:9 and 9:16 aspect ratios */}
        <div className="mt-12 grid grid-cols-1 items-start gap-8 lg:grid-cols-12">
          {VIDEO_ITEMS.map((video, idx) => {
            const colSpan =
              video.aspect === '9:16'
                ? 'lg:col-span-4'
                : idx === 0
                ? 'lg:col-span-8'
                : 'lg:col-span-12';

            const ratioClass =
              video.aspect === '9:16'
                ? 'aspect-[9/16] max-h-[560px]'
                : idx === 0
                ? 'aspect-[16/9]'
                : 'aspect-[21/9]';

            return (
              <motion.article
                key={video.id}
                initial={reducedMotion ? false : { opacity: 0, y: 24 }}
                whileInView={{ opacity: 1, y: 0 }}
                viewport={{ once: true, amount: 0.2 }}
                transition={{ duration: 0.65, delay: idx * 0.08, ease: [0.16, 1, 0.3, 1] }}
                className={`${colSpan} group`}
              >
                <button
                  type="button"
                  onClick={() => setActiveVideo(video)}
                  onMouseEnter={() => onCursorStateChange('PLAY REEL')}
                  onMouseLeave={() => onCursorStateChange(null)}
                  aria-label={`Putar preview video ${video.title}`}
                  className={`relative block w-full overflow-hidden rounded-2xl bg-[#1D1D1D] text-left focus-visible:outline-2 focus-visible:outline-[#C7FF45] ${ratioClass}`}
                >
                  <SafeImage
                    src={video.thumbnail}
                    alt={video.title}
                    className="h-full w-full object-cover transition-transform duration-700 ease-out group-hover:scale-[1.04]"
                  />
                  <div className="absolute inset-0 bg-gradient-to-t from-black/75 via-black/20 to-transparent transition-opacity duration-300 group-hover:from-black/85" />

                  {/* Play Affordance */}
                  <div className="absolute inset-0 flex items-center justify-center">
                    <span className="flex h-16 w-16 items-center justify-center rounded-full bg-[#C7FF45] text-[#111111] shadow-xl transition-transform duration-300 group-hover:scale-110">
                      <Play className="ml-0.5 h-6 w-6 fill-current" aria-hidden="true" />
                    </span>
                  </div>

                  {/* Subtle unboxed corner metadata */}
                  <div className="absolute bottom-5 left-5 right-5 flex items-end justify-between gap-4">
                    <div>
                      <p className="font-mono text-[10px] tracking-wider text-[#C7FF45]">
                        {video.aspect} · {video.category}
                      </p>
                      <h3 className="mt-1 font-display text-xl font-bold text-[#F5F5F2] md:text-2xl">
                        {video.title}
                      </h3>
                    </div>
                    <span className="shrink-0 font-mono text-xs tabular-nums text-[#F5F5F2]">
                      {video.duration}
                    </span>
                  </div>
                </button>

                <p className="mt-3 max-w-2xl text-sm leading-relaxed text-[#A8A8A2]">
                  {video.description}
                </p>
                <p className="mt-1 font-mono text-[11px] text-[#7D7D77]">
                  {video.role} · {video.year}
                </p>
              </motion.article>
            );
          })}
        </div>
      </div>

      {/* Fullscreen Video Preview Modal */}
      <AnimatePresence>
        {activeVideo && (
          <motion.div
            key="video-modal"
            role="dialog"
            aria-modal="true"
            aria-label={`Pemutar video ${activeVideo.title}`}
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            transition={{ duration: 0.25 }}
            className="fixed inset-0 z-[90] flex flex-col justify-between bg-[#050505]/98 p-5 text-[#F5F5F2] md:p-8"
          >
            <div className="flex items-center justify-between">
              <div className="font-mono text-xs text-[#A8A8A2]">
                <span className="text-[#C7FF45]">{activeVideo.number}</span> ·{' '}
                {activeVideo.aspect} · {activeVideo.category}
              </div>
              <button
                type="button"
                onClick={() => setActiveVideo(null)}
                aria-label="Tutup pemutar video"
                className="inline-flex h-10 w-10 items-center justify-center rounded-full border border-white/25 text-[#F5F5F2] transition-colors hover:bg-[#C7FF45] hover:border-[#C7FF45] hover:text-[#111111]"
              >
                <X className="h-4.5 w-4.5" aria-hidden="true" />
              </button>
            </div>

            <div className="my-4 flex flex-1 items-center justify-center overflow-hidden">
              <motion.div
                initial={{ opacity: 0, scale: 0.94 }}
                animate={{ opacity: 1, scale: 1 }}
                exit={{ opacity: 0, scale: 0.96 }}
                transition={{ duration: 0.35, ease: [0.16, 1, 0.3, 1] }}
                className={`relative overflow-hidden rounded-xl bg-black ${
                  activeVideo.aspect === '9:16'
                    ? 'aspect-[9/16] h-[68vh]'
                    : 'aspect-[16/9] w-full max-w-5xl'
                }`}
              >
                <SafeImage
                  src={activeVideo.thumbnail}
                  alt={activeVideo.title}
                  className={`h-full w-full object-cover animate-ken-burns ${
                    isPlaying ? '' : 'animate-ken-burns-paused'
                  }`}
                />
                <div className="absolute inset-0 bg-gradient-to-t from-black/70 via-transparent to-black/25" />

                <div className="absolute bottom-4 left-4 right-4 flex items-center gap-4">
                  <button
                    type="button"
                    onClick={() => setIsPlaying((p) => !p)}
                    aria-label={isPlaying ? 'Jeda preview' : 'Lanjutkan preview'}
                    className="flex h-10 w-10 shrink-0 items-center justify-center rounded-full bg-[#C7FF45] text-[#111111]"
                  >
                    {isPlaying ? (
                      <Pause className="h-4 w-4 fill-current" aria-hidden="true" />
                    ) : (
                      <Play className="ml-0.5 h-4 w-4 fill-current" aria-hidden="true" />
                    )}
                  </button>

                  <div className="flex-1">
                    <div className="h-1 w-full overflow-hidden rounded-full bg-white/25">
                      <div
                        className="h-full origin-left bg-[#C7FF45] transition-transform duration-150"
                        style={{ transform: `scaleX(${elapsedPct / 100})` }}
                      />
                    </div>
                  </div>

                  <span className="shrink-0 font-mono text-[11px] tabular-nums text-[#F5F5F2]">
                    {activeVideo.duration}
                  </span>
                </div>
              </motion.div>
            </div>

            <div className="flex flex-wrap items-end justify-between gap-4 border-t border-white/15 pt-4">
              <div>
                <h3 className="font-display text-xl font-bold">{activeVideo.title}</h3>
                <p className="mt-1 max-w-xl text-sm text-[#A8A8A2]">
                  {activeVideo.description}
                </p>
              </div>
              <p className="font-mono text-[11px] text-[#7D7D77]">
                Preview visual reel · ganti dengan file MP4 Anda di src/data/portfolioData.ts
              </p>
            </div>
          </motion.div>
        )}
      </AnimatePresence>
    </section>
  );
}
