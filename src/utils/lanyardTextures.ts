import * as THREE from 'three';
import type { LanyardTemplateId } from '../types/editorTypes';

export interface LanyardTextureConfig {
  template: LanyardTemplateId;
  fullName: string;
  role: string;
  tagline: string;
  badgeLabel: string;
  badgeYear: string;
  strapText: string;
  strapBgColor: string;
  strapTextColor: string;
  strapAccentColor: string;
  clipColor: string;
  accentColor: string;
  cardBg: string;
  cardText: string;
  backBg: string;
  cardBgOpacity: number; // 0 - 100
  cardBgBlur: number; // 0 - 16
  cardCustomLine1: string;
  cardCustomLine2: string;
  backTitle: string;
  backNote: string;
  email: string;
  whatsapp: string;
  location: string;
  editionCode: string;
  disciplines: string;
}

export interface StrapTextureSet {
  canvas: HTMLCanvasElement;
  map: THREE.CanvasTexture;
  bumpMap: THREE.CanvasTexture;
  roughnessMap: THREE.CanvasTexture;
}

function getReadableInk(hex: string): string {
  const clean = hex.replace('#', '');
  if (clean.length !== 6) return '#111111';
  const r = parseInt(clean.slice(0, 2), 16);
  const g = parseInt(clean.slice(2, 4), 16);
  const b = parseInt(clean.slice(4, 6), 16);
  return (0.299 * r + 0.587 * g + 0.114 * b) / 255 > 0.56 ? '#111111' : '#F5F5F2';
}

function hexAlpha(hex: string, alpha: number): string {
  const clean = hex.replace('#', '');
  if (!/^[0-9a-fA-F]{6}$/.test(clean)) return `rgba(17,17,17,${alpha})`;
  const r = parseInt(clean.slice(0, 2), 16);
  const g = parseInt(clean.slice(2, 4), 16);
  const b = parseInt(clean.slice(4, 6), 16);
  return `rgba(${r},${g},${b},${alpha})`;
}

export function drawStrapCanvas(
  canvas: HTMLCanvasElement,
  strapText: string,
  accentColor: string,
  strapBgColor = '#151515',
  strapTextColor = '#F5F5F2'
): void {
  const width = canvas.width;
  const height = canvas.height;
  const cCtx = canvas.getContext('2d')!;

  cCtx.fillStyle = strapBgColor;
  cCtx.fillRect(0, 0, width, height);

  const isLight = getReadableInk(strapBgColor) === '#111111';
  cCtx.strokeStyle = isLight ? 'rgba(0,0,0,0.05)' : 'rgba(255,255,255,0.05)';
  cCtx.lineWidth = 2;
  for (let y = -width; y < height + width; y += 8) {
    cCtx.beginPath();
    cCtx.moveTo(0, y);
    cCtx.lineTo(width, y + width * 0.4);
    cCtx.stroke();
  }

  // Thin accent selvedge edges
  cCtx.fillStyle = accentColor;
  cCtx.fillRect(10, 0, 5, height);
  cCtx.fillRect(width - 15, 0, 5, height);

  cCtx.save();
  cCtx.translate(width / 2, height / 2);
  cCtx.rotate(-Math.PI / 2);
  cCtx.textAlign = 'center';
  cCtx.textBaseline = 'middle';
  cCtx.font = '700 32px "Bricolage Grotesque", "Plus Jakarta Sans", sans-serif';
  cCtx.fillStyle = strapTextColor;
  cCtx.fillText(strapText.slice(0, 64), 0, 0);
  cCtx.restore();
}

