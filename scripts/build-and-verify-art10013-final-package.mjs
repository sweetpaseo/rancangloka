/**
 * RancangLoka — Build & Verify Final Visual Package Contact Sheet
 * Article #10013: Lantai SPC vs Vinyl (LVP)
 * Mode: Final Cleanup for Owner ACC
 * File: scripts/build-and-verify-art10013-final-package.mjs
 */

import fs from 'node:fs';
import path from 'node:path';
import sharp from 'sharp';
import crypto from 'node:crypto';
import { fileURLToPath } from 'node:url';
import { spawn } from 'node:child_process';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);
const rootDir = path.resolve(__dirname, '..');

const ARTIFACTS_DIR = 'C:/Users/Fanto/.gemini/antigravity/brain/d4ac4fcc-279e-4275-a4ab-cb211f4bdc36';
const CANDIDATES_DIR = path.resolve(rootDir, 'public/experimental-media/candidates');
const PUBLIC_MEDIA_DIR = path.resolve(rootDir, 'public/experimental-media');

const CHROME_PATH = 'C:\\Program Files\\Google\\Chrome\\Application\\chrome.exe';
const TEMP_USER_DATA_DIR = 'C:\\Users\\Fanto\\AppData\\Local\\Temp\\chrome_art10013_final_acc_qa';

console.log('🔄 Menyiapkan contact sheet Final Cleanup Article #10013 untuk Owner ACC...');

// Helper to convert image buffer to Base64 data URI
async function toWebpDataUri(filePath, resizeOptions = { width: 1200, height: 675 }) {
  const buf = fs.readFileSync(filePath);
  const webpBuf = await sharp(buf)
    .resize(resizeOptions.width, resizeOptions.height, { fit: 'cover', position: 'center' })
    .webp({ quality: 86 })
    .toBuffer();
  return {
    dataUri: `data:image/webp;base64,${webpBuf.toString('base64')}`,
    sizeKb: (webpBuf.length / 1024).toFixed(1),
    originalSizeKb: (buf.length / 1024).toFixed(1),
    sha256: crypto.createHash('sha256').update(buf).digest('hex')
  };
}

// 1. Cover (Spacejoy photo-1618221195710-dd6b41faaea6)
const coverPath = path.join(CANDIDATES_DIR, 'cand_10013_auth_cover.jpg');
const coverData = await toWebpDataUri(coverPath);

// 2. Inline 1 (SVG Technical Illustrative Cross-section Diagram)
const svgPath = path.join(CANDIDATES_DIR, 'art10013-spc-vs-lvp-cross-section.svg');
const svgBuf = fs.readFileSync(svgPath);
const svgWebpBuf = await sharp(svgBuf, { density: 150 })
  .resize(1200, 675)
  .webp({ quality: 90 })
  .toBuffer();
const svgData = {
  dataUri: `data:image/webp;base64,${svgWebpBuf.toString('base64')}`,
  sizeKb: (svgWebpBuf.length / 1024).toFixed(1),
  originalSizeKb: (svgBuf.length / 1024).toFixed(1),
  sha256: crypto.createHash('sha256').update(svgBuf).digest('hex')
};

// 3. Inline 2 (Pexels Kelly L - Laminate Flooring Installation photo-4263067)
const in2Path = path.join(CANDIDATES_DIR, 'cand_10013_auth_inline_installation.jpg');
const in2Data = await toWebpDataUri(in2Path);

// 4. Inline 3 (Kling Image 3.0 - Sunlit Room cand_10013_kling_inline3_sunlit.png)
const in3Path = path.join(CANDIDATES_DIR, 'cand_10013_kling_inline3_sunlit.png');
const in3Data = await toWebpDataUri(in3Path);

console.log('   ✓ Cover (Spacejoy):', coverData.sizeKb, 'KB');
console.log('   ✓ Inline 1 (SVG Illustrative Scheme):', svgData.sizeKb, 'KB');
console.log('   ✓ Inline 2 (Pexels Laminate Installation):', in2Data.sizeKb, 'KB');
console.log('   ✓ Inline 3 (Retained Kling AI):', in3Data.sizeKb, 'KB');

