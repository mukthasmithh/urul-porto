import { motion } from 'framer-motion';
import { ArrowUpRight } from 'lucide-react';
import { CREATOR_PROFILE } from '../data/portfolioData';
import { SafeImage } from './SafeImage';

interface AboutProps {
  onNavigate: (id: string) => void;
  reducedMotion: boolean;
}

export function About({ onNavigate, reducedMotion }: AboutProps) {
  return (
    <section
      id="about"
      aria-labelledby="about-heading"
      className="border-t border-[#D8D8D3] bg-[#EAEAE6] py-20 md:py-28 lg:py-32"
    >
      <div className="mx-auto max-w-[1440px] px-5 md:px-10 lg:px-12">
        <div className="grid grid-cols-1 items-stretch gap-10 lg:grid-cols-12 lg:gap-16">
          {/* Portrait with editorial mask reveal */}
          <motion.div
            initial={reducedMotion ? false : { clipPath: 'inset(10% 0% 0% 0%)', opacity: 0 }}
            whileInView={{ clipPath: 'inset(0% 0% 0% 0%)', opacity: 1 }}
            viewport={{ once: true, amount: 0.25 }}
            transition={{ duration: 0.85, ease: [0.16, 1, 0.3, 1] }}
            className="lg:col-span-5"
          >
            <div className="relative h-full overflow-hidden rounded-2xl bg-[#DCDCD6]">
              <SafeImage
                src={CREATOR_PROFILE.portrait}
                alt={`Foto profil ${CREATOR_PROFILE.fullName}`}
                className="aspect-[3/4] h-full w-full object-cover object-top transition-transform duration-700 hover:scale-[1.03] lg:aspect-auto"
              />
            </div>
          </motion.div>

          {/* Editorial copy & metadata */}
          <div className="flex flex-col justify-between lg:col-span-7">
            <div>
              <p className="mb-4 font-mono text-xs text-[#5F5F5B]">
                01. Tentang Kreator
              </p>
              <motion.h2
                id="about-heading"
                initial={reducedMotion ? false : { opacity: 0, y: 24 }}
                whileInView={{ opacity: 1, y: 0 }}
                viewport={{ once: true, amount: 0.25 }}
                transition={{ duration: 0.7, ease: [0.16, 1, 0.3, 1] }}
                className="font-display text-[clamp(2rem,4.4vw,3.9rem)] font-extrabold leading-[1.02] tracking-[-0.03em] text-[#111111]"
              >
                Di balik setiap karya, ada sebuah cerita.
              </motion.h2>

              <motion.div
                initial={reducedMotion ? false : { opacity: 0, y: 18 }}
                whileInView={{ opacity: 1, y: 0 }}
                viewport={{ once: true, amount: 0.25 }}
                transition={{ duration: 0.7, delay: 0.12, ease: [0.16, 1, 0.3, 1] }}
                className="mt-7 max-w-xl space-y-4 text-base leading-relaxed text-[#4E4E4A] md:text-lg"
              >
                {CREATOR_PROFILE.aboutParagraphs.map((p, idx) => (
                  <p key={idx}>{p}</p>
                ))}
              </motion.div>

              <div className="mt-9">
                <button
                  type="button"
                  onClick={() => onNavigate('experience')}
                  className="inline-flex items-center gap-2 whitespace-nowrap rounded-full border border-[#111111] px-5 py-2.5 text-sm font-semibold text-[#111111] transition-colors hover:bg-[#111111] hover:text-[#F5F5F2] focus-visible:outline-2 focus-visible:outline-[#111111]"
                >
                  Lihat Perjalanan &amp; Pengalaman
                  <ArrowUpRight className="h-4 w-4" aria-hidden="true" />
                </button>
              </div>
            </div>

            {/* Clean unboxed editorial fact strip */}
            <dl className="mt-12 grid grid-cols-1 gap-6 border-t border-[#CECEC7] pt-7 sm:grid-cols-3">
              <div>
                <dt className="font-mono text-[11px] text-[#5F5F5B]">Mulai Berkarya</dt>
                <dd className="mt-1 font-display text-2xl font-bold tabular-nums text-[#111111]">
                  {CREATOR_PROFILE.startedYear}
                </dd>
              </div>
              <div>
                <dt className="font-mono text-[11px] text-[#5F5F5B]">Bidang Keahlian</dt>
                <dd className="mt-1 text-sm font-semibold leading-snug text-[#111111]">
                  Graphic Design, Photography &amp; Videography
                </dd>
              </div>
              <div>
                <dt className="font-mono text-[11px] text-[#5F5F5B]">Lokasi</dt>
                <dd className="mt-1 text-sm font-semibold leading-snug text-[#111111]">
                  {CREATOR_PROFILE.location}
                </dd>
              </div>
            </dl>
          </div>
        </div>
      </div>
    </section>
  );
}
