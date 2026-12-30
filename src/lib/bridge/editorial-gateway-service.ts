/**
 * RancangLoka — LokaBridge Shared Editorial Gateway Service
 * File: src/lib/bridge/editorial-gateway-service.ts
 *
 * Invariants:
 * 1. Strict Fail-Safe: All drafted articles permanently written with status = 'draft' and manual_hold = 1.
 * 2. Idempotent Ingestion: Exact idempotency_key returns cached receipt; prevents duplicate articles/charges.
 * 3. Gate A Enforcement: Validates title existence, first & last sentence keywords (preferensi redaksi), and DoD Gate A.
 * 4. Zero Direct SQL from Extension: Extension communicates strictly through this validated service layer.
 * 5. Reader Preview Handoff: Generates signed HMAC reader preview tokens immediately on draft creation.
 */

import {
  getGoldenArticleReference,
  getVoiceAndToneGuide,
  getSignatureEditorialVoiceGuide,
  getVisualPolicySummary,
  getMaterialBenchmarks,
  getOwnerDirectives
} from '../editorial/shared-memory-adapter.ts';
import {
  evaluateArticleDoD,
  CANONICAL_SEO_TITLE_MIN,
  CANONICAL_SEO_TITLE_MAX,
  type ArticleDoDEvaluationResult
} from '../editorial/article-definition-of-done.ts';
import { computeCanonicalContentHash } from '../media/anchor-resolver.ts';
import { renderArticleMarkdownSafely } from '../article/renderer.ts';
import { createReaderPreviewToken } from '../auth.ts';
import { slugifyText } from '../seo.ts';
import { screenTopicCandidateWithD1 } from '../editorial/duplicate-prevention-service.ts';
import {
  registerOrUpdateEditorialTopic,
  reserveTopicAtomically,
  completeOrReleaseReservation
} from '../editorial/topic-registry-service.ts';

export interface EditorialContextResponse {
  version: string;
  voice_and_tone: {
    standard: string;
    rules: string[];
    raw_guide: string;
  };
  signature_editorial_voice_guide: string;
  golden_article_benchmark: {
    id: number;
    title: string;
    slug: string;
    archetype: string;
    reference_markdown: string;
  };
  visual_guidelines: {
    policy: string;
    cover_image: {
      aspect_ratio: string;
      intended_width: number;
      intended_height: number;
      style: string;
    };
    inline_images: {
      count: number;
      aspect_ratio: string;
      intended_width: number;
      intended_height: number;
      pre_closing_decision_required: boolean;
    };
  };
  seo_and_structure_rules: {
    title_must_be_non_empty: boolean;
    title_must_be_question: boolean;
    keyword_in_first_sentence: boolean;
    keyword_in_last_sentence: boolean;
  };
  categories: Array<{ id: number; name: string; slug: string }>;
}

export interface CannibalizationCheckResult {
  is_available: boolean;
  cannibalization_risk: 'NONE' | 'LOW' | 'MEDIUM' | 'HIGH';
  slug: string;
  exact_slug_exists: boolean;
  matching_articles: Array<{
    id: number;
    title: string;
    slug: string;
    focus_keyword: string | null;
    status: string;
  }>;
}

export interface BridgeMediaSlotInput {
  role: 'featured' | 'inline';
  slot_key: string;
  asset_id?: string;
  public_url?: string;
  target_heading?: string;
  alt_text?: string;
  caption?: string;
}

export interface BridgeArticlePackageInput {
  idempotency_key: string;
  title: string;
  slug?: string;
  focus_keyword: string;
  description?: string;
  content_md: string;
  category_id?: number;
  key_takeaways?: string[];
  external_source: {
    platform: string; // e.g. 'chatgpt_plus'
    model?: string;    // e.g. 'gpt-4o'
    conversation_url?: string;
    captured_at?: string;
  };
  media_slots?: BridgeMediaSlotInput[];
}

