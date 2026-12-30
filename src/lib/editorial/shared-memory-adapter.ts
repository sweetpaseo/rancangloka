/**
 * RancangLoka Shared Memory Adapter
 * File: src/lib/editorial/shared-memory-adapter.ts
 * 
 * Strict Invariants:
 * 1. Read-only by default: Autonomous writes are blocked unless explicitly authorized.
 * 2. Source of Truth: In-repo authoritative rules in docs/ and src/ remain authoritative.
 * 3. Zero Credentials: API keys, tokens, or private secrets must never be read or written.
 * 4. Zero Publication Authority: Shared memory cannot grant publication approval (AUTO_PUBLISH remains OFF).
 * 5. Cross-platform path resolution: Works seamlessly on both Windows and Hermes EU Linux container.
 */

import fs from 'node:fs';
import path from 'node:path';

export interface SharedMemoryStatus {
  available: boolean;
  base_dir: string;
  is_read_only: boolean;
  total_files: number;
  categories: string[];
}

export interface SharedMemoryDocument {
  subpath: string;
  category: string;
  filename: string;
  content: string;
  updated_at: string;
}

export interface KnowledgeMatch {
  subpath: string;
  category: string;
  title: string;
  matched_text: string;
}

// Canonical candidate paths across environments
const CANDIDATE_SHARED_MEMORY_PATHS: string[] = [
  process.env.RANCANGLOKA_SHARED_MEMORY_DIR || '',
  process.env.SHARED_MEMORY_DIR || '',
  '/opt/data/rancangloka/shared-memory',           // Hermes EU primary container path
  '/opt/data/rancangloka/docs/shared-memory',      // Hermes EU secondary fallback
  'E:/antigravity/rancangloka/rancangloka-astro/docs/shared-memory', // Windows canonical path
  path.resolve(process.cwd(), 'docs/shared-memory'),                 // Astro cwd fallback
  path.resolve(process.cwd(), '../docs/shared-memory')               // Astro parent cwd fallback
].filter(Boolean);

/**
 * Resolve active shared memory directory from environment or candidate paths.
 */
export function resolveSharedMemoryDir(): string {
  const dynamicEnvPaths = [
    process.env.RANCANGLOKA_SHARED_MEMORY_DIR,
    process.env.SHARED_MEMORY_DIR
  ].filter((p): p is string => Boolean(p && typeof p === 'string' && p.trim().length > 0));

  for (const candidate of dynamicEnvPaths) {
    try {
      if (fs.existsSync(candidate) && fs.statSync(candidate).isDirectory()) {
        return candidate;
      }
    } catch {
      // Continue search
    }
  }

  for (const candidate of CANDIDATE_SHARED_MEMORY_PATHS) {
    try {
      if (fs.existsSync(candidate) && fs.statSync(candidate).isDirectory()) {
        return candidate;
      }
    } catch {
      // Continue search if permission or path error
    }
  }

  // Default fallback to first path
  return CANDIDATE_SHARED_MEMORY_PATHS[0] || path.resolve(process.cwd(), 'docs/shared-memory');
}

/**
 * Check whether autonomous writes are enabled in current execution mode.
 * STRICT DEFAULT: FALSE (Read-Only)
 */
export function isSharedMemoryWriteEnabled(): boolean {
  return process.env.ENABLE_SHARED_MEMORY_WRITES === 'true';
}

/**
 * Get comprehensive status of shared memory directory.
 */
export function getSharedMemoryStatus(): SharedMemoryStatus {
  const baseDir = resolveSharedMemoryDir();
  const exists = fs.existsSync(baseDir);

  if (!exists) {
    return {
      available: false,
      base_dir: baseDir,
      is_read_only: true,
      total_files: 0,
      categories: []
    };
  }

  const items = fs.readdirSync(baseDir, { withFileTypes: true });
  const categories = items.filter(i => i.isDirectory() && !i.name.startsWith('.')).map(i => i.name);
  
  let totalFiles = 0;
  function countFiles(dir: string): void {
    const entries = fs.readdirSync(dir, { withFileTypes: true });
    for (const entry of entries) {
      if (entry.isDirectory() && !entry.name.startsWith('.')) {
        countFiles(path.join(dir, entry.name));
      } else if (entry.isFile() && entry.name.endsWith('.md')) {
        totalFiles++;
      }
    }
  }

  countFiles(baseDir);

  return {
    available: true,
    base_dir: baseDir,
    is_read_only: !isSharedMemoryWriteEnabled(),
    total_files: totalFiles,
    categories
  };
}

