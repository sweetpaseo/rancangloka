import fs from 'node:fs';
import path from 'node:path';
import { execSync } from 'node:child_process';
import { applyNadiaDeterministicPolish, evaluateReaderVoice } from '../../src/lib/editorial/nadia-reader-voice.ts';
import { auditJokoDraftReadability } from '../../src/lib/editorial/joko-prompt-builder.ts';
import { generateVisualStoryboard } from '../../src/lib/editorial/nadia-visual-storyboard.ts';
import { renderArticleMarkdownSafely } from '../../src/lib/article/renderer.ts';

export const ARTICLE_2_MANUSCRIPT = `# Lantai SPC vs Vinyl (LVP): Mana yang Lebih Cocok untuk Rumah Tropis?

Lantai SPC lebih tahan terhadap panas matahari dan perubahan bentuk, sedangkan lantai vinyl LVP menawarkan pijakan yang lebih empuk dan senyap. Kedua material ini sama-sama tahan air, tetapi perbedaan bahan inti di bagian dalamnya menentukan ketahanan lantai saat dipasang di iklim tropis Indonesia.

Tampilan motif kayu alami kian digemari pemilik rumah karena menghadirkan kehangatan visual tanpa kerepotan merawat parket kayu solid. Di toko material interior, kamu umumnya dihadapkan pada dua pilihan utama: *Stone Plastic Composite* (SPC) dan *Luxury Vinyl Plank* (LVP).

Sekilas, permukaan kedua jenis lantai ini tampak serupa dari atas. Keduanya menggunakan lapisan gambar motif kayu beresolusi tinggi yang dilindungi lapisan bening transparan. 

Namun ketika dipasang di lantai rumah, perilaku kedua material ini sangat berbeda dalam menghadapi kelembapan semen dasar dan sengatan matahari siang.

## Mengenal Perbedaan Inti: Batu Kapur Padat vs Polimer Fleksibel

Perbedaan mendasar antara SPC dan LVP terletak pada komposisi bahan lapisan inti di bawah motif kayu.

Lantai LVP menggunakan inti berbahan dasar resin polivinil klorida (PVC) murni yang dicampur bahan pelunak (*plasticizer*). Komposisi ini membuat bilah vinyl terasa lentur, elastis, dan mudah ditekuk dengan tangan.

Sebaliknya, lantai SPC menggunakan inti komposit yang memadukan bubuk batu kapur alami (kalsium karbonat) dengan resin polimer PVC padat. Perpaduan batu kapur ini menciptakan papan inti yang sangat kaku, padat, dan kokoh saat dipegang.

Kepadatan inti batu kapur inilah yang membuat SPC memiliki stabilitas ukuran yang jauh lebih tinggi dibandingkan vinyl fleksibel.

## Ketahanan Goresan: Memahami Standar Wear Layer ASTM F1700

Banyak anggapan keliru bahwa lantai yang lebih tebal otomatis lebih tahan gores. Faktanya, ketahanan aus permukaan lantai ditentukan oleh lapisan pelindung bening (*wear layer*) di bagian paling atas, bukan oleh tebal inti papannya.

Standar pengujian material lantai vinyl ASTM F1700 mengelompokkan ubin lantai berdasarkan kualitas dan ketebalan lapisan aus transparan ini. 

Untuk kebutuhan rumah tinggal keluarga, lapisan pelindung dengan ketebalan 0,3 milimeter sudah cukup memadai untuk menahan gesekan kaki meja dan aktivitas harian. Namun jika ruangan sering dilalui tamu atau dihuni hewan peliharaan, memilih ketebalan 0,5 milimeter akan memberikan perlindungan jangka panjang yang lebih aman.

Baik pada SPC maupun LVP, pastikan kamu memeriksa spesifikasi lapisan aus ini sebelum membeli, bukan hanya melihat angka ketebalan total bilahnya.

## Menghadapi Paparan Sinar Matahari Siang di Rumah Tropis

Salah satu tantangan terbesar lantai interior di Indonesia adalah paparan sinar matahari langsung yang menembus bukaan jendela atau pintu kaca geser.

Ketika sinar matahari siang mengenai lantai, suhu permukaan bilah lantai bisa melonjak hingga melampaui 45 derajat Celsius. Di titik inilah perbedaan material inti mulai terlihat jelas.

Lantai vinyl LVP yang elastis memiliki sifat pemuaian panas yang cukup tinggi. Saat terkena panas terik secara terus-menerus, bilah vinyl berisiko memuai, melengkung di bagian tepi, atau terangkat (*buckling*) dari lantai semen.

Sebaliknya, inti batu kapur pada SPC memiliki koefisien muai termal yang sangat rendah. Bilah SPC mampu mempertahankan bentuknya tetap datar dan stabil, bahkan saat menerima hangatnya sinar matahari di dekat jendela kaca ruang keluarga.

## Kelembapan Lantai Dasar dan Risiko Rembesan Air Tanah

Lantai dasar rumah di Indonesia sering kali bersentuhan langsung dengan tanah yang memiliki tingkat kelembapan uap air tinggi.

Meskipun bilah SPC dan LVP sama-sama 100 persen tahan air dan tidak akan lapuk dimakan rayap, cara pemasangannya menentukan daya tahan terhadap kelembapan lantai semen dasar.

Standar pengujian ASTM F2170 mengukur tingkat kelembapan relatif pada pelat lantai beton sebelum penutup lantai dipasang. Pada lantai vinyl LVP berperekat (*glue-down*), uap air tanah yang merembes perlahan dari pori-pori semen dapat melarutkan lem perekat, menyebabkan lembaran vinyl terlepas dan menggelembung.

Sementara itu, lantai SPC umumnya dipasang dengan sistem terapung (*floating click-lock*) tanpa lem. Bilah-bilah SPC saling mengunci menggunakan sambungan lidah dan alur, beralaskan lapisan busa khusus (seperti busa IXPE) dan lembaran plastik penahan uap air. 

Sistem tanpa lem ini membuat lantai SPC jauh lebih aman dipasang di lantai dasar rumah yang rentan uap lembap.

## Kenyamanan Pijakan dan Syarat Kerataan Lantai Dasar

Meskipun SPC unggul dalam hal kekakuan dan ketahanan panas, LVP tetap memiliki kelebihan tersendiri dalam hal kenyamanan sentuhan telapak kaki.

Karena bahannya lentur, lantai vinyl LVP terasa lebih empuk, hangat, dan senyap saat diinjak tanpa alas kaki. Langkah kaki di atas vinyl tidak menghasilkan bunyi ketukan keras, menjadikannya pilihan nyaman untuk kamar tidur atau ruang kerja yang tenang.

Namun, kekakuan papan SPC menuntut satu syarat mutlak: lantai plesteran semen di bawahnya harus benar-benar rata.

Toleransi ketidakrataan lantai dasar untuk SPC umumnya tidak boleh melebihi 2 hingga 3 milimeter per rentang panjang dua meter. Jika dipasang di atas semen yang bergelombang, sambungan klik antar-bilah SPC akan menerima tekanan tekuk berlebih saat diinjak dan berisiko patah seiring waktu.

## Panduan Memilih Sesuai Kondisi Ruangan di Rumahmu

Agar keputusan renovasimu tepat sasaran dan hemat biaya perawatan, pertimbangkan panduan kondisi ruang berikut:

* **Pilih Lantai SPC jika:** Ruangan berada di lantai dasar atau memiliki bukaan kaca lebar yang terpapar matahari siang. Pilihan ini juga tepat jika kamu menginginkan pemasangan bersih tanpa bau lem menyengat.

* **Pilih Lantai Vinyl LVP jika:** Ruangan berada di lantai atas yang teduh dan kering. Pilihan ini ideal jika kamu memprioritaskan pijakan empuk dan kedap suara, dengan lantai semen dasar yang sudah diaci rata.

Pada akhirnya, keputusan terbaik tetap kembali ke kondisi nyata lantai rumahmu dan bagaimana ruangan tersebut akan kamu gunakan setiap hari. Pilihlah solusi yang paling masuk akal untuk kenyamanan keluargamu, dengan memastikan persiapan lantai semen dasar dilakukan secara matang sebelum pemasangan dimulai.`;

