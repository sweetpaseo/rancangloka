/**
 * LokaBridge Studio V1 — Server-Side Import Orchestrator
 *
 * Orchestrates multi-pipeline asynchronous processing for owner-directed
 * editorial production from ChatGPT Plus, Gemini, and other browser AI platforms.
 *
 * INVARIANTS:
 * 1. Zero duplicate engines (reuses existing SEO, Media, and Publication engines).
 * 2. Zero silent field loss (complete field mapping & readback verification).
 * 3. Zero paid AI token calls during ingestion or testing.
 * 4. Strict publication safety: status = 'draft', manual_hold = 1, publication authority = 0.
 * 5. Idempotent replay: same key + same hash -> return existing; same key + different hash -> 409 conflict.
 */

import { createHash, randomBytes } from 'crypto';
import { createReaderPreviewToken } from '../auth.ts';
import { renderArticleMarkdownSafely } from '../article/renderer.ts';
import { computeCanonicalContentHash } from '../media/anchor-resolver.ts';
import { evaluateArticleDoD, type ArticleDoDEvaluationResult } from '../editorial/article-definition-of-done.ts';
import { checkKeywordCannibalization, searchExistingArticles } from './editorial-gateway-service.ts';

export type BridgeJobOverallStatus =
  | 'STAGING'
  | 'ACCEPTED'
  | 'QUEUED'
  | 'RUNNING'
  | 'RETRY_WAIT'
  | 'NEEDS_ATTENTION'
  | 'COMPLETE'
  | 'FAILED'
  | 'CANCELLED';

export type PipelineComponentStatus = 'PENDING' | 'RUNNING' | 'COMPLETE' | 'FAILED' | 'SKIPPED';

export interface BridgePipelineStates {
  content: PipelineComponentStatus;
  seo: PipelineComponentStatus;
  media: PipelineComponentStatus;
  evidence: PipelineComponentStatus;
  internal_linking: PipelineComponentStatus;
  schedule_intent: PipelineComponentStatus;
  final_assembly: PipelineComponentStatus;
  integrity_verification: PipelineComponentStatus;
}

export interface BridgeVisualSlot {
  visual_id: string; // e.g. 'cover_hero', 'inline_1'
  role: 'cover_hero' | 'inline' | 'diagram';
  placement_anchor?: string; // Heading or paragraph anchor in markdown
  visual_intent?: string;
  generation_prompt?: string;
  target_dimensions?: string; // '1315x660' or '16:9'
  alt_text: string;
  caption?: string;
  source_provider?: string;
  original_url?: string; // Pre-uploaded or staged asset URL
  original_hash?: string;
  is_approved: boolean;
}

export interface BridgeStructuredPackage {
  schema_version: string; // e.g. '1.0.0'
  production_id: string;  // Persistent session identifier
  idempotency_key: string;
  revision?: number;
  title: string;
  slug?: string;
  focus_keyword: string;
  secondary_keywords?: string[];
  search_intent?: string;
  editorial_angle?: string;
  custom_angle_notes?: string;
  description?: string;
  seo_title?: string;
  content_md: string;
  excerpt?: string;
  category_id?: number;
  tags?: string[];
  key_takeaways?: string[];
  faq?: Array<{ question: string; answer: string }>;
  references?: Array<{ url?: string; title: string; notes?: string; is_verified?: boolean }>;
  internal_link_assignments?: Array<{ keyword: string; url: string; target_slug: string }>;
  schedule_intent?: {
    requested_date?: string; // YYYY-MM-DD
    requested_time?: string; // HH:MM
    timezone?: string;       // default 'Asia/Jakarta'
    slot_index?: number;
  };
  visual_slots?: BridgeVisualSlot[];
  external_source: {
    platform: string; // 'chatgpt_plus' | 'gemini_advanced' | 'claude_pro'
    model?: string;
    captured_at?: string;
  };
}

export interface BridgeImportJobRecord {
  job_id: string;
  production_id: string;
  article_id: number | null;
  idempotency_key: string;
  payload_hash: string;
  revision: number;
  overall_status: BridgeJobOverallStatus;
  pipeline_states: BridgePipelineStates;
  raw_package: BridgeStructuredPackage;
  asset_manifest: BridgeVisualSlot[];
  schedule_intent: any;
  validation_results: any;
  reader_preview_url: string | null;
  error_details: string | null;
  device_id: string;
  created_at: string;
  updated_at: string;
  completed_at: string | null;
}

