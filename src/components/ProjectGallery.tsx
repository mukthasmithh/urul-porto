import { useEffect, useState } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import { ArrowLeft, ArrowRight, ArrowUpRight, X } from 'lucide-react';
import {
  PROJECT_CATEGORIES,
  SELECTED_PROJECTS,
  type ProjectItem,
} from '../data/portfolioData';
import { filterByCategory, wrapIndex } from '../utils/portfolioHelpers';
import { SafeImage } from './SafeImage';

interface ProjectGalleryProps {
  reducedMotion: boolean;
  onCursorStateChange: (label: string | null) => void;
}

export function ProjectGallery({
  reducedMotion,
  onCursorStateChange,
}: ProjectGalleryProps) {
  const [activeCategory, setActiveCategory] = useState('ALL');
  const [selectedId, setSelectedId] = useState<string | null>(null);

  const visibleProjects = filterByCategory(SELECTED_PROJECTS, activeCategory);
  const selectedIndex = SELECTED_PROJECTS.findIndex((p) => p.id === selectedId);
  const selectedProject: ProjectItem | null =
    selectedIndex >= 0 ? SELECTED_PROJECTS[selectedIndex] : null;

  useEffect(() => {
    if (!selectedProject) return;
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') setSelectedId(null);
      if (e.key === 'ArrowRight') {
        const nextIdx = wrapIndex(selectedIndex + 1, SELECTED_PROJECTS.length);
        setSelectedId(SELECTED_PROJECTS[nextIdx].id);
      }
      if (e.key === 'ArrowLeft') {
        const prevIdx = wrapIndex(selectedIndex - 1, SELECTED_PROJECTS.length);
        setSelectedId(SELECTED_PROJECTS[prevIdx].id);
      }
    };
    window.addEventListener('keydown', onKey);
    document.body.style.overflow = 'hidden';
    return () => {
      window.removeEventListener('keydown', onKey);
      document.body.style.overflow = '';
    };
  }, [selectedProject, selectedIndex]);

  const navigateProject = (dir: 1 | -1) => {
    if (selectedIndex < 0) return;
    const targetIdx = wrapIndex(selectedIndex + dir, SELECTED_PROJECTS.length);
    setSelectedId(SELECTED_PROJECTS[targetIdx].id);
  };

  return (
    <section
      id="work"
      aria-labelledby="work-heading"
      className="border-t border-[#D8D8D3] bg-[#F5F5F2] py-20 md:py-28 lg:py-32"
    >
      <div className="mx-auto max-w-[1440px] px-5 md:px-10 lg:px-12">
        {/* Section Header */}
        <div className="flex flex-col justify-between gap-6 border-b border-[#D8D8D3] pb-10 lg:flex-row lg:items-end">
          <div>
            <p className="mb-3 font-mono text-xs text-[#5F5F5B]">02. Portofolio Pilihan</p>
            <h2
              id="work-heading"
              className="font-display text-[clamp(2.4rem,5.5vw,4.8rem)] font-extrabold leading-[0.96] tracking-[-0.04em] text-[#111111]"
            >
              Selected Works
            </h2>
          </div>
          <p className="max-w-sm text-sm leading-relaxed text-[#5F5F5B] md:text-base">
            Pilihan karya dari berbagai eksplorasi visual, fotografi, sinematografi, dan proses kreatif.
          </p>
        </div>

        {/* Interactive Category Filter Controls */}
        <div
          role="tablist"
          aria-label="Filter kategori proyek"
          className="mt-8 flex items-center gap-2 overflow-x-auto pb-2"
        >
          {PROJECT_CATEGORIES.map((cat) => {
            const active = activeCategory === cat.id;
            return (
              <button
                key={cat.id}
                type="button"
                role="tab"
                aria-selected={active}
                onClick={() => setActiveCategory(cat.id)}
                className={`inline-flex shrink-0 items-center gap-2 whitespace-nowrap rounded-full px-4 py-2 text-xs font-semibold transition-colors focus-visible:outline-2 focus-visible:outline-[#111111] ${
                  active
                    ? 'bg-[#111111] text-[#F5F5F2]'
                    : 'bg-[#EAEAE6] text-[#4E4E4A] hover:bg-[#DFDFD9] hover:text-[#111111]'
                }`}
              >
                <span className="font-mono text-[10px] opacity-70 tabular-nums">
                  {cat.index}
                </span>
                {cat.label}
              </button>
            );
          })}
        </div>

        {/* Asymmetric Editorial Showcase Grid */}
        <div className="mt-12 grid grid-cols-1 gap-x-8 gap-y-14 md:grid-cols-12">
          <AnimatePresence mode="popLayout">
            {visibleProjects.map((project, idx) => {
              // Alternate editorial column spans when viewing all works
              const colSpan =
                activeCategory !== 'ALL'
                  ? 'md:col-span-6'
                  : idx % 3 === 0
                  ? 'md:col-span-7'
                  : idx % 3 === 1
                  ? 'md:col-span-5'
                  : 'md:col-span-12';

              const imgHeightClass =
                activeCategory !== 'ALL'
                  ? 'aspect-[4/3]'
                  : idx % 3 === 2
                  ? 'aspect-[16/8]'
                  : idx % 3 === 0
                  ? 'aspect-[4/3]'
                  : 'aspect-[3/4]';

              return (
                <motion.article
                  layout
                  key={project.id}
                  initial={reducedMotion ? false : { opacity: 0, y: 28 }}
                  whileInView={{ opacity: 1, y: 0 }}
                  exit={{ opacity: 0, scale: 0.98 }}
                  viewport={{ once: true, amount: 0.15 }}
                  transition={{ duration: 0.65, ease: [0.16, 1, 0.3, 1] }}
                  className={`${colSpan} group flex flex-col`}
                >
                  <button
                    type="button"
                    onClick={() => setSelectedId(project.id)}
                    onMouseEnter={() => onCursorStateChange('VIEW PROJECT')}
                    onMouseLeave={() => onCursorStateChange(null)}
                    aria-label={`Buka detail proyek ${project.title}`}
                    className="relative block w-full overflow-hidden rounded-2xl bg-[#EAEAE6] text-left focus-visible:outline-2 focus-visible:outline-[#111111]"
                  >
                    <div className={`w-full overflow-hidden ${imgHeightClass}`}>
                      <SafeImage
                        src={project.image}
                        alt={project.title}
                        style={project.imageFilter ? { filter: project.imageFilter } : undefined}
                        className="h-full w-full object-cover transition-transform duration-700 ease-out group-hover:scale-[1.04]"
                      />
                    </div>
                  </button>

                  {/* Clean unboxed editorial metadata */}
                  <div className="mt-5 flex flex-col justify-between gap-3 border-b border-[#D8D8D3] pb-5 sm:flex-row sm:items-end">
                    <div className="max-w-xl">
                      <div className="mb-1.5 flex items-center gap-2 font-mono text-[11px] text-[#5F5F5B]">
                        <span className="tabular-nums text-[#111111] font-medium">
                          {project.number}
                        </span>
                        <span aria-hidden="true">/</span>
                        <span>{project.category}</span>
                        <span aria-hidden="true">·</span>
                        <span className="tabular-nums">{project.year}</span>
                      </div>
                      <h3 className="font-display text-2xl font-bold tracking-tight text-[#111111] md:text-3xl">
                        {project.title}
                      </h3>
                      <p className="mt-2 text-sm leading-relaxed text-[#5F5F5B]">
                        {project.shortDescription}
                      </p>
                    </div>

                    <button
                      type="button"
                      onClick={() => setSelectedId(project.id)}
                      className="inline-flex shrink-0 items-center gap-1.5 whitespace-nowrap self-start rounded-full border border-[#111111] px-4 py-2 text-xs font-semibold text-[#111111] transition-colors hover:bg-[#C7FF45] hover:border-[#C7FF45] sm:self-end focus-visible:outline-2 focus-visible:outline-[#111111]"
                    >
                      View Project
                      <ArrowUpRight className="h-3.5 w-3.5" aria-hidden="true" />
                    </button>
                  </div>
                </motion.article>
              );
            })}
          </AnimatePresence>
        </div>

        {visibleProjects.length === 0 && (
          <div className="py-20 text-center">
            <p className="font-display text-xl font-semibold text-[#111111]">
              Belum ada proyek pada kategori ini.
            </p>
            <button
              type="button"
              onClick={() => setActiveCategory('ALL')}
              className="mt-4 rounded-full bg-[#111111] px-5 py-2 text-xs font-semibold text-[#F5F5F2]"
            >
              Tampilkan Semua Karya
            </button>
          </div>
        )}
      </div>

      {/* Project Detail Editorial Modal */}
      <AnimatePresence>
        {selectedProject && (
          <motion.div
            key="project-modal"
            role="dialog"
            aria-modal="true"
            aria-labelledby="project-modal-title"
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            transition={{ duration: 0.25 }}
            className="fixed inset-0 z-[80] overflow-y-auto bg-[#F5F5F2] text-[#111111]"
          >
            {/* Sticky Modal Header */}
            <div className="sticky top-0 z-10 border-b border-[#D8D8D3] bg-[#F5F5F2]/95">
              <div className="mx-auto flex h-16 max-w-[1440px] items-center justify-between px-5 md:px-10 lg:px-12">
                <div className="flex items-center gap-3 font-mono text-xs text-[#5F5F5B]">
                  <span className="tabular-nums text-[#111111] font-semibold">
                    {selectedProject.number}
                  </span>
                  <span aria-hidden="true">/</span>
                  <span className="truncate">{selectedProject.category}</span>
                </div>
                <button
                  type="button"
                  onClick={() => setSelectedId(null)}
                  aria-label="Tutup detail proyek"
                  className="inline-flex items-center gap-1.5 whitespace-nowrap rounded-full border border-[#111111] px-4 py-1.5 text-xs font-semibold text-[#111111] transition-colors hover:bg-[#111111] hover:text-[#F5F5F2]"
                >
                  <X className="h-3.5 w-3.5" aria-hidden="true" />
                  Tutup
                </button>
              </div>
            </div>

            <motion.div
              key={selectedProject.id}
              initial={{ opacity: 0, y: 20 }}
              animate={{ opacity: 1, y: 0 }}
              exit={{ opacity: 0, y: -12 }}
              transition={{ duration: 0.4, ease: [0.16, 1, 0.3, 1] }}
              className="mx-auto max-w-[1440px] px-5 py-10 md:px-10 md:py-16 lg:px-12"
            >
              <div className="max-w-4xl">
                <p className="font-mono text-xs text-[#5F5F5B]">
                  {selectedProject.client} · {selectedProject.year}
                </p>
                <h3
                  id="project-modal-title"
                  className="mt-3 font-display text-[clamp(2.2rem,5vw,4.5rem)] font-extrabold leading-[0.98] tracking-[-0.03em]"
                >
                  {selectedProject.title}
                </h3>
              </div>

              <div className="mt-10 overflow-hidden rounded-2xl bg-[#EAEAE6]">
                <SafeImage
                  src={selectedProject.image}
                  alt={selectedProject.title}
                  style={
                    selectedProject.imageFilter
                      ? { filter: selectedProject.imageFilter }
                      : undefined
                  }
                  className={
                    selectedProject.aspect === 'portrait'
                      ? 'mx-auto max-h-[72vh] w-auto object-contain py-6'
                      : 'max-h-[68vh] w-full object-cover'
                  }
                />
              </div>

              <div className="mt-14 grid grid-cols-1 gap-10 border-b border-[#D8D8D3] pb-14 lg:grid-cols-12">
                <div className="space-y-8 lg:col-span-8">
                  <div>
                    <h4 className="font-mono text-xs text-[#5F5F5B]">Project Overview</h4>
                    <p className="mt-2 text-lg leading-relaxed text-[#111111]">
                      {selectedProject.overview}
                    </p>
                  </div>
                  <div className="grid grid-cols-1 gap-8 md:grid-cols-2">
                    <div>
                      <h4 className="font-mono text-xs text-[#5F5F5B]">Creative Concept</h4>
                      <p className="mt-2 text-sm leading-relaxed text-[#4E4E4A]">
                        {selectedProject.concept}
                      </p>
                    </div>
                    <div>
                      <h4 className="font-mono text-xs text-[#5F5F5B]">Editing Process</h4>
                      <p className="mt-2 text-sm leading-relaxed text-[#4E4E4A]">
                        {selectedProject.editingProcess}
                      </p>
                    </div>
                  </div>
                  <div>
                    <h4 className="font-mono text-xs text-[#5F5F5B]">Final Result</h4>
                    <p className="mt-2 text-sm leading-relaxed text-[#4E4E4A]">
                      {selectedProject.finalResult}
                    </p>
                  </div>
                </div>

                <aside className="lg:col-span-4 lg:border-l lg:border-[#D8D8D3] lg:pl-8">
                  <h4 className="font-mono text-xs text-[#5F5F5B]">Deliverables</h4>
                  <ul className="mt-4 divide-y divide-[#D8D8D3]">
                    {selectedProject.deliverables.map((item) => (
                      <li key={item} className="py-3 text-sm font-medium text-[#111111]">
                        {item}
                      </li>
                    ))}
                  </ul>
                </aside>
              </div>

              {/* Project Gallery */}
              <div className="mt-14">
                <h4 className="mb-6 font-mono text-xs text-[#5F5F5B]">Image Gallery</h4>
                <div className="grid grid-cols-1 gap-8 md:grid-cols-2">
                  {selectedProject.gallery.map((g, i) => (
                    <figure key={i}>
                      <div className="overflow-hidden rounded-2xl bg-[#EAEAE6]">
                        <SafeImage
                          src={g.src}
                          alt={g.caption}
                          style={g.filter ? { filter: g.filter } : undefined}
                          className="aspect-[4/3] w-full object-cover"
                        />
                      </div>
                      <figcaption className="mt-3 font-mono text-[11px] text-[#5F5F5B]">
                        {g.caption}
                      </figcaption>
                    </figure>
                  ))}
                </div>
              </div>

              {/* Previous / Next Project Navigation */}
              <div className="mt-16 flex items-center justify-between border-t border-[#D8D8D3] pt-8">
                <button
                  type="button"
                  onClick={() => navigateProject(-1)}
                  className="inline-flex items-center gap-2 whitespace-nowrap font-display text-lg font-bold text-[#111111] transition-colors hover:opacity-65 md:text-2xl"
                >
                  <ArrowLeft className="h-5 w-5" aria-hidden="true" />
                  Previous Project
                </button>
                <button
                  type="button"
                  onClick={() => navigateProject(1)}
                  className="inline-flex items-center gap-2 whitespace-nowrap font-display text-lg font-bold text-[#111111] transition-colors hover:opacity-65 md:text-2xl"
                >
                  Next Project
                  <ArrowRight className="h-5 w-5" aria-hidden="true" />
                </button>
              </div>
            </motion.div>
          </motion.div>
        )}
      </AnimatePresence>
    </section>
  );
}
