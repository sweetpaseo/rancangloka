/**
 * Scoped release manifest builder for the editorial remediation.
 *
 * The inventory is three-class, because "changed" is not the same as
 * "shippable":
 *
 *   DEPLOYABLE            runtime code the hosted runner executes.
 *   HOSTED_PORTABLE_TEST  test suites/fixtures that can run on the hosted Node
 *                         runtime without local databases or private corpora.
 *   LOCAL_EVIDENCE        files that exist only on this machine (local D1
 *                         databases, .wrangler state, external private corpora,
 *                         captured canonical snapshots). These are NEVER synced.
 *
 * The closure is computed from explicit entry points plus their transitive
 * relative-import closure against the hosted baseline commit. Every
 * non-portable test records the local evidence it depends on, so portability is
 * an explicit fact rather than an assumption.
 *
 * Usage: node scripts/build-remediation-release-manifest.mjs [--baseline 1ac1ff3]
 */
import { createHash } from 'node:crypto';
import { execFileSync } from 'node:child_process';
import fs from 'node:fs';
import path from 'node:path';

const BASELINE = (() => {
  const idx = process.argv.indexOf('--baseline');
  return idx !== -1 && process.argv[idx + 1] ? process.argv[idx + 1] : '1ac1ff3';
})();

const ROOT = process.cwd();
const OUT_DIR = path.join(ROOT, 'state', 'hosted-release-staging');

/** Runtime code roots. Only entries that classify DEPLOYABLE may be synced. */
const DEPLOYABLE_ROOTS = ['src/', 'scripts/'];

/** Local-only roots and files. Never deployable, never synced. */
const LOCAL_EVIDENCE_PREFIXES = [
  '.wrangler/',
  'state/',
  'state/backups/',
  'state/staging/',
  'state/hosted-release-staging/files/',
  'audit-export/',
  'dist/',
  'node_modules/',
  '.astro/',
  'data-sample-articles/'
];

const LOCAL_EVIDENCE_EXACT = new Map([
  ['scripts/fixtures/article5_canonical.json', 'Locally captured canonical evidence snapshot (corpus-bound, not shipped).'],
  ['scripts/fixtures/article5_canonical.expected.json', 'Locally captured canonical expectation snapshot.'],
  ['scripts/fixtures/article5_evidence_pack.json', 'Locally captured evidence pack snapshot.'],
  ['storage/masters/audit_prod_articles_dump.json', 'Local production audit corpus snapshot required by UTLIS; never synced.'],
  ['storage/masters/audit_staging_articles_dump.json', 'Local staging audit corpus snapshot required by UTLIS; never synced.'],
  ['storage/masters/art10034/evidence_pack.json', 'Local article evidence pack required by UTLIS; never synced.'],
  ['docs/shared-memory/02-verified-knowledge/material-benchmarks.md', 'Owner-local verified knowledge required by staff test; never synced.']
]);

const LOCAL_EVIDENCE_REASONS = [
  { test: /(?:^|[/\\])\.wrangler[/\\]/, reason: 'Cloudflare local state (D1/KV/R2 emulation) is never deployable.' },
  { test: /data-sample-articles[/\\]/, reason: 'External private article corpus is not shipped to the hosted runner.' },
  { test: /article5_canonical\.json/, reason: 'Canonical evidence snapshot captured locally; hosted tests must not depend on it.' },
  { test: /\.(?:sqlite3?|db)$/i, reason: 'Local D1 database file; hosted runner uses its own D1 binding.' },
  { test: /storage[/\\]masters[/\\]audit_prod_articles_dump\.json/, reason: 'UTLIS requires a local production audit corpus snapshot; never synced.' },
  { test: /storage[/\\]masters[/\\]audit_staging_articles_dump\.json/, reason: 'UTLIS requires a local staging audit corpus snapshot; never synced.' },
  { test: /storage[/\\]masters[/\\]art10034[/\\]evidence_pack\.json/, reason: 'UTLIS requires local article evidence; never synced.' },
  { test: /material-benchmarks\.md/, reason: 'Staff-knowledge verification requires an Owner-local knowledge document; never synced.' },
];

