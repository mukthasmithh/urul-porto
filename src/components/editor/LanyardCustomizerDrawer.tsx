import { useRef } from 'react';
import { AnimatePresence, motion } from 'framer-motion';
import { RotateCcw, Upload, X, SlidersHorizontal } from 'lucide-react';
import {
  BUILTIN_IMAGES,
  CLIP_COLOR_SWATCHES,
  LANYARD_TEMPLATES,
  type LanyardConfig,
  type LanyardTemplateId,
} from '../../types/editorTypes';
import { compressImageFile } from '../../utils/siteStorage';

export interface SiteAccentPreset {
  id: string;
  label: string;
  accent: string;
  accentInk: string;
}

export const SITE_ACCENT_PRESETS: SiteAccentPreset[] = [
  { id: 'signal-red', label: 'Signal Red', accent: '#FF2E1A', accentInk: '#FFFFFF' },
  { id: 'acid-lime', label: 'Acid Lime', accent: '#C7FF45', accentInk: '#0B0B0C' },
  { id: 'electric-cobalt', label: 'Cobalt', accent: '#2563EB', accentInk: '#FFFFFF' },
  { id: 'obsidian', label: 'Mono', accent: '#111111', accentInk: '#FFFFFF' },
];

export interface CustomizerProfileSlice {
  fullName: string;
  role: string;
  portrait: string;
}

interface LanyardCustomizerDrawerProps {
  open: boolean;
  onClose: () => void;
  lanyard: LanyardConfig;
  profile: CustomizerProfileSlice;
  activeAccentId: string;
  onChangeAccent: (preset: SiteAccentPreset) => void;
  onUpdateLanyard: (patch: Partial<LanyardConfig>) => void;
  onUpdateProfile: (patch: Partial<CustomizerProfileSlice>) => void;
  onReset: () => void;
  onOpenStudioEditor?: () => void;
}

const STRAP_COLORS = [
  { label: 'Red', hex: '#FF2E1A', text: '#FFFFFF' },
  { label: 'Black', hex: '#111113', text: '#F5F5F2' },
  { label: 'Cobalt', hex: '#1D4ED8', text: '#FFFFFF' },
  { label: 'Silver', hex: '#E5E7EB', text: '#0F172A' },
  { label: 'Olive', hex: '#273021', text: '#C7FF45' },
];