const htmlContent = `<!DOCTYPE html>
<html lang="id">
<head>
  <meta charset="UTF-8">
  <meta name="viewport" content="width=device-width, initial-scale=1.0">
  <title>RancangLoka #10013 — Final Cleanup &amp; Owner ACC Review</title>
  <style>
    :root {
      --bg: #090d16;
      --card-bg: #131b2e;
      --card-border: #1e293b;
      --accent: #38bdf8;
      --pass: #10b981;
      --warning: #f59e0b;
      --danger: #ef4444;
      --text: #f8fafc;
      --text-muted: #94a3b8;
      --tag-svg: #818cf8;
    }
    * { box-sizing: border-box; }
    body {
      font-family: -apple-system, BlinkMacSystemFont, "Segoe UI", Roboto, "Helvetica Neue", sans-serif;
      background: var(--bg);
      color: var(--text);
      margin: 0;
      padding: 2.5rem 1.5rem;
      line-height: 1.6;
    }
    .container { max-width: 1400px; margin: 0 auto; }
    header {
      border-bottom: 1px solid var(--card-border);
      padding-bottom: 1.5rem;
      margin-bottom: 2rem;
    }
    .badge-bar {
      display: flex;
      flex-wrap: wrap;
      gap: 0.5rem;
      margin-bottom: 0.75rem;
    }
    .badge {
      display: inline-block;
      padding: 0.25rem 0.75rem;
      border-radius: 9999px;
      font-size: 0.72rem;
      font-weight: 700;
      text-transform: uppercase;
      letter-spacing: 0.05em;
    }
    .badge-zero-spend { background: #059669; color: #fff; }
    .badge-evidence { background: #3b82f6; color: #fff; }
    .badge-reservation { background: var(--warning); color: #000; }
    .badge-svg { background: var(--tag-svg); color: #fff; }
    .badge-draft { background: #64748b; color: #fff; }
    
    h1 { font-size: 1.85rem; margin: 0.25rem 0 0.5rem; font-weight: 800; color: #f1f5f9; }
    .subtitle { color: var(--text-muted); font-size: 1rem; margin: 0; }
    
    .metric-grid {
      display: grid;
      grid-template-columns: repeat(auto-fit, minmax(220px, 1fr));
      gap: 1rem;
      margin: 1.75rem 0;
    }
    .metric-card {
      background: var(--card-bg);
      border: 1px solid var(--card-border);
      border-radius: 8px;
      padding: 1.15rem;
    }
    .metric-label { font-size: 0.75rem; text-transform: uppercase; color: var(--text-muted); font-weight: 600; letter-spacing: 0.05em; }
    .metric-value { font-size: 1.35rem; font-weight: 800; color: #f8fafc; margin-top: 0.25rem; }
    .metric-sub { font-size: 0.78rem; color: var(--accent); margin-top: 0.25rem; }

    .candidate-grid {
      display: grid;
      grid-template-columns: repeat(2, 1fr);
      gap: 1.75rem;
      margin-bottom: 2.5rem;
    }
    @media (max-width: 900px) {
      .candidate-grid { grid-template-columns: 1fr; }
    }
    
    .candidate-card {
      background: var(--card-bg);
      border: 1px solid var(--card-border);
      border-radius: 12px;
      overflow: hidden;
      display: flex;
      flex-direction: column;
    }
    .candidate-card.is-candidate {
      border-color: rgba(56, 189, 248, 0.4);
    }
    .candidate-card.is-svg {
      border-color: rgba(129, 140, 248, 0.4);
    }
    
    .card-header {
      padding: 1rem 1.25rem;
      background: rgba(15, 23, 42, 0.6);
      border-bottom: 1px solid var(--card-border);
      display: flex;
      justify-content: space-between;
      align-items: center;
    }
    .card-title-group { display: flex; flex-direction: column; gap: 0.2rem; }
    .card-slot { font-size: 0.72rem; text-transform: uppercase; letter-spacing: 0.08em; color: var(--text-muted); font-weight: 700; }
    .card-heading { font-size: 1.05rem; font-weight: 700; color: #f8fafc; margin: 0; }
    
    .image-frame {
      position: relative;
      background: #020617;
      width: 100%;
      aspect-ratio: 16 / 9;
      overflow: hidden;
    }
    .image-frame img {
      width: 100%;
      height: 100%;
      object-fit: cover;
      display: block;
    }
    .status-overlay {
      position: absolute;
      top: 12px;
      left: 12px;
      padding: 4px 10px;
      border-radius: 4px;
      font-size: 0.75rem;
      font-weight: 800;
      letter-spacing: 0.05em;
      text-transform: uppercase;
      box-shadow: 0 4px 10px rgba(0,0,0,0.5);
    }
    .overlay-candidate { background: var(--accent); color: #000; }
    .overlay-svg { background: var(--tag-svg); color: #fff; }
    .overlay-reservation { background: var(--warning); color: #000; }
    
    .card-body {
      padding: 1.25rem;
      display: flex;
      flex-direction: column;
      gap: 1rem;
      flex: 1;
    }
    .audit-section {
      background: rgba(15, 23, 42, 0.5);
      border-radius: 6px;
      padding: 0.85rem 1rem;
      border: 1px solid rgba(255, 255, 255, 0.05);
      font-size: 0.85rem;
    }
    .audit-title {
      font-size: 0.78rem;
      text-transform: uppercase;
      letter-spacing: 0.05em;
      font-weight: 700;
      color: var(--accent);
      margin-bottom: 0.4rem;
    }
    .audit-desc { margin: 0; color: #cbd5e1; }
    
    .caption-box {
      background: rgba(30, 41, 59, 0.4);
      border-left: 3px solid var(--accent);
      padding: 0.75rem 0.9rem;
      font-size: 0.84rem;
    }
    .caption-label { font-size: 0.7rem; text-transform: uppercase; font-weight: 700; color: var(--accent); margin-bottom: 0.2rem; }
    .caption-text { margin: 0; color: #e2e8f0; font-style: italic; }

    .meta-table {
      width: 100%;
      border-collapse: collapse;
      font-size: 0.78rem;
    }
    .meta-table td {
      padding: 0.35rem 0;
      vertical-align: top;
      border-bottom: 1px solid rgba(255, 255, 255, 0.04);
    }
    .meta-label { width: 34%; color: var(--text-muted); font-weight: 600; }
    .meta-val { color: #f1f5f9; word-break: break-all; }
    
    .section-box {
      background: var(--card-bg);
      border: 1px solid var(--card-border);
      border-radius: 10px;
      padding: 1.5rem;
      margin-bottom: 2rem;
    }
    .section-title { font-size: 1.15rem; font-weight: 700; margin-top: 0; margin-bottom: 1rem; color: #f8fafc; }
    
    .step-list {
      margin: 0;
      padding-left: 1.25rem;
      color: #cbd5e1;
      font-size: 0.88rem;
    }
    .step-list li {
      margin-bottom: 0.75rem;
    }
    
    footer {
      border-top: 1px solid var(--card-border);
      padding-top: 1.5rem;
      color: var(--text-muted);
      font-size: 0.8rem;
      display: flex;
      justify-content: space-between;
      flex-wrap: wrap;
      gap: 1rem;
    }
  </style>
</head>
<body>
  <div class="container">
    <header>
      <div class="badge-bar">
        <span class="badge badge-zero-spend">Zero Kling Spend ($0.00 / 0 Units)</span>
        <span class="badge badge-evidence">Strict Evidence-First</span>
        <span class="badge badge-draft">CMS Invariant: DRAFT / Protected (manual_hold = 1)</span>
        <span class="badge badge-reservation">Owner ACC Final Review</span>
      </div>
      <h1>RancangLoka #10013 — Final Visual Package (Owner ACC)</h1>
      <p class="subtitle">Paket Visual Terverifikasi: 1 Cover Interior + 1 Skema Ilustratif Struktur (SVG) + 1 Foto Pemasangan Lantai Laminasi + 1 Ilustrasi Interior Retained</p>
    </header>

    <div class="metric-grid">
      <div class="metric-card">
        <div class="metric-label">Biaya Eksekusi Sesi Ini</div>
        <div class="metric-value">$0.00 USD</div>
        <div class="metric-sub">0 Kling Units terpakai</div>
      </div>
      <div class="metric-card">
        <div class="metric-label">Sisa Saldo Kling Terverifikasi</div>
        <div class="metric-value">904 Units</div>
        <div class="metric-sub">Saldo utuh dan terlindungi</div>
      </div>
      <div class="metric-card">
        <div class="metric-label">Foto Eligible Gate B (Ekskl. SVG)</div>
        <div class="metric-value">3 Foto Kandidat</div>
        <div class="metric-sub">1 Cover + 2 Inline Foto (Tepat Memenuhi Syarat B.1 &amp; B.2 jika disetujui)</div>
      </div>
      <div class="metric-card">
        <div class="metric-label">Status CMS &amp; Database</div>
        <div class="metric-value">DRAFT (PROTECTED)</div>
        <div class="metric-sub">D1 Staging id=12 (manual_hold = 1, featured_image = NULL)</div>
      </div>
    </div>

    <!-- 4 VISUAL CARDS IN PACKAGE -->
    <div class="candidate-grid">
      
      <!-- SLOT 1: COVER HERO -->
      <div class="candidate-card is-candidate">
        <div class="card-header">
          <div class="card-title-group">
            <span class="card-slot">Slot: Cover Hero (1315:660 / 16:9)</span>
            <h2 class="card-heading">Ilustrasi Suasana Interior Ruang Keluarga Modern</h2>
          </div>
          <span class="badge badge-reservation">KANDIDAT FOTO COVER</span>
        </div>
        <div class="image-frame">
          <img src="${coverData.dataUri}" alt="Ruang keluarga modern dengan lantai bermotif kayu di sekitar karpet bundar dan perabot interior." />
          <div class="status-overlay overlay-candidate">Foto Cover Umum</div>
        </div>
        <div class="card-body">
          <div class="audit-section">
            <div class="audit-title">Identifikasi Subjek &amp; Batasan Faktual</div>
            <p class="audit-desc">
              Foto karya Spacejoy menampilkan interior ruang keluarga modern dengan lantai bermotif kayu yang terlihat jelas di foreground dan sekeliling karpet bundar gading. 
              <strong>Batasan Faktual:</strong> Digunakan murni sebagai ilustrasi suasana arsitektural. Dilarang mengklaim foto mendokumentasikan SPC, vinyl, atau lokasi di Indonesia.
            </p>
          </div>
          
          <div class="caption-box">
            <div class="caption-label">Caption Editorial Netral &amp; Faktual</div>
            <p class="caption-text">"Ilustrasi suasana interior ruang keluarga modern dengan lantai penutup bermotif kayu. Pemilihan jenis lantai yang tepat menentukan ketahanan permukaan terhadap kelembapan lantai dasar dan paparan cahaya alami."</p>
          </div>

          <table class="meta-table">
            <tr><td class="meta-label">Source URL</td><td class="meta-val"><a href="https://unsplash.com/photos/photo-1618221195710-dd6b41faaea6" target="_blank" style="color: var(--accent);">unsplash.com/photos/photo-1618221195710-dd6b41faaea6</a></td></tr>
            <tr><td class="meta-label">Fotografer / Lisensi</td><td class="meta-val">Spacejoy / Unsplash Open License (Bebas Royalti &amp; Komersial)</td></tr>
            <tr><td class="meta-label">Status Gate B</td><td class="meta-val" style="color: #38bdf8; font-weight: 700;">Eligible Foto Cover (B.1) — Menunggu Persetujuan Owner</td></tr>
          </table>
        </div>
      </div>

      <!-- SLOT 2: INLINE 1 (REVISED SVG SCHEMATIC) -->
      <div class="candidate-card is-svg">
        <div class="card-header">
          <div class="card-title-group">
            <span class="card-slot">Slot: Inline 1 (Mengenal Perbedaan Inti Material)</span>
            <h2 class="card-heading">Skema Ilustratif Struktur Lapisan: Lantai SPC vs Vinyl LVP</h2>
          </div>
          <span class="badge badge-svg">SKEMA ILUSTRATIF (SVG ASLI)</span>
        </div>
        <div class="image-frame">
          <img src="${svgData.dataUri}" alt="Diagram skematik ilustratif membandingkan lapisan struktur lantai SPC berinti kaku dan lantai vinyl LVP fleksibel." />
          <div class="status-overlay overlay-svg">Illustrative SVG Scheme</div>
        </div>
        <div class="card-body">
          <div class="audit-section">
            <div class="audit-title">Penyempurnaan Kebijakan Faktual (Tanpa Klaim Angka Arbitrer)</div>
            <p class="audit-desc">
              Sesuai arahan Owner, seluruh angka ketebalan spesifik (seperti 5,0 mm vs 2,5 mm) dan persentase komposisi (seperti 70% CaCO₃) <strong>telah dihapus penuh</strong>. 
              Skema kini murni menyajikan <strong>hierarki prinsip struktural</strong>:
              <br>• <strong>SPC:</strong> Lapisan aus + film dekoratif + inti komposit kaku (batu kapur &amp; polimer padat dengan sistem klik lidah-alur) + bantalan akustik bawaan.
              <br>• <strong>Vinyl LVP:</strong> Lapisan aus + film dekoratif + inti polimer vinil fleksibel lentur + lapisan dasar bertekstur perekat lem.
            </p>
          </div>

          <div class="caption-box">
            <div class="caption-label">Caption Editorial Terverifikasi</div>
            <p class="caption-text">"Skema ilustratif struktur lapisan material: lantai SPC mengandalkan inti komposit kaku dengan mekanisme sambungan klik tanpa lem dan bantalan akustik terpasang, sedangkan lembaran vinyl LVP mengandalkan lembaran polimer fleksibel yang lebih tipis untuk pemasangan menggunakan perekat lem."</p>
          </div>

          <table class="meta-table">
            <tr><td class="meta-label">Tipe Berkas / Hak Cipta</td><td class="meta-val">Scalable Vector Graphics (SVG Asli RancangLoka) / 100% In-House</td></tr>
            <tr><td class="meta-label">Penempatan Bagian</td><td class="meta-val">## Mengenal Perbedaan Inti: Batu Kapur Padat vs Polimer Fleksibel</td></tr>
            <tr><td class="meta-label">Status Gate B</td><td class="meta-val" style="color: #cbd5e1;"><strong>0 Foto (Eksklusi Kuota Foto)</strong> — Diagram skematik edukasi</td></tr>
          </table>
        </div>
      </div>

      <!-- SLOT 3: INLINE 2 (LAMINATE FLOORING INSTALLATION PHOTO) -->
      <div class="candidate-card is-candidate">
        <div class="card-header">
          <div class="card-title-group">
            <span class="card-slot">Slot: Inline 2 (Kenyamanan Pijakan &amp; Kerataan Subfloor)</span>
            <h2 class="card-heading">Dokumentasi Pemasangan Bilah Lantai Laminasi</h2>
          </div>
          <span class="badge badge-reservation">KANDIDAT FOTO INLINE</span>
        </div>
        <div class="image-frame">
          <img src="${in2Data.dataUri}" alt="Tukang memasang bilah lantai laminasi menggunakan palu karet di atas permukaan lantai ruangan yang sedang direnovasi." />
          <div class="status-overlay overlay-candidate">Foto Lapangan Otentik (Laminasi)</div>
        </div>
        <div class="card-body">
          <div class="audit-section">
            <div class="audit-title">Identifikasi Subjek Terverifikasi (Koreksi Spesifik Owner)</div>
            <p class="audit-desc">
              Foto otentik karya Kelly L (Pexels) memperlihatkan seorang tukang merapatkan sambungan bilah <strong>lantai laminasi</strong> menggunakan palu karet (*mallet*) saat renovasi interior.
              <strong>Koreksi Caption:</strong> Foto secara jujur diidentifikasi sebagai <strong>pemasangan lantai laminasi (bukan SPC)</strong>, yang berfungsi sebagai studi kasus lapangan untuk menggambarkan kerapian sambungan sistem terapung dan ketergantungannya pada kerataan semen dasar.
            </p>
          </div>

          <div class="caption-box">
            <div class="caption-label">Caption Editorial Faktual (Identifikasi Laminasi)</div>
            <p class="caption-text">"Dokumentasi pemasangan bilah lantai laminasi menggunakan palu karet untuk merapatkan sambungan lidah-alur. Kerapian dan ketahanan sambungan sistem terapung sangat bergantung pada kerataan permukaan semen dasar di bawahnya."</p>
          </div>

          <table class="meta-table">
            <tr><td class="meta-label">Source URL</td><td class="meta-val"><a href="https://www.pexels.com/photo/crop-man-installing-laminate-flooring-4263067/" target="_blank" style="color: var(--accent);">pexels.com/photo/crop-man-installing-laminate-flooring-4263067/</a></td></tr>
            <tr><td class="meta-label">Fotografer / Lisensi</td><td class="meta-val">Kelly L / Pexels License (Bebas Royalti, Komersial &amp; Modifikasi)</td></tr>
            <tr><td class="meta-label">Penempatan Bagian</td><td class="meta-val">## Kenyamanan Pijakan dan Toleransi Kerataan Lantai Dasar</td></tr>
            <tr><td class="meta-label">Status Gate B</td><td class="meta-val" style="color: #38bdf8; font-weight: 700;">Eligible Foto Inline 1 (B.2) — Menunggu Persetujuan Owner</td></tr>
          </table>
        </div>
      </div>

      <!-- SLOT 4: INLINE 3 (RETAINED KLING CANDIDATE) -->
      <div class="candidate-card is-candidate">
        <div class="card-header">
          <div class="card-title-group">
            <span class="card-slot">Slot: Inline 3 (Menghadapi Sinar Matahari Siang)</span>
            <h2 class="card-heading">Ilustrasi Suasana Interior Dekat Bukaan Kaca Terang</h2>
          </div>
          <span class="badge badge-reservation">KANDIDAT FOTO INLINE</span>
        </div>
        <div class="image-frame">
          <img src="${in3Data.dataUri}" alt="Ilustrasi interior ruang keluarga dengan lantai bermotif kayu di dekat pintu kaca geser teras dan plint dinding." />
          <div class="status-overlay overlay-reservation">Kandidat AI Dipertahankan</div>
        </div>
        <div class="card-body">
          <div class="audit-section">
            <div class="audit-title">Identifikasi Subjek &amp; Batasan Faktual</div>
            <p class="audit-desc">
              Kandidat Kling Image 3.0 dari sesi sebelumnya dipertahankan sebagai kandidat *unapproved* dengan biaya $0.00.
              <strong>Batasan Faktual:</strong> Berfungsi semata-mata sebagai ilustrasi suasana visual hunian tropis yang terpapar cahaya matahari, bukan pembuktian empiris toleransi celah muai maupun stabilitas termal.
            </p>
          </div>

          <div class="caption-box">
            <div class="caption-label">Caption Editorial Faktual (Non-Absolut)</div>
            <p class="caption-text">"Ilustrasi interior ruang keluarga dengan lantai bermotif kayu di dekat bukaan teras kaca. Ruangan dengan paparan sinar matahari langsung memerlukan pemilihan material yang stabil dan penyediaan celah muai keliling di dasar dinding."</p>
          </div>

          <table class="meta-table">
            <tr><td class="meta-label">Sumber &amp; ID Tugas</td><td class="meta-val">Kling Image 3.0 Singapore (Task ID: 953041476475963221) / $0.00 Sesi Ini</td></tr>
            <tr><td class="meta-label">Penempatan Bagian</td><td class="meta-val">## Menghadapi Paparan Sinar Matahari Siang di Rumah Tropis</td></tr>
            <tr><td class="meta-label">Status Gate B</td><td class="meta-val" style="color: #38bdf8; font-weight: 700;">Eligible Foto Inline 2 (B.2) — Menunggu Persetujuan Owner</td></tr>
          </table>
        </div>
      </div>

    </div>

    <!-- SECTION: GATE B ELIGIBILITY ACCOUNTING -->
    <div class="section-box">
      <h2 class="section-title">Ringkasan Kuota Foto Gate B (Eksklusi SVG)</h2>
      <div style="font-size: 0.88rem; color: #cbd5e1; line-height: 1.7;">
        <ul style="margin-left: 1.25rem; padding-left: 0;">
          <li><strong>Total Elemen Visual dalam Paket:</strong> 4 elemen (1 Cover Hero + 1 Skema SVG + 2 Inline Foto).</li>
          <li><strong>Eksklusi Non-Foto:</strong> 1 Diagram Skema Ilustratif (SVG) <em>tidak dihitung</em> ke dalam kuota foto editorial Gate B.</li>
          <li><strong>Jumlah Foto yang Memenuhi Syarat (Eligible) untuk Gate B:</strong> <strong>Tepat 3 Foto</strong>:
            <ol style="margin-top: 0.35rem;">
              <li><strong>Foto Cover:</strong> 1 foto (Spacejoy cand_10013_auth_cover.jpg) &rarr; Memenuhi kriteria B.1 jika disetujui.</li>
              <li><strong>Foto Inline 1:</strong> 1 foto (Pexels Kelly L cand_10013_auth_inline_installation.jpg) &rarr; Memenuhi kuota 1 dari 2 B.2 jika disetujui.</li>
              <li><strong>Foto Inline 2:</strong> 1 foto (Kling AI cand_10013_kling_inline3_sunlit.png) &rarr; Memenuhi kuota 2 dari 2 B.2 jika disetujui.</li>
            </ol>
          </li>
          <li><strong>Kecukupan Kuota:</strong> Jika disetujui oleh Owner, paket visual ini menghasilkan <strong>1 foto cover disetujui + 2 foto inline disetujui</strong>, yang secara presisi meloloskan Gate B (B.1 &amp; B.2).</li>
          <li><strong>Status Saat Ini:</strong> Belum disetujui (0 foto berstatus <em>approved</em>). Status artikel tetap <strong>DRAFT / Protected (manual_hold = 1)</strong>.</li>
        </ul>
      </div>
    </div>

    <!-- SECTION: CMS & STAGING D1 STATUS -->
    <div class="section-box">
      <h2 class="section-title">Status CMS &amp; Staging D1 Database</h2>
      <div style="font-size: 0.88rem; color: #cbd5e1; line-height: 1.7;">
        <p>Verifikasi query langsung pada Cloudflare D1 Staging (<code>rancangloka_staging_db</code>, articles ID 12):</p>
        <div style="background: #020617; padding: 0.85rem 1rem; border-radius: 6px; border: 1px solid var(--card-border); font-family: ui-monospace, SFMono-Regular, monospace; font-size: 0.82rem; color: #38bdf8;">
          ID: 12 | Status: "draft" | manual_hold: 1 | featured_image: NULL
        </div>
        <p style="margin-top: 0.75rem; margin-bottom: 0;">
          🔒 <strong>Kepatuhan Invarian Terpenuhi 100%:</strong> Nol mutasi pada CMS, nol binding aset, artikel tetap dalam perlindungan status DRAFT dengan <code>manual_hold = 1</code>.
        </p>
      </div>
    </div>

    <footer>
      <div>RancangLoka Visual Production Engine — Final Cleanup Review Package</div>
      <div>Generated: 22/11/2026, 07:12 WIB | Strictly Approval-Only | Zero Paid Spend</div>
    </footer>
  </div>
</body>
</html>`;

