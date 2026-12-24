import { ASSET_PATHS } from './constants';

export interface SpriteBank {
  background: HTMLImageElement | null;
  porkRind: HTMLCanvasElement | null;
  chili: HTMLCanvasElement | null;
  mascot: HTMLCanvasElement | null;
  loaded: boolean;
}

function loadImage(src: string): Promise<HTMLImageElement | null> {
  return new Promise((resolve) => {
    const img = new Image();
    img.crossOrigin = 'anonymous';
    img.referrerPolicy = 'no-referrer';
    img.onload = () => resolve(img);
    img.onerror = () => resolve(null);
    img.src = src;
  });
}

/**
 * Removes solid white background connected to the outer edges using BFS flood-fill.
 * Preserves cream/white interior highlights (like the chef bandana and shirt) inside dark outlines.
 */
function cutOutWhiteBackground(img: HTMLImageElement, maxDim = 256): HTMLCanvasElement {
  const scale = Math.min(1, maxDim / Math.max(img.naturalWidth || 1, img.naturalHeight || 1));
  const w = Math.max(1, Math.round((img.naturalWidth || maxDim) * scale));
  const h = Math.max(1, Math.round((img.naturalHeight || maxDim) * scale));

  const canvas = document.createElement('canvas');
  canvas.width = w;
  canvas.height = h;
  const ctx = canvas.getContext('2d', { willReadFrequently: true });
  if (!ctx) return canvas;

  ctx.drawImage(img, 0, 0, w, h);

  let imageData: ImageData;
  try {
    imageData = ctx.getImageData(0, 0, w, h);
  } catch {
    return canvas;
  }

  const data = imageData.data;
  const visited = new Uint8Array(w * h);
  const queue = new Int32Array(w * h);
  let head = 0;
  let tail = 0;

  const isBgLike = (idx: number): boolean => {
    const p = idx * 4;
    const r = data[p];
    const g = data[p + 1];
    const b = data[p + 2];
    const min = Math.min(r, g, b);
    const max = Math.max(r, g, b);
    // Near-white neutral pixel
    return min >= 232 && max - min <= 26;
  };

  const enqueue = (x: number, y: number): void => {
    if (x < 0 || x >= w || y < 0 || y >= h) return;
    const idx = y * w + x;
    if (visited[idx]) return;
    if (!isBgLike(idx)) return;
    visited[idx] = 1;
    queue[tail++] = idx;
  };

  for (let x = 0; x < w; x++) {
    enqueue(x, 0);
    enqueue(x, h - 1);
  }
  for (let y = 1; y < h - 1; y++) {
    enqueue(0, y);
    enqueue(w - 1, y);
  }

  while (head < tail) {
    const idx = queue[head++];
    data[idx * 4 + 3] = 0;
    const x = idx % w;
    const y = (idx - x) / w;
    enqueue(x - 1, y);
    enqueue(x + 1, y);
    enqueue(x, y - 1);
    enqueue(x, y + 1);
  }

  // Soft edge feathering for pixels adjacent to removed background
  for (let y = 1; y < h - 1; y++) {
    for (let x = 1; x < w - 1; x++) {
      const idx = y * w + x;
      if (visited[idx]) continue;
      const hasBgNeighbor =
        visited[idx - 1] || visited[idx + 1] || visited[idx - w] || visited[idx + w];
      if (!hasBgNeighbor) continue;
      const p = idx * 4;
      const r = data[p];
      const g = data[p + 1];
      const b = data[p + 2];
      const min = Math.min(r, g, b);
      const max = Math.max(r, g, b);
      if (min >= 200 && max - min <= 35) {
        const factor = (255 - min) / 55;
        data[p + 3] = Math.round(data[p + 3] * Math.max(0.25, Math.min(1, factor)));
      }
    }
  }

  ctx.putImageData(imageData, 0, 0);

  // Tightly crop transparent margins so sprite placement & hitboxes match visibly
  let minX = w;
  let minY = h;
  let maxX = 0;
  let maxY = 0;
  for (let y = 0; y < h; y++) {
    for (let x = 0; x < w; x++) {
      if (data[(y * w + x) * 4 + 3] > 20) {
        if (x < minX) minX = x;
        if (y < minY) minY = y;
        if (x > maxX) maxX = x;
        if (y > maxY) maxY = y;
      }
    }
  }

  if (maxX <= minX || maxY <= minY) return canvas;

  const cropW = maxX - minX + 1;
  const cropH = maxY - minY + 1;
  const trimmed = document.createElement('canvas');
  trimmed.width = cropW;
  trimmed.height = cropH;
  const tctx = trimmed.getContext('2d');
  if (tctx) {
    tctx.drawImage(canvas, minX, minY, cropW, cropH, 0, 0, cropW, cropH);
  }
  return trimmed;
}

