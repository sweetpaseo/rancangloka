/**
 * RancangLoka — Media Asset Versioning & Content Addressability (DIMAS-MEDIA-VERSIONING-V1)
 *
 * Implements permanent asset versioning to eliminate CDN cache collisions:
 * 1. Generates unique versioned or content-addressed identifiers for revised images.
 * 2. Guarantees consistency across R2 keys, public URLs, media manifests, src, and srcset.
 * 3. Preserves long-term immutable caching (`public, max-age=31536000, immutable`) for fresh assets.
 * 4. Completely avoids hacky query parameter cache-busting.
 * 5. Preserves existing assets and provenance intact on R2 (zero destructive overwrite).
 */

import crypto from 'node:crypto';

export interface VersionedAssetOptions {
  articleId: number;
  slotKey: string;
  version?: number | string; // e.g. 2 or 'v2'
  contentSha256?: string; // optional 6-char content shortId
}

export interface VersionedDerivativePaths {
  baseName: string;
  versionToken: string;
  filename1200w: string;
  filename800w: string;
  filename400w: string;
  storageKey1200w: string;
  storageKey800w: string;
  storageKey400w: string;
  publicUrl1200w: string;
  publicUrl800w: string;
  publicUrl400w: string;
}

/**
 * Normalizes version token (e.g. 1 -> 'v1', 'v2' -> 'v2').
 */
export function normalizeVersionToken(version?: number | string, contentSha256?: string): string {
  if (contentSha256 && typeof contentSha256 === 'string') {
    const cleanHex = contentSha256.toLowerCase().replace(/[^a-f0-9]/g, '');
    if (cleanHex.length >= 6) {
      return cleanHex.slice(0, 6);
    }
  }
  if (version !== undefined && version !== null) {
    const vStr = String(version).trim().toLowerCase();
    return vStr.startsWith('v') ? vStr : `v${vStr}`;
  }
  return 'v1';
}

/**
 * Generates canonical versioned asset basename:
 * Format: art[articleId]_[slotKey]_[versionToken]
 * Example: art10030_inline_1_mortise_cylinder_v2
 */
export function generateVersionedAssetBasename(options: VersionedAssetOptions): string {
  const { articleId, slotKey, version, contentSha256 } = options;
  const versionToken = normalizeVersionToken(version, contentSha256);
  // Sanitize slotKey
  const cleanSlot = slotKey.replace(/[^a-zA-Z0-9_]/g, '_').replace(/_+/g, '_');
  return `art${articleId}_${cleanSlot}_${versionToken}`;
}

/**
 * Generates all consistent derivative filenames, R2 storage keys, and public URLs.
 */
export function buildVersionedDerivativePaths(options: VersionedAssetOptions): VersionedDerivativePaths {
  const { articleId } = options;
  const baseName = generateVersionedAssetBasename(options);
  const versionToken = normalizeVersionToken(options.version, options.contentSha256);

  const filename1200w = `${baseName}_1200w.webp`;
  const filename800w = `${baseName}_800w.webp`;
  const filename400w = `${baseName}_400w.webp`;

  const storagePrefix = `articles/${articleId}/derivatives`;
  const publicPrefix = `/media/articles/${articleId}/derivatives`;

  return {
    baseName,
    versionToken,
    filename1200w,
    filename800w,
    filename400w,
    storageKey1200w: `${storagePrefix}/${filename1200w}`,
    storageKey800w: `${storagePrefix}/${filename800w}`,
    storageKey400w: `${storagePrefix}/${filename400w}`,
    publicUrl1200w: `${publicPrefix}/${filename1200w}`,
    publicUrl800w: `${publicPrefix}/${filename800w}`,
    publicUrl400w: `${publicPrefix}/${filename400w}`
  };
}

/**
 * Verifies that the rendered/downloaded image content matches the exact expected binary hash.
 */
export function verifyImageBinaryIntegrity(
  buffer: Buffer | Uint8Array,
  expectedSha256: string
): { matches: boolean; actualSha256: string; expectedSha256: string } {
  const actualSha256 = crypto.createHash('sha256').update(buffer).digest('hex');
  return {
    matches: actualSha256.toLowerCase() === expectedSha256.toLowerCase(),
    actualSha256,
    expectedSha256
  };
}
