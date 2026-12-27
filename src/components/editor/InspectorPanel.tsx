import {
  ArrowDown,
  ArrowUp,
  Copy,
  Eye,
  EyeOff,
  Lock,
  Monitor,
  Plus,
  RotateCcw,
  Smartphone,
  Trash2,
  Unlock,
} from 'lucide-react';
import {
  BODY_FONTS,
  BUILTIN_IMAGES,
  CLIP_COLOR_SWATCHES,
  COLLAB_COLOR_PALETTES,
  DEFAULT_IMAGE_EFFECTS,
  DEFAULT_RESPONSIVE_LAYOUT,
  DEFAULT_SECTION_DEVICE_OVERRIDE,
  DEFAULT_SECTION_STYLE,
  GRADIENT_PRESETS,
  HEADING_FONTS,
  IMAGE_FILTER_PRESETS,
  LANYARD_TEMPLATES,
  SECTION_ANIMATION_OPTIONS,
  SECTION_GRADIENT_PRESETS,
  SECTION_KEYS,
  THEME_PRESETS,
  TRANSPARENT_GRADIENT_PRESETS,
  type BackgroundImageConfig,
  type DeviceKey,
  type GradientBackgroundConfig,
  type ImageEffects,
  type LayerId,
  type OverlayLayer,
  type PortfolioEditorState,
  type ResponsiveLayoutConfig,
  type SectionDeviceOverride,
  type SectionKey,
  type SectionStyleConfig,
  type ThemeConfig,
  type TransparentGradientConfig,
} from '../../types/editorTypes';
import {
  buildColorGradientCss,
  buildSectionBackgroundCss,
  buildTransparentGradientCss,
  getActiveDevice,
  resolveOverlayForDevice,
} from '../../utils/editorHelpers';
import { PROJECT_CATEGORIES } from '../../data/portfolioData';
import { ImagePickerField } from './ImagePickerField';

interface InspectorPanelProps {
  state: PortfolioEditorState;
  selectedLayer: LayerId;
  onChange: (updater: (prev: PortfolioEditorState) => PortfolioEditorState) => void;
  onResetTheme: () => void;
  viewportMode: 'desktop' | 'tablet' | 'mobile';
  onChangeViewportMode: (mode: 'desktop' | 'tablet' | 'mobile') => void;
}

const LAYER_TITLES: Record<LayerId, { label: string; subtitle: string }> = {
  theme: { label: 'Theme & Style', subtitle: 'Warna, font, radius & efek foto' },
  lanyard: { label: '3D Lanyard', subtitle: 'Template, bg foto, warna, teks & fisika' },
  overlays: { label: 'Overlay Layers', subtitle: 'Tambah foto menimpa & atur posisi' },
  hero: { label: 'Hero Section', subtitle: 'Headline, subheadline & CTA' },
  about: { label: 'About & Profile', subtitle: 'Identitas, bio & foto kreator' },
  work: { label: 'Selected Works', subtitle: 'Daftar proyek & gambar' },
  photography: { label: 'Photography', subtitle: 'Galeri foto editorial' },
  videography: { label: 'Videography', subtitle: 'Reel & metadata video' },
  services: { label: 'Services', subtitle: 'Layanan & deliverables' },
  experience: { label: 'Experience', subtitle: 'Peran & organisasi' },
  process: { label: 'Editing Process', subtitle: 'Before / after slider' },
  values: { label: 'Creative Values', subtitle: 'Prinsip kerja utama' },
  contact: { label: 'Contact & Footer', subtitle: 'Ajakan kolaborasi & sosial' },
};

const PER_IMAGE_FILTER_OPTIONS = [
  { label: 'Default (Global)', value: '' },
  { label: 'B&W High Contrast', value: 'grayscale(100%) contrast(120%)' },
  { label: 'Warm Film', value: 'sepia(24%) saturate(118%) contrast(105%)' },
  { label: 'Cool Editorial', value: 'hue-rotate(15deg) saturate(82%) contrast(94%)' },
  { label: 'Vivid Pop', value: 'saturate(150%) contrast(114%)' },
  { label: 'Soft Fade', value: 'brightness(106%) contrast(86%) saturate(85%)' },
];

function SectionBlock({
  title,
  children,
}: {
  title: string;
  children: React.ReactNode;
}) {
  return (
    <div className="space-y-3 border-b border-white/10 px-4 py-4">
      <h3 className="text-[11px] font-semibold uppercase tracking-[0.12em] text-neutral-300">
        {title}
      </h3>
      {children}
    </div>
  );
}

function TextInput({
  label,
  value,
  onChange,
  placeholder,
}: {
  label: string;
  value: string;
  onChange: (val: string) => void;
  placeholder?: string;
}) {
  return (
    <label className="block space-y-1">
      <span className="text-[11px] text-neutral-400">{label}</span>
      <input
        type="text"
        value={value}
        onChange={(e) => onChange(e.target.value)}
        placeholder={placeholder}
        className="w-full rounded-md border border-white/10 bg-[#101012] px-2.5 py-1.5 text-[12px] text-neutral-100 placeholder:text-neutral-600 focus:border-blue-500 focus:outline-none"
      />
    </label>
  );
}

function TextArea({
  label,
  value,
  onChange,
  rows = 3,
}: {
  label: string;
  value: string;
  onChange: (val: string) => void;
  rows?: number;
}) {
  return (
    <label className="block space-y-1">
      <span className="text-[11px] text-neutral-400">{label}</span>
      <textarea
        value={value}
        rows={rows}
        onChange={(e) => onChange(e.target.value)}
        className="w-full resize-y rounded-md border border-white/10 bg-[#101012] px-2.5 py-1.5 text-[12px] leading-relaxed text-neutral-100 placeholder:text-neutral-600 focus:border-blue-500 focus:outline-none"
      />
    </label>
  );
}

function ColorField({
  label,
  value,
  onChange,
}: {
  label: string;
  value: string;
  onChange: (hex: string) => void;
}) {
  return (
    <div className="flex items-center justify-between gap-2">
      <span className="text-[11px] text-neutral-400">{label}</span>
      <div className="flex items-center gap-1.5">
        <input
          type="color"
          value={value.startsWith('#') && value.length === 7 ? value : '#111111'}
          onChange={(e) => onChange(e.target.value)}
          className="h-6 w-7 cursor-pointer overflow-hidden rounded border border-white/15 bg-transparent p-0"
          aria-label={`Color picker ${label}`}
        />
        <input
          type="text"
          value={value}
          onChange={(e) => onChange(e.target.value)}
          className="w-[74px] rounded border border-white/10 bg-[#101012] px-2 py-1 font-mono text-[10px] uppercase text-neutral-200 focus:border-blue-500 focus:outline-none"
          aria-label={`Hex ${label}`}
        />
      </div>
    </div>
  );
}

function SliderField({
  label,
  value,
  min,
  max,
  step = 1,
  unit = '',
  onChange,
}: {
  label: string;
  value: number;
  min: number;
  max: number;
  step?: number;
  unit?: string;
  onChange: (v: number) => void;
}) {
  return (
    <div className="space-y-1">
      <div className="flex items-center justify-between text-[11px]">
        <span className="text-neutral-400">{label}</span>
        <span className="font-mono text-[10px] tabular-nums text-neutral-300">
          {value}
          {unit}
        </span>
      </div>
      <input
        type="range"
        min={min}
        max={max}
        step={step}
        value={value}
        onChange={(e) => onChange(parseFloat(e.target.value))}
        className="w-full cursor-pointer accent-[#C7FF45]"
        aria-label={label}
      />
    </div>
  );
}

function isSectionKey(layer: LayerId): layer is SectionKey {
  return (SECTION_KEYS as readonly string[]).includes(layer);
}