export function createStrapTextures(
  maxAnisotropy: number,
  config: Pick<
    LanyardTextureConfig,
    'strapText' | 'strapAccentColor' | 'strapBgColor' | 'strapTextColor'
  >
): StrapTextureSet {
  const colorCanvas = document.createElement('canvas');
  colorCanvas.width = 256;
  colorCanvas.height = 1024;
  drawStrapCanvas(
    colorCanvas,
    config.strapText,
    config.strapAccentColor,
    config.strapBgColor,
    config.strapTextColor
  );

  const bumpCanvas = document.createElement('canvas');
  bumpCanvas.width = 128;
  bumpCanvas.height = 128;
  const bCtx = bumpCanvas.getContext('2d')!;
  bCtx.fillStyle = '#808080';
  bCtx.fillRect(0, 0, 128, 128);
  for (let y = 0; y < 128; y += 4) {
    for (let x = 0; x < 128; x += 4) {
      const bright = (x + y) % 8 === 0 ? 175 : 95;
      bCtx.fillStyle = `rgb(${bright},${bright},${bright})`;
      bCtx.fillRect(x, y, 3, 3);
    }
  }

  const roughCanvas = document.createElement('canvas');
  roughCanvas.width = 128;
  roughCanvas.height = 128;
  const rCtx = roughCanvas.getContext('2d')!;
  rCtx.fillStyle = '#d8d8d8';
  rCtx.fillRect(0, 0, 128, 128);
  for (let y = 0; y < 128; y += 4) {
    for (let x = 0; x < 128; x += 4) {
      const v = (x + y) % 8 === 0 ? 205 : 235;
      rCtx.fillStyle = `rgb(${v},${v},${v})`;
      rCtx.fillRect(x, y, 3, 3);
    }
  }

  const map = new THREE.CanvasTexture(colorCanvas);
  map.colorSpace = THREE.SRGBColorSpace;
  map.wrapS = THREE.ClampToEdgeWrapping;
  map.wrapT = THREE.RepeatWrapping;
  map.repeat.set(1, 1);
  map.anisotropy = maxAnisotropy;

  const bumpMap = new THREE.CanvasTexture(bumpCanvas);
  bumpMap.wrapS = THREE.RepeatWrapping;
  bumpMap.wrapT = THREE.RepeatWrapping;
  bumpMap.repeat.set(4, 24);

  const roughnessMap = new THREE.CanvasTexture(roughCanvas);
  roughnessMap.wrapS = THREE.RepeatWrapping;
  roughnessMap.wrapT = THREE.RepeatWrapping;
  roughnessMap.repeat.set(4, 24);

  return { canvas: colorCanvas, map, bumpMap, roughnessMap };
}

function drawRoundedRect(
  ctx: CanvasRenderingContext2D,
  x: number,
  y: number,
  w: number,
  h: number,
  r: number
): void {
  ctx.beginPath();
  ctx.moveTo(x + r, y);
  ctx.lineTo(x + w - r, y);
  ctx.quadraticCurveTo(x + w, y, x + w, y + r);
  ctx.lineTo(x + w, y + h - r);
  ctx.quadraticCurveTo(x + w, y + h, x + w - r, y + h);
  ctx.lineTo(x + r, y + h);
  ctx.quadraticCurveTo(x, y + h, x, y + h - r);
  ctx.lineTo(x, y + r);
  ctx.quadraticCurveTo(x, y, x + r, y);
  ctx.closePath();
}

function drawCoverImage(
  ctx: CanvasRenderingContext2D,
  img: HTMLImageElement,
  x: number,
  y: number,
  w: number,
  h: number,
  verticalBias = 0.22,
  filter = 'none'
): void {
  const imgRatio = img.naturalWidth / img.naturalHeight;
  const boxRatio = w / h;
  let drawW = w;
  let drawH = h;
  let offsetX = x;
  let offsetY = y;
  if (imgRatio > boxRatio) {
    drawH = h;
    drawW = h * imgRatio;
    offsetX = x - (drawW - w) / 2;
  } else {
    drawW = w;
    drawH = w / imgRatio;
    offsetY = y - (drawH - h) * verticalBias;
  }
  ctx.filter = filter && filter !== 'none' ? filter : 'none';
  ctx.drawImage(img, offsetX, offsetY, drawW, drawH);
  ctx.filter = 'none';
}

function drawCardBgImage(
  ctx: CanvasRenderingContext2D,
  w: number,
  h: number,
  cardBgImg: HTMLImageElement | null | undefined,
  opacityPct: number,
  blurPx: number
): void {
  if (!cardBgImg || !cardBgImg.complete || cardBgImg.naturalWidth <= 0) return;
  const alpha = Math.max(0, Math.min(1, opacityPct / 100));
  if (alpha <= 0) return;
  ctx.save();
  ctx.globalAlpha = alpha;
  const pad = blurPx > 0 ? blurPx * 2 : 0;
  drawCoverImage(
    ctx,
    cardBgImg,
    -pad,
    -pad,
    w + pad * 2,
    h + pad * 2,
    0.5,
    blurPx > 0 ? `blur(${blurPx}px)` : 'none'
  );
  ctx.restore();
}

function drawPortraitSlot(
  ctx: CanvasRenderingContext2D,
  px: number,
  py: number,
  pw: number,
  ph: number,
  radius: number,
  portraitImg: HTMLImageElement | null,
  fullName: string,
  imageFilter: string,
  innerBorderColor = 'rgba(255,255,255,0.45)'
): void {
  ctx.save();
  drawRoundedRect(ctx, px, py, pw, ph, radius);
  ctx.clip();

  if (portraitImg && portraitImg.complete && portraitImg.naturalWidth > 0) {
    drawCoverImage(ctx, portraitImg, px, py, pw, ph, 0.22, imageFilter);
  } else {
    const grad = ctx.createLinearGradient(px, py, px + pw, py + ph);
    grad.addColorStop(0, '#E3E3DD');
    grad.addColorStop(1, '#CECEC7');
    ctx.fillStyle = grad;
    ctx.fillRect(px, py, pw, ph);
    const initials = fullName
      .split(/\s+/)
      .filter(Boolean)
      .slice(0, 2)
      .map((s) => s[0]?.toUpperCase() || '')
      .join('');
    ctx.fillStyle = '#111111';
    ctx.font = '700 64px "Bricolage Grotesque", sans-serif';
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillText(initials || 'ID', px + pw / 2, py + ph / 2);
  }

  if (innerBorderColor) {
    ctx.strokeStyle = innerBorderColor;
    ctx.lineWidth = 2;
    ctx.strokeRect(px + 14, py + 14, pw - 28, ph - 28);
  }
  ctx.restore();
}