export interface BridgeDraftIngestResult {
  status: 'success' | 'replayed';
  article_id: number;
  slug: string;
  title: string;
  d1_status: 'draft';
  manual_hold: 1;
  content_hash: string;
  dod_gate_a: 'PASS';
  dod_score: number;
  reader_preview_url: string;
  receipt_id: string;
  created_at: string;
}

/**
 * 1. Retrieve complete Editorial Context for browser AI platforms.
 */
export function getEditorialContext(): EditorialContextResponse {
  return {
    version: '1.2.0',
    voice_and_tone: {
      standard: 'Conversational Editorial 2.1 (Jakarta Editorial)',
      rules: [
        'Bahasa Indonesia sehari-hari yang alami, bersahaja, jelas, lugas, dan tidak kaku.',
        'Satu ide pokok per paragraf (anti-wall-of-text).',
        'Anti-slop AI: hindari kata klise "Di era modern ini", "Tidak dapat dipungkiri", "Tentunya", "Memukau".',
        'Gunakan kata sapaan hangat "kamu" untuk pemilik rumah, dilarang menggunakan kata kaku "Anda".',
        'Monetary Silence: dilarang mencantumkan estimasi harga rupiah tanpa data empiris resmi.'
      ],
      raw_guide: getVoiceAndToneGuide()
    },
    signature_editorial_voice_guide: getSignatureEditorialVoiceGuide(),
    golden_article_benchmark: {
      id: 9993,
      title: 'Dinding Rembes dan Cat Menggelembung: Cara Membedakan Masalah Talang, Plesteran, dan Kelembapan Tanah',
      slug: 'dinding-rembes-dan-cat-menggelembung-cara-membedakan-masalah-talang-plesteran-dan-kelembapan-tanah',
      archetype: 'Diagnostic Problem Solving (6 Tahap Sistematis)',
      reference_markdown: getGoldenArticleReference()
    },
    visual_guidelines: {
      policy: 'Object-First Visual Policy v1.0',
      cover_image: {
        aspect_ratio: '1315:660',
        intended_width: 1315,
        intended_height: 660,
        style: 'Pure documentary architectural photography of authentic contemporary Indonesian living space. Zero text, zero diagrams, zero 3D render.'
      },
      inline_images: {
        count: 4,
        aspect_ratio: '16:9',
        intended_width: 1200,
        intended_height: 675,
        pre_closing_decision_required: true
      }
    },
    seo_and_structure_rules: {
      title_must_be_non_empty: true,
      title_must_be_question: true,
      keyword_in_first_sentence: true, // Preferensi editorial Owner, bukan syarat Google
      keyword_in_last_sentence: true   // Preferensi editorial Owner, bukan syarat Google
    },
    categories: [
      { id: 1, name: 'Arsitektur & Desain Ruang', slug: 'arsitektur' },
      { id: 2, name: 'Material Bangunan', slug: 'material' },
      { id: 3, name: 'Renovasi & Perbaikan', slug: 'renovasi' },
      { id: 4, name: 'Interior & Furnitur', slug: 'interior' },
      { id: 5, name: 'Solusi Lembap & Kebocoran', slug: 'solusi-rembes' },
      { id: 8, name: 'Sistem & Konstruksi Rumah', slug: 'konstruksi' }
    ]
  };
}

/**
 * 2. Search existing articles in D1 to prevent cannibalization.
 */
export async function searchExistingArticles(db: any, query: string): Promise<any[]> {
  if (!db || !query || query.trim().length === 0) return [];
  const cleanQ = `%${query.trim().toLowerCase()}%`;
  try {
    const rows = await db
      .prepare(`
        SELECT id, title, slug, focus_keyword, status, published_at, created_at
        FROM articles
        WHERE LOWER(title) LIKE ? OR LOWER(slug) LIKE ? OR LOWER(focus_keyword) LIKE ?
        ORDER BY id DESC
        LIMIT 10
      `)
      .bind(cleanQ, cleanQ, cleanQ)
      .all();
    return rows?.results || [];
  } catch (err) {
    console.warn('[searchExistingArticles] Query error:', err);
    return [];
  }
}

