import fs from 'node:fs';
import path from 'node:path';

/**
 * Capability Wiring & Operational Status Audit (F-05 remediation).
 *
 * Previously this script printed "ALL 14 CAPABILITIES ACTIVELY WIRED (100% PASS)"
 * based purely on import-string presence. That was misleading: an imported
 * function is NOT an operational capability.
 *
 * This version distinguishes six evidence levels per capability module:
 *
 *   MODULE_EXISTS          - the source file exists on disk.
 *   IMPORT_CONNECTED       - at least one declared consumer imports the module.
 *   ENTRYPOINT_CONNECTED   - one of the consumers is a real production entrypoint
 *                            (route, page, runner, or service invoked at runtime),
 *                            not merely a barrel/self-reference.
 *   INVOCATION_TESTED      - a test file references the module (behavioural tests
 *                            may exist). This does NOT prove it was executed.
 *   RUNTIME_VERIFIED       - requires explicit runtime evidence. This static
 *                            audit CANNOT assert it; it is reported as NO_EVIDENCE.
 *   NOT_EXECUTED           - imported somewhere but not reachable from a real
 *                            production entrypoint.
 *
 * Exit code is 0 for the audit itself (it always produces a report) but the
 * final RESULT line is non-misleading and never claims a blanket 100% PASS.
 */

const rootDir = process.cwd();

// A "production entrypoint" is a file that is actually invoked in the running
// system: Astro pages, API routes, the autonomous runner, or *workflow modules
// that the runner invokes*. Barrel/index files and self-references are NOT.
const ENTRYPOINT_PATTERNS = [
  /^src\/pages\//,
  /^scripts\/hermes-eu-autonomous-runner\.mjs$/,
  /^scripts\/[a-z0-9-]*(runner|dispatch|worker)[a-z0-9-]*\.(mjs|js)$/,
  // Workflow modules that the autonomous runner dynamically imports.
  /^src\/lib\/editorial\/(autonomous-workflow|editorial-runtime|irwan-research-runtime|maya-seon-topic-gate)\.ts$/
];
const NON_ENTRYPOINT = [
  /\/index\.ts$/,
  /\.mjs$/ // default non-entry unless matched above
];

function isProductionEntrypoint(rel) {
  return ENTRYPOINT_PATTERNS.some((re) => re.test(rel));
}

function isBarrelOrSelf(rel, sourceFile) {
  return rel === sourceFile || /\/index\.ts$/.test(rel);
}

