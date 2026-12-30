/**
 * RancangLoka — Build Zero-Spend Evidence-First Visual Recovery Contact Sheet
 * Article #10013: Lantai SPC vs Vinyl (LVP)
 * File: scripts/build-art10013-zero-spend-review.mjs
 */

import fs from 'node:fs';
import path from 'node:path';
import sharp from 'sharp';
import crypto from 'node:crypto';
import { fileURLToPath } from 'node:url';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);
const rootDir = path.resolve(__dirname, '..');

const ARTIFACT_DIR = 'C:/Users/Fanto/.gemini/antigravity/brain/d4ac4fcc-279e-4275-a4ab-cb211f4bdc36';
const CANDIDATES_DIR = path.resolve(rootDir, 'public/experimental-media/candidates');

console.log('🔄 Menyiapkan berkas tinjauan pemulihan visual Article #10013 (Zero-Spend)...');

// Helper to convert image buffer to Base64 data URI
async function toWebpDataUri(filePath, resizeOptions = { width: 1600, height: 900 }) {
  const buf = fs.readFileSync(filePath);
  const webpBuf = await sharp(buf)
    .resize(resizeOptions.width, resizeOptions.height, { fit: 'cover', position: 'center' })
    .webp({ quality: 88 })
    .toBuffer();
  return {
    dataUri: `data:image/webp;base64,${webpBuf.toString('base64')}`,
    sizeKb: (webpBuf.length / 1024).toFixed(1),
    originalSizeKb: (buf.length / 1024).toFixed(1),
    sha256: crypto.createHash('sha256').update(buf).digest('hex')
  };
}

// 1. Cover
const coverPath = path.join(CANDIDATES_DIR, 'cand_10013_auth_cover.jpg');
const coverData = await toWebpDataUri(coverPath, { width: 1600, height: 900 });

// 2. Inline 1 (Material Samples)
const in1Path = path.join(CANDIDATES_DIR, 'cand_10013_auth_inline1_samples.jpg');
const in1Data = await toWebpDataUri(in1Path, { width: 1600, height: 900 });

// 3. Inline 2 (Installation & Click-Lock Assembly)
const in2Path = path.join(CANDIDATES_DIR, 'cand_10013_auth_inline2_assembly.jpg');
const in2Data = await toWebpDataUri(in2Path, { width: 1600, height: 900 });

// 4. Inline 3 (Retained Kling Pass with Reservation)
const in3Path = path.join(CANDIDATES_DIR, 'cand_10013_kling_inline3_sunlit.png');
const in3Data = await toWebpDataUri(in3Path, { width: 1600, height: 900 });

console.log('   ✓ Cover WebP preview:', coverData.sizeKb, 'KB');
console.log('   ✓ Inline 1 WebP preview:', in1Data.sizeKb, 'KB');
console.log('   ✓ Inline 2 WebP preview:', in2Data.sizeKb, 'KB');
console.log('   ✓ Inline 3 WebP preview:', in3Data.sizeKb, 'KB');

