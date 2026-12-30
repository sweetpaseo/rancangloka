import assert from 'node:assert/strict';
import {
  autoLinkArticlePlaneA,
  extractArchitecturalConcepts,
  getActivePlaneALinks
} from '../src/lib/internal-link/index.ts';
import { mdToHtml, validateArticle } from './gravy-post-template.mjs';

function createMockDb(articles, initialLinks = []) {
  const linkRows = [...initialLinks];
  let nextId = linkRows.reduce((m, r) => Math.max(m, r.id || 0), 0) + 1;

  return {
    linkRows,
    prepare(sql) {
      let params = [];
      const stmt = {
        bind(...args) {
          params = args;
          return stmt;
        },
        async all() {
          const norm = sql.replace(/\s+/g, ' ').trim();
          if (norm.includes('FROM article_internal_links l INNER JOIN articles a')) {
            const sourceId = params[0];
            const results = linkRows
              .filter(
                (l) =>
                  l.source_article_id === sourceId &&
                  l.placement_plane === 'PLANE_A_DYNAMIC' &&
                  l.status === 'ACTIVE' &&
                  l.target_article_id !== sourceId
              )
              .map((l) => {
                const a = articles.find((art) => art.id === l.target_article_id && art.status === 'published');
                if (!a) return null;
                return {
                  ...l,
                  target_title: a.title,
                  target_slug: a.slug,
                  target_description: a.description,
                  target_content_md: '',
                  target_content_html: '',
                  target_status: a.status,
                  target_reading_time_minutes: 5,
                  target_featured_image: '/media/articles/test/cover.avif',
                  target_image_alt: a.title,
                  target_category_name: 'Kenyamanan Rumah'
                };
              })
              .filter(Boolean);
            return { results };
          }
          if (norm.includes('FROM articles')) {
            const excludeId = params[0];
            const includeScheduled = norm.includes("'scheduled'");
            const results = articles.filter(
              (a) =>
                a.id !== excludeId &&
                (includeScheduled ? a.status === 'published' || a.status === 'scheduled' : a.status === 'published')
            );
            return { results };
          }
          if (norm.includes('FROM article_internal_links')) {
            const idA = params[0];
            const idB = params[1] ?? params[0];
            const results = linkRows.filter(
              (l) => l.placement_plane === 'PLANE_A_DYNAMIC' && (l.source_article_id === idA || l.target_article_id === idB)
            );
            return { results };
          }
          return { results: [] };
        },
        async run() {
          if (sql.includes('INSERT INTO article_internal_links')) {
            const [
              source_article_id,
              target_article_id,
              relationship_type,
              reader_reason,
              placement_plane,
              anchor_text,
              confidence_score,
              status,
              source_content_hash
            ] = params;
            const dup = linkRows.some(
              (l) =>
                l.source_article_id === source_article_id &&
                l.target_article_id === target_article_id &&
                l.placement_plane === placement_plane
            );
            if (dup) throw new Error('UNIQUE constraint failed');
            const id = nextId++;
            linkRows.push({
              id,
              source_article_id,
              target_article_id,
              relationship_type,
              reader_reason,
              placement_plane,
              anchor_text,
              confidence_score,
              status,
              source_content_hash
            });
            return { meta: { last_row_id: id, changes: 1 } };
          }
          return { meta: { changes: 0 } };
        }
      };
      return stmt;
    }
  };
}

function makeWords(count, kw = 'toren rumah anti lumut') {
  const unit = `Panduan praktis merawat ${kw} agar kualitas air tetap jernih sepanjang musim kemarau panjang di rumah keluarga.`;
  const paras = [];
  let words = 0;
  let idx = 0;
  while (words < count) {
    const p = idx === 0
      ? `Apakah kamu sering pusing melihat lumut menumpuk di ${kw}? Tenang, langkah perawatannya ternyata jauh lebih simpel dari bayanganmu!`
      : `## Subjudul Praktis Nomor ${idx}\n\n${unit} Cek sambungan pipa secara rutin supaya aliran ke kamar mandi tetap lancar.\n\nBersihkan katup pelampung saat aliran mulai melambat! Langkah ringan ini menjaga mesin pompa lebih awet.`;
    paras.push(p);
    words += p.split(/\s+/).length;
    idx++;
  }
  paras.push(`Jadi jangan tunda lagi pemeriksaan rutin ${kw} di rumahmu akhir pekan ini! Dengan perawatan terjadwal, air bersih selalu siap dipakai setiap saat.`);
  return paras.join('\n\n');
}

