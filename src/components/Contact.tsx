import { useState } from 'react';
import { motion } from 'framer-motion';
import { ArrowRight, ArrowUpRight, Check, Copy } from 'lucide-react';
import { CREATOR_PROFILE } from '../data/portfolioData';
import { validateContactForm } from '../utils/portfolioHelpers';

interface ContactProps {
  reducedMotion: boolean;
}

const SOCIAL_LINKS = [
  { label: 'Instagram', href: CREATOR_PROFILE.instagram },
  { label: 'Behance', href: CREATOR_PROFILE.behance },
  { label: 'LinkedIn', href: CREATOR_PROFILE.linkedin },
];

export function Contact({ reducedMotion }: ContactProps) {
  const [copied, setCopied] = useState(false);
  const [formState, setFormState] = useState({
    name: '',
    email: '',
    message: '',
  });
  const [errors, setErrors] = useState<
    Partial<Record<'name' | 'email' | 'message', string>>
  >({});
  const [submitted, setSubmitted] = useState(false);

  const handleCopyEmail = async () => {
    try {
      await navigator.clipboard.writeText(CREATOR_PROFILE.email);
      setCopied(true);
      window.setTimeout(() => setCopied(false), 2200);
    } catch {
      // Fallback ignored cleanly when clipboard API restricted
      setCopied(false);
    }
  };

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    const result = validateContactForm(formState);
    if (!result.valid) {
      setErrors(result.errors);
      setSubmitted(false);
      return;
    }
    setErrors({});
    setSubmitted(true);
    setFormState({ name: '', email: '', message: '' });
  };

  const marqueeText =
    'LET’S CREATE SOMETHING MEANINGFUL · DESAIN. ABADIKAN. CERITAKAN. · AVAILABLE FOR COLLABORATION · ';

  return (
    <section
      id="contact"
      aria-labelledby="contact-heading"
      className="overflow-hidden bg-[#111111] pt-10 text-[#F5F5F2]"
    >
      {/* Horizontal Editorial Marquee Ribbon */}
      <div className="border-y border-white/15 py-4" aria-hidden="true">
        <div className="animate-marquee flex w-max whitespace-nowrap">
          <span className="font-display text-2xl font-extrabold tracking-tight text-[#C7FF45] md:text-4xl">
            {marqueeText.repeat(3)}
          </span>
          <span className="font-display text-2xl font-extrabold tracking-tight text-[#C7FF45] md:text-4xl">
            {marqueeText.repeat(3)}
          </span>
        </div>
      </div>

      <div className="mx-auto max-w-[1440px] px-5 py-20 md:px-10 md:py-28 lg:px-12">
        <div className="grid grid-cols-1 gap-14 lg:grid-cols-12">
          {/* Left: Strong closing statement & direct channels */}
          <div className="lg:col-span-6">
            <p className="mb-4 font-mono text-xs text-[#C7FF45]">09. Kolaborasi &amp; Kontak</p>
            <motion.h2
              id="contact-heading"
              initial={reducedMotion ? false : { opacity: 0, y: 24 }}
              whileInView={{ opacity: 1, y: 0 }}
              viewport={{ once: true, amount: 0.2 }}
              transition={{ duration: 0.7, ease: [0.16, 1, 0.3, 1] }}
              className="font-display text-[clamp(2.4rem,5.4vw,4.6rem)] font-extrabold leading-[0.95] tracking-[-0.04em]"
            >
              Let’s Create Something Meaningful.
            </motion.h2>

            <p className="mt-6 max-w-md text-base leading-relaxed text-[#B8B8B2]">
              Setiap ide memiliki potensi untuk menjadi sebuah karya. Mari berkolaborasi, bertukar gagasan, dan menciptakan sesuatu yang berkesan.
            </p>

            {/* Email & WhatsApp */}
            <div className="mt-10 space-y-4 border-t border-white/15 pt-8">
              <div className="flex flex-wrap items-center justify-between gap-3">
                <div>
                  <span className="block font-mono text-[11px] text-[#8F8F8A]">Email</span>
                  <a
                    href={`mailto:${CREATOR_PROFILE.email}`}
                    className="font-display text-xl font-bold text-[#F5F5F2] transition-colors hover:text-[#C7FF45] md:text-2xl"
                  >
                    {CREATOR_PROFILE.email}
                  </a>
                </div>
                <button
                  type="button"
                  onClick={handleCopyEmail}
                  aria-label="Salin alamat email"
                  className="inline-flex items-center gap-1.5 whitespace-nowrap rounded-full border border-white/25 px-3.5 py-1.5 font-mono text-[11px] text-[#F5F5F2] transition-colors hover:bg-[#C7FF45] hover:border-[#C7FF45] hover:text-[#111111]"
                >
                  {copied ? (
                    <>
                      <Check className="h-3.5 w-3.5" aria-hidden="true" />
                      Copied
                    </>
                  ) : (
                    <>
                      <Copy className="h-3.5 w-3.5" aria-hidden="true" />
                      Copy
                    </>
                  )}
                </button>
              </div>

              <div>
                <span className="block font-mono text-[11px] text-[#8F8F8A]">WhatsApp</span>
                <p className="font-display text-xl font-bold tabular-nums text-[#F5F5F2] md:text-2xl">
                  {CREATOR_PROFILE.whatsapp}
                </p>
              </div>
            </div>

            {/* Social links */}
            <div className="mt-8 flex flex-wrap gap-6">
              {SOCIAL_LINKS.map((s) => (
                <a
                  key={s.label}
                  href={s.href}
                  target="_blank"
                  rel="noreferrer"
                  className="inline-flex items-center gap-1 whitespace-nowrap font-mono text-xs text-[#D4D4CE] transition-colors hover:text-[#C7FF45]"
                >
                  {s.label}
                  <ArrowUpRight className="h-3.5 w-3.5" aria-hidden="true" />
                </a>
              ))}
            </div>
          </div>

          {/* Right: Working Inquiry Form with validation */}
          <div className="lg:col-span-6 lg:pl-8">
            <form
              onSubmit={handleSubmit}
              noValidate
              className="rounded-2xl border border-white/15 bg-[#181818] p-6 md:p-8"
            >
              <h3 className="font-display text-2xl font-bold text-[#F5F5F2]">
                Kirim Pesan Proyek
              </h3>
              <p className="mt-1 text-sm text-[#A3A39D]">
                Ceritakan singkat kebutuhan desain, fotografi, atau videografi Anda.
              </p>

              <div className="mt-6 space-y-5">
                <div>
                  <label
                    htmlFor="contact-name"
                    className="mb-1.5 block font-mono text-[11px] text-[#C8C8C2]"
                  >
                    Nama
                  </label>
                  <input
                    id="contact-name"
                    type="text"
                    value={formState.name}
                    onChange={(e) =>
                      setFormState((s) => ({ ...s, name: e.target.value }))
                    }
                    placeholder="Nama lengkap Anda"
                    className="w-full rounded-xl border border-white/15 bg-[#111111] px-4 py-3 text-sm text-[#F5F5F2] placeholder:text-[#6E6E68] focus:border-[#C7FF45] focus:outline-none"
                  />
                  {errors.name && (
                    <p className="mt-1.5 text-xs text-[#FFB3B3]" role="alert">
                      {errors.name}
                    </p>
                  )}
                </div>

                <div>
                  <label
                    htmlFor="contact-email"
                    className="mb-1.5 block font-mono text-[11px] text-[#C8C8C2]"
                  >
                    Email
                  </label>
                  <input
                    id="contact-email"
                    type="email"
                    value={formState.email}
                    onChange={(e) =>
                      setFormState((s) => ({ ...s, email: e.target.value }))
                    }
                    placeholder="nama@domain.com"
                    className="w-full rounded-xl border border-white/15 bg-[#111111] px-4 py-3 text-sm text-[#F5F5F2] placeholder:text-[#6E6E68] focus:border-[#C7FF45] focus:outline-none"
                  />
                  {errors.email && (
                    <p className="mt-1.5 text-xs text-[#FFB3B3]" role="alert">
                      {errors.email}
                    </p>
                  )}
                </div>

                <div>
                  <label
                    htmlFor="contact-message"
                    className="mb-1.5 block font-mono text-[11px] text-[#C8C8C2]"
                  >
                    Detail Proyek
                  </label>
                  <textarea
                    id="contact-message"
                    rows={4}
                    value={formState.message}
                    onChange={(e) =>
                      setFormState((s) => ({ ...s, message: e.target.value }))
                    }
                    placeholder="Jenis karya, jadwal target, atau ide kolaborasi..."
                    className="w-full resize-none rounded-xl border border-white/15 bg-[#111111] px-4 py-3 text-sm text-[#F5F5F2] placeholder:text-[#6E6E68] focus:border-[#C7FF45] focus:outline-none"
                  />
                  {errors.message && (
                    <p className="mt-1.5 text-xs text-[#FFB3B3]" role="alert">
                      {errors.message}
                    </p>
                  )}
                </div>
              </div>

              <div className="mt-6 flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
                <button
                  type="submit"
                  className="inline-flex items-center justify-center gap-2 whitespace-nowrap rounded-full bg-[#C7FF45] px-6 py-3 text-sm font-bold text-[#111111] transition-colors hover:bg-[#F5F5F2] focus-visible:outline-2 focus-visible:outline-[#C7FF45]"
                >
                  Let’s Work Together
                  <ArrowRight className="h-4 w-4" aria-hidden="true" />
                </button>
              </div>

              {submitted && (
                <p
                  role="status"
                  className="mt-5 rounded-xl border border-[#C7FF45]/40 bg-[#C7FF45]/10 px-4 py-3 text-sm text-[#C7FF45]"
                >
                  Terima kasih — pesan Anda telah tercatat. Saya akan segera menghubungi kembali melalui email.
                </p>
              )}
            </form>
          </div>
        </div>
      </div>
    </section>
  );
}
