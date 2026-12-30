/**
 * RancangLoka — Admin Image Lab Service (IMAGE-LAB-V1)
 *
 * Server-side orchestration for Image Lab comparison:
 * - Pricing calculation & strict rejection of unpriced/unknown models
 * - SSRF protection for provider URLs
 * - Isolated staging storage (experimental-media/image-lab/...)
 * - Zero mutation to editorial manifests or articles
 * - Dedicated ledger for Image Lab evaluations
 */

import fs from 'node:fs';
import path from 'node:path';
import type {
  LabModelId,
  LabModelInfo,
  ImageLabResultItem,
  ImageLabRunRecord,
  ImageLabRating
} from './image-lab-types.ts';
import { KlingImageProviderAdapter } from './kling-image-adapter.ts';
import { KlingV4ImageProviderAdapter } from './kling-v4-image-adapter.ts';
import { FalImageProviderAdapter } from './fal-image-adapter.ts';
import { computeBinarySha256 } from './image-validation.ts';

export const SUPPORTED_LAB_MODELS: LabModelInfo[] = [
  {
    id: 'kling-v3',
    name: 'Kling Image 3.0',
    provider: 'kling',
    description: 'Model standar Kling AI: pencahayaan spasial alami, material tekstur arsitektur, sudut pandang realistis.',
    defaultResolution: '2k',
    supportedResolutions: ['1k', '2k', '4k'],
    isAvailable: true,
    availabilityStatus: 'API AKTIF',
    pricing: {
      '1k': 0.0140,
      '2k': 0.0280,
      '4k': 0.0560
    }
  },
  {
    id: 'kling-v4',
    name: 'Kling Image 4.0',
    provider: 'kling',
    description: 'Generasi terbaru Kling AI (Dedicated endpoint /image-generation/kling-4.0): geometri presisi, dynamic lighting 2.0.',
    defaultResolution: '2k',
    supportedResolutions: ['1k', '2k', '4k'],
    isAvailable: true,
    availabilityStatus: 'API AKTIF (Dedicated Endpoint)',
    pricing: {
      '1k': 0.0210,
      '2k': 0.0420,
      '4k': 0.0840
    }
  },
  {
    id: 'bytedance/seedream/v5/pro/text-to-image',
    name: 'Seedream 5.0 Pro',
    provider: 'fal',
    description: 'Model benchmark fal.ai: diagramatik teknis, potongan vertikal, sekuens interior-eksterior, instalasi mikro.',
    defaultResolution: '2k',
    supportedResolutions: ['1k', '2k'],
    isAvailable: true,
    availabilityStatus: 'API AKTIF',
    pricing: {
      '1k': 0.0675,
      '2k': 0.0675
    }
  }
];

export function getLabModelInfo(modelId: string): LabModelInfo {
  const found = SUPPORTED_LAB_MODELS.find(m => m.id === modelId);
  if (!found) {
    throw new Error(`Model '${modelId}' tidak didukung di Image Lab.`);
  }
  return found;
}

/**
 * Calculates estimated cost for a given model and resolution.
 * Enforces: Rejects if price cannot be calculated reliably.
 */
export function estimateModelCost(modelId: string, resolution: string = '2k'): {
  model_id: LabModelId;
  model_name: string;
  provider: 'kling' | 'fal';
  resolution: string;
  cost_usd: number;
} {
  const info = getLabModelInfo(modelId);
  const cleanRes = (resolution || '2k').toLowerCase();
  let cost = info.pricing[cleanRes as keyof typeof info.pricing];

  // Seedream pricing on fal.ai is flat per image ($0.0675), gracefully map if 4k requested
  if ((typeof cost !== 'number' || isNaN(cost) || cost <= 0) && info.id.includes('seedream')) {
    cost = info.pricing['2k'] || 0.0675;
  }

  if (typeof cost !== 'number' || isNaN(cost) || cost <= 0) {
    throw new Error(`Biaya untuk model '${info.name}' pada resolusi '${resolution}' tidak dapat dihitung secara pasti.`);
  }

  return {
    model_id: info.id,
    model_name: info.name,
    provider: info.provider,
    resolution: cleanRes,
    cost_usd: cost
  };
}

