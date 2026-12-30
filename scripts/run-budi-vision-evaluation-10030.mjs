import fs from 'node:fs';
import path from 'node:path';
import sharp from 'sharp';
import { fileURLToPath } from 'node:url';
import { EditorialLlmProvider } from '../src/lib/editorial/editorial-llm-provider.ts';
import { evaluateVisualBatchWithBudi } from '../src/lib/editorial/budi-visual-evaluator.ts';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);
const rootDir = path.resolve(__dirname, '..');

// Read .env
function loadEnv() {
  const envPath = path.join(rootDir, '.env');
  if (!fs.existsSync(envPath)) return {};
  const content = fs.readFileSync(envPath, 'utf8');
  const env = {};
  for (const line of content.split('\n')) {
    const trimmed = line.trim();
    if (!trimmed || trimmed.startsWith('#')) continue;
    const eqIdx = trimmed.indexOf('=');
    if (eqIdx !== -1) {
      const key = trimmed.slice(0, eqIdx).trim();
      let val = trimmed.slice(eqIdx + 1).trim();
      if ((val.startsWith('"') && val.endsWith('"')) || (val.startsWith("'") && val.endsWith("'"))) {
        val = val.slice(1, -1);
      }
      env[key] = val;
    }
  }
  return env;
}

const env = loadEnv();
const sumopodKey = env.SUMOPOD_API_KEY || process.env.SUMOPOD_API_KEY;
if (!sumopodKey) {
  console.error('❌ SUMOPOD_API_KEY is missing from .env');
  process.exit(1);
}

const provider = new EditorialLlmProvider({
  provider: 'sumopod',
  apiKey: sumopodKey,
  endpoint: 'https://ai.sumopod.com/v1/chat/completions',
  model: 'gemini/gemini-3.5-flash-lite',
  timeoutMs: 60000
});

console.log('================================================================');
console.log('👁️ BUDI VISION MULTIMODAL EVALUATION: ARTICLE #10030');
console.log('   Model: gemini/gemini-3.5-flash-lite via SumoPod');
console.log('   Target: Inspect v1 vs v2 images with actual pixel input');
console.log('================================================================\n');

const masterDir = path.join(rootDir, 'storage/masters/art10030');

// Helper to convert image file to low-res base64 data URI (512px width for efficient vision tokens)
async function toVisionDataUri(filename) {
  const fullPath = path.join(masterDir, filename);
  if (!fs.existsSync(fullPath)) {
    throw new Error(`Master file not found: ${fullPath}`);
  }
  const buf = await sharp(fullPath)
    .resize({ width: 512, fit: 'inside' })
    .webp({ quality: 80 })
    .toBuffer();
  console.log(`  Encoded ${filename.padEnd(42)}: ${buf.length} bytes base64 payload`);
  return `data:image/webp;base64,${buf.toString('base64')}`;
}

