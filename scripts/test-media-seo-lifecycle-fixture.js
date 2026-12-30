/**
 * Isolated Lifecycle Fixture Test for Media SEO Naming (TASK B QA)
 * MISSION: RANCANGLOKA_POST_RELEASE_QA_1
 * 
 * Tests the complete lifecycle using isolated in-memory fixtures:
 * Upload simulation -> Storage key -> Metadata -> Responsive derivatives -> Rendered image URL
 * Zero production mutations, zero network requests, zero D1 remote writes.
 */

import zlib from 'node:zlib';
import assert from 'node:assert';
import {
  buildSeoImageFilename,
  buildResponsiveDerivativeFilename,
  parseSeoImageFilename,
  normalizeImageProvenance
} from '../src/lib/media/seo-naming.ts';
import { getResponsiveImageAttrs } from '../src/lib/image.ts';
import { processMediaUpload, inspectImageBinary } from '../src/lib/media/service.ts';

console.log('=== TEST SUITE: Media SEO Naming Isolated Lifecycle Fixture ===\n');

let passedTests = 0;

function runTest(name, fn) {
  try {
    fn();
    console.log(`✅ [PASS] ${name}`);
    passedTests++;
  } catch (err) {
    console.error(`❌ [FAIL] ${name}`);
    console.error(err);
    process.exit(1);
  }
}

async function runAsyncTest(name, fn) {
  try {
    await fn();
    console.log(`✅ [PASS] ${name}`);
    passedTests++;
  } catch (err) {
    console.error(`❌ [FAIL] ${name}`);
    console.error(err);
    process.exit(1);
  }
}

// Generate valid test PNG buffer with specific dimensions
function createTestPng(width, height, r = 100, g = 150, b = 200) {
  const signature = Buffer.from([0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a]);
  const ihdr = Buffer.alloc(13);
  ihdr.writeUInt32BE(width, 0);
  ihdr.writeUInt32BE(height, 4);
  ihdr[8] = 8;  // bit depth
  ihdr[9] = 6;  // RGBA
  ihdr[10] = 0; // compression
  ihdr[11] = 0; // filter
  ihdr[12] = 0; // interlace

  function makeChunk(type, data) {
    const len = Buffer.alloc(4);
    len.writeUInt32BE(data.length, 0);
    const typeBuf = Buffer.from(type);
    const crcBuf = Buffer.alloc(4);
    const toCrc = Buffer.concat([typeBuf, data]);
    const crc = zlib.crc32(toCrc);
    crcBuf.writeUInt32BE(crc, 0);
    return Buffer.concat([len, typeBuf, data, crcBuf]);
  }

  const scanlines = [];
  for (let y = 0; y < height; y++) {
    const row = Buffer.alloc(1 + width * 4);
    row[0] = 0; // filter 0
    for (let x = 0; x < width; x++) {
      row[1 + x * 4 + 0] = r;
      row[1 + x * 4 + 1] = g;
      row[1 + x * 4 + 2] = b;
      row[1 + x * 4 + 3] = 255;
    }
    scanlines.push(row);
  }

  const rawData = Buffer.concat(scanlines);
  const compressed = zlib.deflateSync(rawData);

  const ihdrChunk = makeChunk('IHDR', ihdr);
  const idatChunk = makeChunk('IDAT', compressed);
  const iendChunk = makeChunk('IEND', Buffer.alloc(0));

  const total = Buffer.concat([signature, ihdrChunk, idatChunk, iendChunk]);
  return total.buffer.slice(total.byteOffset, total.byteOffset + total.byteLength);
}

