import JSZip from 'jszip';
import type { SiteContentState } from '../types/siteContentTypes';

function safeSlug(input: string): string {
  return (
    input
      .toLowerCase()
      .replace(/[^a-z0-9]+/g, '-')
      .replace(/^-+|-+$/g, '')
      .slice(0, 40) || 'item'
  );
}

function extFromMime(mime: string): string {
  const m = mime.toLowerCase();
  if (m.includes('png')) return 'png';
  if (m.includes('webp')) return 'webp';
  if (m.includes('gif')) return 'gif';
  if (m.includes('svg')) return 'svg';
  if (m.includes('avif')) return 'avif';
  return 'jpg';
}

function parseDataUrl(dataUrl: string): { mime: string; base64: string } | null {
  const match = /^data:(image\/[a-zA-Z0-9.+-]+);base64,(.+)$/.exec(dataUrl.trim());
  if (!match) return null;
  return { mime: match[1], base64: match[2] };
}

export interface BackupZipResult {
  filename: string;
  mediaCount: number;
}

export async function downloadSiteBackupZip(
  content: SiteContentState
): Promise<BackupZipResult> {
  const zip = new JSZip();
  const mediaFolder = zip.folder('media');
  const seen = new Set<string>();
  const mediaManifest: Array<{ label: string; file: string; source: string }> = [];
  let mediaCount = 0;

  const addImage = async (rawSrc: string | undefined, label: string) => {
    if (!rawSrc || typeof rawSrc !== 'string' || !mediaFolder) return;
    const src = rawSrc.trim();
    if (!src || seen.has(src)) return;
    seen.add(src);

    const parsed = parseDataUrl(src);
    if (parsed) {
      const ext = extFromMime(parsed.mime);
      const fileName = `${safeSlug(label)}.${ext}`;
      mediaFolder.file(fileName, parsed.base64, { base64: true });
      mediaManifest.push({ label, file: `media/${fileName}`, source: 'uploaded' });
      mediaCount += 1;
      return;
    }

    if (src.startsWith('/') && !src.startsWith('//')) {
      try {
        const res = await fetch(src);
        if (!res.ok) return;
        const blob = await res.blob();
        const ext = extFromMime(blob.type || src.split('.').pop() || 'jpg');
        const fileName = `${safeSlug(label)}.${ext}`;
        mediaFolder.file(fileName, blob);
        mediaManifest.push({ label, file: `media/${fileName}`, source: src });
        mediaCount += 1;
      } catch {
        // Lewati aset eksternal/tidak dapat diunduh
      }
    }
  };

  await addImage(content.profile?.portrait, 'profile-portrait');
  await addImage(content.background?.imageSrc, 'background-image');
  await addImage(content.lanyard?.cardBgImage, 'lanyard-card-bg');
  await addImage(content.process?.compareImage, 'process-compare-image');

  for (let i = 0; i < (content.projects || []).length; i += 1) {
    const p = content.projects[i];
    const pSlug = `project-${String(i + 1).padStart(2, '0')}-${safeSlug(p.title || p.id)}`;
    await addImage(p.image, `${pSlug}-cover`);
    for (let j = 0; j < (p.gallery || []).length; j += 1) {
      await addImage(p.gallery[j]?.src, `${pSlug}-gallery-${String(j + 1).padStart(2, '0')}`);
    }
  }

  for (let i = 0; i < (content.photos || []).length; i += 1) {
    const ph = content.photos[i];
    await addImage(ph.src, `photo-${String(i + 1).padStart(2, '0')}-${safeSlug(ph.title || ph.id)}`);
  }

  for (let i = 0; i < (content.videos || []).length; i += 1) {
    const v = content.videos[i];
    await addImage(v.thumbnail, `video-${String(i + 1).padStart(2, '0')}-${safeSlug(v.title || v.id)}-poster`);
  }

  zip.file('website-config.json', JSON.stringify(content, null, 2));
  zip.file('media-manifest.json', JSON.stringify(mediaManifest, null, 2));

  const today = new Date().toISOString().slice(0, 10);
  const readme = [
    'BACKUP WEBSITE PORTOFOLIO',
    '=========================',
    `Tanggal backup : ${today}`,
    `Total media    : ${mediaCount} file`,
    '',
    'Isi arsip:',
    '- website-config.json : Seluruh teks, proyek, pengaturan warna, dan foto (tersimpan lengkap).',
    '- media/              : Seluruh file foto & gambar dalam format asli.',
    '- media-manifest.json : Daftar pemetaan nama file media.',
    '',
    'Cara memulihkan backup ke website:',
    '1. Ekstrak file ZIP ini.',
    '2. Buka website dengan mode admin: /?admin=1',
    '3. Klik "Edit Website" -> tombol "Import" -> pilih file website-config.json.',
    '',
    'Catatan:',
    'Untuk mengunduh kode sumber lengkap website (HTML/React/TypeScript),',
    'gunakan menu Export / Download ZIP atau GitHub pada panel AI Studio.',
  ].join('\n');

  zip.file('README.txt', readme);

  const zipBlob = await zip.generateAsync({
    type: 'blob',
    compression: 'DEFLATE',
    compressionOptions: { level: 6 },
  });

  const filename = `portfolio-backup-${today}.zip`;
  const url = URL.createObjectURL(zipBlob);
  const a = document.createElement('a');
  a.href = url;
  a.download = filename;
  a.style.display = 'none';
  document.body.appendChild(a);
  a.click();
  a.remove();
  window.setTimeout(() => URL.revokeObjectURL(url), 2500);

  return { filename, mediaCount };
}
