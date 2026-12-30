import fs from 'node:fs';
import path from 'node:path';
import crypto from 'node:crypto';
import dns from 'node:dns';

dns.setServers(['1.1.1.1', '8.8.8.8']);

import { auditEvidencePackProvenance, evaluateHumanWritingQuality } from '../../src/lib/article/human-quality.ts';
import { AssertionReconciliationEngine } from '../../src/lib/editorial/assertion-reconciliation.ts';

// Helper to create an exact located passage
function createVerifiedPassage(doc, locator, exactText, semanticRole, passageId) {
  if (!doc.content_text.includes(exactText)) {
    throw new Error(`Passage text not found in ${doc.source_id}: "${exactText.slice(0, 50)}..."`);
  }
  const hash = crypto.createHash('sha256').update(exactText, 'utf8').digest('hex');
  return {
    passage_id: passageId,
    source_id: doc.source_id,
    locator,
    exact_or_normalized_excerpt: exactText,
    exact_text: exactText,
    extracted_at: new Date().toISOString(),
    content_hash: hash,
    supports_claim_ids: [],
    semantic_role: semanticRole,
    passage_nature: 'EXACT_LOCATED'
  };
}

console.log('Script loaded successfully.');