async function produceArticle10013() {
  console.log('================================================================');
  console.log('🚀 PRODUCING SECOND EDITORIAL DRAFT (ARTICLE #10013)');
  console.log('================================================================\n');

  // 1. Polish & Readability
  console.log('1. Running Nadia Deterministic Polish...');
  const polishRes = applyNadiaDeterministicPolish(ARTICLE_2_MANUSCRIPT);
  const polishedContent = polishRes.polishedContent;
  console.log(`   Polished content length: ${polishedContent.length} chars.`);

  console.log('\n2. Running Joko Readability Audit...');
  const jokoAudit = auditJokoDraftReadability(polishedContent);
  console.log(`   Passed: ${jokoAudit.passed ? '✅ YES' : '❌ NO'}`);
  console.log(`   Dense Paragraphs: ${jokoAudit.denseParagraphs.length}`);
  console.log(`   Escaped Markdown: ${jokoAudit.escapedMarkdownPatterns.length}`);
  console.log(`   Dramatic Register: ${jokoAudit.dramaticRegisterOccurrences.length}`);
  console.log(`   Unnatural Words: ${jokoAudit.unnaturalWordOccurrences.length}`);
  if (jokoAudit.issues.length > 0) {
    console.log(`   Issues: ${jokoAudit.issues.join('; ')}`);
  }

  // 2. Nadia Reader Voice
  console.log('\n3. Running Nadia Reader Voice Evaluation...');
  const voiceAudit = evaluateReaderVoice(polishedContent, {
    articleId: 10013,
    topic: 'Lantai SPC vs Vinyl (LVP)',
    contentFamily: 'comparison'
  });
  console.log(`   Decision: ${voiceAudit.decision} | Score: ${voiceAudit.overallScore}`);
  console.log(`   Warmth Checklist: ${voiceAudit.warmthChecklist.warm_advisory_tone}`);
  console.log(`   Comparison Handoff: ${voiceAudit.warmthChecklist.comparison_decision_handoff}`);
  console.log(`   Cultural Grounding: ${voiceAudit.localCulturalChecklist.local_cultural_grounding}`);
  console.log(`   Method Transparency: ${voiceAudit.premiumDepthChecklist.method_transparency}`);

  // 3. Storyboard
  console.log('\n4. Generating Nadia Visual Storyboard...');
  const storyboard = generateVisualStoryboard({
    id: 10013,
    slug: 'perbedaan-lantai-spc-dan-vinyl-mana-yang-lebih-awet-untuk-rumah',
    title: 'Lantai SPC vs Vinyl (LVP): Mana yang Lebih Cocok untuk Rumah Tropis?',
    markdown: polishedContent
  });
  console.log(`   Cover Title: ${storyboard.cover.title}`);
  console.log(`   Inline Slots: ${storyboard.inline_slots.length}`);
  storyboard.inline_slots.forEach((s, idx) => {
    console.log(`     [Slot ${idx + 1}] Role: ${s.photo_role} | Section: "${s.section_title}"`);
  });

  // 4. Persist to file
  const outDir = path.resolve('scripts/content-bootstrap/batch-2-morning-production');
  const draftPath = path.join(outDir, 'article-02-lantai-spc-vs-vinyl.md');
  fs.writeFileSync(draftPath, polishedContent, 'utf-8');
  console.log(`\n💾 Saved validated draft to: ${draftPath}`);

  // 5. Ingest to Staging D1
  console.log('\n5. Ingesting Article #10013 to Staging D1 (Article ID 12)...');
  const renderedHtml = await renderArticleMarkdownSafely(polishedContent);
  const title = 'Lantai SPC vs Vinyl (LVP): Mana yang Lebih Cocok untuk Rumah Tropis?';
  const slug = 'perbedaan-lantai-spc-dan-vinyl-mana-yang-lebih-awet-untuk-rumah';
  const description = 'Perbandingan mendalam lantai SPC inti batu kapur vs vinyl LVP fleksibel untuk rumah di iklim tropis. Ketahanan panas matahari, kelembapan semen, dan kenyamanan pijakan.';
  const featuredImage = '/media/editorial/rancangloka-editorial-desk.svg';
  const imageAlt = 'Perbandingan penutup lantai motif kayu SPC dan vinyl di ruang keluarga rumah tropis';
  const categoryId = 3; // Material Konstruksi
  const authorId = 1; // Dewan Redaksi
  const focusKeyword = 'perbedaan lantai spc dan vinyl';
  const readingTime = 5;
  const keyTakeaways = JSON.stringify([
    'SPC memiliki inti batu kapur kaku yang sangat stabil terhadap panas sinar matahari langsung.',
    'LVP memiliki inti polimer fleksibel yang terasa lebih empuk dan senyap di telapak kaki.',
    'Ketahanan gores ditentukan oleh tebal wear layer bening (0,3-0,5 mm standar ASTM F1700), bukan tebal total papan.',
    'Sistem pasang klik tanpa lem pada SPC lebih aman dari risiko lem terlepas akibat kelembapan uap lantai semen dasar.'
  ]);

  const escapeSql = (str) => String(str).replace(/'/g, "''");
  const sqlFile = path.join(outDir, 'insert_article_12.sql');
  const sqlContent = `
INSERT OR REPLACE INTO articles (
  id, slug, title, description, content_md, content_html, featured_image, image_alt,
  category_id, author_id, status, reading_time_minutes, key_takeaways, focus_keyword,
  manual_hold, manual_hold_reason, created_at, updated_at
) VALUES (
  12,
  '${escapeSql(slug)}',
  '${escapeSql(title)}',
  '${escapeSql(description)}',
  '${escapeSql(polishedContent)}',
  '${escapeSql(renderedHtml)}',
  '${escapeSql(featuredImage)}',
  '${escapeSql(imageAlt)}',
  ${categoryId},
  ${authorId},
  'draft',
  ${readingTime},
  '${escapeSql(keyTakeaways)}',
  '${escapeSql(focusKeyword)}',
  1,
  'PENDING_OWNER_EDITORIAL_APPROVAL',
  CURRENT_TIMESTAMP,
  CURRENT_TIMESTAMP
);
  `.trim();

  fs.writeFileSync(sqlFile, sqlContent, 'utf-8');
  const d1Output = execSync(`npx wrangler d1 execute rancangloka_staging_db --remote --file="${sqlFile}"`, {
    encoding: 'utf-8'
  });
  console.log(d1Output);
  fs.unlinkSync(sqlFile);

  console.log('✅ Ingestion complete. Verifying ID 12 in Staging D1...');
  const verifyOutput = execSync(`npx wrangler d1 execute rancangloka_staging_db --remote --command="SELECT id, slug, status, manual_hold, manual_hold_reason, reading_time_minutes FROM articles WHERE id = 12;"`, {
    encoding: 'utf-8'
  });
  console.log(verifyOutput);
}

produceArticle10013().catch(err => {
  console.error('Fatal error:', err);
  process.exit(1);
});
