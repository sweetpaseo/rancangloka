import fs from 'node:fs';
import path from 'node:path';
import { DatabaseSync } from 'node:sqlite';
import { parseArticleMarkdown } from '../src/lib/article/parser.ts';
import { renderArticleMarkdownSafely } from '../src/lib/article/renderer.ts';
import { generateContentHash, calculateReadingTime } from '../src/lib/seo.ts';
import { auditShortParagraphs } from '../src/lib/article/editorial-knowledge.ts';
import { evaluateReaderVoice } from '../src/lib/editorial/nadia-reader-voice.ts';
import { runJevQualitySupervision } from '../src/lib/editorial/jev-quality-supervision.ts';

const dbPath = '.wrangler/state/v3/d1/miniflare-D1DatabaseObject/37bd9da5950b040e71b09fbfd7ca57290acb451dcd5dc35acb02655fa75fa480.sqlite';
const db = new DatabaseSync(dbPath);

// 1. Safe Backup of current D1 record
const currentArticle = db.prepare('SELECT * FROM articles WHERE id = 10000').get();
if (!currentArticle) {
  console.error('ERROR: Article 10000 not found in D1');
  process.exit(1);
}
const backupDir = path.resolve('state/backups');
if (!fs.existsSync(backupDir)) fs.mkdirSync(backupDir, { recursive: true });
const backupPath = path.join(backupDir, 'article_10000_pre_short_paragraph_backup_' + Date.now() + '.json');
fs.writeFileSync(backupPath, JSON.stringify(currentArticle, null, 2), 'utf8');
console.log('✓ Backed up Article #10000 D1 record to:', backupPath);

// 2. Read and update candidate file
const candidatePath = 'scripts/content-bootstrap/trials/pilot-gpt6-luna-10000/candidate-art10000-final-corrected.md';
let text = fs.readFileSync(candidatePath, 'utf8');

const r1_old = 'Karena itu, saat menyusun denah, tentukan lebih dahulu dari mana udara masuk, ruang mana yang perlu dilewati, dan ke mana udara akan dibuang. Usahakan jalur tersebut tidak terputus oleh ruang tertutup, lemari besar, atau sekat penuh. Jika ruang tengah berada jauh dari fasad, bukaan menuju taman dalam atau bukaan tinggi yang terhubung ke udara luar dapat menjadi bagian dari strategi aliran udara.';
const r1_new = 'Karena itu, saat menyusun denah, tentukan lebih dahulu dari mana udara masuk, ruang mana yang perlu dilewati, dan ke mana udara akan dibuang. Usahakan jalur tersebut tidak terputus oleh ruang tertutup, lemari besar, atau sekat penuh.\n\nJika ruang tengah berada jauh dari fasad, bukaan menuju taman dalam atau bukaan tinggi yang terhubung ke udara luar dapat menjadi bagian dari strategi aliran udara.';

const r2_old = 'Berdasarkan data engineering ventilasi (seperti acuan CIBSE dan ASHRAE), kasa nyamuk kawat standar menambah tahanan gesek dan secara empiris memangkas luas bukaan efektif bersih (*net free area*) sekitar sepertiga hingga separuhnya (30%–50%). Ini adalah perkiraan empiris fisika bangunan, bukan ketentuan pasal hukum SNI. Karena itu, ukuran fisik kisi perlu dirancang lebih longgar daripada kebutuhan luas bersih yang ingin dicapai. Jangan menganggap luas bingkai sama dengan luas aliran udara setelah kasa dan bilah terpasang.';
const r2_new = 'Berdasarkan data engineering ventilasi (seperti acuan CIBSE dan ASHRAE), kasa nyamuk kawat standar menambah tahanan gesek dan secara empiris memangkas luas bukaan efektif bersih (*net free area*) sekitar sepertiga hingga separuhnya (30%–50%). Angka ini merupakan perkiraan empiris fisika bangunan, bukan ketentuan pasal hukum SNI.\n\nKarena itu, ukuran fisik kisi ventilasi perlu kamu rancang lebih longgar daripada kebutuhan luas bersih yang ingin dicapai. Jangan menganggap luas bingkai sama dengan luas aliran udara bebas setelah kasa dan bilah kisi terpasang.';