const itemsToEvaluate = [
  {
    slot_key: 'cover_hero_v1',
    candidate_id: 'cand_10030_kling_cover',
    title: 'Cover Hero (v1): Smart Lock pada Pintu Masuk Rumah',
    caption: 'Smart lock modern terpasang pada pintu masuk kayu solid.',
    alt_text: 'Unit smart lock terpasang pada pintu kayu di teras rumah.',
    image_url_or_base64: await toVisionDataUri('cand_10030_kling_cover.png'),
    reference_context: 'Pintu rumah tinggal standar 2100mm. Smart lock escutcheon normalnya ~350-400mm (15-18% tinggi pintu).'
  },
  {
    slot_key: 'inline_1_mortise_v1',
    candidate_id: 'cand_10030_kling_inline1_mortise',
    title: 'Inline 1 (v1): Faceplate Mortise Tepi Pintu',
    caption: 'Bodi kunci mortise dengan grendel dan silinder.',
    alt_text: 'Pelat tepi bodi mortise pada pintu kayu.',
    image_url_or_base64: await toVisionDataUri('cand_10030_kling_inline1_mortise.png'),
    reference_context: 'Pelat muka tepi pintu (faceplate) mortise lockset. Baut pengunci tidak boleh memiliki lubang kunci di lidahnya.'
  },
  {
    slot_key: 'inline_1_mortise_v2',
    candidate_id: 'cand_10030_kling_inline1_mortise_v2',
    title: 'Inline 1 (v2): Escutcheon Luar Smart Lock',
    caption: 'Tampilan pelat luar smart lock pada pintu kayu.',
    alt_text: 'Pelat luar smart lock terpasang rapi pada daun pintu kayu.',
    image_url_or_base64: await toVisionDataUri('cand_10030_kling_inline1_mortise_v2.png'),
    reference_context: 'Artikel membahas mortise smart lock dengan escutcheon vertikal dan silinder darurat mekanis di bawah handle.'
  },
  {
    slot_key: 'inline_3_battery_v1',
    candidate_id: 'cand_10030_kling_inline3_battery',
    title: 'Inline 3 (v1): Port Daya Darurat & Baterai Habis',
    caption: 'Port USB jumpstart darurat dengan powerbank di samping pintu.',
    alt_text: 'Mencolokkan powerbank ke port darurat smart lock.',
    image_url_or_base64: await toVisionDataUri('cand_10030_kling_inline3_battery.png'),
    reference_context: 'Port daya darurat smart lock pintu masuk. Handle pintu normalnya terpasang setinggi ~100cm dari lantai.'
  },
  {
    slot_key: 'inline_3_battery_v2',
    candidate_id: 'cand_10030_kling_inline3_battery_v2',
    title: 'Inline 3 (v2): Makro Port Jumpstart Daya Darurat',
    caption: 'Port jumpstart daya darurat di bagian bawah escutcheon luar.',
    alt_text: 'Port USB daya darurat di bagian bawah unit smart lock eksterior.',
    image_url_or_base64: await toVisionDataUri('cand_10030_kling_inline3_battery_v2.png'),
    reference_context: 'Bidikan harus memperlihatkan port darurat dengan penjangkaran fisik daun pintu yang dapat dikenali pembaca.'
  }
];

console.log(`\n🚀 Sending ${itemsToEvaluate.length} images to Budi Vision (gemini/gemini-3.5-flash-lite via SumoPod)...`);
const startTime = Date.now();

const result = await evaluateVisualBatchWithBudi({
  topic: 'Smart Lock Pintu Depan: Kenyamanan Akses Sidik Jari vs Keamanan Mekanis Silinder Darurat',
  articleSlug: 'panduan-memilih-smart-lock-pintu-utama-rumah',
  items: itemsToEvaluate,
  provider,
  visionModel: 'gemini/gemini-3.5-flash-lite',
  allowPaidVisionCall: true
});

const durationSec = ((Date.now() - startTime) / 1000).toFixed(2);
console.log(`✅ Budi Vision evaluation completed in ${durationSec}s!`);
console.log(`Evaluation Mode : ${result.evaluation_mode}`);
console.log(`Model Used      : ${result.model_used}`);
console.log(`Overall Verdict : ${result.overall_verdict}`);
console.log(`Human Review Req: ${result.requires_human_review ? 'YES' : 'NO'}`);
console.log(`Batch Notes     : ${result.batch_notes}\n`);

console.log('--- INDIVIDUAL IMAGE SCORECARDS ---');
for (const sc of result.item_scorecards) {
  console.log(`\n[${sc.slot_key.toUpperCase()}] (${sc.candidate_id})`);
  console.log(`  Verdict            : ${sc.verdict}`);
  console.log(`  Relevance          : ${sc.visual_relevance_score}/100`);
  console.log(`  Object Anatomy     : ${sc.object_anatomy_score}/100`);
  console.log(`  Proportional Scale : ${sc.proportional_scale_score}/100`);
  console.log(`  Mechanical Accuracy: ${sc.mechanical_accuracy_score}/100`);
  console.log(`  Spatial Grounding  : ${sc.spatial_grounding_score}/100`);
  console.log(`  Photo Fidelity     : ${sc.photographic_fidelity_score}/100`);
  console.log(`  Flaws Detected     : ${sc.flaws_detected.join('; ') || 'None'}`);
  if (sc.remediation_guidance) {
    console.log(`  Remediation        : ${sc.remediation_guidance}`);
  }
}

// Save audit artifact
const artifactPath = path.join(rootDir, 'storage/masters/art10030/budi_vision_evaluation_report.json');
fs.writeFileSync(artifactPath, JSON.stringify(result, null, 2), 'utf8');
console.log(`\n💾 Saved detailed report to: ${artifactPath}`);
