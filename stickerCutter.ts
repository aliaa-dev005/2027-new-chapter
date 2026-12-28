export interface ExtractedSticker {
  dataUrl: string;
  width: number;
  height: number;
}

export interface StickerCutOptions {
  /** Color distance threshold (15..110) for matching the sheet background. Default 44. */
  threshold?: number;
  /** Soft edge feather width beyond threshold. Default 16. */
  feather?: number;
  /** Max stickers to extract from one sheet. Default 24. */
  maxCount?: number;
  /** Max output PNG dimension in px (keeps localStorage compact). Default 184. */
  maxOutputSize?: number;
  /** Max working canvas dimension for fast mobile processing. Default 900. */
  maxWorkSize?: number;
}

function colorDist(
  r1: number,
  g1: number,
  b1: number,
  r2: number,
  g2: number,
  b2: number
): number {
  const dr = r1 - r2;
  const dg = g1 - g2;
  const db = b1 - b2;
  return Math.sqrt(dr * dr + dg * dg + db * db);
}

function median(values: number[]): number {
  if (values.length === 0) return 255;
  const sorted = [...values].sort((a, b) => a - b);
  return sorted[Math.floor(sorted.length / 2)];
}

function estimateBackgroundColor(
  data: Uint8ClampedArray,
  w: number,
  h: number
): {r: number; g: number; b: number} {
  const rs: number[] = [];
  const gs: number[] = [];
  const bs: number[] = [];

  const pushPx = (x: number, y: number) => {
    const idx = (y * w + x) * 4;
    if (data[idx + 3] < 32) return;
    rs.push(data[idx]);
    gs.push(data[idx + 1]);
    bs.push(data[idx + 2]);
  };

  const stepX = Math.max(1, Math.floor(w / 32));
  const stepY = Math.max(1, Math.floor(h / 32));

  for (let x = 0; x < w; x += stepX) {
    pushPx(x, 0);
    pushPx(x, Math.max(0, h - 1));
    if (h > 4) {
      pushPx(x, 2);
      pushPx(x, h - 3);
    }
  }
  for (let y = 0; y < h; y += stepY) {
    pushPx(0, y);
    pushPx(Math.max(0, w - 1), y);
    if (w > 4) {
      pushPx(2, y);
      pushPx(w - 3, y);
    }
  }

  return {
    r: median(rs),
    g: median(gs),
    b: median(bs),
  };
}

function loadImageElement(src: string): Promise<HTMLImageElement> {
  return new Promise((resolve, reject) => {
    const img = new Image();
    img.crossOrigin = 'anonymous';
    img.onload = () => resolve(img);
    img.onerror = () => reject(new Error('Could not decode sticker sheet image.'));
    img.src = src;
  });
}

function readFileAsDataUrl(file: File): Promise<string> {
  return new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.onload = () => resolve(String(reader.result || ''));
    reader.onerror = () => reject(new Error('Could not read uploaded file.'));
    reader.readAsDataURL(file);
  });
}

/**
 * Extracts individual stickers from a solid/white background sheet using:
 * 1) Border median background color estimation
 * 2) Edge flood-fill thresholding (preserves white highlights inside stickers!)
 * 3) Soft alpha feathering at edges
 * 4) Gap-bridged connected-component bounding-box detection
 * 5) Per-component masked cropping to transparent PNG data URLs
 */