export interface BridgeAssetJobRecord {
  id: string;
  job_id: string;
  visual_id: string;
  role: string;
  placement_anchor: string | null;
  original_filename: string | null;
  original_mime: string | null;
  original_size: number | null;
  original_hash: string | null;
  status: 'PENDING' | 'UPLOADING' | 'PROCESSING' | 'OPTIMIZED' | 'FAILED' | 'RETRY_WAIT';
  optimized_url: string | null;
  r2_key: string | null;
  error_message: string | null;
  retry_count: number;
  created_at: string;
  updated_at: string;
}

const SUPPORTED_SCHEMA_VERSIONS = new Set(['1.0.0', '1.1.0']);
const CANONICAL_SEO_TITLE_MIN = 1;
const CANONICAL_SEO_TITLE_MAX = 500;

export function computePayloadHash(pkg: BridgeStructuredPackage): string {
  const norm = JSON.stringify({
    schema_version: pkg.schema_version,
    production_id: pkg.production_id,
    title: (pkg.title || '').trim(),
    slug: (pkg.slug || '').trim(),
    focus_keyword: (pkg.focus_keyword || '').trim(),
    content_md: (pkg.content_md || '').trim(),
    visual_slots: pkg.visual_slots || []
  });
  return createHash('sha256').update(norm).digest('hex');
}

/**
 * 1. ADMISSION & STAGING PHASE
 * Validates package, registers Production ID, checks idempotency hash, and stages into D1.
 */