function drawBarcode(
  ctx: CanvasRenderingContext2D,
  x: number,
  y: number,
  height: number,
  color: string,
  scale = 2.4
): void {
  let bx = x;
  const barcodePattern = [
    3, 2, 5, 2, 2, 6, 3, 2, 4, 2, 3, 5, 2, 2, 4, 3, 6, 2, 3, 2, 5, 2, 4, 2, 2, 3, 5,
  ];
  ctx.fillStyle = color;
  for (let i = 0; i < barcodePattern.length; i++) {
    const bw = barcodePattern[i] * scale;
    if (i % 2 === 0) ctx.fillRect(bx, y, bw, height);
    bx += bw + 3;
  }
}

function drawQrStamp(
  ctx: CanvasRenderingContext2D,
  x: number,
  y: number,
  size: number,
  bg: string,
  fg: string,
  radius = 12
): void {
  ctx.fillStyle = bg;
  drawRoundedRect(ctx, x, y, size, size, radius);
  ctx.fill();
  ctx.fillStyle = fg;
  const matrix = [
    [1, 1, 1, 0, 1, 0, 1],
    [1, 0, 1, 1, 0, 1, 1],
    [1, 1, 1, 0, 1, 1, 0],
    [0, 1, 0, 1, 0, 1, 1],
    [1, 1, 1, 0, 1, 0, 1],
    [1, 0, 1, 1, 1, 1, 0],
    [1, 1, 1, 0, 0, 1, 1],
  ];
  const pad = size * 0.14;
  const cell = (size - pad * 2) / 7;
  for (let r = 0; r < matrix.length; r++) {
    for (let c = 0; c < matrix[r].length; c++) {
      if (matrix[r][c]) {
        ctx.fillRect(x + pad + c * cell, y + pad + r * cell, cell - 2.5, cell - 2.5);
      }
    }
  }
}

function drawPunchSlot(
  ctx: CanvasRenderingContext2D,
  w: number,
  fill: string,
  innerFill: string
): void {
  ctx.fillStyle = fill;
  drawRoundedRect(ctx, w / 2 - 74, 42, 148, 28, 14);
  ctx.fill();
  ctx.fillStyle = innerFill;
  drawRoundedRect(ctx, w / 2 - 58, 50, 116, 12, 6);
  ctx.fill();
}

function splitNameLines(fullName: string): [string, string] {
  const words = fullName.trim().split(/\s+/);
  const line1 = (words[0] || 'CREATOR').toUpperCase().slice(0, 14);
  const line2 = words.slice(1).join(' ').toUpperCase().slice(0, 16);
  return [line1, line2];
}

function drawWrappedText(
  ctx: CanvasRenderingContext2D,
  text: string,
  x: number,
  y: number,
  maxWidth: number,
  lineHeight: number,
  maxLines = 4
): void {
  const words = text.split(/\s+/);
  let line = '';
  let row = 0;
  for (let i = 0; i < words.length; i++) {
    const test = line ? `${line} ${words[i]}` : words[i];
    if (ctx.measureText(test).width > maxWidth && line) {
      ctx.fillText(line, x, y + row * lineHeight);
      line = words[i];
      row++;
      if (row >= maxLines - 1) break;
    } else {
      line = test;
    }
  }
  if (row < maxLines && line) {
    ctx.fillText(line, x, y + row * lineHeight);
  }
}