/**
 * Validates external provider URL against SSRF threats.
 * Only allows known provider hostnames and strict HTTPS scheme.
 */
export function validateProviderUrlSSRF(urlStr: string): string {
  let parsed: URL;
  try {
    parsed = new URL(urlStr);
  } catch {
    throw new Error(`URL provider tidak valid: ${urlStr}`);
  }

  if (parsed.protocol !== 'https:') {
    throw new Error(`Protokol tidak aman (${parsed.protocol}), hanya HTTPS yang diizinkan.`);
  }

  const hostname = parsed.hostname.toLowerCase();

  // Allowed domain suffixes for Kling AI and fal.ai
  const allowedSuffixes = [
    'klingai.com',
    'fal.media',
    'fal.ai'
  ];

  const isAllowed = allowedSuffixes.some(
    suffix => hostname === suffix || hostname.endsWith(`.${suffix}`)
  );

  if (!isAllowed) {
    throw new Error(`Akses ke host '${hostname}' ditolak oleh proteksi SSRF.`);
  }

  return parsed.toString();
}

/**
 * Safe directory path resolver for edge & node environments
 */
function getStorageDir(): string {
  const root = typeof process !== 'undefined' && typeof process.cwd === 'function' ? process.cwd() : '.';
  return path.resolve(root, 'storage/experimental-media');
}

function ensureLabStorage() {
  if (typeof fs !== 'undefined' && typeof fs.existsSync === 'function' && typeof fs.mkdirSync === 'function') {
    const dir = getStorageDir();
    if (!fs.existsSync(dir)) {
      try {
        fs.mkdirSync(dir, { recursive: true });
      } catch {}
    }
  }
}

export function loadImageLabRuns(): ImageLabRunRecord[] {
  try {
    if (typeof fs !== 'undefined' && typeof fs.existsSync === 'function' && typeof fs.readFileSync === 'function') {
      const runsFile = path.join(getStorageDir(), 'image-lab-runs.json');
      if (fs.existsSync(runsFile)) {
        const data = fs.readFileSync(runsFile, 'utf8');
        return JSON.parse(data);
      }
    }
  } catch (err) {
    console.warn('[ImageLab] Failed reading runs ledger:', err);
  }
  return [];
}

export function saveImageLabRun(record: ImageLabRunRecord): void {
  try {
    if (typeof fs !== 'undefined' && typeof fs.writeFileSync === 'function') {
      ensureLabStorage();
      const runsFile = path.join(getStorageDir(), 'image-lab-runs.json');
      const list = loadImageLabRuns();
      list.unshift(record); // newest first
      const trimmed = list.slice(0, 100);
      fs.writeFileSync(runsFile, JSON.stringify(trimmed, null, 2), 'utf8');
    }
  } catch (err) {
    console.warn('[ImageLab] Failed saving run to ledger:', err);
  }
}

export function saveRating(
  runId: string,
  modelId: string,
  rating: ImageLabRating
): boolean {
  try {
    if (typeof fs !== 'undefined' && typeof fs.writeFileSync === 'function') {
      ensureLabStorage();
      const storageDir = getStorageDir();
      const ratingsFile = path.join(storageDir, 'image-lab-ratings.json');
      const runsFile = path.join(storageDir, 'image-lab-runs.json');

      let ratingsMap: Record<string, any> = {};
      if (typeof fs.existsSync === 'function' && fs.existsSync(ratingsFile)) {
        try {
          ratingsMap = JSON.parse(fs.readFileSync(ratingsFile, 'utf8'));
        } catch {
          ratingsMap = {};
        }
      }
      const key = `${runId}::${modelId}`;
      ratingsMap[key] = {
        run_id: runId,
        model_id: modelId,
        ...rating
      };
      fs.writeFileSync(ratingsFile, JSON.stringify(ratingsMap, null, 2), 'utf8');

      // Also update in runs ledger
      const runs = loadImageLabRuns();
      const run = runs.find(r => r.run_id === runId);
      if (run) {
        const resItem = run.results.find(r => r.model_id === modelId);
        if (resItem) {
          resItem.rating = rating;
        }
        fs.writeFileSync(runsFile, JSON.stringify(runs, null, 2), 'utf8');
      }
      return true;
    }
    return true;
  } catch (err) {
    console.warn('[ImageLab] Failed saving rating:', err);
    return false;
  }
}

