import assert from 'node:assert/strict';
import { createAdminSessionToken } from '../src/lib/auth.ts';

async function verify() {
  console.log('Verifying Article 9992 (Japandi V3) Live Preview on http://localhost:4321...');
  const token = await createAdminSessionToken();
  const slug = 'panduan-desain-interior-japandi-ruang-minimalis';
  const url = `http://localhost:4321/admin/preview/${slug}`;
  
  const res = await fetch(url, {
    headers: { 'Cookie': `admin_session=${token}` }
  });

  assert.equal(res.status, 200, `Expected HTTP 200, got ${res.status}`);
  const html = await res.text();

  // 1. Preview mode verification
  assert.ok(html.includes('[PREVIEW]'), 'Page title must contain [PREVIEW]');
  assert.ok(html.includes('Prinsip Desain Japandi'), 'Page title must match article title');

  // 2. Owner-approved opening paragraph verification
  const expectedOpening = 'Japandi adalah gaya desain rumah yang menggabungkan kesederhanaan khas Jepang dengan kenyamanan gaya Skandinavia. Ciri utamanya adalah ruangan yang rapi, warna-warna lembut, furnitur simpel, dan penggunaan bahan alami seperti kayu.';
  assert.ok(html.includes(expectedOpening), 'HTML must contain owner-approved opening paragraph');

  // 3. New section headings verification
  assert.ok(html.includes('Akar Filosofis: Pertemuan Tradisi Jepang dan Skandinavia'), 'Must contain philosophical roots heading');
  assert.ok(html.includes('Menata Palet Warna: Rumus 60-30-10 yang Menenangkan'), 'Must contain color palette heading');
  assert.ok(html.includes('Memilih Furnitur: Profil Rendah dan Fungsionalitas Sehari-hari'), 'Must contain furniture heading');
  assert.ok(html.includes('Sentuhan Material: Menghadirkan Kehangatan Lewat Tekstur'), 'Must contain materials heading');
  assert.ok(html.includes('Pencahayaan: Terang Alami di Siang Hari, Hangat Menenangkan di Malam Hari'), 'Must contain lighting heading');
  assert.ok(html.includes('Kompromi dan Realitas Perawatan di Rumah Sehari-hari'), 'Must contain trade-offs heading');
  assert.ok(html.includes('Catatan Akhir Redaksi'), 'Must contain Catatan Akhir Redaksi (Warm Decision Handoff)');

  // 4. Absence of old rejected text
  assert.equal(html.includes('ruang kosong yang sulit digunakan'), false, 'HTML must not contain old rejected text');
  assert.equal(html.includes('Memilih gaya Japandi sering terasa lebih rumit daripada sekadar'), false, 'HTML must not contain old rejected opening');
  assert.equal(html.includes('Di sinilah dilema utamanya:'), false, 'HTML must not contain old pseudo-dilemma opening');

  // 5. Zero raw LaTeX syntax
  assert.equal(html.includes('\\text{'), false, 'HTML must not contain raw LaTeX');
  assert.equal(html.includes('$\\approx'), false, 'HTML must not contain raw LaTeX');

  // 6. Draft safety check
  assert.ok(html.includes('Status: DRAFT') || html.includes('draft'), 'Page must reflect draft status');

  console.log('✅ ALL ARTICLE 9992 (JAPANDI V3) LIVE PREVIEW CHECKS PASSED!');
}

verify().catch((err) => {
  console.error('❌ Verification failed:', err);
  process.exit(1);
});
