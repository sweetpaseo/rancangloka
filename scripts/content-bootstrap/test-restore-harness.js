import fs from 'node:fs';
import path from 'node:path';
import crypto from 'node:crypto';
import dns from 'node:dns';

dns.setServers(['1.1.1.1', '8.8.8.8']);

import { auditEvidencePackProvenance, evaluateHumanWritingQuality } from '../../src/lib/article/human-quality.ts';
import { AssertionReconciliationEngine, extractArticleSpansWithGranularity } from '../../src/lib/editorial/assertion-reconciliation.ts';
import { evaluateAuthorSafeEvidenceGate } from '../../src/lib/editorial/evidence-quality-gate.ts';
import { generateEditorialResearchQuestions } from '../../src/lib/editorial/research-questions.ts';
import { auditTopicEvidenceAlignment } from '../../src/lib/editorial/topic-alignment.ts';

// Helper to ensure passage exact match in doc
function makePassage(doc, locator, exactText, semanticRole, passageId) {
  const normDoc = doc.content_text;
  if (!normDoc.includes(exactText)) {
    throw new Error(`Passage text "${exactText.slice(0, 40)}..." not found in doc ${doc.source_id}`);
  }
  const contentHash = crypto.createHash('sha256').update(exactText, 'utf8').digest('hex');
  return {
    passage_id: passageId,
    source_id: doc.source_id,
    locator,
    exact_or_normalized_excerpt: exactText,
    exact_text: exactText,
    extracted_at: new Date().toISOString(),
    content_hash: contentHash,
    supports_claim_ids: [],
    semantic_role: semanticRole,
    passage_nature: 'EXACT_LOCATED'
  };
}

console.log('Test harness initialized successfully.');