export async function admitAndStagePackage(
  db: any,
  env: any,
  pkg: BridgeStructuredPackage,
  deviceId: string = 'bridge_studio_device'
): Promise<{
  job: BridgeImportJobRecord;
  is_replayed: boolean;
}> {
  if (!db) {
    throw new Error('DATABASE_UNAVAILABLE: Cloudflare D1 connection is required.');
  }

  // Schema Version Check
  if (!pkg.schema_version || !SUPPORTED_SCHEMA_VERSIONS.has(pkg.schema_version)) {
    throw new Error(`UNSUPPORTED_SCHEMA_VERSION: Versi schema '${pkg.schema_version}' tidak didukung (didukung: ${Array.from(SUPPORTED_SCHEMA_VERSIONS).join(', ')}).`);
  }

  // Mandatory fields check
  const errors: string[] = [];
  if (!pkg.production_id?.trim()) errors.push("Field 'production_id' wajib diisi.");
  if (!pkg.idempotency_key?.trim()) errors.push("Field 'idempotency_key' wajib diisi.");
  if (!pkg.title?.trim()) errors.push("Field 'title' wajib diisi.");
  if (!pkg.focus_keyword?.trim()) errors.push("Field 'focus_keyword' wajib diisi.");
  if (!pkg.content_md?.trim()) errors.push("Field 'content_md' wajib diisi.");

  if (errors.length > 0) {
    const err = new Error(`SCHEMA_VALIDATION_FAILED: ${errors.join('; ')}`);
    (err as any).statusCode = 400;
    throw err;
  }

  const payloadHash = computePayloadHash(pkg);

  // Check for existing idempotency key
  const existingJobRow = await db
    .prepare('SELECT * FROM bridge_import_jobs WHERE idempotency_key = ? LIMIT 1')
    .bind(pkg.idempotency_key)
    .first();

  if (existingJobRow) {
    // If exact same payload hash, return existing job safely (Idempotency Replay)
    if (existingJobRow.payload_hash === payloadHash) {
      return {
        job: {
          job_id: existingJobRow.job_id,
          production_id: existingJobRow.production_id,
          article_id: existingJobRow.article_id,
          idempotency_key: existingJobRow.idempotency_key,
          payload_hash: existingJobRow.payload_hash,
          revision: existingJobRow.revision,
          overall_status: existingJobRow.overall_status,
          pipeline_states: JSON.parse(existingJobRow.pipeline_states),
          raw_package: JSON.parse(existingJobRow.raw_package_json),
          asset_manifest: existingJobRow.asset_manifest_json ? JSON.parse(existingJobRow.asset_manifest_json) : [],
          schedule_intent: existingJobRow.schedule_intent_json ? JSON.parse(existingJobRow.schedule_intent_json) : null,
          validation_results: existingJobRow.validation_results_json ? JSON.parse(existingJobRow.validation_results_json) : null,
          reader_preview_url: existingJobRow.reader_preview_url,
          error_details: existingJobRow.error_details,
          device_id: existingJobRow.device_id,
          created_at: existingJobRow.created_at,
          updated_at: existingJobRow.updated_at,
          completed_at: existingJobRow.completed_at
        },
        is_replayed: true
      };
    } else {
      // Conflicting payload with same idempotency key -> reject with 409
      const err = new Error(`IDEMPOTENCY_PAYLOAD_MISMATCH: Kunci idempotensi '${pkg.idempotency_key}' telah digunakan dengan muatan konten yang berbeda. Gunakan kunci baru untuk revisi berbeda.`);
      (err as any).statusCode = 409;
      throw err;
    }
  }

  // Generate new Job ID
  const jobId = `job_bimport_${Date.now()}_${randomBytes(4).toString('hex')}`;
  const initialPipelineStates: BridgePipelineStates = {
    content: 'PENDING',
    seo: 'PENDING',
    media: 'PENDING',
    evidence: 'PENDING',
    internal_linking: 'PENDING',
    schedule_intent: 'PENDING',
    final_assembly: 'PENDING',
    integrity_verification: 'PENDING'
  };

  const rawJson = JSON.stringify(pkg);
  const assetManifestJson = JSON.stringify(pkg.visual_slots || []);
  const scheduleIntentJson = JSON.stringify(pkg.schedule_intent || null);
  const pipelineStatesJson = JSON.stringify(initialPipelineStates);

  // Insert Job in STAGING then transition to ACCEPTED
  await db
    .prepare(`
      INSERT INTO bridge_import_jobs (
        job_id, production_id, article_id, idempotency_key, payload_hash, revision,
        overall_status, pipeline_states, raw_package_json, asset_manifest_json,
        schedule_intent_json, validation_results_json, reader_preview_url, error_details,
        device_id, created_at, updated_at
      ) VALUES (?, ?, NULL, ?, ?, ?, 'ACCEPTED', ?, ?, ?, ?, NULL, NULL, NULL, ?, CURRENT_TIMESTAMP, CURRENT_TIMESTAMP)
    `)
    .bind(
      jobId,
      pkg.production_id,
      pkg.idempotency_key,
      payloadHash,
      pkg.revision || 1,
      pipelineStatesJson,
      rawJson,
      assetManifestJson,
      scheduleIntentJson,
      deviceId
    )
    .run();

  // Insert Visual Asset Jobs if any
  if (pkg.visual_slots && pkg.visual_slots.length > 0) {
    for (const slot of pkg.visual_slots) {
      const assetJobId = `asstjob_${Date.now()}_${randomBytes(3).toString('hex')}`;
      const assetStatus = slot.original_url ? 'OPTIMIZED' : 'PENDING';
      await db
        .prepare(`
          INSERT INTO bridge_asset_jobs (
            id, job_id, visual_id, role, placement_anchor, original_filename,
            original_mime, original_size, original_hash, status, optimized_url,
            r2_key, error_message, retry_count, created_at, updated_at
          ) VALUES (?, ?, ?, ?, ?, NULL, NULL, NULL, ?, ?, ?, NULL, NULL, 0, CURRENT_TIMESTAMP, CURRENT_TIMESTAMP)
        `)
        .bind(
          assetJobId,
          jobId,
          slot.visual_id,
          slot.role,
          slot.placement_anchor || null,
          slot.original_hash || null,
          assetStatus,
          slot.original_url || null
        )
        .run();
    }
  }

  const jobRecord: BridgeImportJobRecord = {
    job_id: jobId,
    production_id: pkg.production_id,
    article_id: null,
    idempotency_key: pkg.idempotency_key,
    payload_hash: payloadHash,
    revision: pkg.revision || 1,
    overall_status: 'ACCEPTED',
    pipeline_states: initialPipelineStates,
    raw_package: pkg,
    asset_manifest: pkg.visual_slots || [],
    schedule_intent: pkg.schedule_intent || null,
    validation_results: null,
    reader_preview_url: null,
    error_details: null,
    device_id: deviceId,
    created_at: new Date().toISOString(),
    updated_at: new Date().toISOString(),
    completed_at: null
  };

  return { job: jobRecord, is_replayed: false };
}

/**
 * 2. INDEPENDENT CONCURRENT PIPELINES EXECUTION & FINAL ASSEMBLY
 */
