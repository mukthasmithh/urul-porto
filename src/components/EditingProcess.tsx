import { useState } from 'react';
import { motion } from 'framer-motion';
import { MoveHorizontal } from 'lucide-react';
import { EDITING_STAGES } from '../data/portfolioData';
import { clampSlider } from '../utils/portfolioHelpers';
import { SafeImage } from './SafeImage';

const COMPARE_IMAGE = '/src/assets/images/project_cinema_frame_1798338945014.jpg';

interface EditingProcessProps {
  reducedMotion: boolean;
}

export function EditingProcess({ reducedMotion }: EditingProcessProps) {
  const [sliderPct, setSliderPct] = useState(50);
  const [activeStageIdx, setActiveStageIdx] = useState(4);
  const activeStage = EDITING_STAGES[activeStageIdx];

  return (
    <section
      id="process"
      aria-labelledby="process-heading"
      className="border-t border-[#D8D8D3] bg-[#F5F5F2] py-20 md:py-28 lg:py-32"
    >
      <div className="mx-auto max-w-[1440px] px-5 md:px-10 lg:px-12">
        <div className="flex flex-col justify-between gap-4 pb-10 md:flex-row md:items-end">
          <div>
            <p className="mb-3 font-mono text-xs text-[#5F5F5B]">07. Proses Kreatif</p>
            <h2
              id="process-heading"
              className="font-display text-[clamp(2.2rem,5vw,4.4rem)] font-extrabold leading-[0.98] tracking-[-0.04em] text-[#111111]"
            >
              From Raw to Final.
            </h2>
          </div>
          <p className="max-w-sm text-sm leading-relaxed text-[#5F5F5B]">
            Geser slider untuk membandingkan tangkapan RAW mentah dengan tahapan color grading pilihan Anda.
          </p>
        </div>

        {/* Interactive Before / After Comparison Slider */}
        <motion.div
          initial={reducedMotion ? false : { opacity: 0, y: 24 }}
          whileInView={{ opacity: 1, y: 0 }}
          viewport={{ once: true, amount: 0.2 }}
          transition={{ duration: 0.7, ease: [0.16, 1, 0.3, 1] }}
          className="relative select-none overflow-hidden rounded-2xl bg-[#111111]"
        >
          <div className="relative aspect-[16/9] w-full">
            {/* Base layer: Selected Stage Output ("After") */}
            <SafeImage
              src={COMPARE_IMAGE}
              alt={`Tahap ${activeStage.title}`}
              style={{
                filter:
                  activeStage.filterCss === 'none' ? undefined : activeStage.filterCss,
              }}
              className="h-full w-full object-cover"
            />

            {/* Clipped Overlay layer: Stage 01 RAW ("Before") */}
            <div
              className="pointer-events-none absolute inset-0 overflow-hidden"
              style={{ clipPath: `inset(0 ${100 - sliderPct}% 0 0)` }}
            >
              <SafeImage
                src={COMPARE_IMAGE}
                alt="Gambar RAW sebelum editing"
                style={{ filter: EDITING_STAGES[0].filterCss }}
                className="h-full w-full object-cover"
              />
            </div>

            {/* Clean Divider Line & Drag Handle */}
            <div
              aria-hidden="true"
              className="pointer-events-none absolute top-0 bottom-0 z-10 w-[2px] -translate-x-1/2 bg-[#C7FF45]"
              style={{ left: `${sliderPct}%` }}
            >
              <div className="absolute top-1/2 left-1/2 flex h-11 w-11 -translate-x-1/2 -translate-y-1/2 items-center justify-center rounded-full bg-[#C7FF45] text-[#111111] shadow-lg">
                <MoveHorizontal className="h-5 w-5" aria-hidden="true" />
              </div>
            </div>

            {/* Corner labels */}
            <span className="pointer-events-none absolute top-4 left-4 rounded bg-black/65 px-2.5 py-1 font-mono text-[10px] font-semibold text-[#F5F5F2]">
              BEFORE · RAW
            </span>
            <span className="pointer-events-none absolute top-4 right-4 rounded bg-[#C7FF45] px-2.5 py-1 font-mono text-[10px] font-semibold text-[#111111]">
              AFTER · {activeStage.badgeText}
            </span>

            {/* Accessible full-surface range input */}
            <label htmlFor="before-after-range" className="sr-only">
              Bandingkan foto sebelum dan sesudah editing
            </label>
            <input
              id="before-after-range"
              type="range"
              min={0}
              max={100}
              value={sliderPct}
              onChange={(e) => setSliderPct(clampSlider(Number(e.target.value)))}
              aria-label="Slider perbandingan before dan after"
              className="compare-slider absolute inset-0 z-20 h-full w-full opacity-0"
            />
          </div>
        </motion.div>

        {/* 5-Stage Selector Strip */}
        <div className="mt-8 grid grid-cols-1 gap-4 border-t border-[#D8D8D3] pt-6 sm:grid-cols-2 lg:grid-cols-5">
          {EDITING_STAGES.map((stage, idx) => {
            const isActive = activeStageIdx === idx;
            return (
              <button
                key={stage.number}
                type="button"
                onClick={() => setActiveStageIdx(idx)}
                className={`group rounded-xl p-4 text-left transition-colors focus-visible:outline-2 focus-visible:outline-[#111111] ${
                  isActive
                    ? 'bg-[#111111] text-[#F5F5F2]'
                    : 'bg-[#EAEAE6] text-[#111111] hover:bg-[#DFDFD9]'
                }`}
              >
                <div className="flex items-center justify-between">
                  <span
                    className={`font-mono text-xs font-semibold tabular-nums ${
                      isActive ? 'text-[#C7FF45]' : 'text-[#5F5F5B]'
                    }`}
                  >
                    {stage.number}
                  </span>
                  <span
                    className={`font-mono text-[10px] ${
                      isActive ? 'text-[#C7FF45]' : 'text-[#5F5F5B]'
                    }`}
                  >
                    {stage.badgeText}
                  </span>
                </div>
                <h3 className="mt-3 font-display text-sm font-bold leading-snug">
                  {stage.title}
                </h3>
                <p
                  className={`mt-2 text-xs leading-relaxed ${
                    isActive ? 'text-[#CFCFC9]' : 'text-[#5F5F5B]'
                  }`}
                >
                  {stage.description}
                </p>
                <p
                  className={`mt-3 font-mono text-[10px] ${
                    isActive ? 'text-[#A3A39D]' : 'text-[#6A6A65]'
                  }`}
                >
                  {stage.technicalNote}
                </p>
              </button>
            );
          })}
        </div>
      </div>
    </section>
  );
}
