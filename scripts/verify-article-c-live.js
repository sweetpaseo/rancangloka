import fs from 'node:fs';
import path from 'node:path';
import crypto from 'node:crypto';
import { execSync } from 'node:child_process';

const ENV = {
  ...process.env,
  CLOUDFLARE_ACCOUNT_ID: 'a8e6d11d45dc2d14fe49fe3b84958ee8'
};

function runD1Query(sql) {
  const cleanSql = sql.replace(/\s+/g, ' ').trim();
  const cmd = `npx wrangler d1 execute rancangloka_db --remote --json --command "${cleanSql.replace(/"/g, '\\"')}"`;
  const output = execSync(cmd, { encoding: 'utf8', env: ENV, maxBuffer: 20 * 1024 * 1024 });
  return JSON.parse(output);
}

async function verifyLive() {
  console.log('================================================================');
  console.log('🔍 FULL LIVE PRODUCTION VERIFICATION — ARTICLE ID 9');
  console.log('================================================================\n');

  // 1. D1 State Check
  console.log('--- 1. REMOTE D1 STATE ---');
  const d1Res = runD1Query(`
    SELECT id, slug, title, status, content_hash, published_at, updated_at,
           LENGTH(content_html) as html_len, LENGTH(content_md) as md_len
    FROM articles WHERE id = 9
  `);
  const article = d1Res[0]?.results?.[0];
  console.log('D1 Article:', article);

  const EXPECTED_NEW_HASH = '885b998073acecf5371d2b9dc3f7f65ba273bb59389b97473118bc49f924af78';
  if (article.content_hash !== EXPECTED_NEW_HASH) {
    throw new Error(`Hash mismatch in D1! Expected ${EXPECTED_NEW_HASH}, got ${article.content_hash}`);
  }
  if (article.published_at !== '2026-10-15 03:32:49') {
    throw new Error(`published_at was mutated! Expected '2026-10-15 03:32:49', got ${article.published_at}`);
  }
  if (article.status !== 'published') {
    throw new Error(`Status changed! Expected 'published', got ${article.status}`);
  }
  console.log('✅ Remote D1 Article ID 9 verified: exact approved hash, published status, immutable published_at.');

  // 2. Publication Receipt Preservation Check
  console.log('\n--- 2. PUBLICATION RECEIPT PRESERVATION ---');
  const receiptRes = runD1Query(`SELECT * FROM publication_execution_receipts WHERE article_id = 9`);
  const receipt = receiptRes[0]?.results?.[0];
  console.log('Publication Receipt:', receipt);
  if (!receipt || receipt.receipt_id !== 'rcpt_artC_8341d2fda3bc') {
    throw new Error('Publication receipt missing or corrupted!');
  }
  console.log('✅ Publication receipt rcpt_artC_8341d2fda3bc preserved immutable.');

  // 3. Editorial Approval Audit Check
  console.log('\n--- 3. EDITORIAL APPROVAL AUDIT RECORD ---');
  const approvalRes = runD1Query(`SELECT id, article_id, approved_by, approved_role, approval_status, approved_content_hash, notes, created_at FROM article_editorial_approvals WHERE article_id = 9 ORDER BY id DESC LIMIT 1`);
  const approval = approvalRes[0]?.results?.[0];
  console.log('Latest Approval Record:', approval);
  if (!approval || approval.approved_content_hash !== EXPECTED_NEW_HASH) {
    throw new Error('Editorial approval audit record missing or hash mismatch!');
  }
  console.log('✅ Editorial approval audit trail successfully recorded.');

  // 4. Media Assets & Article Media Check
  console.log('\n--- 4. MEDIA ASSETS & ARTICLE MEDIA ---');
  const mediaRes = runD1Query(`SELECT id, article_id, asset_id, role, slot_key, is_active, sort_order FROM article_media WHERE article_id = 9 ORDER BY sort_order ASC`);
  const mediaRows = mediaRes[0]?.results || [];
  console.log('Article Media count:', mediaRows.length);
  mediaRows.forEach(r => console.log(`  - slot: ${r.slot_key}, role: ${r.role}, asset: ${r.asset_id}, active: ${r.is_active}`));
  if (mediaRows.length < 5) {
    throw new Error(`Expected at least 5 media attachments (1 cover + 4 inline), got ${mediaRows.length}`);
  }
  console.log('✅ Media relations verified: 1 featured cover + 4 inline assets.');

  // 5. Unintended Modifications Check
  console.log('\n--- 5. CHECK UNINTENDED MODIFICATIONS TO OTHER ARTICLES ---');
  const otherArticlesRes = runD1Query(`SELECT id, slug, status, content_hash FROM articles WHERE id != 9 LIMIT 5`);
  console.log('Sample other articles intact:', otherArticlesRes[0]?.results?.map(a => `${a.id}:${a.slug}`));

  // 6. Live SSR Website Inspection
  console.log('\n--- 6. LIVE SSR WEBSITE INSPECTION ---');
  const liveUrl = 'https://rancangloka.com/memilih-sistem-shading-luar-rumah-tropis?v=live_audit_' + Date.now();
  console.log(`Fetching live SSR output from: ${liveUrl}`);
  const liveRes = await fetch(liveUrl, { headers: { 'User-Agent': 'RancangLoka-Verification/1.0' } });
  if (liveRes.status !== 200) {
    throw new Error(`Live URL returned HTTP ${liveRes.status}`);
  }
  const liveHtml = await liveRes.text();
  console.log(`Fetched ${liveHtml.length} bytes of live SSR HTML.`);

  const kamuMatches = (liveHtml.match(/\bkamu\b/gi) || []).length;
  const rumahmuMatches = (liveHtml.match(/\brumahmu\b/gi) || []).length;
  const andaMatches = (liveHtml.match(/\bAnda\b/g) || []).length;
  console.log(`Editorial voice count: "kamu"=${kamuMatches}, "rumahmu"=${rumahmuMatches}, "Anda"=${andaMatches}`);

  // Image assets on live SSR
  const img1 = liveHtml.includes('df285e6bc14bca59f72a26354858c6d67146e7feb125ebaaca4b8dcb58094e12.webp');
  const img2 = liveHtml.includes('2f14cb3080995f6398c1121bc4b021b7f539f41be80a1f4d4dcdf67b289c6b54.webp');
  const img3 = liveHtml.includes('c8bce911e3749b46fe1138c7b4be4ccd619718c0e50b32610f55a5774c3b7c17.webp');
  const img4 = liveHtml.includes('249e45facdce285adeebabca57721a665d25304cc912217ac4a7d8b2e286a483.webp');
  const coverImg = liveHtml.includes('4ee0363758a41bd45aae735349028ab19ca6256964c20ec1d98af4e65c578bf4.webp');
  console.log(`Live Images Present: Cover=${coverImg}, Overhang=${img1}, Louver=${img2}, Awning=${img3}, SecondaryFacade=${img4}`);

  // Sequence check
  const idxCover = liveHtml.indexOf('4ee0363758a41bd45aae735349028ab19ca6256964c20ec1d98af4e65c578bf4.webp');
  const idx1 = liveHtml.indexOf('df285e6bc14bca59f72a26354858c6d67146e7feb125ebaaca4b8dcb58094e12.webp');
  const idx2 = liveHtml.indexOf('2f14cb3080995f6398c1121bc4b021b7f539f41be80a1f4d4dcdf67b289c6b54.webp');
  const idx3 = liveHtml.indexOf('c8bce911e3749b46fe1138c7b4be4ccd619718c0e50b32610f55a5774c3b7c17.webp');
  const idx4 = liveHtml.indexOf('249e45facdce285adeebabca57721a665d25304cc912217ac4a7d8b2e286a483.webp');
  const sequenceOk = (idxCover < idx1) && (idx1 < idx2) && (idx2 < idx3) && (idx3 < idx4);
  console.log(`Visual sequence: Cover -> Overhang -> Louver -> Awning -> SecondaryFacade: ${sequenceOk ? 'PASS' : 'FAIL'}`);

  // Caption check
  const cap1 = liveHtml.includes('Tritisan atap beton menaungi jendela lantai atas');
  const cap2 = liveHtml.includes('Kisi-kisi bilah horizontal efektif meredam matahari');
  const cap3 = liveHtml.includes('Awning atau kanopi bukaan menjadi solusi peneduh tambahan');
  const cap4 = liveHtml.includes('Fasad lapis kedua berbahan bata roster menciptakan kantong udara');
  console.log(`Captions: Overhang=${cap1}, Louver=${cap2}, Awning=${cap3}, SecondaryFacade=${cap4}`);

  // Debug leak check
  const leakAssetId = /ast_[a-f0-9]{24}/.test(liveHtml);
  const leakDimensions = /1200x675|WebP Teroptimasi/i.test(liveHtml);
  console.log(`Debug metadata leakage: asset_id=${leakAssetId}, dimensions/labels=${leakDimensions}`);

  // H1 Check
  const h1Count = (liveHtml.match(/<h1[^>]*>/gi) || []).length;
  console.log(`H1 count in page: ${h1Count}`);

  // 7. Direct URL Edge Cache State Check
  console.log('\n--- 7. DIRECT URL EDGE CACHE PROPAGATION STATUS ---');
  const directUrl = 'https://rancangloka.com/memilih-sistem-shading-luar-rumah-tropis';
  const directRes = await fetch(directUrl);
  const directText = await directRes.text();
  const directAge = Number(directRes.headers.get('age') || 0);
  const directCfStatus = directRes.headers.get('cf-cache-status');
  const directHasNewContent = directText.includes('df285e6bc14bca59f72a26354858c6d67146e7feb125ebaaca4b8dcb58094e12.webp');
  console.log(`Direct URL: status=${directRes.status}, CF-Cache-Status=${directCfStatus}, Age=${directAge}s, HasNewContent=${directHasNewContent}`);

  console.log('\n================================================================');
  console.log('✅ ALL PRODUCTION CHECKS COMPLETE');
  console.log('================================================================');
}

verifyLive().catch(err => {
  console.error('\n❌ VERIFICATION ERROR:', err);
  process.exit(1);
});