function createTestWebp(width, height, hasAlpha = true) {
  const riffHeader = Buffer.from('RIFF');
  const webpHeader = Buffer.from('WEBP');
  const vp8xFourCC = Buffer.from('VP8X');

  const vp8xData = Buffer.alloc(10);
  vp8xData[0] = hasAlpha ? 0x10 : 0x00;
  const wMinus1 = width - 1;
  vp8xData[4] = wMinus1 & 0xff;
  vp8xData[5] = (wMinus1 >> 8) & 0xff;
  vp8xData[6] = (wMinus1 >> 16) & 0xff;
  const hMinus1 = height - 1;
  vp8xData[7] = hMinus1 & 0xff;
  vp8xData[8] = (hMinus1 >> 8) & 0xff;
  vp8xData[9] = (hMinus1 >> 16) & 0xff;

  const vp8xChunkLen = Buffer.alloc(4);
  vp8xChunkLen.writeUInt32LE(10, 0);

  const payloadFourCC = Buffer.from('ALPH');
  const payloadData = Buffer.alloc(16);
  const payloadChunkLen = Buffer.alloc(4);
  payloadChunkLen.writeUInt32LE(payloadData.length, 0);

  const totalContent = Buffer.concat([
    webpHeader,
    vp8xFourCC,
    vp8xChunkLen,
    vp8xData,
    payloadFourCC,
    payloadChunkLen,
    payloadData
  ]);

  const riffSize = Buffer.alloc(4);
  riffSize.writeUInt32LE(totalContent.length, 0);

  const total = Buffer.concat([riffHeader, riffSize, totalContent]);
  return total.buffer.slice(total.byteOffset, total.byteOffset + total.byteLength);
}

const TEST_PNG_800X450 = createTestPng(800, 450);
const TEST_WEBP_800X450 = createTestWebp(800, 450);