export async function loadSpriteBank(): Promise<SpriteBank> {
  const [bgImg, porkImg, chiliImg, mascotImg] = await Promise.all([
    loadImage(ASSET_PATHS.background),
    loadImage(ASSET_PATHS.porkRind),
    loadImage(ASSET_PATHS.chili),
    loadImage(ASSET_PATHS.mascot),
  ]);

  return {
    background: bgImg,
    porkRind: porkImg ? cutOutWhiteBackground(porkImg, 200) : null,
    chili: chiliImg ? cutOutWhiteBackground(chiliImg, 200) : null,
    mascot: mascotImg ? cutOutWhiteBackground(mascotImg, 320) : null,
    loaded: true,
  };
}

/** Procedural fallback for the sizzling hot wok obstacle (always sharp & expressive) */
export function drawHotWok(ctx: CanvasRenderingContext2D, radius: number, time: number): void {
  const wobble = Math.sin(time * 9) * 1.5;

  // Heat flames behind bottom of wok
  ctx.save();
  for (let i = -1; i <= 1; i++) {
    const fx = i * (radius * 0.42);
    const fh = radius * (0.45 + 0.14 * Math.sin(time * 16 + i * 2));
    ctx.beginPath();
    ctx.moveTo(fx - radius * 0.2, radius * 0.2);
    ctx.quadraticCurveTo(fx, -fh, fx + radius * 0.2, radius * 0.2);
    ctx.fillStyle = i === 0 ? '#fde047' : '#f97316';
    ctx.fill();
  }
  ctx.restore();

  // Wok handle
  ctx.save();
  ctx.rotate(-0.18 + wobble * 0.015);
  ctx.fillStyle = '#7c2d12';
  ctx.strokeStyle = '#3b1507';
  ctx.lineWidth = 3;
  ctx.beginPath();
  ctx.roundRect(radius * 0.58, -radius * 0.18, radius * 0.72, radius * 0.22, 6);
  ctx.fill();
  ctx.stroke();

  // Metal bowl body
  ctx.fillStyle = '#292524';
  ctx.strokeStyle = '#1c1917';
  ctx.lineWidth = 3.5;
  ctx.beginPath();
  ctx.arc(0, 0, radius * 0.78, 0.05 * Math.PI, 0.95 * Math.PI);
  ctx.closePath();
  ctx.fill();
  ctx.stroke();

  // Hot glowing oil rim
  ctx.fillStyle = '#f59e0b';
  ctx.strokeStyle = '#44403c';
  ctx.lineWidth = 3;
  ctx.beginPath();
  ctx.ellipse(0, radius * 0.08, radius * 0.76, radius * 0.24, 0, 0, Math.PI * 2);
  ctx.fill();
  ctx.stroke();

  // Sizzling oil bubbles
  ctx.fillStyle = '#fef08a';
  const b1 = (Math.sin(time * 8) * 0.5 + 0.5) * 4 + 2;
  const b2 = (Math.cos(time * 10) * 0.5 + 0.5) * 3.5 + 1.5;
  ctx.beginPath();
  ctx.arc(-radius * 0.26, radius * 0.06, b1, 0, Math.PI * 2);
  ctx.arc(radius * 0.24, radius * 0.09, b2, 0, Math.PI * 2);
  ctx.fill();

  // Warning angry steam lines
  ctx.strokeStyle = '#fff7ed';
  ctx.lineWidth = 2.6;
  ctx.lineCap = 'round';
  for (let i = -1; i <= 1; i++) {
    const sx = i * radius * 0.3;
    const rise = ((time * 38 + i * 11) % 14) * 0.7;
    ctx.beginPath();
    ctx.moveTo(sx, -radius * 0.26 - rise * 0.3);
    ctx.quadraticCurveTo(sx + 5, -radius * 0.45 - rise * 0.5, sx - 2, -radius * 0.65 - rise * 0.7);
    ctx.stroke();
  }
  ctx.restore();
}

