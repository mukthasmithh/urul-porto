import { useEffect, useState } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import { CREATOR_PROFILE } from '../data/portfolioData';

interface LoadingScreenProps {
  onComplete: () => void;
  skip?: boolean;
}

export function LoadingScreen({ onComplete, skip = false }: LoadingScreenProps) {
  const [progress, setProgress] = useState(skip ? 100 : 0);
  const [visible, setVisible] = useState(!skip);

  useEffect(() => {
    if (skip) {
      onComplete();
      return;
    }

    let current = 0;
    const interval = window.setInterval(() => {
      current += Math.floor(Math.random() * 16) + 12;
      if (current >= 100) {
        current = 100;
        setProgress(100);
        window.clearInterval(interval);
        window.setTimeout(() => {
          setVisible(false);
          onComplete();
        }, 260);
      } else {
        setProgress(current);
      }
    }, 55);

    return () => window.clearInterval(interval);
  }, [skip, onComplete]);

  return (
    <AnimatePresence>
      {visible && (
        <motion.div
          key="loader"
          initial={{ clipPath: 'inset(0% 0% 0% 0%)' }}
          exit={{ clipPath: 'inset(0% 0% 100% 0%)' }}
          transition={{ duration: 0.65, ease: [0.76, 0, 0.24, 1] }}
          className="fixed inset-0 z-[100] flex flex-col justify-between bg-[#111111] px-6 py-8 text-[#F5F5F2] md:px-12 md:py-10"
          aria-live="polite"
          aria-label="Loading portfolio"
        >
          <div className="flex items-center justify-between font-mono text-xs text-[#A3A39D]">
            <span>{CREATOR_PROFILE.fullName.toUpperCase()}</span>
            <span>{CREATOR_PROFILE.editionCode}</span>
          </div>

          <div className="max-w-3xl">
            <motion.p
              initial={{ opacity: 0, y: 16 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ duration: 0.45, ease: [0.16, 1, 0.3, 1] }}
              className="font-display text-4xl font-extrabold tracking-tight md:text-6xl"
            >
              {CREATOR_PROFILE.tagline}
            </motion.p>
            <p className="mt-3 font-mono text-xs text-[#C7FF45]">
              {CREATOR_PROFILE.disciplines}
            </p>
          </div>

          <div>
            <div className="mb-3 flex items-end justify-between">
              <span className="font-mono text-[11px] text-[#A3A39D]">
                Memuat pengalaman interaktif
              </span>
              <span className="font-display text-5xl font-extrabold tabular-nums tracking-tight md:text-7xl">
                {String(progress).padStart(3, '0')}%
              </span>
            </div>
            <div className="h-[2px] w-full overflow-hidden bg-white/15">
              <div
                className="h-full origin-left bg-[#C7FF45] transition-transform duration-150 ease-out"
                style={{ transform: `scaleX(${progress / 100})` }}
              />
            </div>
          </div>
        </motion.div>
      )}
    </AnimatePresence>
  );
}