const capabilities = [
  {
    name: '1. Maya & EPIS (Topic Registry & Planner)',
    file: 'src/lib/editorial/topic-registry-service.ts',
    consumers: [
      'src/lib/editorial/seon-topic-selector.ts',
      'src/pages/api/admin/posts.ts',
      'src/lib/editorial/maya-seon-topic-gate.ts'
    ]
  },
  {
    name: '2. UTLIS (Topic Lifecycle & Selection)',
    file: 'src/lib/editorial/topic-lifecycle-contracts.ts',
    consumers: [
      'src/lib/editorial/topic-registry-service.ts',
      'src/lib/editorial/duplicate-prevention-service.ts'
    ]
  },
  {
    name: '3. OLCI (Operational Learning & Continuous Improvement)',
    file: 'src/lib/editorial/olci-contracts.ts',
    consumers: ['src/lib/editorial/olci-manager.ts']
  },
  {
    name: '4. Primary & Second Brain (Shared Memory Adapter)',
    file: 'src/lib/editorial/shared-memory-adapter.ts',
    consumers: [
      'src/lib/editorial/master-editorial-orchestrator.ts',
      'src/lib/editorial/autonomous-workflow.ts'
    ]
  },
  {
    name: '5. L5 Conversational Editorial & Anti-Slop',
    file: 'src/lib/editorial/nadia-reader-voice.ts',
    consumers: [
      'src/lib/editorial/master-editorial-orchestrator.ts',
      'src/lib/editorial/autonomous-workflow.ts',
      'scripts/hermes-eu-autonomous-runner.mjs'
    ]
  },
  {
    name: '6. Joko Writing Engine (DEC-09 Strict Boundary)',
    file: 'src/lib/editorial/joko-prompt-builder.ts',
    consumers: [
      'src/lib/editorial/master-editorial-orchestrator.ts',
      'src/lib/editorial/autonomous-workflow.ts',
      'src/lib/editorial/article-definition-of-done.ts'
    ]
  },
  {
    name: '7. Nadia Quality Rubric & Dynamic Storyboard',
    file: 'src/lib/editorial/nadia-visual-storyboard.ts',
    consumers: [
      'src/lib/editorial/master-editorial-orchestrator.ts',
      'src/lib/editorial/autonomous-workflow.ts',
      'scripts/hermes-eu-autonomous-runner.mjs'
    ]
  },
  {
    name: '8. Irwan Evidence Standards & Provenance',
    file: 'src/lib/editorial/irwan-live-evidence-acquirer.ts',
    consumers: ['src/lib/editorial/master-editorial-orchestrator.ts']
  },
  {
    name: '9. Budi Visual Quality & Object-First Policy',
    file: 'src/lib/editorial/object-first-visual-policy.ts',
    consumers: [
      'src/lib/editorial/article-definition-of-done.ts',
      'src/lib/editorial/master-editorial-orchestrator.ts'
    ]
  },
  {
    name: '10. Sari Browser Verification (CDP / Headless)',
    file: 'src/lib/editorial/sari-browser-verification.ts',
    consumers: ['scripts/diagnostic-sumopod-hermes.sh']
  },
  {
    name: '11. Canonical Modular Assembly (Gate B.8, LKG)',
    file: 'src/lib/editorial/modular/completeness-contract.ts',
    consumers: [
      'src/lib/editorial/master-editorial-orchestrator.ts',
      'scripts/test-article-integrity-regression-suite.mjs'
    ]
  },
  {
    name: '12. Article Definition of Done (DoD v1.0)',
    file: 'src/lib/editorial/article-definition-of-done.ts',
    consumers: [
      'src/lib/publication/service.ts',
      'scripts/test-article-integrity-regression-suite.mjs'
    ]
  },
  {
    name: '13. Publication Pipeline & Editorial Review',
    file: 'src/lib/publication/editorial-review-service.ts',
    consumers: ['src/pages/api/admin/publication/publish/control.ts']
  },
  {
    name: '14. Decision Platform (TypeSafe Jev Shadow)',
    file: 'src/lib/decision/decision-router.ts',
    consumers: [
      'src/lib/decision/index.ts',
      'src/lib/decision/shadow-collector.ts',
      'src/lib/editorial/autonomous-workflow.ts'
    ]
  }
];

