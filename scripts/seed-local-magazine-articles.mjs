import { DatabaseSync } from 'node:sqlite';
import path from 'node:path';
import fs from 'node:fs';

// -----------------------------------------------------------------------------
// STRICT SAFETY GUARD: This script is exclusively for local preview testing.
// It connects only to the local SQLite file on disk.
// It possesses zero Cloudflare API tokens, zero remote D1 bindings, and zero network calls.
// -----------------------------------------------------------------------------
if (process.env.NODE_ENV === 'production' || process.env.CF_PAGES || process.env.DEPLOYMENT_TARGET === 'production') {
  console.error('[SAFETY_GUARD] Local preview seeding is strictly barred in production environments.');
  process.exit(1);
}

const D1_DB_PATH = path.resolve('.wrangler/state/v3/d1/miniflare-D1DatabaseObject/37bd9da5950b040e71b09fbfd7ca57290acb451dcd5dc35acb02655fa75fa480.sqlite');

if (!fs.existsSync(D1_DB_PATH)) {
  console.error('Local D1 sqlite file not found at:', D1_DB_PATH);
  process.exit(1);
}

const db = new DatabaseSync(D1_DB_PATH);

// 1. Demote internal fixture from published to draft (Never enter public discovery)
db.prepare("UPDATE articles SET status = 'draft' WHERE slug = 'phase5l7-hands-off-publish-fixture'").run();

// 2. Publish Article 4 (Authentic Published Article in Production) with verified WebP hero image
db.prepare(`
  UPDATE articles SET
    status = 'published',
    featured_image = '/media/images/ef702415bb6c84ebc26d9647a282385d241e161f45074287d46db6648bc1af79.webp',
    image_alt = 'Fasad hunian tropis kontemporer dua lantai memperlihatkan kombinasi atap genteng beton modular abu-abu arang pada sayap utama dan atap metal berusuk trapesium pada sayap samping',
    is_featured = 1,
    is_trending = 1,
    published_at = '2026-10-15T08:00:00.000Z',
    updated_at = '2026-10-15T08:00:00.000Z'
  WHERE slug = 'perbedaan-atap-metal-dan-genteng-beton-untuk-rumah-tropis'
`).run();

// 3. Upsert Article C (Authentic Published Article in Production) with verified WebP hero image
const artCContent = fs.existsSync('scripts/content-bootstrap/batch-1/article-c-shading/article-c-manuscript-approved.md')
  ? fs.readFileSync('scripts/content-bootstrap/batch-1/article-c-shading/article-c-manuscript-approved.md', 'utf8')
  : '# Memilih Sistem Shading Luar Rumah Tropis\n\nPanduan teknis arsitektur memilih sistem shading pasif eksterior...';

const existingArtC = db.prepare("SELECT id FROM articles WHERE slug = 'memilih-sistem-shading-luar-rumah-tropis'").get();
if (existingArtC) {
  db.prepare(`
    UPDATE articles SET
      title = 'Memilih Sistem Shading Luar Rumah Tropis: Panduan Desain & Material',
      description = 'Panduan teknis arsitektur memilih sistem shading pasif eksterior: overhang atap, kisi louver vertikal, dan secondary skin untuk kenyamanan termal hunian tropis.',
      status = 'published',
      featured_image = '/media/images/4ee0363758a41bd45aae735349028ab19ca6256964c20ec1d98af4e65c578bf4.webp',
      image_alt = 'Detail sistem peneduh luar louver vertikal dan overhang atap pada fasad rumah tropis modern yang melindungi bukaan kaca dari radiasi matahari langsung.',
      is_featured = 1,
      is_trending = 1,
      published_at = '2026-10-15T09:00:00.000Z',
      updated_at = '2026-10-15T09:00:00.000Z'
    WHERE slug = 'memilih-sistem-shading-luar-rumah-tropis'
  `).run();
} else {
  db.prepare(`
    INSERT INTO articles (
      slug, title, description, content_md, content_html,
      category_id, author_id, status, featured_image, image_alt,
      reading_time_minutes, is_featured, is_trending, published_at, updated_at
    ) VALUES (
      'memilih-sistem-shading-luar-rumah-tropis',
      'Memilih Sistem Shading Luar Rumah Tropis: Panduan Desain & Material',
      'Panduan teknis arsitektur memilih sistem shading pasif eksterior: overhang atap, kisi louver vertikal, dan secondary skin untuk kenyamanan termal hunian tropis.',
      ?, '', 3, 1, 'published',
      '/media/images/4ee0363758a41bd45aae735349028ab19ca6256964c20ec1d98af4e65c578bf4.webp',
      'Detail sistem peneduh luar louver vertikal dan overhang atap pada fasad rumah tropis modern yang melindungi bukaan kaca dari radiasi matahari langsung.',
      6, 1, 1, '2026-10-15T09:00:00.000Z', '2026-10-15T09:00:00.000Z'
    )
  `).run(artCContent);
}

