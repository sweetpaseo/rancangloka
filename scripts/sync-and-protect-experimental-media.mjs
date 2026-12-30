import fs from 'node:fs';
import path from 'node:path';
import crypto from 'node:crypto';

const rootDir = process.cwd();
const publicCandidatesDir = path.resolve(rootDir, 'public/experimental-media/candidates');
const storageCandidatesDir = path.resolve(rootDir, 'storage/experimental-media/candidates');
const storageDir = path.resolve(rootDir, 'storage/experimental-media');
const manifestPath = path.resolve(storageDir, 'candidates-manifest.json');
const artifactDir = 'C:/Users/Fanto/.gemini/antigravity/brain/d4ac4fcc-279e-4275-a4ab-cb211f4bdc36';

if (!fs.existsSync(storageCandidatesDir)) {
  fs.mkdirSync(storageCandidatesDir, { recursive: true });
}

function computeSha256(filePath) {
  const fileBuffer = fs.readFileSync(filePath);
  return crypto.createHash('sha256').update(fileBuffer).digest('hex');
}

// 1. Files to mirror from public/experimental-media/candidates to storage/experimental-media/candidates
const candidateFiles = [
  'cand_10012_cf_cover.jpg',
  'cand_10012_cf_inline1.jpg',
  'cand_10012_cf_inline2.jpg',
  'cand_10012_cf_inline3.jpg',
  'cand_10012_kling_cover.png',
  'cand_10012_kling_cover_crop_clean.png',
  'cand_10012_kling_cover_crop_1315x660_native.png',
  'cand_10012_kling_cover_crop_1315x660.png',
  'cand_10012_kling_inline1.png',
  'cand_10012_kling_inline2.png',
  'cand_10012_kling_inline3.png',
  'cand_10012_kling_inline1_v2.png',
  'cand_10012_kling_inline2_v2.png',
  'cand_10012_kling_inline3_v2.png'
];

console.log('--- Step 1: Mirroring candidate binaries to private storage ---');
for (const filename of candidateFiles) {
  const src = path.join(publicCandidatesDir, filename);
  if (fs.existsSync(src)) {
    const dest = path.join(storageCandidatesDir, filename);
    fs.copyFileSync(src, dest);
    const size = fs.statSync(dest).size;
    const sha = computeSha256(dest);
    console.log(`[Copied] ${filename} -> storage/experimental-media/candidates/ (${size} bytes, ${sha.substring(0, 12)}...)`);
  } else {
    console.warn(`[Skip] Source not found: ${src}`);
  }
}

// 2. Mirror provenance files to private storage
const provenanceFiles = [
  'kling-art10012-production-provenance.json',
  'kling-art10012-revised-provenance.json',
  'art10012-flux-pilot-provenance.json'
];

console.log('\n--- Step 2: Mirroring provenance records to private storage ---');
for (const prov of provenanceFiles) {
  const src = path.join(rootDir, 'public/experimental-media', prov);
  if (fs.existsSync(src)) {
    const dest = path.join(storageDir, prov);
    fs.copyFileSync(src, dest);
    console.log(`[Copied] ${prov} -> storage/experimental-media/`);
  }
}

// 3. Update candidates-manifest.json
console.log('\n--- Step 3: Updating candidates-manifest.json ---');
let manifest = [];
if (fs.existsSync(manifestPath)) {
  manifest = JSON.parse(fs.readFileSync(manifestPath, 'utf8'));
}

// Remove existing art 10012 kling entries to avoid duplicates
manifest = manifest.filter(m => !(m.article_id === 10012 && m.provider === 'kling_ai'));

const klingBatch1Prov = JSON.parse(fs.readFileSync(path.join(rootDir, 'public/experimental-media/kling-art10012-production-provenance.json'), 'utf8'));
const klingBatch2Prov = JSON.parse(fs.readFileSync(path.join(rootDir, 'public/experimental-media/kling-art10012-revised-provenance.json'), 'utf8'));