function classify(cap) {
  const fullPath = path.join(rootDir, cap.file);
  if (!fs.existsSync(fullPath)) {
    return { levels: ['MODULE_MISSING'], entrypointConnected: false };
  }

  const baseName = path.basename(cap.file, path.extname(cap.file));
  const levels = ['MODULE_EXISTS'];
  let importConnected = false;
  let entrypointConnected = false;
  const consumerNotes = [];

  for (const consumer of cap.consumers) {
    const consumerPath = path.join(rootDir, consumer);
    if (!fs.existsSync(consumerPath)) {
      consumerNotes.push(`consumer missing: ${consumer}`);
      continue;
    }
    const cc = fs.readFileSync(consumerPath, 'utf8');
    const imported = cc.includes(baseName) || cc.includes(cap.file);
    if (!imported) {
      // Reachability via barrel: consumer imports a directory barrel (e.g.
      // '../decision/index.ts') that re-exports this module.
      const dir = path.dirname(cap.file).replace(/\\/g, '/');
      const importsBarrel =
        cc.includes(`${dir}/index.ts`) ||
        cc.includes(`${dir}/index`) ||
        (cap.file.startsWith('src/lib/decision/') && cc.includes('../decision'));
      if (importsBarrel) {
        importConnected = true;
        const reachable = isProductionEntrypoint(consumer) && !isBarrelOrSelf(consumer, cap.file);
        consumerNotes.push(`${reachable ? 'ENTRYPOINT' : 'import-only'} (via barrel): ${consumer}`);
        if (reachable) entrypointConnected = true;
        continue;
      }
      consumerNotes.push(`NOT imported: ${consumer}`);
      continue;
    }
    importConnected = true;
    const reachable = isProductionEntrypoint(consumer) && !isBarrelOrSelf(consumer, cap.file);
    consumerNotes.push(`${reachable ? 'ENTRYPOINT' : 'import-only'}: ${consumer}`);
    if (reachable) entrypointConnected = true;
  }

  if (importConnected) levels.push('IMPORT_CONNECTED');
  if (entrypointConnected) levels.push('ENTRYPOINT_CONNECTED');

  // INVOCATION_TESTED: does any test file reference the module?
  const scriptsDir = path.join(rootDir, 'scripts');
  let invocationTested = false;
  if (fs.existsSync(scriptsDir)) {
    for (const f of fs.readdirSync(scriptsDir)) {
      if (!/\.(mjs|js)$/.test(f)) continue;
      if (!/^test-/.test(f) && !/regression/.test(f)) continue;
      try {
        const tc = fs.readFileSync(path.join(scriptsDir, f), 'utf8');
        if (tc.includes(baseName) || tc.includes(cap.file)) {
          invocationTested = true;
          break;
        }
      } catch {}
    }
  }
  if (invocationTested) levels.push('INVOCATION_TESTED');

  // RUNTIME_VERIFIED: static audit cannot prove this.
  levels.push('RUNTIME_VERIFIED:NO_EVIDENCE');

  if (!entrypointConnected) levels.push('NOT_EXECUTED');

  return { levels, entrypointConnected, consumerNotes };
}

console.log('================================================================');
console.log('🔗 CAPABILITY WIRING & OPERATIONAL STATUS AUDIT (F-05 honest)');
console.log('================================================================');
console.log('Evidence levels: MODULE_EXISTS < IMPORT_CONNECTED < ENTRYPOINT_CONNECTED');
console.log('                 < INVOCATION_TESTED < RUNTIME_VERIFIED (needs real evidence)');
console.log('================================================================');

let entrypointCount = 0;
let importOnlyCount = 0;

for (const cap of capabilities) {
  const r = classify(cap);
  const label = r.entrypointConnected
    ? 'ENTRYPOINT_CONNECTED'
    : r.levels.includes('IMPORT_CONNECTED')
      ? 'IMPORT_ONLY (NOT_EXECUTED at production entrypoint)'
      : 'NOT_CONNECTED';
  if (r.entrypointConnected) entrypointCount++;
  else if (r.levels.includes('IMPORT_CONNECTED')) importOnlyCount++;

  console.log(`${r.entrypointConnected ? '✅' : '⚠️ '} ${cap.name}`);
  console.log(`   Source: ${cap.file}`);
  console.log(`   Status: ${label}`);
  console.log(`   Levels: ${r.levels.filter((l) => !l.startsWith('RUNTIME_VERIFIED')).join(' → ')}`);
  if (r.consumerNotes) for (const n of r.consumerNotes) console.log(`     · ${n}`);
}

console.log('================================================================');
console.log(`RESULT: ${entrypointCount}/${capabilities.length} capabilities reach a production entrypoint.`);
console.log(`        ${importOnlyCount} are import-only (NOT_EXECUTED at a real entrypoint).`);
console.log('        RUNTIME_VERIFIED is NOT asserted by this static audit; it requires');
console.log('        genuine execution evidence (see runtime-proof scripts).');
console.log('================================================================');