// 4. Upsert Article 5 (Authentic Published Article in Production) — Third Story in Mosaic
const art5Json = JSON.parse(fs.readFileSync('scripts/fixtures/article5_production.json', 'utf8'));
const art5Existing = db.prepare("SELECT id FROM articles WHERE slug = 'kusen-aluminium-vs-upvc-untuk-rumah-tropis-di-indonesia'").get();
if (art5Existing) {
  db.prepare(`
    UPDATE articles SET
      title = 'Kusen Aluminium vs uPVC untuk Rumah Tropis di Indonesia',
      description = 'Analisis ketahanan cuaca tropis, risiko jembatan termal (thermal bridge), kekedapan suara akustik, dan perawatan jangka panjang.',
      status = 'published',
      featured_image = 'https://images.unsplash.com/photo-1600566753376-12c8ab7fb75b?w=1200&auto=format&fit=crop&q=80',
      image_alt = 'Detail kusen jendela aluminium minimalis hitam menghadap taman belakang tropis',
      is_featured = 1,
      is_trending = 1,
      published_at = '2026-10-14T07:00:00.000Z',
      updated_at = '2026-10-14T07:00:00.000Z'
    WHERE slug = 'kusen-aluminium-vs-upvc-untuk-rumah-tropis-di-indonesia'
  `).run();
} else {
  db.prepare(`
    INSERT INTO articles (
      slug, title, description, content_md, content_html,
      category_id, author_id, status, featured_image, image_alt,
      reading_time_minutes, is_featured, is_trending, published_at, updated_at
    ) VALUES (
      'kusen-aluminium-vs-upvc-untuk-rumah-tropis-di-indonesia',
      'Kusen Aluminium vs uPVC untuk Rumah Tropis di Indonesia',
      'Analisis ketahanan cuaca tropis, risiko jembatan termal (thermal bridge), kekedapan suara akustik, dan perawatan jangka panjang.',
      ?, '', 4, 1, 'published',
      'https://images.unsplash.com/photo-1600566753376-12c8ab7fb75b?w=1200&auto=format&fit=crop&q=80',
      'Detail kusen jendela aluminium minimalis hitam menghadap taman belakang tropis',
      8, 1, 1, '2026-10-14T07:00:00.000Z', '2026-10-14T07:00:00.000Z'
    )
  `).run(art5Json.content_md);
}

