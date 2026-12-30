/**
 * Shared client-side browser image optimizer for RancangLoka CMS.
 *
 * Resizes images proportionally (default max 1280px), applies the transparent
 * `rancangloka.com` editorial watermark, and encodes to AVIF (`image/avif`)
 * via client-side WebAssembly (`@jsquash/avif`) with explicit fallbacks:
 *   1. WASM AVIF (`@jsquash/avif` single-threaded codec)
 *   2. Native browser `canvas.toBlob('image/avif')` (verified `blob.type === 'image/avif'`)
 *   3. Explicit WebP (`canvas.toBlob('image/webp', 0.82)`) — never silent PNG fallback
 */

import avifEncFactory, { type AVIFModule, type EncodeOptions } from '@jsquash/avif/codec/enc/avif_enc.js';
import avifEncWasmUrl from '@jsquash/avif/codec/enc/avif_enc.wasm?url';

export interface OptimizeUploadOptions {
  /** Base prefix used when constructing the R2 filename (extension is appended automatically). */
  filenamePrefix?: string;
  /** Maximum width/height in pixels before proportional downscaling. Defaults to 1280. */
  maxDimension?: number;
  /** AVIF quality (0-100, default 68 for crisp architectural detail at compact file sizes). */
  avifQuality?: number;
  /**
   * Transparent corner watermark text. Defaults to `'rancangloka.com'`.
   * Pass `null` or `''` to disable watermarking for raw utility graphics.
   */
  watermarkText?: string | null;
}

export interface OptimizedUploadResult {
  url: string;
  filename: string;
  mimeType: 'image/avif' | 'image/webp';
  format: 'avif' | 'webp';
  size: number;
  width: number;
  height: number;
}

let avifModulePromise: Promise<AVIFModule> | null = null;

async function getAvifEncoderModule(): Promise<AVIFModule> {
  if (!avifModulePromise) {
    const pending = avifEncFactory({
      noInitialRun: true,
      locateFile: (file: string) => (file.endsWith('.wasm') ? avifEncWasmUrl : file)
    }).catch((err: unknown) => {
      // Clear cached promise so a transient WASM fetch error can recover on retry
      avifModulePromise = null;
      throw err;
    });
    avifModulePromise = pending;
    return await pending;
  }
  return await avifModulePromise;
}

function computeScaledDimensions(
  srcWidth: number,
  srcHeight: number,
  maxDimension: number
): { width: number; height: number } {
  let width = srcWidth;
  let height = srcHeight;
  if (width > maxDimension || height > maxDimension) {
    if (width >= height) {
      height = Math.max(1, Math.round((height * maxDimension) / width));
      width = maxDimension;
    } else {
      width = Math.max(1, Math.round((width * maxDimension) / height));
      height = maxDimension;
    }
  }
  return { width, height };
}

function drawTransparentWatermark(
  ctx: CanvasRenderingContext2D,
  width: number,
  height: number,
  text: string
): void {
  const fontSize = Math.max(16, Math.round(width * 0.025));
  const padX = Math.max(14, Math.round(width * 0.025));
  const padY = Math.max(12, Math.round(height * 0.03));

  ctx.save();
  ctx.font = `700 ${fontSize}px system-ui, -apple-system, "Segoe UI", Roboto, sans-serif`;
  ctx.textAlign = 'right';
  ctx.textBaseline = 'bottom';
  ctx.shadowColor = 'rgba(0, 0, 0, 0.58)';
  ctx.shadowBlur = Math.max(4, Math.round(fontSize * 0.25));
  ctx.shadowOffsetX = 1;
  ctx.shadowOffsetY = 2;
  ctx.fillStyle = 'rgba(255, 255, 255, 0.78)';
  ctx.fillText(text, width - padX, height - padY);
  ctx.restore();
}

function canvasToVerifiedBlob(
  canvas: HTMLCanvasElement,
  mimeType: 'image/avif' | 'image/webp',
  quality: number
): Promise<Blob | null> {
  return new Promise((resolve) => {
    canvas.toBlob(
      (blob) => {
        if (blob && blob.type === mimeType && blob.size > 0) {
          resolve(blob);
        } else {
          resolve(null);
        }
      },
      mimeType,
      quality
    );
  });
}