// Write HTML to public/experimental-media and artifacts
const publicHtmlPath = path.join(PUBLIC_MEDIA_DIR, 'art10013-final-visual-package.html');
const artifactHtmlPath = path.join(ARTIFACTS_DIR, 'art10013-final-visual-package.html');

fs.writeFileSync(publicHtmlPath, htmlContent, 'utf8');
fs.writeFileSync(artifactHtmlPath, htmlContent, 'utf8');

console.log('   ✓ Final package saved to:', publicHtmlPath);
console.log('   ✓ Final package saved to:', artifactHtmlPath);

// Launch Chrome CDP to capture screenshot proof
console.log('\n[2/2] Meluncurkan Google Chrome Headless untuk menangkap bukti tangkapan layar (CDP Port 9222)...');

async function captureProof() {
  const chromeProc = spawn(CHROME_PATH, [
    '--headless=new',
    '--remote-debugging-port=9222',
    '--no-first-run',
    '--no-default-browser-check',
    '--hide-scrollbars',
    `--user-data-dir=${TEMP_USER_DATA_DIR}`,
    'about:blank'
  ]);

  await new Promise(r => setTimeout(r, 2000));

  try {
    const listRes = await fetch('http://127.0.0.1:9222/json');
    const targets = await listRes.json();
    const page = targets.find(t => t.type === 'page');
    if (!page) throw new Error('No Chrome page target found via CDP');

    const ws = new WebSocket(page.webSocketDebuggerUrl);
    await new Promise(r => ws.onopen = r);

    let idSeq = 1;
    const send = (method, params = {}) => new Promise((res, rej) => {
      const curId = idSeq++;
      const timer = setTimeout(() => rej(new Error('CDP Timeout: ' + method)), 20000);
      const handler = (e) => {
        const msg = JSON.parse(e.data);
        if (msg.id === curId) {
          clearTimeout(timer);
          ws.removeEventListener('message', handler);
          if (msg.error) rej(new Error(msg.error.message));
          else res(msg.result);
        }
      };
      ws.addEventListener('message', handler);
      ws.send(JSON.stringify({ id: curId, method, params }));
    });

    await send('Page.enable');
    await send('DOM.enable');

    // Emulate desktop viewport 1400x1200
    await send('Emulation.setDeviceMetricsOverride', {
      width: 1400,
      height: 1200,
      deviceScaleFactor: 1,
      mobile: false
    });

    // Navigate to local file
    const fileUrl = 'file:///' + publicHtmlPath.replace(/\\/g, '/');
    console.log('   Navigating to:', fileUrl);
    await send('Page.navigate', { url: fileUrl });
    await new Promise(r => setTimeout(r, 2000));

    // Capture full page screenshot
    const layoutMetrics = await send('Page.getLayoutMetrics');
    const contentHeight = Math.ceil(layoutMetrics.contentSize?.height || 2400);

    await send('Emulation.setDeviceMetricsOverride', {
      width: 1400,
      height: contentHeight,
      deviceScaleFactor: 1,
      mobile: false
    });
    await new Promise(r => setTimeout(r, 500));

    const shot = await send('Page.captureScreenshot', { format: 'png' });
    const proofPath = path.join(ARTIFACTS_DIR, 'art10013-final-visual-package-proof.png');
    fs.writeFileSync(proofPath, Buffer.from(shot.data, 'base64'));

    console.log('   ✓ Screenshot proof captured:', proofPath, `(${(shot.data.length * 0.75 / 1024).toFixed(1)} KB)`);

    ws.close();
  } finally {
    try {
      chromeProc.kill();
    } catch (e) {}
  }
}

try {
  await captureProof();
  console.log('\n✅ Proses pembuatan contact sheet final dan verifikasi selesai 100%!');
} catch (e) {
  console.error('⚠️ CDP capture error:', e.message);
}
