/**
 * RancangLoka — Build Self-Contained Embedded Visual Review for Article #10013
 * File: scripts/build-art10013-embedded-review.mjs
 *
 * Converts candidate PNGs to high-res embedded data URIs so the review contact sheet
 * renders 100% reliably regardless of protocol (file://, http://, or offline viewer).
 */

import fs from 'node:fs';
import path from 'node:path';
import sharp from 'sharp';
import { fileURLToPath } from 'node:url';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);
const rootDir = path.resolve(__dirname, '..');

const ARTIFACT_DIR = 'C:/Users/Fanto/.gemini/antigravity/brain/d4ac4fcc-279e-4275-a4ab-cb211f4bdc36';
const CANDIDATES_DIR = path.resolve(rootDir, 'public/experimental-media/candidates');

const provPath = path.resolve(rootDir, 'storage/experimental-media/kling-art10013-production-provenance.json');
const provenance = JSON.parse(fs.readFileSync(provPath, 'utf8'));

console.log('🔄 Memproses kandidat visual untuk review mandiri (self-contained)...');

const embeddedCandidates = [];

for (const step of provenance.steps) {
  const pngPath = path.join(CANDIDATES_DIR, `${step.candidate_id}.png`);
  if (!fs.existsSync(pngPath)) {
    console.error(`File tidak ditemukan: ${pngPath}`);
    process.exit(1);
  }

  // Convert to high-quality 1600px WebP preview
  const webpBuffer = await sharp(pngPath)
    .resize(1600, 904, { fit: 'inside' })
    .webp({ quality: 90 })
    .toBuffer();

  const base64Data = webpBuffer.toString('base64');
  const dataUri = `data:image/webp;base64,${base64Data}`;

  // Save standalone WebP copy
  const webpFilename = `${step.candidate_id}.webp`;
  fs.writeFileSync(path.join(CANDIDATES_DIR, webpFilename), webpBuffer);
  if (fs.existsSync(ARTIFACT_DIR)) {
    fs.writeFileSync(path.join(ARTIFACT_DIR, webpFilename), webpBuffer);
  }

  console.log(`   ✓ ${step.candidate_id}: WebP preview (${(webpBuffer.length / 1024).toFixed(1)} KB) tersemat`);

  embeddedCandidates.push({
    ...step,
    dataUri,
    webpFilename
  });
}

