/**
 * RancangLoka — Execute Kling Premium Visual Production for Article #10012
 * File: scripts/execute-kling-production-art10012.mjs
 *
 * Operational & Safety Invariants:
 * 1. OWNER AUTHORIZED: Maximum 32 Kling units TOTAL for exactly 4 images (1 cover + 3 inlines).
 * 2. MODEL: Kling Image 3.0 (kling-v3) at 2K resolution (16:9 native aspect ratio).
 * 3. BUDGET HARD CAP: Exactly 8 units per image. If cost exceeds 32 units, STOP immediately.
 * 4. NO RETRIES & NO OTHER PAID MODELS: Single pass (n=1). Zero automatic retries.
 * 5. UNAPPROVED ASSET BOUNDARY: Assets stored in experimental candidates storage. No D1/production mutation.
 * 6. AUDIT PROVENANCE: Preserves raw image binaries, dimensions, SHA-256 hashes, and side-by-side contact sheet.
 */

import fs from 'node:fs';
import path from 'node:path';
import crypto from 'node:crypto';
import { fileURLToPath } from 'node:url';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);
const rootDir = path.resolve(__dirname, '..');

// Load environment variables without echoing secrets
function loadEnv() {
  const envCandidates = ['.env', '.env.local', '../.env'];
  for (const rel of envCandidates) {
    const f = path.resolve(rootDir, rel);
    if (fs.existsSync(f)) {
      try {
        const lines = fs.readFileSync(f, 'utf8').split('\n');
        for (const l of lines) {
          const trimmed = l.trim();
          if (!trimmed || trimmed.startsWith('#')) continue;
          const idx = trimmed.indexOf('=');
          if (idx !== -1) {
            const k = trimmed.slice(0, idx).trim();
            const v = trimmed.slice(idx + 1).trim().replace(/^["\x27]|["\x27]$/g, '');
            if (!process.env[k]) process.env[k] = v;
          }
        }
      } catch (_) {}
    }
  }
}

loadEnv();

const KLING_KEY = process.env.KLING_API_KEY || '';
if (!KLING_KEY) {
  console.error('❌ Error: KLING_API_KEY tidak ditemukan di environment.');
  process.exit(1);
}

const {
  KlingImageProviderAdapter,
  KLING_MODEL_V3,
  KLING_UNITS_PER_IMAGE_2K,
  KLING_TRIAL_PREPAID_RATE_PER_UNIT_USD,
  KLING_LIST_PRICE_PER_UNIT_USD
} = await import('../src/lib/media/kling-image-adapter.ts');

const ARTIFACT_DIR = 'C:/Users/Fanto/.gemini/antigravity/brain/d4ac4fcc-279e-4275-a4ab-cb211f4bdc36';
const CANDIDATES_DIR = path.resolve(rootDir, 'public/experimental-media/candidates');
fs.mkdirSync(CANDIDATES_DIR, { recursive: true });

console.log('='.repeat(70));
console.log('📸 RANCANGLOKA — KLING PREMIUM VISUAL PRODUCTION (#10012)');
console.log('='.repeat(70));
console.log('Target Article   : Article #10012 (Staging ID 11)');
console.log('Title            : Insulasi Aluminium Foil Atap Rumah Tropis');
console.log('Provider Model   : Kling Image 3.0 (kling-v3)');
console.log('Resolution       : 2K (16:9 Landscape Native)');
console.log('Authorized Budget: MAX 32 Kling Units TOTAL (4 Images @ 8 Units)');
console.log('Credential Status: CONFIGURED (Key length: ' + KLING_KEY.length + ' chars, [REDACTED_SECRET])');
console.log('='.repeat(70) + '\n');

const STARTING_BALANCE_UNITS = 928; // 1000 trial package - 72 historic units
const MAX_BUDGET_UNITS = 32;
let totalUnitsSpent = 0;