export function drawIdCardFront(
  canvas: HTMLCanvasElement,
  portraitImg: HTMLImageElement | null,
  config: LanyardTextureConfig,
  imageFilter = 'none',
  cardBgImg: HTMLImageElement | null = null
): void {
  const w = canvas.width;
  const h = canvas.height;
  const ctx = canvas.getContext('2d')!;
  const template = config.template || 'editorial-pass';
  const accent = config.strapAccentColor || config.accentColor;
  const [line1, line2] = splitNameLines(config.fullName);
  const shortLoc = config.location.split(',')[0]?.toUpperCase().slice(0, 14) || 'INDONESIA';

  ctx.clearRect(0, 0, w, h);
  ctx.fillStyle = config.cardBg;
  ctx.fillRect(0, 0, w, h);

  // Optional custom background photo behind template content
  drawCardBgImage(ctx, w, h, cardBgImg, config.cardBgOpacity, config.cardBgBlur);

  if (template === 'transparent-acrylic') {
    // Soft translucent frosted glass sheen + floating acrylic frame
    const sheen = ctx.createLinearGradient(0, 0, w, h);
    sheen.addColorStop(0, 'rgba(255,255,255,0.42)');
    sheen.addColorStop(0.5, 'rgba(255,255,255,0.06)');
    sheen.addColorStop(1, hexAlpha(accent, 0.22));
    ctx.fillStyle = sheen;
    ctx.fillRect(0, 0, w, h);

    ctx.strokeStyle = hexAlpha(config.cardText, 0.22);
    ctx.lineWidth = 4;
    drawRoundedRect(ctx, 26, 26, w - 52, h - 52, 34);
    ctx.stroke();

    ctx.strokeStyle = 'rgba(255,255,255,0.7)';
    ctx.lineWidth = 3;
    drawRoundedRect(ctx, 36, 36, w - 72, h - 72, 26);
    ctx.stroke();

    drawPunchSlot(ctx, w, hexAlpha(config.cardText, 0.28), 'rgba(255,255,255,0.7)');

    ctx.fillStyle = config.cardText;
    ctx.font = '700 22px "JetBrains Mono", monospace';
    ctx.textAlign = 'center';
    ctx.fillText(
      `${config.badgeLabel.toUpperCase().slice(0, 18)}  ·  ${config.badgeYear.slice(0, 12)}`,
      w / 2,
      126
    );

    drawPortraitSlot(ctx, 96, 168, w - 192, 540, 28, portraitImg, config.fullName, imageFilter, 'rgba(255,255,255,0.7)');

    // Glass pill caption
    ctx.fillStyle = 'rgba(255,255,255,0.62)';
    drawRoundedRect(ctx, 56, 742, w - 112, 56, 28);
    ctx.fill();
    ctx.strokeStyle = hexAlpha(accent, 0.65);
    ctx.lineWidth = 3;
    ctx.stroke();

    ctx.fillStyle = config.cardText;
    ctx.font = '700 20px "JetBrains Mono", monospace';
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillText(config.disciplines.toUpperCase().slice(0, 32), w / 2, 770);

    ctx.textBaseline = 'alphabetic';
    ctx.font = '800 56px "Bricolage Grotesque", sans-serif';
    ctx.fillText(`${line1}${line2 ? ' ' + line2 : ''}`.slice(0, 18), w / 2, 878);

    ctx.globalAlpha = 0.72;
    ctx.font = '500 24px "Plus Jakarta Sans", sans-serif';
    ctx.fillText(config.role.slice(0, 36), w / 2, 926);
    ctx.globalAlpha = 1;

    if (config.cardCustomLine1) {
      ctx.fillStyle = accent;
      ctx.font = '700 20px "JetBrains Mono", monospace';
      ctx.fillText(config.cardCustomLine1.toUpperCase().slice(0, 34), w / 2, 976);
    }

    ctx.strokeStyle = hexAlpha(config.cardText, 0.16);
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.moveTo(86, 1020);
    ctx.lineTo(w - 86, 1020);
    ctx.stroke();

    ctx.fillStyle = config.cardText;
    ctx.globalAlpha = 0.65;
    ctx.font = '600 18px "JetBrains Mono", monospace';
    ctx.fillText(
      (config.cardCustomLine2 || `${config.editionCode} · ${shortLoc}`).toUpperCase().slice(0, 36),
      w / 2,
      1068
    );
    ctx.globalAlpha = 1;
    return;
  }

  if (template === 'swiss-bold') {
    // High-contrast Swiss brutalist grid
    ctx.fillStyle = accent;
    ctx.fillRect(0, 0, w, 170);

    drawPunchSlot(ctx, w, config.cardText, accent);

    ctx.fillStyle = getReadableInk(accent);
    ctx.font = '800 44px "Bricolage Grotesque", sans-serif';
    ctx.textAlign = 'left';
    ctx.fillText(config.badgeLabel.toUpperCase().slice(0, 14), 44, 134);
    ctx.textAlign = 'right';
    ctx.font = '700 26px "JetBrains Mono", monospace';
    ctx.fillText(config.badgeYear.slice(0, 10), w - 44, 132);

    ctx.strokeStyle = config.cardText;
    ctx.lineWidth = 6;
    ctx.beginPath();
    ctx.moveTo(0, 170);
    ctx.lineTo(w, 170);
    ctx.stroke();

    // Big portrait full-bleed inside thick grid frame
    drawPortraitSlot(ctx, 36, 200, w - 72, 500, 0, portraitImg, config.fullName, imageFilter, '');
    ctx.strokeStyle = config.cardText;
    ctx.lineWidth = 5;
    ctx.strokeRect(36, 200, w - 72, 500);

    ctx.fillStyle = config.cardText;
    ctx.textAlign = 'left';
    ctx.font = '800 72px "Bricolage Grotesque", sans-serif';
    ctx.fillText(line1, 36, 796);
    if (line2) ctx.fillText(line2, 36, 868);

    ctx.fillStyle = config.cardText;
    ctx.fillRect(36, 898, w - 72, 4);

    ctx.font = '700 24px "Plus Jakarta Sans", sans-serif';
    ctx.fillText(config.role.toUpperCase().slice(0, 32), 36, 944);

    ctx.fillStyle = accent;
    ctx.fillRect(36, 968, w - 72, 50);
    ctx.fillStyle = getReadableInk(accent);
    ctx.font = '700 20px "JetBrains Mono", monospace';
    ctx.textBaseline = 'middle';
    ctx.fillText(
      (config.cardCustomLine1 || config.disciplines).toUpperCase().slice(0, 34),
      54,
      993
    );

    ctx.textBaseline = 'alphabetic';
    drawBarcode(ctx, 36, 1042, 64, config.cardText, 2.2);
    ctx.textAlign = 'right';
    ctx.fillStyle = config.cardText;
    ctx.font = '700 22px "JetBrains Mono", monospace';
    ctx.fillText((config.cardCustomLine2 || shortLoc).toUpperCase().slice(0, 14), w - 36, 1084);
    return;
  }

  if (template === 'backstage-vip') {
    // Dark festival pass with vertical accent spine & QR
    ctx.fillStyle = accent;
    ctx.fillRect(0, 0, 76, h);

    ctx.save();
    ctx.translate(38, h / 2);
    ctx.rotate(-Math.PI / 2);
    ctx.fillStyle = getReadableInk(accent);
    ctx.font = '800 28px "JetBrains Mono", monospace';
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillText(
      `${config.badgeLabel.toUpperCase()}  //  ${config.badgeYear.toUpperCase()}`.slice(0, 42),
      0,
      0
    );
    ctx.restore();

    drawPunchSlot(ctx, w + 40, accent, config.cardBg);

    ctx.fillStyle = accent;
    ctx.font = '700 20px "JetBrains Mono", monospace';
    ctx.textAlign = 'left';
    ctx.fillText('BACKSTAGE PASS', 112, 122);
    ctx.textAlign = 'right';
    ctx.fillStyle = config.cardText;
    ctx.globalAlpha = 0.7;
    ctx.fillText(config.editionCode.slice(0, 14), w - 44, 122);
    ctx.globalAlpha = 1;

    drawPortraitSlot(ctx, 112, 152, w - 156, 520, 18, portraitImg, config.fullName, imageFilter, hexAlpha(accent, 0.45));

    ctx.textAlign = 'left';
    ctx.fillStyle = config.cardText;
    ctx.font = '800 62px "Bricolage Grotesque", sans-serif';
    ctx.fillText(line1, 112, 756);
    if (line2) {
      ctx.fillStyle = accent;
      ctx.fillText(line2, 112, 822);
    }

    ctx.fillStyle = config.cardText;
    ctx.globalAlpha = 0.8;
    ctx.font = '500 22px "Plus Jakarta Sans", sans-serif';
    ctx.fillText(config.role.slice(0, 32), 112, 868);
    if (config.cardCustomLine1) {
      ctx.fillStyle = accent;
      ctx.globalAlpha = 1;
      ctx.font = '700 18px "JetBrains Mono", monospace';
      ctx.fillText(config.cardCustomLine1.toUpperCase().slice(0, 32), 112, 906);
    }
    ctx.globalAlpha = 1;

    drawQrStamp(ctx, 112, 944, 156, accent, getReadableInk(accent), 14);

    ctx.fillStyle = config.cardText;
    ctx.font = '700 22px "JetBrains Mono", monospace';
    ctx.fillText('ACCESS LEVEL', 298, 990);
    ctx.fillStyle = accent;
    ctx.font = '800 32px "Bricolage Grotesque", sans-serif';
    ctx.fillText((config.cardCustomLine2 || 'ALL AREAS').toUpperCase().slice(0, 14), 298, 1030);
    ctx.fillStyle = config.cardText;
    ctx.globalAlpha = 0.65;
    ctx.font = '500 18px "JetBrains Mono", monospace';
    ctx.fillText(shortLoc, 298, 1068);
    ctx.globalAlpha = 1;
    return;
  }

  if (template === 'minimal-polaroid') {
    // Classic gallery polaroid frame with wide calm bottom margin
    drawPunchSlot(ctx, w, hexAlpha(config.cardText, 0.22), config.cardBg);

    drawPortraitSlot(ctx, 48, 104, w - 96, 676, 6, portraitImg, config.fullName, imageFilter, '');

    ctx.strokeStyle = hexAlpha(config.cardText, 0.14);
    ctx.lineWidth = 2;
    ctx.strokeRect(48, 104, w - 96, 676);

    ctx.textAlign = 'center';
    ctx.fillStyle = config.cardText;
    ctx.font = '700 54px "Playfair Display", Georgia, serif';
    ctx.fillText(`${line1}${line2 ? ' ' + line2 : ''}`.slice(0, 18), w / 2, 868);

    ctx.globalAlpha = 0.72;
    ctx.font = '500 22px "Plus Jakarta Sans", sans-serif';
    ctx.fillText(config.role.slice(0, 38), w / 2, 916);
    ctx.globalAlpha = 1;

    ctx.fillStyle = accent;
    ctx.fillRect(w / 2 - 48, 946, 96, 4);

    if (config.cardCustomLine1) {
      ctx.fillStyle = config.cardText;
      ctx.globalAlpha = 0.8;
      ctx.font = '500 20px "Playfair Display", Georgia, serif';
      ctx.fillText(`“${config.cardCustomLine1.slice(0, 38)}”`, w / 2, 996);
      ctx.globalAlpha = 1;
    }

    ctx.fillStyle = config.cardText;
    ctx.globalAlpha = 0.56;
    ctx.font = '600 18px "JetBrains Mono", monospace';
    ctx.textAlign = 'left';
    ctx.fillText(config.badgeLabel.toUpperCase().slice(0, 18), 48, 1084);
    ctx.textAlign = 'right';
    ctx.fillText((config.cardCustomLine2 || config.badgeYear).toUpperCase().slice(0, 16), w - 48, 1084);
    ctx.globalAlpha = 1;
    return;
  }

  if (template === 'cyber-studio') {
    // Technical blueprint grid + corner brackets + metallic chip
    ctx.strokeStyle = hexAlpha(accent, 0.14);
    ctx.lineWidth = 1.5;
    for (let x = 0; x < w; x += 48) {
      ctx.beginPath();
      ctx.moveTo(x, 0);
      ctx.lineTo(x, h);
      ctx.stroke();
    }
    for (let y = 0; y < h; y += 48) {
      ctx.beginPath();
      ctx.moveTo(0, y);
      ctx.lineTo(w, y);
      ctx.stroke();
    }

    // Corner ticks
    ctx.strokeStyle = accent;
    ctx.lineWidth = 5;
    const tk = 40;
    ctx.beginPath();
    ctx.moveTo(28, 28 + tk); ctx.lineTo(28, 28); ctx.lineTo(28 + tk, 28);
    ctx.moveTo(w - 28 - tk, 28); ctx.lineTo(w - 28, 28); ctx.lineTo(w - 28, 28 + tk);
    ctx.moveTo(28, h - 28 - tk); ctx.lineTo(28, h - 28); ctx.lineTo(28 + tk, h - 28);
    ctx.moveTo(w - 28 - tk, h - 28); ctx.lineTo(w - 28, h - 28); ctx.lineTo(w - 28, h - 28 - tk);
    ctx.stroke();

    drawPunchSlot(ctx, w, accent, config.cardBg);

    ctx.fillStyle = accent;
    ctx.font = '700 20px "JetBrains Mono", monospace';
    ctx.textAlign = 'left';
    ctx.fillText(config.badgeLabel.toUpperCase().slice(0, 18), 48, 122);
    ctx.textAlign = 'right';
    ctx.fillStyle = config.cardText;
    ctx.fillText(config.badgeYear.slice(0, 12), w - 48, 122);

    drawPortraitSlot(ctx, 48, 152, w - 96, 496, 10, portraitImg, config.fullName, imageFilter, hexAlpha(accent, 0.55));

    // Metallic chip badge
    ctx.fillStyle = hexAlpha(accent, 0.16);
    drawRoundedRect(ctx, 48, 678, 92, 66, 10);
    ctx.fill();
    ctx.strokeStyle = accent;
    ctx.lineWidth = 2.5;
    ctx.stroke();
    ctx.beginPath();
    ctx.moveTo(48, 700); ctx.lineTo(140, 700);
    ctx.moveTo(48, 722); ctx.lineTo(140, 722);
    ctx.moveTo(94, 678); ctx.lineTo(94, 744);
    ctx.stroke();

    ctx.textAlign = 'right';
    ctx.fillStyle = config.cardText;
    ctx.globalAlpha = 0.72;
    ctx.font = '600 18px "JetBrains Mono", monospace';
    ctx.fillText(`NODE // ${shortLoc}`, w - 48, 706);
    ctx.fillStyle = accent;
    ctx.globalAlpha = 1;
    ctx.fillText((config.cardCustomLine2 || config.editionCode).toUpperCase().slice(0, 18), w - 48, 736);

    ctx.textAlign = 'left';
    ctx.fillStyle = config.cardText;
    ctx.font = '800 56px "Bricolage Grotesque", sans-serif';
    ctx.fillText(line1, 48, 832);
    if (line2) ctx.fillText(line2, 48, 892);

    ctx.fillStyle = accent;
    ctx.font = '600 22px "JetBrains Mono", monospace';
    ctx.fillText(`> ${config.role.slice(0, 32)}`, 48, 942);
    if (config.cardCustomLine1) {
      ctx.fillStyle = config.cardText;
      ctx.globalAlpha = 0.8;
      ctx.font = '500 20px "JetBrains Mono", monospace';
      ctx.fillText(config.cardCustomLine1.slice(0, 34), 48, 982);
      ctx.globalAlpha = 1;
    }

    drawBarcode(ctx, 48, 1028, 60, accent, 2.3);
    ctx.textAlign = 'right';
    ctx.fillStyle = config.cardText;
    ctx.font = '700 20px "JetBrains Mono", monospace';
    ctx.fillText('VERIFIED', w - 48, 1068);
    return;
  }

  // Default: 'editorial-pass'
  ctx.strokeStyle = hexAlpha(config.cardText, 0.16);
  ctx.lineWidth = 4;
  ctx.strokeRect(20, 20, w - 40, h - 40);

  drawPunchSlot(ctx, w, config.cardText, config.cardBg);

  ctx.fillStyle = config.cardText;
  ctx.font = '700 22px "JetBrains Mono", monospace';
  ctx.textAlign = 'left';
  ctx.fillText(config.badgeLabel.toUpperCase().slice(0, 18), 48, 122);

  ctx.textAlign = 'right';
  ctx.globalAlpha = 0.72;
  ctx.fillText(config.badgeYear.toUpperCase().slice(0, 12), w - 48, 122);
  ctx.globalAlpha = 1;

  ctx.strokeStyle = config.cardText;
  ctx.lineWidth = 3;
  ctx.beginPath();
  ctx.moveTo(48, 144);
  ctx.lineTo(w - 48, 144);
  ctx.stroke();

  const px = 48;
  const py = 172;
  const pw = w - 96;
  const ph = 540;
  drawPortraitSlot(ctx, px, py, pw, ph, 18, portraitImg, config.fullName, imageFilter);

  // Accent discipline stripe
  ctx.fillStyle = accent;
  drawRoundedRect(ctx, 48, 738, pw, 48, 8);
  ctx.fill();
  ctx.fillStyle = getReadableInk(accent);
  ctx.font = '700 20px "JetBrains Mono", monospace';
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.fillText(config.disciplines.toUpperCase().slice(0, 34), w / 2, 762);

  ctx.textAlign = 'left';
  ctx.textBaseline = 'alphabetic';
  ctx.fillStyle = config.cardText;
  ctx.font = '800 58px "Bricolage Grotesque", "Plus Jakarta Sans", sans-serif';
  ctx.fillText(line1, 48, line2 ? 856 : 888);
  if (line2) {
    ctx.fillText(line2, 48, 916);
  }

  ctx.globalAlpha = 0.72;
  ctx.font = '500 22px "Plus Jakarta Sans", sans-serif';
  ctx.fillText(config.role.slice(0, 36), 48, 960);
  if (config.cardCustomLine1) {
    ctx.globalAlpha = 0.9;
    ctx.font = '700 18px "JetBrains Mono", monospace';
    ctx.fillText(config.cardCustomLine1.toUpperCase().slice(0, 36), 48, 992);
  }
  ctx.globalAlpha = 1;

  ctx.strokeStyle = hexAlpha(config.cardText, 0.16);
  ctx.lineWidth = 2;
  ctx.beginPath();
  ctx.moveTo(48, 1018);
  ctx.lineTo(w - 48, 1018);
  ctx.stroke();

  drawBarcode(ctx, 48, 1040, 58, config.cardText, 2.4);

  ctx.textAlign = 'right';
  ctx.fillStyle = config.cardText;
  ctx.font = '700 24px "JetBrains Mono", monospace';
  ctx.fillText((config.cardCustomLine2 || 'ID-0026').slice(0, 12), w - 48, 1068);
  ctx.globalAlpha = 0.65;
  ctx.font = '500 18px "JetBrains Mono", monospace';
  ctx.fillText(shortLoc, w - 48, 1096);
  ctx.globalAlpha = 1;
}

