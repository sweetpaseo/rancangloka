import fs from 'node:fs';
import crypto from 'node:crypto';

const htmlPath = 'scripts/content-bootstrap/trials/article-c-owner-preview.html';
const mdPath = 'scripts/content-bootstrap/trials/article-c-mobile-formatted-candidate.md';
const manifestPath = 'scripts/content-bootstrap/manifests/article-c-visual-manifest.json';

const html = fs.readFileSync(htmlPath, 'utf8');
const md = fs.readFileSync(mdPath, 'utf8');
const manifest = JSON.parse(fs.readFileSync(manifestPath, 'utf8'));

// Check md hash
const hash = crypto.createHash('sha256').update(md).digest('hex');
console.log('1. Article MD Hash:', hash);
console.log('   Expected:        885b998073acecf5371d2b9dc3f7f65ba273bb59389b97473118bc49f924af78');
const hashMatch = (hash === '885b998073acecf5371d2b9dc3f7f65ba273bb59389b97473118bc49f924af78');
console.log('   MD Hash Match:  ', hashMatch);

// Strip HTML comments to test VISIBLE content only
const visibleHtml = html.replace(/<!--[\s\S]*?-->/g, '');

console.log('\n2. Visible Debug Strings Audit (in visible rendered HTML):');
const debugPatterns = [
  { name: 'Asset: ast_', regex: /Asset:\s*ast_/i },
  { name: 'SHA: hash', regex: /SHA:\s*[0-9a-f]{8}/i },
  { name: 'Rasio 16:9', regex: /Rasio 16:9/i },
  { name: 'WebP Teroptimasi', regex: /WebP Teroptimasi/i },
  { name: 'Dimensions 1200x675', regex: /1200\s*[×x]\s*675/i },
  { name: 'Dimensions 1315x660', regex: /1315\s*[×x]\s*660/i }
];

let leakFound = false;
for (const p of debugPatterns) {
  const match = visibleHtml.match(p.regex);
  console.log(`  Pattern "${p.name}" -> leaked in visible text: ${Boolean(match)}`);
  if (match) leakFound = true;
}

console.log('\n3. Caption Presence Audit:');
const captionMatches = [...visibleHtml.matchAll(/<figcaption[^>]*>([\s\S]*?)<\/figcaption>/gi)];
console.log(`  Figcaptions found: ${captionMatches.length}`);
captionMatches.forEach((m, i) => {
  const cleanCaption = m[1].replace(/<[^>]+>/g, '').trim();
  console.log(`  [Caption ${i+1}]: ${cleanCaption}`);
});

console.log('\n4. Manifest Internal Data Check:');
console.log(`  Manifest items count: ${manifest.visual_items.length}`);
for (const item of manifest.visual_items) {
  console.log(`  Slot: ${item.slot_key} -> Asset ID: ${item.asset_id} | SHA: ${item.sha256.substring(0, 16)}... | Dimensions: ${item.dimensions}`);
}

console.log('\n=======================================');
if (!leakFound && captionMatches.length === 4 && hashMatch) {
  console.log('✅ ALL AUDITS PASSED: PREVIEW METADATA CLEANED SUCCESSFULLY!');
} else {
  console.log('❌ AUDIT FAILED!');
  process.exit(1);
}
console.log('=======================================');