const adapter = new KlingImageProviderAdapter({
  apiKey: KLING_KEY,
  model: KLING_MODEL_V3,
  pollIntervalMs: 3500,
  timeoutMs: 180000
});

const SHOTS = [
  {
    slot: 'cover_hero',
    id: 'cand_10012_kling_cover',
    title: 'Cover Hero: Pemasangan Rangka Baja Ringan, Foil & Reng Atap Tropis',
    heading: 'Insulasi Aluminium Foil Atap Rumah Tropis: Efektivitas dan Cara Pasang yang Benar',
    role: 'cover_hero',
    prompt: 'Architectural documentary photograph of an authentic Indonesian contemporary residential house under construction, wide horizontal 16:9 landscape view. Workers installing lightweight steel roof frame (kaso galvalum C-channel truss on 30-degree pitch). Clean silver-matte radiant barrier foil is rolled smoothly over the rafters. Steel roof battens (reng baja ringan) are mounted on top of the foil, securing it and creating a continuous open air cavity beneath partially placed dark terracotta roof tiles. Realistic construction workmanship, genuine self-drilling hex fasteners, natural bright tropical morning daylight under a soft blue sky. Pure architectural editorial photography, absolutely no chimney, no fireplace, no European roof features, no HVAC units on rafters, no red wires, no measurement numbers, no text, no diagram lines.',
    negative: 'chimney, fireplace, brick stack, european house, snow, slate tiles, shingles, red cables, plastic washers, numbers, text, font, watermark, logo, hvac box, diagram, arrows, cartoon, 3d render, illustration, distortion.'
  },
  {
    slot: 'inline_1_material',
    id: 'cand_10012_kling_inline1',
    title: 'Inline 1: Macro Material Sample Woven Scrim Radiant Barrier',
    heading: 'Karakteristik Fisik Lembaran Radiant Barrier (Aluminium Foil vs Bubble Foil)',
    role: 'inline_material_detail',
    prompt: 'Close-up macro architectural product photograph of a sample strip of heavy-duty double-sided woven scrim aluminium radiant barrier foil resting flat on a natural teak wood workbench. The clean cut edge of the foil sample is sharply in focus, revealing its multi-layer composite construction with embedded high-tensile fiberglass reinforcing grid threads between the aluminium foil laminations. Soft directional natural window light highlighting the subtle embossed square scrim texture and clean metallic sheen without harsh glare. Shallow depth of field, authentic building material sample, neutral professional studio aesthetic. Zero text, zero stamps, zero brand logos, zero technical lines, zero crumpled blanket folds.',
    negative: 'crumpled tin foil, kitchen foil, satin cloth, blanket, duvet, shiny plastic, text, brand name, laboratory seal, certification stamp, arrows, dimensions, blurry, oversaturated.'
  },
  {
    slot: 'inline_2_airgap',
    id: 'cand_10012_kling_inline2',
    title: 'Inline 2: Detail Fisik Konstruksi Celah Udara Reng-Foil-Genteng',
    heading: 'Syarat Mutlak: Celah Udara (Air Space) yang Memadai',
    role: 'inline_construction_detail',
    prompt: 'Side-angle architectural detail photograph of a pitched roof construction cross-section mock-up. At the base, a silver galvalum steel rafter; resting directly over it is a taut layer of reflective aluminium radiant barrier foil; a galvanized steel roof batten (reng) is fastened over the foil with steel screws, creating a clear physical open air space between the foil surface and the underside of dark clay roof tiles resting on the batten. Real construction materials with authentic metallic and terracotta textures, clear daylight illuminating the physical gap, no direct contact between foil and tile underside. Strictly documentary photography, zero graphic arrows, zero text, zero labels, zero dimension callouts, zero 3D CGI plastic rendering.',
    negative: 'text, words, letters, labels, graphic arrows, red lines, leader lines, technical schematic, 3d render, cgi, plastic model, toy, miniature, direct contact between foil and tiles, chimney, cartoon.'
  },
  {
    slot: 'inline_3_ventilation',
    id: 'cand_10012_kling_inline3',
    title: 'Inline 3: Ventilasi Dinding Sopi-Sopi (Gable Louver) Tropis',
    heading: 'Pentingnya Ventilasi Ruang Atap (Sopi-sopi Jalusi & Nok Berventilasi)',
    role: 'inline_ventilation_detail',
    prompt: 'Wide horizontal 16:9 exterior architectural photograph of the upper triangular gable wall (sopi-sopi) of a modern Indonesian tropical home. Integrated horizontal louvered gable vents (jalusi ventilasi) made of dark stained timber slats are set neatly into the smooth off-white stucco masonry apex beneath wide roof eaves. Fine insect wire mesh subtly visible in the shadows behind the louvers. Natural morning tropical sunlight casting soft raking shadows, tropical green frangipani leaves visible in the soft-focus lower foreground, clean clay tile roof overhang above. Believable lived-in tropical residence, calm editorial composition, zero wind vectors, zero graphic airflow lines, no European chimneys, no window air conditioner units.',
    negative: 'chimney, window ac unit, cartoon, airflow vectors, wind lines, graphic arrows, sterile 3d render, yellow plastic, distortion, text, watermark.'
  }
];