export function drawIdCardBack(
  canvas: HTMLCanvasElement,
  config: LanyardTextureConfig,
  cardBgImg: HTMLImageElement | null = null
): void {
  const w = canvas.width;
  const h = canvas.height;
  const ctx = canvas.getContext('2d')!;
  const backInk = getReadableInk(config.backBg);
  const accent = config.strapAccentColor || config.accentColor;
  const mutedInk = hexAlpha(backInk, 0.72);

  ctx.fillStyle = config.backBg;
  ctx.fillRect(0, 0, w, h);

  // Subtle background photo on back too (dimmed for text clarity)
  if (cardBgImg && cardBgImg.complete && cardBgImg.naturalWidth > 0) {
    drawCardBgImage(ctx, w, h, cardBgImg, Math.min(config.cardBgOpacity, 35), Math.max(config.cardBgBlur, 4));
  }

  ctx.strokeStyle = hexAlpha(backInk, 0.16);
  ctx.lineWidth = 3;
  ctx.strokeRect(24, 24, w - 48, h - 48);

  ctx.fillStyle = backInk;
  drawRoundedRect(ctx, w / 2 - 58, 52, 116, 12, 6);
  ctx.fill();

  ctx.fillStyle = accent;
  ctx.font = '600 22px "JetBrains Mono", monospace';
  ctx.textAlign = 'left';
  ctx.fillText((config.backTitle || 'ALL ACCESS CREATIVE').toUpperCase().slice(0, 22), 52, 134);
  ctx.textAlign = 'right';
  ctx.fillStyle = mutedInk;
  ctx.fillText(config.editionCode.slice(0, 16), w - 52, 134);

  const parts = config.tagline
    .split(/\.\s*/)
    .map((s) => s.trim())
    .filter(Boolean)
    .slice(0, 3);
  const t1 = (parts[0] || 'DESAIN').toUpperCase() + '.';
  const t2 = (parts[1] || 'ABADIKAN').toUpperCase() + '.';
  const t3 = (parts[2] || 'CERITAKAN').toUpperCase() + '.';

  ctx.textAlign = 'left';
  ctx.fillStyle = backInk;
  ctx.font = '800 80px "Bricolage Grotesque", sans-serif';
  ctx.fillText(t1.slice(0, 12), 52, 310);
  ctx.fillText(t2.slice(0, 12), 52, 405);
  ctx.fillStyle = accent;
  ctx.fillText(t3.slice(0, 12), 52, 500);

  ctx.fillStyle = mutedInk;
  ctx.font = '400 26px "Plus Jakarta Sans", sans-serif';
  drawWrappedText(
    ctx,
    config.backNote ||
      'Ruang eksplorasi desain grafis, fotografi editorial, dan sinematografi untuk menghidupkan cerita visual.',
    52,
    590,
    w - 104,
    40,
    4
  );

  drawQrStamp(ctx, 52, 790, 210, accent, getReadableInk(accent), 14);

  ctx.fillStyle = backInk;
  ctx.font = '600 24px "JetBrains Mono", monospace';
  ctx.fillText('CONTACT', 298, 845);
  ctx.fillStyle = mutedInk;
  ctx.font = '400 22px "Plus Jakarta Sans", sans-serif';
  ctx.fillText(config.email.slice(0, 26), 298, 888);
  ctx.fillText(config.whatsapp.slice(0, 22), 298, 928);
  ctx.fillStyle = accent;
  ctx.font = '500 20px "JetBrains Mono", monospace';
  ctx.fillText(config.location.toUpperCase().slice(0, 24), 298, 982);

  ctx.fillStyle = mutedInk;
  ctx.font = '500 18px "JetBrains Mono", monospace';
  ctx.fillText(`${config.badgeLabel.toUpperCase()} — ${config.badgeYear}`.slice(0, 42), 52, 1086);
}

