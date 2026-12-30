/**
 * CLI runner for Digen AI image generation (`https://agent.digen.ai/en/docs`).
 *
 * Usage:
 *   node scripts/generate-digen-image.mjs --check
 *   node scripts/generate-digen-image.mjs --prompt "..." --out "path/to/image.jpg" [--skill-id 123 --skill-name "..."]
 */

import fs from 'node:fs';
import path from 'node:path';
import { createRequire } from 'node:module';
import { registerHooks } from 'node:module';

registerHooks({
  resolve(specifier, context, next) {
    if (specifier.startsWith('.') && context.parentURL && !/\.(ts|js|mjs|json)$/.test(specifier)) {
      const url = new URL(specifier + '.ts', context.parentURL);
      if (fs.existsSync(url)) return next(url.href, context);
    }
    return next(specifier, context);
  }
});

const require = createRequire('d:/antigravity/rancangloka/rancangloka-astro/package.json');
const sharp = require('sharp');
const { DigenImageAdapter, resolveDigenApiKey } = await import('../src/lib/media/digen-image-adapter.ts');

const args = process.argv.slice(2);
const getArg = (flag) => {
  const idx = args.indexOf(flag);
  return idx !== -1 && idx + 1 < args.length ? args[idx + 1] : null;
};
const hasFlag = (flag) => args.includes(flag);

const isCheck = hasFlag('--check') || hasFlag('--skills');
const prompt = getArg('--prompt');
const outPath = getArg('--out');
const skillIdRaw = getArg('--skill-id');
const skillName = getArg('--skill-name') || undefined;
const aspectRatio = getArg('--aspect-ratio') || '16:9';
const installFirst = hasFlag('--install');

if (!resolveDigenApiKey()) {
  console.error('ERROR: DIGEN_API_KEY tidak ditemukan. Tambahkan DIGEN_API_KEY=digen_... di d:\\antigravity\\rancangloka\\rancangloka-astro\\.env');
  process.exit(1);
}

const adapter = new DigenImageAdapter({
  skillId: skillIdRaw ? Number(skillIdRaw) : undefined,
  skillName
});

if (isCheck) {
  const [skills, active] = await Promise.all([
    adapter.listSkills(),
    adapter.getActiveTasks().catch(() => null)
  ]);
  console.log('DIGEN AUTH OK');
  console.log('Builtin skills:', JSON.stringify((skills?.builtin || []).map((s) => ({ id: s.id || s.skill_id, name: s.name || s.display_name, desc: s.description })), null, 2));
  console.log('Space skills:', JSON.stringify((skills?.space || []).map((s) => ({ id: s.id || s.skill_id, name: s.name || s.display_name })), null, 2));
  console.log('Active tasks:', JSON.stringify(active, null, 2));
  process.exit(0);
}

if (!prompt || !outPath) {
  console.error('Usage:\n  node scripts/generate-digen-image.mjs --check\n  node scripts/generate-digen-image.mjs --prompt "..." --out "path/to/image.jpg" [--skill-id 123 --skill-name "..."]');
  process.exit(1);
}

if (installFirst && skillIdRaw) {
  await adapter.installSkill(Number(skillIdRaw));
}

const result = await adapter.generate({
  request_id: `digen-${Date.now()}`,
  prompt,
  aspect_ratio: aspectRatio,
  purpose: 'editorial_gravy'
});

fs.mkdirSync(path.dirname(outPath), { recursive: true });
fs.writeFileSync(outPath, result.image_bytes);

const meta = await sharp(outPath).metadata();
console.log(JSON.stringify({
  ok: true,
  outPath,
  provider: result.provider,
  model: result.model,
  taskId: result.provider_request_id,
  mimeType: result.mime_type,
  width: meta.width,
  height: meta.height,
  bytes: result.byte_size,
  creditsConsumed: result.cost_metadata?.billed_units ?? null,
  latencyMs: result.latency_ms
}, null, 2));