function SectionAppearanceBlock({
  sectionKey,
  state,
  activeDevice,
  onChange,
}: {
  sectionKey: SectionKey;
  state: PortfolioEditorState;
  activeDevice: DeviceKey;
  onChange: (updater: (prev: PortfolioEditorState) => PortfolioEditorState) => void;
}) {
  const rawStyle = state.sectionStyles?.[sectionKey];
  const style: SectionStyleConfig = {
    ...DEFAULT_SECTION_STYLE,
    ...(rawStyle || {}),
    desktop: {
      ...DEFAULT_SECTION_DEVICE_OVERRIDE,
      ...(rawStyle?.desktop || {}),
    },
    mobile: {
      ...DEFAULT_SECTION_DEVICE_OVERRIDE,
      ...(rawStyle?.mobile || {}),
    },
  };
  const devOverride: SectionDeviceOverride = style[activeDevice];
  const deviceLabel = activeDevice === 'mobile' ? 'HP' : 'Desktop';

  const patch = (next: Partial<SectionStyleConfig>) =>
    onChange((prev) => {
      const cur = prev.sectionStyles?.[sectionKey];
      return {
        ...prev,
        sectionStyles: {
          ...prev.sectionStyles,
          [sectionKey]: {
            ...DEFAULT_SECTION_STYLE,
            ...(cur || {}),
            desktop: {
              ...DEFAULT_SECTION_DEVICE_OVERRIDE,
              ...(cur?.desktop || {}),
            },
            mobile: {
              ...DEFAULT_SECTION_DEVICE_OVERRIDE,
              ...(cur?.mobile || {}),
            },
            ...next,
          },
        },
      };
    });

  const patchDevice = (next: Partial<SectionDeviceOverride>) =>
    patch({
      [activeDevice]: {
        ...devOverride,
        ...next,
      },
    } as Partial<SectionStyleConfig>);

  const gradPreview = buildSectionBackgroundCss(style);

  return (
    <>
      <SectionBlock title="Warna & Gradasi Page">
        <div className="space-y-2.5">
          <div className="flex items-center justify-between gap-2">
            <span className="text-[11px] text-neutral-400">Warna Solid</span>
            <div className="flex items-center gap-1.5">
              <input
                type="color"
                value={
                  style.bgColor.startsWith('#') && style.bgColor.length === 7
                    ? style.bgColor
                    : state.theme.background
                }
                onChange={(e) =>
                  patch({ bgColor: e.target.value, gradientEnabled: false })
                }
                className="h-6 w-7 cursor-pointer overflow-hidden rounded border border-white/15 bg-transparent p-0"
                aria-label="Warna solid section"
              />
              <button
                type="button"
                onClick={() => patch({ bgColor: '', gradientEnabled: false })}
                className="rounded border border-white/10 bg-[#101012] px-2 py-1 text-[10px] text-neutral-400 hover:text-white"
              >
                Transparan
              </button>
            </div>
          </div>

          <label className="flex cursor-pointer items-center justify-between pt-0.5">
            <span className="text-[11px] font-medium text-neutral-300">
              Gradasi Warna Page
            </span>
            <input
              type="checkbox"
              checked={style.gradientEnabled}
              onChange={(e) => patch({ gradientEnabled: e.target.checked })}
              className="h-4 w-4 accent-[#C7FF45]"
            />
          </label>

          {gradPreview !== 'none' && (
            <div
              className="h-7 w-full rounded-md border border-white/15"
              style={{ backgroundImage: gradPreview }}
            />
          )}

          <div className="grid grid-cols-2 gap-1.5">
            {SECTION_GRADIENT_PRESETS.map((preset) => (
              <button
                key={preset.name}
                type="button"
                onClick={() => patch({ ...preset.config, gradientEnabled: true, bgColor: '' })}
                className="rounded-md border border-white/10 bg-[#101012] px-2 py-1.5 text-left text-[10px] font-medium text-neutral-300 transition-colors hover:border-[#C7FF45]/60 hover:text-white"
              >
                {preset.name}
              </button>
            ))}
          </div>

          {style.gradientEnabled && (
            <div className="space-y-2 rounded-md border border-white/10 bg-[#101012] p-2.5">
              <div className="grid grid-cols-2 gap-1">
                {(['linear', 'radial'] as const).map((t) => (
                  <button
                    key={t}
                    type="button"
                    onClick={() => patch({ gradientType: t })}
                    className={`rounded border px-2 py-1 text-[10px] font-medium capitalize ${
                      style.gradientType === t
                        ? 'border-[#C7FF45] bg-[#C7FF45]/10 text-white'
                        : 'border-white/10 text-neutral-400 hover:text-white'
                    }`}
                  >
                    {t}
                  </button>
                ))}
              </div>
              {style.gradientType === 'linear' && (
                <>
                  <label className="flex cursor-pointer items-center justify-between pt-0.5">
                    <span className="text-[11px] font-medium text-neutral-300">
                      Auto-Rotasi saat Scroll
                    </span>
                    <input
                      type="checkbox"
                      checked={style.scrollRotateEnabled}
                      onChange={(e) =>
                        patch({ scrollRotateEnabled: e.target.checked })
                      }
                      className="h-3.5 w-3.5 accent-[#C7FF45]"
                    />
                  </label>
                  {style.scrollRotateEnabled ? (
                    <>
                      <SliderField
                        label="Sudut Awal Scroll"
                        value={style.scrollAngleStart}
                        min={0}
                        max={360}
                        unit="°"
                        onChange={(scrollAngleStart) =>
                          patch({ scrollAngleStart })
                        }
                      />
                      <SliderField
                        label="Sudut Akhir Scroll"
                        value={style.scrollAngleEnd}
                        min={0}
                        max={360}
                        unit="°"
                        onChange={(scrollAngleEnd) =>
                          patch({ scrollAngleEnd })
                        }
                      />
                    </>
                  ) : (
                    <SliderField
                      label="Sudut"
                      value={style.gradientAngle}
                      min={0}
                      max={360}
                      unit="°"
                      onChange={(gradientAngle) => patch({ gradientAngle })}
                    />
                  )}
                </>
              )}
              <ColorField
                label="Awal"
                value={style.gradientStart}
                onChange={(gradientStart) => patch({ gradientStart })}
              />
              <label className="flex cursor-pointer items-center justify-between">
                <span className="text-[11px] text-neutral-400">Warna Tengah</span>
                <input
                  type="checkbox"
                  checked={style.useMidColor}
                  onChange={(e) => patch({ useMidColor: e.target.checked })}
                  className="h-3.5 w-3.5 accent-[#C7FF45]"
                />
              </label>
              {style.useMidColor && (
                <ColorField
                  label="Tengah"
                  value={style.gradientMid}
                  onChange={(gradientMid) => patch({ gradientMid })}
                />
              )}
              <ColorField
                label="Akhir"
                value={style.gradientEnd}
                onChange={(gradientEnd) => patch({ gradientEnd })}
              />
            </div>
          )}
        </div>
      </SectionBlock>

      <SectionBlock title="Kolaborasi Warna & BG Teks">
        <div className="grid grid-cols-2 gap-1.5">
          {COLLAB_COLOR_PALETTES.map((pal) => (
            <button
              key={pal.name}
              type="button"
              onClick={() =>
                patch({
                  bgColor: pal.bgColor,
                  gradientEnabled: false,
                  textColor: pal.textColor,
                  accentColor: pal.accentColor,
                  textBgColor: pal.textBgColor,
                })
              }
              className="flex items-center justify-between gap-1 rounded-md border border-white/10 bg-[#101012] px-2 py-1.5 text-[10px] text-neutral-300 hover:border-white/30 hover:text-white"
            >
              <span className="truncate">{pal.name}</span>
              <span className="flex shrink-0 items-center gap-0.5">
                <span
                  className="h-2.5 w-2.5 rounded-full border border-white/20"
                  style={{ background: pal.bgColor }}
                />
                <span
                  className="h-2.5 w-2.5 rounded-full border border-white/20"
                  style={{ background: pal.accentColor }}
                />
              </span>
            </button>
          ))}
        </div>

        <ColorField
          label="Warna Teks"
          value={style.textColor || state.theme.ink}
          onChange={(textColor) => patch({ textColor })}
        />
        <ColorField
          label="Warna Aksen"
          value={style.accentColor || state.theme.accent}
          onChange={(accentColor) => patch({ accentColor })}
        />

        <label className="flex cursor-pointer items-center justify-between pt-0.5">
          <span className="text-[11px] font-medium text-neutral-300">
            Background di Belakang Judul
          </span>
          <input
            type="checkbox"
            checked={style.textBgEnabled}
            onChange={(e) => patch({ textBgEnabled: e.target.checked })}
            className="h-4 w-4 accent-[#C7FF45]"
          />
        </label>

        {style.textBgEnabled && (
          <ColorField
            label="Warna BG Teks"
            value={style.textBgColor}
            onChange={(textBgColor) => patch({ textBgColor })}
          />
        )}
      </SectionBlock>

      <SectionBlock title="Animasi Layer Futuristic">
        <div className="grid grid-cols-3 gap-1">
          {SECTION_ANIMATION_OPTIONS.map((opt) => (
            <button
              key={opt.id}
              type="button"
              title={opt.hint}
              onClick={() => patch({ animation: opt.id })}
              className={`rounded-md border px-1.5 py-1.5 text-[10px] font-medium transition-colors ${
                style.animation === opt.id
                  ? 'border-[#C7FF45] bg-[#C7FF45]/12 text-white'
                  : 'border-white/10 bg-[#101012] text-neutral-400 hover:text-white'
              }`}
            >
              {opt.label}
            </button>
          ))}
        </div>
        <button
          type="button"
          onClick={() => patch({ ...DEFAULT_SECTION_STYLE })}
          className="w-full rounded-md border border-white/10 bg-white/5 px-2.5 py-1.5 text-[10px] text-neutral-400 hover:bg-white/10 hover:text-white"
        >
          Reset Warna &amp; Animasi Page
        </button>
      </SectionBlock>

      <SectionBlock title={`Layout ${deviceLabel} (Terpisah)`}>
        <p className="text-[10px] leading-relaxed text-neutral-400">
          Pengaturan di bawah hanya berlaku untuk tampilan <strong className="text-neutral-200">{deviceLabel}</strong> agar tata letak perangkat lain tidak rusak.
        </p>

        <label className="flex cursor-pointer items-center justify-between">
          <span className="text-[11px] text-neutral-300">
            Sembunyikan di {deviceLabel}
          </span>
          <input
            type="checkbox"
            checked={devOverride.hidden}
            onChange={(e) => patchDevice({ hidden: e.target.checked })}
            className="h-4 w-4 accent-[#C7FF45]"
          />
        </label>

        <SliderField
          label={`Padding Vertikal ${deviceLabel}`}
          value={
            devOverride.paddingY !== null
              ? devOverride.paddingY
              : state.theme.responsive[activeDevice].sectionPaddingY
          }
          min={16}
          max={160}
          step={4}
          unit="px"
          onChange={(paddingY) => patchDevice({ paddingY })}
        />

        <div className="space-y-1.5">
          <span className="text-[11px] text-neutral-400">Perataan Teks ({deviceLabel})</span>
          <div className="grid grid-cols-3 gap-1">
            {(['left', 'center', 'right'] as const).map((align) => (
              <button
                key={align}
                type="button"
                onClick={() => patchDevice({ textAlign: align })}
                className={`rounded-md border px-2 py-1 text-[10px] font-medium capitalize ${
                  devOverride.textAlign === align
                    ? 'border-[#C7FF45] bg-[#C7FF45]/12 text-white'
                    : 'border-white/10 bg-[#101012] text-neutral-400 hover:text-white'
                }`}
              >
                {align === 'left' ? 'Kiri' : align === 'center' ? 'Tengah' : 'Kanan'}
              </button>
            ))}
          </div>
        </div>

        <SliderField
          label={`Skala Judul (${deviceLabel})`}
          value={devOverride.headingScale}
          min={0.6}
          max={1.4}
          step={0.05}
          unit="x"
          onChange={(headingScale) => patchDevice({ headingScale })}
        />

        <div className="flex gap-1.5">
          {activeDevice === 'mobile' && (
            <button
              type="button"
              onClick={() =>
                patchDevice({
                  ...style.desktop,
                  paddingY: style.desktop.paddingY,
                })
              }
              className="flex-1 rounded-md border border-blue-500/40 bg-blue-500/10 px-2 py-1.5 text-[10px] font-medium text-blue-200 hover:bg-blue-500/20"
            >
              Salin dari Desktop
            </button>
          )}
          <button
            type="button"
            onClick={() => patchDevice({ ...DEFAULT_SECTION_DEVICE_OVERRIDE })}
            className="flex-1 rounded-md border border-white/10 bg-white/5 px-2 py-1.5 text-[10px] text-neutral-400 hover:bg-white/10 hover:text-white"
          >
            Reset {deviceLabel}
          </button>
        </div>
      </SectionBlock>
    </>
  );
}

