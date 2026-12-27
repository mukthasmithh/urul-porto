import { useEffect, useRef, useState } from 'react';
import { AnimatePresence, motion } from 'framer-motion';
import {
  Cloud,
  CloudOff,
  Download,
  FileArchive,
  Image as ImageIcon,
  Layers,
  LogOut,
  Plus,
  RotateCcw,
  Save,
  SlidersHorizontal,
  Trash2,
  Type,
  Upload,
  X,
} from 'lucide-react';
import {
  BUILTIN_IMAGES,
  CLIP_COLOR_SWATCHES,
  LANYARD_TEMPLATES,
  type LanyardConfig,
  type LanyardTemplateId,
} from '../../types/editorTypes';
import {
  mergeSiteContent,
  type SiteBackgroundConfig,
  type SiteContentState,
} from '../../types/siteContentTypes';
import {
  SITE_ACCENT_PRESETS,
  type SiteAccentPreset,
} from './LanyardCustomizerDrawer';
import { compressImageFile } from '../../utils/siteStorage';
import { downloadSiteBackupZip } from '../../utils/backupZip';

export type EditorDrawerTab = 'background' | 'text' | 'photos' | 'lanyard';
export type EditorSaveStatus = 'idle' | 'saving' | 'saved' | 'error';
export type CloudSyncStatus = 'signed_out' | 'loading' | 'syncing' | 'synced' | 'error';

export interface CloudUserInfo {
  uid: string;
  displayName: string | null;
  email: string | null;
}

interface SiteEditorFormDrawerProps {
  open: boolean;
  initialTab?: EditorDrawerTab;
  initialPhotoSubTab?: 'projects' | 'gallery' | 'videos';
  focusProjectId?: string | null;
  onClose: () => void;
  content: SiteContentState;
  onChange: (updater: (prev: SiteContentState) => SiteContentState) => void;
  onResetAll: () => void;
  onOpenStudioEditor?: () => void;
  storageWarning?: string | null;
  saveStatus?: EditorSaveStatus;
  onSaveNow?: () => void;
  cloudUser?: CloudUserInfo | null;
  cloudStatus?: CloudSyncStatus;
  onSignInGoogle?: () => void;
  onSignOutGoogle?: () => void;
  onSyncNow?: () => void;
}

const STRAP_COLORS = [
  { label: 'Red', hex: '#FF2E1A', text: '#FFFFFF' },
  { label: 'Black', hex: '#111113', text: '#F5F5F2' },
  { label: 'Cobalt', hex: '#1D4ED8', text: '#FFFFFF' },
  { label: 'Silver', hex: '#E5E7EB', text: '#0F172A' },
  { label: 'Olive', hex: '#273021', text: '#C7FF45' },
];

const PROJECT_CATEGORY_OPTIONS = [
  'GRAPHIC DESIGN',
  'PHOTOGRAPHY',
  'VIDEOGRAPHY',
  'PHOTO MANIPULATION',
  'MOTION GRAPHICS',
  'CREATIVE EXPERIMENTS',
];

const PHOTO_GENRE_OPTIONS = [
  'PORTRAIT',
  'LANDSCAPE',
  'STREET',
  'COMMERCIAL',
  'CREATIVE',
] as const;

function FormField({
  label,
  value,
  onChange,
  multiline = false,
  placeholder,
  rows = 2,
}: {
  label: string;
  value: string;
  onChange: (val: string) => void;
  multiline?: boolean;
  placeholder?: string;
  rows?: number;
}) {
  return (
    <div>
      <label className="mb-1 block text-[11px] font-medium text-[#52524E]">
        {label}
      </label>
      {multiline ? (
        <textarea
          rows={rows}
          value={value}
          onChange={(e) => onChange(e.target.value)}
          placeholder={placeholder}
          className="w-full resize-y rounded-lg border border-[#DADAD3] bg-white px-3 py-2 text-xs leading-relaxed text-[#0B0B0C] placeholder:text-[#9A9A92] focus:border-[#0B0B0C] focus:outline-none"
        />
      ) : (
        <input
          type="text"
          value={value}
          onChange={(e) => onChange(e.target.value)}
          placeholder={placeholder}
          className="w-full rounded-lg border border-[#DADAD3] bg-white px-3 py-2 text-xs text-[#0B0B0C] placeholder:text-[#9A9A92] focus:border-[#0B0B0C] focus:outline-none"
        />
      )}
    </div>
  );
}

function ImageUploadField({
  label,
  value,
  onChange,
  showBuiltins = true,
  allowClear = false,
}: {
  label: string;
  value: string;
  onChange: (src: string) => void;
  showBuiltins?: boolean;
  allowClear?: boolean;
}) {
  const inputRef = useRef<HTMLInputElement>(null);
  const [processing, setProcessing] = useState(false);

  const handleFile = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    e.target.value = '';
    if (!file) return;
    setProcessing(true);
    try {
      const maxDim = label.toLowerCase().includes('background') ? 1920 : 1400;
      const compressed = await compressImageFile(file, { maxDim, quality: 0.84 });
      onChange(compressed);
    } catch {
      // ignore failed decode
    } finally {
      setProcessing(false);
    }
  };

  return (
    <div className="space-y-2">
      <div className="flex items-center justify-between gap-2">
        <span className="text-[11px] font-medium text-[#52524E]">{label}</span>
        <div className="flex items-center gap-2">
          <button
            type="button"
            disabled={processing}
            onClick={() => inputRef.current?.click()}
            className="inline-flex items-center gap-1 rounded-md border border-[#DADAD3] bg-white px-2 py-1 text-[10px] font-semibold text-[#0B0B0C] hover:bg-[#F0F0EC] disabled:opacity-60"
          >
            <Upload className="h-3 w-3" aria-hidden="true" />
            {processing ? 'Memproses...' : 'Upload Foto'}
          </button>
          {allowClear && value && (
            <button
              type="button"
              onClick={() => onChange('')}
              className="rounded-md border border-[#DADAD3] px-2 py-1 text-[10px] font-medium text-[#B91C1C] hover:bg-[#FEF2F2]"
            >
              Hapus
            </button>
          )}
        </div>
        <input
          ref={inputRef}
          type="file"
          accept="image/*"
          onChange={handleFile}
          className="hidden"
        />
      </div>

      {value && (
        <div className="overflow-hidden rounded-lg border border-[#E2E2DC] bg-[#EFEFEB]">
          <img
            src={value}
            alt={label}
            className="h-24 w-full object-cover"
          />
        </div>
      )}

      <input
        type="text"
        value={value}
        onChange={(e) => onChange(e.target.value)}
        placeholder="Atau tempel URL foto (https://...)"
        className="w-full rounded-lg border border-[#DADAD3] bg-white px-3 py-1.5 font-mono text-[11px] text-[#0B0B0C] placeholder:text-[#9A9A92] focus:border-[#0B0B0C] focus:outline-none"
      />

      {showBuiltins && (
        <div className="grid grid-cols-6 gap-1.5">
          {BUILTIN_IMAGES.map((img) => {
            const active = value === img.src;
            return (
              <button
                key={img.src}
                type="button"
                onClick={() => onChange(img.src)}
                title={img.label}
                className={`overflow-hidden rounded border-2 transition-opacity ${
                  active
                    ? 'border-[#0B0B0C] opacity-100'
                    : 'border-transparent opacity-65 hover:opacity-100'
                }`}
              >
                <img
                  src={img.src}
                  alt={img.label}
                  className="aspect-square w-full object-cover"
                />
              </button>
            );
          })}
        </div>
      )}
    </div>
  );
}

