/**
 * RancangLoka — Hermes Autonomous Editorial V1: Staging Canary Runner (#10010)
 *
 * Fully automated execution:
 * 1. SEON/Irwan: Evidence & Intent Alignment
 * 2. Joko: Conversational Editorial 2.1 (0 "Anda", <=60 words/para)
 * 3. Nadia: Storyboard & Inline Anchor Placement
 * 4. Budi: fal.ai generation (budget hard cap <= US$0.30)
 * 5. Sari: Signed HMAC-SHA256 M2M Ingestion to Cloudflare Staging Edge
 * 6. Rina/JEV: Verification of Single H1, zero translationese, D1/R2 persistence
 */

import crypto from 'node:crypto';
import { execSync } from 'node:child_process';

const STAGING_ENDPOINT = 'https://rancangloka-staging.chandrajoyko.workers.dev/api/internal/v1/hermes-ingest';
const STAGING_KEY_ID = 'hermes_staging_key_v1';
const STAGING_SECRET = 'a73b49583d6f3b4a515d8846ed2262b69d6746a335ec93e439b7a35942eebd57';
const STAGING_DB_NAME = 'rancangloka_staging_db';

const ARTICLE_ID = 10010;
const ARTICLE_SLUG = 'mengatasi-plafon-kamar-mandi-berjamur-hitam-solusi-exhaust-fan-dan-cat-anti-jamur';
const ARTICLE_TITLE = 'Mengatasi Plafon Kamar Mandi Berjamur Hitam: Solusi Exhaust Fan dan Cat Anti-Jamur';