async function encodeCanvasToAvifOrWebp(
  canvas: HTMLCanvasElement,
  ctx: CanvasRenderingContext2D,
  avifQuality: number
): Promise<{ blob: Blob; mimeType: 'image/avif' | 'image/webp'; ext: 'avif' | 'webp' }> {
  // 1. Primary path: consistent WASM AVIF encoding across all browsers
  try {
    const mod = await getAvifEncoderModule();
    const imageData = ctx.getImageData(0, 0, canvas.width, canvas.height);
    const encodeOptions: EncodeOptions = {
      quality: avifQuality,
      qualityAlpha: -1,
      denoiseLevel: 0,
      tileRowsLog2: 0,
      tileColsLog2: 0,
      speed: 6,
      subsample: 1,
      chromaDeltaQ: false,
      sharpness: 0,
      enableSharpYUV: false,
      tune: 0, // AVIFTune.auto
      bitDepth: 8
    };
    const encoded = mod.encode(new Uint8Array(imageData.data.buffer), canvas.width, canvas.height, encodeOptions);
    if (encoded && encoded.byteLength > 0) {
      // Copy out of WASM heap into an isolated Uint8Array before wrapping in Blob
      const copy = new Uint8Array(encoded.byteLength);
      copy.set(encoded);
      return {
        blob: new Blob([copy], { type: 'image/avif' }),
        mimeType: 'image/avif',
        ext: 'avif'
      };
    }
  } catch (wasmErr) {
    console.warn('[browser-image-optimizer] WASM AVIF encoding failed, trying native fallback:', wasmErr);
  }

  // 2. Fallback A: Native browser AVIF encoder (only accepted if verified image/avif, never PNG)
  const nativeAvif = await canvasToVerifiedBlob(canvas, 'image/avif', Math.min(1, avifQuality / 100));
  if (nativeAvif) {
    return { blob: nativeAvif, mimeType: 'image/avif', ext: 'avif' };
  }

  // 3. Fallback B: Verified WebP editorial encoding
  const webpBlob = await canvasToVerifiedBlob(canvas, 'image/webp', 0.82);
  if (webpBlob) {
    return { blob: webpBlob, mimeType: 'image/webp', ext: 'webp' };
  }

  throw new Error('Browser gagal mengonversi gambar ke format AVIF maupun WebP.');
}

function sanitizePrefix(raw: string): string {
  const cleaned = raw
    .toLowerCase()
    .replace(/[^a-z0-9-]+/g, '-')
    .replace(/^-+|-+$/g, '');
  return cleaned || 'image';
}

/**
 * Optimizes an uploaded image in-browser to `.avif` (with WebP fallback) and sends it
 * to `/api/admin/upload` for storage in Cloudflare R2.
 */
export async function optimizeAndUploadImageToR2(
  file: File,
  options: OptimizeUploadOptions = {}
): Promise<OptimizedUploadResult> {
  if (!file.type.startsWith('image/')) {
    throw new Error('File harus berupa gambar (JPG, PNG, WebP, AVIF, dll.)');
  }

  const maxDimension = options.maxDimension ?? 1280;
  const avifQuality = options.avifQuality ?? 68;
  const watermarkText = options.watermarkText === undefined ? 'rancangloka.com' : options.watermarkText;
  const prefix = sanitizePrefix(options.filenamePrefix || 'image');

  const imageBitmap = await createImageBitmap(file);
  const { width, height } = computeScaledDimensions(imageBitmap.width, imageBitmap.height, maxDimension);

  const canvas = document.createElement('canvas');
  canvas.width = width;
  canvas.height = height;
  const ctx = canvas.getContext('2d');
  if (!ctx) {
    imageBitmap.close?.();
    throw new Error('Canvas 2D context tidak tersedia di browser.');
  }

  ctx.drawImage(imageBitmap, 0, 0, width, height);
  imageBitmap.close?.();

  if (watermarkText) {
    drawTransparentWatermark(ctx, width, height, watermarkText);
  }

  const { blob, mimeType, ext } = await encodeCanvasToAvifOrWebp(canvas, ctx, avifQuality);
  const suffix = Date.now().toString().slice(-4);
  const filename = `${prefix}-${suffix}.${ext}`;

  const formData = new FormData();
  formData.append('file', blob, filename);
  formData.append('filename', filename);

  const res = await fetch('/api/admin/upload', {
    method: 'POST',
    body: formData
  });

  const data = (await res.json()) as { url?: string; filename?: string; size?: number; message?: string };
  if (!res.ok || !data.url) {
    throw new Error(data.message || 'Gagal mengunggah gambar ke Cloudflare R2.');
  }

  return {
    url: data.url,
    filename: data.filename || filename,
    mimeType,
    format: ext,
    size: data.size ?? blob.size,
    width,
    height
  };
}