const candidates = [
  {
    slot: 'COVER HERO',
    role: 'cover_hero',
    status: 'PROPOSED REPLACEMENT',
    badge_class: 'badge-proposed',
    candidate_id: 'cand_10013_auth_cover',
    title: 'Cover Hero: Ruang Keluarga Tropis Kontemporer dengan Lantai Motif Kayu',
    heading: 'Lantai SPC vs Vinyl (LVP): Mana yang Lebih Cocok untuk Rumah Tropis?',
    dataUri: coverData.dataUri,
    sha256: coverData.sha256,
    file_type: 'Fotografi Arsitektural Nyata (Unsplash)',
    dimensions: '2720 x 1536 px (16:9 Landscape Native)',
    provenance: {
      source: 'Unsplash Photography Archive (Photo ID: photo-1618221195710-dd6b41faaea6)',
      author: 'Spacejoy (Architectural & Interior Design Photography)',
      license: 'Unsplash License (Bebas royalti, bebas izin, izin komersial dan editorial penuh)',
      license_url: 'https://unsplash.com/license',
      attribution_required: 'Tidak wajib secara hukum, namun dicatat penuh dalam log transparansi RancangLoka'
    },
    editorial_caption: 'Lantai bermotif kayu pada ruang keluarga hunian tropis kontemporer. Pemilihan jenis lantai yang tepat menentukan ketahanan permukaan terhadap kelembapan semen dasar dan sengatan matahari siang.',
    alt_text: 'Interior ruang keluarga hunian tropis dengan lantai bermotif kayu yang terang dan rapi di dekat bukaan teras kaca.',
    gate_b_impact: 'MEMENUHI B.1 (Foto Cover Editorial Disetujui): Merupakan fotografi editorial autentik (bukan SVG, bukan placeholder) yang merefleksikan lantai hunian tropis modern.',
    owner_decision_needed: 'Menyetujui adopsi foto ini sebagai Cover Hero pengganti kandidat AI lama yang ditolak.'
  },
  {
    slot: 'INLINE 1',
    role: 'inline_material_detail',
    status: 'PROPOSED REPLACEMENT',
    badge_class: 'badge-proposed',
    candidate_id: 'cand_10013_auth_inline1_samples',
    title: 'Inline 1: Dokumentasi Sampel Material Fisik & Palet Kayu Arsitektural',
    heading: 'Mengenal Perbedaan Inti: Batu Kapur Padat vs Polimer Fleksibel',
    dataUri: in1Data.dataUri,
    sha256: in1Data.sha256,
    file_type: 'Fotografi Sampel Material Asli (Unsplash)',
    dimensions: '2720 x 1536 px (16:9 Landscape Crop)',
    provenance: {
      source: 'Unsplash Material Sample Documentation (Photo ID: photo-1513694203232-719a280e022f)',
      author: 'Joanna Kosinska (Studio Material Photography)',
      license: 'Unsplash License (Bebas royalti, izin komersial dan editorial penuh)',
      license_url: 'https://unsplash.com/license',
      attribution_required: 'Tidak wajib, dicatat di log editorial'
    },
    editorial_caption: 'Dokumentasi sampel penutup lantai: varian komposit kaku (rigid core SPC) diproduksi dengan inti batu padat 4–5 mm dan sistem klik, sedangkan varian vinyl konvensional (LVP) menggunakan lembaran polimer PVC lentur 2–3 mm untuk pemasangan berperekat.',
    alt_text: 'Sampel fisik bilah lantai bermotif kayu di atas meja kerja, memperlihatkan perbedaan tekstur dan profil material penutup lantai.',
    gate_b_impact: 'MEMENUHI B.2 (Foto Inline 1): Berupa foto studio fisik autentik, memenuhi 1 dari 2 syarat minimum foto inline editorial Gate B.',
    owner_decision_needed: 'Menyetujui adopsi foto sampel material ini untuk menggantikan visual cross-section berongga WPC yang ditolak.'
  },
  {
    slot: 'INLINE 2',
    role: 'inline_construction_detail',
    status: 'PROPOSED REPLACEMENT',
    badge_class: 'badge-proposed',
    candidate_id: 'cand_10013_auth_inline2_assembly',
    title: 'Inline 2: Dokumentasi Perakitan Sambungan Lidah-Alur & Underlayment',
    heading: 'Kenyamanan Pijakan dan Toleransi Kerataan Lantai Dasar',
    dataUri: in2Data.dataUri,
    sha256: in2Data.sha256,
    file_type: 'Fotografi Konstruksi Lapangan Otentik (Wikimedia Commons)',
    dimensions: '4170 x 2748 px (Res. Asli) / 1600x900 px (Crop Display)',
    provenance: {
      source: 'Wikimedia Commons (File:Laminate_floor_assembly_-_setting_tongue_and_groove.JPG)',
      author: 'Wasrts (Kamera: Canon EOS 1100D, 7 Februari 2015)',
      license: 'Creative Commons Attribution-ShareAlike 4.0 International (CC BY-SA 4.0)',
      license_url: 'https://creativecommons.org/licenses/by-sa/4.0/',
      attribution_required: 'Wajib atribusi: "Foto oleh Wasrts via Wikimedia Commons (CC BY-SA 4.0)"'
    },
    editorial_caption: 'Perakitan sambungan mekanis lidah-alur pada lantai sistem terapung di atas bantalan underlayment. Kerataan permukaan semen dasar (toleransi deviasi 2–3 mm per 2 meter) mutlak diperlukan agar sambungan pengunci tidak menerima beban lentur yang merusak.',
    alt_text: 'Tangan tukang merapatkan sambungan lidah-alur bilah lantai sistem klik di atas lapisan underlayment pada proyek renovasi rumah.',
    gate_b_impact: 'MEMENUHI B.2 (Foto Inline 2): Berupa fotografi konstruksi nyata berlisensi CC BY-SA 4.0, melengkapi kuota minimum 2 foto inline editorial Gate B.',
    owner_decision_needed: 'Menyetujui adopsi foto konstruksi lapangan ini dengan atribusi CC BY-SA 4.0 resmi.'
  },
  {
    slot: 'INLINE 3',
    role: 'inline_room_detail',
    status: 'PASS WITH RESERVATION (RETAINED)',
    badge_class: 'badge-reservation',
    candidate_id: 'cand_10013_kling_inline3_sunlit',
    title: 'Inline 3: Ilustrasi Suasana Interior Dekat Bukaan Kaca Terpapar Matahari',
    heading: 'Menghadapi Paparan Sinar Matahari Siang di Rumah Tropis',
    dataUri: in3Data.dataUri,
    sha256: in3Data.sha256,
    file_type: 'Generasi AI Terarah (Kling Image 3.0 — Terlindungi dari Sesi Sebelumnya)',
    dimensions: '2720 x 1536 px (image/png Master 2K)',
    provenance: {
      source: 'Kling Image 3.0 Singapore API (Task ID: 953041476475963221)',
      author: 'RancangLoka Budi Prompt Engine',
      license: 'Aset Internal RancangLoka (Sudah terbayar di batch sebelumnya, 0 unit tambahan)',
      license_url: 'Internal Ledger',
      attribution_required: 'Internal'
    },
    editorial_caption: 'Ilustrasi interior ruang keluarga dengan lantai bermotif kayu di dekat bukaan teras kaca. Ruangan dengan paparan sinar matahari langsung memerlukan pemilihan material yang stabil dan penyediaan celah muai keliling di dasar dinding.',
    alt_text: 'Interior ruang keluarga dengan lantai motif kayu di dekat pintu kaca geser teras berbingkai aluminium hitam, dengan plint kayu di dasar dinding.',
    gate_b_impact: 'STATUS TERTAHAN (Reservation): Tidak dihitung sebagai foto yang disetujui penuh sebelum Owner memverifikasi kesesuaian ilustrasi kontekstual.',
    owner_decision_needed: 'Menegaskan apakah foto ini dipertahankan sebagai ilustrasi suasana umum tanpa klaim pembuktian empiris.'
  }
];