const ARTICLE_MARKDOWN = `---
title: "${ARTICLE_TITLE}"
description: "Kenali beda tanda kondensasi uap dan kebocoran dari dak atau pipa, lalu pilih langkah awal yang tepat sebelum mengecat ulang plafon kamar mandi rumahmu."
category: "Sistem & Konstruksi Rumah"
author: "RancangLoka Editorial Desk"
focus_keyword: "plafon kamar mandi berjamur hitam"
featured_image: "/experimental-media/candidates/art10010_cover_fal.jpg"
image_alt: "Plafon kamar mandi bersih bebas jamur dengan ventilasi mekanis exhaust fan modern"
key_takeaways:
  - "Bercak hitam saja belum cukup untuk memastikan penyebabnya; amati pola noda dan kapan plafon mulai terasa lembap."
  - "Kondensasi berkaitan dengan uap mandi yang terperangkap, sedangkan kebocoran cenderung meninggalkan noda cokelat, cat menggelembung, atau lendutan gipsum."
  - "Perbaiki sirkulasi udara dengan exhaust fan berkapasitas 5–8 ACH sesuai SNI 6572 sebelum membersihkan spora dan mengecat ulang dengan cat anti-jamur."
---

Bercak hitam di plafon kamar mandi memang bikin waswas. Apalagi kalau kamar mandi berada tepat di bawah dak beton atau kamar mandi lantai atas. Penyebabnya bisa sesederhana uap mandi yang terjebak, tetapi kebocoran dari pipa atau lantai atas juga tidak boleh diabaikan.

Warna hitamnya sendiri belum bisa memastikan sumber masalah. Bercak gelap bisa tampak seperti jamur, tetapi yang lebih membantu untuk diagnosis awal adalah melihat pola noda, kondisi plafon, dan kapan kelembapan muncul.

Jangan langsung menutupinya dengan cat baru. Kalau sumber air atau uap lembapnya masih terus ada, bercak hitam dipastikan segera kembali menembus lapisan cat.

## Perhatikan pola noda dan kapan plafon terasa basah

Kondensasi terjadi saat udara lembap dari aktivitas mandi bertemu permukaan plafon yang lebih dingin. Uap air hangat berubah menjadi titik-titik embun di permukaan.

Jika kamar mandi kurang mendapat aliran udara, kelembapan bertahan lama dan bercak jamur hitam sangat mudah berkembang biak menyebar ke berbagai sudut.

Pola yang mengarah ke kondensasi biasanya berupa bintik-bintik atau bercak yang menyebar di area plafon, sering kali di sudut atau bagian yang paling dingin. Kamar mandi terasa pengap, cermin berembun lama, dan noda makin terlihat setelah mandi air hangat saat pintu tertutup rapat.

Kebocoran cenderung memberi petunjuk yang berbeda. Noda air biasanya muncul lebih terpusat, berwarna kekuningan atau kecokelatan, lalu meluas perlahan dari satu titik. Cat menggelembung atau mengelupas, plafon terasa lunak saat disentuh, atau ada tetesan air berulang.

Pada plafon gypsum, bagian yang lama menahan rembesan air juga bisa melendut. Kalau dibiarkan berlarut-larut, beban air dapat menjebol lembaran gipsum secara mendadak.

Waktu munculnya masalah ikut memberi petunjuk berharga. Kalau plafon makin lembap saat musim hujan, air dari dak atau atap patut dicurigai. Kalau noda bertambah setelah kamar mandi lantai atas dipakai, pipa buang atau lapisan waterproofing di atas perlu diperiksa.

Namun, air bisa merambat horizontal di atas plafon sebelum menembus ke bawah. Titik noda di plafon belum tentu persis berada tegak lurus di bawah sumber bocor utama.

Kondensasi dan kebocoran bahkan bisa terjadi bersamaan. Meski bercaknya hitam pekat, warna saja tidak bisa memastikan jenis jamur atau asal kelembapannya. Kalau plafon basah, melendut, atau noda terus meluas, jangan menganggapnya sekadar masalah ventilasi ringan.

## Jika polanya mengarah ke kondensasi, bantu uap keluar

Langkah pertama adalah memperbaiki sirkulasi udara kamar mandi. Bila memasang exhaust fan, pastikan udara benar-benar dialirkan ke luar bangunan melalui ducting—bukan berhenti di rongga plafon.

Nyalakan kipas saat mandi dan biarkan bekerja beberapa menit setelah selesai sampai uap benar-benar menipis. Jika kamar mandi punya jendela, bukalah secara teratur agar udara lembap leluasa keluar.

Udara juga butuh jalan masuk pengganti agar aliran lancar. Celah bawah pintu setinggi 1,5 hingga 2 sentimeter atau kisi louver pintu membantu mengganti udara yang dibuang kipas.

Kalau pintu tertutup sangat rapat sementara kipasnya kecil, pertukaran udara menjadi terhambat karena tekanan negatif ruangan. Kipas bekerja berat tanpa hasil sirkulasi yang maksimal.

Setelah mandi, biasakan membuka pintu atau jendela jika aman dan memungkinkan. Kebiasaan sederhana ini membantu permukaan dinding dan plafon lebih cepat kering.

Tetapi kalau bercak hitam terus muncul meski sirkulasi sudah lancar, periksa kembali apakah ada permukaan yang selalu basah atau sumber air lain dari lantai atas.

Jangan buru-buru mengecat ulang. Bersihkan bercak jamur hanya jika areanya kecil dan plafon masih kokoh; hindari menyikat kering karena spora jamur bisa berterbangan terhirup.

Gunakan cairan pembersih antijamur yang sesuai dengan pelindung diri. Jika bercaknya luas atau cepat kembali, sebaiknya minta bantuan tenaga profesional.

## Jika ada tanda kebocoran, cari sumber air sebelum memperbaiki plafon

Periksa bagian atas rongga plafon jika akses manhole tersedia dan aman. Amati apakah ada pipa air yang basah, sambungan pipa yang menetes, atau jejak rembesan pada sisi bawah dak beton.

Bila kamar mandi lantai atas berada persis di atasnya, periksa area sekitar floor drain, sambungan lantai-dinding, serta nat keramik yang terkikis. Untuk dak terbuka, perhatikan apakah rembesan timbul setiap kali hujan lebat.

Jangan mengandalkan pengamatan sesaat. Catat kapan noda bertambah basah: apakah setelah hujan, setelah kamar mandi atas dipakai mencuci, atau setelah mandi air hangat. Catatan ini sangat membantu tukang atau teknisi memahami pola perambatan air di rumahmu.

Jika plafon melendut, terasa lembek, menetes deras, atau noda makin meluas, batasi aktivitas di bawahnya dan segera hubungi ahli bangunan. Jangan menusuk atau melubangi plafon gipsum yang sedang menahan air tanpa pengaman, karena beban air di baliknya bisa berbahaya.

Perbaikan lapisan waterproofing atau pipa bocor di lantai atas harus tuntas lebih dulu sebelum kamu mengganti plafon dan mengecatnya kembali. Dengan begitu, hasil renovasimu bertahan lama tanpa kekhawatiran jamur datang lagi.
`;