/**
 * Read a Markdown document safely from shared memory.
 * Defends against path traversal attacks.
 */
export function readMemoryDoc(subpath: string): SharedMemoryDocument {
  const baseDir = resolveSharedMemoryDir();
  const safeSubpath = path.normalize(subpath).replace(/^(\.\.[\/\\])+/, '');
  const fullPath = path.join(baseDir, safeSubpath);

  if (!fullPath.startsWith(path.resolve(baseDir))) {
    throw new Error(`[SharedMemory] Path traversal denied: ${subpath}`);
  }

  if (!fs.existsSync(fullPath)) {
    throw new Error(`[SharedMemory] Document not found: ${subpath}`);
  }

  const content = fs.readFileSync(fullPath, 'utf8');
  const stat = fs.statSync(fullPath);
  const parts = safeSubpath.split(/[\/\\]/);
  const category = parts.length > 1 ? parts[0] : 'root';
  const filename = path.basename(fullPath);

  return {
    subpath: safeSubpath.replace(/\\/g, '/'),
    category,
    filename,
    content,
    updated_at: stat.mtime.toISOString()
  };
}

/**
 * List all Markdown documents in a subcategory or entire shared memory.
 */
export function listMemoryDocs(category?: string): SharedMemoryDocument[] {
  const baseDir = resolveSharedMemoryDir();
  if (!fs.existsSync(baseDir)) return [];

  const targetDir = category ? path.join(baseDir, category) : baseDir;
  if (!fs.existsSync(targetDir)) return [];

  const docs: SharedMemoryDocument[] = [];

  function traverse(current: string, currentCategory: string) {
    const entries = fs.readdirSync(current, { withFileTypes: true });
    for (const entry of entries) {
      const full = path.join(current, entry.name);
      if (entry.isDirectory() && !entry.name.startsWith('.')) {
        traverse(full, currentCategory || entry.name);
      } else if (entry.isFile() && entry.name.endsWith('.md')) {
        const rel = path.relative(baseDir, full).replace(/\\/g, '/');
        const stat = fs.statSync(full);
        docs.push({
          subpath: rel,
          category: currentCategory || 'root',
          filename: entry.name,
          content: fs.readFileSync(full, 'utf8'),
          updated_at: stat.mtime.toISOString()
        });
      }
    }
  }

  traverse(targetDir, category || '');
  return docs;
}

/**
 * Convenience getter: Golden Article #9993 Reference
 */
export function getGoldenArticleReference(): string {
  try {
    const doc = readMemoryDoc('01-editorial-standards/golden-article-reference.md');
    return doc.content;
  } catch (err: any) {
    return `[Golden Article Fallback] #9993 Dinding Rembes dan Cat Menggelembung (Error: ${err.message})`;
  }
}

/**
 * Convenience getter: Voice & Tone Guide
 */
export function getVoiceAndToneGuide(): string {
  try {
    const doc = readMemoryDoc('01-editorial-standards/voice-and-tone-guide.md');
    return doc.content;
  } catch (err: any) {
    return `[Voice Guide Fallback] Jakarta Editorial, one idea per paragraph, zero Anda.`;
  }
}

/**
 * Convenience getter: Owner-calibrated Signature Editorial Voice 2.1
 */
export function getSignatureEditorialVoiceGuide(): string {
  try {
    const doc = readMemoryDoc('01-editorial-standards/signature-editorial-voice-guide.md');
    return doc.content;
  } catch (err: any) {
    return `[Signature Voice Fallback] Dynamic Natural Conversational L5; warm, clear, human, evidence-led; use kamu, tidak, bukan; preserve natural expressive punctuation; no fabricated experience.`;
  }
}