// Add Kling Batch 1 Candidates
for (const step of (klingBatch1Prov.steps || [])) {
  const fileName = `${step.candidate_id}.png`;
  const storageRel = `storage/experimental-media/candidates/${fileName}`;
  const fullPath = path.join(rootDir, storageRel);
  let sha256 = step.sha256;
  let byteSize = 0;
  if (fs.existsSync(fullPath)) {
    byteSize = fs.statSync(fullPath).size;
    sha256 = computeSha256(fullPath);
  }

  manifest.push({
    id: step.candidate_id,
    article_id: 10012,
    generation_job_id: step.task_id || 'JOB-KLING-BATCH1-ART10012',
    provider: 'kling_ai',
    model: 'kling-v3-image',
    prompt: step.prompt,
    dimensions: step.dimensions || '2720x1536',
    width: 2720,
    height: 1536,
    generation_timestamp: klingBatch1Prov.execution_time,
    media_role: step.slot,
    approval_status: step.candidate_id === 'cand_10012_kling_cover' ? 'PENDING_CANONICAL_CROP' : 'REJECTED_BY_OWNER',
    rejection_reason: step.candidate_id === 'cand_10012_kling_inline1' ? 'Too thick/cushion-like multilayer'
      : step.candidate_id === 'cand_10012_kling_inline2' ? 'Air space and batten separation not clear'
      : step.candidate_id === 'cand_10012_kling_inline3' ? 'Horizontal window louver, not attic gable vent'
      : null,
    storage_reference: storageRel,
    public_url: `/experimental-media/candidates/${fileName}`,
    byte_size: byteSize,
    sha256: sha256,
    mime_type: 'image/png',
    usage: {
      units_consumed: step.units_spent || 8,
      currency: 'KLING_UNITS'
    }
  });
}

// Add Kling Batch 2 (Revised Inlines)
for (const step of (klingBatch2Prov.steps || [])) {
  const fileName = `${step.candidate_id}.png`;
  const storageRel = `storage/experimental-media/candidates/${fileName}`;
  const fullPath = path.join(rootDir, storageRel);
  let sha256 = step.sha256;
  let byteSize = 0;
  if (fs.existsSync(fullPath)) {
    byteSize = fs.statSync(fullPath).size;
    sha256 = computeSha256(fullPath);
  }

  manifest.push({
    id: step.candidate_id,
    article_id: 10012,
    generation_job_id: step.task_id || 'JOB-KLING-BATCH2-ART10012',
    provider: 'kling_ai',
    model: 'kling-v3-image',
    prompt: step.prompt,
    dimensions: step.dimensions || '2720x1536',
    width: 2720,
    height: 1536,
    generation_timestamp: klingBatch2Prov.execution_time,
    media_role: step.slot,
    approval_status: step.candidate_id === 'cand_10012_kling_inline2_v2' ? 'REJECTED_TECHNICAL_FAIL' : 'PENDING_APPROVAL',
    rejection_reason: step.candidate_id === 'cand_10012_kling_inline2_v2' ? 'Under-tile fiberboard obscures open air gap' : null,
    storage_reference: storageRel,
    public_url: `/experimental-media/candidates/${fileName}`,
    byte_size: byteSize,
    sha256: sha256,
    mime_type: 'image/png',
    usage: {
      units_consumed: step.units_spent || 8,
      currency: 'KLING_UNITS'
    }
  });
}

// Add Canonical 1315x660 Crop Entry
const canonicalCropPath = path.join(rootDir, 'storage/experimental-media/candidates/cand_10012_kling_cover_crop_1315x660.png');
if (fs.existsSync(canonicalCropPath)) {
  const cropSha256 = computeSha256(canonicalCropPath);
  const cropSize = fs.statSync(canonicalCropPath).size;
  manifest.push({
    id: 'cand_10012_kling_cover_crop_1315x660',
    article_id: 10012,
    generation_job_id: klingBatch1Prov.batch_id,
    provider: 'kling_ai',
    model: 'kling-v3-image (nondestructive crop + lanczos3 resize)',
    source_master_id: 'cand_10012_kling_cover',
    crop_coordinates: { left: 185, top: 340, width: 2351, height: 1180 },
    dimensions: '1315x660',
    width: 1315,
    height: 660,
    aspect_ratio: '1315:660 (~1.9924:1)',
    generation_timestamp: new Date().toISOString(),
    media_role: 'featured',
    approval_status: 'PENDING_APPROVAL',
    safety_notes: 'All workers at height at y<340 completely excluded. Zero unsafe work visible.',
    storage_reference: 'storage/experimental-media/candidates/cand_10012_kling_cover_crop_1315x660.png',
    public_url: '/experimental-media/candidates/cand_10012_kling_cover_crop_1315x660.png',
    byte_size: cropSize,
    sha256: cropSha256,
    mime_type: 'image/png'
  });
}

fs.writeFileSync(manifestPath, JSON.stringify(manifest, null, 2), 'utf8');
console.log(`[Success] Updated ${manifestPath} (Total records: ${manifest.length})`);

// 4. Copy to Brain Artifacts for Agent Inspection
if (fs.existsSync(artifactDir)) {
  const brainCrop = path.join(artifactDir, 'cand_10012_kling_cover_crop_1315x660.png');
  const cropSrc = path.join(publicCandidatesDir, 'cand_10012_kling_cover_crop_1315x660.png');
  if (fs.existsSync(cropSrc)) {
    fs.copyFileSync(cropSrc, brainCrop);
    console.log(`[Copied] cand_10012_kling_cover_crop_1315x660.png -> brain artifacts directory`);
  }
}