const r3_old = 'Pada kaveling sempit, ukuran inner court 1,5 × 2 meter atau 3 m² merupakan ilustrasi desain praktis yang umum dipakai arsitek untuk membagi grid struktur modul 3 meter. Perlu ditegaskan: angka 1,5 × 2 meter ini adalah panduan desain lapangan, bukan angka wajib dari pasal SNI. Ukuran ini bisa dipertimbangkan pada lahan seperti 5 × 12 meter atau 6 × 15 meter, tetapi tidak otomatis menjamin ruang di sekitarnya sejuk dan terang.';
const r3_new = 'Pada kaveling sempit, ukuran inner court 1,5 × 2 meter atau 3 m² merupakan ilustrasi desain praktis yang umum dipakai arsitek untuk membagi grid struktur modul 3 meter. Perlu ditegaskan bahwa angka 1,5 × 2 meter ini adalah panduan desain lapangan, bukan angka wajib dari pasal SNI.\n\nUkuran tersebut bisa kamu pertimbangkan pada lahan seperti 5 × 12 meter atau 6 × 15 meter. Namun, keberadaannya tidak otomatis menjamin ruang di sekitarnya langsung sejuk jika jalur bukaan atas dan ventilasi silang tidak saling terhubung.';

const r4_old = 'Bahan atap saja tidak menentukan kenyamanan. Arah matahari, luas permukaan transparan, perlindungan peneduh, serta hubungan skylight dengan ventilasi atas dan bawah sama-sama perlu diperhitungkan. Kamu juga bisa menelusuri artikel [komparasi](/komparasi) kami untuk memadukan spesifikasi material penutup yang tepat. Untuk memilih material kusen dan menimbang ketahanannya di iklim tropis, kamu dapat melihat [perbandingan kusen aluminium dan uPVC untuk rumah tropis di Indonesia](/kusen-aluminium-vs-upvc-untuk-rumah-tropis-di-indonesia).';
const r4_new = 'Bahan atap saja tidak menentukan kenyamanan ruang. Arah datangnya sinar matahari, luas permukaan transparan, perlindungan peneduh, serta hubungan skylight dengan ventilasi atas dan bawah sama-sama perlu kamu perhitungkan secara matang.\n\nKamu juga bisa menelusuri artikel [komparasi](/komparasi) kami untuk memadukan spesifikasi material penutup yang tepat. Untuk memilih material kusen dan menimbang ketahanannya di iklim tropis, kamu dapat melihat panduan [perbandingan kusen aluminium dan uPVC untuk rumah tropis di Indonesia](/kusen-aluminium-vs-upvc-untuk-rumah-tropis-di-indonesia).';

const r5_old = 'Ruang tengah yang pengap biasanya membutuhkan jalur udara yang dirancang menyeluruh, bukan sekadar memperbesar jendela depan. Gunakan ketentuan luas bukaan efektif minimal 5% dari luas lantai untuk ruang hunian sesuai SNI, lalu pastikan bukaan terhubung ke udara luar dan berjarak aman dari polutan. Perhitungkan pula pengurangan luas akibat kasa nyamuk, desain kisi anti-tempias, serta pembuangan panas di area plafon. Sebelum membongkar sekat atau mengubah dinding, selalu minta penilaian ahli struktur.';
const r5_new = 'Ruang tengah yang pengap biasanya membutuhkan jalur udara yang dirancang menyeluruh, bukan sekadar memperbesar jendela depan. Gunakan ketentuan luas bukaan efektif minimal 5% dari luas lantai ruang hunian sesuai SNI, lalu pastikan bukaan terhubung langsung ke udara luar dan berjarak aman dari sumber polutan.\n\nPerhitungkan pula pengurangan luas akibat kasa nyamuk, desain kisi anti-tempias, serta pembuangan panas di area plafon. Sebelum membongkar sekat atau mengubah dinding penutup di rumahmu, selalu minta penilaian ahli struktur agar keamanan bangunan tetap terjaga.';

const r6_old = 'Tidak ada satu solusi yang sempurna untuk semua tata letak. Pilihlah pendekatan yang paling sesuai dengan kondisi nyata rumah dan anggaranmu: jika kamu memiliki sisa kaveling di belakang, inner court adalah pilihan terbaik; namun jika luas tanah terbatas, kombinasi void tangga dan sekat bernapas bisa menjadi jalan keluar yang jauh lebih praktis. Pada akhirnya, kunci kenyamanan **denah rumah lebar 5–6 meter** adalah memastikan setiap meter persegi ruang tengah memiliki akses cahaya alami dan jalur pembuangan udara yang saling terhubung, tanpa mengorbankan keselamatan struktur bangunan rumahmu.';
const r6_new = 'Tidak ada satu solusi yang sempurna untuk semua tata letak hunian. Pilihlah pendekatan yang paling sesuai dengan kondisi nyata rumah dan anggaranmu: jika kamu memiliki sisa kaveling di belakang, inner court adalah pilihan terbaik; namun jika luas tanah terbatas, kombinasi void tangga dan sekat bernapas bisa menjadi jalan keluar yang jauh lebih praktis.\n\nPada akhirnya, kunci kenyamanan **denah rumah lebar 5–6 meter** adalah memastikan setiap meter persegi ruang tengah memiliki akses cahaya alami dan jalur pembuangan udara yang saling terhubung, tanpa mengorbankan keselamatan struktur bangunan rumahmu.';