/** Local filesystem reads that make otherwise portable test code local-evidence-only. */
const LOCAL_EVIDENCE_TEXT_DEPENDENCIES = [
  { path: 'scripts/fixtures/article5_canonical.json', test: /article5_canonical\.json/, reason: 'Locally captured canonical corpus snapshot; never synced.' },
  { path: '../data-sample-articles/sample-articles.json', test: /data-sample-articles[/\\]sample-articles\.json/, reason: 'External private article corpus; never synced.' },
  { path: 'storage/masters/audit_prod_articles_dump.json', test: /storage[/\\]masters[/\\]audit_prod_articles_dump\.json/, reason: 'Local production audit corpus snapshot required by UTLIS; never synced.' },
  { path: 'storage/masters/audit_staging_articles_dump.json', test: /storage[/\\]masters[/\\]audit_staging_articles_dump\.json/, reason: 'Local staging audit corpus snapshot required by UTLIS; never synced.' },
  { path: 'storage/masters/art10034/evidence_pack.json', test: /storage[/\\]masters[/\\]art10034[/\\]evidence_pack\.json/, reason: 'Local article evidence pack required by UTLIS; never synced.' },
  { path: 'docs/shared-memory/02-verified-knowledge/material-benchmarks.md', test: /material-benchmarks\.md/, reason: 'Owner-local verified knowledge required by staff test; never synced.' }
];
/** Runtime entry points that the hosted runner actually executes. */
const DEPLOYABLE_ENTRY_POINTS = [
  'src/lib/article/human-quality.ts',
  'src/lib/editorial/bilingual-normalizer.ts',
  'src/lib/editorial/olci-experience-writeback.ts',
  'src/lib/editorial/staff-experience-brief.ts',
  'src/lib/editorial/topic-lifecycle-adapter.ts',
  'src/lib/editorial/article-definition-of-done.ts',
  'src/lib/editorial/editorial-runtime.ts',
  'src/lib/editorial/test-seam-guard.ts',
  'src/lib/editorial/paid-execution-authorization.ts',
  'scripts/hermes-eu-autonomous-runner.mjs'
];

/** Test suites/fixtures verified portable on the hosted runtime. */
const HOSTED_PORTABLE_TEST_ENTRY_POINTS = [
  'scripts/fixtures/test-host-attestation.mjs',
  'scripts/test-canonical-runner-parameterization.mjs',
  'scripts/test-olci-writeback.js',
  'scripts/test-staff-experience-brief.js',
  'scripts/test-boundary-negative.js',
  'scripts/test-editorial-grounding-generalization-v2.js',
  'scripts/test-text-only-boundary.mjs',
  'scripts/test-integrity-and-editorial-remediation.mjs',
  'scripts/test-execution-integrity-governance.mjs'
];

/** Local regression suites that require private/local evidence; never sync. */
const NON_PORTABLE_TEST_ENTRY_POINTS = [
  'scripts/test-editorial-pipeline-integrity.js',
  'scripts/test-utlis-v1.mjs',
  'scripts/test-staff-knowledge-consumption.js'
];

