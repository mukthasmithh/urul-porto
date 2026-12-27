import { motion } from 'framer-motion';
import { EXPERIENCE_ITEMS } from '../data/portfolioData';
import { SafeImage } from './SafeImage';

interface OrganizationProps {
  reducedMotion: boolean;
}

export function Organization({ reducedMotion }: OrganizationProps) {
  return (
    <section
      id="experience"
      aria-labelledby="experience-heading"
      className="border-t border-[#D8D8D3] bg-[#EAEAE6] py-20 md:py-28 lg:py-32"
    >
      <div className="mx-auto max-w-[1440px] px-5 md:px-10 lg:px-12">
        <div className="flex flex-col justify-between gap-4 border-b border-[#CECEC7] pb-10 md:flex-row md:items-end">
          <div>
            <p className="mb-3 font-mono text-xs text-[#5F5F5B]">06. Organisasi &amp; Kontribusi</p>
            <h2
              id="experience-heading"
              className="font-display text-[clamp(2.2rem,5vw,4.4rem)] font-extrabold leading-[0.98] tracking-[-0.04em] text-[#111111]"
            >
              Experience &amp; Contribution
            </h2>
          </div>
          <p className="max-w-sm text-sm leading-relaxed text-[#5F5F5B]">
            Templat riwayat organisasi yang dapat Anda sesuaikan langsung pada file data portofolio dengan pengalaman asli Anda.
          </p>
        </div>

        {/* Vertical Editorial Timeline */}
        <div className="relative mt-14">
          {/* Animated Timeline Vertical Line */}
          <motion.div
            initial={reducedMotion ? false : { scaleY: 0 }}
            whileInView={{ scaleY: 1 }}
            viewport={{ once: true, amount: 0.15 }}
            transition={{ duration: 0.9, ease: [0.16, 1, 0.3, 1] }}
            aria-hidden="true"
            className="absolute top-0 bottom-0 left-[7px] hidden w-px origin-top bg-[#111111]/25 md:block"
          />

          <div className="space-y-14">
            {EXPERIENCE_ITEMS.map((item, idx) => (
              <motion.article
                key={item.id}
                initial={reducedMotion ? false : { opacity: 0, y: 24 }}
                whileInView={{ opacity: 1, y: 0 }}
                viewport={{ once: true, amount: 0.2 }}
                transition={{ duration: 0.65, delay: idx * 0.08, ease: [0.16, 1, 0.3, 1] }}
                className="relative grid grid-cols-1 gap-6 md:grid-cols-12 md:pl-10"
              >
                {/* Timeline node */}
                <span
                  aria-hidden="true"
                  className="absolute top-2 left-0 hidden h-[15px] w-[15px] rounded-full border-2 border-[#111111] bg-[#C7FF45] md:block"
                />

                <div className="md:col-span-3">
                  <p className="font-mono text-xs font-semibold tabular-nums text-[#111111]">
                    {item.period}
                  </p>
                  <p className="mt-1 font-mono text-[11px] text-[#5F5F5B]">{item.role}</p>
                </div>

                <div className="md:col-span-5">
                  <h3 className="font-display text-2xl font-bold tracking-tight text-[#111111]">
                    {item.organization}
                  </h3>
                  <p className="mt-3 text-sm leading-relaxed text-[#4E4E4A] md:text-base">
                    {item.description}
                  </p>
                  <p className="mt-4 border-t border-[#CECEC7] pt-3 font-mono text-[11px] text-[#5F5F5B]">
                    {item.contribution}
                  </p>
                </div>

                <div className="md:col-span-4">
                  <div className="overflow-hidden rounded-xl bg-[#DCDCD6]">
                    <SafeImage
                      src={item.image}
                      alt={`Dokumentasi ${item.organization}`}
                      className="aspect-[16/10] w-full object-cover transition-transform duration-700 hover:scale-[1.04]"
                    />
                  </div>
                </div>
              </motion.article>
            ))}
          </div>
        </div>
      </div>
    </section>
  );
}