export async function extractStickersFromSheet(
  source: File | string,
  options: StickerCutOptions = {}
): Promise<ExtractedSticker[]> {
  const threshold = options.threshold ?? 44;
  const feather = options.feather ?? 16;
  const maxCount = options.maxCount ?? 24;
  const maxOutputSize = options.maxOutputSize ?? 184;
  const maxWorkSize = options.maxWorkSize ?? 900;

  const srcUrl = typeof source === 'string' ? source : await readFileAsDataUrl(source);
  const img = await loadImageElement(srcUrl);

  const naturalW = img.naturalWidth || img.width;
  const naturalH = img.naturalHeight || img.height;
  if (!naturalW || !naturalH) return [];

  const scaleDown = Math.min(1, maxWorkSize / Math.max(naturalW, naturalH));
  const w = Math.max(1, Math.round(naturalW * scaleDown));
  const h = Math.max(1, Math.round(naturalH * scaleDown));

  const workCanvas = document.createElement('canvas');
  workCanvas.width = w;
  workCanvas.height = h;
  const ctx = workCanvas.getContext('2d', {willReadFrequently: true});
  if (!ctx) return [];
  ctx.drawImage(img, 0, 0, w, h);

  const imgData = ctx.getImageData(0, 0, w, h);
  const data = imgData.data;
  const total = w * h;

  const bg = estimateBackgroundColor(data, w, h);

  // Check if source already has significant transparency
  let transparentCount = 0;
  for (let i = 3; i < data.length; i += 16) {
    if (data[i] < 40) transparentCount++;
  }
  const hasNativeAlpha = transparentCount > (total / 4) * 0.12;

  // Distance map & edge flood-fill background removal
  const distMap = new Float32Array(total);
  const bgMask = new Uint8Array(total); // 1 = confirmed outer background

  for (let i = 0; i < total; i++) {
    const idx = i * 4;
    if (data[idx + 3] < 28) {
      distMap[i] = 0;
    } else {
      distMap[i] = colorDist(data[idx], data[idx + 1], data[idx + 2], bg.r, bg.g, bg.b);
    }
  }

  // BFS queue starting from image borders
  const queue = new Int32Array(total);
  let head = 0;
  let tail = 0;

  const trySeed = (i: number) => {
    if (bgMask[i]) return;
    if (data[i * 4 + 3] < 28 || (!hasNativeAlpha && distMap[i] <= threshold)) {
      bgMask[i] = 1;
      queue[tail++] = i;
    }
  };

  for (let x = 0; x < w; x++) {
    trySeed(x);
    trySeed((h - 1) * w + x);
  }
  for (let y = 0; y < h; y++) {
    trySeed(y * w);
    trySeed(y * w + (w - 1));
  }

  while (head < tail) {
    const cur = queue[head++];
    const x = cur % w;
    const y = (cur - x) / w;

    if (x > 0) {
      const n = cur - 1;
      if (!bgMask[n] && (data[n * 4 + 3] < 28 || (!hasNativeAlpha && distMap[n] <= threshold))) {
        bgMask[n] = 1;
        queue[tail++] = n;
      }
    }
    if (x < w - 1) {
      const n = cur + 1;
      if (!bgMask[n] && (data[n * 4 + 3] < 28 || (!hasNativeAlpha && distMap[n] <= threshold))) {
        bgMask[n] = 1;
        queue[tail++] = n;
      }
    }
    if (y > 0) {
      const n = cur - w;
      if (!bgMask[n] && (data[n * 4 + 3] < 28 || (!hasNativeAlpha && distMap[n] <= threshold))) {
        bgMask[n] = 1;
        queue[tail++] = n;
      }
    }
    if (y < h - 1) {
      const n = cur + w;
      if (!bgMask[n] && (data[n * 4 + 3] < 28 || (!hasNativeAlpha && distMap[n] <= threshold))) {
        bgMask[n] = 1;
        queue[tail++] = n;
      }
    }
  }

  // Build foreground binary mask (1 = sticker pixel)
  const fgMask = new Uint8Array(total);
  for (let i = 0; i < total; i++) {
    if (!bgMask[i] && data[i * 4 + 3] >= 28) {
      fgMask[i] = 1;
    }
  }

  // Slight dilation (2px) so tiny floating dots/sparkles belong to the nearby sticker
  const dilated = new Uint8Array(total);
  const gap = Math.max(1, Math.min(3, Math.round(Math.max(w, h) / 360)));
  for (let y = 0; y < h; y++) {
    const rowOff = y * w;
    for (let x = 0; x < w; x++) {
      if (!fgMask[rowOff + x]) continue;
      const x0 = Math.max(0, x - gap);
      const x1 = Math.min(w - 1, x + gap);
      const y0 = Math.max(0, y - gap);
      const y1 = Math.min(h - 1, y + gap);
      for (let ny = y0; ny <= y1; ny++) {
        const nRow = ny * w;
        for (let nx = x0; nx <= x1; nx++) {
          dilated[nRow + nx] = 1;
        }
      }
    }
  }

  // Connected-component labeling on dilated mask
  const labels = new Int32Array(total);
  interface CompBox {
    label: number;
    minX: number;
    minY: number;
    maxX: number;
    maxY: number;
    fgPixels: number;
  }
  const components: CompBox[] = [];
  let nextLabel = 1;

  for (let i = 0; i < total; i++) {
    if (!dilated[i] || labels[i] !== 0) continue;
    const label = nextLabel++;
    let minX = w;
    let minY = h;
    let maxX = 0;
    let maxY = 0;
    let fgPixels = 0;

    head = 0;
    tail = 0;
    labels[i] = label;
    queue[tail++] = i;

    while (head < tail) {
      const cur = queue[head++];
      const x = cur % w;
      const y = (cur - x) / w;

      if (fgMask[cur]) {
        fgPixels++;
        if (x < minX) minX = x;
        if (x > maxX) maxX = x;
        if (y < minY) minY = y;
        if (y > maxY) maxY = y;
      }

      if (x > 0 && dilated[cur - 1] && labels[cur - 1] === 0) {
        labels[cur - 1] = label;
        queue[tail++] = cur - 1;
      }
      if (x < w - 1 && dilated[cur + 1] && labels[cur + 1] === 0) {
        labels[cur + 1] = label;
        queue[tail++] = cur + 1;
      }
      if (y > 0 && dilated[cur - w] && labels[cur - w] === 0) {
        labels[cur - w] = label;
        queue[tail++] = cur - w;
      }
      if (y < h - 1 && dilated[cur + w] && labels[cur + w] === 0) {
        labels[cur + w] = label;
        queue[tail++] = cur + w;
      }
    }

    const bw = maxX - minX + 1;
    const bh = maxY - minY + 1;
    const minSide = Math.max(18, Math.round(Math.min(w, h) * 0.032));
    const minPixels = Math.max(120, Math.round(total * 0.00045));

    if (fgPixels >= minPixels && bw >= minSide && bh >= minSide) {
      components.push({label, minX, minY, maxX, maxY, fgPixels});
    }
  }

  // Fallback: if whole image had 1 huge foreground covering >92% of sheet (e.g. non-uniform bg),
  // don't return a useless full-sheet rectangle unless it's clearly a single centered sticker.
  const filtered =
    components.length > 1
      ? components.filter((c) => c.fgPixels < total * 0.85)
      : components;

  // Keep largest first if exceeding maxCount, then sort nicely in reading order (rows top→bottom)
  const kept = [...filtered]
    .sort((a, b) => b.fgPixels - a.fgPixels)
    .slice(0, maxCount)
    .sort((a, b) => {
      const rowBucketA = Math.floor(((a.minY + a.maxY) / 2) / Math.max(40, h / 8));
      const rowBucketB = Math.floor(((b.minY + b.maxY) / 2) / Math.max(40, h / 8));
      if (rowBucketA !== rowBucketB) return rowBucketA - rowBucketB;
      return a.minX - b.minX;
    });

  // Produce crisp transparent PNG data URL per component using exact component mask
  const results: ExtractedSticker[] = [];
  const pad = 4;

  for (const comp of kept) {
    const x0 = Math.max(0, comp.minX - pad);
    const y0 = Math.max(0, comp.minY - pad);
    const x1 = Math.min(w - 1, comp.maxX + pad);
    const y1 = Math.min(h - 1, comp.maxY + pad);
    const cw = x1 - x0 + 1;
    const ch = y1 - y0 + 1;

    const cropCanvas = document.createElement('canvas');
    cropCanvas.width = cw;
    cropCanvas.height = ch;
    const cropCtx = cropCanvas.getContext('2d');
    if (!cropCtx) continue;
    const outImg = cropCtx.createImageData(cw, ch);
    const outData = outImg.data;

    for (let cy = 0; cy < ch; cy++) {
      const sy = y0 + cy;
      for (let cx = 0; cx < cw; cx++) {
        const sx = x0 + cx;
        const si = sy * w + sx;
        const oi = (cy * cw + cx) * 4;

        if (labels[si] !== comp.label || !fgMask[si]) {
          outData[oi + 3] = 0;
          continue;
        }

        const srcIdx = si * 4;
        outData[oi] = data[srcIdx];
        outData[oi + 1] = data[srcIdx + 1];
        outData[oi + 2] = data[srcIdx + 2];

        let alpha = data[srcIdx + 3];
        if (!hasNativeAlpha) {
          // Soft edge feather only for pixels bordering the flood-filled background
          const touchesBg =
            (sx > 0 && bgMask[si - 1]) ||
            (sx < w - 1 && bgMask[si + 1]) ||
            (sy > 0 && bgMask[si - w]) ||
            (sy < h - 1 && bgMask[si + w]);

          if (touchesBg && distMap[si] < threshold + feather) {
            const t = Math.max(0, Math.min(1, (distMap[si] - threshold * 0.72) / (feather + threshold * 0.28)));
            alpha = Math.round(alpha * t);
          }
        }
        outData[oi + 3] = alpha;
      }
    }

    cropCtx.putImageData(outImg, 0, 0);

    // Resize neatly for crisp retina quality & compact localStorage storage
    const outScale = Math.min(1, maxOutputSize / Math.max(cw, ch));
    const fw = Math.max(1, Math.round(cw * outScale));
    const fh = Math.max(1, Math.round(ch * outScale));

    let finalCanvas = cropCanvas;
    if (outScale < 1) {
      finalCanvas = document.createElement('canvas');
      finalCanvas.width = fw;
      finalCanvas.height = fh;
      const fCtx = finalCanvas.getContext('2d');
      if (fCtx) {
        fCtx.imageSmoothingEnabled = true;
        fCtx.imageSmoothingQuality = 'high';
        fCtx.drawImage(cropCanvas, 0, 0, fw, fh);
      }
    }

    results.push({
      dataUrl: finalCanvas.toDataURL('image/png'),
      width: fw,
      height: fh,
    });
  }

  return results;
}