// 5. Update other authentic articles for Editor's Picks and Latest Stories feed
const extraArticles = [
  {
    slug: 'dasar-pencahayaan-alami-untuk-rumah-tropis-prinsip-desain-bukaan-dan-kenyamanan-ruang',
    title: 'Dasar Pencahayaan Alami untuk Rumah Tropis: Prinsip Desain Bukaan dan Kenyamanan Ruang',
    description: 'Panduan tata letak jendela, skylight, dan orientasi bukaan untuk memaksimalkan terang alami tanpa memasukkan radiasi panas berlebih.',
    categoryId: 6,
    authorId: 1,
    image: 'https://images.unsplash.com/photo-1600585154340-be6161a56a0c?w=1200&auto=format&fit=crop&q=80',
    alt: 'Bukaan jendela ruang keluarga rumah tropis dengan naungan bidang atap dan pencahayaan alami melimpah',
    readingMinutes: 5,
    publishedAt: '2026-10-13T10:00:00.000Z'
  },
  {
    slug: 'dinding-rembes-dan-cat-menggelembung-cara-membedakan-masalah-talang-plesteran-kelembapan-tanah',
    title: 'Dinding Rembes dan Cat Menggelembung: Cara Membedakan Masalah Talang, Plesteran, dan Kelembapan Tanah',
    description: 'Panduan diagnosis sistematis 6 tahap membedakan masalah talang bocor, rembesan plesteran dinding luar, dan kapilaritas air tanah (rising damp).',
    categoryId: 8,
    authorId: 2,
    image: 'https://images.unsplash.com/photo-1513694203232-719a280e022f?w=1200&auto=format&fit=crop&q=80',
    alt: 'Pemeriksaan permukaan dinding plesteran interior yang lembap dan bergelembung',
    readingMinutes: 6,
    publishedAt: '2026-10-12T09:30:00.000Z'
  },
  {
    slug: 'retak-rambut-vs-retak-struktural-panduan-pemilik-rumah-menilai-risiko-dinding',
    title: 'Retak Rambut vs Retak Struktural: Cara Menilai Risiko Kerusakan Dinding Rumah',
    description: 'Identifikasi perbedaan retak plesteran kosmetik dan retak struktural diagonal pada kolom atau balok sloof rumah tinggal.',
    categoryId: 8,
    authorId: 2,
    image: 'https://images.unsplash.com/photo-1581094794329-c8112a89af12?w=1200&auto=format&fit=crop&q=80',
    alt: 'Detail pemeriksaan pola retakan pada sambungan dinding bata dan kolom praktis',
    readingMinutes: 7,
    publishedAt: '2026-10-11T14:15:00.000Z'
  },
  {
    slug: 'penyebab-lantai-keramik-meledak-popping-dan-pencegahannya-pada-iklim-tropis',
    title: 'Penyebab Lantai Keramik Terangkat (Popping) dan Cara Pencegahannya di Iklim Tropis',
    description: 'Analisis termal muai-susut keramik, delaminasi mortar adukan semen, dan fungsi krusial expansion joint pada lantai rumah tinggal.',
    categoryId: 4,
    authorId: 2,
    image: 'https://images.unsplash.com/photo-1600607687939-ce8a6c25118c?w=1200&auto=format&fit=crop&q=80',
    alt: 'Lantai keramik ruang tamu dengan pemasangan nat presisi dan expansion joint',
    readingMinutes: 5,
    publishedAt: '2026-10-10T11:00:00.000Z'
  },
  {
    slug: 'desain-ventilasi-dapur-bersih-dan-dapur-kotor-agar-asap-tidak-masuk-ruang-keluarga',
    title: 'Tata Letak Ventilasi Dapur Tropis: Memisahkan Dapur Kotor dan Ruang Bersih Bebas Asap',
    description: 'Strategi penempatan exhaust fan, bukaan silang, dan pemisahan zona memasak untuk mencegah bau dan kelembapan menyebar ke seluruh rumah.',
    categoryId: 6,
    authorId: 1,
    image: 'https://images.unsplash.com/photo-1556911220-e15b29be8c8f?w=1200&auto=format&fit=crop&q=80',
    alt: 'Desain dapur bersih modern dengan pencahayaan alami dan ventilasi bukaan atas',
    readingMinutes: 5,
    publishedAt: '2026-10-09T10:45:00.000Z'
  }
];

for (const art of extraArticles) {
  const existing = db.prepare("SELECT id FROM articles WHERE slug = ?").get(art.slug);
  if (existing) {
    db.prepare(`
      UPDATE articles SET
        title = ?,
        description = ?,
        category_id = ?,
        author_id = ?,
        status = 'published',
        featured_image = ?,
        image_alt = ?,
        reading_time_minutes = ?,
        published_at = ?,
        updated_at = ?
      WHERE slug = ?
    `).run(
      art.title,
      art.description,
      art.categoryId,
      art.authorId,
      art.image,
      art.alt,
      art.readingMinutes,
      art.publishedAt,
      art.publishedAt,
      art.slug
    );
  } else {
    db.prepare(`
      INSERT INTO articles (
        slug, title, description, content_md, content_html,
        category_id, author_id, status, featured_image, image_alt,
        reading_time_minutes, is_featured, is_trending, published_at, updated_at
      ) VALUES (
        ?, ?, ?, '# ' || ?, '', ?, ?, 'published', ?, ?, ?, 0, 0, ?, ?
      )
    `).run(
      art.slug,
      art.title,
      art.description,
      art.title,
      art.categoryId,
      art.authorId,
      art.image,
      art.alt,
      art.readingMinutes,
      art.publishedAt,
      art.publishedAt
    );
  }
}

const published = db.prepare("SELECT id, slug, status, is_featured, featured_image FROM articles WHERE status = 'published' ORDER BY is_featured DESC, published_at DESC").all();
console.log('Seeding complete. Published articles count:', published.length);
for (const p of published) {
  console.log(` - ID ${p.id} [featured: ${p.is_featured}]: /${p.slug}`);
  console.log(`   Image: ${p.featured_image}`);
}