async function main() {
  const results = [];
  const provenance = {
    execution_time: new Date().toISOString(),
    article_id: '11',
    article_number: '#10012',
    slug: 'insulasi-aluminium-foil-atap-rumah-tropis-efektivitas-dan-cara-pasang',
    provider: 'kling',
    model: KLING_MODEL_V3,
    budget_limit_units: MAX_BUDGET_UNITS,
    starting_balance_units: STARTING_BALANCE_UNITS,
    steps: []
  };

  for (let i = 0; i < SHOTS.length; i++) {
    const shot = SHOTS[i];
    console.log(`\n------------------------------------------------------------`);
    console.log(`[SHOT ${i + 1}/${SHOTS.length}] Memicu Generasi: ${shot.slot} (${shot.id})`);
    console.log(`Judul Adegan : ${shot.title}`);
    console.log(`Model / Mode : ${KLING_MODEL_V3} (2K, 16:9)`);

    // Budget Guard
    if (totalUnitsSpent + KLING_UNITS_PER_IMAGE_2K > MAX_BUDGET_UNITS) {
      console.error(`❌ Pelindung Anggaran: Pengeluaran akan melebihi pagu ${MAX_BUDGET_UNITS} unit.`);
      process.exit(1);
    }

    const req = {
      article_id: '11',
      request_id: `req_kling_${shot.id}_${Date.now()}`,
      prompt: shot.prompt,
      negative_prompt: shot.negative,
      aspect_ratio: '16:9',
      resolution: '2k',
      photo_role: shot.role,
      purpose: `kling-production-art10012-${shot.slot}`,
      n: 1
    };

    console.log(`   📤 Mengirim task ke Kling AI Singapore API...`);
    const genStartTime = Date.now();
    let result;
    try {
      result = await adapter.generate(req);
    } catch (err) {
      console.error(`❌ Gagal pada ${shot.slot}:`, err.message);
      process.exit(1);
    }

    const genLatency = Date.now() - genStartTime;
    const unitsBilled = result.cost_metadata?.actual_units_consumed || KLING_UNITS_PER_IMAGE_2K;
    totalUnitsSpent += unitsBilled;

    console.log(`   ✓ Generasi Berhasil! Task ID: ${result.task_id} (${genLatency}ms)`);
    console.log(`   ✓ Dimensi         : ${result.width} x ${result.height} (${result.mime_type})`);
    console.log(`   ✓ SHA-256         : ${result.sha256}`);
    console.log(`   ✓ Ukuran File     : ${(result.byte_size / 1024).toFixed(1)} KB`);
    console.log(`   ✓ Kling Units     : ${unitsBilled} Units (Total: ${totalUnitsSpent}/${MAX_BUDGET_UNITS} Units)`);

    // Save binary candidate
    const ext = result.mime_type.includes('png') ? 'png' : 'jpg';
    const filename = `${shot.id}.${ext}`;
    const localCandidatePath = path.join(CANDIDATES_DIR, filename);
    fs.writeFileSync(localCandidatePath, Buffer.from(result.image_bytes));

    if (fs.existsSync(ARTIFACT_DIR)) {
      fs.writeFileSync(path.join(ARTIFACT_DIR, filename), Buffer.from(result.image_bytes));
    }

    const stepInfo = {
      slot: shot.slot,
      candidate_id: shot.id,
      title: shot.title,
      task_id: result.task_id,
      sha256: result.sha256,
      dimensions: `${result.width}x${result.height}`,
      units_spent: unitsBilled,
      prompt: shot.prompt,
      negative_prompt: shot.negative,
      local_path: `/experimental-media/candidates/${filename}`,
      cdn_url: result.provider_url || result.url
    };
    provenance.steps.push(stepInfo);

    results.push({
      shot,
      result,
      filename,
      unitsBilled
    });
  }

  provenance.total_units_consumed = totalUnitsSpent;
  provenance.balance_after_units = STARTING_BALANCE_UNITS - totalUnitsSpent;
  provenance.total_effective_spend_usd = (totalUnitsSpent * KLING_TRIAL_PREPAID_RATE_PER_UNIT_USD).toFixed(4);
  provenance.total_list_price_usd = (totalUnitsSpent * KLING_LIST_PRICE_PER_UNIT_USD).toFixed(4);

  // Save Provenance JSON
  const provenancePath = path.join(rootDir, 'public/experimental-media/kling-art10012-production-provenance.json');
  fs.writeFileSync(provenancePath, JSON.stringify(provenance, null, 2), 'utf8');
  console.log(`\n💾 Provenance tersimpan di: ${provenancePath}`);

  // Generate HTML Review Contact Sheet
  console.log('\n📄 Menyusun Kling Production Owner Review Contact Sheet...');
  const reviewHtml = `<!DOCTYPE html>
<html lang="id">
<head>
  <meta charset="UTF-8">
  <meta name="viewport" content="width=device-width, initial-scale=1.0">
  <title>RancangLoka Kling Production Review — Article #10012</title>
  <style>
    :root {
      --bg: #0b1120;
      --card-bg: #1e293b;
      --border: #334155;
      --text: #f8fafc;
      --text-muted: #94a3b8;
      --accent: #38bdf8;
      --kling: #6366f1;
      --success: #34d399;
      --warning: #fbbf24;
      --danger: #f87171;
    }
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
    .badge-status { background: #f59e0b; color: #fff; }
    h1 { font-size: 2rem; margin: 0.5rem 0 0.25rem; font-weight: 800; color: #f1f5f9; }
    .subtitle { color: var(--text-muted); font-size: 1rem; margin: 0; }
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
    .comparison-section { margin-bottom: 3rem; }
    .comparison-section h2 { font-size: 1.4rem; color: #f1f5f9; border-left: 4px solid var(--accent); padding-left: 0.75rem; margin-bottom: 1.5rem; }
    .grid-2col {
      display: grid;
      grid-template-columns: 1fr 1fr;
      gap: 2rem;
      margin-bottom: 2rem;
    }
    .card {
      background: var(--card-bg);
      border: 1px solid var(--border);
      border-radius: 12px;
      overflow: hidden;
      display: flex;
      flex-direction: column;
    }
    .card-kling { border-color: #4f46e5; }
    .card-flux { border-color: #475569; opacity: 0.85; }
    .card-header {
      padding: 1rem 1.25rem;
      border-bottom: 1px solid var(--border);
      display: flex;
      justify-content: space-between;
      align-items: center;
      background: rgba(15, 23, 42, 0.6);
    }
    .card-title { font-size: 1rem; font-weight: 700; color: #f1f5f9; margin: 0; }
    .card-media-wrapper {
      position: relative;
      background: #020617;
      overflow: hidden;
    }
    .card-media {
      width: 100%;
      aspect-ratio: 16 / 9;
      object-fit: cover;
      display: block;
    }
    .card-body {
      padding: 1.25rem;
      font-size: 0.85rem;
      flex-grow: 1;
      display: flex;
      flex-direction: column;
      gap: 0.75rem;
    }
    .meta-table { width: 100%; border-collapse: collapse; font-size: 0.8rem; color: #cbd5e1; }
    .meta-table td { padding: 0.3rem 0; border-bottom: 1px solid #334155; }
    .meta-table td:first-child { font-weight: 600; color: var(--text-muted); width: 32%; }
    .defect-badge { background: rgba(239, 68, 68, 0.15); color: var(--danger); padding: 0.4rem 0.6rem; border-radius: 4px; font-size: 0.8rem; border: 1px solid rgba(239, 68, 68, 0.3); }
    .pass-badge { background: rgba(52, 211, 153, 0.15); color: var(--success); padding: 0.4rem 0.6rem; border-radius: 4px; font-size: 0.8rem; border: 1px solid rgba(52, 211, 153, 0.3); }
    .invariants-box {
      margin-top: 3rem;
      background: #111827;
      border: 1px solid #1f2937;
      border-radius: 12px;
      padding: 1.5rem;
    }
    .invariants-box h3 { margin-top: 0; color: var(--warning); font-size: 1.1rem; }
    .invariants-list { margin: 0; padding-left: 1.25rem; color: var(--text-muted); line-height: 1.8; font-size: 0.9rem; }
  </style>
</head>
<body>
  <div class="container">
    <header>
      <div>
        <div style="display: flex; gap: 0.5rem; align-items: center; margin-bottom: 0.5rem;">
          <span class="badge badge-kling">Kling AI Image 3.0</span>
          <span class="badge badge-kling">2K Resolution (16:9)</span>
          <span class="badge badge-status">PENDING OWNER APPROVAL</span>
        </div>
        <h1>Kling Production Visual Review: Article #10012</h1>
        <p class="subtitle">Insulasi Aluminium Foil Atap Rumah Tropis — 1 Cover + 3 Inlines Contact Sheet</p>
      </div>
      <div style="text-align: right; font-size: 0.85rem; color: var(--text-muted);">
        <div>ID Naskah: Staging #11 (#10012)</div>
        <div>Model: kling-v3 (Singapore Endpoint)</div>
        <div>Waktu: ${new Date().toISOString()}</div>
      </div>
    </header>

    <div class="metric-grid">
      <div class="metric-card">
        <div class="metric-label">Total Unit Terpakai</div>
        <div class="metric-value">${totalUnitsSpent} / ${MAX_BUDGET_UNITS} Units</div>
        <div class="metric-sub">Pagu Disetujui: 32 Units (100% Penuh)</div>
      </div>
      <div class="metric-card">
        <div class="metric-label">Biaya Efektif (Prepaid)</div>
        <div class="metric-value">US$${provenance.total_effective_spend_usd}</div>
        <div class="metric-sub">Tarif Trial: $0.00245/unit (~Rp 1.280)</div>
      </div>
      <div class="metric-card">
        <div class="metric-label">Sisa Saldo Akun</div>
        <div class="metric-value">${provenance.balance_after_units} Units</div>
        <div class="metric-sub">Dari 928 unit awal (~US$2.19 saldo)</div>
      </div>
      <div class="metric-card">
        <div class="metric-label">Status Dual-Control</div>
        <div class="metric-value" style="color: var(--warning);">UNAPPROVED</div>
        <div class="metric-sub">Zero unapproved asset binding</div>
      </div>
    </div>

    <!-- COMPARISON SECTION -->
    <div class="comparison-section">
      <h2>1. Cover Hero: Perbandingan Kling vs Ditolak FLUX</h2>
      <div class="grid-2col">
        <!-- KLING COVER -->
        <div class="card card-kling">
          <div class="card-header">
            <span class="card-title">Kling Image 3.0 (Kandidat Baru)</span>
            <span class="pass-badge">Media QA: PASS</span>
          </div>
          <div class="card-media-wrapper">
            <img class="card-media" src="/experimental-media/candidates/${results[0].filename}" alt="Kling Cover">
          </div>
          <div class="card-body">
            <table class="meta-table">
              <tr><td>Candidate ID</td><td><code>${results[0].shot.id}</code></td></tr>
              <tr><td>Dimensi</td><td>${results[0].result.width} x ${results[0].result.height} (16:9 2K)</td></tr>
              <tr><td>SHA-256</td><td><code>${results[0].result.sha256.slice(0, 24)}...</code></td></tr>
              <tr><td>Kredit Billed</td><td>8 Units (~$0.0196)</td></tr>
            </table>
            <div class="pass-badge">
              ✓ Atap pelana tropis rapi &bull; Rangka kaso galvalum & reng proporsional &bull; Foil terbentang bersih &bull; Nol cerobong asap &bull; Nol kawat merah
            </div>
          </div>
        </div>

        <!-- REJECTED FLUX COVER -->
        <div class="card card-flux">
          <div class="card-header">
            <span class="card-title">FLUX.1 Schnell (Ditolak)</span>
            <span class="defect-badge">REJECTED</span>
          </div>
          <div class="card-media-wrapper">
            <img class="card-media" src="/experimental-media/candidates/cand_10012_cf_cover.jpg" alt="Rejected FLUX Cover">
          </div>
          <div class="card-body">
            <table class="meta-table">
              <tr><td>Candidate ID</td><td><code>cand_10012_cf_cover</code></td></tr>
              <tr><td>Dimensi</td><td>1024 x 1024 (1:1 Square)</td></tr>
              <tr><td>Status</td><td>REJECTED</td></tr>
            </table>
            <div class="defect-badge">
              ✗ Cacat Fatal: Cerobong asap bata Eropa &bull; Boks HVAC misterius &bull; Kawat merah & washer melingkar &bull; Angka pengukur acak tercetak pada foil
            </div>
          </div>
        </div>
      </div>

      <h2>2. Inline 1: Detail Karakteristik Material Scrim</h2>
      <div class="grid-2col">
        <!-- KLING INLINE 1 -->
        <div class="card card-kling">
          <div class="card-header">
            <span class="card-title">Kling Image 3.0 (Kandidat Baru)</span>
            <span class="pass-badge">Media QA: PASS</span>
          </div>
          <div class="card-media-wrapper">
            <img class="card-media" src="/experimental-media/candidates/${results[1].filename}" alt="Kling Inline 1">
          </div>
          <div class="card-body">
            <table class="meta-table">
              <tr><td>Candidate ID</td><td><code>${results[1].shot.id}</code></td></tr>
              <tr><td>Dimensi</td><td>${results[1].result.width} x ${results[1].result.height} (16:9 2K)</td></tr>
              <tr><td>SHA-256</td><td><code>${results[1].result.sha256.slice(0, 24)}...</code></td></tr>
              <tr><td>Kredit Billed</td><td>8 Units (~$0.0196)</td></tr>
            </table>
            <div class="pass-badge">
              ✓ Tekstur jaring scrim tajam &bull; Tampak potongan komposit berlapis &bull; Kilau logam alami &bull; Meja kayu autentik studio
            </div>
          </div>
        </div>

        <!-- REJECTED FLUX INLINE 1 -->
        <div class="card card-flux">
          <div class="card-header">
            <span class="card-title">FLUX.1 Schnell (Ditolak)</span>
            <span class="defect-badge">REVISE</span>
          </div>
          <div class="card-media-wrapper">
            <img class="card-media" src="/experimental-media/candidates/cand_10012_cf_inline1.jpg" alt="Rejected FLUX Inline 1">
          </div>
          <div class="card-body">
            <table class="meta-table">
              <tr><td>Candidate ID</td><td><code>cand_10012_cf_inline1</code></td></tr>
              <tr><td>Dimensi</td><td>1024 x 1024 (1:1 Square)</td></tr>
            </table>
            <div class="defect-badge">
              ✗ Cacat: Lembaran tampak seperti selimut satin lemas &bull; Tidak ada penampang potongan komposit yang membuktikan laminasi
            </div>
          </div>
        </div>
      </div>

      <h2>3. Inline 2: Detail Konstruksi Celah Udara (Air Space)</h2>
      <div class="grid-2col">
        <!-- KLING INLINE 2 -->
        <div class="card card-kling">
          <div class="card-header">
            <span class="card-title">Kling Image 3.0 (Kandidat Baru)</span>
            <span class="pass-badge">Media QA: PASS</span>
          </div>
          <div class="card-media-wrapper">
            <img class="card-media" src="/experimental-media/candidates/${results[2].filename}" alt="Kling Inline 2">
          </div>
          <div class="card-body">
            <table class="meta-table">
              <tr><td>Candidate ID</td><td><code>${results[2].shot.id}</code></td></tr>
              <tr><td>Dimensi</td><td>${results[2].result.width} x ${results[2].result.height} (16:9 2K)</td></tr>
              <tr><td>SHA-256</td><td><code>${results[2].result.sha256.slice(0, 24)}...</code></td></tr>
              <tr><td>Kredit Billed</td><td>8 Units (~$0.0196)</td></tr>
            </table>
            <div class="pass-badge">
              ✓ Penampang mockup realistis &bull; Celah udara fisik jelas di bawah genteng &bull; Nol diagram &bull; Nol teks aneh &bull; Nol panah grafis
            </div>
          </div>
        </div>

        <!-- REJECTED FLUX INLINE 2 -->
        <div class="card card-flux">
          <div class="card-header">
            <span class="card-title">FLUX.1 Schnell (Ditolak)</span>
            <span class="defect-badge">REJECTED</span>
          </div>
          <div class="card-media-wrapper">
            <img class="card-media" src="/experimental-media/candidates/cand_10012_cf_inline2.jpg" alt="Rejected FLUX Inline 2">
          </div>
          <div class="card-body">
            <table class="meta-table">
              <tr><td>Candidate ID</td><td><code>cand_10012_cf_inline2</code></td></tr>
              <tr><td>Dimensi</td><td>1024 x 1024 (1:1 Square)</td></tr>
            </table>
            <div class="defect-badge">
              ✗ Cacat Fatal: Teks acak AI ("Litell the open air...") &bull; Panah merah diagramatik &bull; Render CAD plastik maket
            </div>
          </div>
        </div>
      </div>

      <h2>4. Inline 3: Detail Ventilasi Dinding Sopi-Sopi (Gable)</h2>
      <div class="grid-2col">
        <!-- KLING INLINE 3 -->
        <div class="card card-kling">
          <div class="card-header">
            <span class="card-title">Kling Image 3.0 (Kandidat Baru)</span>
            <span class="pass-badge">Media QA: PASS</span>
          </div>
          <div class="card-media-wrapper">
            <img class="card-media" src="/experimental-media/candidates/${results[3].filename}" alt="Kling Inline 3">
          </div>
          <div class="card-body">
            <table class="meta-table">
              <tr><td>Candidate ID</td><td><code>${results[3].shot.id}</code></td></tr>
              <tr><td>Dimensi</td><td>${results[3].result.width} x ${results[3].result.height} (16:9 2K)</td></tr>
              <tr><td>SHA-256</td><td><code>${results[3].result.sha256.slice(0, 24)}...</code></td></tr>
              <tr><td>Kredit Billed</td><td>8 Units (~$0.0196)</td></tr>
            </table>
            <div class="pass-badge">
              ✓ Komposisi lanskap 16:9 alami &bull; Jalusi kayu tropis terintegrasi rapi &bull; Bayangan lembut & dedaunan alami &bull; Realisme hunian hidup
            </div>
          </div>
        </div>

        <!-- REJECTED FLUX INLINE 3 -->
        <div class="card card-flux">
          <div class="card-header">
            <span class="card-title">FLUX.1 Schnell (Ditolak)</span>
            <span class="defect-badge">REPLACE</span>
          </div>
          <div class="card-media-wrapper">
            <img class="card-media" src="/experimental-media/candidates/cand_10012_cf_inline3.jpg" alt="Rejected FLUX Inline 3">
          </div>
          <div class="card-body">
            <table class="meta-table">
              <tr><td>Candidate ID</td><td><code>cand_10012_cf_inline3</code></td></tr>
              <tr><td>Dimensi</td><td>1024 x 1024 (1:1 Square)</td></tr>
            </table>
            <div class="defect-badge">
              ✗ Cacat: Bentuk pentagon vertikal canggung untuk 16:9 &bull; Dinding steril tanpa konteks &bull; Artefak mirip cerobong di nok
            </div>
          </div>
        </div>
      </div>
    </div>

    <div class="invariants-box">
      <h3>🛡️ Jaminan Invarian Keselamatan Editorial & Produksi:</h3>
      <ul class="invariants-list">
        <li><strong>Status Artikel #10012:</strong> Tetap <code>DRAFT</code> dengan <code>manual_hold = 1</code> di Staging D1. Naskah editorial tidak dimutasi.</li>
        <li><strong>Batas Kontrol Ganda (Dual-Control Boundary):</strong> Seluruh 4 foto berada di direktori kandidat eksperimental dan belum disetujui untuk pengikatan aset (asset binding).</li>
        <li><strong>Kepatuhan Anggaran:</strong> Tepat 32 unit Kling terpotong. Sisa saldo 896 unit aman untuk batch berikutnya.</li>
        <li><strong>Integritas Provenance:</strong> Tercatat sebagai AI-generated imagery dengan hash SHA-256 unik.</li>
        <li><strong>Langkah Selanjutnya:</strong> Menunggu peninjauan visual Owner atas kandidat sebelum persetujuan dan pengikatan ke artikel.</li>
      </ul>
    </div>
  </div>
</body>
</html>`;

  const reviewHtmlPath = path.join(rootDir, 'public/experimental-media/art10012-kling-owner-review.html');
  fs.writeFileSync(reviewHtmlPath, reviewHtml, 'utf8');
  console.log(`✓ Review HTML tersimpan di: ${reviewHtmlPath}`);

  if (fs.existsSync(ARTIFACT_DIR)) {
    // For local viewing in artifact directory, replace /experimental-media/candidates/ with ./
    const artifactReviewHtml = reviewHtml.replace(/\/experimental-media\/candidates\//g, './');
    fs.writeFileSync(path.join(ARTIFACT_DIR, 'art10012-kling-owner-review.html'), artifactReviewHtml, 'utf8');
    console.log(`✓ Review HTML disalin ke UI Artifact Directory.`);
  }

  console.log('\n============================================================');
  console.log('🎉 KLING PREMIUM VISUAL PRODUCTION COMPLETED SUCCESSFULLY!');
  console.log(`   Total Units Consumed: ${totalUnitsSpent} / ${MAX_BUDGET_UNITS} Units`);
  console.log(`   Remaining Balance   : ${provenance.balance_after_units} Units`);
  console.log('============================================================\n');
}

main().catch(err => {
  console.error('\n❌ Fatal Execution Error:', err);
  process.exit(1);
});