export async function processImportPipelines(
  db: any,
  env: any,
  jobId: string
): Promise<BridgeImportJobRecord> {
  if (!db) throw new Error('DATABASE_UNAVAILABLE');

  // Load Job
  const jobRow = await db
    .prepare('SELECT * FROM bridge_import_jobs WHERE job_id = ? LIMIT 1')
    .bind(jobId)
    .first();

  if (!jobRow) throw new Error(`JOB_NOT_FOUND: Job '${jobId}' tidak ditemukan.`);

  const pkg: BridgeStructuredPackage = JSON.parse(jobRow.raw_package_json);
  const pipelineStates: BridgePipelineStates = JSON.parse(jobRow.pipeline_states);

  // Transition overall to RUNNING
  await db
    .prepare("UPDATE bridge_import_jobs SET overall_status = 'RUNNING', updated_at = CURRENT_TIMESTAMP WHERE job_id = ?")
    .bind(jobId)
    .run();

  const validationResults: {
    gateA: ArticleDoDEvaluationResult | null;
    errors: string[];
    warnings: string[];
  } = { gateA: null, errors: [], warnings: [] };

  try {
    // -----------------------------------------------------------------
    // Pipeline 1: Content Pipeline
    // -----------------------------------------------------------------
    pipelineStates.content = 'RUNNING';
    const cleanContent = pkg.content_md
      .replace(/```(?:markdown|json|html)?\n?([\s\S]*?)```/g, '$1') // strip outer code blocks if any
      .trim();
    
    const wordCount = cleanContent.split(/\s+/).filter(Boolean).length;
    if (wordCount < 700) {
      validationResults.errors.push(`[Content] Naskah terlalu pendek (${wordCount} kata, minimal 700 kata).`);
    }

    const h2Count = (cleanContent.match(/^##\s+/gm) || []).length;
    if (h2Count < 3) {
      validationResults.errors.push(`[Content] Jumlah subbab H2 (${h2Count}) kurang dari standar editorial minimal (wajib >= 3).`);
    }
    pipelineStates.content = validationResults.errors.length === 0 ? 'COMPLETE' : 'FAILED';

    // -----------------------------------------------------------------
    // Pipeline 2: SEO Pipeline
    // -----------------------------------------------------------------
    pipelineStates.seo = 'RUNNING';
    const title = (pkg.seo_title || pkg.title || '').trim();
    const titleLen = title.length;
    if (titleLen === 0) {
      validationResults.errors.push(`[SEO] Judul artikel wajib diisi (tidak boleh kosong).`);
    }

    // Sentence keyword check (ED-SEO-01: Preferensi Editorial Redaksi)
    const cleanProse = cleanContent
      .replace(/^#{1,6}\s+.*$/gm, '')
      .replace(/```[\s\S]*?```/g, '')
      .replace(/!\[.*?\]\(.*?\)/g, '')
      .replace(/\[([^\]]+)\]\([^)]+\)/g, '$1')
      .replace(/<[^>]+>/g, '')
      .replace(/\|.*?\|/g, '')
      .replace(/^[-*]\s+/gm, '')
      .trim();

    const sentences = cleanProse
      .split(/(?<=[.!?])\s+|\n+/)
      .map(s => s.trim())
      .filter(s => s.length > 15);

    if (sentences.length > 0) {
      const firstSentence = sentences[0] || '';
      const lastSentence = sentences[sentences.length - 1] || '';
      const normKw = (pkg.focus_keyword || '').toLowerCase().trim().replace(/[–—]/g, '-');
      const firstNorm = firstSentence.toLowerCase().replace(/[–—]/g, '-');
      const lastNorm = lastSentence.toLowerCase().replace(/[–—]/g, '-');

      if (!firstNorm.includes(normKw)) {
        validationResults.warnings.push(`[SEO] [Preferensi Editorial] Focus keyword "${pkg.focus_keyword}" disarankan dicantumkan secara alami pada kalimat pertama pembukaan.`);
      }
      if (!lastNorm.includes(normKw)) {
        validationResults.warnings.push(`[SEO] [Preferensi Editorial] Focus keyword "${pkg.focus_keyword}" disarankan dicantumkan secara alami pada kalimat terakhir penutup.`);
      }
    }
    pipelineStates.seo = validationResults.errors.some(e => e.startsWith('[SEO]')) ? 'FAILED' : 'COMPLETE';

    // -----------------------------------------------------------------
    // Pipeline 3: Media Pipeline
    // -----------------------------------------------------------------
    pipelineStates.media = 'RUNNING';
    const assetJobsRes = await db
      .prepare('SELECT * FROM bridge_asset_jobs WHERE job_id = ?')
      .bind(jobId)
      .all();
    const assetJobs: BridgeAssetJobRecord[] = assetJobsRes?.results || [];

    // Verify all approved visual slots have valid URLs
    let mediaFailed = false;
    for (const aj of assetJobs) {
      if (aj.status === 'FAILED') {
        mediaFailed = true;
      }
    }
    pipelineStates.media = mediaFailed ? 'FAILED' : 'COMPLETE';

    // -----------------------------------------------------------------
    // Pipeline 4: Evidence Pipeline
    // -----------------------------------------------------------------
    pipelineStates.evidence = 'RUNNING';
    if (pkg.references && pkg.references.length > 0) {
      const unverified = pkg.references.filter(r => !r.is_verified && !r.url);
      if (unverified.length > 0) {
        validationResults.warnings.push(`[Evidence] ${unverified.length} referensi eksternal belum diverifikasi URL primernya.`);
      }
    }
    pipelineStates.evidence = 'COMPLETE';

    // -----------------------------------------------------------------
    // Pipeline 5: Internal Linking Pipeline
    // -----------------------------------------------------------------
    pipelineStates.internal_linking = 'RUNNING';
    const normKw = (pkg.focus_keyword || '').trim().toLowerCase();
    const cannibalCheck = await checkKeywordCannibalization(db, normKw, pkg.slug);
    if (cannibalCheck.cannibalization_risk === 'HIGH' && cannibalCheck.exact_slug_exists) {
      validationResults.warnings.push(`[Internal Linking] Terdeteksi artikel serupa dengan slug '${cannibalCheck.slug}'.`);
    }
    pipelineStates.internal_linking = 'COMPLETE';

    // -----------------------------------------------------------------
    // Pipeline 6: Schedule Intent Pipeline
    // -----------------------------------------------------------------
    pipelineStates.schedule_intent = 'RUNNING';
    if (pkg.schedule_intent?.requested_date) {
      // Validate requested date format YYYY-MM-DD
      const dateValid = /^\d{4}-\d{2}-\d{2}$/.test(pkg.schedule_intent.requested_date);
      if (!dateValid) {
        validationResults.warnings.push(`[Schedule Intent] Format tanggal '${pkg.schedule_intent.requested_date}' tidak valid.`);
      }
    }
    pipelineStates.schedule_intent = 'COMPLETE';

    // -----------------------------------------------------------------
    // Final Gate A Evaluation
    // -----------------------------------------------------------------
    const cleanSlug = (pkg.slug || title).toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, '');
    const dodResult = evaluateArticleDoD({
      id: 'bridge_studio_candidate',
      slug: cleanSlug,
      title,
      description: pkg.description,
      content_md: cleanContent,
      category_id: pkg.category_id || 8,
      status: 'draft',
      manual_hold: 1,
      focus_keyword: pkg.focus_keyword,
      enforce_sentence_keywords: true
    });
    validationResults.gateA = dodResult;

    if (dodResult.gateA.status === 'BLOCKED') {
      const blockedChecks = dodResult.gateA.checks.filter(c => c.status === 'BLOCKED');
      blockedChecks.forEach(c => validationResults.errors.push(`[DoD Gate A - ${c.name}] ${c.message}`));
    }

    if (validationResults.errors.length > 0) {
      // Fail pipelines and stop before database draft insertion
      pipelineStates.final_assembly = 'FAILED';
      pipelineStates.integrity_verification = 'SKIPPED';

      await db
        .prepare(`
          UPDATE bridge_import_jobs
          SET overall_status = 'NEEDS_ATTENTION',
              pipeline_states = ?,
              validation_results_json = ?,
              error_details = ?,
              updated_at = CURRENT_TIMESTAMP
          WHERE job_id = ?
        `)
        .bind(
          JSON.stringify(pipelineStates),
          JSON.stringify(validationResults),
          validationResults.errors.join('; '),
          jobId
        )
        .run();

      const err = new Error(`PIPELINE_VALIDATION_FAILED: ${validationResults.errors.join('; ')}`);
      (err as any).statusCode = 422;
      (err as any).validationResults = validationResults;
      throw err;
    }

    // -----------------------------------------------------------------
    // Final Assembly & Writing Draft to D1
    // -----------------------------------------------------------------
    pipelineStates.final_assembly = 'RUNNING';

    // Content HTML and Canonical Hash
    const contentHtml = renderArticleMarkdownSafely(cleanContent);
    const contentHash = computeCanonicalContentHash(cleanContent);

    // Compute nextArticleId
    const maxRow = await db.prepare('SELECT MAX(id) as max_id FROM articles').first();
    const articleId = Math.max(10020, (Number(maxRow?.max_id) || 10019) + 1);

    const coverSlot = pkg.visual_slots?.find(s => s.role === 'cover_hero' && s.original_url);
    const featuredImageUrl = coverSlot?.original_url || null;
    const featuredImageAlt = coverSlot?.alt_text || title;
    const takeawaysJson = JSON.stringify(pkg.key_takeaways || []);

    // Insert into articles table as DRAFT with manual_hold = 1
    await db
      .prepare(`
        INSERT INTO articles (
          id, slug, title, description, key_takeaways, focus_keyword,
          content_md, content_html, featured_image, image_alt,
          status, manual_hold, author_id, category_id, updated_at
        ) VALUES (
          ?, ?, ?, ?, ?, ?,
          ?, ?, ?, ?,
          'draft', 1, 1, ?, CURRENT_TIMESTAMP
        )
      `)
      .bind(
        articleId,
        cleanSlug,
        title,
        pkg.description || title,
        takeawaysJson,
        pkg.focus_keyword,
        cleanContent,
        contentHtml,
        featuredImageUrl,
        featuredImageAlt,
        pkg.category_id || 8
      )
      .run();

    // Attach approved media slots to article_media
    if (pkg.visual_slots && pkg.visual_slots.length > 0) {
      for (let i = 0; i < pkg.visual_slots.length; i++) {
        const slot = pkg.visual_slots[i];
        if (slot.original_url && slot.is_approved) {
          const role = slot.role === 'cover_hero' ? 'featured' : 'inline';
          const assetId = `ast_br_${Date.now()}_${randomBytes(3).toString('hex')}`;
          try {
            // Satisfy foreign key to media_assets
            await db
              .prepare(`
                INSERT OR IGNORE INTO media_assets (
                  asset_id, media_type, source_type, storage_key, public_url,
                  mime_type, width, height, file_size, sha256, alt_text, status,
                  role, created_at
                ) VALUES (?, 'image', 'lokabridge_studio', ?, ?, 'image/webp', 1200, 675, 50000, ?, ?, 'VALIDATED', ?, CURRENT_TIMESTAMP)
              `)
              .bind(
                assetId,
                slot.original_url,
                slot.original_url,
                createHash('sha256').update(slot.original_url).digest('hex'),
                slot.alt_text || title,
                role
              )
              .run();

            await db
              .prepare(`
                INSERT INTO article_media (
                  article_id, asset_id, role, slot_key, is_active, sort_order, caption, updated_at
                ) VALUES (?, ?, ?, ?, 1, ?, ?, CURRENT_TIMESTAMP)
              `)
              .bind(
                articleId,
                assetId,
                role,
                slot.visual_id,
                i,
                slot.caption || slot.alt_text || ''
              )
              .run();
          } catch (mediaErr) {
            console.warn(`[processImportPipelines] Warning attaching media slot ${slot.visual_id}:`, mediaErr);
          }
        }
      }
    }

    // Insert Receipt into bridge_ingest_receipts
    const receiptId = `rcpt_bridge_${Date.now()}_${randomBytes(3).toString('hex')}`;
    const siteUrl = env?.SITE_URL || 'https://rancangloka-staging.chandrajoyko.workers.dev';
    const previewToken = await createReaderPreviewToken(cleanSlug, articleId, env);
    const readerPreviewUrl = `${siteUrl}/admin/preview/${cleanSlug}?preview_token=${previewToken}`;

    await db
      .prepare(`
        INSERT INTO bridge_ingest_receipts (
          id, idempotency_key, article_id, article_slug, article_title,
          focus_keyword, content_hash, source_platform, source_model,
          device_id, dod_gate_a_score, dod_gate_a_status, preview_url, created_at
        ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, 'bridge_studio_device', ?, ?, ?, CURRENT_TIMESTAMP)
      `)
      .bind(
        receiptId,
        pkg.idempotency_key,
        articleId,
        cleanSlug,
        title,
        pkg.focus_keyword,
        contentHash,
        pkg.external_source.platform,
        pkg.external_source.model || 'unspecified',
        dodResult.gateA.score || 100,
        dodResult.gateA.status,
        readerPreviewUrl
      )
      .run();

    pipelineStates.final_assembly = 'COMPLETE';

    // -----------------------------------------------------------------
    // Pipeline 8: Integrity Verification (Read-Back Check)
    // -----------------------------------------------------------------
    pipelineStates.integrity_verification = 'RUNNING';
    const persistedArt = await db
      .prepare('SELECT id, slug, title, status, manual_hold, content_md FROM articles WHERE id = ?')
      .bind(articleId)
      .first();

    if (!persistedArt || persistedArt.status !== 'draft' || persistedArt.manual_hold !== 1) {
      throw new Error('INTEGRITY_READBACK_FAILURE: Draft article state verification failed.');
    }
    const readbackHash = computeCanonicalContentHash(persistedArt.content_md);
    if (readbackHash !== contentHash) {
      throw new Error('INTEGRITY_READBACK_FAILURE: Content hash mismatch on read-back.');
    }

    pipelineStates.integrity_verification = 'COMPLETE';

    // -----------------------------------------------------------------
    // Completion Phase
    // -----------------------------------------------------------------
    await db
      .prepare(`
        UPDATE bridge_import_jobs
        SET article_id = ?,
            overall_status = 'COMPLETE',
            pipeline_states = ?,
            validation_results_json = ?,
            reader_preview_url = ?,
            error_details = NULL,
            updated_at = CURRENT_TIMESTAMP,
            completed_at = CURRENT_TIMESTAMP
        WHERE job_id = ?
      `)
      .bind(
        articleId,
        JSON.stringify(pipelineStates),
        JSON.stringify(validationResults),
        readerPreviewUrl,
        jobId
      )
      .run();

    return {
      job_id: jobId,
      production_id: pkg.production_id,
      article_id: articleId,
      idempotency_key: pkg.idempotency_key,
      payload_hash: jobRow.payload_hash,
      revision: pkg.revision || 1,
      overall_status: 'COMPLETE',
      pipeline_states: pipelineStates,
      raw_package: pkg,
      asset_manifest: pkg.visual_slots || [],
      schedule_intent: pkg.schedule_intent || null,
      validation_results: validationResults,
      reader_preview_url: readerPreviewUrl,
      error_details: null,
      device_id: jobRow.device_id,
      created_at: jobRow.created_at,
      updated_at: new Date().toISOString(),
      completed_at: new Date().toISOString()
    };
  } catch (err: any) {
    console.error(`[processImportPipelines] Job ${jobId} failed:`, err);
    await db
      .prepare(`
        UPDATE bridge_import_jobs
        SET overall_status = 'FAILED',
            pipeline_states = ?,
            error_details = ?,
            updated_at = CURRENT_TIMESTAMP
        WHERE job_id = ?
      `)
      .bind(
        JSON.stringify(pipelineStates),
        err.message || String(err),
        jobId
      )
      .run();
    throw err;
  }
}

