import { motion } from 'framer-motion';
import { CREATIVE_VALUES } from '../data/portfolioData';

interface CreativeValuesProps {
  reducedMotion: boolean;
}

export function CreativeValues({ reducedMotion }: CreativeValuesProps) {
  return (
    <section
      id="values"
      aria-labelledby="values-heading"
      className="border-t border-[#D8D8D3] bg-[#EAEAE6] py-20 md:py-28 lg:py-32"
    >
      <div className="mx-auto max-w-[1440px] px-5 md:px-10 lg:px-12">
        <div className="mb-14 max-w-3xl">
          <p className="mb-3 font-mono text-xs text-[#5F5F5B]">08. Nilai &amp; Prinsip</p>
          <h2
            id="values-heading"
            className="font-display text-[clamp(2.2rem,5.2vw,4.5rem)] font-extrabold leading-[0.98] tracking-[-0.04em] text-[#111111]"
          >
            What Drives My Creativity.
          </h2>
        </div>

        <div className="grid grid-cols-1 gap-x-10 gap-y-12 border-t border-[#111111] pt-10 md:grid-cols-2">
          {CREATIVE_VALUES.map((val, idx) => (
            <motion.div
              key={val.number}
              initial={reducedMotion ? false : { opacity: 0, y: 22 }}
              whileInView={{ opacity: 1, y: 0 }}
              viewport={{ once: true, amount: 0.25 }}
              transition={{ duration: 0.6, delay: idx * 0.08, ease: [0.16, 1, 0.3, 1] }}
              className="flex flex-col border-b border-[#CECEC7] pb-8"
            >
              <span className="font-mono text-xs font-medium tabular-nums text-[#5F5F5B]">
                {val.number}
              </span>
              <h3 className="mt-3 font-display text-3xl font-extrabold tracking-tight text-[#111111] md:text-4xl">
                {val.title}
              </h3>
              <p className="mt-3 max-w-md text-base leading-relaxed text-[#4E4E4A]">
                {val.description}
              </p>
            </motion.div>
          ))}
        </div>
      </div>
    </section>
  );
}