export function InspectorPanel({
  state,
  selectedLayer,
  onChange,
  onResetTheme,
  viewportMode,
  onChangeViewportMode,
}: InspectorPanelProps) {
  const meta = LAYER_TITLES[selectedLayer];
  const activeDevice: DeviceKey = getActiveDevice(viewportMode);
  const deviceLabel = activeDevice === 'mobile' ? 'HP' : 'Desktop';
  const activeResp: ResponsiveLayoutConfig =
    state.theme.responsive?.[activeDevice] || DEFAULT_RESPONSIVE_LAYOUT[activeDevice];

  const updateTheme = (patch: Partial<ThemeConfig>) =>
    onChange((prev) => ({ ...prev, theme: { ...prev.theme, ...patch } }));

  const updateResponsive = (patch: Partial<ResponsiveLayoutConfig>) =>
    onChange((prev) => ({
      ...prev,
      theme: {
        ...prev.theme,
        responsive: {
          desktop: {
            ...DEFAULT_RESPONSIVE_LAYOUT.desktop,
            ...(prev.theme.responsive?.desktop || {}),
          },
          mobile: {
            ...DEFAULT_RESPONSIVE_LAYOUT.mobile,
            ...(prev.theme.responsive?.mobile || {}),
          },
          [activeDevice]: {
            ...DEFAULT_RESPONSIVE_LAYOUT[activeDevice],
            ...(prev.theme.responsive?.[activeDevice] || {}),
            ...patch,
          },
        },
      },
    }));

  const updateColorGradient = (patch: Partial<GradientBackgroundConfig>) =>
    onChange((prev) => ({
      ...prev,
      theme: {
        ...prev.theme,
        colorGradient: { ...prev.theme.colorGradient, ...patch },
      },
    }));

  const updateTransparentGradient = (patch: Partial<TransparentGradientConfig>) =>
    onChange((prev) => ({
      ...prev,
      theme: {
        ...prev.theme,
        transparentGradient: { ...prev.theme.transparentGradient, ...patch },
      },
    }));

  const updateBackgroundImage = (patch: Partial<BackgroundImageConfig>) =>
    onChange((prev) => ({
      ...prev,
      theme: {
        ...prev.theme,
        backgroundImage: { ...prev.theme.backgroundImage, ...patch },
      },
    }));

  const updateImageEffect = <K extends keyof ImageEffects>(key: K, val: number) =>
    onChange((prev) => ({
      ...prev,
      theme: {
        ...prev.theme,
        globalImageEffects: {
          ...prev.theme.globalImageEffects,
          [key]: val,
        },
      },
    }));

  return (
    <aside className="flex h-full w-[300px] shrink-0 flex-col border-l border-white/10 bg-[#161616] text-neutral-100">
      <div className="space-y-2.5 border-b border-white/10 px-4 py-3">
        <div>
          <div className="text-[12px] font-semibold tracking-tight text-white">
            {meta.label}
          </div>
          <p className="text-[11px] text-neutral-400">{meta.subtitle}</p>
        </div>

        {/* Synced Desktop / HP Mobile Separate Editing Toggle */}
        <div className="grid grid-cols-2 gap-1 rounded-lg border border-white/10 bg-[#101012] p-0.5">
          <button
            type="button"
            onClick={() => onChangeViewportMode('desktop')}
            className={`inline-flex items-center justify-center gap-1.5 rounded-md px-2 py-1 text-[10px] font-semibold transition-colors ${
              activeDevice === 'desktop'
                ? 'bg-[#C7FF45] text-[#111111]'
                : 'text-neutral-400 hover:text-white'
            }`}
          >
            <Monitor className="h-3 w-3" />
            Desktop
          </button>
          <button
            type="button"
            onClick={() => onChangeViewportMode('mobile')}
            className={`inline-flex items-center justify-center gap-1.5 rounded-md px-2 py-1 text-[10px] font-semibold transition-colors ${
              activeDevice === 'mobile'
                ? 'bg-[#C7FF45] text-[#111111]'
                : 'text-neutral-400 hover:text-white'
            }`}
          >
            <Smartphone className="h-3 w-3" />
            HP Mobile
          </button>
        </div>
      </div>

      <div className="flex-1 overflow-y-auto pb-8">
        {isSectionKey(selectedLayer) && (
          <SectionAppearanceBlock
            sectionKey={selectedLayer}
            state={state}
            activeDevice={activeDevice}
            onChange={onChange}
          />
        )}
        {selectedLayer === 'theme' && (
          <>
            <SectionBlock title="Theme Presets">
              <div className="grid grid-cols-1 gap-1.5">
                {THEME_PRESETS.map((preset) => {
                  const isActive =
                    state.theme.background === preset.colors.background &&
                    state.theme.accent === preset.colors.accent;
                  return (
                    <button
                      key={preset.id}
                      type="button"
                      onClick={() =>
                        onChange((prev) => ({
                          ...prev,
                          theme: { ...prev.theme, ...preset.colors },
                          lanyard: {
                            ...prev.lanyard,
                            cardBg: preset.cardBg,
                            backBg: preset.backBg,
                          },
                        }))
                      }
                      className={`flex items-center justify-between rounded-md border px-2.5 py-2 text-left text-[11px] transition-colors ${
                        isActive
                          ? 'border-[#C7FF45] bg-[#C7FF45]/10 text-white'
                          : 'border-white/10 bg-[#101012] text-neutral-300 hover:border-white/25'
                      }`}
                    >
                      <span className="font-medium">{preset.name}</span>
                      <div className="flex items-center gap-1">
                        <span
                          className="h-3.5 w-3.5 rounded-full border border-white/20"
                          style={{ background: preset.colors.background }}
                        />
                        <span
                          className="h-3.5 w-3.5 rounded-full border border-white/20"
                          style={{ background: preset.colors.ink }}
                        />
                        <span
                          className="h-3.5 w-3.5 rounded-full border border-white/20"
                          style={{ background: preset.colors.accent }}
                        />
                      </div>
                    </button>
                  );
                })}
              </div>
            </SectionBlock>

            <SectionBlock title="Palette Colors">
              <div className="space-y-2.5">
                <ColorField
                  label="Background"
                  value={state.theme.background}
                  onChange={(background) => updateTheme({ background })}
                />
                <ColorField
                  label="Surface"
                  value={state.theme.surface}
                  onChange={(surface) => updateTheme({ surface })}
                />
                <ColorField
                  label="Primary Ink"
                  value={state.theme.ink}
                  onChange={(ink) => updateTheme({ ink })}
                />
                <ColorField
                  label="Muted Ink"
                  value={state.theme.muted}
                  onChange={(muted) => updateTheme({ muted })}
                />
                <ColorField
                  label="Accent"
                  value={state.theme.accent}
                  onChange={(accent) => updateTheme({ accent })}
                />
                <ColorField
                  label="Dark Section"
                  value={state.theme.darkSection}
                  onChange={(darkSection) => updateTheme({ darkSection })}
                />
                <ColorField
                  label="Border Line"
                  value={state.theme.border}
                  onChange={(border) => updateTheme({ border })}
                />
              </div>
            </SectionBlock>

            <SectionBlock title="Gradasi Warna">
              <label className="flex cursor-pointer items-center justify-between">
                <span className="text-[11px] font-medium text-neutral-300">
                  Aktifkan Gradasi Warna
                </span>
                <input
                  type="checkbox"
                  checked={state.theme.colorGradient.enabled}
                  onChange={(e) =>
                    updateColorGradient({ enabled: e.target.checked })
                  }
                  className="h-4 w-4 accent-[#C7FF45]"
                />
              </label>

              <div
                className="h-9 w-full rounded-md border border-white/15"
                style={{
                  backgroundImage:
                    state.theme.colorGradient.enabled
                      ? buildColorGradientCss(state.theme)
                      : `linear-gradient(135deg, ${state.theme.colorGradient.colorStart}, ${
                          state.theme.colorGradient.useMidColor
                            ? `${state.theme.colorGradient.colorMid}, `
                            : ''
                        }${state.theme.colorGradient.colorEnd})`,
                }}
              />

              <div className="grid grid-cols-2 gap-1.5">
                {GRADIENT_PRESETS.map((preset) => (
                  <button
                    key={preset.name}
                    type="button"
                    onClick={() =>
                      updateColorGradient({ ...preset.config, enabled: true })
                    }
                    className="rounded-md border border-white/10 bg-[#101012] px-2 py-1.5 text-[10px] font-medium text-neutral-300 transition-colors hover:border-white/30 hover:text-white"
                  >
                    {preset.name}
                  </button>
                ))}
              </div>

              {state.theme.colorGradient.enabled && (
                <div className="space-y-2.5 pt-1">
                  <div className="grid grid-cols-2 gap-1">
                    {(['linear', 'radial'] as const).map((t) => (
                      <button
                        key={t}
                        type="button"
                        onClick={() => updateColorGradient({ type: t })}
                        className={`rounded-md border px-2 py-1.5 text-[10px] font-medium capitalize ${
                          state.theme.colorGradient.type === t
                            ? 'border-[#C7FF45] bg-[#C7FF45]/10 text-white'
                            : 'border-white/10 bg-[#101012] text-neutral-400 hover:text-white'
                        }`}
                      >
                        {t}
                      </button>
                    ))}
                  </div>

                  {state.theme.colorGradient.type === 'linear' && (
                    <>
                      <label className="flex cursor-pointer items-center justify-between pt-0.5">
                        <span className="text-[11px] font-medium text-neutral-300">
                          Auto-Rotasi saat Scroll (2°–90°)
                        </span>
                        <input
                          type="checkbox"
                          checked={state.theme.colorGradient.scrollRotateEnabled}
                          onChange={(e) =>
                            updateColorGradient({
                              scrollRotateEnabled: e.target.checked,
                            })
                          }
                          className="h-4 w-4 accent-[#C7FF45]"
                        />
                      </label>
                      {state.theme.colorGradient.scrollRotateEnabled ? (
                        <div className="space-y-2 rounded-md border border-[#C7FF45]/25 bg-[#101012] p-2.5">
                          <SliderField
                            label="Sudut Awal Scroll"
                            value={state.theme.colorGradient.scrollAngleStart}
                            min={0}
                            max={360}
                            unit="°"
                            onChange={(scrollAngleStart) =>
                              updateColorGradient({ scrollAngleStart })
                            }
                          />
                          <SliderField
                            label="Sudut Akhir Scroll"
                            value={state.theme.colorGradient.scrollAngleEnd}
                            min={0}
                            max={360}
                            unit="°"
                            onChange={(scrollAngleEnd) =>
                              updateColorGradient({ scrollAngleEnd })
                            }
                          />
                        </div>
                      ) : (
                        <SliderField
                          label="Sudut Gradasi"
                          value={state.theme.colorGradient.angle}
                          min={0}
                          max={360}
                          unit="°"
                          onChange={(angle) => updateColorGradient({ angle })}
                        />
                      )}
                    </>
                  )}

                  <ColorField
                    label="Warna Awal"
                    value={state.theme.colorGradient.colorStart}
                    onChange={(colorStart) => updateColorGradient({ colorStart })}
                  />

                  <label className="flex cursor-pointer items-center justify-between">
                    <span className="text-[11px] text-neutral-400">Pakai Warna Tengah</span>
                    <input
                      type="checkbox"
                      checked={state.theme.colorGradient.useMidColor}
                      onChange={(e) =>
                        updateColorGradient({ useMidColor: e.target.checked })
                      }
                      className="h-3.5 w-3.5 accent-[#C7FF45]"
                    />
                  </label>

                  {state.theme.colorGradient.useMidColor && (
                    <ColorField
                      label="Warna Tengah"
                      value={state.theme.colorGradient.colorMid}
                      onChange={(colorMid) => updateColorGradient({ colorMid })}
                    />
                  )}

                  <ColorField
                    label="Warna Akhir"
                    value={state.theme.colorGradient.colorEnd}
                    onChange={(colorEnd) => updateColorGradient({ colorEnd })}
                  />

                  <SliderField
                    label="Opasitas Gradasi"
                    value={state.theme.colorGradient.opacity}
                    min={0}
                    max={100}
                    unit="%"
                    onChange={(opacity) => updateColorGradient({ opacity })}
                  />
                </div>
              )}
            </SectionBlock>

            <SectionBlock title="Gradasi Transparan">
              <label className="flex cursor-pointer items-center justify-between">
                <span className="text-[11px] font-medium text-neutral-300">
                  Aktifkan Overlay Transparan
                </span>
                <input
                  type="checkbox"
                  checked={state.theme.transparentGradient.enabled}
                  onChange={(e) =>
                    updateTransparentGradient({ enabled: e.target.checked })
                  }
                  className="h-4 w-4 accent-[#C7FF45]"
                />
              </label>

              <div
                className="relative h-9 w-full overflow-hidden rounded-md border border-white/15"
                style={{
                  backgroundImage:
                    'repeating-conic-gradient(#262629 0% 25%, #18181b 0% 50%)',
                  backgroundSize: '12px 12px',
                }}
              >
                <div
                  className="absolute inset-0"
                  style={{
                    backgroundImage: state.theme.transparentGradient.enabled
                      ? buildTransparentGradientCss(state.theme)
                      : `linear-gradient(${state.theme.transparentGradient.angle}deg, ${state.theme.transparentGradient.color}, transparent)`,
                  }}
                />
              </div>

              <div className="grid grid-cols-2 gap-1.5">
                {TRANSPARENT_GRADIENT_PRESETS.map((preset) => (
                  <button
                    key={preset.name}
                    type="button"
                    onClick={() =>
                      updateTransparentGradient({ ...preset.config, enabled: true })
                    }
                    className="rounded-md border border-white/10 bg-[#101012] px-2 py-1.5 text-[10px] font-medium text-neutral-300 transition-colors hover:border-white/30 hover:text-white"
                  >
                    {preset.name}
                  </button>
                ))}
              </div>

              {state.theme.transparentGradient.enabled && (
                <div className="space-y-2.5 pt-1">
                  <div className="grid grid-cols-2 gap-1">
                    {(['linear', 'radial'] as const).map((t) => (
                      <button
                        key={t}
                        type="button"
                        onClick={() => updateTransparentGradient({ type: t })}
                        className={`rounded-md border px-2 py-1.5 text-[10px] font-medium capitalize ${
                          state.theme.transparentGradient.type === t
                            ? 'border-[#C7FF45] bg-[#C7FF45]/10 text-white'
                            : 'border-white/10 bg-[#101012] text-neutral-400 hover:text-white'
                        }`}
                      >
                        {t}
                      </button>
                    ))}
                  </div>

                  {state.theme.transparentGradient.type === 'linear' && (
                    <SliderField
                      label="Sudut Transparan"
                      value={state.theme.transparentGradient.angle}
                      min={0}
                      max={360}
                      unit="°"
                      onChange={(angle) => updateTransparentGradient({ angle })}
                    />
                  )}

                  <ColorField
                    label="Warna Overlay"
                    value={state.theme.transparentGradient.color}
                    onChange={(color) => updateTransparentGradient({ color })}
                  />

                  <SliderField
                    label="Opasitas Awal"
                    value={state.theme.transparentGradient.startOpacity}
                    min={0}
                    max={100}
                    unit="%"
                    onChange={(startOpacity) =>
                      updateTransparentGradient({ startOpacity })
                    }
                  />

                  <SliderField
                    label="Opasitas Akhir"
                    value={state.theme.transparentGradient.endOpacity}
                    min={0}
                    max={100}
                    unit="%"
                    onChange={(endOpacity) =>
                      updateTransparentGradient({ endOpacity })
                    }
                  />

                  <SliderField
                    label="Titik Pudar"
                    value={state.theme.transparentGradient.midStop}
                    min={10}
                    max={100}
                    unit="%"
                    onChange={(midStop) => updateTransparentGradient({ midStop })}
                  />
                </div>
              )}
            </SectionBlock>

            <SectionBlock title="Gambar Background">
              <label className="flex cursor-pointer items-center justify-between">
                <span className="text-[11px] font-medium text-neutral-300">
                  Aktifkan Background Image
                </span>
                <input
                  type="checkbox"
                  checked={state.theme.backgroundImage.enabled}
                  onChange={(e) =>
                    updateBackgroundImage({ enabled: e.target.checked })
                  }
                  className="h-4 w-4 accent-[#C7FF45]"
                />
              </label>

              {state.theme.backgroundImage.enabled && (
                <div className="space-y-3 pt-1">
                  <ImagePickerField
                    label="Background Photo"
                    value={state.theme.backgroundImage.src}
                    onChange={(src) => updateBackgroundImage({ src })}
                  />

                  <div className="grid grid-cols-2 gap-2">
                    <label className="block space-y-1">
                      <span className="text-[11px] text-neutral-400">Ukuran (Fit)</span>
                      <select
                        value={state.theme.backgroundImage.size}
                        onChange={(e) =>
                          updateBackgroundImage({
                            size: e.target.value as BackgroundImageConfig['size'],
                          })
                        }
                        className="w-full rounded-md border border-white/10 bg-[#101012] px-2 py-1.5 text-[11px] text-neutral-100 focus:border-blue-500 focus:outline-none"
                      >
                        <option value="cover">Cover</option>
                        <option value="contain">Contain</option>
                        <option value="auto">Auto</option>
                      </select>
                    </label>
                    <label className="block space-y-1">
                      <span className="text-[11px] text-neutral-400">Posisi</span>
                      <select
                        value={state.theme.backgroundImage.position}
                        onChange={(e) =>
                          updateBackgroundImage({
                            position: e.target.value as BackgroundImageConfig['position'],
                          })
                        }
                        className="w-full rounded-md border border-white/10 bg-[#101012] px-2 py-1.5 text-[11px] text-neutral-100 focus:border-blue-500 focus:outline-none"
                      >
                        <option value="center">Center</option>
                        <option value="top">Top</option>
                        <option value="bottom">Bottom</option>
                      </select>
                    </label>
                  </div>

                  <div className="grid grid-cols-2 gap-2">
                    <label className="block space-y-1">
                      <span className="text-[11px] text-neutral-400">Repeat</span>
                      <select
                        value={state.theme.backgroundImage.repeat}
                        onChange={(e) =>
                          updateBackgroundImage({
                            repeat: e.target.value as BackgroundImageConfig['repeat'],
                          })
                        }
                        className="w-full rounded-md border border-white/10 bg-[#101012] px-2 py-1.5 text-[11px] text-neutral-100 focus:border-blue-500 focus:outline-none"
                      >
                        <option value="no-repeat">No Repeat</option>
                        <option value="repeat">Repeat</option>
                      </select>
                    </label>
                    <label className="block space-y-1">
                      <span className="text-[11px] text-neutral-400">Blend Mode</span>
                      <select
                        value={state.theme.backgroundImage.blendMode}
                        onChange={(e) =>
                          updateBackgroundImage({
                            blendMode: e.target.value as BackgroundImageConfig['blendMode'],
                          })
                        }
                        className="w-full rounded-md border border-white/10 bg-[#101012] px-2 py-1.5 text-[11px] text-neutral-100 focus:border-blue-500 focus:outline-none"
                      >
                        <option value="normal">Normal</option>
                        <option value="multiply">Multiply</option>
                        <option value="screen">Screen</option>
                        <option value="overlay">Overlay</option>
                      </select>
                    </label>
                  </div>

                  <SliderField
                    label="Opasitas Gambar"
                    value={state.theme.backgroundImage.opacity}
                    min={0}
                    max={100}
                    unit="%"
                    onChange={(opacity) => updateBackgroundImage({ opacity })}
                  />

                  <SliderField
                    label="Blur Gambar"
                    value={state.theme.backgroundImage.blur}
                    min={0}
                    max={20}
                    unit="px"
                    onChange={(blur) => updateBackgroundImage({ blur })}
                  />
                </div>
              )}

              {(state.theme.colorGradient.enabled ||
                state.theme.transparentGradient.enabled ||
                state.theme.backgroundImage.enabled) && (
                <div className="space-y-1.5 pt-1">
                  <SliderField
                    label="Opasitas Tint Canvas (0% = Jernih Penuh)"
                    value={state.theme.backgroundImage.sectionOpacity}
                    min={0}
                    max={100}
                    unit="%"
                    onChange={(sectionOpacity) =>
                      updateBackgroundImage({ sectionOpacity })
                    }
                  />
                  {state.theme.backgroundImage.sectionOpacity > 0 && (
                    <button
                      type="button"
                      onClick={() => updateBackgroundImage({ sectionOpacity: 0 })}
                      className="w-full rounded-md border border-[#C7FF45]/40 bg-[#C7FF45]/10 px-2 py-1 text-[10px] font-semibold text-[#C7FF45] hover:bg-[#C7FF45]/20"
                    >
                      Hapus Tint Putih (0%)
                    </button>
                  )}
                </div>
              )}
            </SectionBlock>

            <SectionBlock title="Typography & Style">
              <label className="block space-y-1">
                <span className="text-[11px] text-neutral-400">Heading Font</span>
                <select
                  value={state.theme.headingFont}
                  onChange={(e) => updateTheme({ headingFont: e.target.value })}
                  className="w-full rounded-md border border-white/10 bg-[#101012] px-2.5 py-1.5 text-[12px] text-neutral-100 focus:border-blue-500 focus:outline-none"
                >
                  {HEADING_FONTS.map((f) => (
                    <option key={f.label} value={f.value}>
                      {f.label}
                    </option>
                  ))}
                </select>
              </label>

              <label className="block space-y-1">
                <span className="text-[11px] text-neutral-400">Body Font</span>
                <select
                  value={state.theme.bodyFont}
                  onChange={(e) => updateTheme({ bodyFont: e.target.value })}
                  className="w-full rounded-md border border-white/10 bg-[#101012] px-2.5 py-1.5 text-[12px] text-neutral-100 focus:border-blue-500 focus:outline-none"
                >
                  {BODY_FONTS.map((f) => (
                    <option key={f.label} value={f.value}>
                      {f.label}
                    </option>
                  ))}
                </select>
              </label>

              <SliderField
                label="Heading Tracking"
                value={state.theme.headingTracking}
                min={-0.08}
                max={0.08}
                step={0.01}
                unit="em"
                onChange={(headingTracking) => updateTheme({ headingTracking })}
              />

              <div className="space-y-1.5">
                <span className="text-[11px] text-neutral-400">Corner Radius</span>
                <div className="grid grid-cols-3 gap-1">
                  {(['sharp', 'editorial', 'rounded'] as const).map((mode) => (
                    <button
                      key={mode}
                      type="button"
                      onClick={() => updateTheme({ borderRadius: mode })}
                      className={`rounded-md border px-2 py-1.5 text-[10px] font-medium capitalize transition-colors ${
                        state.theme.borderRadius === mode
                          ? 'border-[#C7FF45] bg-[#C7FF45]/10 text-white'
                          : 'border-white/10 bg-[#101012] text-neutral-400 hover:text-white'
                      }`}
                    >
                      {mode}
                    </button>
                  ))}
                </div>
              </div>

              <div className="space-y-1.5">
                <span className="text-[11px] text-neutral-400">Headline Effect</span>
                <div className="grid grid-cols-2 gap-1">
                  {(['none', 'shadow', 'outline', 'uppercase'] as const).map((fx) => (
                    <button
                      key={fx}
                      type="button"
                      onClick={() => updateTheme({ headlineEffect: fx })}
                      className={`rounded-md border px-2 py-1.5 text-[10px] font-medium capitalize transition-colors ${
                        state.theme.headlineEffect === fx
                          ? 'border-[#C7FF45] bg-[#C7FF45]/10 text-white'
                          : 'border-white/10 bg-[#101012] text-neutral-400 hover:text-white'
                      }`}
                    >
                      {fx}
                    </button>
                  ))}
                </div>
              </div>

              <label className="flex cursor-pointer items-center justify-between pt-1">
                <span className="text-[11px] font-medium text-neutral-300">
                  Motion Graphic &amp; Scroll UI (Semua Layer)
                </span>
                <input
                  type="checkbox"
                  checked={state.theme.futuristicMotion ?? true}
                  onChange={(e) => updateTheme({ futuristicMotion: e.target.checked })}
                  className="h-4 w-4 accent-[#C7FF45]"
                />
              </label>

              <label className="flex cursor-pointer items-center justify-between pt-1">
                <span className="text-[11px] text-neutral-400">Reduce Motion</span>
                <input
                  type="checkbox"
                  checked={state.theme.reducedMotion}
                  onChange={(e) => updateTheme({ reducedMotion: e.target.checked })}
                  className="h-4 w-4 accent-[#C7FF45]"
                />
              </label>
            </SectionBlock>

            <SectionBlock title={`Tata Letak ${deviceLabel} (Terpisah)`}>
              <p className="text-[10px] leading-relaxed text-neutral-400">
                Atur proporsi khusus untuk <strong className="text-neutral-200">{deviceLabel}</strong>. Berpindah ke mode {activeDevice === 'mobile' ? 'Desktop' : 'HP Mobile'} untuk mengedit versi lainnya.
              </p>

              <SliderField
                label="Skala Judul"
                value={activeResp.headingScale}
                min={0.55}
                max={1.35}
                step={0.05}
                unit="x"
                onChange={(headingScale) => updateResponsive({ headingScale })}
              />
              <SliderField
                label="Skala Teks Body"
                value={activeResp.bodyScale}
                min={0.75}
                max={1.25}
                step={0.05}
                unit="x"
                onChange={(bodyScale) => updateResponsive({ bodyScale })}
              />
              <SliderField
                label="Padding Vertikal Section"
                value={activeResp.sectionPaddingY}
                min={20}
                max={140}
                step={4}
                unit="px"
                onChange={(sectionPaddingY) => updateResponsive({ sectionPaddingY })}
              />
              <SliderField
                label="Padding Samping"
                value={activeResp.containerPaddingX}
                min={8}
                max={80}
                step={2}
                unit="px"
                onChange={(containerPaddingX) =>
                  updateResponsive({ containerPaddingX })
                }
              />
              <SliderField
                label="Tinggi Lanyard 3D"
                value={activeResp.lanyardHeight}
                min={280}
                max={780}
                step={10}
                unit="px"
                onChange={(lanyardHeight) => updateResponsive({ lanyardHeight })}
              />

              {activeDevice === 'mobile' && (
                <div className="space-y-1.5">
                  <span className="text-[11px] text-neutral-400">Kolom Grid Karya / Foto (HP)</span>
                  <div className="grid grid-cols-2 gap-1">
                    {([1, 2] as const).map((cols) => (
                      <button
                        key={cols}
                        type="button"
                        onClick={() => updateResponsive({ gridCols: cols })}
                        className={`rounded-md border px-2 py-1 text-[10px] font-medium ${
                          activeResp.gridCols === cols
                            ? 'border-[#C7FF45] bg-[#C7FF45]/12 text-white'
                            : 'border-white/10 bg-[#101012] text-neutral-400 hover:text-white'
                        }`}
                      >
                        {cols} Kolom
                      </button>
                    ))}
                  </div>
                </div>
              )}

              <div className="flex gap-1.5 pt-1">
                {activeDevice === 'mobile' && (
                  <button
                    type="button"
                    onClick={() =>
                      updateResponsive({
                        ...state.theme.responsive.desktop,
                        containerPaddingX: 16,
                        lanyardHeight: Math.min(
                          460,
                          state.theme.responsive.desktop.lanyardHeight
                        ),
                        gridCols: 1,
                      })
                    }
                    className="flex-1 rounded-md border border-blue-500/40 bg-blue-500/10 px-2 py-1.5 text-[10px] font-medium text-blue-200 hover:bg-blue-500/20"
                  >
                    Salin dari Desktop
                  </button>
                )}
                <button
                  type="button"
                  onClick={() =>
                    updateResponsive({ ...DEFAULT_RESPONSIVE_LAYOUT[activeDevice] })
                  }
                  className="flex-1 rounded-md border border-white/10 bg-white/5 px-2 py-1.5 text-[10px] text-neutral-400 hover:bg-white/10 hover:text-white"
                >
                  Reset {deviceLabel}
                </button>
              </div>
            </SectionBlock>

            <SectionBlock title="Global Image Filters">
              <div className="grid grid-cols-2 gap-1.5">
                {IMAGE_FILTER_PRESETS.map((p) => (
                  <button
                    key={p.name}
                    type="button"
                    onClick={() =>
                      updateTheme({ globalImageEffects: { ...p.effects } })
                    }
                    className="rounded-md border border-white/10 bg-[#101012] px-2 py-1.5 text-[10px] font-medium text-neutral-300 transition-colors hover:border-white/30 hover:text-white"
                  >
                    {p.name}
                  </button>
                ))}
              </div>

              <div className="space-y-2.5 pt-1">
                <SliderField
                  label="Brightness"
                  value={state.theme.globalImageEffects.brightness}
                  min={50}
                  max={150}
                  unit="%"
                  onChange={(v) => updateImageEffect('brightness', v)}
                />
                <SliderField
                  label="Contrast"
                  value={state.theme.globalImageEffects.contrast}
                  min={50}
                  max={160}
                  unit="%"
                  onChange={(v) => updateImageEffect('contrast', v)}
                />
                <SliderField
                  label="Saturate"
                  value={state.theme.globalImageEffects.saturate}
                  min={0}
                  max={200}
                  unit="%"
                  onChange={(v) => updateImageEffect('saturate', v)}
                />
                <SliderField
                  label="Grayscale"
                  value={state.theme.globalImageEffects.grayscale}
                  min={0}
                  max={100}
                  unit="%"
                  onChange={(v) => updateImageEffect('grayscale', v)}
                />
                <SliderField
                  label="Sepia"
                  value={state.theme.globalImageEffects.sepia}
                  min={0}
                  max={100}
                  unit="%"
                  onChange={(v) => updateImageEffect('sepia', v)}
                />
                <SliderField
                  label="Hue Rotate"
                  value={state.theme.globalImageEffects.hueRotate}
                  min={-180}
                  max={180}
                  unit="deg"
                  onChange={(v) => updateImageEffect('hueRotate', v)}
                />
                <SliderField
                  label="Blur"
                  value={state.theme.globalImageEffects.blur}
                  min={0}
                  max={8}
                  step={0.5}
                  unit="px"
                  onChange={(v) => updateImageEffect('blur', v)}
                />
              </div>

              <div className="flex gap-2 pt-2">
                <button
                  type="button"
                  onClick={() =>
                    updateTheme({ globalImageEffects: { ...DEFAULT_IMAGE_EFFECTS } })
                  }
                  className="flex-1 rounded-md border border-white/10 bg-white/5 px-2.5 py-1.5 text-[11px] text-neutral-300 hover:bg-white/10"
                >
                  Reset Filter
                </button>
                <button
                  type="button"
                  onClick={onResetTheme}
                  className="inline-flex items-center justify-center gap-1 rounded-md border border-white/10 bg-white/5 px-2.5 py-1.5 text-[11px] text-neutral-300 hover:bg-white/10"
                >
                  <RotateCcw className="h-3 w-3" />
                  Reset Theme
                </button>
              </div>
            </SectionBlock>
          </>
        )}

        {selectedLayer === 'lanyard' && (
          <>
            <SectionBlock title="Template Lanyard (6)">
              <div className="grid grid-cols-2 gap-1.5">
                {LANYARD_TEMPLATES.map((tpl) => {
                  const active = (state.lanyard.template || 'editorial-pass') === tpl.id;
                  return (
                    <button
                      key={tpl.id}
                      type="button"
                      onClick={() =>
                        onChange((p) => ({
                          ...p,
                          lanyard: {
                            ...p.lanyard,
                            ...tpl.defaults,
                            template: tpl.id,
                          },
                        }))
                      }
                      className={`rounded-md border p-2 text-left transition-colors ${
                        active
                          ? 'border-[#C7FF45] bg-[#C7FF45]/10 text-white'
                          : 'border-white/10 bg-[#101012] text-neutral-300 hover:border-white/25'
                      }`}
                    >
                      <div className="mb-1.5 flex items-center gap-1">
                        <span
                          className="h-3 w-3 rounded-full border border-white/20"
                          style={{ background: tpl.defaults.cardBg }}
                        />
                        <span
                          className="h-3 w-3 rounded-full border border-white/20"
                          style={{ background: tpl.defaults.strapBgColor }}
                        />
                        <span
                          className="h-3 w-3 rounded-full border border-white/20"
                          style={{ background: tpl.defaults.strapAccentColor }}
                        />
                      </div>
                      <div className="text-[11px] font-semibold leading-tight">
                        {tpl.name}
                      </div>
                      <div className="mt-0.5 text-[9px] leading-snug text-neutral-400">
                        {tpl.description}
                      </div>
                    </button>
                  );
                })}
              </div>
            </SectionBlock>

            <SectionBlock title="Card Background Photo">
              <ImagePickerField
                label="Background Kartu ID"
                value={state.lanyard.cardBgImage || ''}
                onChange={(cardBgImage) =>
                  onChange((p) => ({ ...p, lanyard: { ...p.lanyard, cardBgImage } }))
                }
              />
              {state.lanyard.cardBgImage && (
                <>
                  <SliderField
                    label="Opasitas BG Foto"
                    value={state.lanyard.cardBgOpacity ?? 45}
                    min={0}
                    max={100}
                    unit="%"
                    onChange={(cardBgOpacity) =>
                      onChange((p) => ({
                        ...p,
                        lanyard: { ...p.lanyard, cardBgOpacity },
                      }))
                    }
                  />
                  <SliderField
                    label="Blur BG Foto"
                    value={state.lanyard.cardBgBlur ?? 0}
                    min={0}
                    max={16}
                    unit="px"
                    onChange={(cardBgBlur) =>
                      onChange((p) => ({
                        ...p,
                        lanyard: { ...p.lanyard, cardBgBlur },
                      }))
                    }
                  />
                  <button
                    type="button"
                    onClick={() =>
                      onChange((p) => ({
                        ...p,
                        lanyard: { ...p.lanyard, cardBgImage: '' },
                      }))
                    }
                    className="w-full rounded-md border border-white/10 bg-white/5 px-2.5 py-1.5 text-[11px] text-neutral-300 hover:bg-white/10"
                  >
                    Hapus Background Foto
                  </button>
                </>
              )}
            </SectionBlock>

            <SectionBlock title="ID Card Content & Custom Text">
              <TextInput
                label="Badge Label"
                value={state.lanyard.badgeLabel}
                onChange={(badgeLabel) =>
                  onChange((p) => ({ ...p, lanyard: { ...p.lanyard, badgeLabel } }))
                }
              />
              <TextInput
                label="Badge Year"
                value={state.lanyard.badgeYear}
                onChange={(badgeYear) =>
                  onChange((p) => ({ ...p, lanyard: { ...p.lanyard, badgeYear } }))
                }
              />
              <TextInput
                label="Nama di Kartu (opsional)"
                value={state.lanyard.cardName || ''}
                placeholder={state.profile.fullName}
                onChange={(cardName) =>
                  onChange((p) => ({ ...p, lanyard: { ...p.lanyard, cardName } }))
                }
              />
              <TextInput
                label="Peran di Kartu (opsional)"
                value={state.lanyard.cardRole || ''}
                placeholder={state.profile.role}
                onChange={(cardRole) =>
                  onChange((p) => ({ ...p, lanyard: { ...p.lanyard, cardRole } }))
                }
              />
              <TextInput
                label="Tagline Strip (opsional)"
                value={state.lanyard.cardTagline || ''}
                placeholder={state.profile.disciplines}
                onChange={(cardTagline) =>
                  onChange((p) => ({ ...p, lanyard: { ...p.lanyard, cardTagline } }))
                }
              />
              <TextInput
                label="Teks Tambahan Depan 1"
                value={state.lanyard.cardCustomLine1 || ''}
                placeholder="Misal: CREATIVE DIRECTOR"
                onChange={(cardCustomLine1) =>
                  onChange((p) => ({
                    ...p,
                    lanyard: { ...p.lanyard, cardCustomLine1 },
                  }))
                }
              />
              <TextInput
                label="Teks Tambahan Depan 2 / Kode"
                value={state.lanyard.cardCustomLine2 || ''}
                placeholder="Misal: ID-0026 / ALL AREAS"
                onChange={(cardCustomLine2) =>
                  onChange((p) => ({
                    ...p,
                    lanyard: { ...p.lanyard, cardCustomLine2 },
                  }))
                }
              />
              <TextInput
                label="Judul Belakang Kartu"
                value={state.lanyard.backTitle || ''}
                onChange={(backTitle) =>
                  onChange((p) => ({ ...p, lanyard: { ...p.lanyard, backTitle } }))
                }
              />
              <TextArea
                label="Catatan Belakang Kartu"
                rows={2}
                value={state.lanyard.backNote || ''}
                onChange={(backNote) =>
                  onChange((p) => ({ ...p, lanyard: { ...p.lanyard, backNote } }))
                }
              />
              <TextInput
                label="Strap Text"
                value={state.lanyard.strapText}
                onChange={(strapText) =>
                  onChange((p) => ({ ...p, lanyard: { ...p.lanyard, strapText } }))
                }
              />
              <ImagePickerField
                label="Card Portrait"
                value={state.profile.portrait}
                onChange={(portrait) =>
                  onChange((p) => ({ ...p, profile: { ...p.profile, portrait } }))
                }
              />
            </SectionBlock>

            <SectionBlock title="Card, Strap & Hardware Colors">
              <ColorField
                label="Front Card BG"
                value={state.lanyard.cardBg}
                onChange={(cardBg) =>
                  onChange((p) => ({ ...p, lanyard: { ...p.lanyard, cardBg } }))
                }
              />
              <ColorField
                label="Front Card Text"
                value={state.lanyard.cardText}
                onChange={(cardText) =>
                  onChange((p) => ({ ...p, lanyard: { ...p.lanyard, cardText } }))
                }
              />
              <ColorField
                label="Back Card BG"
                value={state.lanyard.backBg}
                onChange={(backBg) =>
                  onChange((p) => ({ ...p, lanyard: { ...p.lanyard, backBg } }))
                }
              />
              <ColorField
                label="Warna Tali (Strap BG)"
                value={state.lanyard.strapBgColor || '#151515'}
                onChange={(strapBgColor) =>
                  onChange((p) => ({ ...p, lanyard: { ...p.lanyard, strapBgColor } }))
                }
              />
              <ColorField
                label="Warna Teks Tali"
                value={state.lanyard.strapTextColor || '#F5F5F2'}
                onChange={(strapTextColor) =>
                  onChange((p) => ({ ...p, lanyard: { ...p.lanyard, strapTextColor } }))
                }
              />
              <ColorField
                label="Aksen Kartu & Tali"
                value={state.lanyard.strapAccentColor || state.theme.accent}
                onChange={(strapAccentColor) =>
                  onChange((p) => ({
                    ...p,
                    lanyard: { ...p.lanyard, strapAccentColor },
                  }))
                }
              />
              <ColorField
                label="Klip Metal"
                value={state.lanyard.clipColor || '#D0D4D8'}
                onChange={(clipColor) =>
                  onChange((p) => ({ ...p, lanyard: { ...p.lanyard, clipColor } }))
                }
              />
              <div className="flex flex-wrap gap-1.5 pt-1">
                {CLIP_COLOR_SWATCHES.map((sw) => (
                  <button
                    key={sw.label}
                    type="button"
                    onClick={() =>
                      onChange((p) => ({
                        ...p,
                        lanyard: { ...p.lanyard, clipColor: sw.hex },
                      }))
                    }
                    className="inline-flex items-center gap-1 rounded border border-white/10 bg-[#101012] px-2 py-1 text-[10px] text-neutral-300 hover:border-white/30"
                  >
                    <span
                      className="h-2.5 w-2.5 rounded-full border border-white/25"
                      style={{ background: sw.hex }}
                    />
                    {sw.label}
                  </button>
                ))}
              </div>
            </SectionBlock>

            <SectionBlock title="Rope Physics">
              <SliderField
                label="Gravity"
                value={state.lanyard.gravity}
                min={5}
                max={32}
                step={0.5}
                onChange={(gravity) =>
                  onChange((p) => ({ ...p, lanyard: { ...p.lanyard, gravity } }))
                }
              />
              <SliderField
                label="Damping"
                value={state.lanyard.damping}
                min={0.9}
                max={0.99}
                step={0.005}
                onChange={(damping) =>
                  onChange((p) => ({ ...p, lanyard: { ...p.lanyard, damping } }))
                }
              />
              <SliderField
                label="Strap Length"
                value={state.lanyard.segmentLength}
                min={0.16}
                max={0.3}
                step={0.01}
                onChange={(segmentLength) =>
                  onChange((p) => ({ ...p, lanyard: { ...p.lanyard, segmentLength } }))
                }
              />
            </SectionBlock>
          </>
        )}

        {selectedLayer === 'overlays' && (
          <SectionBlock title={`Foto Menimpa (${state.overlays.length})`}>
            <p className="text-[11px] leading-relaxed text-neutral-400">
              Tambahkan foto/stiker di atas halaman, lalu seret langsung di canvas untuk mengatur posisi.
            </p>
            <button
              type="button"
              onClick={() =>
                onChange((p) => {
                  const idx = p.overlays.length + 1;
                  const sample = BUILTIN_IMAGES[idx % BUILTIN_IMAGES.length];
                  const nextOverlay: OverlayLayer = {
                    id: `overlay-${Date.now()}`,
                    name: `Overlay ${idx}`,
                    src: sample.src,
                    x: 44 + ((idx * 6) % 24),
                    y: 4 + ((idx * 1.5) % 6),
                    width: 220,
                    rotation: idx % 2 === 0 ? 5 : -5,
                    opacity: 96,
                    borderRadius: 16,
                    blendMode: 'normal',
                    shadow: true,
                    filter: '',
                    zIndex: 10 + idx,
                    visible: true,
                    locked: false,
                  };
                  return { ...p, overlays: [...p.overlays, nextOverlay] };
                })
              }
              className="flex w-full items-center justify-center gap-1.5 rounded-md bg-[#C7FF45] px-3 py-2 text-[11px] font-semibold text-[#111111] hover:brightness-95"
            >
              <Plus className="h-3.5 w-3.5" />
              Tambah Foto Overlay
            </button>

            <div className="space-y-3 pt-1">
              {state.overlays.length === 0 && (
                <div className="rounded-md border border-dashed border-white/15 bg-[#101012] p-3 text-center text-[11px] text-neutral-500">
                  Belum ada layer foto menimpa. Klik tombol di atas untuk menambahkan.
                </div>
              )}
              {state.overlays.map((ov, i) => {
                const resolved = resolveOverlayForDevice(ov, activeDevice);
                const patchOverlay = (patch: Partial<OverlayLayer>) =>
                  onChange((p) => ({
                    ...p,
                    overlays: p.overlays.map((item) =>
                      item.id === ov.id ? { ...item, ...patch } : item
                    ),
                  }));
                const patchTransform = (
                  patch: Partial<{
                    x: number;
                    y: number;
                    width: number;
                    rotation: number;
                    visible: boolean;
                  }>
                ) => {
                  if (activeDevice === 'mobile') {
                    const baseMob = ov.mobile || {
                      x: ov.x,
                      y: ov.y,
                      width: Math.min(ov.width, 180),
                      rotation: ov.rotation,
                      visible: ov.visible,
                    };
                    patchOverlay({ mobile: { ...baseMob, ...patch } });
                  } else {
                    patchOverlay(patch);
                  }
                };
                return (
                  <div
                    key={ov.id}
                    className="space-y-2.5 rounded-lg border border-white/10 bg-[#101012] p-3"
                  >
                    <div className="flex items-center justify-between gap-1">
                      <input
                        type="text"
                        value={ov.name}
                        onChange={(e) => patchOverlay({ name: e.target.value })}
                        className="min-w-0 flex-1 rounded border border-transparent bg-transparent px-1 py-0.5 text-[11px] font-semibold text-white focus:border-blue-500 focus:bg-[#161618] focus:outline-none"
                      />
                      <span className="rounded bg-white/10 px-1.5 py-0.5 font-mono text-[9px] text-neutral-300">
                        {deviceLabel}
                      </span>
                      <div className="flex items-center gap-0.5">
                        <button
                          type="button"
                          title={resolved.visible ? `Sembunyikan di ${deviceLabel}` : `Tampilkan di ${deviceLabel}`}
                          onClick={() => patchTransform({ visible: !resolved.visible })}
                          className="rounded p-1 text-neutral-400 hover:bg-white/10 hover:text-white"
                        >
                          {resolved.visible ? <Eye className="h-3 w-3" /> : <EyeOff className="h-3 w-3" />}
                        </button>
                        <button
                          type="button"
                          title={ov.locked ? 'Buka kunci' : 'Kunci posisi'}
                          onClick={() => patchOverlay({ locked: !ov.locked })}
                          className="rounded p-1 text-neutral-400 hover:bg-white/10 hover:text-white"
                        >
                          {ov.locked ? <Lock className="h-3 w-3 text-amber-400" /> : <Unlock className="h-3 w-3" />}
                        </button>
                        <button
                          type="button"
                          title="Duplikat"
                          onClick={() =>
                            onChange((p) => ({
                              ...p,
                              overlays: [
                                ...p.overlays,
                                {
                                  ...ov,
                                  id: `overlay-${Date.now()}-${i}`,
                                  name: `${ov.name} Copy`,
                                  x: Math.min(95, ov.x + 5),
                                  y: Math.min(95, ov.y + 3),
                                  zIndex: ov.zIndex + 1,
                                },
                              ],
                            }))
                          }
                          className="rounded p-1 text-neutral-400 hover:bg-white/10 hover:text-white"
                        >
                          <Copy className="h-3 w-3" />
                        </button>
                        <button
                          type="button"
                          title="Hapus"
                          onClick={() =>
                            onChange((p) => ({
                              ...p,
                              overlays: p.overlays.filter((item) => item.id !== ov.id),
                            }))
                          }
                          className="rounded p-1 text-neutral-400 hover:bg-red-500/20 hover:text-red-300"
                        >
                          <Trash2 className="h-3 w-3" />
                        </button>
                      </div>
                    </div>

                    {activeDevice === 'mobile' && (
                      <button
                        type="button"
                        onClick={() =>
                          patchOverlay({
                            mobile: {
                              x: ov.x,
                              y: ov.y,
                              width: Math.min(ov.width, 180),
                              rotation: ov.rotation,
                              visible: ov.visible,
                            },
                          })
                        }
                        className="w-full rounded border border-blue-500/35 bg-blue-500/10 px-2 py-1 text-[10px] font-medium text-blue-200 hover:bg-blue-500/20"
                      >
                        Salin Posisi dari Desktop
                      </button>
                    )}

                    <ImagePickerField
                      label="Sumber Foto"
                      value={ov.src}
                      onChange={(src) => patchOverlay({ src })}
                    />

                    <div className="grid grid-cols-2 gap-2">
                      <SliderField
                        label={`Posisi X (${deviceLabel})`}
                        value={resolved.x}
                        min={0}
                        max={100}
                        step={0.5}
                        unit="%"
                        onChange={(x) => patchTransform({ x })}
                      />
                      <SliderField
                        label={`Posisi Y (${deviceLabel})`}
                        value={resolved.y}
                        min={0}
                        max={100}
                        step={0.5}
                        unit="%"
                        onChange={(y) => patchTransform({ y })}
                      />
                    </div>

                    <SliderField
                      label={`Lebar (${deviceLabel})`}
                      value={resolved.width}
                      min={60}
                      max={680}
                      unit="px"
                      onChange={(width) => patchTransform({ width })}
                    />
                    <SliderField
                      label={`Rotasi (${deviceLabel})`}
                      value={resolved.rotation}
                      min={-180}
                      max={180}
                      unit="°"
                      onChange={(rotation) => patchTransform({ rotation })}
                    />
                    <SliderField
                      label="Opasitas"
                      value={ov.opacity}
                      min={5}
                      max={100}
                      unit="%"
                      onChange={(opacity) => patchOverlay({ opacity })}
                    />
                    <SliderField
                      label="Radius Sudut"
                      value={ov.borderRadius}
                      min={0}
                      max={200}
                      unit="px"
                      onChange={(borderRadius) => patchOverlay({ borderRadius })}
                    />

                    <div className="grid grid-cols-2 gap-2">
                      <label className="block space-y-1">
                        <span className="text-[11px] text-neutral-400">Blend Mode</span>
                        <select
                          value={ov.blendMode}
                          onChange={(e) =>
                            patchOverlay({
                              blendMode: e.target.value as OverlayLayer['blendMode'],
                            })
                          }
                          className="w-full rounded border border-white/10 bg-[#161618] px-2 py-1 text-[11px] text-neutral-100"
                        >
                          <option value="normal">Normal</option>
                          <option value="multiply">Multiply</option>
                          <option value="screen">Screen</option>
                          <option value="overlay">Overlay</option>
                        </select>
                      </label>
                      <label className="block space-y-1">
                        <span className="text-[11px] text-neutral-400">Filter</span>
                        <select
                          value={ov.filter}
                          onChange={(e) => patchOverlay({ filter: e.target.value })}
                          className="w-full rounded border border-white/10 bg-[#161618] px-2 py-1 text-[11px] text-neutral-100"
                        >
                          {PER_IMAGE_FILTER_OPTIONS.map((opt) => (
                            <option key={opt.label} value={opt.value}>
                              {opt.label}
                            </option>
                          ))}
                        </select>
                      </label>
                    </div>

                    <div className="flex items-center justify-between pt-0.5">
                      <label className="flex cursor-pointer items-center gap-1.5 text-[11px] text-neutral-300">
                        <input
                          type="checkbox"
                          checked={ov.shadow}
                          onChange={(e) => patchOverlay({ shadow: e.target.checked })}
                          className="h-3.5 w-3.5 accent-[#C7FF45]"
                        />
                        Bayangan
                      </label>
                      <div className="flex items-center gap-1">
                        <button
                          type="button"
                          title="Kirim ke belakang"
                          onClick={() =>
                            patchOverlay({ zIndex: Math.max(1, ov.zIndex - 1) })
                          }
                          className="inline-flex items-center gap-0.5 rounded border border-white/10 bg-white/5 px-1.5 py-0.5 text-[10px] text-neutral-300 hover:bg-white/10"
                        >
                          <ArrowDown className="h-2.5 w-2.5" />
                        </button>
                        <span className="font-mono text-[10px] text-neutral-500">
                          z{ov.zIndex}
                        </span>
                        <button
                          type="button"
                          title="Bawa ke depan"
                          onClick={() => patchOverlay({ zIndex: ov.zIndex + 1 })}
                          className="inline-flex items-center gap-0.5 rounded border border-white/10 bg-white/5 px-1.5 py-0.5 text-[10px] text-neutral-300 hover:bg-white/10"
                        >
                          <ArrowUp className="h-2.5 w-2.5" />
                        </button>
                      </div>
                    </div>
                  </div>
                );
              })}
            </div>
          </SectionBlock>
        )}

        {selectedLayer === 'hero' && (
          <SectionBlock title="Hero Typography">
            <TextInput
              label="Tagline"
              value={state.hero.tagline}
              onChange={(tagline) =>
                onChange((p) => ({ ...p, hero: { ...p.hero, tagline } }))
              }
            />
            <TextInput
              label="Headline Line 1"
              value={state.hero.headlineLine1}
              onChange={(headlineLine1) =>
                onChange((p) => ({ ...p, hero: { ...p.hero, headlineLine1 } }))
              }
            />
            <TextInput
              label="Headline Line 2"
              value={state.hero.headlineLine2}
              onChange={(headlineLine2) =>
                onChange((p) => ({ ...p, hero: { ...p.hero, headlineLine2 } }))
              }
            />
            <TextArea
              label="Subheadline"
              value={state.hero.subheadline}
              onChange={(subheadline) =>
                onChange((p) => ({ ...p, hero: { ...p.hero, subheadline } }))
              }
            />
            <TextInput
              label="Primary Button"
              value={state.hero.primaryCta}
              onChange={(primaryCta) =>
                onChange((p) => ({ ...p, hero: { ...p.hero, primaryCta } }))
              }
            />
            <TextInput
              label="Secondary Link"
              value={state.hero.secondaryCta}
              onChange={(secondaryCta) =>
                onChange((p) => ({ ...p, hero: { ...p.hero, secondaryCta } }))
              }
            />
            <TextArea
              label="3D Hint Text"
              rows={2}
              value={state.hero.hintText}
              onChange={(hintText) =>
                onChange((p) => ({ ...p, hero: { ...p.hero, hintText } }))
              }
            />
            <TextInput
              label="Scroll Label"
              value={state.hero.scrollLabel}
              onChange={(scrollLabel) =>
                onChange((p) => ({ ...p, hero: { ...p.hero, scrollLabel } }))
              }
            />
          </SectionBlock>
        )}

        {selectedLayer === 'about' && (
          <>
            <SectionBlock title="Identity">
              <TextInput
                label="Brand Wordmark"
                value={state.profile.brandWordmark}
                onChange={(brandWordmark) =>
                  onChange((p) => ({ ...p, profile: { ...p.profile, brandWordmark } }))
                }
              />
              <TextInput
                label="Full Name"
                value={state.profile.fullName}
                onChange={(fullName) =>
                  onChange((p) => ({ ...p, profile: { ...p.profile, fullName } }))
                }
              />
              <TextInput
                label="Role"
                value={state.profile.role}
                onChange={(role) =>
                  onChange((p) => ({ ...p, profile: { ...p.profile, role } }))
                }
              />
              <TextInput
                label="Location"
                value={state.profile.location}
                onChange={(location) =>
                  onChange((p) => ({ ...p, profile: { ...p.profile, location } }))
                }
              />
              <TextInput
                label="Availability"
                value={state.profile.availability}
                onChange={(availability) =>
                  onChange((p) => ({ ...p, profile: { ...p.profile, availability } }))
                }
              />
              <TextInput
                label="Disciplines"
                value={state.profile.disciplines}
                onChange={(disciplines) =>
                  onChange((p) => ({ ...p, profile: { ...p.profile, disciplines } }))
                }
              />
              <TextInput
                label="Started Year"
                value={state.profile.startedYear}
                onChange={(startedYear) =>
                  onChange((p) => ({ ...p, profile: { ...p.profile, startedYear } }))
                }
              />
              <TextInput
                label="Edition Code"
                value={state.profile.editionCode}
                onChange={(editionCode) =>
                  onChange((p) => ({ ...p, profile: { ...p.profile, editionCode } }))
                }
              />
            </SectionBlock>

            <SectionBlock title="Biography & Photo">
              <ImagePickerField
                label="Creator Portrait"
                value={state.profile.portrait}
                onChange={(portrait) =>
                  onChange((p) => ({ ...p, profile: { ...p.profile, portrait } }))
                }
              />
              <TextInput
                label="About Heading"
                value={state.profile.aboutHeading}
                onChange={(aboutHeading) =>
                  onChange((p) => ({ ...p, profile: { ...p.profile, aboutHeading } }))
                }
              />
              {state.profile.aboutParagraphs.map((para, idx) => (
                <TextArea
                  key={idx}
                  label={`Paragraph ${idx + 1}`}
                  value={para}
                  onChange={(val) =>
                    onChange((p) => {
                      const next = [...p.profile.aboutParagraphs];
                      next[idx] = val;
                      return { ...p, profile: { ...p.profile, aboutParagraphs: next } };
                    })
                  }
                />
              ))}
            </SectionBlock>
          </>
        )}

        {selectedLayer === 'work' && (
          <SectionBlock title={`Projects (${state.projects.length})`}>
            <button
              type="button"
              onClick={() =>
                onChange((p) => {
                  const num = String(p.projects.length + 1).padStart(2, '0');
                  return {
                    ...p,
                    projects: [
                      ...p.projects,
                      {
                        id: `project-${Date.now()}`,
                        number: num,
                        title: `New Project ${num}`,
                        category: 'GRAPHIC DESIGN',
                        year: '2026',
                        client: 'Personal Concept',
                        shortDescription: 'Deskripsi singkat proyek baru Anda.',
                        image: '/src/assets/images/project_editorial_poster_1798338943680.jpg',
                        aspect: 'landscape',
                        overview: 'Ringkasan proyek.',
                        concept: 'Konsep visual utama.',
                        editingProcess: 'Proses pengerjaan dan eksplorasi.',
                        finalResult: 'Hasil akhir proyek.',
                        deliverables: ['Design', 'Art Direction'],
                        gallery: [
                          {
                            src: '/src/assets/images/project_editorial_poster_1798338943680.jpg',
                            caption: 'Visual utama proyek.',
                          },
                        ],
                      },
                    ],
                  };
                })
              }
              className="flex w-full items-center justify-center gap-1.5 rounded-md border border-[#C7FF45]/40 bg-[#C7FF45]/10 px-3 py-2 text-[11px] font-semibold text-[#C7FF45] hover:bg-[#C7FF45]/20"
            >
              <Plus className="h-3.5 w-3.5" />
              Add Project
            </button>

            <div className="space-y-4 pt-2">
              {state.projects.map((proj, idx) => (
                <div
                  key={proj.id}
                  className="space-y-2.5 rounded-lg border border-white/10 bg-[#121214] p-3"
                >
                  <div className="flex items-center justify-between">
                    <span className="font-mono text-[10px] text-[#C7FF45]">
                      #{proj.number}
                    </span>
                    <button
                      type="button"
                      onClick={() =>
                        onChange((p) => ({
                          ...p,
                          projects: p.projects.filter((item) => item.id !== proj.id),
                        }))
                      }
                      className="rounded p-1 text-neutral-500 hover:bg-red-500/15 hover:text-red-400"
                      aria-label={`Hapus ${proj.title}`}
                    >
                      <Trash2 className="h-3.5 w-3.5" />
                    </button>
                  </div>
                  <TextInput
                    label="Title"
                    value={proj.title}
                    onChange={(title) =>
                      onChange((p) => {
                        const next = [...p.projects];
                        next[idx] = { ...next[idx], title };
                        return { ...p, projects: next };
                      })
                    }
                  />
                  <div className="grid grid-cols-2 gap-2">
                    <label className="block space-y-1">
                      <span className="text-[11px] text-neutral-400">Category</span>
                      <select
                        value={proj.category}
                        onChange={(e) =>
                          onChange((p) => {
                            const next = [...p.projects];
                            next[idx] = { ...next[idx], category: e.target.value };
                            return { ...p, projects: next };
                          })
                        }
                        className="w-full rounded-md border border-white/10 bg-[#101012] px-2 py-1.5 text-[11px] text-neutral-100 focus:border-blue-500 focus:outline-none"
                      >
                        {PROJECT_CATEGORIES.filter((c) => c.id !== 'ALL').map((c) => (
                          <option key={c.id} value={c.id}>
                            {c.label}
                          </option>
                        ))}
                      </select>
                    </label>
                    <TextInput
                      label="Year"
                      value={proj.year}
                      onChange={(year) =>
                        onChange((p) => {
                          const next = [...p.projects];
                          next[idx] = { ...next[idx], year };
                          return { ...p, projects: next };
                        })
                      }
                    />
                  </div>
                  <TextArea
                    label="Short Description"
                    rows={2}
                    value={proj.shortDescription}
                    onChange={(shortDescription) =>
                      onChange((p) => {
                        const next = [...p.projects];
                        next[idx] = { ...next[idx], shortDescription };
                        return { ...p, projects: next };
                      })
                    }
                  />
                  <TextArea
                    label="Overview"
                    rows={2}
                    value={proj.overview}
                    onChange={(overview) =>
                      onChange((p) => {
                        const next = [...p.projects];
                        next[idx] = { ...next[idx], overview };
                        return { ...p, projects: next };
                      })
                    }
                  />
                  <ImagePickerField
                    label="Cover Image"
                    value={proj.image}
                    onChange={(image) =>
                      onChange((p) => {
                        const next = [...p.projects];
                        next[idx] = { ...next[idx], image };
                        return { ...p, projects: next };
                      })
                    }
                  />
                  <label className="block space-y-1">
                    <span className="text-[11px] text-neutral-400">Image Filter Override</span>
                    <select
                      value={proj.imageFilter || ''}
                      onChange={(e) =>
                        onChange((p) => {
                          const next = [...p.projects];
                          next[idx] = {
                            ...next[idx],
                            imageFilter: e.target.value || undefined,
                          };
                          return { ...p, projects: next };
                        })
                      }
                      className="w-full rounded-md border border-white/10 bg-[#101012] px-2 py-1.5 text-[11px] text-neutral-100 focus:border-blue-500 focus:outline-none"
                    >
                      {PER_IMAGE_FILTER_OPTIONS.map((opt) => (
                        <option key={opt.label} value={opt.value}>
                          {opt.label}
                        </option>
                      ))}
                    </select>
                  </label>
                </div>
              ))}
            </div>
          </SectionBlock>
        )}

        {selectedLayer === 'photography' && (
          <SectionBlock title={`Photos (${state.photos.length})`}>
            <button
              type="button"
              onClick={() =>
                onChange((p) => ({
                  ...p,
                  photos: [
                    ...p.photos,
                    {
                      id: `ph-${Date.now()}`,
                      title: 'New Photo Frame',
                      genre: 'CREATIVE',
                      year: '2026',
                      camera: 'Full Frame · 35mm',
                      settings: '1/250s · f/4 · ISO 200',
                      src: '/src/assets/images/project_architecture_photo_1798338944876.jpg',
                      aspectClass: 'aspect-[4/3]',
                    },
                  ],
                }))
              }
              className="flex w-full items-center justify-center gap-1.5 rounded-md border border-[#C7FF45]/40 bg-[#C7FF45]/10 px-3 py-2 text-[11px] font-semibold text-[#C7FF45] hover:bg-[#C7FF45]/20"
            >
              <Plus className="h-3.5 w-3.5" />
              Add Photo
            </button>
            <div className="space-y-4 pt-2">
              {state.photos.map((photo, idx) => (
                <div
                  key={photo.id}
                  className="space-y-2.5 rounded-lg border border-white/10 bg-[#121214] p-3"
                >
                  <div className="flex items-center justify-between">
                    <span className="font-mono text-[10px] text-neutral-400">
                      Photo {idx + 1}
                    </span>
                    <button
                      type="button"
                      onClick={() =>
                        onChange((p) => ({
                          ...p,
                          photos: p.photos.filter((x) => x.id !== photo.id),
                        }))
                      }
                      className="rounded p-1 text-neutral-500 hover:bg-red-500/15 hover:text-red-400"
                      aria-label={`Hapus ${photo.title}`}
                    >
                      <Trash2 className="h-3.5 w-3.5" />
                    </button>
                  </div>
                  <TextInput
                    label="Title"
                    value={photo.title}
                    onChange={(title) =>
                      onChange((p) => {
                        const next = [...p.photos];
                        next[idx] = { ...next[idx], title };
                        return { ...p, photos: next };
                      })
                    }
                  />
                  <div className="grid grid-cols-2 gap-2">
                    <label className="block space-y-1">
                      <span className="text-[11px] text-neutral-400">Genre</span>
                      <select
                        value={photo.genre}
                        onChange={(e) =>
                          onChange((p) => {
                            const next = [...p.photos];
                            next[idx] = {
                              ...next[idx],
                              genre: e.target.value as typeof photo.genre,
                            };
                            return { ...p, photos: next };
                          })
                        }
                        className="w-full rounded-md border border-white/10 bg-[#101012] px-2 py-1.5 text-[11px] text-neutral-100 focus:border-blue-500 focus:outline-none"
                      >
                        {(['PORTRAIT', 'LANDSCAPE', 'STREET', 'COMMERCIAL', 'CREATIVE'] as const).map(
                          (g) => (
                            <option key={g} value={g}>
                              {g}
                            </option>
                          )
                        )}
                      </select>
                    </label>
                    <TextInput
                      label="Year"
                      value={photo.year}
                      onChange={(year) =>
                        onChange((p) => {
                          const next = [...p.photos];
                          next[idx] = { ...next[idx], year };
                          return { ...p, photos: next };
                        })
                      }
                    />
                  </div>
                  <ImagePickerField
                    label="Image"
                    value={photo.src}
                    onChange={(src) =>
                      onChange((p) => {
                        const next = [...p.photos];
                        next[idx] = { ...next[idx], src };
                        return { ...p, photos: next };
                      })
                    }
                  />
                </div>
              ))}
            </div>
          </SectionBlock>
        )}

        {selectedLayer === 'videography' && (
          <SectionBlock title={`Videos (${state.videos.length})`}>
            <div className="space-y-4">
              {state.videos.map((vid, idx) => (
                <div
                  key={vid.id}
                  className="space-y-2.5 rounded-lg border border-white/10 bg-[#121214] p-3"
                >
                  <TextInput
                    label="Title"
                    value={vid.title}
                    onChange={(title) =>
                      onChange((p) => {
                        const next = [...p.videos];
                        next[idx] = { ...next[idx], title };
                        return { ...p, videos: next };
                      })
                    }
                  />
                  <TextInput
                    label="Category"
                    value={vid.category}
                    onChange={(category) =>
                      onChange((p) => {
                        const next = [...p.videos];
                        next[idx] = { ...next[idx], category };
                        return { ...p, videos: next };
                      })
                    }
                  />
                  <div className="grid grid-cols-2 gap-2">
                    <TextInput
                      label="Duration"
                      value={vid.duration}
                      onChange={(duration) =>
                        onChange((p) => {
                          const next = [...p.videos];
                          next[idx] = { ...next[idx], duration };
                          return { ...p, videos: next };
                        })
                      }
                    />
                    <label className="block space-y-1">
                      <span className="text-[11px] text-neutral-400">Aspect</span>
                      <select
                        value={vid.aspect}
                        onChange={(e) =>
                          onChange((p) => {
                            const next = [...p.videos];
                            next[idx] = {
                              ...next[idx],
                              aspect: e.target.value as '16:9' | '9:16',
                            };
                            return { ...p, videos: next };
                          })
                        }
                        className="w-full rounded-md border border-white/10 bg-[#101012] px-2 py-1.5 text-[11px] text-neutral-100 focus:border-blue-500 focus:outline-none"
                      >
                        <option value="16:9">16:9</option>
                        <option value="9:16">9:16</option>
                      </select>
                    </label>
                  </div>
                  <ImagePickerField
                    label="Thumbnail"
                    value={vid.thumbnail}
                    onChange={(thumbnail) =>
                      onChange((p) => {
                        const next = [...p.videos];
                        next[idx] = { ...next[idx], thumbnail };
                        return { ...p, videos: next };
                      })
                    }
                  />
                </div>
              ))}
            </div>
          </SectionBlock>
        )}

        {selectedLayer === 'services' && (
          <SectionBlock title={`Services (${state.services.length})`}>
            <button
              type="button"
              onClick={() =>
                onChange((p) => {
                  const num = String(p.services.length + 1).padStart(2, '0');
                  return {
                    ...p,
                    services: [
                      ...p.services,
                      {
                        number: num,
                        title: 'NEW SERVICE',
                        description: 'Deskripsi singkat layanan baru.',
                        deliverables: 'Strategy / Execution / Delivery',
                      },
                    ],
                  };
                })
              }
              className="flex w-full items-center justify-center gap-1.5 rounded-md border border-[#C7FF45]/40 bg-[#C7FF45]/10 px-3 py-2 text-[11px] font-semibold text-[#C7FF45] hover:bg-[#C7FF45]/20"
            >
              <Plus className="h-3.5 w-3.5" />
              Add Service
            </button>
            <div className="space-y-3 pt-2">
              {state.services.map((srv, idx) => (
                <div
                  key={`${srv.number}-${idx}`}
                  className="space-y-2 rounded-lg border border-white/10 bg-[#121214] p-3"
                >
                  <div className="flex items-center justify-between">
                    <span className="font-mono text-[10px] text-[#C7FF45]">
                      {srv.number}
                    </span>
                    <button
                      type="button"
                      onClick={() =>
                        onChange((p) => ({
                          ...p,
                          services: p.services.filter((_, i) => i !== idx),
                        }))
                      }
                      className="rounded p-1 text-neutral-500 hover:bg-red-500/15 hover:text-red-400"
                      aria-label={`Hapus ${srv.title}`}
                    >
                      <Trash2 className="h-3.5 w-3.5" />
                    </button>
                  </div>
                  <TextInput
                    label="Title"
                    value={srv.title}
                    onChange={(title) =>
                      onChange((p) => {
                        const next = [...p.services];
                        next[idx] = { ...next[idx], title };
                        return { ...p, services: next };
                      })
                    }
                  />
                  <TextArea
                    label="Description"
                    rows={2}
                    value={srv.description}
                    onChange={(description) =>
                      onChange((p) => {
                        const next = [...p.services];
                        next[idx] = { ...next[idx], description };
                        return { ...p, services: next };
                      })
                    }
                  />
                  <TextInput
                    label="Deliverables"
                    value={srv.deliverables}
                    onChange={(deliverables) =>
                      onChange((p) => {
                        const next = [...p.services];
                        next[idx] = { ...next[idx], deliverables };
                        return { ...p, services: next };
                      })
                    }
                  />
                </div>
              ))}
            </div>
          </SectionBlock>
        )}

        {selectedLayer === 'experience' && (
          <SectionBlock title={`Experience (${state.experience.length})`}>
            <button
              type="button"
              onClick={() =>
                onChange((p) => ({
                  ...p,
                  experience: [
                    ...p.experience,
                    {
                      id: `exp-${Date.now()}`,
                      period: '2026 — PRESENT',
                      organization: 'Organisasi Baru',
                      role: 'Creative Contributor',
                      description: 'Ringkasan peran dan pencapaian.',
                      contribution: 'Kontribusi utama',
                      image: '/src/assets/images/project_street_photo_1798338944680.jpg',
                    },
                  ],
                }))
              }
              className="flex w-full items-center justify-center gap-1.5 rounded-md border border-[#C7FF45]/40 bg-[#C7FF45]/10 px-3 py-2 text-[11px] font-semibold text-[#C7FF45] hover:bg-[#C7FF45]/20"
            >
              <Plus className="h-3.5 w-3.5" />
              Add Experience
            </button>
            <div className="space-y-3 pt-2">
              {state.experience.map((exp, idx) => (
                <div
                  key={exp.id}
                  className="space-y-2 rounded-lg border border-white/10 bg-[#121214] p-3"
                >
                  <div className="flex items-center justify-between">
                    <span className="font-mono text-[10px] text-neutral-400">
                      Item {idx + 1}
                    </span>
                    <button
                      type="button"
                      onClick={() =>
                        onChange((p) => ({
                          ...p,
                          experience: p.experience.filter((x) => x.id !== exp.id),
                        }))
                      }
                      className="rounded p-1 text-neutral-500 hover:bg-red-500/15 hover:text-red-400"
                      aria-label={`Hapus ${exp.organization}`}
                    >
                      <Trash2 className="h-3.5 w-3.5" />
                    </button>
                  </div>
                  <TextInput
                    label="Period"
                    value={exp.period}
                    onChange={(period) =>
                      onChange((p) => {
                        const next = [...p.experience];
                        next[idx] = { ...next[idx], period };
                        return { ...p, experience: next };
                      })
                    }
                  />
                  <TextInput
                    label="Organization"
                    value={exp.organization}
                    onChange={(organization) =>
                      onChange((p) => {
                        const next = [...p.experience];
                        next[idx] = { ...next[idx], organization };
                        return { ...p, experience: next };
                      })
                    }
                  />
                  <TextInput
                    label="Role"
                    value={exp.role}
                    onChange={(role) =>
                      onChange((p) => {
                        const next = [...p.experience];
                        next[idx] = { ...next[idx], role };
                        return { ...p, experience: next };
                      })
                    }
                  />
                  <TextArea
                    label="Description"
                    rows={2}
                    value={exp.description}
                    onChange={(description) =>
                      onChange((p) => {
                        const next = [...p.experience];
                        next[idx] = { ...next[idx], description };
                        return { ...p, experience: next };
                      })
                    }
                  />
                  <ImagePickerField
                    label="Preview Image"
                    value={exp.image}
                    onChange={(image) =>
                      onChange((p) => {
                        const next = [...p.experience];
                        next[idx] = { ...next[idx], image };
                        return { ...p, experience: next };
                      })
                    }
                  />
                </div>
              ))}
            </div>
          </SectionBlock>
        )}

        {selectedLayer === 'process' && (
          <SectionBlock title="Before / After Comparison">
            <TextInput
              label="Heading"
              value={state.processHeading}
              onChange={(processHeading) =>
                onChange((p) => ({ ...p, processHeading }))
              }
            />
            <TextArea
              label="Description"
              value={state.processDescription}
              onChange={(processDescription) =>
                onChange((p) => ({ ...p, processDescription }))
              }
            />
            <ImagePickerField
              label="Comparison Photo"
              value={state.processCompareImage}
              onChange={(processCompareImage) =>
                onChange((p) => ({ ...p, processCompareImage }))
              }
            />
          </SectionBlock>
        )}

        {selectedLayer === 'values' && (
          <SectionBlock title="Creative Values">
            <TextInput
              label="Section Heading"
              value={state.valuesHeading}
              onChange={(valuesHeading) =>
                onChange((p) => ({ ...p, valuesHeading }))
              }
            />
            <div className="space-y-3 pt-1">
              {state.values.map((val, idx) => (
                <div
                  key={val.number}
                  className="space-y-2 rounded-lg border border-white/10 bg-[#121214] p-3"
                >
                  <span className="font-mono text-[10px] text-[#C7FF45]">
                    {val.number}
                  </span>
                  <TextInput
                    label="Title"
                    value={val.title}
                    onChange={(title) =>
                      onChange((p) => {
                        const next = [...p.values];
                        next[idx] = { ...next[idx], title };
                        return { ...p, values: next };
                      })
                    }
                  />
                  <TextArea
                    label="Description"
                    rows={2}
                    value={val.description}
                    onChange={(description) =>
                      onChange((p) => {
                        const next = [...p.values];
                        next[idx] = { ...next[idx], description };
                        return { ...p, values: next };
                      })
                    }
                  />
                </div>
              ))}
            </div>
          </SectionBlock>
        )}

        {selectedLayer === 'contact' && (
          <>
            <SectionBlock title="Contact Section Copy">
              <TextInput
                label="Heading"
                value={state.contact.heading}
                onChange={(heading) =>
                  onChange((p) => ({ ...p, contact: { ...p.contact, heading } }))
                }
              />
              <TextArea
                label="Description"
                value={state.contact.description}
                onChange={(description) =>
                  onChange((p) => ({ ...p, contact: { ...p.contact, description } }))
                }
              />
              <TextInput
                label="CTA Label"
                value={state.contact.ctaLabel}
                onChange={(ctaLabel) =>
                  onChange((p) => ({ ...p, contact: { ...p.contact, ctaLabel } }))
                }
              />
              <TextArea
                label="Marquee Text"
                rows={2}
                value={state.contact.marqueeText}
                onChange={(marqueeText) =>
                  onChange((p) => ({ ...p, contact: { ...p.contact, marqueeText } }))
                }
              />
            </SectionBlock>

            <SectionBlock title="Direct Links">
              <TextInput
                label="Email"
                value={state.profile.email}
                onChange={(email) =>
                  onChange((p) => ({ ...p, profile: { ...p.profile, email } }))
                }
              />
              <TextInput
                label="WhatsApp"
                value={state.profile.whatsapp}
                onChange={(whatsapp) =>
                  onChange((p) => ({ ...p, profile: { ...p.profile, whatsapp } }))
                }
              />
              <TextInput
                label="Instagram URL"
                value={state.profile.instagram}
                onChange={(instagram) =>
                  onChange((p) => ({ ...p, profile: { ...p.profile, instagram } }))
                }
              />
              <TextInput
                label="Behance URL"
                value={state.profile.behance}
                onChange={(behance) =>
                  onChange((p) => ({ ...p, profile: { ...p.profile, behance } }))
                }
              />
              <TextInput
                label="LinkedIn URL"
                value={state.profile.linkedin}
                onChange={(linkedin) =>
                  onChange((p) => ({ ...p, profile: { ...p.profile, linkedin } }))
                }
              />
            </SectionBlock>
          </>
        )}
      </div>
    </aside>
  );
}