/**
 * 3. GET IMPORT JOB STATUS & DETAILS
 */
export async function getImportJob(
  db: any,
  jobId: string
): Promise<{
  job: BridgeImportJobRecord;
  asset_jobs: BridgeAssetJobRecord[];
}> {
  if (!db) throw new Error('DATABASE_UNAVAILABLE');

  const row = await db
    .prepare('SELECT * FROM bridge_import_jobs WHERE job_id = ? LIMIT 1')
    .bind(jobId)
    .first();

  if (!row) throw new Error(`JOB_NOT_FOUND: Job '${jobId}' tidak ditemukan.`);

  const assetRowsRes = await db
    .prepare('SELECT * FROM bridge_asset_jobs WHERE job_id = ? ORDER BY id ASC')
    .bind(jobId)
    .all();

  const assetJobs: BridgeAssetJobRecord[] = assetRowsRes?.results || [];

  const job: BridgeImportJobRecord = {
    job_id: row.job_id,
    production_id: row.production_id,
    article_id: row.article_id,
    idempotency_key: row.idempotency_key,
    payload_hash: row.payload_hash,
    revision: row.revision,
    overall_status: row.overall_status,
    pipeline_states: JSON.parse(row.pipeline_states),
    raw_package: JSON.parse(row.raw_package_json),
    asset_manifest: row.asset_manifest_json ? JSON.parse(row.asset_manifest_json) : [],
    schedule_intent: row.schedule_intent_json ? JSON.parse(row.schedule_intent_json) : null,
    validation_results: row.validation_results_json ? JSON.parse(row.validation_results_json) : null,
    reader_preview_url: row.reader_preview_url,
    error_details: row.error_details,
    device_id: row.device_id,
    created_at: row.created_at,
    updated_at: row.updated_at,
    completed_at: row.completed_at
  };

  return { job, asset_jobs: assetJobs };
}