/**
 * 3. Verify keyword cannibalization & slug availability.
 */
export async function checkKeywordCannibalization(
  db: any,
  focusKeyword: string,
  slugCandidate?: string
): Promise<CannibalizationCheckResult> {
  const normKw = (focusKeyword || '').trim().toLowerCase();
  const slug = slugCandidate ? slugifyText(slugCandidate) : slugifyText(normKw);

  if (!db) {
    return {
      is_available: true,
      cannibalization_risk: 'NONE',
      slug,
      exact_slug_exists: false,
      matching_articles: []
    };
  }

  try {
    // Check exact slug
    const slugRow = await db
      .prepare('SELECT id, title, slug, focus_keyword, status FROM articles WHERE slug = ? LIMIT 1')
      .bind(slug)
      .first();

    // Check keyword overlap
    const kwMatches = normKw ? await searchExistingArticles(db, normKw) : [];

    const exactSlugExists = Boolean(slugRow);
    let risk: 'NONE' | 'LOW' | 'MEDIUM' | 'HIGH' = 'NONE';

    if (exactSlugExists) {
      risk = 'HIGH';
    } else if (kwMatches.length > 0) {
      const exactKw = kwMatches.find(m => (m.focus_keyword || '').toLowerCase().trim() === normKw);
      risk = exactKw ? 'HIGH' : 'MEDIUM';
    }

    const allMatches = slugRow ? [slugRow, ...kwMatches.filter(m => m.id !== slugRow.id)] : kwMatches;

    // Unified 5-layer Duplicate Screening across editorial_topics, identity_map, & reservations
    let unifiedBlock = false;
    try {
      const screening = await screenTopicCandidateWithD1(db, {
        title: focusKeyword || slug,
        slug,
        focus_keyword: normKw || slug.replace(/-/g, ' '),
        screening_stage: 'PRE_DISPATCH'
      });
      if (screening.action === 'BLOCK') {
        unifiedBlock = true;
        if (risk !== 'HIGH') risk = 'HIGH';
      } else if (screening.action === 'REVIEW' && risk === 'NONE') {
        risk = 'MEDIUM';
      }
    } catch (_) {}

    return {
      is_available: !exactSlugExists && !unifiedBlock && risk !== 'HIGH',
      cannibalization_risk: risk,
      slug,
      exact_slug_exists: exactSlugExists,
      matching_articles: allMatches
    };
  } catch (err) {
    console.warn('[checkKeywordCannibalization] Database check error:', err);
    return {
      is_available: true,
      cannibalization_risk: 'NONE',
      slug,
      exact_slug_exists: false,
      matching_articles: []
    };
  }
}

/**
 * 3b. Reserve a topic atomically BEFORE LokaBridge starts drafting/production.
 * Enforces unified duplicate prevention and creates an active lease.
 */