const IMPORT_PATTERNS = [
  /(?:from|import|require)\s*\(?\s*['"]([^'"]+)['"]/g,
  /await\s+import\s*\(\s*['"]([^'"]+)['"]\s*\)/g
];

function toPosix(p) {
  return p.split(path.sep).join('/');
}

function relOf(absOrRel) {
  return toPosix(path.relative(ROOT, path.resolve(ROOT, absOrRel)));
}

function evidenceReasonFor(rel) {
  for (const rule of LOCAL_EVIDENCE_REASONS) {
    if (rule.test.test(rel)) return rule.reason;
  }
  return null;
}

/**
 * Three-class classification. Order matters: local evidence is decided first so
 * a corpus file under scripts/ can never be mistaken for code.
 */
function classify(rel) {
  const p = toPosix(rel);
  if (p.startsWith('../')) {
    return { classification: 'LOCAL_EVIDENCE', reason: 'Path resolves outside the repository (external corpus or local machine state).' };
  }
  const exactReason = LOCAL_EVIDENCE_EXACT.get(p);
  if (exactReason) return { classification: 'LOCAL_EVIDENCE', reason: exactReason };
  if (LOCAL_EVIDENCE_PREFIXES.some((prefix) => p.startsWith(prefix))) {
    return { classification: 'LOCAL_EVIDENCE', reason: 'Local state/evidence root; never synced to the hosted runner.' };
  }
  const ruleReason = evidenceReasonFor(p);
  if (ruleReason) return { classification: 'LOCAL_EVIDENCE', reason: ruleReason };

  if (/^scripts\/fixtures\//.test(p) || /^scripts\/test-[^/]+\.(?:mjs|js|ts)$/.test(p)) {
    return { classification: 'HOSTED_PORTABLE_TEST', reason: null };
  }
  if (DEPLOYABLE_ROOTS.some((prefix) => p.startsWith(prefix))) {
    return { classification: 'DEPLOYABLE', reason: null };
  }
  return { classification: 'OUT_OF_SCOPE', reason: 'Not under a deployable or evidence root; not part of the release.' };
}

function resolveImport(spec, fromFile) {
  if (!spec.startsWith('.')) return null;
  const base = path.resolve(path.dirname(fromFile), spec);
  const candidates = [
    base,
    `${base}.ts`,
    `${base}.js`,
    `${base}.mjs`,
    `${base}.tsx`,
    path.join(base, 'index.ts'),
    path.join(base, 'index.js')
  ];
  // TypeScript sources are imported with a .js specifier in this repo.
  if (base.endsWith('.js')) candidates.unshift(base.replace(/\.js$/, '.ts'));

  for (const candidate of candidates) {
    if (fs.existsSync(candidate) && fs.statSync(candidate).isFile()) return candidate;
  }
  return null;
}

function scanImports(file, text) {
  const found = new Set();
  for (const pattern of IMPORT_PATTERNS) {
    pattern.lastIndex = 0;
    let match;
    while ((match = pattern.exec(text)) !== null) {
      const resolved = resolveImport(match[1], file);
      if (resolved) found.add(resolved);
    }
  }
  return [...found];
}

/** Text sniffing for evidence that is read via fs, not imported. */
function scanEvidenceReferences(text) {
  const found = new Set();
  for (const rule of LOCAL_EVIDENCE_REASONS) {
    if (rule.test.test(text)) found.add(rule.reason);
  }
  if (/article5_canonical/.test(text)) {
    found.add('Locally captured Article 5 canonical snapshot.');
  }
  if (/data-sample-articles/.test(text)) {
    found.add('External private article corpus (local only).');
  }
  return [...found];
}

function gitObjectId(relPath) {
  try {
    return execFileSync('git', ['rev-parse', `${BASELINE}:${relPath}`], {
      cwd: ROOT,
      encoding: 'utf8',
      stdio: ['ignore', 'pipe', 'ignore']
    }).trim();
  } catch {
    return null;
  }
}

function workingBlobId(relPath) {
  try {
    return execFileSync('git', ['hash-object', `--path=${relPath}`, relPath], {
      cwd: ROOT,
      encoding: 'utf8',
      stdio: ['ignore', 'pipe', 'ignore']
    }).trim();
  } catch {
    return null;
  }
}

const visited = new Map();
const evidence = new Map();
const queue = [...DEPLOYABLE_ENTRY_POINTS, ...HOSTED_PORTABLE_TEST_ENTRY_POINTS, ...NON_PORTABLE_TEST_ENTRY_POINTS];
const missingDeployable = [];
const missingTests = [];

function recordEvidence(rel, reason, referencedBy) {
  const existing = evidence.get(rel) || { path: rel, reason, referenced_by: new Set() };
  if (referencedBy) existing.referenced_by.add(referencedBy);
  evidence.set(rel, existing);
}

while (queue.length > 0) {
  const relEntry = queue.shift();
  if (visited.has(relEntry)) continue;

  const abs = path.resolve(ROOT, relEntry);
  const { classification, reason } = classify(relEntry);

  if (classification === 'LOCAL_EVIDENCE') {
    // Recorded as a rejected dependency, never traversed (corpora and local
    // databases must not be scanned or shipped).
    recordEvidence(relEntry, reason, null);
    visited.set(relEntry, { status: 'REJECTED_LOCAL_EVIDENCE' });
    continue;
  }

  if (!fs.existsSync(abs)) {
    if (classification === 'DEPLOYABLE') {
      missingDeployable.push(relEntry);
      visited.set(relEntry, { status: 'MISSING' });
    } else if (classification === 'HOSTED_PORTABLE_TEST') {
      missingTests.push(relEntry);
      visited.set(relEntry, { status: 'MISSING' });
    }
    continue;
  }

  const content = fs.readFileSync(abs);
  const text = content.toString('utf8');
  const baselineId = gitObjectId(relEntry);
  const currentId = workingBlobId(relEntry);

  let changeKind;
  if (!baselineId) changeKind = 'NEW_VS_BASELINE';
  else if (baselineId !== currentId) changeKind = 'MODIFIED_VS_BASELINE';
  else changeKind = 'UNCHANGED_VS_BASELINE';

  const localEvidenceRefs = scanEvidenceReferences(text);
  const textEvidenceDependencies = LOCAL_EVIDENCE_TEXT_DEPENDENCIES.filter((dependency) => dependency.test.test(text));
  for (const dependency of textEvidenceDependencies) {
    recordEvidence(dependency.path, dependency.reason, relEntry);
  }
  const evidenceDependencyLabels = [
    ...localEvidenceRefs,
    ...textEvidenceDependencies.map((dependency) => `${dependency.path}: ${dependency.reason}`)
  ];

  visited.set(relEntry, {
    path: relEntry,
    classification,
    change: changeKind,
    bytes: content.length,
    sha256: createHash('sha256').update(content).digest('hex'),
    evidence_dependencies: evidenceDependencyLabels,
    hosted_portable: classification === 'HOSTED_PORTABLE_TEST' ? evidenceDependencyLabels.length === 0 : undefined
  });

  for (const dep of scanImports(abs, text)) {
    const relDep = relOf(dep);
    if (visited.has(relDep)) continue;
    const depClass = classify(relDep).classification;
    if (depClass === 'LOCAL_EVIDENCE') {
      recordEvidence(relDep, classify(relDep).reason, relEntry);
      visited.set(relDep, { status: 'REJECTED_LOCAL_EVIDENCE' });
      continue;
    }
    queue.push(relDep);
  }
}

const files = [...visited.values()].filter((f) => f.path && f.classification !== 'LOCAL_EVIDENCE');
files.sort((a, b) => a.path.localeCompare(b.path));

const deployableFiles = files.filter((f) => f.classification === 'DEPLOYABLE');
const hostedTests = files.filter((f) => f.classification === 'HOSTED_PORTABLE_TEST');
const localEvidence = [...evidence.values()]
  .map((entry) => ({ ...entry, referenced_by: [...entry.referenced_by].sort() }))
  .sort((a, b) => a.path.localeCompare(b.path));

const counts = files.reduce((acc, f) => {
  acc.change[f.change] = (acc.change[f.change] || 0) + 1;
  return acc;
}, { change: {} });

/**
 * Deterministic negative control: the three canonical local-evidence shapes
 * must classify as LOCAL_EVIDENCE. This is the rejection proof that does not
 * depend on what any particular entry point happens to import.
 */
const CLASSIFIER_SELF_CHECK_PATHS = [
  '.wrangler/state/v3/d1/miniflare-D1DatabaseObject/local.sqlite',
  '../data-sample-articles/article-9993.md',
  'scripts/fixtures/article5_canonical.json'
];
const classifierSelfCheck = CLASSIFIER_SELF_CHECK_PATHS.map((p) => ({
  path: p,
  classification: classify(p).classification,
  reason: classify(p).reason
}));
const classifierSelfCheckPassed = classifierSelfCheck.every((entry) => entry.classification === 'LOCAL_EVIDENCE');

const portableTests = hostedTests.filter((f) => f.hosted_portable === true);
const shippablePaths = new Set([...deployableFiles, ...portableTests].map((f) => f.path));
const leakedEvidence = localEvidence.filter((entry) => shippablePaths.has(entry.path));
const nonPortableTests = hostedTests.filter((f) => f.hosted_portable === false);

const manifest = {
  manifest_version: 2,
  generated_at: new Date().toISOString(),
  baseline_commit: BASELINE,
  workspace: toPosix(ROOT),
  classes: {
    DEPLOYABLE: 'Runtime code the hosted runner executes. Sync only these.',
    HOSTED_PORTABLE_TEST: 'Test suites/fixtures that can run on the hosted Node runtime without local evidence.',
    LOCAL_EVIDENCE: 'Local-only files (D1 databases, .wrangler state, private corpora, captured snapshots). NEVER sync.'
  },
  deployable_roots: DEPLOYABLE_ROOTS,
  local_evidence_roots: LOCAL_EVIDENCE_PREFIXES,
  declared_local_evidence: CLASSIFIER_SELF_CHECK_PATHS.map((p, i) => classifierSelfCheck[i]),
  note: 'Snapshot/evidence artifacts are NEVER deployable. A file being changed does not make it shippable.',
  entry_points: {
    deployable: DEPLOYABLE_ENTRY_POINTS,
    hosted_portable_tests: HOSTED_PORTABLE_TEST_ENTRY_POINTS,
    non_portable_tests: NON_PORTABLE_TEST_ENTRY_POINTS
  },
  missing_deployable_entries: missingDeployable,
  missing_test_entries: missingTests,
  leak_check: {
    passed: leakedEvidence.length === 0,
    leaked_evidence_paths: leakedEvidence.map((entry) => entry.path)
  },
  classifier_self_check: {
    passed: classifierSelfCheckPassed,
    cases: classifierSelfCheck
  },
  counts: {
    files_in_closure: files.length,
    deployable: deployableFiles.length,
    hosted_portable_tests: portableTests.length,
    non_portable_tests: nonPortableTests.length,
    local_evidence_required: localEvidence.length,
    change: counts.change
  },
  deployable_files: deployableFiles,
  hosted_portable_tests: portableTests,
  non_portable_tests: nonPortableTests,
  local_evidence_required: localEvidence
};

fs.mkdirSync(OUT_DIR, { recursive: true });
const jsonPath = path.join(OUT_DIR, 'remediation-manifest.json');
fs.writeFileSync(jsonPath, `${JSON.stringify(manifest, null, 2)}\n`, 'utf8');

const lines = [
  '# Remediation Release Manifest',
  '',
  `Baseline: \`${BASELINE}\`  `,
  `Generated: ${manifest.generated_at}  `,
  `Deployable: **${deployableFiles.length}** · Hosted-portable tests: **${portableTests.length}** · Non-portable tests: **${nonPortableTests.length}** · Local evidence (never sync): **${localEvidence.length}**`,
  '',
  `New vs baseline: ${counts.change.NEW_VS_BASELINE || 0} · Modified: ${counts.change.MODIFIED_VS_BASELINE || 0} · Unchanged: ${counts.change.UNCHANGED_VS_BASELINE || 0}`,
  `Leak check: ${manifest.leak_check.passed ? 'PASS (no local evidence in shippable classes)' : 'FAIL'}`,
  `Classifier self-check: ${classifierSelfCheckPassed ? 'PASS (local evidence is rejected)' : 'FAIL'}`,
  '',
  '## Declared local-evidence shapes (rejected by classification)',
  '',
  ...classifierSelfCheck.map((entry) => `- \`${entry.path}\` → **${entry.classification}** — ${entry.reason}`),
  '',
  '## Deployable files (safe to sync)',
  '',
  '| Path | Change | Bytes | SHA-256 (first 16) |',
  '| --- | --- | ---: | --- |',
  ...deployableFiles.map((f) => `| \`${f.path}\` | ${f.change} | ${f.bytes} | \`${f.sha256.slice(0, 16)}\` |`),
  '',
  '## Hosted-portable tests',
  '',
  '| Path | Change |',
  '| --- | --- |',
  ...portableTests.map((f) => `| \`${f.path}\` | ${f.change} |`),
  '',
  '## Local evidence (never sync)',
  '',
  ...(localEvidence.length === 0
    ? ['- none']
    : localEvidence.map((entry) => `- \`${entry.path}\` — ${entry.reason}${entry.referenced_by.length > 0 ? ` (referenced by ${entry.referenced_by.map((p) => `\`${p}\``).join(', ')})` : ''}`)),
  '',
  '## Non-portable tests (cannot run hosted without local evidence)',
  '',
  ...(nonPortableTests.length === 0
    ? ['- none']
    : nonPortableTests.map((f) => `- \`${f.path}\` — needs ${f.evidence_dependencies.join('; ')}`))
];

if (missingDeployable.length > 0) {
  lines.push('', '## Missing deployable entry points', '', ...missingDeployable.map((m) => `- \`${m}\``));
}
if (missingTests.length > 0) {
  lines.push('', '## Missing test entry points', '', ...missingTests.map((m) => `- \`${m}\``));
}

const mdPath = path.join(OUT_DIR, 'remediation-manifest.md');
fs.writeFileSync(mdPath, `${lines.join('\n')}\n`, 'utf8');

console.log('===========================================================');
console.log('REMEDIATION RELEASE MANIFEST');
console.log('===========================================================');
console.log(`Baseline commit      : ${BASELINE}`);
console.log(`Files in closure     : ${files.length}`);
console.log(`  deployable         : ${deployableFiles.length}`);
console.log(`  hosted-portable    : ${portableTests.length}`);
console.log(`  non-portable       : ${nonPortableTests.length}`);
console.log(`  local evidence     : ${localEvidence.length} (never synced)`);
console.log(`  new vs baseline    : ${counts.change.NEW_VS_BASELINE || 0}`);
console.log(`  modified vs base   : ${counts.change.MODIFIED_VS_BASELINE || 0}`);
console.log(`  unchanged vs base  : ${counts.change.UNCHANGED_VS_BASELINE || 0}`);
console.log(`Leak check           : ${manifest.leak_check.passed ? 'PASS' : 'FAIL'}`);
console.log(`Classifier self-check: ${classifierSelfCheckPassed ? 'PASS' : 'FAIL'}`);
console.log(`Missing deployable   : ${missingDeployable.length}`);
console.log(`Missing test entries : ${missingTests.length}`);
console.log(`Manifest JSON        : ${toPosix(path.relative(ROOT, jsonPath))}`);
console.log(`Manifest Markdown    : ${toPosix(path.relative(ROOT, mdPath))}`);
process.exit(missingDeployable.length > 0 || !manifest.leak_check.passed || !classifierSelfCheckPassed ? 1 : 0);