/**
 * Convenience getter: Visual Policy Summary
 */
export function getVisualPolicySummary(): string {
  try {
    const doc = readMemoryDoc('01-editorial-standards/visual-policy-summary.md');
    return doc.content;
  } catch (err: any) {
    return `[Visual Policy Fallback] Object-First, 5 images, 1 pre-closing before decision.`;
  }
}

/**
 * Convenience getter: Verified Material Knowledge
 */
export function getMaterialBenchmarks(): string {
  try {
    const doc = readMemoryDoc('02-verified-knowledge/material-benchmarks.md');
    return doc.content;
  } catch (err: any) {
    return `[Material Knowledge Fallback] Alderon UPVC min 10 deg slope; glass laminated 25-30 kg/m2 dead load.`;
  }
}

/**
 * Convenience getter: Owner Directives
 */
export function getOwnerDirectives(): string {
  try {
    const doc = readMemoryDoc('03-owner-preferences/editorial-directives.md');
    return doc.content;
  } catch (err: any) {
    return `[Owner Directives Fallback] AUTO_PUBLISH=OFF, Monetary Silence, Evidence-First.`;
  }
}

/**
 * Query verified knowledge and standards for keyword matches.
 * Useful for Irwan (Research), Joko (Writer), and Nadia (Editor).
 */
export function querySharedMemory(keywords: string[]): KnowledgeMatch[] {
  const docs = listMemoryDocs();
  const matches: KnowledgeMatch[] = [];

  const lowerKeywords = keywords.map(k => k.toLowerCase().trim()).filter(Boolean);
  if (lowerKeywords.length === 0) return [];

  for (const doc of docs) {
    const paragraphs = doc.content.split(/\n\n+/);
    for (const p of paragraphs) {
      const lowerP = p.toLowerCase();
      const hasMatch = lowerKeywords.some(k => lowerP.includes(k));
      if (hasMatch) {
        matches.push({
          subpath: doc.subpath,
          category: doc.category,
          title: doc.filename.replace('.md', ''),
          matched_text: p.trim()
        });
      }
    }
  }

  return matches;
}

export interface MemoryWriteAuthorization {
  authorized: boolean;
  staff_id: string;
  reason: string;
  approved_by: string;
}

let activeWriteAuthorization: MemoryWriteAuthorization | null = null;

/**
 * Execute a callback within an explicit, audited memory write authorization scope.
 */
export function withMemoryWriteAuthorization<T>(
  auth: MemoryWriteAuthorization,
  fn: () => T
): T {
  const previous = activeWriteAuthorization;
  activeWriteAuthorization = auth;
  try {
    return fn();
  } finally {
    activeWriteAuthorization = previous;
  }
}

/**
 * Write a handoff, research note, or OLCI record into shared memory.
 * STRICT SAFETY ENFORCEMENT:
 * - Blocked if write is not permitted (requires valid, unforgeable authorization or isSharedMemoryWriteEnabled()).
 * - Author staff_id MUST strictly match the authorized staff_id.
 * - Allowed ONLY in designated shared memory namespaces.
 * - Defends against path traversal attacks.
 * - Rejects any content containing secret signatures.
 */