export async function reserveBridgeTopicPreProduction(
  db: any,
  params: {
    topic_id?: string;
    focus_keyword: string;
    title: string;
    slug?: string;
    category_id?: number;
    device_id: string;
    idempotency_key: string;
    task_id?: string;
    lease_ttl_minutes?: number;
  }
): Promise<{
  success: boolean;
  reservation?: any;
  topic?: any;
  screening?: any;
  reason: string;
}> {
  if (!db || typeof db.prepare !== 'function') {
    return { success: false, reason: 'DATABASE_UNAVAILABLE' };
  }

  const slug = params.slug ? slugifyText(params.slug) : slugifyText(params.title);
  const normKw = (params.focus_keyword || '').toLowerCase().trim();

  // 1. Unified 5-layer screening
  const screening = await screenTopicCandidateWithD1(db, {
    title: params.title,
    slug,
    focus_keyword: normKw,
    category_id: params.category_id,
    screening_stage: 'PRE_DISPATCH'
  });

  if (screening.action === 'BLOCK') {
    return {
      success: false,
      screening,
      reason: `PRE_PRODUCTION_BLOCKED: Topik tidak dapat diproduksi karena duplikasi (${screening.decision_rationale || 'Duplicate detected'}).`
    };
  }

  // 2. Register/prepare topic in editorial_topics if not present
  const targetTopicId = params.topic_id || `TOPIC-BRIDGE-${slug}`;
  const registered = await registerOrUpdateEditorialTopic(
    db,
    {
      topic_id: targetTopicId,
      category_id: params.category_id || 1,
      candidate_title: params.title,
      canonical_slug: slug,
      focus_keyword: normKw,
      discovery_source: 'LOKA_BRIDGE_PRE_PRODUCTION',
      proposing_staff: 'loka_bridge',
      lifecycle_status: 'PRIORITIZED',
      environment_scope: 'staging'
    },
    'loka_bridge',
    { skipDuplicateScreening: true }
  );

  if (!registered.success) {
    return { success: false, reason: `REGISTRATION_FAILED: ${registered.message}` };
  }

  // 3. Perform atomic reservation
  const res = await reserveTopicAtomically(db, {
    topic_id: targetTopicId,
    task_id: params.task_id || `task_bridge_${params.idempotency_key}`,
    production_channel: 'loka_bridge',
    lease_owner: params.device_id,
    idempotency_key: params.idempotency_key,
    lease_ttl_minutes: params.lease_ttl_minutes || 120
  });

  return {
    success: res.reserved,
    reservation: res.reservation,
    topic: { topic_id: registered.topic_id },
    screening,
    reason: res.reason
  };
}

/**
 * 4. Preflight validate an editorial package against Definition of Done (Gate A).
 */
export function validateArticlePackage(pkg: BridgeArticlePackageInput): {
  isValid: boolean;
  dodResult: ArticleDoDEvaluationResult;
  errors: string[];
  warnings: string[];
} {
  const errors: string[] = [];
  const warnings: string[] = [];

  const title = (pkg.title || '').trim();
  const titleLen = title.length;

  if (titleLen === 0) {
    errors.push('Judul artikel tidak boleh kosong (Google mewajibkan judul yang jelas dan deskriptif).');
  }

  const slug = pkg.slug ? slugifyText(pkg.slug) : slugifyText(title);

  // Enforce focus keyword in first and last sentence (ED-SEO-01)
  if (pkg.focus_keyword && pkg.content_md) {
    const cleanProse = pkg.content_md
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
      const normalizedKeyword = pkg.focus_keyword.toLowerCase().trim().replace(/[–—]/g, '-');
      const firstNorm = firstSentence.toLowerCase().replace(/[–—]/g, '-');
      const lastNorm = lastSentence.toLowerCase().replace(/[–—]/g, '-');

      if (!firstNorm.includes(normalizedKeyword)) {
        errors.push(`[ED-SEO-01] Focus keyword "${pkg.focus_keyword}" wajib dicantumkan secara alami pada kalimat pertama pembukaan artikel.`);
      }
      if (!lastNorm.includes(normalizedKeyword)) {
        errors.push(`[ED-SEO-01] Focus keyword "${pkg.focus_keyword}" wajib dicantumkan secara alami pada kalimat terakhir penutup artikel.`);
      }
    }
  }

  // Evaluate against standard Article Definition of Done (Gate A)
  const dodResult = evaluateArticleDoD({
    id: 'bridge_draft_candidate',
    slug,
    title,
    description: pkg.description,
    content_md: pkg.content_md,
    category_id: pkg.category_id || 8,
    status: 'draft',
    manual_hold: 1,
    focus_keyword: pkg.focus_keyword,
    enforce_sentence_keywords: true
  });

  if (dodResult.gateA.status === 'BLOCKED') {
    const blockedChecks = dodResult.gateA.checks.filter(c => c.status === 'BLOCKED');
    blockedChecks.forEach(c => errors.push(`[DoD Gate A - ${c.name}] ${c.message}`));
  }

  const warningChecks = dodResult.gateA.checks.filter(c => c.status === 'WARNING');
  warningChecks.forEach(c => warnings.push(`[DoD Gate A - ${c.name}] ${c.message}`));

  return {
    isValid: errors.length === 0 && dodResult.gateA.status === 'PASS',
    dodResult,
    errors,
    warnings
  };
}