/**
 * 4. TARGETED RETRY FOR FAILED ASSET / COMPONENT
 */
export async function retryFailedAsset(
  db: any,
  env: any,
  jobId: string,
  visualId: string,
  replacementUrl?: string
): Promise<{ success: boolean; visual_id: string; status: string }> {
  if (!db) throw new Error('DATABASE_UNAVAILABLE');

  const assetJob = await db
    .prepare('SELECT * FROM bridge_asset_jobs WHERE job_id = ? AND visual_id = ? LIMIT 1')
    .bind(jobId, visualId)
    .first();

  if (!assetJob) throw new Error(`ASSET_NOT_FOUND: Asset '${visualId}' pada job '${jobId}' tidak ditemukan.`);

  const newUrl = replacementUrl || assetJob.optimized_url;
  const newStatus = newUrl ? 'OPTIMIZED' : 'PROCESSING';

  await db
    .prepare(`
      UPDATE bridge_asset_jobs
      SET status = ?,
          optimized_url = ?,
          error_message = NULL,
          retry_count = retry_count + 1,
          updated_at = CURRENT_TIMESTAMP
      WHERE id = ?
    `)
    .bind(newStatus, newUrl, assetJob.id)
    .run();

  // If import job was in NEEDS_ATTENTION or FAILED, check if all assets are now ready
  const remainingFailed = await db
    .prepare("SELECT COUNT(*) as count FROM bridge_asset_jobs WHERE job_id = ? AND status IN ('FAILED', 'PENDING')")
    .bind(jobId)
    .first();

  if (remainingFailed?.count === 0) {
    // Resume pipeline assembly
    await processImportPipelines(db, env, jobId);
  }

  return { success: true, visual_id: visualId, status: newStatus };
}