async function run() {
  console.log('=== GRAVY PIPELINE & AUTO-LINK REGRESSION SUITE ===');

  // 1. Taxonomy enrichment check
  const concepts = extractArchitecturalConcepts('Cara menjaga toren agar tidak lumut saat sumur kering di musim kekeringan');
  assert.ok(concepts.systems.includes('toren'), 'toren extracted');
  assert.ok(concepts.systems.includes('sumur'), 'sumur extracted');
  assert.ok(concepts.problems.includes('kekeringan'), 'kekeringan extracted');
  assert.ok(concepts.problems.includes('lumut'), 'lumut extracted');
  console.log('  PASS 1: Enriched Indonesian taxonomy extracts water, drought, and utility terms');

  // 2. Semantic auto-linking + quarantine protection + NO_MECHANICAL_INTERNAL_LINK_QUOTA + deduplication
  const corpus = [
    {
      id: 101,
      slug: 'cara-kurangi-penguapan-toren-musim-kemarau',
      title: 'Cara Kurangi Penguapan Toren Saat Sumur Kering',
      focus_keyword: 'toren rumah',
      description: 'Menjaga suhu toren dan suplai pompa air ketika kemarau panjang',
      status: 'published',
      pillar_role: 'STANDALONE'
    },
    {
      id: 102,
      slug: 'perawatan-pompa-air-rumah-hemat-listrik',
      title: 'Perawatan Pompa Air Rumah Agar Hemat Listrik',
      focus_keyword: 'pompa air',
      description: 'Tips cek pipa hisap dan toren sebelum kemarau',
      status: 'published',
      pillar_role: 'STANDALONE'
    },
    {
      id: 103,
      slug: 'rumah-tropis-yang-tidak-takut-matahari',
      title: 'Rumah Tropis Yang Tidak Takut Matahari dan Toren',
      focus_keyword: 'toren',
      description: 'Quarantined prototype with toren mention',
      status: 'published',
      pillar_role: 'STANDALONE'
    },
    {
      id: 104,
      slug: 'desain-rak-sepatu-minimalis-entryway',
      title: 'Desain Rak Sepatu Minimalis Untuk Entryway Sempit',
      focus_keyword: 'rak sepatu',
      description: 'Penataan alas kaki agar foyer tampak rapi',
      status: 'published',
      pillar_role: 'STANDALONE'
    },
    {
      id: 105,
      slug: 'jadwal-kuras-toren-bebas-lumut-el-nino',
      title: 'Jadwal Kuras Toren Bebas Lumut Saat Kemarau',
      focus_keyword: 'kuras toren',
      description: 'Panduan kuras tangki air toren dan cek filter air rumah tangga',
      status: 'scheduled',
      pillar_role: 'STANDALONE'
    }
  ];

  const db = createMockDb(corpus, [
    // Simulate human-rejected link to verify auto-linker respects REJECTED decisions
    {
      id: 1,
      source_article_id: 101,
      target_article_id: 105,
      relationship_type: 'RELATED_SYSTEM',
      reader_reason: 'Rejected earlier',
      placement_plane: 'PLANE_A_DYNAMIC',
      confidence_score: 0.9,
      status: 'REJECTED'
    }
  ]);

  const res101 = await autoLinkArticlePlaneA(db, corpus[0]);
  assert.ok(res101.inserted >= 2, `expected forward + backlink for #101 with #102 (got ${res101.inserted})`);
  assert.equal(res101.quarantined_skipped, 1, 'quarantined #103 must be skipped');
  assert.ok(!db.linkRows.some((r) => r.target_article_id === 103 || r.source_article_id === 103), 'never link quarantined slug');
  assert.ok(!db.linkRows.some((r) => r.target_article_id === 104 || r.source_article_id === 104), 'unrelated #104 receives 0 mechanical links');
  assert.ok(!db.linkRows.some((r) => r.source_article_id === 101 && r.target_article_id === 105 && r.status === 'ACTIVE'), 'rejected direction 101->105 must stay skipped');

  const active101 = await getActivePlaneALinks(db, 101);
  assert.equal(active101.length, 1, 'only published #102 renders right now while #105 is scheduled');
  assert.equal(active101[0].target_article_id, 102);

  // Repeat call must be idempotent
  const repeat101 = await autoLinkArticlePlaneA(db, corpus[0]);
  assert.equal(repeat101.inserted, 0, 'idempotent repeat inserts zero duplicates');
  assert.ok(repeat101.skipped_existing >= 2, 'skipped existing reported cleanly');

  // Unrelated article gets zero forced quota links
  const res104 = await autoLinkArticlePlaneA(db, corpus[3]);
  assert.equal(res104.inserted, 0, 'NO_MECHANICAL_INTERNAL_LINK_QUOTA enforced for unrelated topic');
  console.log('  PASS 2: Bidirectional semantic auto-link respects quarantine, REJECTED rows, idempotency, and NO_MECHANICAL_INTERNAL_LINK_QUOTA');

  // 3. Gravy mdToHtml & validateArticle tests
  const sampleMd = [
    'Paragraf pembuka dengan **tebal**, *miring*, ***tebal miring***, dan [cek panduan toren](/cara-kurangi-penguapan-toren-musim-kemarau) yang ramah dibaca.',
    '## Langkah Cek Harian',
    '- Bersihkan lumut di dinding dalam.\n- Cek katup otomatis.',
    '1. Tutup keran utama.\n2. Kuras sisa endapan.',
    '| Komponen | Fungsi Utama |\n| :--- | :--- |\n| Pelampung | Penghenti aliran otomatis |',
    '<figure><img src="/media/articles/test/inline1.avif" alt="Toren bersih" loading="lazy" /><figcaption>Ilustrasi cek toren</figcaption></figure>'
  ].join('\n\n');

  const html = mdToHtml(sampleMd);
  assert.ok(html.includes('<a href="/cara-kurangi-penguapan-toren-musim-kemarau">cek panduan toren</a>'), 'Markdown link converted to <a>');
  assert.ok(html.includes('<strong><em>tebal miring</em></strong>'), 'bold italic converted');
  assert.ok(html.includes('<ul><li>Bersihkan lumut di dinding dalam.</li>'), 'bullet list converted');
  assert.ok(html.includes('<ol><li>Tutup keran utama.</li>'), 'ordered list converted');
  assert.ok(html.includes('<table><thead><tr><th>Komponen</th>'), 'table converted');
  assert.ok(html.includes('<figure><img src="/media/articles/test/inline1.avif"'), 'figure preserved');
  assert.ok(!html.includes('## '), 'no raw markdown heading leaks');
  console.log('  PASS 3: mdToHtml cleanly converts [link](/slug), lists, tables, figures, and emphasis');

  const baseValid = {
    title: 'Toren Rumah Cepat Berlumut? Ini Cara Bersihinnya!',
    slug: 'toren-rumah-cepat-berlumut-cara-bersihin',
    description: 'Panduan lengkap membersihkan toren rumah berlumut secara praktis tanpa repot agar kualitas air keluarga selalu bersih setiap hari.',
    focusKeyword: 'toren rumah anti lumut',
    keyTakeaways: ['Cek kondisi dinding tangki tiap kuartal', 'Pasang peneduh toren bila terkena matahari langsung'],
    featured_image: '/media/articles/toren-rumah-cepat-berlumut-cara-bersihin/cover.avif',
    content_md: `${makeWords(1020)}\n\n![img1](/media/1.avif)\n\n![img2](/media/2.avif)\n\n![img3](/media/3.avif)\n\n![img4](/media/4.avif)`
  };
  const validRes = validateArticle(baseValid);
  assert.equal(validRes.valid, true);
  assert.ok(validRes.words >= 1000);

  assert.throws(() => validateArticle({ ...baseValid, content_md: baseValid.content_md + '\n\nPastikan Anda mengecek pipa.' }), /Formal "Anda"/);
  assert.throws(() => validateArticle({ ...baseValid, content_md: baseValid.content_md + '\n\n## Penutup: Rawat Rutin' }), /Penutup:/);
  assert.throws(() => validateArticle({ ...baseValid, content_md: baseValid.content_md + '\n\nJangan lupa — cek rutin!' }), /Em-dash/);
  assert.throws(
    () => validateArticle({ ...baseValid, content_md: baseValid.content_md + '\n\nCek [artikel karantina](/rumah-tropis-yang-tidak-takut-matahari).' }),
    /Quarantined internal link/
  );
  console.log('  PASS 4: validateArticle strictly blocks Anda, Penutup:, em-dash, and quarantined links');

  console.log('\nALL GRAVY PIPELINE TESTS PASSED!');
}

run().catch((err) => {
  console.error(err);
  process.exit(1);
});
