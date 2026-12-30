/**
 * RancangLoka — Fal.ai Auth & Model Catalog Zero-Cost Verification Script
 *
 * Verifies FAL_KEY authenticity, account credits, and target model availability
 * WITHOUT incurring any generation charges (STRICTLY $0 SPEND).
 *
 * SAFETY INVARIANTS:
 * - Zero billable generation calls
 * - Zero key printing, logging, or leakage
 * - Redacts all secrets
 */

import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

// Attempt to load .env if present
function loadEnv() {
  const envPaths = [
    path.resolve(__dirname, '../.env'),
    path.resolve(__dirname, '../../rancangloka-ai-lab/.env')
  ];

  for (const envPath of envPaths) {
    if (fs.existsSync(envPath)) {
      const content = fs.readFileSync(envPath, 'utf8');
      for (const line of content.split('\n')) {
        const trimmed = line.trim();
        if (trimmed && !trimmed.startsWith('#') && trimmed.includes('=')) {
          const idx = trimmed.indexOf('=');
          const k = trimmed.slice(0, idx).trim();
          let v = trimmed.slice(idx + 1).trim();
          if ((v.startsWith('"') && v.endsWith('"')) || (v.startsWith("'") && v.endsWith("'"))) {
            v = v.slice(1, -1);
          }
          if (!process.env[k]) {
            process.env[k] = v;
          }
        }
      }
    }
  }
}

loadEnv();

const TARGET_MODELS = [
  { id: 'fal-ai/nano-banana-pro', name: 'Nano Banana Pro', expectedType: 'text-to-image' },
  { id: 'fal-ai/nano-banana', name: 'Nano Banana', expectedType: 'text-to-image' },
  { id: 'fal-ai/flux/schnell', name: 'FLUX.1 [schnell]', expectedType: 'text-to-image' }
];

async function verifyCatalog() {
  console.log('=============================================================');
  console.log('  RancangLoka — Fal.ai Zero-Cost Auth & Catalog Verification');
  console.log('=============================================================\n');

  const apiKey = process.env.FAL_KEY || '';
  const keyConfigured = Boolean(apiKey && apiKey.trim().length > 0);

  console.log(`FAL_KEY: ${keyConfigured ? 'CONFIGURED' : 'NEEDS_SETUP'}`);

  let authStatus = 'NOT_TESTED';
  let creditsReport = 'UNKNOWN';

  if (keyConfigured) {
    try {
      console.log('Testing authentication against fal.ai billing API...');
      const res = await fetch('https://api.fal.ai/v1/account/billing?expand=credits', {
        headers: {
          'Authorization': `Key ${apiKey.trim()}`
        }
      });

      if (res.ok) {
        authStatus = 'PASS';
        const data = await res.json();
        const credits = data?.credits?.balance ?? data?.balance ?? 'Available';
        const currency = data?.credits?.currency ?? 'USD';
        creditsReport = `${credits} ${currency}`;
        console.log(`FAL_CONNECTION: PASS (Account balance: ${creditsReport})`);
      } else {
        authStatus = 'FAIL';
        console.log(`FAL_CONNECTION: FAIL (HTTP ${res.status}: ${res.statusText})`);
      }
    } catch (err) {
      authStatus = 'FAIL';
      console.log(`FAL_CONNECTION: FAIL (${err.message})`);
    }
  } else {
    console.log('FAL_CONNECTION: NOT_TESTED (Key not configured)');
  }

  // Model catalog probe (Public read-only $0 probe)
  console.log('\n--- VERIFYING MODEL CATALOG (READ-ONLY, $0 SPEND) ---');
  let allModelsVerified = true;

  for (const model of TARGET_MODELS) {
    try {
      const res = await fetch(`https://api.fal.ai/v1/models?endpoint_id=${encodeURIComponent(model.id)}`);
      if (res.ok) {
        const body = await res.json();
        const found = body.models?.find(m => m.endpoint_id === model.id);
        if (found && found.metadata?.status === 'active') {
          console.log(`  [PASS] ${model.name} (${model.id}) - Status: ${found.metadata.status}, Category: ${found.metadata.category}`);
        } else {
          console.log(`  [FAIL] ${model.name} (${model.id}) - Not active or not found`);
          allModelsVerified = false;
        }
      } else {
        console.log(`  [FAIL] ${model.name} (${model.id}) - HTTP ${res.status}`);
        allModelsVerified = false;
      }
    } catch (err) {
      console.log(`  [FAIL] ${model.name} (${model.id}) - Network error: ${err.message}`);
      allModelsVerified = false;
    }
  }

  console.log(`\nMODEL_ACCESS: ${allModelsVerified ? 'VERIFIED' : 'NOT_VERIFIED'}`);
  console.log('PAID_SPEND: $0');
  console.log('=============================================================');
}

verifyCatalog().catch(err => {
  console.error('Fatal verification error:', err.message);
  process.exit(1);
});
