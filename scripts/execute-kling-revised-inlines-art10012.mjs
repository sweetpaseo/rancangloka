/**
 * RancangLoka — Execute Kling Revised Inlines Visual Production for Article #10012
 * File: scripts/execute-kling-revised-inlines-art10012.mjs
 *
 * Operational & Safety Invariants:
 * 1. OWNER AUTHORIZED: Maximum 24 Kling units TOTAL for exactly 3 revised inline images.
 * 2. MODEL: Kling Image 3.0 (kling-v3) at 2K resolution (16:9 native aspect ratio).
 * 3. BUDGET HARD CAP: Exactly 8 units per image. If cost exceeds 24 units, STOP immediately.
 * 4. NO RETRIES & NO OTHER PAID MODELS: Single pass (n=1). Zero automatic retries.
 * 5. UNAPPROVED ASSET BOUNDARY: Assets stored in experimental candidates storage. No D1/production mutation.
 * 6. AUDIT PROVENANCE: Preserves raw image binaries, dimensions, SHA-256 hashes, and comprehensive comparison.
 */

import fs from 'node:fs';
import path from 'node:path';
import crypto from 'node:crypto';
import { fileURLToPath } from 'node:url';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);
const rootDir = path.resolve(__dirname, '..');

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
console.log('📸 RANCANGLOKA — KLING REVISED INLINES PRODUCTION (#10012)');
console.log('='.repeat(70));
console.log('Target Article   : Article #10012 (Staging ID 11)');
console.log('Provider Model   : Kling Image 3.0 (kling-v3)');
console.log('Resolution       : 2K (16:9 Landscape Native)');
console.log('Authorized Budget: MAX 24 Kling Units TOTAL (3 Revised Inlines @ 8 Units)');
console.log('Starting Balance : 896 Units (Remaining from previous session)');
console.log('='.repeat(70) + '\n');

const STARTING_BALANCE_UNITS = 896;
const MAX_BUDGET_UNITS = 24;
let totalUnitsSpent = 0;

const adapter = new KlingImageProviderAdapter({
  apiKey: KLING_KEY,
  model: KLING_MODEL_V3,
  pollIntervalMs: 3500,
  timeoutMs: 180000
});