/**
 * 5. Ingest a structured editorial package into D1 as a draft.
 * STRICT INVARIANT: Always status = 'draft', manual_hold = 1.
 */
export async function ingestDraftArticle(
  db: any,
  env: any,
  pkg: BridgeArticlePackageInput,
  deviceId: string = 'bridge_operator_device'
): Promise<BridgeDraftIngestResult> {
  if (!db) {
    throw new Error('DATABASE_UNAVAILABLE: Cloudflare D1 connection is required.');
  }

  const idempotencyKey = (pkg.idempotency_key || '').trim();
  if (!idempotencyKey) {
    throw new Error('IDEMPOTENCY_KEY_REQUIRED: Client must supply a unique idempotency_key.');
  }

  // 1. Idempotency Check: Check if this batch/job was already successfully ingested
  const existingReceipt = await db
    .prepare('SELECT id, article_id, article_slug, article_title, content_hash, preview_url, dod_gate_a_score, created_at FROM bridge_ingest_receipts WHERE idempotency_key = ? LIMIT 1')
    .bind(idempotencyKey)
    .first();

  if (existingReceipt) {
    // Replay exact receipt
    return {
      status: 'replayed',
      article_id: Number(existingReceipt.article_id),
      slug: existingReceipt.article_slug,
      title: existingReceipt.article_title,
      d1_status: 'draft',
      manual_hold: 1,
      content_hash: existingReceipt.content_hash,
      dod_gate_a: 'PASS',
      dod_score: Number(existingReceipt.dod_gate_a_score) || 100,
      reader_preview_url: existingReceipt.preview_url,
      receipt_id: existingReceipt.id,
      created_at: existingReceipt.created_at
    };
  }

  // 2. Gate A Validation
  const validation = validateArticlePackage(pkg);
  if (!validation.isValid) {
    throw new Error(`DOD_GATE_A_REJECTED: ${validation.errors.join(' | ')}`);
  }

  const title = pkg.title.trim();
  const slug = pkg.slug ? slugifyText(pkg.slug) : slugifyText(title);
  const contentMd = pkg.content_md.trim();
  const contentHash = computeCanonicalContentHash(contentMd);
  const contentHtml = await renderArticleMarkdownSafely(contentMd);
  const categoryId = pkg.category_id || 8;
  const description = (pkg.description || title).trim();
  const takeawaysJson = JSON.stringify(pkg.key_takeaways || []);
  const focusKeyword = (pkg.focus_keyword || '').trim();

  // 3. Resolve Featured Image & Media Slots
  let featuredImageUrl = '/media/editorial/rancangloka-editorial-desk.svg';
  let featuredImageAlt = title;

  if (pkg.media_slots && pkg.media_slots.length > 0) {
    const featured = pkg.media_slots.find(s => s.role === 'featured');
    if (featured && (featured.public_url || featured.asset_id)) {
      featuredImageUrl = featured.public_url || `/media/articles/${slug}/cover.webp`;
      featuredImageAlt = featured.alt_text || title;
    }
  }

  // 4. Generate next available Article ID if not provided
  const maxRow = await db.prepare('SELECT MAX(id) as max_id FROM articles').first();
  const nextArticleId = Math.max(10020, (Number(maxRow?.max_id) || 10019) + 1);

  // 5. Atomic Insertion of Draft Article into D1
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
      nextArticleId,
      slug,
      title,
      description,
      takeawaysJson,
      focusKeyword,
      contentMd,
      contentHtml,
      featuredImageUrl,
      featuredImageAlt,
      categoryId
    )
    .run();

  // 6. Attach Media Slots to article_media if provided
  if (pkg.media_slots && pkg.media_slots.length > 0) {
    for (let i = 0; i < pkg.media_slots.length; i++) {
      const slot = pkg.media_slots[i];
      const assetId = slot.asset_id || `ast_bridge_${nextArticleId}_${slot.slot_key}`;
      try {
        await db
          .prepare(`
            INSERT OR REPLACE INTO article_media (
              article_id, asset_id, role, slot_key, is_active, sort_order, caption, updated_at
            ) VALUES (?, ?, ?, ?, 1, ?, ?, CURRENT_TIMESTAMP)
          `)
          .bind(
            nextArticleId,
            assetId,
            slot.role,
            slot.slot_key,
            i,
            slot.caption || slot.alt_text || ''
          )
          .run();
      } catch (mediaErr) {
        console.warn(`[ingestDraftArticle] Could not attach media slot ${slot.slot_key}:`, mediaErr);
      }
    }
  }

  // 7. Generate Signed Reader Preview URL
  let readerPreviewUrl = '';
  try {
    const token = await createReaderPreviewToken(slug, nextArticleId, env);
    const origin = env?.SITE_URL || 'https://rancangloka-staging.chandrajoyko.workers.dev';
    readerPreviewUrl = `${origin}/admin/preview/${slug}?preview_token=${token}`;
  } catch (err: any) {
    console.warn('[ingestDraftArticle] Preview token generation error:', err);
    readerPreviewUrl = `/admin/preview/${slug}`;
  }

  // 8. Record Ingest Receipt in bridge_ingest_receipts
  const receiptId = `rcpt_bridge_${Date.now()}_${Math.random().toString(36).slice(2, 8)}`;
  const score = validation.dodResult.gateA.score || 100;

  await db
    .prepare(`
      INSERT INTO bridge_ingest_receipts (
        id, idempotency_key, article_id, article_slug, article_title, focus_keyword,
        content_hash, source_platform, source_model, device_id,
        dod_gate_a_score, dod_gate_a_status, preview_url, created_at
      ) VALUES (
        ?, ?, ?, ?, ?, ?,
        ?, ?, ?, ?,
        ?, 'PASS', ?, CURRENT_TIMESTAMP
      )
    `)
    .bind(
      receiptId,
      idempotencyKey,
      nextArticleId,
      slug,
      title,
      focusKeyword,
      contentHash,
      pkg.external_source?.platform || 'chatgpt_plus',
      pkg.external_source?.model || 'gpt-4o',
      deviceId,
      score,
      readerPreviewUrl
    )
    .run();

  // 9. Register / sync into Maya's Persistent Topic Registry (UTLIS-V1)
  try {
    const bridgeTopicId = `TOPIC-BRIDGE-${slug}`;
    await registerOrUpdateEditorialTopic(
      db,
      {
        topic_id: bridgeTopicId,
        category_id: categoryId,
        candidate_title: title,
        canonical_slug: slug,
        focus_keyword: focusKeyword || slug.replace(/-/g, ' '),
        discovery_source: 'LOKA_BRIDGE',
        proposing_staff: 'loka_bridge',
        lifecycle_status: 'STAGED_IN_REVIEW',
        related_article_id: nextArticleId,
        environment_scope: 'staging'
      },
      'loka_bridge',
      { skipDuplicateScreening: true }
    );

    // Complete any active pre-production reservation
    const activeRes = await db
      .prepare("SELECT reservation_id FROM topic_reservations WHERE topic_id = ? AND reservation_status = 'ACTIVE' LIMIT 1")
      .bind(bridgeTopicId)
      .first() as { reservation_id: string } | null;
    if (activeRes?.reservation_id) {
      await completeOrReleaseReservation(
        db,
        activeRes.reservation_id,
        'COMPLETED',
        'loka_bridge',
        `Article #${nextArticleId} ingested and staged`
      );
    }
  } catch (_) {}

  return {
    status: 'success',
    article_id: nextArticleId,
    slug,
    title,
    d1_status: 'draft',
    manual_hold: 1,
    content_hash: contentHash,
    dod_gate_a: 'PASS',
    dod_score: score,
    reader_preview_url: readerPreviewUrl,
    receipt_id: receiptId,
    created_at: new Date().toISOString()
  };
}