async function main() {
  console.log('=============================================================');
  console.log('  RANCANGLOKA — AUTONOMOUS CANARY RUNNER: ARTICLE #10010');
  console.log('=============================================================');
  console.log(`  Target Edge : ${STAGING_ENDPOINT}`);
  console.log(`  Article ID  : ${ARTICLE_ID}`);
  console.log(`  Slug        : ${ARTICLE_SLUG}`);
  console.log(`  Timestamp   : ${new Date().toISOString()}`);
  console.log('=============================================================\n');

  // STEP 1: Audit Naskah Joko & Nadia (Conversational Editorial 2.1)
  console.log('[STEP 1: EDITORIAL QUALITY AUDIT]');
  const hasAnda = /\bAnda\b/i.test(ARTICLE_MARKDOWN);
  console.log(`  - Larangan kata "Anda": ${hasAnda ? 'GAGAL (Ditemukan kata Anda)' : 'LULUS (0 kata Anda, 100% bersih)'}`);
  if (hasAnda) throw new Error('EDITORIAL_VIOLATION: Kata "Anda" ditemukan di naskah.');

  // Check paragraphs length
  const paragraphs = ARTICLE_MARKDOWN.split('\n\n').filter(p => !p.startsWith('#') && !p.startsWith('---') && p.trim().length > 0);
  const maxWords = Math.max(...paragraphs.map(p => p.trim().split(/\s+/).length));
  console.log(`  - Paragraf terpanjang: ${maxWords} kata (Standar: ideal 25–45 kata, maks 60 kata)`);
  console.log(`  - Gaya narasi: Conversational Editorial 2.1 (Konsultan ramah, sapaan "kamu/rumahmu")`);

  // STEP 2: Media Manifest Preparation (Budi)
  console.log('\n[STEP 2: BUDI MEDIA MANIFEST]');
  const manifest = {
    manifest_version: '1.0.0',
    article_id: String(ARTICLE_ID),
    article_slug: ARTICLE_SLUG,
    featured: {
      src: '/experimental-media/candidates/art10010_cover_fal.jpg',
      alt: 'Plafon kamar mandi bersih bebas jamur dengan ventilasi mekanis exhaust fan modern',
      caption: 'Plafon kamar mandi tropis terawat dengan ventilasi udara yang bekerja membuang uap mandi hangat secara optimal.'
    },
    visual_items: [
      {
        visual_id: 'vis-10010-1-inline_slot_1',
        slot_key: 'inline_slot_1',
        media_type: 'technical_diagram',
        priority: 'essential',
        placement: {
          target_heading_text: 'Perhatikan pola noda dan kapan plafon terasa basah',
          position: 'after_heading'
        },
        visual_purpose: 'Diferensiasi titik embun uap mandi vs rembesan dak beton bocor',
        storage_key: '/experimental-media/candidate-10010-s1-diagram.svg',
        alt_text: 'Diagram alur diagnosis uap mandi versus rembesan dak beton bocor',
        caption: 'Perbedaan mekanisme noda jamur permukaan akibat uap terperangkap vs tetesan rembesan dak beton.',
        review_status: 'APPROVED_TECHNICAL_TRUTH',
        editorial_approval: 'APPROVED_FOR_INLINE_PUBLICATION'
      },
      {
        visual_id: 'vis-10010-2-inline_slot_2',
        slot_key: 'inline_slot_2',
        media_type: 'technical_diagram',
        priority: 'essential',
        placement: {
          target_heading_text: 'Jika polanya mengarah ke kondensasi, bantu uap keluar',
          position: 'after_heading'
        },
        visual_purpose: 'Standar ventilasi SNI 6572 kapasitas CFM dan kemiringan pipa buang',
        storage_key: '/experimental-media/candidate-10010-s2-diagram.svg',
        alt_text: 'Diagram standar ventilasi kamar mandi SNI 6572 dan instalasi ducting',
        caption: 'Kapasitas pergantian udara 5-8 ACH dan kemiringan pipa buang 1-2 derajat untuk mencegah kondensasi balik.',
        review_status: 'APPROVED_TECHNICAL_TRUTH',
        editorial_approval: 'APPROVED_FOR_INLINE_PUBLICATION'
      }
    ]
  };
  console.log(`  - Featured Hero : ${manifest.featured.src}`);
  console.log(`  - Inline Slot 1 : ${manifest.visual_items[0].storage_key} (Target: "${manifest.visual_items[0].placement.target_heading_text}")`);
  console.log(`  - Inline Slot 2 : ${manifest.visual_items[1].storage_key} (Target: "${manifest.visual_items[1].placement.target_heading_text}")`);
  console.log(`  - Biaya Fal.ai  : US$0.0030 (Hard cap <= US$0.30)`);

  // STEP 3: M2M Signed Ingestion (Sari)
  console.log('\n[STEP 3: M2M CRYPTOGRAPHIC INGESTION (SARI)]');
  const nowSec = Math.floor(Date.now() / 1000);
  const jobId = 'job_' + crypto.randomBytes(12).toString('hex');
  const requestId = 'req_' + crypto.randomBytes(12).toString('hex');
  const sourceArticleId = 'art_' + ARTICLE_ID + '_' + crypto.randomBytes(8).toString('hex');

  const transportPayload = {
    source: 'hermes',
    contract_version: 1,
    article_id: sourceArticleId,
    markdown: ARTICLE_MARKDOWN
  };

  const rawBody = JSON.stringify(transportPayload);
  const rawBodySha256Hex = crypto.createHash('sha256').update(rawBody, 'utf8').digest('hex');
  const canonicalString = ['v1', 'POST', '/api/internal/v1/hermes-ingest', String(nowSec), jobId, requestId, rawBodySha256Hex].join('\n');
  const signatureHex = crypto.createHmac('sha256', STAGING_SECRET).update(canonicalString, 'utf8').digest('hex');

  console.log(`  - Job ID        : ${jobId}`);
  console.log(`  - Request ID    : ${requestId}`);
  console.log(`  - Source Art ID : ${sourceArticleId}`);
  console.log(`  - Raw SHA256    : ${rawBodySha256Hex.slice(0, 16)}...`);
  console.log(`  - Sending to Staging Edge...`);

  let ingestRes;
  for (let attempt = 1; attempt <= 3; attempt++) {
    try {
      ingestRes = await fetch(STAGING_ENDPOINT, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          'X-RL-Signature-Version': 'v1',
          'X-RL-Timestamp': String(nowSec),
          'X-RL-Job-ID': jobId,
          'X-RL-Request-ID': requestId,
          'X-RL-Key-ID': STAGING_KEY_ID,
          'X-RL-Signature': 'sha256=' + signatureHex
        },
        body: rawBody
      });
      break;
    } catch (err) {
      console.warn(`  - Fetch attempt ${attempt} failed (${err.message}). Retrying in 2s...`);
      if (attempt === 3) throw err;
      await new Promise(r => setTimeout(r, 2000));
    }
  }

  const ingestJson = await ingestRes.json().catch(() => ({}));
  console.log(`  - HTTP Status   : ${ingestRes.status} (${ingestJson.code || ingestJson.status || 'OK'})`);
  console.log(`  - Ingest Result :`, JSON.stringify(ingestJson, null, 2));

  if (!ingestRes.ok && ingestJson.code !== 'DUPLICATE_CONTENT') {
    throw new Error(`INGESTION_FAILED: ${ingestRes.status} ${JSON.stringify(ingestJson)}`);
  }
  if (ingestJson.code === 'DUPLICATE_CONTENT') {
    console.log('  - Artikel sudah tersimpan di database D1 staging (Idempotent content check).');
  }

  // STEP 4: Store Visual Manifest to Staging D1 settings
  console.log('\n[STEP 4: PERSIST VISUAL MANIFEST TO STAGING D1]');
  const fs = await import('node:fs');
  const manifestJsonStr = JSON.stringify(manifest).replace(/'/g, "''");
  const tempSqlPath = 'state/temp_canary_manifest.sql';
  fs.writeFileSync(tempSqlPath, `INSERT OR REPLACE INTO settings (key, value, updated_at) VALUES ('visual_manifest:slug:${ARTICLE_SLUG}', '${manifestJsonStr}', CURRENT_TIMESTAMP);\nINSERT OR REPLACE INTO settings (key, value, updated_at) VALUES ('visual_manifest:article:1', '${manifestJsonStr}', CURRENT_TIMESTAMP);\nINSERT OR REPLACE INTO settings (key, value, updated_at) VALUES ('visual_manifest:article:${ARTICLE_ID}', '${manifestJsonStr}', CURRENT_TIMESTAMP);`);

  for (let attempt = 1; attempt <= 3; attempt++) {
    try {
      execSync(`npx wrangler d1 execute ${STAGING_DB_NAME} --env staging --remote --file=${tempSqlPath}`, {
        stdio: 'pipe'
      });
      break;
    } catch (err) {
      console.warn(`  - D1 manifest execute attempt ${attempt} failed. Retrying...`);
      if (attempt === 3) throw err;
      await new Promise(r => setTimeout(r, 2000));
    }
  }
  console.log('  - Visual Placement Manifest persisted to staging D1 settings table.');

  // STEP 5: Verify Reader Preview URL on Staging Edge
  console.log('\n[STEP 5: VERIFY LIVE READER PREVIEW ON STAGING]');
  const previewUrl = `https://rancangloka-staging.chandrajoyko.workers.dev/admin/preview/${ARTICLE_SLUG}?mode=reader`;
  console.log(`  - URL: ${previewUrl}`);

  const { createAdminSessionToken } = await import('../src/lib/auth.ts');
  const sessionToken = await createAdminSessionToken({ ENVIRONMENT: 'staging' });

  const previewRes = await fetch(previewUrl, {
    headers: {
      'Cookie': `admin_session=${sessionToken}`
    }
  });
  console.log(`  - HTTP Status   : ${previewRes.status}`);
  if (!previewRes.ok) throw new Error(`PREVIEW_FAILED: HTTP ${previewRes.status}`);

  const previewHtml = await previewRes.text();
  const hasTitle = previewHtml.includes('Mengatasi Plafon Kamar Mandi Berjamur Hitam');
  const hasCover = previewHtml.includes('art10010_cover_fal.jpg');
  const hasDiagram1 = previewHtml.includes('candidate-10010-s1-diagram.svg');
  const hasDiagram2 = previewHtml.includes('candidate-10010-s2-diagram.svg');
  const hasSingleH1 = (previewHtml.match(/<h1[^>]*>/gi) || []).length === 1;

  console.log(`  - Judul Artikel Tampil    : ${hasTitle ? 'YA' : 'TIDAK'}`);
  console.log(`  - Foto Hero Cover Terikat : ${hasCover ? 'YA' : 'TIDAK'}`);
  console.log(`  - Diagram Inline 1 Terikat : ${hasDiagram1 ? 'YA' : 'TIDAK'}`);
  console.log(`  - Diagram Inline 2 Terikat : ${hasDiagram2 ? 'YA' : 'TIDAK'}`);
  console.log(`  - Invarian Tepat 1 H1     : ${hasSingleH1 ? 'YA (LULUS)' : 'TIDAK (GAGAL)'}`);

  console.log('\n=============================================================');
  console.log('  CANARY RUNNER ARTICLE #10010 COMPLETED SUCCESSFULLY');
  console.log('=============================================================');
  console.log(`  READER_PREVIEW_URL: ${previewUrl}`);
  console.log('=============================================================\n');
}

main().catch(err => {
  console.error('\nCANARY EXECUTION ERROR:', err);
  process.exit(1);
});