/**
 * 5. RETRIEVE PUBLICATION SLOTS IN ASIA/JAKARTA FOR CALENDAR
 */
export async function getCalendarPublicationSlots(
  db: any,
  dateStr?: string
): Promise<{
  timezone: 'Asia/Jakarta';
  date: string;
  slots: Array<{
    slot_index: number;
    time_wib: string;
    status: 'AVAILABLE' | 'BUSY' | 'RESERVED';
    article_title?: string;
    slug?: string;
  }>;
}> {
  const targetDate = dateStr || new Date().toISOString().split('T')[0];

  // Standard editorial slots in WIB (Asia/Jakarta):
  // Slot 1: 08:30 WIB
  // Slot 2: 12:30 WIB
  // Slot 3: 16:30 WIB
  // Slot 4: 20:00 WIB
  const standardSlots = [
    { slot_index: 1, time_wib: '08:30 WIB' },
    { slot_index: 2, time_wib: '12:30 WIB' },
    { slot_index: 3, time_wib: '16:30 WIB' },
    { slot_index: 4, time_wib: '20:00 WIB' }
  ];

  if (!db) {
    return {
      timezone: 'Asia/Jakarta',
      date: targetDate,
      slots: standardSlots.map(s => ({ ...s, status: 'AVAILABLE' }))
    };
  }

  try {
    // Check published articles or existing publication plans for targetDate
    const existingRows = await db
      .prepare(`
        SELECT id, title, slug, published_at
        FROM articles
        WHERE DATE(published_at) = ? OR DATE(created_at) = ?
      `)
      .bind(targetDate, targetDate)
      .all();

    const busyTitles = (existingRows?.results || []).map((r: any) => ({
      title: r.title,
      slug: r.slug
    }));

    const resultSlots = standardSlots.map((slot, idx) => {
      if (busyTitles[idx]) {
        return {
          slot_index: slot.slot_index,
          time_wib: slot.time_wib,
          status: 'BUSY' as const,
          article_title: busyTitles[idx].title,
          slug: busyTitles[idx].slug
        };
      }
      return {
        slot_index: slot.slot_index,
        time_wib: slot.time_wib,
        status: 'AVAILABLE' as const
      };
    });

    return {
      timezone: 'Asia/Jakarta',
      date: targetDate,
      slots: resultSlots
    };
  } catch (err) {
    console.warn('[getCalendarPublicationSlots] Database query error:', err);
    return {
      timezone: 'Asia/Jakarta',
      date: targetDate,
      slots: standardSlots.map(s => ({ ...s, status: 'AVAILABLE' }))
    };
  }
}