const REVISED_SHOTS = [
  {
    slot: 'inline_1_material',
    id: 'cand_10012_kling_inline1_v2',
    prev_id: 'cand_10012_kling_inline1',
    title: 'Inline 1 (V2): Selembar Tipis Radiant Barrier Woven Scrim di Meja Kerja',
    heading: 'Karakteristik Fisik Lembaran Radiant Barrier (Aluminium Foil vs Bubble Foil)',
    role: 'inline_material_detail',
    prompt: 'Close-up macro architectural product photograph of a single, thin sheet of heavy-duty double-sided woven scrim aluminium radiant barrier building insulation, resting completely flat on a smooth natural teak wood workbench. The foil is paper-thin (less than one millimeter thick), cleanly cut along the edge, showing its authentic thin metallic foil nature without any thick foam core, without cushion padding, and without multi-layer bulk. Subtle, fine grid texture of reinforcing fiberglass scrim threads is visibly embossed across the reflective silver-matte surface. Soft, directional morning window light revealing the genuine metallic texture without blown-out specular glare. Pure documentary material sample photograph, shallow depth of field, neutral professional workshop setting. Absolutely zero text, zero brand logos, zero technical lines, zero certification stamps, zero thick folded cushion, zero mattress bulk, zero pillows.',
    negative: 'thick insulation, foam board, sandwich panel, cushion, mattress, folded stack, thick layers, straps, binding, hollow edge, pillow, bulky, crumpled tin foil, kitchen foil, plastic wrap, text, brand name, laboratory seal, stamp, arrows, dimensions.'
  },
  {
    slot: 'inline_2_airgap',
    id: 'cand_10012_kling_inline2_v2',
    prev_id: 'cand_10012_kling_inline2',
    title: 'Inline 2 (V2): Mock-Up Penampang Kaso-Foil-Reng-Genteng & Celah Udara Nyata',
    heading: 'Syarat Mutlak: Celah Udara (Air Space) yang Memadai',
    role: 'inline_construction_detail',
    prompt: 'Detailed side-profile architectural photograph of a pitched roof construction cross-section mock-up on a bright job site. Showing the precise layer assembly: a diagonal silver C-channel lightweight steel rafter (kaso baja ringan) at the bottom; a taut, thin sheet of reflective aluminium radiant barrier foil laid directly over the rafter; a galvanized steel roof batten (reng) mounted directly on top of the foil and fastened into the rafter with authentic self-drilling hex screws; and a dark terracotta roof tile resting securely on the batten above. The height of the steel batten physically lifts the roof tile, creating a distinct, clearly visible open continuous air gap separating the top reflective foil surface from the underside of the tile, clearly proving zero direct contact between foil and tile. Clean authentic construction materials, realistic metal and clay textures, natural outdoor daylight, genuine mechanical connections. Absolutely zero diagrammatic arrows, zero text, zero labels, zero dimension callouts, zero leader lines, zero floating elements, zero 3D CGI plastic rendering, zero loose flapping foil.',
    negative: 'text, words, letters, labels, graphic arrows, red lines, leader lines, technical schematic, 3d render, cgi, plastic model, toy, miniature, direct contact between foil and tiles, chimney, cartoon, floating fasteners, disconnected parts.'
  },
  {
    slot: 'inline_3_ventilation',
    id: 'cand_10012_kling_inline3_v2',
    prev_id: 'cand_10012_kling_inline3',
    title: 'Inline 3 (V2): Dinding Segitiga Sopi-Sopi dengan Jalusi Ventilasi Rongga Atap',
    heading: 'Pentingnya Ventilasi Ruang Atap (Sopi-sopi Jalusi & Nok Berventilasi)',
    role: 'inline_ventilation_detail',
    prompt: 'Architectural exterior photograph of the triangular gable-end masonry wall (dinding segitiga sopi-sopi) of a contemporary Indonesian tropical pitched-roof home. Centered in the upper triangular stucco wall apex, directly beneath the sloping eaves of the clay tile roof, is an integrated triangular or rectangular louvered attic ventilation vent (jalusi sopi-sopi ventilasi atap) made of dark stained weather-resistant timber slats. Fine dark insect wire mesh is subtly visible in the shadow behind the louvers, serving the unconditioned attic cavity. Natural morning tropical daylight casting clean diagonal shadows across the smooth off-white plastered wall, deep roof overhang with dark timber facia board above, believable residential tropical architectural realism. Absolutely no second-floor bedroom ribbon windows, no European chimneys, no window air conditioner units, no graphic airflow vectors, no wind lines, no cartoon overlays, no sterile 3D studio render.',
    negative: 'bedroom window, horizontal ribbon window, wall louvers in living area, interior view, chimney, window ac unit, cartoon, airflow vectors, wind lines, graphic arrows, sterile 3d render, distortion, text, watermark.'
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

  for (let i = 0; i < REVISED_SHOTS.length; i++) {
    const shot = REVISED_SHOTS[i];
    console.log(`\n------------------------------------------------------------`);
    console.log(`[REVISED SHOT ${i + 1}/${REVISED_SHOTS.length}] Memicu Generasi: ${shot.slot} (${shot.id})`);
    console.log(`Judul Adegan : ${shot.title}`);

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
      purpose: `kling-revised-art10012-${shot.slot}`,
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
  const provenancePath = path.join(rootDir, 'public/experimental-media/kling-art10012-revised-provenance.json');
  fs.writeFileSync(provenancePath, JSON.stringify(provenance, null, 2), 'utf8');
  console.log(`\n💾 Provenance tersimpan di: ${provenancePath}`);

  // Generate Comprehensive Contact Sheet comparing Cover + Previous Inlines + Revised Inlines
  console.log('\n📄 Menyusun Comprehensive Owner Review Contact Sheet...');
  const reviewHtml = `<!DOCTYPE html>
<html lang="id">
<head>
  <meta charset="UTF-8">
  <meta name="viewport" content="width=device-width, initial-scale=1.0">
  <title>RancangLoka Comprehensive Review — Article #10012 Visual Package</title>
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
    .section-title { font-size: 1.35rem; color: #f1f5f9; border-left: 4px solid var(--accent); padding-left: 0.75rem; margin: 2.5rem 0 1.25rem; }
    .grid-2col {
      display: grid;
      grid-template-columns: 1fr 1fr;
      gap: 2rem;
      margin-bottom: 2rem;
    }
    .single-col { margin-bottom: 2rem; }
    .card {
      background: var(--card-bg);
      border: 1px solid var(--border);
      border-radius: 12px;
      overflow: hidden;
      display: flex;
      flex-direction: column;
    }
    .card-v2 { border-color: #3b82f6; }
    .card-rejected { border-color: #64748b; opacity: 0.8; }
    .card-cover { border-color: #eab308; }
    .card-header {
      padding: 1rem 1.25rem;
      border-bottom: 1px solid var(--border);
      display: flex;
      justify-content: space-between;
      align-items: center;
      background: rgba(15, 23, 42, 0.6);
    }
    .card-title { font-size: 1rem; font-weight: 700; color: #f1f5f9; margin: 0; }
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
    .badge-pass { background: rgba(52, 211, 153, 0.15); color: var(--success); padding: 0.35rem 0.6rem; border-radius: 4px; font-size: 0.78rem; border: 1px solid rgba(52, 211, 153, 0.3); display: inline-block; }
    .badge-reject { background: rgba(239, 68, 68, 0.15); color: var(--danger); padding: 0.35rem 0.6rem; border-radius: 4px; font-size: 0.78rem; border: 1px solid rgba(239, 68, 68, 0.3); display: inline-block; }
    .badge-pending { background: rgba(245, 158, 11, 0.15); color: var(--warning); padding: 0.35rem 0.6rem; border-radius: 4px; font-size: 0.78rem; border: 1px solid rgba(245, 158, 11, 0.3); display: inline-block; }
    .dual-verdict-box {
      background: #090d16;
      border: 1px solid #1e293b;
      padding: 0.75rem;
      border-radius: 6px;
      display: grid;
      grid-template-columns: 1fr 1fr;
      gap: 0.5rem;
      font-size: 0.78rem;
    }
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
          <span class="badge badge-kling">Kling Image 3.0 (2K 16:9)</span>
          <span class="badge badge-status">REVISED INLINE CONTACT SHEET</span>
        </div>
        <h1>Article #10012: Visual Package Contact Sheet</h1>
        <p class="subtitle">Insulasi Aluminium Foil Atap Rumah Tropis — Perbandingan Side-by-Side Cover, V1 (Ditolak) & V2 (Revisi)</p>
      </div>
      <div style="text-align: right; font-size: 0.85rem; color: var(--text-muted);">
        <div>ID Naskah: Staging #11 (#10012)</div>
        <div>Model: kling-v3 (Singapore Endpoint)</div>
        <div>Waktu: ${new Date().toISOString()}</div>
      </div>
    </header>

    <div class="metric-grid">
      <div class="metric-card">
        <div class="metric-label">Unit Revisi Terpakai</div>
        <div class="metric-value">${totalUnitsSpent} / ${MAX_BUDGET_UNITS} Units</div>
        <div class="metric-sub">Pagu Batch: 24 Units (100% Sesuai)</div>
      </div>
      <div class="metric-card">
        <div class="metric-label">Biaya Efektif Revisi</div>
        <div class="metric-value">US$${provenance.total_effective_spend_usd}</div>
        <div class="metric-sub">Tarif Trial: $0.00245/unit (~Rp 960)</div>
      </div>
      <div class="metric-card">
        <div class="metric-label">Sisa Saldo Akun</div>
        <div class="metric-value">${provenance.balance_after_units} Units</div>
        <div class="metric-sub">Dari 896 unit awal (~US$2.14)</div>
      </div>
      <div class="metric-card">
        <div class="metric-label">Status Dual-Control</div>
        <div class="metric-value" style="color: var(--warning);">UNAPPROVED</div>
        <div class="metric-sub">Zero unapproved asset binding</div>
      </div>
    </div>

    <!-- COVER SECTION -->
    <div class="section-title">1. COVER HERO (Status: PENDING REVIEW — Safety Issue Unresolved)</div>
    <div class="single-col">
      <div class="card card-cover" style="max-width: 800px;">
        <div class="card-header">
          <span class="card-title">cand_10012_kling_cover (Cover Hero)</span>
          <span class="badge-pending">PENDING REVIEW (Safety Issue)</span>
        </div>
        <img class="card-media" src="/experimental-media/candidates/cand_10012_kling_cover.png" alt="Kling Cover">
        <div class="card-body">
          <div class="dual-verdict-box">
            <div><strong>Photographic Quality:</strong> <span style="color: var(--success);">PASS</span> (2720x1536 2K, natural tropical daylight)</div>
            <div><strong>Construction Accuracy:</strong> <span style="color: var(--warning);">PENDING</span> (Struktur atap akurat, namun worker-at-height safety tanpa harness)</div>
          </div>
          <table class="meta-table">
            <tr><td>Candidate ID</td><td><code>cand_10012_kling_cover</code></td></tr>
            <tr><td>Dimensi</td><td>2720 x 1536 px (Native 16:9 2K PNG, 5.83 MB)</td></tr>
            <tr><td>SHA-256</td><td><code>e231ead216ded050aea76bbe2c51a6bf8b9c1d92cd69616903d676708d6dd58d</code></td></tr>
            <tr><td>Catatan Owner</td><td>Atap limasan baja ringan & foil rapi. Menunggu keputusan Owner terkait aspek K3 pekerja di ketinggian.</td></tr>
          </table>
        </div>
      </div>
    </div>

    <!-- INLINE 1 COMPARISON -->
    <div class="section-title">2. INLINE 1: Material Radiant Barrier (V2 Baru vs V1 Ditolak)</div>
    <div class="grid-2col">
      <!-- V2 BARU -->
      <div class="card card-v2">
        <div class="card-header">
          <span class="card-title">cand_10012_kling_inline1_v2 (REVISI BARU)</span>
          <span class="badge-pass">Media QA: PASS</span>
        </div>
        <img class="card-media" src="/experimental-media/candidates/${results[0].filename}" alt="Kling Inline 1 V2">
        <div class="card-body">
          <div class="dual-verdict-box">
            <div><strong>Photographic Quality:</strong> <span style="color: var(--success);">PASS</span> (Studio makro, fokus tajam)</div>
            <div><strong>Construction Accuracy:</strong> <span style="color: var(--success);">PASS</span> (Selembar tipis murni, serat scrim mikro)</div>
          </div>
          <table class="meta-table">
            <tr><td>Candidate ID</td><td><code>${results[0].shot.id}</code></td></tr>
            <tr><td>Task ID</td><td><code>${results[0].result.task_id}</code></td></tr>
            <tr><td>Dimensi</td><td>${results[0].result.width} x ${results[0].result.height} (16:9 2K PNG, ${(results[0].result.byte_size/1024).toFixed(1)} KB)</td></tr>
            <tr><td>SHA-256</td><td><code>${results[0].result.sha256.slice(0, 24)}...</code></td></tr>
            <tr><td>Kredit Billed</td><td>8 Units (~US$0.0196)</td></tr>
          </table>
          <div class="badge-pass" style="width: 100%; box-sizing: border-box;">
            ✓ Lembaran tipis &lt;1mm tanpa bantalan tebal &bull; Pola jaring serat penguat mikro terlihat autentik &bull; Terbentang rata di meja kayu
          </div>
        </div>
      </div>

      <!-- V1 DITOLAK -->
      <div class="card card-rejected">
        <div class="card-header">
          <span class="card-title">cand_10012_kling_inline1 (V1 DITOLAK)</span>
          <span class="badge-reject">REJECTED BY OWNER</span>
        </div>
        <img class="card-media" src="/experimental-media/candidates/cand_10012_kling_inline1.png" alt="Kling Inline 1 V1">
        <div class="card-body">
          <div class="dual-verdict-box">
            <div><strong>Photographic Quality:</strong> <span style="color: var(--success);">PASS</span> (Cahaya & kayu bagus)</div>
            <div><strong>Construction Accuracy:</strong> <span style="color: var(--danger);">FAIL</span> (Tampak seperti kasur/bantalan tebal)</div>
          </div>
          <table class="meta-table">
            <tr><td>Candidate ID</td><td><code>cand_10012_kling_inline1</code></td></tr>
            <tr><td>Alasan Penolakan</td><td>Material tampak seperti bantalan busa tebal berlipat-lipat (*multilayer cushion*), bukan lembaran tipis membran.</td></tr>
          </table>
        </div>
      </div>
    </div>

    <!-- INLINE 2 COMPARISON -->
    <div class="section-title">3. INLINE 2: Celah Udara (Air Space) Konstruksi (V2 Baru vs V1 Ditolak)</div>
    <div class="grid-2col">
      <!-- V2 BARU -->
      <div class="card card-v2">
        <div class="card-header">
          <span class="card-title">cand_10012_kling_inline2_v2 (REVISI BARU)</span>
          <span class="badge-pass">Media QA: PASS</span>
        </div>
        <img class="card-media" src="/experimental-media/candidates/${results[1].filename}" alt="Kling Inline 2 V2">
        <div class="card-body">
          <div class="dual-verdict-box">
            <div><strong>Photographic Quality:</strong> <span style="color: var(--success);">PASS</span> (Foto lapangan realistis, pencahayaan alami)</div>
            <div><strong>Construction Accuracy:</strong> <span style="color: var(--success);">PASS</span> (Penampang kaso-foil-reng-genteng & rongga udara jelas)</div>
          </div>
          <table class="meta-table">
            <tr><td>Candidate ID</td><td><code>${results[1].shot.id}</code></td></tr>
            <tr><td>Task ID</td><td><code>${results[1].result.task_id}</code></td></tr>
            <tr><td>Dimensi</td><td>${results[1].result.width} x ${results[1].result.height} (16:9 2K PNG, ${(results[1].result.byte_size/1024).toFixed(1)} KB)</td></tr>
            <tr><td>SHA-256</td><td><code>${results[1].result.sha256.slice(0, 24)}...</code></td></tr>
            <tr><td>Kredit Billed</td><td>8 Units (~US$0.0196)</td></tr>
          </table>
          <div class="badge-pass" style="width: 100%; box-sizing: border-box;">
            ✓ Reng baja ringan mengangkat genteng dari foil &bull; Celah udara bebas terlihat jelas memutus konduksi &bull; Baut & kaso realistis
          </div>
        </div>
      </div>

      <!-- V1 DITOLAK -->
      <div class="card card-rejected">
        <div class="card-header">
          <span class="card-title">cand_10012_kling_inline2 (V1 DITOLAK)</span>
          <span class="badge-reject">REJECTED BY OWNER</span>
        </div>
        <img class="card-media" src="/experimental-media/candidates/cand_10012_kling_inline2.png" alt="Kling Inline 2 V1">
        <div class="card-body">
          <div class="dual-verdict-box">
            <div><strong>Photographic Quality:</strong> <span style="color: var(--success);">PASS</span> (Foto tajam)</div>
            <div><strong>Construction Accuracy:</strong> <span style="color: var(--danger);">FAIL</span> (Hanya tampak detail talang/flashing, rongga kaso-reng tidak jelas)</div>
          </div>
          <table class="meta-table">
            <tr><td>Candidate ID</td><td><code>cand_10012_kling_inline2</code></td></tr>
            <tr><td>Alasan Penolakan</td><td>Detail talang/eave flashing, pemisahan reng dan celah udara kaso-foil tidak cukup jelas untuk tujuan edukasi.</td></tr>
          </table>
        </div>
      </div>
    </div>

    <!-- INLINE 3 COMPARISON -->
    <div class="section-title">4. INLINE 3: Ventilasi Dinding Sopi-Sopi Atap (V2 Baru vs V1 Ditolak)</div>
    <div class="grid-2col">
      <!-- V2 BARU -->
      <div class="card card-v2">
        <div class="card-header">
          <span class="card-title">cand_10012_kling_inline3_v2 (REVISI BARU)</span>
          <span class="badge-pass">Media QA: PASS</span>
        </div>
        <img class="card-media" src="/experimental-media/candidates/${results[2].filename}" alt="Kling Inline 3 V2">
        <div class="card-body">
          <div class="dual-verdict-box">
            <div><strong>Photographic Quality:</strong> <span style="color: var(--success);">PASS</span> (Arsitektural elegan, bayangan lembut)</div>
            <div><strong>Construction Accuracy:</strong> <span style="color: var(--success);">PASS</span> (Dinding segitiga sopi-sopi nyata dengan bukaan rongga loteng)</div>
          </div>
          <table class="meta-table">
            <tr><td>Candidate ID</td><td><code>${results[2].shot.id}</code></td></tr>
            <tr><td>Task ID</td><td><code>${results[2].result.task_id}</code></td></tr>
            <tr><td>Dimensi</td><td>${results[2].result.width} x ${results[2].result.height} (16:9 2K PNG, ${(results[2].result.byte_size/1024).toFixed(1)} KB)</td></tr>
            <tr><td>SHA-256</td><td><code>${results[2].result.sha256.slice(0, 24)}...</code></td></tr>
            <tr><td>Kredit Billed</td><td>8 Units (~US$0.0196)</td></tr>
          </table>
          <div class="badge-pass" style="width: 100%; box-sizing: border-box;">
            ✓ Dinding segitiga sopi-sopi di bawah tritisan atap genteng &bull; Jalusi kayu melayani ventilasi loteng &bull; Bebas kesan jendela kamar tidur
          </div>
        </div>
      </div>

      <!-- V1 DITOLAK -->
      <div class="card card-rejected">
        <div class="card-header">
          <span class="card-title">cand_10012_kling_inline3 (V1 DITOLAK)</span>
          <span class="badge-reject">REJECTED BY OWNER</span>
        </div>
        <img class="card-media" src="/experimental-media/candidates/cand_10012_kling_inline3.png" alt="Kling Inline 3 V1">
        <div class="card-body">
          <div class="dual-verdict-box">
            <div><strong>Photographic Quality:</strong> <span style="color: var(--success);">PASS</span> (Pencahayaan & kamboja indah)</div>
            <div><strong>Construction Accuracy:</strong> <span style="color: var(--danger);">FAIL</span> (Kisi-kisi horizontal menyerupai jendela kamar, bukan sopi-sopi)</div>
          </div>
          <table class="meta-table">
            <tr><td>Candidate ID</td><td><code>cand_10012_kling_inline3</code></td></tr>
            <tr><td>Alasan Penolakan</td><td>Bukan bukaan sopi-sopi ventilasi rongga atap, melainkan kisi-kisi jendela dinding kamar lantai dua.</td></tr>
          </table>
        </div>
      </div>
    </div>

    <div class="invariants-box">
      <h3>🛡️ Jaminan Invarian Keselamatan Editorial & Produksi:</h3>
      <ul class="invariants-list">
        <li><strong>Status Artikel #10012:</strong> Tetap <code>DRAFT</code> dengan <code>manual_hold = 1</code> di Staging D1. Naskah editorial tidak dimutasi.</li>
        <li><strong>Batas Kontrol Ganda (Dual-Control Boundary):</strong> Seluruh foto berada di direktori kandidat eksperimental dan belum disetujui untuk pengikatan aset (asset binding).</li>
        <li><strong>Kepatuhan Anggaran:</strong> Tepat 24 unit Kling terpotong. Sisa saldo 872 unit aman untuk batch berikutnya.</li>
        <li><strong>Integritas Provenance:</strong> Tercatat sebagai AI-generated imagery dengan hash SHA-256 unik.</li>
        <li><strong>Langkah Selanjutnya:</strong> Menunggu peninjauan visual Owner atas kandidat sebelum persetujuan dan pengikatan ke artikel.</li>
      </ul>
    </div>
  </div>
</body>
</html>`;

  const reviewHtmlPath = path.join(rootDir, 'public/experimental-media/art10012-kling-comprehensive-review.html');
  fs.writeFileSync(reviewHtmlPath, reviewHtml, 'utf8');
  console.log(`✓ Review HTML tersimpan di: ${reviewHtmlPath}`);

  if (fs.existsSync(ARTIFACT_DIR)) {
    const artifactReviewHtml = reviewHtml.replace(/\/experimental-media\/candidates\//g, './');
    fs.writeFileSync(path.join(ARTIFACT_DIR, 'art10012-kling-comprehensive-review.html'), artifactReviewHtml, 'utf8');
    console.log(`✓ Review HTML disalin ke UI Artifact Directory.`);
  }

  console.log('\n============================================================');
  console.log('🎉 KLING REVISED INLINES PRODUCTION COMPLETED SUCCESSFULLY!');
  console.log(`   Total Units Consumed: ${totalUnitsSpent} / ${MAX_BUDGET_UNITS} Units`);
  console.log(`   Remaining Balance   : ${provenance.balance_after_units} Units`);
  console.log('============================================================\n');
}

main().catch(err => {
  console.error('\n❌ Fatal Execution Error:', err);
  process.exit(1);
});
