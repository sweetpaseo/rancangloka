import fs from 'node:fs';
import path from 'node:path';
import { evaluateArticleDoD } from '../src/lib/editorial/article-definition-of-done.ts';

const rootDir = process.cwd();
const mdPath = path.resolve(rootDir, 'scripts/content-bootstrap/batch-2-morning-production/article-01-insulasi-foil-atap.md');
const contentMd = fs.readFileSync(mdPath, 'utf8');

// Candidate & Asset details
const input = {
  id: 11,
  slug: 'insulasi-aluminium-foil-atap-rumah-tropis-efektivitas-dan-cara-pasang',
  title: 'Insulasi Aluminium Foil Bawah Atap: Kapan Benar-Benar Berfungsi dan Kapan Menjadi Pengeluaran Sia-sia?',
  description: 'Insulasi aluminium foil efektif meredam panas jika dipasang dengan celah udara yang memadai. Pelajari cara kerja radiasi vs konduksi dan kesalahan umum pemasangannya.',
  focus_keyword: 'insulasi aluminium foil atap',
  category_id: 1,
  author_id: 3,
  key_takeaways: JSON.stringify([
    'Aluminium foil bekerja memantulkan radiasi panas, bukan menghambat konduksi seperti insulasi massal tebal.',
    'Celah udara (air space) yang memadai di depan permukaan reflektif adalah syarat mutlak agar fungsi pemantulan radiasi aktif.',
    'Rongga atap tetap membutuhkan ventilasi silang (seperti sopi-sopi) agar panas tidak terakumulasi dan menembus plafon.'
  ]),
  content_md: contentMd,
  featured_image: '/media/articles/10012/derivatives/art10012_cover_kling_watermarked.webp',
  image_alt: 'Ilustrasi editorial pemasangan lembaran insulasi aluminium foil (radiant barrier) di atas kaso baja ringan dan dikunci oleh reng pada rangka atap miring rumah tropis.',
  approved_photos: {
    cover_approved: true,
    inline_approved_count: 2
  },
  owner_approval: {
    is_approved: false, // Visual approved, Editorial manuscript approval strictly pending
    reapproval_required: false
  },
  status: 'draft',
  manual_hold: 1
};

const result = evaluateArticleDoD(input);

console.log('================================================================');
console.log('📋 CANONICAL DoD EVALUATION RESULT: ARTICLE #10012');
console.log('================================================================');
console.log(`Gate A (Editorial Quality Score) : ${result.gateA.score}% (${result.gateA.passed ? 'PASSED' : 'BLOCKED'})`);
console.log(`Gate B (Media Readiness Status)  : ${result.gateB.passed ? 'PASSED' : 'BLOCKED'} (Score: ${result.gateB.score}%)`);
console.log(`Gate B Checks Detail             :`);
result.gateB.checks.forEach(c => console.log(`   - [${c.status}] ${c.id}: ${c.message}`));
console.log(`Owner Authorization              : ${result.ownerAuthorization.isAuthorized ? 'AUTHORIZED' : 'HELD (manual_hold = 1)'}`);
console.log(`Publication Readiness            : ${result.isPublicationReady ? 'READY' : 'STRICTLY BLOCKED (SAFETY INVARIANT)'}`);
console.log(`Next Action Required             : ${result.nextAction}`);

fs.writeFileSync(
  path.resolve(rootDir, 'storage/masters/art10012/dod_evaluation_result.json'),
  JSON.stringify(result, null, 2),
  'utf8'
);