export function drawPorkRindFallback(ctx: CanvasRenderingContext2D, radius: number, isGolden: boolean): void {
  ctx.save();
  ctx.fillStyle = isGolden ? '#fde047' : '#fbbf24';
  ctx.strokeStyle = isGolden ? '#a16207' : '#78350f';
  ctx.lineWidth = 3;
  ctx.beginPath();
  ctx.arc(0, 0, radius * 0.78, 0.2 * Math.PI, 1.85 * Math.PI);
  ctx.arc(radius * 0.14, 0, radius * 0.38, 1.85 * Math.PI, 0.2 * Math.PI, true);
  ctx.closePath();
  ctx.fill();
  ctx.stroke();

  ctx.fillStyle = isGolden ? '#fef9c3' : '#fde68a';
  ctx.beginPath();
  ctx.arc(-radius * 0.35, -radius * 0.25, radius * 0.18, 0, Math.PI * 2);
  ctx.arc(-radius * 0.05, -radius * 0.48, radius * 0.16, 0, Math.PI * 2);
  ctx.arc(-radius * 0.38, radius * 0.28, radius * 0.15, 0, Math.PI * 2);
  ctx.fill();
  ctx.restore();
}

export function drawChiliFallback(ctx: CanvasRenderingContext2D, radius: number): void {
  ctx.save();
  ctx.fillStyle = '#dc2626';
  ctx.strokeStyle = '#450a0a';
  ctx.lineWidth = 3;
  ctx.beginPath();
  ctx.moveTo(radius * 0.2, -radius * 0.5);
  ctx.quadraticCurveTo(radius * 0.6, radius * 0.2, -radius * 0.45, radius * 0.7);
  ctx.quadraticCurveTo(-radius * 0.15, radius * 0.1, -radius * 0.15, -radius * 0.45);
  ctx.closePath();
  ctx.fill();
  ctx.stroke();

  ctx.strokeStyle = '#15803d';
  ctx.lineWidth = 5;
  ctx.lineCap = 'round';
  ctx.beginPath();
  ctx.moveTo(0, -radius * 0.48);
  ctx.quadraticCurveTo(radius * 0.15, -radius * 0.85, radius * 0.42, -radius * 0.82);
  ctx.stroke();
  ctx.restore();
}

export function drawMascotFallback(ctx: CanvasRenderingContext2D, width: number, height: number): void {
  ctx.save();
  // Head
  ctx.fillStyle = '#fde2c4';
  ctx.strokeStyle = '#4d250d';
  ctx.lineWidth = 3.5;
  ctx.beginPath();
  ctx.arc(0, -height * 0.22, width * 0.24, 0, Math.PI * 2);
  ctx.fill();
  ctx.stroke();
  // Apron body
  ctx.fillStyle = '#f59e0b';
  ctx.beginPath();
  ctx.roundRect(-width * 0.24, height * 0.02, width * 0.48, height * 0.36, 12);
  ctx.fill();
  ctx.stroke();
  // Woven basket
  ctx.fillStyle = '#d97706';
  ctx.beginPath();
  ctx.ellipse(0, height * 0.14, width * 0.44, height * 0.11, 0, 0, Math.PI * 2);
  ctx.fill();
  ctx.stroke();
  ctx.restore();
}