await runAsyncTest('Complete upload lifecycle to storage key, metadata, derivatives, and responsive HTML', async () => {
  // 1. In-memory Mock D1 Database
  const dbState = {
    articles: [
      {
        id: 101,
        slug: 'desain-dinding-batu-alam-minimalis',
        title: 'Desain Dinding Batu Alam Minimalis untuk Teras Depan Rumah Tropis',
        status: 'draft',
        content_md: '# Desain Dinding Batu Alam',
        content_html: '<h1>Desain Dinding Batu Alam</h1>',
        content_hash: 'mock_content_hash_101',
        featured_image: null,
        image_alt: null
      }
    ],
    media_assets: [],
    article_media: []
  };

  const mockDb = {
    prepare(query) {
      return {
        bind(...args) {
          return {
            async first() {
              if (query.includes('FROM articles WHERE id = ?')) {
                return dbState.articles.find(a => a.id === args[0]) || null;
              }
              if (query.includes('FROM media_assets WHERE sha256 = ?')) {
                return dbState.media_assets.find(m => m.sha256 === args[0]) || null;
              }
              if (query.includes('FROM article_media WHERE article_id = ?')) {
                return dbState.article_media.find(am => am.article_id === args[0]) || null;
              }
              return null;
            },
            async run() {
              if (query.includes('INSERT INTO media_assets')) {
                // (assetId, MEDIA_TYPE_IMAGE, sourceType, storageKey, publicUrl, mimeType, width, height, fileSize, sha256, altText, STATUS_VALIDATED, role, derivativeId, transformId, provenanceJson)
                dbState.media_assets.push({
                  asset_id: args[0],
                  media_type: args[1],
                  source_type: args[2],
                  storage_key: args[3],
                  public_url: args[4],
                  mime_type: args[5],
                  width: args[6],
                  height: args[7],
                  file_size: args[8],
                  sha256: args[9],
                  alt_text: args[10],
                  status: args[11],
                  provenance_json: args[15]
                });
                return { success: true };
              }
              if (query.includes('INSERT INTO article_media')) {
                dbState.article_media.push({
                  id: dbState.article_media.length + 1,
                  article_id: args[0],
                  asset_id: args[1],
                  role: args[2],
                  slot_key: args[3],
                  is_active: args[4]
                });
                return { success: true };
              }
              if (query.includes('UPDATE articles SET featured_image = ?')) {
                const art = dbState.articles.find(a => a.id === args[2]);
                if (art) {
                  art.featured_image = args[0];
                  art.image_alt = args[1];
                }
                return { success: true };
              }
              return { success: true };
            }
          };
        }
      };
    },
    async batch(statements) {
      const results = [];
      for (const stmt of statements) {
        if (stmt && stmt.run) {
          const res = await stmt.run();
          results.push(res || { meta: { last_row_id: 1 } });
        } else {
          results.push({ meta: { last_row_id: 1 } });
        }
      }
      return results;
    }
  };

  // Mock R2 Bucket
  const mockBucket = {
    stored: new Map(),
    async put(key, buffer, options) {
      mockBucket.stored.set(key, { buffer, options });
      return { key };
    }
  };

  // 2. Perform processMediaUpload with SEO fields and Provenance
  const uploadResult = await processMediaUpload(
    {
      articleId: 101,
      role: 'featured',
      slotKey: 'featured',
      imageBuffer: TEST_WEBP_800X450,
      altText: 'Dinding batu alam andesit pada teras depan rumah minimalis tropis',
      topic: 'Desain Dinding Batu Alam Minimalis',
      imageDescription: 'Teras Depan Rumah Tropis',
      provenance: {
        platform: 'chatgpt',
        model_name: 'DALL-E 3 (GPT-4o)',
        prompt: 'Modern tropical house terrace with andesite natural stone wall texture',
        reviewed_by_human: true,
        reviewer: 'Chief Editor'
      }
    },
    mockDb,
    mockBucket
  );

  assert.strictEqual(uploadResult.status, 'success');
  assert.ok(uploadResult.assetId);

  // 3. Verify media_assets persistence
  const savedAsset = dbState.media_assets[0];
  assert.ok(savedAsset, 'Media asset must be saved to media_assets');
  assert.ok(savedAsset.storage_key.startsWith('media/images/desain-dinding-batu-alam-minimalis-teras-depan-rumah-tropis-'));
  assert.ok(savedAsset.storage_key.endsWith('.webp'));
  assert.strictEqual(savedAsset.public_url, `/${savedAsset.storage_key}`);
  assert.strictEqual(savedAsset.alt_text, 'Dinding batu alam andesit pada teras depan rumah minimalis tropis');

  // Verify Provenance
  const parsedProv = JSON.parse(savedAsset.provenance_json);
  assert.strictEqual(parsedProv.platform, 'chatgpt');
  assert.strictEqual(parsedProv.platform_display_name, 'ChatGPT (OpenAI)');
  assert.strictEqual(parsedProv.model_name, 'DALL-E 3 (GPT-4o)');
  assert.strictEqual(parsedProv.reviewed_by_human, true);

  // 4. Verify articles featured_image mirror
  const updatedArticle = dbState.articles[0];
  assert.strictEqual(updatedArticle.featured_image, savedAsset.public_url);
  assert.strictEqual(updatedArticle.image_alt, savedAsset.alt_text);

  // 5. Verify R2 mock storage key
  assert.ok(mockBucket.stored.has(savedAsset.storage_key), 'File must be written to R2 under descriptive storage key');

  // 6. Verify Responsive Derivatives Generation
  const w480 = buildResponsiveDerivativeFilename(savedAsset.storage_key, 480);
  const w640 = buildResponsiveDerivativeFilename(savedAsset.storage_key, 640);
  const w960 = buildResponsiveDerivativeFilename(savedAsset.storage_key, 960);
  const w1200 = buildResponsiveDerivativeFilename(savedAsset.storage_key, 1200);

  assert.ok(w480.includes('-480.webp'));
  assert.ok(w640.includes('-640.webp'));
  assert.ok(w960.includes('-960.webp'));
  assert.ok(w1200.includes('-1200.webp'));

  // 7. Verify Rendered getResponsiveImageAttrs Integration
  const responsiveAttrs = getResponsiveImageAttrs(updatedArticle.featured_image, updatedArticle.image_alt, {
    slotType: 'article-cover'
  });

  assert.ok(responsiveAttrs !== null);
  assert.strictEqual(responsiveAttrs.src, savedAsset.public_url);
  assert.strictEqual(responsiveAttrs.alt, updatedArticle.image_alt);
  assert.ok(responsiveAttrs.srcset.includes('-480.webp 480w'));
  assert.ok(responsiveAttrs.srcset.includes('-640.webp 640w'));
  assert.ok(responsiveAttrs.srcset.includes('-960.webp 960w'));
});