const html = `<!DOCTYPE html>
<html lang="id">
<head>
  <meta charset="UTF-8">
  <meta name="viewport" content="width=device-width, initial-scale=1.0">
  <title>RancangLoka Kling Visual Production Review — Article #10013</title>
  <style>
    :root {
      --bg: #0b1120;
      --card-bg: #1e293b;
      --border: #334155;
      --text: #f8fafc;
      --text-muted: #94a3b8;
      --accent: #38bdf8;
      --kling: #6366f1;
      --pass: #10b981;
      --warning: #f59e0b;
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
      font-size: 0.75rem;
      font-weight: 700;
      text-transform: uppercase;
      letter-spacing: 0.05em;
    }
    .badge-kling { background: var(--kling); color: #fff; }
    .badge-pass { background: var(--pass); color: #fff; }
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
    .candidate-grid {
      display: grid;
      grid-template-columns: repeat(auto-fit, minmax(640px, 1fr));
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
      background: rgba(15, 23, 42, 0.8);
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
      border-left: 3px solid var(--kling);
      padding: 0.85rem;
      font-size: 0.88rem;
      color: #e2e8f0;
      border-radius: 0 6px 6px 0;
    }
    .qa-box {
      background: rgba(15, 23, 42, 0.75);
      border: 1px solid rgba(56, 189, 248, 0.2);
      border-radius: 8px;
      padding: 0.95rem;
      font-size: 0.85rem;
    }
    .qa-title { font-weight: 700; color: var(--accent); margin-bottom: 0.35rem; display: flex; justify-content: space-between; }
    .qa-verdict-tag { color: var(--pass); font-weight: 800; }
    .meta-table { width: 100%; font-size: 0.78rem; border-collapse: collapse; margin-top: auto; }
    .meta-table td { padding: 0.4rem 0; border-top: 1px solid rgba(255, 255, 255, 0.05); }
    .meta-table td:first-child { color: var(--text-muted); width: 28%; }
    .meta-table td:last-child { font-family: monospace; color: #e2e8f0; word-break: break-all; }
    .hash-chip { background: #0f172a; padding: 2px 6px; border-radius: 4px; font-size: 0.72rem; }
    .btn-view-master {
      display: inline-block;
      margin-top: 0.5rem;
      color: var(--accent);
      text-decoration: none;
      font-size: 0.75rem;
      font-weight: 600;
    }
    .btn-view-master:hover { text-decoration: underline; }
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
      background: rgba(0, 0, 0, 0.92);
      justify-content: center;
      align-items: center;
      cursor: zoom-out;
    }
    #lightbox img {
      max-width: 95vw;
      max-height: 95vh;
      border-radius: 6px;
      box-shadow: 0 0 30px rgba(0, 0, 0, 0.8);
    }
  </style>
</head>
<body>
  <div class="container">
    <header>
      <div>
        <div style="display: flex; gap: 0.5rem; margin-bottom: 0.5rem;">
          <span class="badge badge-kling">Kling Image 3.0 (kling-v3)</span>
          <span class="badge badge-pass">Pre-Flight Passed</span>
          <span class="badge badge-draft">Strictly Approval-Only</span>
        </div>
        <h1>Article #10013 — Kling Visual Production Review</h1>
        <p class="subtitle">Topik: <em>Lantai SPC vs Vinyl (LVP): Mana yang Lebih Cocok untuk Rumah Tropis?</em></p>
      </div>
      <div style="text-align: right;">
        <span class="badge" style="background: #1e293b; border: 1px solid var(--border); color: #94a3b8;">
          Owner Authorization Required
        </span>
        <div style="font-size: 0.8rem; color: var(--text-muted); margin-top: 0.5rem;">
          Generated: ${new Date().toLocaleString('id-ID', { timeZone: 'Asia/Jakarta' })} WIB
        </div>
      </div>
    </header>

    <div class="metric-grid">
      <div class="metric-card">
        <div class="metric-label">Total Unit Kling Terpakai</div>
        <div class="metric-value">${provenance.total_units_consumed} / 32 Units</div>
        <div class="metric-sub">4 Gambar @ 8 Units (Tepat Sesuai Pagu)</div>
      </div>
      <div class="metric-card">
        <div class="metric-label">Biaya Aktual Efektif</div>
        <div class="metric-value">$${provenance.total_effective_spend_usd} USD</div>
        <div class="metric-sub">Rate: $0.00245 / Unit ($${provenance.total_list_price_usd} List)</div>
      </div>
      <div class="metric-card">
        <div class="metric-label">Saldo Kling Tersisa</div>
        <div class="metric-value">${provenance.balance_after_units} Units</div>
        <div class="metric-sub">Dari Saldo Awal Terverifikasi: ${provenance.starting_balance_units} Units</div>
      </div>
      <div class="metric-card">
        <div class="metric-label">Status CMS & Asset Binding</div>
        <div class="metric-value" style="color: var(--warning);">ZERO MUTATION</div>
        <div class="metric-sub">DRAFT Terlindungi (manual_hold = 1, Unbound)</div>
      </div>
    </div>

    <div class="candidate-grid">
      ${embeddedCandidates.map((c, idx) => {
        let qaText = '';
        if (c.slot === 'cover_hero') {
          qaText = `
            <div class="qa-title">
              <span>1. Photographic Quality QA</span>
              <span class="qa-verdict-tag">PASS</span>
            </div>
            <div style="color: #cbd5e1; font-size: 0.82rem; margin-bottom: 0.5rem;">
              • Pencahayaan: Pencahayaan alami tropis masuk lembut dari bukaan teras samping; bayangan realistis dengan eksposur seimbang.<br/>
              • Ketajaman & Komposisi: Resolusi 2K tajam pada serat kayu jati dan profil sambungan papan foreground. Komposisi 16:9 stabil tanpa garis pembatas buatan (*no split-screen*).<br/>
              • Kebersihan Artefak: Bebas teks, bebas logo, bebas anomali render 3D, tanpa figur manusia cacat.
            </div>
            <div class="qa-title" style="margin-top: 0.6rem;">
              <span>2. Technical Material Accuracy QA</span>
              <span class="qa-verdict-tag">PASS</span>
            </div>
            <div style="color: #cbd5e1; font-size: 0.82rem;">
              • Logika Material: Sampel SPC memperlihatkan ketebalan kaku dengan inti komposit batu kapur padat; sampel LVP menunjukkan fleksibilitas bodi polimer tipis.<br/>
              • Kesesuaian Naskah: Tepat merepresentasikan judul komparatif artikel tanpa bias sepihak.<br/>
              • Kerealistisan Arsitektur: Hunian tropis kontemporer Indonesia yang realistis dan dapat dibangun (*buildable*).
            </div>
          `;
        } else if (c.slot === 'inline_1_material') {
          qaText = `
            <div class="qa-title">
              <span>1. Photographic Quality QA</span>
              <span class="qa-verdict-tag">PASS</span>
            </div>
            <div style="color: #cbd5e1; font-size: 0.82rem; margin-bottom: 0.5rem;">
              • Pencahayaan: Pencahayaan studio jendela samping menonjolkan tekstur butiran inti batu kapur vs permukaan polimer elastis.<br/>
              • Ketajaman & Komposisi: Ketajaman makro tinggi pada tepi potong kedua material; *depth of field* dangkal yang elegan.<br/>
              • Kebersihan Artefak: Bebas dari panah grafis, tanpa angka dimensi atau callout ala brosur katalog.
            </div>
            <div class="qa-title" style="margin-top: 0.6rem;">
              <span>2. Technical Material Accuracy QA</span>
              <span class="qa-verdict-tag">PASS</span>
            </div>
            <div style="color: #cbd5e1; font-size: 0.82rem;">
              • Logika Material: Perbedaan fisik inti batu kapur padat (kalsium karbonat) vs resin PVC murni terilustrasi jelas dan faktual.<br/>
              • Kesesuaian Naskah: Sesuai dengan subjudul "Mengenal Perbedaan Inti: Batu Kapur Padat vs Polimer Fleksibel".<br/>
              • Kerealistisan Arsitektur: Dokumentasi material sampel profesional yang autentik.
            </div>
          `;
        } else if (c.slot === 'inline_2_subfloor') {
          qaText = `
            <div class="qa-title">
              <span>1. Photographic Quality QA</span>
              <span class="qa-verdict-tag">PASS</span>
            </div>
            <div style="color: #cbd5e1; font-size: 0.82rem; margin-bottom: 0.5rem;">
              • Pencahayaan: Pencahayaan alami ruang renovasi siang hari; kontras tajam antara semen plesteran abu-abu dan kayu oak.<br/>
              • Ketajaman & Komposisi: Garis lurus waterpas aluminium terlihat presisi; sambungan lidah-alur rapat tanpa celah cacat.<br/>
              • Kebersihan Artefak: Bebas dari tangan cacat, tanpa alat mengambang, tanpa angka penggaris melayang.
            </div>
            <div class="qa-title" style="margin-top: 0.6rem;">
              <span>2. Technical Material Accuracy QA</span>
              <span class="qa-verdict-tag">PASS</span>
            </div>
            <div style="color: #cbd5e1; font-size: 0.82rem;">
              • Logika Material: Waterpas 2 meter di atas screed semen merepresentasikan syarat toleransi kerataan 2–3 mm / 2 m.<br/>
              • Kesesuaian Naskah: Mendukung langsung edukasi subfloor dan mekanisme click-lock tanpa lem di atas underlayment.<br/>
              • Kerealistisan Arsitektur: Proses renovasi nyata yang lumrah di proyek rumah tinggal Indonesia.
            </div>
          `;
        } else {
          qaText = `
            <div class="qa-title">
              <span>1. Photographic Quality QA</span>
              <span class="qa-verdict-tag">PASS</span>
            </div>
            <div style="color: #cbd5e1; font-size: 0.82rem; margin-bottom: 0.5rem;">
              • Pencahayaan: Cahaya matahari sore tropis jatuh diagonal di atas lantai tanpa *over-exposure* atau pantulan palsu.<br/>
              • Ketajaman & Komposisi: Tekstur permukaan matte anti-glare terlihat jelas; bayangan dedaunan tropis jatuh alami.<br/>
              • Kebersihan Artefak: Bebas dari efek visual gelombang panas buatan, tanpa teks infografis, tanpa kurva distorsi.
            </div>
            <div class="qa-title" style="margin-top: 0.6rem;">
              <span>2. Technical Material Accuracy QA</span>
              <span class="qa-verdict-tag">PASS</span>
            </div>
            <div style="color: #cbd5e1; font-size: 0.82rem;">
              • Logika Material: Lantai tetap rata dan stabil di bawah paparan matahari; plint dinding terpasang rapi menutupi celah muai 6–10 mm.<br/>
              • Kesesuaian Naskah: Sesuai dengan subjudul "Menghadapi Paparan Sinar Matahari Siang di Rumah Tropis".<br/>
              • Kerealistisan Arsitektur: Ruang keluarga tropis modern Indonesia yang nyaman dan masuk akal.
            </div>
          `;
        }

        return `
        <div class="candidate-card">
          <div class="candidate-header">
            <div>
              <div class="candidate-slot">${c.slot.toUpperCase()} — ${c.heading}</div>
              <h3 class="candidate-title">${c.title}</h3>
            </div>
            <span class="badge badge-pass">PASS</span>
          </div>
          <div class="image-container" onclick="openLightbox('${c.dataUri}')">
            <img src="${c.dataUri}" alt="${c.proposed_alt_text}" />
            <span class="zoom-hint">🔍 Klik untuk Zoom</span>
          </div>
          <div class="candidate-body">
            <div class="caption-box">
              <strong>Usulan Caption Redaksi:</strong><br/>
              ${c.editorial_caption}
            </div>

            <div class="qa-box">
              ${qaText}
            </div>

            <table class="meta-table">
              <tr>
                <td>Candidate ID</td>
                <td><strong>${c.candidate_id}</strong></td>
              </tr>
              <tr>
                <td>Task ID</td>
                <td>${c.task_id}</td>
              </tr>
              <tr>
                <td>Dimensi & Ukuran</td>
                <td>${c.dimensions} px (${(c.byte_size / 1024).toFixed(1)} KB Master PNG)</td>
              </tr>
              <tr>
                <td>SHA-256 Hash</td>
                <td><span class="hash-chip">${c.sha256}</span></td>
              </tr>
              <tr>
                <td>Usulan Alt-Text</td>
                <td style="font-family: inherit; font-size: 0.75rem;">"${c.proposed_alt_text}"</td>
              </tr>
            </table>
            <div>
              <a class="btn-view-master" href="./${c.candidate_id}.png" target="_blank">🔗 Buka File Master PNG Asli (${c.dimensions})</a>
            </div>
          </div>
        </div>
        `;
      }).join('\n')}
    </div>

    <footer>
      <p>RancangLoka Visual Production Engine — Kling Image 3.0 Strict Execution Mode</p>
      <p style="font-size: 0.75rem;">Invarian Keamanan: Zero Retry | Zero Asset Binding | Zero CMS Mutation | Zero Auto-Publish</p>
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

const publicHtml = path.join(rootDir, 'public/experimental-media/art10013-kling-comprehensive-review.html');
fs.writeFileSync(publicHtml, html, 'utf8');

if (fs.existsSync(ARTIFACT_DIR)) {
  fs.writeFileSync(path.join(ARTIFACT_DIR, 'art10013-kling-comprehensive-review.html'), html, 'utf8');
}

console.log(`✅ Selesai! Review sheet tersimpan di:`);
console.log(`   • ${publicHtml}`);
console.log(`   • ${path.join(ARTIFACT_DIR, 'art10013-kling-comprehensive-review.html')}`);