/**
 * Generates an SVG placeholder data URL for dry-run simulation
 * Complies strictly with Task 2: clear label "SIMULASI — BUKAN HASIL AI"
 */
export function createDryRunSvg(modelName: string, resolution: string, prompt: string): string {
  const cleanPrompt = prompt.replace(/[<>&"]/g, ' ').slice(0, 100);
  const cleanRes = (resolution || '2k').toUpperCase();
  const svg = `<svg xmlns="http://www.w3.org/2000/svg" width="1280" height="720" viewBox="0 0 1280 720">
    <defs>
      <linearGradient id="bg" x1="0%" y1="0%" x2="100%" y2="100%">
        <stop offset="0%" stop-color="#0f172a"/>
        <stop offset="100%" stop-color="#1e293b"/>
      </linearGradient>
      <pattern id="grid" width="40" height="40" patternUnits="userSpaceOnUse">
        <path d="M 40 0 L 0 0 0 40" fill="none" stroke="#334155" stroke-width="0.75" stroke-opacity="0.4"/>
      </pattern>
    </defs>
    <!-- Background Blueprint -->
    <rect width="1280" height="720" fill="url(#bg)"/>
    <rect width="1280" height="720" fill="url(#grid)"/>
    
    <!-- Outer Border -->
    <rect x="30" y="30" width="1220" height="660" rx="16" fill="none" stroke="#f59e0b" stroke-width="2" stroke-dasharray="6 6"/>
    
    <!-- Warning Badge: SIMULASI — BUKAN HASIL AI -->
    <rect x="380" y="90" width="520" height="52" rx="26" fill="#fef3c7" stroke="#f59e0b" stroke-width="2.5"/>
    <text x="640" y="125" font-family="system-ui, -apple-system, sans-serif" font-size="22" font-weight="900" fill="#b45309" text-anchor="middle" letter-spacing="1.5">
      ⚠️ SIMULASI — BUKAN HASIL AI
    </text>

    <!-- Model Name -->
    <text x="640" y="230" font-family="system-ui, -apple-system, sans-serif" font-size="36" font-weight="800" fill="#38bdf8" text-anchor="middle">
      ${modelName}
    </text>

    <text x="640" y="275" font-family="system-ui, -apple-system, sans-serif" font-size="16" font-weight="500" fill="#94a3b8" text-anchor="middle">
      (Pratinjau Tata Letak &amp; Komparasi UI — Tanpa Panggilan Provider AI)
    </text>

    <!-- Technical Specs Box -->
    <rect x="240" y="330" width="800" height="150" rx="12" fill="#1e293b" fill-opacity="0.85" stroke="#475569" stroke-width="1.5"/>
    
    <text x="640" y="375" font-family="system-ui, -apple-system, sans-serif" font-size="18" font-weight="700" fill="#e2e8f0" text-anchor="middle">
      Resolusi Target: ${cleanRes}  •  Biaya Nyata: $0.0000 USD (Dry-Run)
    </text>
    
    <text x="640" y="420" font-family="system-ui, -apple-system, sans-serif" font-size="15" fill="#cbd5e1" text-anchor="middle" font-style="italic">
      &quot;${cleanPrompt}...&quot;
    </text>

    <!-- Footer Disclaimer -->
    <text x="640" y="620" font-family="system-ui, -apple-system, sans-serif" font-size="14" font-weight="600" fill="#64748b" text-anchor="middle">
      RancangLoka Image Lab V1 — Architectural Visual Evaluation Suite
    </text>
  </svg>`;
  return 'data:image/svg+xml;charset=utf-8,' + encodeURIComponent(svg);
}

export interface ExecuteModelLabParams {
  modelId: LabModelId;
  prompt: string;
  negativePrompt?: string;
  aspectRatio: string;
  resolution: string;
  runId: string;
  isDryRun: boolean;
  env?: Record<string, any>;
  r2Bucket?: any;
}

export async function executeSingleModelLab(
  params: ExecuteModelLabParams
): Promise<ImageLabResultItem> {
  const {
    modelId,
    prompt,
    negativePrompt,
    aspectRatio,
    resolution,
    runId,
    isDryRun,
    env,
    r2Bucket
  } = params;

  const modelInfo = getLabModelInfo(modelId);
  const costInfo = estimateModelCost(modelId, resolution);
  const startTime = Date.now();

  // 1. Availability check: Block unsupported models immediately in live mode
  if (!isDryRun && !modelInfo.isAvailable) {
    throw new Error(
      `Model '${modelInfo.name}' saat ini tidak dapat dieksekusi: ${modelInfo.availabilityStatus}. Silakan pilih model yang aktif seperti Kling Image 3.0 atau Seedream 5.0 Pro.`
    );
  }

  // 2. DRY RUN PATH (Zero Paid Calls)
  if (isDryRun) {
    const latency = 1200 + Math.floor(Math.random() * 800);
    const dataUrl = createDryRunSvg(modelInfo.name, resolution, prompt);
    const sha256 = `dryrun_${runId}_${modelInfo.provider}_${Date.now()}`;
    return {
      model_id: modelInfo.id,
      requested_model_id: modelInfo.id,
      actual_provider_model: 'dryrun_simulation',
      provider_task_id: sha256,
      model_name: modelInfo.name,
      provider: modelInfo.provider,
      url: dataUrl,
      thumbnail_url: dataUrl,
      storage_key: `dry-run/image-lab/${runId}/${modelInfo.id}.svg`,
      cost_usd: 0.0000,
      latency_ms: latency,
      width: 1280,
      height: 720,
      byte_size: 4096,
      sha256,
      aspect_ratio: aspectRatio,
      resolution
    };
  }

  // 3. REAL GENERATION PATH
  let imageBytes: Uint8Array;
  let mimeType: string = 'image/webp';
  let width = 1280;
  let height = 720;
  let providerUrl: string | undefined;
  let actualModelUsed: string = modelInfo.id;
  let actualTaskId: string = '';

  if (modelInfo.id === 'kling-v4') {
    const apiKey = env?.KLING_API_KEY || (typeof process !== 'undefined' ? process.env?.KLING_API_KEY : '');
    if (!apiKey) {
      throw new Error('KLING_API_KEY belum dikonfigurasi di server environment.');
    }
    const adapter = new KlingV4ImageProviderAdapter({
      apiKey
    });

    const result = await adapter.generate({
      request_id: `lab_${runId}_kling4`,
      prompt,
      negative_prompt: negativePrompt,
      aspect_ratio: aspectRatio,
      resolution: resolution as any,
      purpose: 'image_lab_comparison',
      timeout_ms: 180000
    } as any);

    imageBytes = result.image_bytes;
    mimeType = result.mime_type;
    width = result.width;
    height = result.height;
    providerUrl = result.provider_url;
    actualModelUsed = result.model;
    actualTaskId = result.provider_request_id || '';
  } else if (modelInfo.provider === 'kling') {
    const apiKey = env?.KLING_API_KEY || (typeof process !== 'undefined' ? process.env?.KLING_API_KEY : '');
    if (!apiKey) {
      throw new Error('KLING_API_KEY belum dikonfigurasi di server environment.');
    }
    const adapter = new KlingImageProviderAdapter({
      apiKey,
      model: modelId
    });

    const result = await adapter.generate({
      request_id: `lab_${runId}_${modelInfo.id.replace(/[^a-zA-Z0-9]/g, '_')}`,
      prompt,
      negative_prompt: negativePrompt,
      aspect_ratio: aspectRatio,
      resolution: resolution as any,
      purpose: 'image_lab_comparison',
      timeout_ms: 180000
    } as any);

    imageBytes = result.image_bytes;
    mimeType = result.mime_type;
    width = result.width;
    height = result.height;
    providerUrl = result.provider_url;
    actualModelUsed = result.model || modelId;
    actualTaskId = (result as any).task_id || result.provider_request_id || '';
  } else if (modelInfo.provider === 'fal') {
    const apiKey = env?.FAL_KEY || (typeof process !== 'undefined' ? process.env?.FAL_KEY : '');
    if (!apiKey) {
      throw new Error('FAL_KEY belum dikonfigurasi di server environment.');
    }
    const adapter = new FalImageProviderAdapter({
      apiKey,
      model: modelId
    });

    const result = await adapter.generate({
      request_id: `lab_${runId}_seedream`,
      prompt,
      negative_prompt: negativePrompt,
      aspect_ratio: aspectRatio,
      purpose: 'image_lab_comparison',
      timeout_ms: 180000
    });

    imageBytes = result.image_bytes;
    mimeType = result.mime_type;
    width = result.width;
    height = result.height;
    providerUrl = result.provider_url;
    actualModelUsed = result.model || modelId;
    actualTaskId = result.provider_request_id || '';
  } else {
    throw new Error(`Provider '${modelInfo.provider}' belum didukung.`);
  }

  const latencyMs = Date.now() - startTime;
  const sha256 = await computeBinarySha256(imageBytes);
  const ext = mimeType.includes('png') ? 'png' : mimeType.includes('webp') ? 'webp' : 'jpg';
  const cleanModelName = modelInfo.id.replace(/[^a-zA-Z0-9_-]/g, '_');
  const storageKey = `experimental-media/image-lab/${runId}/${cleanModelName}_${Date.now()}.${ext}`;

  let publicUrl = `/media/${storageKey}`;

  // Persist to R2 Staging bucket if binding available
  if (r2Bucket && typeof r2Bucket.put === 'function') {
    await r2Bucket.put(storageKey, imageBytes, {
      httpMetadata: {
        contentType: mimeType,
        cacheControl: 'public, max-age=31536000, immutable'
      },
      customMetadata: {
        source: 'image_lab',
        run_id: runId,
        model_id: modelInfo.id,
        sha256
      }
    });
    publicUrl = `/media/${storageKey}`;
  } else {
    // Local development fallback: write to public/experimental-media/image-lab
    try {
      const root = typeof process !== 'undefined' && typeof process.cwd === 'function' ? process.cwd() : '.';
      const outDir = path.resolve(root, `public/experimental-media/image-lab/${runId}`);
      if (typeof fs.existsSync === 'function' && !fs.existsSync(outDir)) {
        fs.mkdirSync(outDir, { recursive: true });
      }
      const localPath = path.join(outDir, `${cleanModelName}.${ext}`);
      if (typeof fs.writeFileSync === 'function') {
        fs.writeFileSync(localPath, Buffer.from(imageBytes));
        publicUrl = `/experimental-media/image-lab/${runId}/${cleanModelName}.${ext}`;
      } else {
        const b64 = Buffer.from(imageBytes).toString('base64');
        publicUrl = `data:${mimeType};base64,${b64}`;
      }
    } catch {
      // In pure worker edge without R2, return base64
      const b64 = Buffer.from(imageBytes).toString('base64');
      publicUrl = `data:${mimeType};base64,${b64}`;
    }
  }

  return {
    model_id: modelInfo.id,
    requested_model_id: modelInfo.id,
    actual_provider_model: actualModelUsed,
    provider_task_id: actualTaskId,
    model_name: modelInfo.name,
    provider: modelInfo.provider,
    url: publicUrl,
    thumbnail_url: publicUrl,
    storage_key: storageKey,
    cost_usd: costInfo.cost_usd,
    latency_ms: latencyMs,
    width,
    height,
    byte_size: imageBytes.byteLength,
    sha256,
    aspect_ratio: aspectRatio,
    resolution
  };
}
