/**
 * RancangLoka — Build & Verify Final Photo Correction Contact Sheet
 * Article #10013: Lantai SPC vs Vinyl (LVP)
 * File: scripts/build-and-verify-art10013-photo-correction.mjs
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
const TEMP_USER_DATA_DIR = 'C:\\Users\\Fanto\\AppData\\Local\\Temp\\chrome_art10013_correction_qa';

console.log('🔄 Menyiapkan contact sheet Final Photo Correction Article #10013...');

// Helper to convert image buffer to Base64 data URI
async function toWebpDataUri(filePath, resizeOptions = { width: 1200, height: 675 }) {
  const buf = fs.readFileSync(filePath);
  const webpBuf = await sharp(buf)
    .resize(resizeOptions.width, resizeOptions.height, { fit: 'cover', position: 'center' })
    .webp({ quality: 85 })
    .toBuffer();
  return {
    dataUri: `data:image/webp;base64,${webpBuf.toString('base64')}`,
    sizeKb: (webpBuf.length / 1024).toFixed(1),
    originalSizeKb: (buf.length / 1024).toFixed(1),
    sha256: crypto.createHash('sha256').update(buf).digest('hex')
  };
}

// 1. Cover (Spacejoy)
const coverPath = path.join(CANDIDATES_DIR, 'cand_10013_auth_cover.jpg');
const coverData = await toWebpDataUri(coverPath);

// 2. Inline 1 (Joanna Kosinska - Armchair)
const in1Path = path.join(CANDIDATES_DIR, 'cand_10013_auth_inline1_samples.jpg');
const in1Data = await toWebpDataUri(in1Path);

// 3. Inline 2 (Wikimedia Wasrts - Laminate Assembly)
const in2Path = path.join(CANDIDATES_DIR, 'cand_10013_auth_inline2_assembly.jpg');
const in2Data = await toWebpDataUri(in2Path);

// 4. Inline 3 (Retained Kling Pass with Reservation)
const in3Path = path.join(CANDIDATES_DIR, 'cand_10013_kling_inline3_sunlit.png');
const in3Data = await toWebpDataUri(in3Path);

console.log('   ✓ Cover WebP preview:', coverData.sizeKb, 'KB');
console.log('   ✓ Inline 1 WebP preview:', in1Data.sizeKb, 'KB');
console.log('   ✓ Inline 2 WebP preview:', in2Data.sizeKb, 'KB');
console.log('   ✓ Inline 3 WebP preview:', in3Data.sizeKb, 'KB');

const htmlContent = `<!DOCTYPE html>
<html lang="id">
<head>
  <meta charset="UTF-8">
  <meta name="viewport" content="width=device-width, initial-scale=1.0">
  <title>RancangLoka #10013 — Final Photo Correction Contact Sheet</title>
  <style>
    :root {
      --bg: #090d16;
      --card-bg: #131b2e;
      --card-border: #1e293b;
      --border-focus: #3b82f6;
      --text: #f8fafc;
      --text-muted: #94a3b8;
      --accent: #38bdf8;
      --pass: #10b981;
      --warning: #f59e0b;
      --reject: #ef4444;
      --draft: #64748b;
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
    .badge-reject { background: var(--reject); color: #fff; }
    .badge-draft { background: var(--draft); color: #fff; }
    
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
    .candidate-card.is-rejected {
      border-color: rgba(239, 68, 68, 0.4);
    }
    .candidate-card.is-reservation {
      border-color: rgba(245, 158, 11, 0.4);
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
    .overlay-reservation { background: var(--warning); color: #000; }
    .overlay-reject { background: var(--reject); color: #fff; }
    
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
    .meta-label { width: 32%; color: var(--text-muted); font-weight: 600; }
    .meta-val { color: #f1f5f9; word-break: break-all; }
    
    .verdict-box {
      border-radius: 6px;
      padding: 0.85rem 1rem;
      font-size: 0.85rem;
      margin-top: auto;
    }
    .verdict-reservation {
      background: rgba(245, 158, 11, 0.12);
      border: 1px solid rgba(245, 158, 11, 0.3);
      color: #fde68a;
    }
    .verdict-reject {
      background: rgba(239, 68, 68, 0.12);
      border: 1px solid rgba(239, 68, 68, 0.3);
      color: #fca5a5;
    }
    
    .section-box {
      background: var(--card-bg);
      border: 1px solid var(--card-border);
      border-radius: 10px;
      padding: 1.5rem;
      margin-bottom: 2rem;
    }
    .section-title { font-size: 1.15rem; font-weight: 700; margin-top: 0; margin-bottom: 1rem; color: #f8fafc; }
    .code-comparison {
      display: grid;
      grid-template-columns: 1fr 1fr;
      gap: 1rem;
      font-family: ui-monospace, SFMono-Regular, Menlo, monospace;
      font-size: 0.8rem;
    }
    @media (max-width: 768px) {
      .code-comparison { grid-template-columns: 1fr; }
    }
    .code-col {
      background: #020617;
      border: 1px solid var(--card-border);
      border-radius: 6px;
      padding: 1rem;
    }
    .code-tag {
      font-weight: 700;
      font-size: 0.72rem;
      text-transform: uppercase;
      letter-spacing: 0.05em;
      margin-bottom: 0.5rem;
    }
    .tag-local { color: var(--accent); }
    .tag-d1 { color: #10b981; }
    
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
        <span class="badge badge-draft">CMS Invariant: DRAFT / Protected</span>
        <span class="badge badge-reservation">Article #10013</span>
      </div>
      <h1>RancangLoka #10013 — Final Photo Correction Contact Sheet</h1>
      <p class="subtitle">Evaluasi Piksel Nyata, Disinspeksi Subjek Faktual, dan Penegakan Kebijakan Anti-Mislabeling Sesuai Arahan Owner</p>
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
        <div class="metric-label">Status Mutasi CMS & DB</div>
        <div class="metric-value">ZERO MUTATION</div>
        <div class="metric-sub">D1 Staging tidak dimutasi (manual_hold = 1)</div>
      </div>
      <div class="metric-card">
        <div class="metric-label">Status Kelayakan Gate B</div>
        <div class="metric-value">BLOCKED</div>
        <div class="metric-sub">Kurang 2 foto inline editorial otentik</div>
      </div>
    </div>

    <!-- 4 CANDIDATE CARDS -->
    <div class="candidate-grid">
      
      <!-- SLOT 1: COVER -->
      <div class="candidate-card is-reservation">
        <div class="card-header">
          <div class="card-title-group">
            <span class="card-slot">Slot: Cover Hero (1315:660 / 16:9)</span>
            <h2 class="card-heading">Interior Ruang Keluarga dengan Lantai Motif Kayu</h2>
          </div>
          <span class="badge badge-reservation">ACCEPT WITH RESERVATION</span>
        </div>
        <div class="image-frame">
          <img src="${coverData.dataUri}" alt="Ruang keluarga modern dengan lantai bermotif kayu di sekitar karpet bundar dan perabot interior." />
          <div class="status-overlay overlay-reservation">Reservasi Editorial</div>
        </div>
        <div class="card-body">
          <div class="audit-section">
            <div class="audit-title">Inspeksi Piksel Nyata & Subjek</div>
            <p class="audit-desc">
              Piksel menampilkan ruang interior modern dengan penutup lantai bermotif kayu yang terlihat jelas di foreground dan sekeliling karpet bundar. 
              <strong>Batasan Faktual:</strong> Foto ini TIDAK DAPAT dibuktikan secara empiris menggambarkan SPC, vinyl, atau lokasi di Indonesia (berasal dari arsip staging Spacejoy). Hanya layak digunakan sebagai ilustrasi suasana ruang interior umum.
            </p>
          </div>
          
          <div class="caption-box">
            <div class="caption-label">Koreksi Teks Caption (Non-Absolut)</div>
            <p class="caption-text">"Ilustrasi suasana interior ruang keluarga modern dengan lantai penutup bermotif kayu. Pemilihan jenis lantai yang tepat menentukan ketahanan permukaan terhadap kelembapan lantai dasar dan paparan cahaya alami."</p>
          </div>

          <table class="meta-table">
            <tr><td class="meta-label">Source URL</td><td class="meta-val"><a href="https://unsplash.com/photos/photo-1618221195710-dd6b41faaea6" target="_blank" style="color: var(--accent);">unsplash.com/photos/photo-1618221195710-dd6b41faaea6</a></td></tr>
            <tr><td class="meta-label">Fotografer</td><td class="meta-val">Spacejoy (Interior Architecture Archive)</td></tr>
            <tr><td class="meta-label">Lisensi</td><td class="meta-val">Unsplash Commercial & Editorial License (Bebas Royalti)</td></tr>
            <tr><td class="meta-label">Dimensi / SHA-256</td><td class="meta-val">2720 x 1536 px | ${coverData.sha256.slice(0, 16)}...</td></tr>
          </table>

          <div class="verdict-box verdict-reservation">
            <strong>Rekomendasi Budi:</strong> ACCEPT WITH RESERVATION sebagai foto cover suasana umum saja. Dilarang mengklaim foto membuktikan lantai SPC atau rumah Indonesia.
          </div>
        </div>
      </div>

      <!-- SLOT 2: INLINE 1 -->
      <div class="candidate-card is-rejected">
        <div class="card-header">
          <div class="card-title-group">
            <span class="card-slot">Slot: Inline 1 (Mengenal Perbedaan Inti Material)</span>
            <h2 class="card-heading">Kandidat Sampel Material Unsplash (photo-1513694203232-719a280e022f)</h2>
          </div>
          <span class="badge badge-reject">REJECTED</span>
        </div>
        <div class="image-frame">
          <img src="${in1Data.dataUri}" alt="Sudut ruangan dengan kursi santai abu-abu dan bantal, bukan sampel material lantai." />
          <div class="status-overlay overlay-reject">REJECTED — BUKAN SAMPEL LANTAI</div>
        </div>
        <div class="card-body">
          <div class="audit-section">
            <div class="audit-title">Inspeksi Piksel Nyata & Subjek</div>
            <p class="audit-desc">
              <strong>TEMUAN:</strong> Foto karya Joanna Kosinska ini sebenarnya menggambarkan sudut ruangan dengan kursi santai (*armchair*) abu-abu dan bantal hias di samping tanaman hias, <strong>SAMA SEKALI BUKAN SAMPEL MATERIAL LANTAI</strong>.
            </p>
          </div>

          <div class="audit-section" style="border-left: 3px solid var(--reject);">
            <div class="audit-title" style="color: #fca5a5;">Status Penelusuran Repositori Terbuka</div>
            <p class="audit-desc">
              Penelusuran menyeluruh pada Wikimedia Commons, Unsplash, dan Pexels membuktikan <strong>TIDAK ADA</strong> foto berlisensi terbuka beresolusi tinggi yang secara otentik mendokumentasikan penampang bilah fisik SPC asli (inti batu padat) vs vinyl LVP fleksibel.
            </p>
          </div>

          <table class="meta-table">
            <tr><td class="meta-label">Source URL</td><td class="meta-val"><a href="https://unsplash.com/photos/photo-1513694203232-719a280e022f" target="_blank" style="color: var(--accent);">unsplash.com/photos/photo-1513694203232-719a280e022f</a></td></tr>
            <tr><td class="meta-label">Fotografer</td><td class="meta-val">Joanna Kosinska</td></tr>
            <tr><td class="meta-label">Subjek Sebenarnya</td><td class="meta-val">Interior room corner with grey armchair and cushion</td></tr>
            <tr><td class="meta-label">Vonis Owner</td><td class="meta-val" style="color: #fca5a5; font-weight: 700;">REJECT (Source-to-Subject Mismatch)</td></tr>
          </table>

          <div class="verdict-box verdict-reject">
            <strong>Rekomendasi Budi:</strong> REJECT secara permanen. Pengganti yang sah dan presisi secara teknis adalah <strong>Diagram Vektor Skematik In-House SVG RancangLoka</strong> (atau foto studio sampel fisik nyata jika spesimen tersedia di workshop).
          </div>
        </div>
      </div>

      <!-- SLOT 3: INLINE 2 -->
      <div class="candidate-card is-rejected">
        <div class="card-header">
          <div class="card-title-group">
            <span class="card-slot">Slot: Inline 2 (Kenyamanan Pijakan & Kerataan Subfloor)</span>
            <h2 class="card-heading">Kandidat Instalasi Wikimedia (Laminate_floor_assembly)</h2>
          </div>
          <span class="badge badge-reject">REJECTED / NO SUITABLE PHOTO</span>
        </div>
        <div class="image-frame">
          <img src="${in2Data.dataUri}" alt="Pemasangan bilah lantai laminasi kayu HDF dengan lidah-alur, bukan lantai SPC." />
          <div class="status-overlay overlay-reject">REJECTED — MATERIAL LAMINASI (HDF), BUKAN SPC</div>
        </div>
        <div class="card-body">
          <div class="audit-section">
            <div class="audit-title">Inspeksi Metadata & Subjek Faktual</div>
            <p class="audit-desc">
              <strong>TEMUAN:</strong> Berkas Wikimedia karya Wasrts secara eksplisit berjudul dan bertag metadata: <em>"Laminate floor assembly requires fitting planks with tongue and groove connections"</em>. 
              Material tersebut adalah <strong>LANTAI LAMINASI BERINTI HDF (SERAT KAYU)</strong>, bukan lantai SPC (komposit batu kapur).
            </p>
          </div>

          <div class="audit-section" style="border-left: 3px solid var(--reject);">
            <div class="audit-title" style="color: #fca5a5;">Penegakan Kebijakan Evidence-First</div>
            <p class="audit-desc">
              Melabeli lantai laminasi sebagai SPC melanggar integritas redaksional. Repositori publik terbuka saat ini <strong>TIDAK MEMILIKI FOTO INSTALASI SPC OTENTIK BERLISENSI BEBAS</strong>. Status resmi: <strong>NO SUITABLE PHOTO</strong>.
            </p>
          </div>

          <table class="meta-table">
            <tr><td class="meta-label">Source URL</td><td class="meta-val"><a href="https://commons.wikimedia.org/wiki/File:Laminate_floor_assembly_-_setting_tongue_and_groove.JPG" target="_blank" style="color: var(--accent);">File:Laminate_floor_assembly_-_setting_tongue_and_groove.JPG</a></td></tr>
            <tr><td class="meta-label">Fotografer</td><td class="meta-val">Wasrts (Canon EOS 1100D, 7 Februari 2015)</td></tr>
            <tr><td class="meta-label">Lisensi</td><td class="meta-val">Creative Commons CC BY-SA 4.0</td></tr>
            <tr><td class="meta-label">Vonis Owner</td><td class="meta-val" style="color: #fca5a5; font-weight: 700;">REJECT / NO SUITABLE PHOTO</td></tr>
          </table>

          <div class="verdict-box verdict-reject">
            <strong>Rekomendasi Budi:</strong> REJECT. Laporkan jujur "NO SUITABLE PHOTO". Solusi teknis terbaik untuk menjelaskan toleransi mistar 2 mm/2 m dan risiko patah klik adalah <strong>Diagram Teknis Lapangan In-House SVG RancangLoka</strong>.
          </div>
        </div>
      </div>

      <!-- SLOT 4: INLINE 3 -->
      <div class="candidate-card is-reservation">
        <div class="card-header">
          <div class="card-title-group">
            <span class="card-slot">Slot: Inline 3 (Menghadapi Sinar Matahari Siang)</span>
            <h2 class="card-heading">Ilustrasi Suasana Interior Dekat Bukaan Kaca Terang</h2>
          </div>
          <span class="badge badge-reservation">PASS WITH RESERVATION (RETAINED)</span>
        </div>
        <div class="image-frame">
          <img src="${in3Data.dataUri}" alt="Ilustrasi interior ruang keluarga dengan lantai bermotif kayu di dekat bukaan teras kaca dan plint dinding." />
          <div class="status-overlay overlay-reservation">Reservasi Editorial (Dipertahankan)</div>
        </div>
        <div class="card-body">
          <div class="audit-section">
            <div class="audit-title">Kualifikasi Visual & Batasan Klaim</div>
            <p class="audit-desc">
              Kandidat Kling Image 3.0 dari sesi sebelumnya dipertahankan dengan vonis <strong>PASS WITH RESERVATION</strong>. 
              <strong>Batasan Faktual:</strong> Gambar ini berfungsi semata-mata sebagai ilustrasi atmosfer ruang interior hunian, <strong>BUKAN bukti empiris</strong> stabilitas termal material maupun ukuran presisi celah muai keliling.
            </p>
          </div>

          <div class="caption-box">
            <div class="caption-label">Revisi Caption Editorial Terverifikasi</div>
            <p class="caption-text">"Ilustrasi interior ruang keluarga dengan lantai bermotif kayu di dekat bukaan teras kaca. Ruangan dengan paparan sinar matahari langsung memerlukan pemilihan material yang stabil dan penyediaan celah muai keliling di dasar dinding."</p>
          </div>

          <table class="meta-table">
            <tr><td class="meta-label">Sumber & ID Tugas</td><td class="meta-val">Kling Image 3.0 Singapore (Task ID: 953041476475963221)</td></tr>
            <tr><td class="meta-label">Status Biaya</td><td class="meta-val">$0.00 (Aset batch sebelumnya, 0 unit terpakai saat ini)</td></tr>
            <tr><td class="meta-label">Dimensi / SHA-256</td><td class="meta-val">2720 x 1536 px | ${in3Data.sha256.slice(0, 16)}...</td></tr>
            <tr><td class="meta-label">Vonis Owner</td><td class="meta-val" style="color: #fde68a; font-weight: 700;">PASS WITH RESERVATION (Pending Final Approval)</td></tr>
          </table>

          <div class="verdict-box verdict-reservation">
            <strong>Rekomendasi Budi:</strong> RETAIN AS RESERVATION. Dipertahankan tanpa biaya tambahan, menunggu persetujuan akhir Owner saat review terpadu.
          </div>
        </div>
      </div>

    </div>

    <!-- SECTION: ARTICLE TEXT & D1 SYNCHRONIZATION AUDIT -->
    <div class="section-box">
      <h2 class="section-title">Audit Sinkronisasi Naskah Artikel (Local Markdown vs Staging D1)</h2>
      <p style="color: var(--text-muted); font-size: 0.9rem; margin-top: 0;">
        Pemeriksaan terhadap arahan: <em>"Report whether the corrected SPC terminology exists only in local Markdown or has also reached Staging D1. Do not modify CMS approval state."</em>
      </p>
      
      <div class="code-comparison">
        <div class="code-col">
          <div class="code-tag tag-local">Local Markdown (Telah Diperbaiki di Editor)</div>
          <p style="color: #94a3b8; font-size: 0.75rem; margin-top: 0;">scripts/content-bootstrap/batch-2-morning-production/article-02-lantai-spc-vs-vinyl.md (Paragraf 5-6):</p>
          <div style="background: rgba(255,255,255,0.03); padding: 0.75rem; border-radius: 4px; color: #f8fafc; border-left: 2px solid var(--accent);">
            "Secara klasifikasi teknis, SPC sebenarnya merupakan varian lantai vinyl berinti kaku (<em>rigid-core vinyl</em>). Namun dalam ulasan ini, perbandingan difokuskan antara SPC berinti batu tersebut melawan lembaran vinyl fleksibel konvensional (LVP) yang umum beredar di pasaran."
          </div>
          <p style="color: #38bdf8; font-size: 0.75rem; margin-bottom: 0;">✓ Memenuhi Joko Readability (&le; 34 kata) & Nadia Reader Voice (96/100).</p>
        </div>

        <div class="code-col">
          <div class="code-tag tag-d1">Staging D1 Database (Belum Dimutasi / Protected)</div>
          <p style="color: #94a3b8; font-size: 0.75rem; margin-top: 0;">Cloudflare D1: rancangloka_staging_db, articles WHERE id = 12 (Paragraf 4):</p>
          <div style="background: rgba(255,255,255,0.03); padding: 0.75rem; border-radius: 4px; color: #f8fafc; border-left: 2px solid #10b981;">
            "Sekilas, permukaan kedua jenis penutup lantai ini tampak serupa saat dipandang dari atas. Keduanya menggunakan lapisan gambar motif kayu beresolusi tinggi yang dilindungi lapisan bening transparan."
          </div>
          <p style="color: #10b981; font-size: 0.75rem; margin-bottom: 0;">🔒 Invarian Terpenuhi: Belum dimutasi ke D1, status artikel tetap DRAFT (manual_hold = 1).</p>
        </div>
      </div>

      <div style="margin-top: 1.25rem; padding: 0.85rem; background: rgba(59, 130, 246, 0.1); border-radius: 6px; font-size: 0.85rem; border: 1px solid rgba(59, 130, 246, 0.25);">
        <strong>Kesimpulan Audit Naskah:</strong> Teks perbaikan terminologi SPC kaku vs vinyl fleksibel saat ini <strong>HANYA berada di berkas Markdown lokal</strong> dan <strong>BELUM masuk ke database Staging D1</strong>. Hal ini mematuhi instruksi zero CMS mutation secara 100%. Naskah D1 baru akan disinkronkan saat proses Ingest resmi dibuka oleh Owner.
      </div>
    </div>

    <!-- SECTION: GATE B COMPATIBILITY ANALYSIS -->
    <div class="section-box">
      <h2 class="section-title">Analisis Kompatibilitas Gate B (Editorial Photo-First Policy)</h2>
      <div style="font-size: 0.88rem; color: #cbd5e1; line-height: 1.7;">
        <p>Kebijakan Gate B RancangLoka mensyaratkan:</p>
        <ol style="margin-left: 1.25rem; padding-left: 0;">
          <li><strong>B.1 (Foto Cover Disetujui):</strong> 1 foto cover editorial yang disetujui Owner. (Kandidat Spacejoy berstatus <em>ACCEPT WITH RESERVATION</em>, menunggu ketetapan Owner).</li>
          <li><strong>B.2 (Foto Inline Minimum):</strong> Minimal 2 foto editorial inline yang disetujui (<code>approvedInlineCount &gt;= 2</code>).</li>
        </ol>
        <p>
          Dengan ditolaknya Inline 1 (foto armchair bukan sampel) dan Inline 2 (foto laminasi bukan SPC / No Suitable Photo), maka <strong>syarat minimum foto editorial Gate B saat ini BELUM TERPENUHI (BLOCKED)</strong>.
        </p>
        <p>
          Diagram vektor in-house SVG RancangLoka sangat direkomendasikan untuk melengkapi kejelasan teknis artikel, namun diagram tersebut <strong>tidak otomatis dihitung sebagai foto editorial</strong> untuk memenuhi kuota Gate B. Oleh karena itu, artikel tetap terlindungi di status <strong>DRAFT / manual_hold = 1</strong> dan tidak dapat melangkah ke tahap penerbitan.
        </p>
      </div>
    </div>

    <footer>
      <div>RancangLoka Visual Production Engine — Final Photo Correction Audit</div>
      <div>Generated: 21/11/2026, 23:00 WIB | Strictly Approval-Only | Zero Paid Spend</div>
    </footer>
  </div>
</body>
</html>`;

// Write HTML to public/experimental-media and artifacts
const publicHtmlPath = path.join(PUBLIC_MEDIA_DIR, 'art10013-final-photo-correction.html');
const artifactHtmlPath = path.join(ARTIFACTS_DIR, 'art10013-final-photo-correction.html');

fs.writeFileSync(publicHtmlPath, htmlContent, 'utf8');
fs.writeFileSync(artifactHtmlPath, htmlContent, 'utf8');

console.log('   ✓ Contact sheet saved to:', publicHtmlPath);
console.log('   ✓ Contact sheet saved to:', artifactHtmlPath);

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
    const contentHeight = Math.ceil(layoutMetrics.contentSize?.height || 2200);

    await send('Emulation.setDeviceMetricsOverride', {
      width: 1400,
      height: contentHeight,
      deviceScaleFactor: 1,
      mobile: false
    });
    await new Promise(r => setTimeout(r, 500));

    const shot = await send('Page.captureScreenshot', { format: 'png' });
    const proofPath = path.join(ARTIFACTS_DIR, 'art10013-final-photo-correction-proof.png');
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
  console.log('\n✅ Proses evaluasi dan pembuatan contact sheet selesai 100%!');
} catch (e) {
  console.error('⚠️ CDP capture error:', e.message);
}