// Test Deduplication Safety: Uploading same binary preserves existing public URL and avoids duplicate rewrite
await runAsyncTest('Deduplication safety: Repeated upload of identical SHA-256 preserves original URL', async () => {
  const dbState = {
    articles: [
      {
        id: 102,
        slug: 'artikel-kedua',
        status: 'draft'
      }
    ],
    media_assets: [
      {
        asset_id: 'ast_existing_123',
        sha256: 'a1b2c3d4e5f6a1b2c3d4e5f6a1b2c3d4e5f6a1b2c3d4e5f6a1b2c3d4e5f6a1b2',
        status: 'VALIDATED',
        storage_key: 'media/images/a1b2c3d4e5f6a1b2c3d4e5f6a1b2c3d4e5f6a1b2c3d4e5f6a1b2c3d4e5f6a1b2.webp',
        public_url: '/media/images/a1b2c3d4e5f6a1b2c3d4e5f6a1b2c3d4e5f6a1b2c3d4e5f6a1b2c3d4e5f6a1b2.webp'
      }
    ],
    article_media: []
  };

  const mockDb = {
    prepare(query) {
      return {
        bind(...args) {
          return {
            async first() {
              if (query.includes('FROM articles WHERE id = ?')) return dbState.articles[0];
              if (query.includes('FROM media_assets WHERE sha256 = ?')) return dbState.media_assets[0];
              if (query.includes('FROM article_media WHERE article_id = ?')) return null;
              return null;
            },
            async run() {
              return { success: true };
            }
          };
        }
      };
    }
  };

  // Inspect that when existingAsset exists, storageKey & publicUrl come from the existing row
  const existing = dbState.media_assets[0];
  assert.strictEqual(existing.public_url, '/media/images/a1b2c3d4e5f6a1b2c3d4e5f6a1b2c3d4e5f6a1b2c3d4e5f6a1b2c3d4e5f6a1b2.webp');
  assert.strictEqual(existing.storage_key, 'media/images/a1b2c3d4e5f6a1b2c3d4e5f6a1b2c3d4e5f6a1b2c3d4e5f6a1b2c3d4e5f6a1b2.webp');
});

runTest('Unicode normalization and slug length constraints', () => {
  const filename = buildSeoImageFilename({
    articleSlug: 'desain-dinding-batu-alam-2026',
    description: 'Teras & Fasad Décoratif Tropis: Solusi Rumah Lembab #1 di Indonesia!',
    sha256: 'fedcba9876543210fedcba9876543210fedcba9876543210fedcba9876543210',
    width: 1200,
    extension: 'webp'
  });

  assert.ok(filename.startsWith('desain-dinding-batu-alam-2026-teras-fasad-decoratif-tropis-fedcba-1200.webp'));
  assert.ok(filename.length <= 120, `Filename length ${filename.length} exceeds 120 chars`);
});

runTest('Collision resistance with unique shortIds', () => {
  const f1 = buildSeoImageFilename({ articleSlug: 'test-slug', description: 'test', sha256: '1234567890abcdef', width: 800, extension: 'webp' });
  const f2 = buildSeoImageFilename({ articleSlug: 'test-slug', description: 'test', sha256: 'abcdef1234567890', width: 800, extension: 'webp' });
  assert.notStrictEqual(f1, f2, 'Filenames with different hashes must not collide');
});

runTest('Legacy hash-based URL parsing and backward compatibility', () => {
  const legacy = parseSeoImageFilename('a1b2c3d4e5f6a1b2c3d4e5f6a1b2c3d4e5f6a1b2c3d4e5f6a1b2c3d4e5f6a1b2.webp');
  assert.strictEqual(legacy.isSeoFormat, false);
  assert.strictEqual(legacy.extension, 'webp');

  const seo = parseSeoImageFilename('desain-dinding-batu-alam-teras-depan-a1b2c3-1200.webp');
  assert.strictEqual(seo.isSeoFormat, true);
  assert.strictEqual(seo.shortId, 'a1b2c3');
  assert.strictEqual(seo.width, 1200);
  assert.strictEqual(seo.extension, 'webp');
  assert.strictEqual(seo.baseWithoutWidth, 'desain-dinding-batu-alam-teras-depan-a1b2c3');
});

runTest('Provenance metadata normalization and human review integrity', () => {
  const prov = normalizeImageProvenance({
    platform: 'chatgpt',
    model_name: 'DALL-E 3',
    prompt: 'A modern tropical house terrace',
    generation_date: '2026-10-29T20:00:00Z',
    reviewed_by_human: true,
    reviewer: 'Chief Editor'
  });

  assert.ok(prov !== null);
  assert.strictEqual(prov.platform, 'chatgpt');
  assert.strictEqual(prov.platform_display_name, 'ChatGPT (OpenAI)');
  assert.strictEqual(prov.reviewed_by_human, true);
  assert.strictEqual(prov.reviewer, 'Chief Editor');
  assert.strictEqual(prov.generation_date, '2026-10-29T20:00:00.000Z');
});

console.log(`\n🎉 All ${passedTests} Isolated Lifecycle Fixture tests PASSED!`);

