import { useState } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import { Minus, Plus } from 'lucide-react';
import { SERVICES_LIST } from '../data/portfolioData';

interface ServicesProps {
  reducedMotion: boolean;
}

export function Services({ reducedMotion }: ServicesProps) {
  const [openIndex, setOpenIndex] = useState<number>(0);

  return (
    <section
      id="services"
      aria-labelledby="services-heading"
      className="border-t border-[#D8D8D3] bg-[#F5F5F2] py-20 md:py-28 lg:py-32"
    >
      <div className="mx-auto max-w-[1440px] px-5 md:px-10 lg:px-12">
        <div className="flex flex-col justify-between gap-4 pb-10 md:flex-row md:items-end">
          <div>
            <p className="mb-3 font-mono text-xs text-[#5F5F5B]">05. Layanan Kreatif</p>
            <h2
              id="services-heading"
              className="font-display text-[clamp(2.2rem,5vw,4.4rem)] font-extrabold leading-[0.98] tracking-[-0.04em] text-[#111111]"
            >
              Creative Services
            </h2>
          </div>
          <p className="max-w-sm text-sm leading-relaxed text-[#5F5F5B]">
            Pendekatan multidisiplin dari konsep visual hingga eksekusi akhir yang siap dipublikasikan.
          </p>
        </div>

        <div className="border-t border-[#111111]">
          {SERVICES_LIST.map((service, idx) => {
            const isOpen = openIndex === idx;
            return (
              <motion.div
                key={service.number}
                initial={reducedMotion ? false : { opacity: 0, y: 18 }}
                whileInView={{ opacity: 1, y: 0 }}
                viewport={{ once: true, amount: 0.2 }}
                transition={{ duration: 0.55, delay: idx * 0.05, ease: [0.16, 1, 0.3, 1] }}
                className="border-b border-[#D8D8D3]"
              >
                <button
                  type="button"
                  onClick={() => setOpenIndex(isOpen ? -1 : idx)}
                  aria-expanded={isOpen}
                  className="group flex w-full items-center justify-between gap-6 py-7 text-left transition-colors hover:bg-[#EAEAE6]/60 md:px-4 md:py-9 focus-visible:outline-2 focus-visible:outline-[#111111]"
                >
                  <div className="flex items-baseline gap-5 md:gap-12">
                    <span className="font-display text-3xl font-extrabold tabular-nums text-[#777777] transition-colors group-hover:text-[#111111] md:text-5xl">
                      {service.number}
                    </span>
                    <span className="font-display text-2xl font-extrabold tracking-tight text-[#111111] md:text-4xl lg:text-5xl">
                      {service.title}
                    </span>
                  </div>

                  <span
                    className={`inline-flex h-10 w-10 shrink-0 items-center justify-center rounded-full border transition-colors ${
                      isOpen
                        ? 'border-[#111111] bg-[#C7FF45] text-[#111111]'
                        : 'border-[#C8C8C1] text-[#111111] group-hover:border-[#111111]'
                    }`}
                  >
                    {isOpen ? (
                      <Minus className="h-4 w-4" aria-hidden="true" />
                    ) : (
                      <Plus className="h-4 w-4" aria-hidden="true" />
                    )}
                  </span>
                </button>

                <AnimatePresence initial={false}>
                  {isOpen && (
                    <motion.div
                      initial={{ height: 0, opacity: 0 }}
                      animate={{ height: 'auto', opacity: 1 }}
                      exit={{ height: 0, opacity: 0 }}
                      transition={{ duration: 0.32, ease: [0.16, 1, 0.3, 1] }}
                      className="overflow-hidden"
                    >
                      <div className="grid grid-cols-1 gap-6 pb-8 pl-0 md:grid-cols-12 md:px-4 md:pb-10">
                        <div className="md:col-start-2 md:col-span-6">
                          <p className="text-base leading-relaxed text-[#4E4E4A]">
                            {service.description}
                          </p>
                        </div>
                        <div className="md:col-span-5 md:text-right">
                          <p className="font-mono text-[11px] text-[#5F5F5B]">Scope Utama</p>
                          <p className="mt-1.5 text-sm font-semibold text-[#111111]">
                            {service.deliverables}
                          </p>
                        </div>
                      </div>
                    </motion.div>
                  )}
                </AnimatePresence>
              </motion.div>
            );
          })}
        </div>
      </div>
    </section>
  );
}