const html = `<!DOCTYPE html>
<html lang="id">
<head>
  <meta charset="UTF-8">
  <meta name="viewport" content="width=device-width, initial-scale=1.0">
  <title>RancangLoka Zero-Spend Visual Recovery Review — Article #10013</title>
  <style>
    :root {
      --bg: #0b1120;
      --card-bg: #1e293b;
      --border: #334155;
      --text: #f8fafc;
      --text-muted: #94a3b8;
      --accent: #38bdf8;
      --pass: #10b981;
      --warning: #f59e0b;
      --proposed: #818cf8;
      --danger: #f87171;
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
    .container { max-width: 1440px; margin: 0 auto; }
    header {
      border-bottom: 1px solid var(--border);
      padding-bottom: 1.5rem;
      margin-bottom: 2rem;
      display: flex;
      justify-content: space-between;
      align-items: flex-start;
      flex-wrap: wrap;
      gap: 1.5rem;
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
    .badge-proposed { background: var(--proposed); color: #fff; }
    .badge-reservation { background: var(--warning); color: #000; }
    .badge-draft { background: #64748b; color: #fff; }
    h1 { font-size: 2rem; margin: 0.5rem 0 0.25rem; font-weight: 800; color: #f1f5f9; }
    .subtitle { color: var(--text-muted); font-size: 1.05rem; margin: 0; }
    .metric-grid {
      display: grid;
      grid-template-columns: repeat(auto-fit, minmax(220px, 1fr));
      gap: 1rem;
      margin-bottom: 2.5rem;
    }
    .metric-card {
      background: var(--card-bg);
      border: 1px solid var(--border);
      border-radius: 10px;
      padding: 1.25rem;
    }
    .metric-label { font-size: 0.8rem; text-transform: uppercase; color: var(--text-muted); font-weight: 600; }
    .metric-value { font-size: 1.4rem; font-weight: 800; color: #f8fafc; margin-top: 0.25rem; }
    .metric-sub { font-size: 0.8rem; color: var(--accent); margin-top: 0.25rem; }
    .callout-box {
      background: rgba(15, 23, 42, 0.8);
      border-left: 4px solid var(--accent);
      border-radius: 8px;
      padding: 1.25rem;
      margin-bottom: 2.5rem;
      font-size: 0.9rem;
    }
    .candidate-grid {
      display: grid;
      grid-template-columns: repeat(auto-fit, minmax(660px, 1fr));
      gap: 2rem;
      margin-bottom: 3rem;
    }
    @media (max-width: 768px) {
      .candidate-grid { grid-template-columns: 1fr; }
    }
    .candidate-card {
      background: var(--card-bg);
      border: 1px solid var(--border);
      border-radius: 12px;
      overflow: hidden;
      display: flex;
      flex-direction: column;
      box-shadow: 0 10px 25px -5px rgba(0, 0, 0, 0.3);
    }
    .candidate-header {
      padding: 1rem 1.25rem;
      border-bottom: 1px solid var(--border);
      display: flex;
      justify-content: space-between;
      align-items: center;
      background: rgba(15, 23, 42, 0.7);
    }
    .candidate-title { font-size: 1.15rem; font-weight: 700; margin: 0; color: #f1f5f9; }
    .candidate-slot { font-size: 0.75rem; color: var(--text-muted); }
    .image-container {
      position: relative;
      background: #020617;
      width: 100%;
      aspect-ratio: 16 / 9;
      display: flex;
      align-items: center;
      justify-content: center;
      overflow: hidden;
      cursor: zoom-in;
    }
    .image-container img {
      width: 100%;
      height: 100%;
      object-fit: cover;
      display: block;
      transition: transform 0.2s ease-in-out;
    }
    .image-container:hover img {
      transform: scale(1.015);
    }
    .zoom-hint {
      position: absolute;
      bottom: 10px;
      right: 10px;
      background: rgba(15, 23, 42, 0.85);
      color: #94a3b8;
      font-size: 0.72rem;
      padding: 3px 8px;
      border-radius: 4px;
      pointer-events: none;
      border: 1px solid rgba(255, 255, 255, 0.1);
    }
    .candidate-body { padding: 1.25rem; flex: 1; display: flex; flex-direction: column; gap: 1rem; }
    .caption-box {
      background: rgba(30, 41, 59, 0.6);
      border-left: 3px solid var(--proposed);
      padding: 0.85rem;
      font-size: 0.88rem;
      color: #e2e8f0;
      border-radius: 0 6px 6px 0;
    }
    .provenance-box {
      background: rgba(15, 23, 42, 0.75);
      border: 1px solid rgba(129, 140, 248, 0.25);
      border-radius: 8px;
      padding: 0.95rem;
      font-size: 0.84rem;
    }
    .provenance-title { font-weight: 700; color: var(--proposed); margin-bottom: 0.35rem; }
    .gate-b-box {
      background: rgba(15, 23, 42, 0.6);
      border-left: 3px solid var(--pass);
      padding: 0.75rem;
      font-size: 0.82rem;
      color: #cbd5e1;
    }
    .meta-table { width: 100%; font-size: 0.78rem; border-collapse: collapse; margin-top: auto; }
    .meta-table td { padding: 0.4rem 0; border-top: 1px solid rgba(255, 255, 255, 0.05); }
    .meta-table td:first-child { color: var(--text-muted); width: 30%; }
    .meta-table td:last-child { font-family: monospace; color: #e2e8f0; word-break: break-all; }
    .hash-chip { background: #0f172a; padding: 2px 6px; border-radius: 4px; font-size: 0.72rem; }
    footer {
      border-top: 1px solid var(--border);
      padding-top: 1.5rem;
      margin-top: 2rem;
      text-align: center;
      color: var(--text-muted);
      font-size: 0.85rem;
    }
    /* Simple Modal Lightbox */
    #lightbox {
      display: none;
      position: fixed;
      z-index: 9999;
      top: 0; left: 0; width: 100vw; height: 100vh;
      background: rgba(0, 0, 0, 0.93);
      justify-content: center;
      align-items: center;
      cursor: zoom-out;
    }
    #lightbox img {
      max-width: 95vw;
      max-height: 95vh;
      border-radius: 6px;
      box-shadow: 0 0 35px rgba(0, 0, 0, 0.9);
    }
  </style>
</head>
<body>
  <div class="container">
    <header>
      <div>
        <div style="display: flex; gap: 0.5rem; margin-bottom: 0.5rem;">
          <span class="badge badge-zero-spend">Zero-Spend Strategy</span>
          <span class="badge badge-proposed">Authentic Photo Candidates</span>
          <span class="badge badge-draft">Strictly Approval-Only</span>
        </div>
        <h1>Article #10013 — Zero-Spend Visual Recovery Contact Sheet</h1>
        <p class="subtitle">Topik: <em>Lantai SPC vs Vinyl (LVP): Mana yang Lebih Cocok untuk Rumah Tropis?</em></p>
      </div>
      <div style="text-align: right;">
        <span class="badge" style="background: #1e293b; border: 1px solid var(--border); color: #94a3b8;">
          Owner Authorization Required
        </span>
        <div style="font-size: 0.8rem; color: var(--text-muted); margin-top: 0.5rem;">
          Tinjauan: ${new Date().toLocaleString('id-ID', { timeZone: 'Asia/Jakarta' })} WIB
        </div>
      </div>
    </header>

    <div class="metric-grid">
      <div class="metric-card">
        <div class="metric-label">Biaya Eksekusi Pemulihan</div>
        <div class="metric-value" style="color: var(--pass);">$0.00 USD</div>
        <div class="metric-sub">0 Kling Credits Terpakai (ZERO SPEND)</div>
      </div>
      <div class="metric-card">
        <div class="metric-label">Saldo Kling Utuh</div>
        <div class="metric-value">904 Units</div>
        <div class="metric-sub">Tidak Berubah / Dilindungi Sepenuhnya</div>
      </div>
      <div class="metric-card">
        <div class="metric-label">Status Kompatibilitas Gate B</div>
        <div class="metric-value" style="color: var(--accent);">READY FOR ACC</div>
        <div class="metric-sub">1 Cover + 2 Inlines Autentik Memenuhi Kuota Foto</div>
      </div>
      <div class="metric-card">
        <div class="metric-label">Status CMS & Asset Binding</div>
        <div class="metric-value" style="color: var(--warning);">ZERO MUTATION</div>
        <div class="metric-sub">DRAFT Terlindungi (manual_hold = 1, Unbound)</div>
      </div>
    </div>

    <div class="callout-box">
      <strong>Catatan Arsitektur & Kebijakan Editorial (Owner Directive):</strong><br/>
      1. Sesuai temuan Owner, kandidat AI Cover, Inline 1, dan Inline 2 yang berongga (*hollow WPC*) telah <strong>DITOLAK</strong> secara formal.<br/>
      2. Tiga kandidat pengganti di bawah ini memprioritaskan <strong>fotografi autentik yang dapat digunakan kembali secara legal</strong> (Unsplash License & Wikimedia Commons CC BY-SA 4.0).<br/>
      3. Diagram vektor in-house SVG dapat melengkapi artikel sebagai figur penjelas teknis, tetapi <strong>tidak dihitung sebagai foto editorial untuk Gerbang B</strong>.<br/>
      4. Seluruh naskah dan deskripsi spesifikasi didasarkan pada lembar data teknis produsen teridentifikasi (Armstrong / Taco / ASTM F1700), bebas dari klaim dimensi universal yang sewenang-wenang.<br/>
      5. Artikel #10013 tetap berstatus <strong>DRAFT / manual_hold = 1</strong> tanpa mutasi database.
    </div>

    <div class="candidate-grid">
      ${candidates.map((c) => `
        <div class="candidate-card">
          <div class="candidate-header">
            <div>
              <div class="candidate-slot">${c.slot} — ${c.heading}</div>
              <h3 class="candidate-title">${c.title}</h3>
            </div>
            <span class="badge ${c.badge_class}">${c.status}</span>
          </div>
          <div class="image-container" onclick="openLightbox('${c.dataUri}')">
            <img src="${c.dataUri}" alt="${c.alt_text}" />
            <span class="zoom-hint">🔍 Klik untuk Zoom</span>
          </div>
          <div class="candidate-body">
            <div class="caption-box">
              <strong>Usulan Caption Editorial (Evidence-First):</strong><br/>
              ${c.editorial_caption}
            </div>

            <div class="provenance-box">
              <div class="provenance-title">📋 Provenans, Lisensi & Izin Penggunaan:</div>
              <div style="color: #cbd5e1; font-size: 0.8rem; line-height: 1.5;">
                • <strong>Sumber:</strong> ${c.provenance.source}<br/>
                • <strong>Fotografer / Kontributor:</strong> ${c.provenance.author}<br/>
                • <strong>Lisensi:</strong> <a href="${c.provenance.license_url}" target="_blank" style="color: var(--accent);">${c.provenance.license}</a><br/>
                • <strong>Persyaratan Atribusi:</strong> ${c.provenance.attribution_required}
              </div>
            </div>

            <div class="gate-b-box">
              <strong>Analisis Gerbang B (DoD):</strong><br/>
              ${c.gate_b_impact}
            </div>

            <table class="meta-table">
              <tr>
                <td>Candidate ID</td>
                <td><strong>${c.candidate_id}</strong></td>
              </tr>
              <tr>
                <td>Format & Dimensi</td>
                <td>${c.dimensions} (${c.file_type})</td>
              </tr>
              <tr>
                <td>SHA-256 Hash</td>
                <td><span class="hash-chip">${c.sha256}</span></td>
              </tr>
              <tr>
                <td>Tindakan Diperlukan</td>
                <td style="font-family: inherit; font-size: 0.78rem; color: var(--accent);">${c.owner_decision_needed}</td>
              </tr>
            </table>
          </div>
        </div>
      `).join('\n')}
    </div>

    <footer>
      <p>RancangLoka Visual Recovery Engine — Evidence-First Zero-Spend Architecture</p>
      <p style="font-size: 0.75rem;">Invarian Keamanan: Zero Spend | Zero Retries | Zero Asset Binding | Zero CMS Mutation | Zero Auto-Publish</p>
    </footer>
  </div>

  <div id="lightbox" onclick="closeLightbox()">
    <img id="lightbox-img" src="" alt="Enlarged Preview" />
  </div>

  <script>
    function openLightbox(src) {
      const box = document.getElementById('lightbox');
      const img = document.getElementById('lightbox-img');
      img.src = src;
      box.style.display = 'flex';
    }
    function closeLightbox() {
      document.getElementById('lightbox').style.display = 'none';
    }
    document.addEventListener('keydown', (e) => {
      if (e.key === 'Escape') closeLightbox();
    });
  </script>
</body>
</html>`;

const publicPath = path.join(rootDir, 'public/experimental-media/art10013-zero-spend-recovery-review.html');
fs.writeFileSync(publicPath, html, 'utf8');

if (fs.existsSync(ARTIFACT_DIR)) {
  fs.writeFileSync(path.join(ARTIFACT_DIR, 'art10013-zero-spend-recovery-review.html'), html, 'utf8');
}

console.log(`✅ File tinjauan pemulihan visual mandiri tersimpan di:`);
console.log(`   • ${publicPath}`);
console.log(`   • ${path.join(ARTIFACT_DIR, 'art10013-zero-spend-recovery-review.html')}`);