export function LanyardCustomizerDrawer({
  open,
  onClose,
  lanyard,
  profile,
  activeAccentId,
  onChangeAccent,
  onUpdateLanyard,
  onUpdateProfile,
  onReset,
  onOpenStudioEditor,
}: LanyardCustomizerDrawerProps) {
  const fileInputRef = useRef<HTMLInputElement>(null);

  const handleTemplateSelect = (templateId: LanyardTemplateId) => {
    const found = LANYARD_TEMPLATES.find((t) => t.id === templateId);
    if (!found) return;
    onUpdateLanyard({
      template: templateId,
      ...found.defaults,
    });
  };

  const handleUploadPortrait = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    e.target.value = '';
    if (!file) return;
    try {
      const compressed = await compressImageFile(file, { maxDim: 1200, quality: 0.84 });
      onUpdateProfile({ portrait: compressed });
    } catch {
      // ignore decode error
    }
  };

  return (
    <AnimatePresence>
      {open && (
        <>
          <motion.div
            key="customizer-backdrop"
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            transition={{ duration: 0.2 }}
            onClick={onClose}
            className="fixed inset-0 z-[80] bg-black/25"
            aria-hidden="true"
          />

          <motion.aside
            key="customizer-panel"
            role="dialog"
            aria-modal="true"
            aria-label="Kustomisasi lanyard 3D"
            initial={{ x: '100%' }}
            animate={{ x: 0 }}
            exit={{ x: '100%' }}
            transition={{ duration: 0.32, ease: [0.16, 1, 0.3, 1] }}
            className="fixed top-0 right-0 bottom-0 z-[90] flex w-full max-w-[380px] flex-col border-l border-[#E2E2DC] bg-[#FAFAFA] text-[#0B0B0C] shadow-2xl"
          >
            <div className="flex items-center justify-between border-b border-[#E5E5DF] px-5 py-4">
              <div className="flex items-center gap-2">
                <SlidersHorizontal className="h-4 w-4 text-[#555550]" aria-hidden="true" />
                <h2 className="font-display text-base font-bold tracking-tight">
                  Customize Lanyard
                </h2>
              </div>
              <button
                type="button"
                onClick={onClose}
                aria-label="Tutup panel kustomisasi"
                className="inline-flex h-8 w-8 items-center justify-center rounded-full border border-[#E2E2DC] text-[#0B0B0C] transition-colors hover:bg-[#0B0B0C] hover:text-white"
              >
                <X className="h-4 w-4" aria-hidden="true" />
              </button>
            </div>

            <div className="flex-1 space-y-7 overflow-y-auto px-5 py-5">
              {/* Site Accent Color */}
              <div>
                <p className="mb-2.5 text-xs font-semibold text-[#3F3F3B]">
                  Site Accent Theme
                </p>
                <div className="grid grid-cols-2 gap-2">
                  {SITE_ACCENT_PRESETS.map((preset) => {
                    const active = activeAccentId === preset.id;
                    return (
                      <button
                        key={preset.id}
                        type="button"
                        onClick={() => onChangeAccent(preset)}
                        className={`flex items-center gap-2.5 rounded-lg border px-3 py-2 text-left text-xs font-medium transition-colors ${
                          active
                            ? 'border-[#0B0B0C] bg-[#0B0B0C] text-white'
                            : 'border-[#E2E2DC] bg-white text-[#0B0B0C] hover:border-[#0B0B0C]'
                        }`}
                      >
                        <span
                          className="h-3.5 w-3.5 shrink-0 rounded-full border border-black/15"
                          style={{ backgroundColor: preset.accent }}
                          aria-hidden="true"
                        />
                        <span className="truncate">{preset.label}</span>
                      </button>
                    );
                  })}
                </div>
              </div>

              {/* Pass Template Selector */}
              <div>
                <p className="mb-2.5 text-xs font-semibold text-[#3F3F3B]">
                  Pass Card Template
                </p>
                <div className="grid grid-cols-2 gap-2">
                  {LANYARD_TEMPLATES.map((tpl) => {
                    const active = lanyard.template === tpl.id;
                    return (
                      <button
                        key={tpl.id}
                        type="button"
                        onClick={() => handleTemplateSelect(tpl.id)}
                        className={`flex flex-col rounded-lg border px-3 py-2.5 text-left transition-colors ${
                          active
                            ? 'border-[#0B0B0C] bg-[#0B0B0C] text-white'
                            : 'border-[#E2E2DC] bg-white text-[#0B0B0C] hover:border-[#999990]'
                        }`}
                      >
                        <span className="text-xs font-semibold leading-tight">{tpl.name}</span>
                        <span
                          className={`mt-1 line-clamp-1 text-[10px] ${
                            active ? 'text-white/70' : 'text-[#666660]'
                          }`}
                        >
                          {tpl.description}
                        </span>
                      </button>
                    );
                  })}
                </div>
              </div>

              {/* Card Identity */}
              <div className="space-y-3 border-t border-[#E5E5DF] pt-5">
                <p className="text-xs font-semibold text-[#3F3F3B]">Pass Details</p>

                <div>
                  <label htmlFor="cust-name" className="mb-1 block text-[11px] text-[#5F5F5B]">
                    Full Name
                  </label>
                  <input
                    id="cust-name"
                    type="text"
                    value={lanyard.cardName || profile.fullName}
                    onChange={(e) => onUpdateLanyard({ cardName: e.target.value })}
                    className="w-full rounded-lg border border-[#DADAD3] bg-white px-3 py-2 text-xs text-[#0B0B0C] focus:border-[#0B0B0C] focus:outline-none"
                  />
                </div>

                <div>
                  <label htmlFor="cust-role" className="mb-1 block text-[11px] text-[#5F5F5B]">
                    Role / Title
                  </label>
                  <input
                    id="cust-role"
                    type="text"
                    value={lanyard.cardRole || profile.role}
                    onChange={(e) => onUpdateLanyard({ cardRole: e.target.value })}
                    className="w-full rounded-lg border border-[#DADAD3] bg-white px-3 py-2 text-xs text-[#0B0B0C] focus:border-[#0B0B0C] focus:outline-none"
                  />
                </div>

                <div className="grid grid-cols-2 gap-2.5">
                  <div>
                    <label htmlFor="cust-badge" className="mb-1 block text-[11px] text-[#5F5F5B]">
                      Badge Label
                    </label>
                    <input
                      id="cust-badge"
                      type="text"
                      value={lanyard.badgeLabel}
                      onChange={(e) => onUpdateLanyard({ badgeLabel: e.target.value })}
                      className="w-full rounded-lg border border-[#DADAD3] bg-white px-3 py-2 text-xs text-[#0B0B0C] focus:border-[#0B0B0C] focus:outline-none"
                    />
                  </div>
                  <div>
                    <label htmlFor="cust-year" className="mb-1 block text-[11px] text-[#5F5F5B]">
                      Edition / Year
                    </label>
                    <input
                      id="cust-year"
                      type="text"
                      value={lanyard.badgeYear}
                      onChange={(e) => onUpdateLanyard({ badgeYear: e.target.value })}
                      className="w-full rounded-lg border border-[#DADAD3] bg-white px-3 py-2 text-xs text-[#0B0B0C] focus:border-[#0B0B0C] focus:outline-none"
                    />
                  </div>
                </div>

                <div>
                  <label htmlFor="cust-strap" className="mb-1 block text-[11px] text-[#5F5F5B]">
                    Strap Text
                  </label>
                  <input
                    id="cust-strap"
                    type="text"
                    value={lanyard.strapText}
                    onChange={(e) => onUpdateLanyard({ strapText: e.target.value })}
                    className="w-full rounded-lg border border-[#DADAD3] bg-white px-3 py-2 text-xs text-[#0B0B0C] focus:border-[#0B0B0C] focus:outline-none"
                  />
                </div>
              </div>

              {/* Strap & Hardware Finish */}
              <div className="space-y-4 border-t border-[#E5E5DF] pt-5">
                <div>
                  <p className="mb-2 text-[11px] font-medium text-[#5F5F5B]">Strap Color</p>
                  <div className="flex flex-wrap items-center gap-2">
                    {STRAP_COLORS.map((c) => {
                      const active = lanyard.strapBgColor.toLowerCase() === c.hex.toLowerCase();
                      return (
                        <button
                          key={c.hex}
                          type="button"
                          onClick={() =>
                            onUpdateLanyard({ strapBgColor: c.hex, strapTextColor: c.text })
                          }
                          aria-label={`Strap ${c.label}`}
                          title={c.label}
                          className={`h-8 w-8 rounded-full border-2 transition-transform ${
                            active ? 'scale-110 border-[#0B0B0C]' : 'border-transparent ring-1 ring-black/15'
                          }`}
                          style={{ backgroundColor: c.hex }}
                        />
                      );
                    })}
                  </div>
                </div>

                <div>
                  <p className="mb-2 text-[11px] font-medium text-[#5F5F5B]">Clasp Metal Finish</p>
                  <div className="flex flex-wrap items-center gap-2">
                    {CLIP_COLOR_SWATCHES.map((c) => {
                      const active = lanyard.clipColor.toLowerCase() === c.hex.toLowerCase();
                      return (
                        <button
                          key={c.hex}
                          type="button"
                          onClick={() => onUpdateLanyard({ clipColor: c.hex })}
                          aria-label={`Clip ${c.label}`}
                          title={c.label}
                          className={`h-8 w-8 rounded-full border-2 transition-transform ${
                            active ? 'scale-110 border-[#0B0B0C]' : 'border-transparent ring-1 ring-black/15'
                          }`}
                          style={{ backgroundColor: c.hex }}
                        />
                      );
                    })}
                  </div>
                </div>
              </div>

              {/* Portrait Picker */}
              <div className="space-y-3 border-t border-[#E5E5DF] pt-5">
                <div className="flex items-center justify-between">
                  <p className="text-xs font-semibold text-[#3F3F3B]">Card Portrait</p>
                  <button
                    type="button"
                    onClick={() => fileInputRef.current?.click()}
                    className="inline-flex items-center gap-1.5 text-[11px] font-semibold text-[#0B0B0C] underline-offset-4 hover:underline"
                  >
                    <Upload className="h-3.5 w-3.5" aria-hidden="true" />
                    Upload Photo
                  </button>
                  <input
                    ref={fileInputRef}
                    type="file"
                    accept="image/*"
                    onChange={handleUploadPortrait}
                    className="hidden"
                  />
                </div>
                <div className="grid grid-cols-3 gap-2">
                  {BUILTIN_IMAGES.map((img) => {
                    const active = profile.portrait === img.src;
                    return (
                      <button
                        key={img.src}
                        type="button"
                        onClick={() => onUpdateProfile({ portrait: img.src })}
                        title={img.label}
                        className={`overflow-hidden rounded-md border-2 transition-opacity ${
                          active ? 'border-[#0B0B0C]' : 'border-transparent opacity-75 hover:opacity-100'
                        }`}
                      >
                        <img
                          src={img.src}
                          alt={img.label}
                          className="aspect-[3/4] w-full object-cover object-top"
                        />
                      </button>
                    );
                  })}
                </div>
              </div>

              {/* Physics Sliders */}
              <div className="space-y-3 border-t border-[#E5E5DF] pt-5">
                <p className="text-xs font-semibold text-[#3F3F3B]">Swing Physics</p>
                <label className="block">
                  <span className="mb-1 flex items-center justify-between text-[11px] text-[#5F5F5B]">
                    <span>Gravity</span>
                    <span className="font-mono tabular-nums text-[#0B0B0C]">
                      {lanyard.gravity.toFixed(1)}
                    </span>
                  </span>
                  <input
                    type="range"
                    min={8}
                    max={28}
                    step={0.5}
                    value={lanyard.gravity}
                    onChange={(e) => onUpdateLanyard({ gravity: parseFloat(e.target.value) })}
                    className="w-full accent-[#0B0B0C]"
                  />
                </label>

                <label className="block">
                  <span className="mb-1 flex items-center justify-between text-[11px] text-[#5F5F5B]">
                    <span>Damping</span>
                    <span className="font-mono tabular-nums text-[#0B0B0C]">
                      {lanyard.damping.toFixed(3)}
                    </span>
                  </span>
                  <input
                    type="range"
                    min={0.92}
                    max={0.99}
                    step={0.005}
                    value={lanyard.damping}
                    onChange={(e) => onUpdateLanyard({ damping: parseFloat(e.target.value) })}
                    className="w-full accent-[#0B0B0C]"
                  />
                </label>
              </div>
            </div>

            <div className="flex items-center justify-between gap-2 border-t border-[#E5E5DF] bg-white px-5 py-3.5">
              <button
                type="button"
                onClick={onReset}
                className="inline-flex items-center gap-1.5 rounded-full border border-[#D4D4CE] px-3.5 py-2 text-xs font-medium text-[#3F3F3B] transition-colors hover:bg-[#F2F2EE] hover:text-[#0B0B0C]"
              >
                <RotateCcw className="h-3.5 w-3.5" aria-hidden="true" />
                Reset
              </button>
              {onOpenStudioEditor && (
                <button
                  type="button"
                  onClick={() => {
                    onClose();
                    onOpenStudioEditor();
                  }}
                  className="inline-flex items-center gap-1.5 rounded-full bg-[#0B0B0C] px-4 py-2 text-xs font-semibold text-white transition-opacity hover:opacity-85"
                >
                  Open Full Studio
                </button>
              )}
            </div>
          </motion.aside>
        </>
      )}
    </AnimatePresence>
  );
}