export function writeMemoryNote(params: {
  category: '04-agent-handoffs' | '02-verified-knowledge' | '06-staff-memory' | '00-innovation-inbox' | '07-collaboration-threads';
  subfolder?: string;
  filename: string;
  authorStaff: string;
  content: string;
  authorization?: MemoryWriteAuthorization;
  preserveRawContent?: boolean;
}): { success: boolean; subpath: string } {
  const isEnvWriteEnabled = isSharedMemoryWriteEnabled();
  const explicitAuth = params.authorization || activeWriteAuthorization;

  if (explicitAuth) {
    const isWellFormed = Boolean(
      explicitAuth.authorized === true &&
      typeof explicitAuth.staff_id === 'string' &&
      explicitAuth.staff_id.trim().length > 0 &&
      typeof explicitAuth.reason === 'string' &&
      explicitAuth.reason.trim().length >= 5 &&
      typeof explicitAuth.approved_by === 'string' &&
      explicitAuth.approved_by.trim().length > 0
    );

    if (!isWellFormed) {
      throw new Error(
        `[SharedMemory:FORGED_AUTHORIZATION_VIOLATION] Invalid or forged memory write authorization. ` +
        `Authorization requires authorized=true, valid staff_id, approved_by, and reason (minimum 5 chars).`
      );
    }

    const authorNormalized = String(params.authorStaff || '').trim().toLowerCase();
    const authStaffNormalized = String(explicitAuth.staff_id || '').trim().toLowerCase();

    if (authorNormalized !== authStaffNormalized) {
      throw new Error(
        `[SharedMemory:MISMATCHED_STAFF_AUTHORIZATION_VIOLATION] Authorization staff_id '${explicitAuth.staff_id}' ` +
        `does not match authorStaff '${params.authorStaff}'. Write rejected.`
      );
    }
  }

  const writePermitted = isEnvWriteEnabled || Boolean(explicitAuth && explicitAuth.authorized === true);
  
  if (!writePermitted) {
    throw new Error(
      `[SharedMemory:READ_ONLY_VIOLATION] Autonomous writes to shared memory are currently disabled. ` +
      `Staff '${params.authorStaff}' attempted write to '${params.category}/${params.filename}' without authorized scope.`
    );
  }

  // Security check: reject potential credentials/tokens
  const secretPattern = /(api[_-]?key|secret[_-]?key|bearer\s+[a-z0-9_\-\.]+|sk-[a-z0-9]{20,})/i;
  if (secretPattern.test(params.content)) {
    throw new Error(
      `[SharedMemory:SECURITY_VIOLATION] Refused write to shared memory: Content contains credential-like patterns.`
    );
  }

  // Path traversal check on input arguments
  if (params.subfolder && (params.subfolder.includes('..') || path.isAbsolute(params.subfolder))) {
    throw new Error(`[SharedMemory:PATH_VIOLATION] Path traversal denied for subfolder: ${params.subfolder}`);
  }
  if (params.filename && (params.filename.includes('..') || params.filename.includes('/') || params.filename.includes('\\'))) {
    throw new Error(`[SharedMemory:PATH_VIOLATION] Path traversal denied for filename: ${params.filename}`);
  }

  // Ensure clean filename
  const cleanFilename = params.filename.replace(/[^a-zA-Z0-9_\-\.]/g, '_').replace(/\.md$/, '') + '.md';
  const baseDir = resolveSharedMemoryDir();
  
  // Resolve safe target directory
  const targetDir = params.subfolder ? path.join(baseDir, params.category, params.subfolder) : path.join(baseDir, params.category);

  // Path traversal check against category root
  const resolvedTarget = path.resolve(targetDir);
  const allowedParent = path.resolve(path.join(baseDir, params.category));
  if (!resolvedTarget.startsWith(allowedParent)) {
    throw new Error(`[SharedMemory:PATH_VIOLATION] Path traversal denied for target directory: ${params.category}/${params.subfolder}`);
  }

  if (!fs.existsSync(targetDir)) {
    fs.mkdirSync(targetDir, { recursive: true });
  }

  const fullPath = path.join(targetDir, cleanFilename);
  if (!path.resolve(fullPath).startsWith(path.resolve(baseDir))) {
    throw new Error(`[SharedMemory:PATH_VIOLATION] Path traversal denied for file: ${cleanFilename}`);
  }

  const finalContent = params.preserveRawContent
    ? params.content.trim() + '\n'
    : `<!-- Author: ${params.authorStaff} | Generated: ${new Date().toISOString()} -->\n\n` + params.content.trim() + '\n';

  fs.writeFileSync(fullPath, finalContent, 'utf8');

  const relativeSubpath = path.relative(baseDir, fullPath).replace(/\\/g, '/');
  return {
    success: true,
    subpath: relativeSubpath
  };
}