text = text
  .replace(r1_old, r1_new)
  .replace(r2_old, r2_new)
  .replace(r3_old, r3_new)
  .replace(r4_old, r4_new)
  .replace(r5_old, r5_new)
  .replace(r6_old, r6_new);

// Save updated candidate file
fs.writeFileSync(candidatePath, text, 'utf8');
console.log('✓ Updated candidate file with refined short paragraphs');

// 3. Parse and audit paragraphs
const parsed = parseArticleMarkdown(text);
const paraAudit = auditShortParagraphs(parsed.markdownBody);
console.log('--- Paragraph Audit Results ---');
console.log('Total narrative paragraphs:', paraAudit.totalNarrativeParagraphs);
console.log('Violating paragraphs count:', paraAudit.violatingParagraphsCount);
console.log('Longest paragraph words:', paraAudit.longestParagraphWords);
console.log('Max sentences in paragraph:', paraAudit.maxSentencesInParagraph);
console.log('Paragraphs > 60 words:', paraAudit.paragraphsExceeding60WordsCount);
console.log('Paragraphs > 3 sentences:', paraAudit.paragraphsExceeding3SentencesCount);

if (!paraAudit.passed) {
  console.error('ERROR: Paragraph audit failed with', paraAudit.violatingParagraphsCount, 'violations!');
  process.exit(1);
}

// 4. Render HTML and compute new canonical content_hash
const contentHtml = await renderArticleMarkdownSafely(parsed.markdownBody);
const newContentHash = await generateContentHash(parsed.markdownBody);
const readingTime = calculateReadingTime(parsed.markdownBody);
console.log('✓ New canonical content_hash:', newContentHash);
console.log('✓ Reading time:', readingTime, 'minutes');

// 5. Update local D1
const updateStmt = db.prepare(`
  UPDATE articles SET
    content_md = ?,
    content_html = ?,
    content_hash = ?,
    reading_time_minutes = ?,
    status = 'draft',
    updated_at = CURRENT_TIMESTAMP
  WHERE id = 10000
`);
updateStmt.run(parsed.markdownBody, contentHtml, newContentHash, readingTime);
console.log('✓ Successfully updated Article #10000 in local D1');

// 6. Run Nadia Reader Voice Evaluation
const nadiaRes = evaluateReaderVoice(text, {
  title: parsed.frontmatter?.title,
  editorialVoiceLevel: 'L4',
  enableVoiceL4: true
});
console.log('--- Nadia QA Evaluation ---');
console.log('Nadia Decision:', nadiaRes.decision);
console.log('Nadia Overall Score:', nadiaRes.overallScore);
console.log('Paragraph Density Warnings:', nadiaRes.paragraphDensityWarnings?.length || 0);
console.log('Blocking Issues Count:', nadiaRes.blockingIssues.length);
console.log('Revision Requests Count:', nadiaRes.revisionRequests.length);

// 7. Run Jefry / JEV Quality Supervision
const jevRes = await runJevQualitySupervision({
  articleId: 10000,
  slug: 'menata-denah-rumah-lebar-5-6-meter-solusi-sirkulasi-bukaan-ruang-tengah-tidak-pengap',
  candidateContent: text,
  focusKeyword: 'denah rumah lebar 5–6 meter',
  nadiaResult: {
    decision: nadiaRes.decision,
    overallScore: nadiaRes.overallScore
  }
});
console.log('--- Jefry / JEV Quality Supervision ---');
console.log('JEV Supervision Decision:', jevRes.supervision_decision);
console.log('JEV Discrepancy Detected:', jevRes.discrepancy_detected);
console.log('JEV Violations Count:', jevRes.violations.length);
if (jevRes.violations.length > 0) {
  console.log('Violations:', JSON.stringify(jevRes.violations, null, 2));
}

// 8. Confirm D1 State
const finalD1Article = db.prepare('SELECT id, slug, title, status, content_hash, reading_time_minutes, updated_at FROM articles WHERE id = 10000').get();
console.log('--- Final D1 Article Record ---');
console.log(finalD1Article);
