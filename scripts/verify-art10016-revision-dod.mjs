import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { evaluateArticleDoD } from '../src/lib/editorial/article-definition-of-done.ts';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);
const rootDir = path.resolve(__dirname, '..');

const revisedMd = fs.readFileSync(path.resolve(rootDir, 'storage/masters/art10016/manuscript_art10016_revised.md'), 'utf8');

const dodRes = evaluateArticleDoD({
  id: 16,
  slug: 'perbandingan-kanopi-alderon-polikarbonat-dan-kaca-tempered',
  title: 'Memilih Kanopi Teras: Alderon UPVC, Polikarbonat Solid, atau Kaca Tempered Laminated?',
  description: 'Bingung memilih kanopi alderon vs polikarbonat vs kaca tempered? Pahami perbedaan peredaman suara, bobot struktur, dan transmisi cahaya untuk teras rumahmu.',
  content_md: revisedMd,
  focus_keyword: 'kanopi alderon vs polikarbonat vs kaca tempered',
  key_takeaways: [
    'Alderon UPVC berongga ganda efektif meredam getaran suara hujan dan panas matahari, namun bersifat opak sehingga memblokir cahaya alami ke ruang dalam.',
    'Polikarbonat solid berbobot ringan dan meloloskan cahaya melimpah, namun wajib memiliki lapisan ko-ekstrusi anti-UV agar tidak cepat getas dan buram.',
    'Kaca tempered laminated menawarkan kejernihan kristal mewah dan aman dari risiko berhamburan, tetapi berbobot mati berat (25–30 kg/m²) dan menuntut sealant netral anti-delaminasi.',
    'Kemiringan kanopi Alderon bergelombang disarankan minimal 10 derajat oleh pabrikan untuk mencegah aliran balik air saat hujan lebat disertai angin.'
  ],
  status: 'draft',
  manual_hold: 1,
  has_editorial_approval: false,
  enforce_sentence_keywords: true
});

console.log('=== GATE A EVALUATION ===');
console.log('Status:', dodRes.gateA.status);
console.log('Score :', dodRes.gateA.score + '%');
console.log('Checks:');
for (const c of dodRes.gateA.checks) {
  console.log(`- [${c.id}] [${c.status}] ${c.name}: ${c.message}`);
}

console.log('\n=== GATE B EVALUATION ===');
console.log('Status:', dodRes.gateB.status);
console.log('Score :', dodRes.gateB.score + '%');
for (const c of dodRes.gateB.checks) {
  console.log(`- [${c.id}] [${c.status}] ${c.name}: ${c.message}`);
}

if (dodRes.gateA.status !== 'PASS') {
  console.error('\n❌ Gate A failed!');
  process.exit(1);
} else {
  console.log('\n✅ Gate A passed with 100% compliance!');
}