export function createSoftShadowTexture(): THREE.CanvasTexture {
  const size = 256;
  const canvas = document.createElement('canvas');
  canvas.width = size;
  canvas.height = size;
  const ctx = canvas.getContext('2d')!;
  const grad = ctx.createRadialGradient(
    size / 2,
    size / 2,
    size * 0.04,
    size / 2,
    size / 2,
    size * 0.5
  );
  grad.addColorStop(0, 'rgba(0, 0, 0, 0.38)');
  grad.addColorStop(0.45, 'rgba(0, 0, 0, 0.16)');
  grad.addColorStop(1, 'rgba(0, 0, 0, 0)');
  ctx.fillStyle = grad;
  ctx.fillRect(0, 0, size, size);
  return new THREE.CanvasTexture(canvas);
}

export function createBrushedMetalBump(): THREE.CanvasTexture {
  const canvas = document.createElement('canvas');
  canvas.width = 256;
  canvas.height = 256;
  const ctx = canvas.getContext('2d')!;
  ctx.fillStyle = '#808080';
  ctx.fillRect(0, 0, 256, 256);
  for (let y = 0; y < 256; y++) {
    const shade = 112 + Math.floor(Math.sin(y * 1.7) * 18 + (Math.random() - 0.5) * 28);
    ctx.fillStyle = `rgb(${shade},${shade},${shade})`;
    ctx.fillRect(0, y, 256, 1);
  }
  const tex = new THREE.CanvasTexture(canvas);
  tex.wrapS = THREE.RepeatWrapping;
  tex.wrapT = THREE.RepeatWrapping;
  return tex;
}