function ColorRow({
  label,
  value,
  onChange,
}: {
  label: string;
  value: string;
  onChange: (hex: string) => void;
}) {
  return (
    <div className="flex items-center justify-between gap-3">
      <span className="text-[11px] font-medium text-[#52524E]">{label}</span>
      <div className="flex items-center gap-2">
        <input
          type="color"
          value={/^#[0-9a-fA-F]{6}$/.test(value) ? value : '#0B0B0C'}
          onChange={(e) => onChange(e.target.value)}
          className="h-7 w-7 cursor-pointer rounded border border-[#D8D8D2] bg-white p-0.5"
        />
        <input
          type="text"
          value={value}
          onChange={(e) => onChange(e.target.value)}
          className="w-20 rounded border border-[#DADAD3] bg-white px-2 py-1 font-mono text-[11px] text-[#0B0B0C]"
        />
      </div>
    </div>
  );
}

export function SiteEditorFormDrawer({
  open,
  initialTab = 'background',
  initialPhotoSubTab = 'projects',
  focusProjectId = null,
  onClose,
  content,
  onChange,
  onResetAll,
  onOpenStudioEditor,
  storageWarning,
  saveStatus = 'saved',
  onSaveNow,
  cloudUser = null,
  cloudStatus = 'signed_out',
  onSignInGoogle,
  onSignOutGoogle,
  onSyncNow,
}: SiteEditorFormDrawerProps) {
  const [tab, setTab] = useState<EditorDrawerTab>(initialTab);
  const [photoSubTab, setPhotoSubTab] = useState<'projects' | 'gallery' | 'videos'>(
    initialPhotoSubTab
  );
  const [textSection, setTextSection] = useState<
    'hero' | 'about' | 'services' | 'process' | 'contact'
  >('hero');
  const [importMsg, setImportMsg] = useState<string | null>(null);
  const [zipping, setZipping] = useState(false);
  const importRef = useRef<HTMLInputElement>(null);

  const prevOpenRef = useRef(false);
  if (open && !prevOpenRef.current) {
    if (tab !== initialTab) {
      setTab(initialTab);
    }
    if (photoSubTab !== initialPhotoSubTab) {
      setPhotoSubTab(initialPhotoSubTab);
    }
  }
  prevOpenRef.current = open;

  useEffect(() => {
    if (!open || tab !== 'photos' || photoSubTab !== 'projects' || !focusProjectId) {
      return;
    }
    const timer = window.setTimeout(() => {
      const target = document.getElementById(`editor-project-${focusProjectId}`);
      target?.scrollIntoView({ behavior: 'smooth', block: 'center' });
    }, 180);
    return () => window.clearTimeout(timer);
  }, [open, tab, photoSubTab, focusProjectId]);

  const updateBg = (patch: Partial<SiteBackgroundConfig>) =>
    onChange((prev) => ({
      ...prev,
      background: { ...prev.background, ...patch },
    }));

  const updateLanyard = (patch: Partial<LanyardConfig>) =>
    onChange((prev) => ({
      ...prev,
      lanyard: { ...prev.lanyard, ...patch },
    }));

  const applyAccentPreset = (preset: SiteAccentPreset) =>
    onChange((prev) => ({
      ...prev,
      accentId: preset.id,
      accentColor: preset.accent,
      accentInk: preset.accentInk,
      lanyard: {
        ...prev.lanyard,
        strapAccentColor: preset.accent,
        strapBgColor: preset.id === 'acid-lime' ? '#111113' : preset.accent,
        strapTextColor: preset.id === 'acid-lime' ? '#F5F5F2' : preset.accentInk,
      },
    }));

  const handleTemplateSelect = (templateId: LanyardTemplateId) => {
    const found = LANYARD_TEMPLATES.find((t) => t.id === templateId);
    if (!found) return;
    updateLanyard({ template: templateId, ...found.defaults });
  };

  const handleExportJson = () => {
    const blob = new Blob([JSON.stringify(content, null, 2)], {
      type: 'application/json',
    });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = 'lanyard-website-config.json';
    a.style.display = 'none';
    document.body.appendChild(a);
    a.click();
    a.remove();
    window.setTimeout(() => URL.revokeObjectURL(url), 1200);
    setImportMsg('File backup JSON berhasil diunduh. Kirim ke HP lalu tekan Import.');
    window.setTimeout(() => setImportMsg(null), 4000);
  };

  const handleExportZip = async () => {
    if (zipping) return;
    setZipping(true);
    try {
      const { filename, mediaCount } = await downloadSiteBackupZip(content);
      setImportMsg(`Backup ZIP (${mediaCount} media) diunduh: ${filename}`);
    } catch {
      setImportMsg('Gagal membuat file ZIP. Coba lagi.');
    } finally {
      setZipping(false);
      window.setTimeout(() => setImportMsg(null), 4500);
    }
  };

  const handleImportJson = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    const reader = new FileReader();
    reader.onload = () => {
      try {
        const parsed = JSON.parse(String(reader.result));
        onChange((prev) => mergeSiteContent(parsed, prev));
        setImportMsg('Konfigurasi JSON berhasil dimuat.');
      } catch {
        setImportMsg('Gagal membaca file JSON.');
      }
      window.setTimeout(() => setImportMsg(null), 2600);
    };
    reader.readAsText(file);
    e.target.value = '';
  };

  const TABS: { id: EditorDrawerTab; label: string; icon: typeof ImageIcon }[] = [
    { id: 'background', label: 'Background', icon: ImageIcon },
    { id: 'text', label: 'Semua Teks', icon: Type },
    { id: 'photos', label: 'Foto & Karya', icon: Layers },
    { id: 'lanyard', label: 'Lanyard 3D', icon: SlidersHorizontal },
  ];

  return (
    <AnimatePresence>
      {open && (
        <>
          <motion.div
            key="site-editor-backdrop"
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            transition={{ duration: 0.2 }}
            onClick={onClose}
            className="fixed inset-0 z-[80] bg-black/30"
            aria-hidden="true"
          />

          <motion.aside
            key="site-editor-drawer"
            role="dialog"
            aria-modal="true"
            aria-label="Formulir edit website"
            initial={{ x: '100%' }}
            animate={{ x: 0 }}
            exit={{ x: '100%' }}
            transition={{ duration: 0.3, ease: [0.16, 1, 0.3, 1] }}
            className="fixed top-0 right-0 bottom-0 z-[90] flex w-full max-w-[440px] flex-col border-l border-[#DEDED8] bg-[#FAFAFA] text-[#0B0B0C] shadow-2xl"
          >
            {/* Header */}
            <div className="flex items-center justify-between gap-3 border-b border-[#E5E5DF] bg-white px-5 py-3.5">
              <div className="min-w-0">
                <h2 className="font-display text-base font-bold tracking-tight">
                  Edit Website
                </h2>
                <p className="text-[11px] text-[#6B6B65]">
                  {cloudUser && cloudStatus === 'synced' && 'Tersinkron otomatis ke Cloud & perangkat ini'}
                  {cloudUser && cloudStatus === 'syncing' && 'Menyinkronkan ke Cloud...'}
                  {cloudUser && cloudStatus === 'loading' && 'Memuat data dari Cloud...'}
                  {cloudUser && cloudStatus === 'error' && 'Gagal sinkron ke Cloud (tersimpan lokal)'}
                  {!cloudUser && saveStatus === 'saving' && 'Menyimpan ke perangkat ini...'}
                  {!cloudUser && saveStatus === 'saved' && 'Tersimpan lokal · Masuk Google untuk sinkron ke HP'}
                  {!cloudUser && saveStatus === 'error' && 'Gagal menyimpan di browser ini'}
                  {!cloudUser && saveStatus === 'idle' && 'Siap menyimpan perubahan'}
                </p>
              </div>
              <button
                type="button"
                onClick={onClose}
                aria-label="Tutup formulir edit"
                className="inline-flex h-8 w-8 shrink-0 items-center justify-center rounded-full border border-[#D8D8D2] text-[#0B0B0C] hover:bg-[#0B0B0C] hover:text-white"
              >
                <X className="h-4 w-4" aria-hidden="true" />
              </button>
            </div>

            {/* Tabs */}
            <div className="grid grid-cols-4 gap-1 border-b border-[#E5E5DF] bg-[#F2F2EE] p-1.5">
              {TABS.map((item) => {
                const Icon = item.icon;
                const active = tab === item.id;
                return (
                  <button
                    key={item.id}
                    type="button"
                    onClick={() => setTab(item.id)}
                    className={`flex flex-col items-center gap-1 rounded-md px-2 py-2 text-[10px] font-semibold transition-colors ${
                      active
                        ? 'bg-[#0B0B0C] text-white'
                        : 'text-[#52524E] hover:bg-white/60 hover:text-[#0B0B0C]'
                    }`}
                  >
                    <Icon className="h-3.5 w-3.5" aria-hidden="true" />
                    <span className="whitespace-nowrap">{item.label}</span>
                  </button>
                );
              })}
            </div>

            {/* Scrollable Body */}
            <div className="flex-1 space-y-6 overflow-y-auto px-5 py-5">
              {/* Cloud Sync Control */}
              {(onSignInGoogle || cloudUser) && (
                <div className="flex items-center justify-between gap-3 rounded-xl border border-[#E2E2DC] bg-white px-3.5 py-2.5">
                  <div className="flex min-w-0 items-center gap-2.5">
                    {cloudUser ? (
                      <Cloud className="h-4 w-4 shrink-0 text-[#0B0B0C]" aria-hidden="true" />
                    ) : (
                      <CloudOff className="h-4 w-4 shrink-0 text-[#7A7A72]" aria-hidden="true" />
                    )}
                    <div className="min-w-0">
                      <p className="truncate text-xs font-semibold text-[#0B0B0C]">
                        {cloudUser
                          ? cloudUser.displayName || cloudUser.email || 'Akun Google'
                          : 'Sinkronisasi Cloud HP'}
                      </p>
                      <p className="truncate text-[10px] text-[#6B6B65]">
                        {cloudUser
                          ? cloudStatus === 'syncing'
                            ? 'Sedang mengunggah perubahan...'
                            : cloudStatus === 'loading'
                            ? 'Mengambil data terbaru...'
                            : cloudStatus === 'error'
                            ? 'Sinkronisasi tertunda, coba lagi'
                            : 'Tersinkron di komputer & HP'
                          : 'Masuk Google agar editan tidak mengulang di HP'}
                      </p>
                    </div>
                  </div>
                  {cloudUser ? (
                    <div className="flex shrink-0 items-center gap-1.5">
                      {onSyncNow && (
                        <button
                          type="button"
                          onClick={onSyncNow}
                          disabled={cloudStatus === 'syncing' || cloudStatus === 'loading'}
                          className="rounded-full border border-[#DADAD3] px-2.5 py-1 text-[10px] font-semibold text-[#0B0B0C] hover:bg-[#F2F2EE] disabled:opacity-50"
                        >
                          Sync
                        </button>
                      )}
                      {onSignOutGoogle && (
                        <button
                          type="button"
                          onClick={onSignOutGoogle}
                          aria-label="Keluar dari akun Google"
                          title="Keluar"
                          className="inline-flex h-7 w-7 items-center justify-center rounded-full border border-[#DADAD3] text-[#52524E] hover:bg-[#FEF2F2] hover:text-[#B91C1C]"
                        >
                          <LogOut className="h-3 w-3" aria-hidden="true" />
                        </button>
                      )}
                    </div>
                  ) : (
                    onSignInGoogle && (
                      <button
                        type="button"
                        onClick={onSignInGoogle}
                        className="shrink-0 rounded-full bg-[#0B0B0C] px-3 py-1.5 text-[10px] font-semibold text-white hover:opacity-85"
                      >
                        Masuk Google
                      </button>
                    )
                  )}
                </div>
              )}

              {storageWarning && (
                <div className="rounded-lg border border-amber-300 bg-amber-50 px-3 py-2 text-[11px] text-amber-900">
                  {storageWarning}
                </div>
              )}
              {importMsg && (
                <div className="rounded-lg border border-emerald-300 bg-emerald-50 px-3 py-2 text-[11px] text-emerald-900">
                  {importMsg}
                </div>
              )}

              {/* TAB 1: BACKGROUND & WARNA */}
              {tab === 'background' && (
                <div className="space-y-6">
                  <div className="space-y-4 rounded-xl border border-[#E2E2DC] bg-white p-4">
                    <div className="flex items-center justify-between">
                      <div>
                        <p className="text-xs font-bold">Foto Background Website</p>
                        <p className="text-[11px] text-[#6B6B65]">
                          Tampilkan foto di belakang seluruh halaman.
                        </p>
                      </div>
                      <button
                        type="button"
                        onClick={() =>
                          updateBg({
                            enabled: !content.background.enabled,
                            imageSrc:
                              content.background.imageSrc || BUILTIN_IMAGES[3].src,
                          })
                        }
                        className={`rounded-full px-3 py-1 text-[11px] font-semibold transition-colors ${
                          content.background.enabled
                            ? 'bg-[#0B0B0C] text-white'
                            : 'bg-[#E9E9E3] text-[#52524E]'
                        }`}
                      >
                        {content.background.enabled ? 'Aktif' : 'Nonaktif'}
                      </button>
                    </div>

                    <ImageUploadField
                      label="Pilih / Upload Foto Background"
                      value={content.background.imageSrc}
                      allowClear
                      onChange={(src) =>
                        updateBg({
                          imageSrc: src,
                          enabled: Boolean(src),
                        })
                      }
                    />

                    <div className="grid grid-cols-2 gap-3">
                      <div>
                        <label className="mb-1 block text-[11px] text-[#52524E]">
                          Ukuran Foto
                        </label>
                        <select
                          value={content.background.size}
                          onChange={(e) =>
                            updateBg({ size: e.target.value as 'cover' | 'contain' })
                          }
                          className="w-full rounded-lg border border-[#DADAD3] bg-white px-2.5 py-1.5 text-xs"
                        >
                          <option value="cover">Penuh (Cover)</option>
                          <option value="contain">Utuh (Contain)</option>
                        </select>
                      </div>
                      <div>
                        <label className="mb-1 block text-[11px] text-[#52524E]">
                          Posisi Foto
                        </label>
                        <select
                          value={content.background.position}
                          onChange={(e) =>
                            updateBg({
                              position: e.target.value as 'center' | 'top' | 'bottom',
                            })
                          }
                          className="w-full rounded-lg border border-[#DADAD3] bg-white px-2.5 py-1.5 text-xs"
                        >
                          <option value="center">Tengah</option>
                          <option value="top">Atas</option>
                          <option value="bottom">Bawah</option>
                        </select>
                      </div>
                    </div>

                    <div className="space-y-3 pt-1">
                      <label className="block">
                        <span className="mb-1 flex justify-between text-[11px] text-[#52524E]">
                          <span>Transparansi Foto</span>
                          <span className="font-mono tabular-nums">{content.background.opacity}%</span>
                        </span>
                        <input
                          type="range"
                          min={0}
                          max={100}
                          value={content.background.opacity}
                          onChange={(e) => updateBg({ opacity: Number(e.target.value) })}
                          className="w-full accent-[#0B0B0C]"
                        />
                      </label>

                      <label className="block">
                        <span className="mb-1 flex justify-between text-[11px] text-[#52524E]">
                          <span>Efek Blur Background</span>
                          <span className="font-mono tabular-nums">{content.background.blur}px</span>
                        </span>
                        <input
                          type="range"
                          min={0}
                          max={20}
                          value={content.background.blur}
                          onChange={(e) => updateBg({ blur: Number(e.target.value) })}
                          className="w-full accent-[#0B0B0C]"
                        />
                      </label>

                      <label className="block">
                        <span className="mb-1 flex justify-between text-[11px] text-[#52524E]">
                          <span>Lapisan Overlay (Keterbacaan Teks)</span>
                          <span className="font-mono tabular-nums">{content.background.overlayOpacity}%</span>
                        </span>
                        <input
                          type="range"
                          min={0}
                          max={95}
                          value={content.background.overlayOpacity}
                          onChange={(e) =>
                            updateBg({ overlayOpacity: Number(e.target.value) })
                          }
                          className="w-full accent-[#0B0B0C]"
                        />
                      </label>

                      <label className="block">
                        <span className="mb-1 flex justify-between text-[11px] text-[#52524E]">
                          <span>Kepekatan Warna Section</span>
                          <span className="font-mono tabular-nums">{content.background.sectionTintOpacity}%</span>
                        </span>
                        <input
                          type="range"
                          min={0}
                          max={100}
                          value={content.background.sectionTintOpacity}
                          onChange={(e) =>
                            updateBg({ sectionTintOpacity: Number(e.target.value) })
                          }
                          className="w-full accent-[#0B0B0C]"
                        />
                      </label>

                      <ColorRow
                        label="Warna Overlay"
                        value={content.background.overlayColor}
                        onChange={(hex) => updateBg({ overlayColor: hex })}
                      />
                    </div>
                  </div>

                  {/* Theme Colors */}
                  <div className="space-y-4 rounded-xl border border-[#E2E2DC] bg-white p-4">
                    <p className="text-xs font-bold">Warna &amp; Aksen Tema</p>
                    <div className="grid grid-cols-2 gap-2">
                      {SITE_ACCENT_PRESETS.map((preset) => {
                        const active = content.accentId === preset.id;
                        return (
                          <button
                            key={preset.id}
                            type="button"
                            onClick={() => applyAccentPreset(preset)}
                            className={`flex items-center gap-2 rounded-lg border px-3 py-2 text-xs font-medium transition-colors ${
                              active
                                ? 'border-[#0B0B0C] bg-[#0B0B0C] text-white'
                                : 'border-[#E2E2DC] bg-[#FAFAFA] text-[#0B0B0C] hover:border-[#0B0B0C]'
                            }`}
                          >
                            <span
                              className="h-3.5 w-3.5 rounded-full border border-black/15"
                              style={{ backgroundColor: preset.accent }}
                            />
                            {preset.label}
                          </button>
                        );
                      })}
                    </div>

                    <div className="space-y-2.5 border-t border-[#ECECE6] pt-3">
                      <ColorRow
                        label="Warna Aksen Kustom"
                        value={content.accentColor}
                        onChange={(hex) =>
                          onChange((prev) => ({
                            ...prev,
                            accentId: 'custom',
                            accentColor: hex,
                          }))
                        }
                      />
                      <ColorRow
                        label="Warna Latar Halaman"
                        value={content.background.pageBgColor}
                        onChange={(hex) => updateBg({ pageBgColor: hex })}
                      />
                      <ColorRow
                        label="Warna Teks Utama"
                        value={content.background.pageInkColor}
                        onChange={(hex) => updateBg({ pageInkColor: hex })}
                      />
                    </div>
                  </div>
                </div>
              )}

              {/* TAB 2: SEMUA TEKS */}
              {tab === 'text' && (
                <div className="space-y-5">
                  <div className="flex flex-wrap gap-1.5">
                    {(
                      [
                        { id: 'hero', label: 'Hero & Nav' },
                        { id: 'about', label: 'About & Karir' },
                        { id: 'services', label: 'Layanan' },
                        { id: 'process', label: 'Proses & Prinsip' },
                        { id: 'contact', label: 'Kontak & Footer' },
                      ] as const
                    ).map((s) => (
                      <button
                        key={s.id}
                        type="button"
                        onClick={() => setTextSection(s.id)}
                        className={`rounded-md px-2.5 py-1.5 text-[11px] font-semibold transition-colors ${
                          textSection === s.id
                            ? 'bg-[#0B0B0C] text-white'
                            : 'bg-[#ECECE6] text-[#52524E] hover:text-[#0B0B0C]'
                        }`}
                      >
                        {s.label}
                      </button>
                    ))}
                  </div>

                  {textSection === 'hero' && (
                    <div className="space-y-3 rounded-xl border border-[#E2E2DC] bg-white p-4">
                      <p className="text-xs font-bold">Header &amp; Navigasi</p>
                      <FormField
                        label="Nama Brand (Logo Teks)"
                        value={content.brandWordmark}
                        onChange={(val) =>
                          onChange((p) => ({ ...p, brandWordmark: val }))
                        }
                      />
                      <div className="grid grid-cols-2 gap-2">
                        {content.navLinks.map((nav, idx) => (
                          <FormField
                            key={nav.id}
                            label={`Menu ${idx + 1}`}
                            value={nav.label}
                            onChange={(val) =>
                              onChange((p) => ({
                                ...p,
                                navLinks: p.navLinks.map((n, i) =>
                                  i === idx ? { ...n, label: val } : n
                                ),
                              }))
                            }
                          />
                        ))}
                        <FormField
                          label="Tombol Header"
                          value={content.headerCta}
                          onChange={(val) =>
                            onChange((p) => ({ ...p, headerCta: val }))
                          }
                        />
                      </div>

                      <div className="space-y-3 border-t border-[#ECECE6] pt-4">
                        <p className="text-xs font-bold">Bagian Hero</p>
                        <div className="grid grid-cols-2 gap-2">
                          <FormField
                            label="Profesi / Kicker"
                            value={content.hero.kickerRole}
                            onChange={(val) =>
                              onChange((p) => ({
                                ...p,
                                hero: { ...p.hero, kickerRole: val },
                              }))
                            }
                          />
                          <FormField
                            label="Kota"
                            value={content.hero.kickerCity}
                            onChange={(val) =>
                              onChange((p) => ({
                                ...p,
                                hero: { ...p.hero, kickerCity: val },
                              }))
                            }
                          />
                        </div>
                        <FormField
                          label="Judul Utama Hero"
                          value={content.hero.headline}
                          onChange={(val) =>
                            onChange((p) => ({
                              ...p,
                              hero: { ...p.hero, headline: val },
                            }))
                          }
                        />
                        <FormField
                          label="Deskripsi Hero"
                          value={content.hero.subheadline}
                          multiline
                          rows={3}
                          onChange={(val) =>
                            onChange((p) => ({
                              ...p,
                              hero: { ...p.hero, subheadline: val },
                            }))
                          }
                        />
                        <div className="grid grid-cols-2 gap-2">
                          <FormField
                            label="Tombol Utama"
                            value={content.hero.primaryCta}
                            onChange={(val) =>
                              onChange((p) => ({
                                ...p,
                                hero: { ...p.hero, primaryCta: val },
                              }))
                            }
                          />
                          <FormField
                            label="Tombol Kedua"
                            value={content.hero.secondaryCta}
                            onChange={(val) =>
                              onChange((p) => ({
                                ...p,
                                hero: { ...p.hero, secondaryCta: val },
                              }))
                            }
                          />
                        </div>
                        <FormField
                          label="Petunjuk Interaksi"
                          value={content.hero.interactionHint}
                          onChange={(val) =>
                            onChange((p) => ({
                              ...p,
                              hero: { ...p.hero, interactionHint: val },
                            }))
                          }
                        />
                        <FormField
                          label="Lokasi (Bar Bawah)"
                          value={content.hero.locationLabel}
                          onChange={(val) =>
                            onChange((p) => ({
                              ...p,
                              hero: { ...p.hero, locationLabel: val },
                            }))
                          }
                        />
                        <FormField
                          label="Status Ketersediaan"
                          value={content.hero.availabilityLabel}
                          onChange={(val) =>
                            onChange((p) => ({
                              ...p,
                              hero: { ...p.hero, availabilityLabel: val },
                            }))
                          }
                        />
                        <FormField
                          label="Disiplin / Keahlian"
                          value={content.hero.disciplinesLabel}
                          onChange={(val) =>
                            onChange((p) => ({
                              ...p,
                              hero: { ...p.hero, disciplinesLabel: val },
                            }))
                          }
                        />
                        <FormField
                          label="Teks Scroll"
                          value={content.hero.scrollLabel}
                          onChange={(val) =>
                            onChange((p) => ({
                              ...p,
                              hero: { ...p.hero, scrollLabel: val },
                            }))
                          }
                        />
                      </div>

                      <div className="space-y-3 border-t border-[#ECECE6] pt-4">
                        <p className="text-xs font-bold">Judul Section Karya &amp; Klien</p>
                        <FormField
                          label="Kicker Karya"
                          value={content.work.kicker}
                          onChange={(val) =>
                            onChange((p) => ({ ...p, work: { ...p.work, kicker: val } }))
                          }
                        />
                        <FormField
                          label="Judul Section Karya"
                          value={content.work.heading}
                          onChange={(val) =>
                            onChange((p) => ({ ...p, work: { ...p.work, heading: val } }))
                          }
                        />
                        <div className="grid grid-cols-3 gap-2">
                          <FormField
                            label="Tab 1"
                            value={content.work.tabProjects}
                            onChange={(val) =>
                              onChange((p) => ({
                                ...p,
                                work: { ...p.work, tabProjects: val },
                              }))
                            }
                          />
                          <FormField
                            label="Tab 2"
                            value={content.work.tabPhoto}
                            onChange={(val) =>
                              onChange((p) => ({
                                ...p,
                                work: { ...p.work, tabPhoto: val },
                              }))
                            }
                          />
                          <FormField
                            label="Tab 3"
                            value={content.work.tabVideo}
                            onChange={(val) =>
                              onChange((p) => ({
                                ...p,
                                work: { ...p.work, tabVideo: val },
                              }))
                            }
                          />
                        </div>
                        <FormField
                          label="Label Klien"
                          value={content.clientsLabel}
                          onChange={(val) =>
                            onChange((p) => ({ ...p, clientsLabel: val }))
                          }
                        />
                        <FormField
                          label="Daftar Klien (pisahkan dengan koma)"
                          value={content.clients.join(', ')}
                          multiline
                          rows={2}
                          onChange={(val) =>
                            onChange((p) => ({
                              ...p,
                              clients: val
                                .split(',')
                                .map((s) => s.trim())
                                .filter(Boolean),
                            }))
                          }
                        />
                      </div>
                    </div>
                  )}

                  {textSection === 'about' && (
                    <div className="space-y-4">
                      <div className="space-y-3 rounded-xl border border-[#E2E2DC] bg-white p-4">
                        <p className="text-xs font-bold">Tentang Kreator</p>
                        <FormField
                          label="Kicker About"
                          value={content.about.kicker}
                          onChange={(val) =>
                            onChange((p) => ({
                              ...p,
                              about: { ...p.about, kicker: val },
                            }))
                          }
                        />
                        <FormField
                          label="Judul About"
                          value={content.about.heading}
                          multiline
                          rows={2}
                          onChange={(val) =>
                            onChange((p) => ({
                              ...p,
                              about: { ...p.about, heading: val },
                            }))
                          }
                        />
                        {content.about.paragraphs.map((para, idx) => (
                          <div key={idx} className="space-y-1">
                            <div className="flex items-center justify-between">
                              <span className="text-[11px] font-medium text-[#52524E]">
                                Paragraf {idx + 1}
                              </span>
                              {content.about.paragraphs.length > 1 && (
                                <button
                                  type="button"
                                  onClick={() =>
                                    onChange((p) => ({
                                      ...p,
                                      about: {
                                        ...p.about,
                                        paragraphs: p.about.paragraphs.filter(
                                          (_, i) => i !== idx
                                        ),
                                      },
                                    }))
                                  }
                                  className="text-[10px] text-[#B91C1C] hover:underline"
                                >
                                  Hapus
                                </button>
                              )}
                            </div>
                            <textarea
                              rows={3}
                              value={para}
                              onChange={(e) =>
                                onChange((p) => ({
                                  ...p,
                                  about: {
                                    ...p.about,
                                    paragraphs: p.about.paragraphs.map((item, i) =>
                                      i === idx ? e.target.value : item
                                    ),
                                  },
                                }))
                              }
                              className="w-full rounded-lg border border-[#DADAD3] bg-white px-3 py-2 text-xs text-[#0B0B0C]"
                            />
                          </div>
                        ))}
                        <button
                          type="button"
                          onClick={() =>
                            onChange((p) => ({
                              ...p,
                              about: {
                                ...p.about,
                                paragraphs: [
                                  ...p.about.paragraphs,
                                  'Tulis paragraf baru tentang perjalanan kreatif Anda di sini.',
                                ],
                              },
                            }))
                          }
                          className="inline-flex items-center gap-1 rounded-md border border-[#DADAD3] px-2.5 py-1.5 text-[11px] font-semibold hover:bg-[#F2F2EE]"
                        >
                          <Plus className="h-3.5 w-3.5" aria-hidden="true" />
                          Tambah Paragraf
                        </button>

                        <div className="grid grid-cols-2 gap-2 border-t border-[#ECECE6] pt-3">
                          <FormField
                            label="Label Fakta 1"
                            value={content.about.startedLabel}
                            onChange={(val) =>
                              onChange((p) => ({
                                ...p,
                                about: { ...p.about, startedLabel: val },
                              }))
                            }
                          />
                          <FormField
                            label="Nilai Fakta 1"
                            value={content.about.startedValue}
                            onChange={(val) =>
                              onChange((p) => ({
                                ...p,
                                about: { ...p.about, startedValue: val },
                              }))
                            }
                          />
                          <FormField
                            label="Label Fakta 2"
                            value={content.about.disciplinesLabel}
                            onChange={(val) =>
                              onChange((p) => ({
                                ...p,
                                about: { ...p.about, disciplinesLabel: val },
                              }))
                            }
                          />
                          <FormField
                            label="Nilai Fakta 2"
                            value={content.about.disciplinesValue}
                            onChange={(val) =>
                              onChange((p) => ({
                                ...p,
                                about: { ...p.about, disciplinesValue: val },
                              }))
                            }
                          />
                          <FormField
                            label="Label Fakta 3"
                            value={content.about.locationLabel}
                            onChange={(val) =>
                              onChange((p) => ({
                                ...p,
                                about: { ...p.about, locationLabel: val },
                              }))
                            }
                          />
                          <FormField
                            label="Nilai Fakta 3"
                            value={content.about.locationValue}
                            onChange={(val) =>
                              onChange((p) => ({
                                ...p,
                                about: { ...p.about, locationValue: val },
                              }))
                            }
                          />
                        </div>
                      </div>

                      <div className="space-y-3 rounded-xl border border-[#E2E2DC] bg-white p-4">
                        <div className="flex items-center justify-between">
                          <p className="text-xs font-bold">Pengalaman &amp; Peran</p>
                          <button
                            type="button"
                            onClick={() =>
                              onChange((p) => ({
                                ...p,
                                experienceList: [
                                  ...p.experienceList,
                                  {
                                    id: `exp-${Date.now()}`,
                                    period: '2026 — PRESENT',
                                    organization: 'Nama Perusahaan / Studio',
                                    role: 'Creative Designer',
                                    description: 'Deskripsi singkat kontribusi utama Anda.',
                                    contribution: 'Desain Visual · Kolaborasi',
                                    image: BUILTIN_IMAGES[0].src,
                                  },
                                ],
                              }))
                            }
                            className="inline-flex items-center gap-1 rounded-md bg-[#0B0B0C] px-2.5 py-1 text-[10px] font-semibold text-white"
                          >
                            <Plus className="h-3 w-3" aria-hidden="true" />
                            Tambah
                          </button>
                        </div>
                        <FormField
                          label="Judul Baris Experience"
                          value={content.about.experienceKicker}
                          onChange={(val) =>
                            onChange((p) => ({
                              ...p,
                              about: { ...p.about, experienceKicker: val },
                            }))
                          }
                        />
                        {content.experienceList.map((exp, idx) => (
                          <div
                            key={exp.id}
                            className="space-y-2 rounded-lg border border-[#E5E5DF] bg-[#FAFAFA] p-3"
                          >
                            <div className="flex items-center justify-between">
                              <span className="font-mono text-[10px] text-[#6B6B65]">
                                Pengalaman #{idx + 1}
                              </span>
                              <button
                                type="button"
                                onClick={() =>
                                  onChange((p) => ({
                                    ...p,
                                    experienceList: p.experienceList.filter(
                                      (item) => item.id !== exp.id
                                    ),
                                  }))
                                }
                                className="inline-flex items-center gap-1 text-[10px] text-[#B91C1C]"
                              >
                                <Trash2 className="h-3 w-3" aria-hidden="true" />
                                Hapus
                              </button>
                            </div>
                            <FormField
                              label="Periode"
                              value={exp.period}
                              onChange={(val) =>
                                onChange((p) => ({
                                  ...p,
                                  experienceList: p.experienceList.map((item) =>
                                    item.id === exp.id ? { ...item, period: val } : item
                                  ),
                                }))
                              }
                            />
                            <FormField
                              label="Peran / Jabatan"
                              value={exp.role}
                              onChange={(val) =>
                                onChange((p) => ({
                                  ...p,
                                  experienceList: p.experienceList.map((item) =>
                                    item.id === exp.id ? { ...item, role: val } : item
                                  ),
                                }))
                              }
                            />
                            <FormField
                              label="Organisasi / Perusahaan"
                              value={exp.organization}
                              onChange={(val) =>
                                onChange((p) => ({
                                  ...p,
                                  experienceList: p.experienceList.map((item) =>
                                    item.id === exp.id
                                      ? { ...item, organization: val }
                                      : item
                                  ),
                                }))
                              }
                            />
                            <FormField
                              label="Deskripsi"
                              value={exp.description}
                              multiline
                              rows={2}
                              onChange={(val) =>
                                onChange((p) => ({
                                  ...p,
                                  experienceList: p.experienceList.map((item) =>
                                    item.id === exp.id
                                      ? { ...item, description: val }
                                      : item
                                  ),
                                }))
                              }
                            />
                          </div>
                        ))}
                      </div>
                    </div>
                  )}

                  {textSection === 'services' && (
                    <div className="space-y-4 rounded-xl border border-[#E2E2DC] bg-white p-4">
                      <FormField
                        label="Kicker Layanan"
                        value={content.services.kicker}
                        onChange={(val) =>
                          onChange((p) => ({
                            ...p,
                            services: { ...p.services, kicker: val },
                          }))
                        }
                      />
                      <FormField
                        label="Judul Layanan"
                        value={content.services.heading}
                        onChange={(val) =>
                          onChange((p) => ({
                            ...p,
                            services: { ...p.services, heading: val },
                          }))
                        }
                      />
                      <FormField
                        label="Deskripsi Layanan"
                        value={content.services.description}
                        multiline
                        rows={2}
                        onChange={(val) =>
                          onChange((p) => ({
                            ...p,
                            services: { ...p.services, description: val },
                          }))
                        }
                      />
                      <div className="flex items-center justify-between border-t border-[#ECECE6] pt-3">
                        <p className="text-xs font-bold">Daftar Layanan</p>
                        <button
                          type="button"
                          onClick={() =>
                            onChange((p) => ({
                              ...p,
                              servicesList: [
                                ...p.servicesList,
                                {
                                  number: String(p.servicesList.length + 1).padStart(
                                    2,
                                    '0'
                                  ),
                                  title: 'LAYANAN BARU',
                                  description: 'Jelaskan layanan kreatif yang ditawarkan.',
                                  deliverables: 'Deliverable A / Deliverable B',
                                },
                              ],
                            }))
                          }
                          className="inline-flex items-center gap-1 rounded-md bg-[#0B0B0C] px-2.5 py-1 text-[10px] font-semibold text-white"
                        >
                          <Plus className="h-3 w-3" aria-hidden="true" />
                          Tambah
                        </button>
                      </div>
                      {content.servicesList.map((srv, idx) => (
                        <div
                          key={idx}
                          className="space-y-2 rounded-lg border border-[#E5E5DF] bg-[#FAFAFA] p-3"
                        >
                          <div className="flex items-center justify-between">
                            <span className="font-mono text-[10px] text-[#6B6B65]">
                              {srv.number}.
                            </span>
                            <button
                              type="button"
                              onClick={() =>
                                onChange((p) => ({
                                  ...p,
                                  servicesList: p.servicesList
                                    .filter((_, i) => i !== idx)
                                    .map((s, i) => ({
                                      ...s,
                                      number: String(i + 1).padStart(2, '0'),
                                    })),
                                }))
                              }
                              className="inline-flex items-center gap-1 text-[10px] text-[#B91C1C]"
                            >
                              <Trash2 className="h-3 w-3" aria-hidden="true" />
                              Hapus
                            </button>
                          </div>
                          <FormField
                            label="Nama Layanan"
                            value={srv.title}
                            onChange={(val) =>
                              onChange((p) => ({
                                ...p,
                                servicesList: p.servicesList.map((s, i) =>
                                  i === idx ? { ...s, title: val } : s
                                ),
                              }))
                            }
                          />
                          <FormField
                            label="Deskripsi"
                            value={srv.description}
                            multiline
                            rows={2}
                            onChange={(val) =>
                              onChange((p) => ({
                                ...p,
                                servicesList: p.servicesList.map((s, i) =>
                                  i === idx ? { ...s, description: val } : s
                                ),
                              }))
                            }
                          />
                          <FormField
                            label="Deliverables"
                            value={srv.deliverables}
                            onChange={(val) =>
                              onChange((p) => ({
                                ...p,
                                servicesList: p.servicesList.map((s, i) =>
                                  i === idx ? { ...s, deliverables: val } : s
                                ),
                              }))
                            }
                          />
                        </div>
                      ))}
                    </div>
                  )}

                  {textSection === 'process' && (
                    <div className="space-y-4">
                      <div className="space-y-3 rounded-xl border border-[#E2E2DC] bg-white p-4">
                        <p className="text-xs font-bold">Editing Process</p>
                        <FormField
                          label="Kicker Process"
                          value={content.process.kicker}
                          onChange={(val) =>
                            onChange((p) => ({
                              ...p,
                              process: { ...p.process, kicker: val },
                            }))
                          }
                        />
                        <FormField
                          label="Judul Process"
                          value={content.process.heading}
                          onChange={(val) =>
                            onChange((p) => ({
                              ...p,
                              process: { ...p.process, heading: val },
                            }))
                          }
                        />
                        <FormField
                          label="Deskripsi Process"
                          value={content.process.description}
                          multiline
                          rows={2}
                          onChange={(val) =>
                            onChange((p) => ({
                              ...p,
                              process: { ...p.process, description: val },
                            }))
                          }
                        />
                      </div>

                      <div className="space-y-3 rounded-xl border border-[#E2E2DC] bg-white p-4">
                        <div className="flex items-center justify-between">
                          <p className="text-xs font-bold">Prinsip &amp; Values</p>
                          <button
                            type="button"
                            onClick={() =>
                              onChange((p) => ({
                                ...p,
                                valuesList: [
                                  ...p.valuesList,
                                  {
                                    number: String(p.valuesList.length + 1).padStart(
                                      2,
                                      '0'
                                    ),
                                    title: 'PRINSIP BARU',
                                    description: 'Deskripsi singkat prinsip kerja Anda.',
                                  },
                                ],
                              }))
                            }
                            className="inline-flex items-center gap-1 rounded-md bg-[#0B0B0C] px-2.5 py-1 text-[10px] font-semibold text-white"
                          >
                            <Plus className="h-3 w-3" aria-hidden="true" />
                            Tambah
                          </button>
                        </div>
                        <FormField
                          label="Kicker Values"
                          value={content.values.kicker}
                          onChange={(val) =>
                            onChange((p) => ({
                              ...p,
                              values: { ...p.values, kicker: val },
                            }))
                          }
                        />
                        <FormField
                          label="Judul Values"
                          value={content.values.heading}
                          onChange={(val) =>
                            onChange((p) => ({
                              ...p,
                              values: { ...p.values, heading: val },
                            }))
                          }
                        />
                        {content.valuesList.map((v, idx) => (
                          <div
                            key={idx}
                            className="space-y-2 rounded-lg border border-[#E5E5DF] bg-[#FAFAFA] p-3"
                          >
                            <div className="flex items-center justify-between">
                              <span className="font-mono text-[10px] text-[#6B6B65]">
                                {v.number}
                              </span>
                              <button
                                type="button"
                                onClick={() =>
                                  onChange((p) => ({
                                    ...p,
                                    valuesList: p.valuesList
                                      .filter((_, i) => i !== idx)
                                      .map((item, i) => ({
                                        ...item,
                                        number: String(i + 1).padStart(2, '0'),
                                      })),
                                  }))
                                }
                                className="text-[10px] text-[#B91C1C]"
                              >
                                Hapus
                              </button>
                            </div>
                            <FormField
                              label="Judul Prinsip"
                              value={v.title}
                              onChange={(val) =>
                                onChange((p) => ({
                                  ...p,
                                  valuesList: p.valuesList.map((item, i) =>
                                    i === idx ? { ...item, title: val } : item
                                  ),
                                }))
                              }
                            />
                            <FormField
                              label="Deskripsi"
                              value={v.description}
                              multiline
                              rows={2}
                              onChange={(val) =>
                                onChange((p) => ({
                                  ...p,
                                  valuesList: p.valuesList.map((item, i) =>
                                    i === idx ? { ...item, description: val } : item
                                  ),
                                }))
                              }
                            />
                          </div>
                        ))}
                      </div>
                    </div>
                  )}

                  {textSection === 'contact' && (
                    <div className="space-y-3 rounded-xl border border-[#E2E2DC] bg-white p-4">
                      <p className="text-xs font-bold">Kontak, Marquee &amp; Footer</p>
                      <FormField
                        label="Teks Berjalan (Marquee)"
                        value={content.contact.marqueeText}
                        multiline
                        rows={2}
                        onChange={(val) =>
                          onChange((p) => ({
                            ...p,
                            contact: { ...p.contact, marqueeText: val },
                          }))
                        }
                      />
                      <FormField
                        label="Kicker Contact"
                        value={content.contact.kicker}
                        onChange={(val) =>
                          onChange((p) => ({
                            ...p,
                            contact: { ...p.contact, kicker: val },
                          }))
                        }
                      />
                      <FormField
                        label="Judul Contact"
                        value={content.contact.heading}
                        onChange={(val) =>
                          onChange((p) => ({
                            ...p,
                            contact: { ...p.contact, heading: val },
                          }))
                        }
                      />
                      <FormField
                        label="Deskripsi Contact"
                        value={content.contact.description}
                        multiline
                        rows={2}
                        onChange={(val) =>
                          onChange((p) => ({
                            ...p,
                            contact: { ...p.contact, description: val },
                          }))
                        }
                      />
                      <div className="grid grid-cols-2 gap-2">
                        <FormField
                          label="Email"
                          value={content.contact.email}
                          onChange={(val) =>
                            onChange((p) => ({
                              ...p,
                              contact: { ...p.contact, email: val },
                            }))
                          }
                        />
                        <FormField
                          label="WhatsApp"
                          value={content.contact.whatsapp}
                          onChange={(val) =>
                            onChange((p) => ({
                              ...p,
                              contact: { ...p.contact, whatsapp: val },
                            }))
                          }
                        />
                      </div>
                      <FormField
                        label="URL Instagram"
                        value={content.contact.instagram}
                        onChange={(val) =>
                          onChange((p) => ({
                            ...p,
                            contact: { ...p.contact, instagram: val },
                          }))
                        }
                      />
                      <FormField
                        label="URL Behance"
                        value={content.contact.behance}
                        onChange={(val) =>
                          onChange((p) => ({
                            ...p,
                            contact: { ...p.contact, behance: val },
                          }))
                        }
                      />
                      <FormField
                        label="URL LinkedIn"
                        value={content.contact.linkedin}
                        onChange={(val) =>
                          onChange((p) => ({
                            ...p,
                            contact: { ...p.contact, linkedin: val },
                          }))
                        }
                      />
                      <FormField
                        label="Judul Form Kontak"
                        value={content.contact.formTitle}
                        onChange={(val) =>
                          onChange((p) => ({
                            ...p,
                            contact: { ...p.contact, formTitle: val },
                          }))
                        }
                      />
                      <FormField
                        label="Subjudul Form Kontak"
                        value={content.contact.formSubtitle}
                        onChange={(val) =>
                          onChange((p) => ({
                            ...p,
                            contact: { ...p.contact, formSubtitle: val },
                          }))
                        }
                      />
                      <FormField
                        label="Label Tombol Kirim"
                        value={content.contact.formSubmitLabel}
                        onChange={(val) =>
                          onChange((p) => ({
                            ...p,
                            contact: { ...p.contact, formSubmitLabel: val },
                          }))
                        }
                      />
                      <div className="space-y-2 border-t border-[#ECECE6] pt-3">
                        <p className="text-xs font-bold">Footer</p>
                        <FormField
                          label="Nama Copyright"
                          value={content.footer.copyrightName}
                          onChange={(val) =>
                            onChange((p) => ({
                              ...p,
                              footer: { ...p.footer, copyrightName: val },
                            }))
                          }
                        />
                        <FormField
                          label="Lokasi Footer"
                          value={content.footer.location}
                          onChange={(val) =>
                            onChange((p) => ({
                              ...p,
                              footer: { ...p.footer, location: val },
                            }))
                          }
                        />
                      </div>
                    </div>
                  )}
                </div>
              )}

              {/* TAB 3: FOTO & KARYA */}
              {tab === 'photos' && (
                <div className="space-y-5">
                  <div className="space-y-4 rounded-xl border border-[#E2E2DC] bg-white p-4">
                    <ImageUploadField
                      label="Foto Profil Utama & Lanyard"
                      value={content.profile.portrait}
                      onChange={(src) =>
                        onChange((p) => ({
                          ...p,
                          profile: { ...p.profile, portrait: src },
                        }))
                      }
                    />
                    <div className="border-t border-[#ECECE6] pt-3">
                      <ImageUploadField
                        label="Foto Perbandingan Proses (Before / After)"
                        value={content.process.compareImage}
                        onChange={(src) =>
                          onChange((p) => ({
                            ...p,
                            process: { ...p.process, compareImage: src },
                          }))
                        }
                      />
                    </div>
                  </div>

                  {/* Sub-tabs for adding/editing projects, gallery photos, and videos */}
                  <div className="grid grid-cols-3 gap-1 rounded-lg bg-[#ECECE6] p-1">
                    {(
                      [
                        { id: 'projects', label: `Proyek (${content.projects.length})` },
                        { id: 'gallery', label: `Foto (${content.photos.length})` },
                        { id: 'videos', label: `Video (${content.videos.length})` },
                      ] as const
                    ).map((st) => (
                      <button
                        key={st.id}
                        type="button"
                        onClick={() => setPhotoSubTab(st.id)}
                        className={`rounded-md px-2 py-1.5 text-[11px] font-semibold transition-colors ${
                          photoSubTab === st.id
                            ? 'bg-[#0B0B0C] text-white'
                            : 'text-[#52524E] hover:text-[#0B0B0C]'
                        }`}
                      >
                        {st.label}
                      </button>
                    ))}
                  </div>

                  {photoSubTab === 'projects' && (
                    <div className="space-y-3">
                      <button
                        type="button"
                        onClick={() =>
                          onChange((p) => {
                            const nextNum = String(p.projects.length + 1).padStart(
                              2,
                              '0'
                            );
                            const img =
                              BUILTIN_IMAGES[p.projects.length % BUILTIN_IMAGES.length]
                                .src;
                            return {
                              ...p,
                              projects: [
                                {
                                  id: `proj-${Date.now()}`,
                                  number: nextNum,
                                  title: `Proyek Baru ${nextNum}`,
                                  category: 'GRAPHIC DESIGN',
                                  year: '2026',
                                  client: 'Klien / Proyek Pribadi',
                                  shortDescription:
                                    'Ringkasan singkat proyek dan konsep visual.',
                                  image: img,
                                  aspect: 'landscape',
                                  overview: 'Gambaran umum proyek.',
                                  concept: 'Konsep visual utama.',
                                  editingProcess: 'Tahapan proses pengerjaan.',
                                  finalResult: 'Hasil akhir karya.',
                                  deliverables: ['Visual Design', 'Creative Direction'],
                                  gallery: [{ src: img, caption: 'Tampilan utama karya.' }],
                                },
                                ...p.projects,
                              ],
                            };
                          })
                        }
                        className="flex w-full items-center justify-center gap-1.5 rounded-lg bg-[#0B0B0C] px-4 py-2.5 text-xs font-semibold text-white hover:opacity-90"
                      >
                        <Plus className="h-4 w-4" aria-hidden="true" />
                        Tambah Proyek &amp; Foto Baru
                      </button>

                      {content.projects.map((proj) => (
                        <div
                          key={proj.id}
                          id={`editor-project-${proj.id}`}
                          className={`space-y-2.5 rounded-xl border bg-white p-3.5 ${
                            focusProjectId === proj.id
                              ? 'border-[#0B0B0C] ring-1 ring-[#0B0B0C]'
                              : 'border-[#E2E2DC]'
                          }`}
                        >
                          <div className="flex items-center justify-between">
                            <span className="font-mono text-[10px] font-semibold text-[#6B6B65]">
                              Proyek {proj.number}
                            </span>
                            <button
                              type="button"
                              onClick={() =>
                                onChange((p) => ({
                                  ...p,
                                  projects: p.projects
                                    .filter((item) => item.id !== proj.id)
                                    .map((item, i) => ({
                                      ...item,
                                      number: String(i + 1).padStart(2, '0'),
                                    })),
                                }))
                              }
                              className="inline-flex items-center gap-1 text-[10px] text-[#B91C1C]"
                            >
                              <Trash2 className="h-3 w-3" aria-hidden="true" />
                              Hapus
                            </button>
                          </div>

                          <ImageUploadField
                            label="Foto Proyek"
                            value={proj.image}
                            onChange={(src) =>
                              onChange((p) => ({
                                ...p,
                                projects: p.projects.map((item) =>
                                  item.id === proj.id
                                    ? {
                                        ...item,
                                        image: src,
                                        gallery: item.gallery.length
                                          ? [{ ...item.gallery[0], src }, ...item.gallery.slice(1)]
                                          : [{ src, caption: item.title }],
                                      }
                                    : item
                                ),
                              }))
                            }
                          />

                          <FormField
                            label="Judul Proyek"
                            value={proj.title}
                            onChange={(val) =>
                              onChange((p) => ({
                                ...p,
                                projects: p.projects.map((item) =>
                                  item.id === proj.id ? { ...item, title: val } : item
                                ),
                              }))
                            }
                          />

                          <div className="grid grid-cols-2 gap-2">
                            <div>
                              <label className="mb-1 block text-[11px] font-medium text-[#52524E]">
                                Kategori
                              </label>
                              <select
                                value={proj.category}
                                onChange={(e) =>
                                  onChange((p) => ({
                                    ...p,
                                    projects: p.projects.map((item) =>
                                      item.id === proj.id
                                        ? { ...item, category: e.target.value }
                                        : item
                                    ),
                                  }))
                                }
                                className="w-full rounded-lg border border-[#DADAD3] bg-white px-2 py-2 text-[11px]"
                              >
                                {PROJECT_CATEGORY_OPTIONS.map((c) => (
                                  <option key={c} value={c}>
                                    {c}
                                  </option>
                                ))}
                              </select>
                            </div>
                            <FormField
                              label="Tahun"
                              value={proj.year}
                              onChange={(val) =>
                                onChange((p) => ({
                                  ...p,
                                  projects: p.projects.map((item) =>
                                    item.id === proj.id ? { ...item, year: val } : item
                                  ),
                                }))
                              }
                            />
                          </div>

                          <FormField
                            label="Klien"
                            value={proj.client}
                            onChange={(val) =>
                              onChange((p) => ({
                                ...p,
                                projects: p.projects.map((item) =>
                                  item.id === proj.id ? { ...item, client: val } : item
                                ),
                              }))
                            }
                          />

                          <FormField
                            label="Deskripsi Singkat"
                            value={proj.shortDescription}
                            multiline
                            rows={2}
                            onChange={(val) =>
                              onChange((p) => ({
                                ...p,
                                projects: p.projects.map((item) =>
                                  item.id === proj.id
                                    ? { ...item, shortDescription: val }
                                    : item
                                ),
                              }))
                            }
                          />

                          <div className="space-y-2.5 border-t border-[#ECECE6] pt-3">
                            <p className="text-[11px] font-bold text-[#0B0B0C]">
                              Detail Studi Kasus (Popup)
                            </p>
                            <FormField
                              label="Overview"
                              value={proj.overview}
                              multiline
                              rows={3}
                              onChange={(val) =>
                                onChange((p) => ({
                                  ...p,
                                  projects: p.projects.map((item) =>
                                    item.id === proj.id ? { ...item, overview: val } : item
                                  ),
                                }))
                              }
                            />
                            <FormField
                              label="Concept"
                              value={proj.concept}
                              multiline
                              rows={3}
                              onChange={(val) =>
                                onChange((p) => ({
                                  ...p,
                                  projects: p.projects.map((item) =>
                                    item.id === proj.id ? { ...item, concept: val } : item
                                  ),
                                }))
                              }
                            />
                            <FormField
                              label="Process"
                              value={proj.editingProcess}
                              multiline
                              rows={3}
                              onChange={(val) =>
                                onChange((p) => ({
                                  ...p,
                                  projects: p.projects.map((item) =>
                                    item.id === proj.id
                                      ? { ...item, editingProcess: val }
                                      : item
                                  ),
                                }))
                              }
                            />
                            <FormField
                              label="Deliverables (pisahkan dengan koma)"
                              value={proj.deliverables.join(', ')}
                              multiline
                              rows={2}
                              placeholder="Visual Identity, Exhibition Posters, Editorial Grid"
                              onChange={(val) =>
                                onChange((p) => ({
                                  ...p,
                                  projects: p.projects.map((item) =>
                                    item.id === proj.id
                                      ? {
                                          ...item,
                                          deliverables: val
                                            .split(',')
                                            .map((s) => s.trim())
                                            .filter(Boolean),
                                        }
                                      : item
                                  ),
                                }))
                              }
                            />
                          </div>

                          <div className="space-y-2.5 border-t border-[#ECECE6] pt-3">
                            <div className="flex items-center justify-between">
                              <p className="text-[11px] font-bold text-[#0B0B0C]">
                                Caption &amp; Galeri Foto Popup
                              </p>
                              <button
                                type="button"
                                onClick={() =>
                                  onChange((p) => ({
                                    ...p,
                                    projects: p.projects.map((item) =>
                                      item.id === proj.id
                                        ? {
                                            ...item,
                                            gallery: [
                                              ...item.gallery,
                                              {
                                                src: item.image || BUILTIN_IMAGES[0].src,
                                                caption: 'Tulis keterangan foto di sini.',
                                              },
                                            ],
                                          }
                                        : item
                                    ),
                                  }))
                                }
                                className="inline-flex items-center gap-1 rounded-md border border-[#DADAD3] px-2 py-1 text-[10px] font-semibold hover:bg-[#F2F2EE]"
                              >
                                <Plus className="h-3 w-3" aria-hidden="true" />
                                Slide
                              </button>
                            </div>
                            {proj.gallery.map((slide, sIdx) => (
                              <div
                                key={sIdx}
                                className="space-y-2 rounded-lg border border-[#ECECE6] bg-[#FAFAFA] p-2.5"
                              >
                                <div className="flex items-center justify-between">
                                  <span className="font-mono text-[10px] text-[#6B6B65]">
                                    Slide {sIdx + 1}
                                  </span>
                                  {proj.gallery.length > 1 && (
                                    <button
                                      type="button"
                                      onClick={() =>
                                        onChange((p) => ({
                                          ...p,
                                          projects: p.projects.map((item) =>
                                            item.id === proj.id
                                              ? {
                                                  ...item,
                                                  gallery: item.gallery.filter(
                                                    (_, idx) => idx !== sIdx
                                                  ),
                                                }
                                              : item
                                          ),
                                        }))
                                      }
                                      className="text-[10px] text-[#B91C1C] hover:underline"
                                    >
                                      Hapus
                                    </button>
                                  )}
                                </div>
                                <FormField
                                  label="Caption Foto"
                                  value={slide.caption}
                                  onChange={(val) =>
                                    onChange((p) => ({
                                      ...p,
                                      projects: p.projects.map((item) =>
                                        item.id === proj.id
                                          ? {
                                              ...item,
                                              gallery: item.gallery.map((g, idx) =>
                                                idx === sIdx ? { ...g, caption: val } : g
                                              ),
                                            }
                                          : item
                                      ),
                                    }))
                                  }
                                />
                                <ImageUploadField
                                  label={`Foto Slide ${sIdx + 1}`}
                                  value={slide.src}
                                  showBuiltins={false}
                                  onChange={(src) =>
                                    onChange((p) => ({
                                      ...p,
                                      projects: p.projects.map((item) =>
                                        item.id === proj.id
                                          ? {
                                              ...item,
                                              image: sIdx === 0 ? src : item.image,
                                              gallery: item.gallery.map((g, idx) =>
                                                idx === sIdx ? { ...g, src } : g
                                              ),
                                            }
                                          : item
                                      ),
                                    }))
                                  }
                                />
                              </div>
                            ))}
                          </div>
                        </div>
                      ))}
                    </div>
                  )}

                  {photoSubTab === 'gallery' && (
                    <div className="space-y-3">
                      <button
                        type="button"
                        onClick={() =>
                          onChange((p) => ({
                            ...p,
                            photos: [
                              {
                                id: `ph-${Date.now()}`,
                                title: `Foto Baru ${p.photos.length + 1}`,
                                genre: 'PORTRAIT',
                                year: '2026',
                                camera: 'Camera · 35mm',
                                settings: '1/200s · f/2.8 · ISO 200',
                                src: BUILTIN_IMAGES[
                                  p.photos.length % BUILTIN_IMAGES.length
                                ].src,
                                aspectClass: 'aspect-[4/3]',
                              },
                              ...p.photos,
                            ],
                          }))
                        }
                        className="flex w-full items-center justify-center gap-1.5 rounded-lg bg-[#0B0B0C] px-4 py-2.5 text-xs font-semibold text-white hover:opacity-90"
                      >
                        <Plus className="h-4 w-4" aria-hidden="true" />
                        Tambah Foto ke Galeri
                      </button>

                      {content.photos.map((photo) => (
                        <div
                          key={photo.id}
                          className="space-y-2.5 rounded-xl border border-[#E2E2DC] bg-white p-3.5"
                        >
                          <div className="flex items-center justify-between">
                            <span className="text-[11px] font-semibold text-[#0B0B0C]">
                              {photo.title}
                            </span>
                            <button
                              type="button"
                              onClick={() =>
                                onChange((p) => ({
                                  ...p,
                                  photos: p.photos.filter((item) => item.id !== photo.id),
                                }))
                              }
                              className="inline-flex items-center gap-1 text-[10px] text-[#B91C1C]"
                            >
                              <Trash2 className="h-3 w-3" aria-hidden="true" />
                              Hapus
                            </button>
                          </div>

                          <ImageUploadField
                            label="Gambar"
                            value={photo.src}
                            onChange={(src) =>
                              onChange((p) => ({
                                ...p,
                                photos: p.photos.map((item) =>
                                  item.id === photo.id ? { ...item, src } : item
                                ),
                              }))
                            }
                          />
                          <FormField
                            label="Judul Foto"
                            value={photo.title}
                            onChange={(val) =>
                              onChange((p) => ({
                                ...p,
                                photos: p.photos.map((item) =>
                                  item.id === photo.id ? { ...item, title: val } : item
                                ),
                              }))
                            }
                          />
                          <div className="grid grid-cols-2 gap-2">
                            <div>
                              <label className="mb-1 block text-[11px] font-medium text-[#52524E]">
                                Genre
                              </label>
                              <select
                                value={photo.genre}
                                onChange={(e) =>
                                  onChange((p) => ({
                                    ...p,
                                    photos: p.photos.map((item) =>
                                      item.id === photo.id
                                        ? {
                                            ...item,
                                            genre: e.target.value as (typeof PHOTO_GENRE_OPTIONS)[number],
                                          }
                                        : item
                                    ),
                                  }))
                                }
                                className="w-full rounded-lg border border-[#DADAD3] bg-white px-2 py-2 text-[11px]"
                              >
                                {PHOTO_GENRE_OPTIONS.map((g) => (
                                  <option key={g} value={g}>
                                    {g}
                                  </option>
                                ))}
                              </select>
                            </div>
                            <FormField
                              label="Tahun"
                              value={photo.year}
                              onChange={(val) =>
                                onChange((p) => ({
                                  ...p,
                                  photos: p.photos.map((item) =>
                                    item.id === photo.id ? { ...item, year: val } : item
                                  ),
                                }))
                              }
                            />
                          </div>
                          <FormField
                            label="Kamera & Setting"
                            value={photo.settings}
                            onChange={(val) =>
                              onChange((p) => ({
                                ...p,
                                photos: p.photos.map((item) =>
                                  item.id === photo.id ? { ...item, settings: val } : item
                                ),
                              }))
                            }
                          />
                        </div>
                      ))}
                    </div>
                  )}

                  {photoSubTab === 'videos' && (
                    <div className="space-y-3">
                      <button
                        type="button"
                        onClick={() =>
                          onChange((p) => ({
                            ...p,
                            videos: [
                              {
                                id: `vid-${Date.now()}`,
                                number: String(p.videos.length + 1).padStart(2, '0'),
                                title: `Video Baru ${p.videos.length + 1}`,
                                category: 'CINEMATIC REEL',
                                duration: '01:00',
                                year: '2026',
                                aspect: '16:9',
                                thumbnail:
                                  BUILTIN_IMAGES[
                                    p.videos.length % BUILTIN_IMAGES.length
                                  ].src,
                                description: 'Deskripsi singkat video atau motion reel.',
                                role: 'Director · Editor',
                              },
                              ...p.videos,
                            ],
                          }))
                        }
                        className="flex w-full items-center justify-center gap-1.5 rounded-lg bg-[#0B0B0C] px-4 py-2.5 text-xs font-semibold text-white hover:opacity-90"
                      >
                        <Plus className="h-4 w-4" aria-hidden="true" />
                        Tambah Video Reel
                      </button>

                      {content.videos.map((vid) => (
                        <div
                          key={vid.id}
                          className="space-y-2.5 rounded-xl border border-[#E2E2DC] bg-white p-3.5"
                        >
                          <div className="flex items-center justify-between">
                            <span className="text-[11px] font-semibold text-[#0B0B0C]">
                              {vid.title}
                            </span>
                            <button
                              type="button"
                              onClick={() =>
                                onChange((p) => ({
                                  ...p,
                                  videos: p.videos.filter((item) => item.id !== vid.id),
                                }))
                              }
                              className="inline-flex items-center gap-1 text-[10px] text-[#B91C1C]"
                            >
                              <Trash2 className="h-3 w-3" aria-hidden="true" />
                              Hapus
                            </button>
                          </div>

                          <ImageUploadField
                            label="Thumbnail Video"
                            value={vid.thumbnail}
                            onChange={(src) =>
                              onChange((p) => ({
                                ...p,
                                videos: p.videos.map((item) =>
                                  item.id === vid.id ? { ...item, thumbnail: src } : item
                                ),
                              }))
                            }
                          />
                          <FormField
                            label="Judul Video"
                            value={vid.title}
                            onChange={(val) =>
                              onChange((p) => ({
                                ...p,
                                videos: p.videos.map((item) =>
                                  item.id === vid.id ? { ...item, title: val } : item
                                ),
                              }))
                            }
                          />
                          <div className="grid grid-cols-2 gap-2">
                            <FormField
                              label="Durasi"
                              value={vid.duration}
                              onChange={(val) =>
                                onChange((p) => ({
                                  ...p,
                                  videos: p.videos.map((item) =>
                                    item.id === vid.id
                                      ? { ...item, duration: val }
                                      : item
                                  ),
                                }))
                              }
                            />
                            <FormField
                              label="Tahun"
                              value={vid.year}
                              onChange={(val) =>
                                onChange((p) => ({
                                  ...p,
                                  videos: p.videos.map((item) =>
                                    item.id === vid.id ? { ...item, year: val } : item
                                  ),
                                }))
                              }
                            />
                          </div>
                          <FormField
                            label="Deskripsi"
                            value={vid.description}
                            multiline
                            rows={2}
                            onChange={(val) =>
                              onChange((p) => ({
                                ...p,
                                videos: p.videos.map((item) =>
                                  item.id === vid.id
                                    ? { ...item, description: val }
                                    : item
                                ),
                              }))
                            }
                          />
                        </div>
                      ))}
                    </div>
                  )}
                </div>
              )}

              {/* TAB 4: LANYARD 3D */}
              {tab === 'lanyard' && (
                <div className="space-y-5">
                  <div className="rounded-xl border border-[#E2E2DC] bg-white p-4">
                    <p className="mb-2.5 text-xs font-bold">Template Kartu</p>
                    <div className="grid grid-cols-2 gap-2">
                      {LANYARD_TEMPLATES.map((tpl) => {
                        const active = content.lanyard.template === tpl.id;
                        return (
                          <button
                            key={tpl.id}
                            type="button"
                            onClick={() => handleTemplateSelect(tpl.id)}
                            className={`flex flex-col rounded-lg border px-3 py-2.5 text-left transition-colors ${
                              active
                                ? 'border-[#0B0B0C] bg-[#0B0B0C] text-white'
                                : 'border-[#E2E2DC] bg-[#FAFAFA] text-[#0B0B0C] hover:border-[#999990]'
                            }`}
                          >
                            <span className="text-xs font-semibold leading-tight">
                              {tpl.name}
                            </span>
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

                  <div className="space-y-3 rounded-xl border border-[#E2E2DC] bg-white p-4">
                    <p className="text-xs font-bold">Teks pada Kartu 3D</p>
                    <FormField
                      label="Nama di Kartu"
                      value={content.lanyard.cardName || content.profile.fullName}
                      onChange={(val) => updateLanyard({ cardName: val })}
                    />
                    <FormField
                      label="Peran di Kartu"
                      value={content.lanyard.cardRole || content.profile.role}
                      onChange={(val) => updateLanyard({ cardRole: val })}
                    />
                    <div className="grid grid-cols-2 gap-2">
                      <FormField
                        label="Badge Label"
                        value={content.lanyard.badgeLabel}
                        onChange={(val) => updateLanyard({ badgeLabel: val })}
                      />
                      <FormField
                        label="Edisi / Tahun"
                        value={content.lanyard.badgeYear}
                        onChange={(val) => updateLanyard({ badgeYear: val })}
                      />
                    </div>
                    <FormField
                      label="Teks Tali Lanyard"
                      value={content.lanyard.strapText}
                      onChange={(val) => updateLanyard({ strapText: val })}
                    />
                    <ImageUploadField
                      label="Background Foto Kartu (Opsional)"
                      value={content.lanyard.cardBgImage}
                      allowClear
                      showBuiltins={false}
                      onChange={(src) => updateLanyard({ cardBgImage: src })}
                    />
                  </div>

                  <div className="space-y-4 rounded-xl border border-[#E2E2DC] bg-white p-4">
                    <div>
                      <p className="mb-2 text-[11px] font-semibold text-[#52524E]">
                        Warna Tali Lanyard
                      </p>
                      <div className="flex flex-wrap gap-2">
                        {STRAP_COLORS.map((c) => {
                          const active =
                            content.lanyard.strapBgColor.toLowerCase() ===
                            c.hex.toLowerCase();
                          return (
                            <button
                              key={c.hex}
                              type="button"
                              onClick={() =>
                                updateLanyard({
                                  strapBgColor: c.hex,
                                  strapTextColor: c.text,
                                })
                              }
                              title={c.label}
                              className={`h-8 w-8 rounded-full border-2 ${
                                active
                                  ? 'scale-110 border-[#0B0B0C]'
                                  : 'border-transparent ring-1 ring-black/15'
                              }`}
                              style={{ backgroundColor: c.hex }}
                            />
                          );
                        })}
                      </div>
                    </div>

                    <div>
                      <p className="mb-2 text-[11px] font-semibold text-[#52524E]">
                        Warna Klip Logam
                      </p>
                      <div className="flex flex-wrap gap-2">
                        {CLIP_COLOR_SWATCHES.map((c) => {
                          const active =
                            content.lanyard.clipColor.toLowerCase() ===
                            c.hex.toLowerCase();
                          return (
                            <button
                              key={c.hex}
                              type="button"
                              onClick={() => updateLanyard({ clipColor: c.hex })}
                              title={c.label}
                              className={`h-8 w-8 rounded-full border-2 ${
                                active
                                  ? 'scale-110 border-[#0B0B0C]'
                                  : 'border-transparent ring-1 ring-black/15'
                              }`}
                              style={{ backgroundColor: c.hex }}
                            />
                          );
                        })}
                      </div>
                    </div>

                    <div className="space-y-2 border-t border-[#ECECE6] pt-3">
                      <label className="block">
                        <span className="mb-1 flex justify-between text-[11px] text-[#52524E]">
                          <span>Gravitasi</span>
                          <span className="font-mono tabular-nums">
                            {content.lanyard.gravity.toFixed(1)}
                          </span>
                        </span>
                        <input
                          type="range"
                          min={8}
                          max={28}
                          step={0.5}
                          value={content.lanyard.gravity}
                          onChange={(e) =>
                            updateLanyard({ gravity: parseFloat(e.target.value) })
                          }
                          className="w-full accent-[#0B0B0C]"
                        />
                      </label>
                      <label className="block">
                        <span className="mb-1 flex justify-between text-[11px] text-[#52524E]">
                          <span>Redaman (Damping)</span>
                          <span className="font-mono tabular-nums">
                            {content.lanyard.damping.toFixed(3)}
                          </span>
                        </span>
                        <input
                          type="range"
                          min={0.92}
                          max={0.99}
                          step={0.005}
                          value={content.lanyard.damping}
                          onChange={(e) =>
                            updateLanyard({ damping: parseFloat(e.target.value) })
                          }
                          className="w-full accent-[#0B0B0C]"
                        />
                      </label>
                    </div>
                  </div>
                </div>
              )}
            </div>

            {/* Footer Actions */}
            <div className="flex flex-wrap items-center justify-between gap-2 border-t border-[#E5E5DF] bg-white px-4 py-3">
              <div className="flex items-center gap-1.5">
                <button
                  type="button"
                  onClick={handleExportZip}
                  disabled={zipping}
                  title="Unduh backup lengkap (config + semua foto) dalam format ZIP"
                  className="inline-flex items-center gap-1 rounded-full border border-[#DADAD3] px-3 py-1.5 text-[11px] font-medium text-[#0B0B0C] hover:bg-[#F2F2EE] disabled:opacity-60"
                >
                  <FileArchive className="h-3 w-3" aria-hidden="true" />
                  {zipping ? 'ZIP...' : 'ZIP'}
                </button>
                <button
                  type="button"
                  onClick={handleExportJson}
                  title="Simpan cadangan JSON"
                  className="inline-flex items-center gap-1 rounded-full border border-[#DADAD3] px-3 py-1.5 text-[11px] font-medium text-[#0B0B0C] hover:bg-[#F2F2EE]"
                >
                  <Download className="h-3 w-3" aria-hidden="true" />
                  Export
                </button>
                <button
                  type="button"
                  onClick={() => importRef.current?.click()}
                  title="Muat file JSON"
                  className="inline-flex items-center gap-1 rounded-full border border-[#DADAD3] px-3 py-1.5 text-[11px] font-medium text-[#0B0B0C] hover:bg-[#F2F2EE]"
                >
                  <Upload className="h-3 w-3" aria-hidden="true" />
                  Import
                </button>
                <input
                  ref={importRef}
                  type="file"
                  accept=".json,application/json,text/plain"
                  onChange={handleImportJson}
                  className="hidden"
                />
                <button
                  type="button"
                  onClick={onResetAll}
                  className="inline-flex items-center gap-1 rounded-full border border-[#DADAD3] px-3 py-1.5 text-[11px] font-medium text-[#52524E] hover:bg-[#FEF2F2] hover:text-[#B91C1C]"
                >
                  <RotateCcw className="h-3 w-3" aria-hidden="true" />
                  Reset
                </button>
              </div>

              <div className="flex items-center gap-1.5">
                {onSaveNow && (
                  <button
                    type="button"
                    onClick={onSaveNow}
                    disabled={saveStatus === 'saving'}
                    className="inline-flex items-center gap-1 rounded-full bg-[#0B0B0C] px-3.5 py-1.5 text-[11px] font-semibold text-white hover:opacity-85 disabled:opacity-60"
                  >
                    <Save className="h-3 w-3" aria-hidden="true" />
                    {saveStatus === 'saving' ? 'Menyimpan...' : 'Simpan'}
                  </button>
                )}
                {onOpenStudioEditor && (
                  <button
                    type="button"
                    onClick={() => {
                      onClose();
                      onOpenStudioEditor();
                    }}
                    className="rounded-full border border-[#DADAD3] px-3 py-1.5 text-[11px] font-semibold text-[#0B0B0C] hover:bg-[#F2F2EE]"
                  >
                    Studio
                  </button>
                )}
              </div>
            </div>
          </motion.aside>
        </>
      )}
    </AnimatePresence>
  );
}
