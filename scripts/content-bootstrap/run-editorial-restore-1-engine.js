import fs from 'node:fs';
import path from 'node:path';
import crypto from 'node:crypto';
import dns from 'node:dns';

dns.setServers(['1.1.1.1', '8.8.8.8']);

import { auditEvidencePackProvenance, evaluateHumanWritingQuality } from '../../src/lib/article/human-quality.ts';
import { AssertionReconciliationEngine, extractArticleSpansWithGranularity } from '../../src/lib/editorial/assertion-reconciliation.ts';

// Verify an exact slice exists in document
function makeVerifiedPassage(doc, locator, exactText, semanticRole, passageId) {
  if (!doc.content_text.includes(exactText)) {
    throw new Error(`Passage text "${exactText.slice(0, 40)}" not found in doc ${doc.source_id}`);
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

console.log('Restore engine module loaded.');
