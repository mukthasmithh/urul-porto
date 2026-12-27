import { useRef, useState } from 'react';
import { ImagePlus, Link2, Upload } from 'lucide-react';
import { BUILTIN_IMAGES } from '../../types/editorTypes';
import { compressImageFile } from '../../utils/siteStorage';

interface ImagePickerFieldProps {
  label: string;
  value: string;
  onChange: (nextSrc: string) => void;
}

export function ImagePickerField({ label, value, onChange }: ImagePickerFieldProps) {
  const fileRef = useRef<HTMLInputElement>(null);
  const [processing, setProcessing] = useState(false);

  const handleFileChange = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    e.target.value = '';
    if (!file || !file.type.startsWith('image/')) return;
    setProcessing(true);
    try {
      const compressed = await compressImageFile(file, { maxDim: 1400, quality: 0.84 });
      onChange(compressed);
    } catch {
      // ignore decode errors
    } finally {
      setProcessing(false);
    }
  };

  return (
    <div className="space-y-2">
      <div className="flex items-center justify-between">
        <span className="text-[11px] font-medium uppercase tracking-wider text-neutral-400">
          {label}
        </span>
        <button
          type="button"
          disabled={processing}
          onClick={() => fileRef.current?.click()}
          className="inline-flex items-center gap-1 rounded-md border border-white/15 bg-white/5 px-2 py-1 text-[10px] font-medium text-neutral-200 transition-colors hover:bg-white/15 disabled:opacity-60"
        >
          <Upload className="h-3 w-3" />
          {processing ? 'Saving...' : 'Upload'}
        </button>
        <input
          ref={fileRef}
          type="file"
          accept="image/*"
          onChange={handleFileChange}
          className="hidden"
          aria-label={`Upload gambar untuk ${label}`}
        />
      </div>

      <div className="flex items-center gap-2.5 rounded-lg border border-white/10 bg-[#101012] p-2">
        <div className="h-12 w-12 shrink-0 overflow-hidden rounded-md border border-white/10 bg-neutral-900">
          {value ? (
            <img
              src={value}
              alt={label}
              className="h-full w-full object-cover"
            />
          ) : (
            <div className="flex h-full w-full items-center justify-center text-neutral-500">
              <ImagePlus className="h-4 w-4" />
            </div>
          )}
        </div>
        <div className="min-w-0 flex-1 space-y-1">
          <div className="relative flex items-center">
            <Link2 className="pointer-events-none absolute left-2 h-3 w-3 text-neutral-500" />
            <input
              type="text"
              value={value.startsWith('data:') ? 'Uploaded image (Data URL)' : value}
              onChange={(e) => {
                if (!e.target.value.startsWith('Uploaded image')) {
                  onChange(e.target.value);
                }
              }}
              placeholder="Paste URL atau upload..."
              className="w-full rounded-md border border-white/10 bg-[#1C1C1F] py-1.5 pl-6 pr-2 text-[11px] text-neutral-200 placeholder:text-neutral-500 focus:border-blue-500 focus:outline-none"
              aria-label={`URL gambar untuk ${label}`}
            />
          </div>
          <p className="truncate font-mono text-[9px] text-neutral-500">
            {value.startsWith('data:') ? 'File lokal tersimpan di browser' : value}
          </p>
        </div>
      </div>

      <div className="grid grid-cols-6 gap-1.5">
        {BUILTIN_IMAGES.map((img) => {
          const active = value === img.src;
          return (
            <button
              key={img.src}
              type="button"
              onClick={() => onChange(img.src)}
              title={img.label}
              className={`group relative aspect-square overflow-hidden rounded border transition-all ${
                active
                  ? 'border-[#C7FF45] ring-1 ring-[#C7FF45]'
                  : 'border-white/10 hover:border-white/40'
              }`}
            >
              <img
                src={img.src}
                alt={img.label}
                className="h-full w-full object-cover transition-transform group-hover:scale-110"
              />
            </button>
          );
        })}
      </div>
    </div>
  );
}
