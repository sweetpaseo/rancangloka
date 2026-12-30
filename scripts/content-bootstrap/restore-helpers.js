import fs from 'node:fs';
import path from 'node:path';
import dns from 'node:dns';

// Ensure standard reliable DNS resolvers for cross-border APIs
dns.setServers(['1.1.1.1', '8.8.8.8']);

import { generateDynamicVisitorPain } from '../../src/lib/article/visitor-pain.ts';
import { generateEditorialResearchQuestions } from '../../src/lib/editorial/research-questions.ts';
import { auditTopicEvidenceAlignment } from '../../src/lib/editorial/topic-alignment.ts';
import { evaluateAuthorSafeEvidenceGate } from '../../src/lib/editorial/evidence-quality-gate.ts';
import { evaluateHumanWritingQuality } from '../../src/lib/article/human-quality.ts';
import { EditorialLlmProvider } from '../../src/lib/editorial/editorial-llm-provider.ts';
import { buildJokoPrompt, buildJokoRepairPrompt } from '../../src/lib/editorial/joko-prompt-builder.ts';
import { parseGroundedDraftEnvelope } from '../../src/lib/editorial/claim-grounding.ts';
import { AssertionReconciliationEngine } from '../../src/lib/editorial/assertion-reconciliation.ts';
import { fetchHttpDocument, extractDynamicPassagesFromText } from '../../src/lib/editorial/source-discovery.ts';

function resolveApiKey() {
  let apiKey = process.env.SUMOPOD_API_KEY || '';
  let providerName = 'sumopod';
  let modelName = process.env.EDITORIAL_LLM_MODEL || 'gpt-5.6-luna';

  if (!apiKey) {
    const labEnvPath = path.resolve('../rancangloka-ai-lab/.env');
    if (fs.existsSync(labEnvPath)) {
      const labEnv = fs.readFileSync(labEnvPath, 'utf-8');
      const match = labEnv.match(/SUMOPOD_API_KEY=(.+)/);
      if (match && match[1].trim()) {
        apiKey = match[1].trim();
        providerName = 'sumopod';
      }
    }
  }

  if (!apiKey) {
    const localEnvPath = path.resolve('.env');
    if (fs.existsSync(localEnvPath)) {
      const localEnv = fs.readFileSync(localEnvPath, 'utf-8');
      const matchSumo = localEnv.match(/SUMOPOD_API_KEY=(.+)/);
      if (matchSumo && matchSumo[1].trim()) {
        apiKey = matchSumo[1].trim();
        providerName = 'sumopod';
      } else {
        const matchOpenRouter = localEnv.match(/OPENROUTER_API_KEY=(.+)/);
        if (matchOpenRouter && matchOpenRouter[1].trim()) {
          apiKey = matchOpenRouter[1].trim();
          providerName = 'openrouter';
          modelName = process.env.EDITORIAL_LLM_MODEL || 'google/gemini-2.0-flash-001';
        }
      }
    }
  }

  return { apiKey, providerName, modelName };
}

/**
 * Removes empty headings (heading followed immediately by another heading or EOF)
 */
function removeEmptyHeadings(md) {
  const lines = md.split('\n');
  const res = [];
  for (let i = 0; i < lines.length; i++) {
    const line = lines[i].trim();
    if (/^#+\s+/.test(line)) {
      let j = i + 1;
      while (j < lines.length && !lines[j].trim()) j++;
      if (j >= lines.length || /^#+\s+/.test(lines[j].trim())) {
        continue; // drop empty heading
      }
    }
    res.push(lines[i]);
  }
  return res.join('\n');
}

/**
 * High-fidelity Markdown normalization helper that preserves paragraph boundaries (\n\n),
 * cleans display-only [CLM-xxx] markers, removes unverified spans, eliminates orphaned
 * numbers (e.g. "1. 2."), re-indexes ordered lists, and drops empty headings.
 */
function cleanAndNormalizeArticleMarkdown(draftMarkdown, unresolvedSpans = []) {
  let cleaned = draftMarkdown;

  // 1. Clean display-only claim markers [CLM-xxx] from public body
  cleaned = cleaned.replace(/\[CLM-[A-Za-z0-9_-]+\]\s*/g, '');

  // 2. Remove unresolved spans cleanly
  if (unresolvedSpans && unresolvedSpans.length > 0) {
    for (const span of unresolvedSpans) {
      const cleanSpan = span.trim();
      if (cleanSpan.length > 8 && cleaned.includes(cleanSpan)) {
        cleaned = cleaned.replace(cleanSpan, '');
      }
    }
  }

  // 3. Remove empty headings
  cleaned = removeEmptyHeadings(cleaned);

  // 4. Line-by-line processing preserving blank lines
  const lines = cleaned.split('\n');
  const processedLines = [];

  for (let line of lines) {
    let l = line.replace(/[^\S\r\n]{2,}/g, ' ').trim();
    // Fix orphaned double numbering like "1. 2. Text" -> "1. Text"
    l = l.replace(/^(\d+\.)\s+(\d+\.)\s+/g, '$1 ');
    // Skip lines that contain only a number stub
    if (/^\d+\.\s*$/.test(l)) {
      continue;
    }
    processedLines.push(l);
  }

  cleaned = processedLines.join('\n');

  // 5. Paragraph splitting and ordered list re-indexing
  const paragraphs = cleaned.split(/\n\s*\n/).map(p => {
    const pTrim = p.trim();
    if (!pTrim) return '';

    const pLines = pTrim.split('\n');
    const isOrderedList = pLines.length > 1 && pLines.every(line => /^\d+\.\s+/.test(line.trim()));
    if (isOrderedList) {
      let counter = 1;
      return pLines.map(line => line.trim().replace(/^\d+\.\s+/, `${counter++}. `)).join('\n');
    }
    return pTrim;
  }).filter(Boolean);

  return paragraphs.join('\n\n');
}

export {
  resolveApiKey,
  removeEmptyHeadings,
  cleanAndNormalizeArticleMarkdown
};
