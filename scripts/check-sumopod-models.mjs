import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);
const rootDir = path.resolve(__dirname, '..');

// Read .env manually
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
const key = env.SUMOPOD_API_KEY || process.env.SUMOPOD_API_KEY;

if (!key) {
  console.log('No SUMOPOD_API_KEY found in .env');
  process.exit(0);
}

console.log('Fetching SumoPod available models metadata (FREE GET /v1/models)...');
const res = await fetch('https://ai.sumopod.com/v1/models', {
  headers: { 'Authorization': `Bearer ${key}` }
});

console.log('HTTP Status:', res.status);
if (!res.ok) {
  console.error('Failed to fetch models:', await res.text());
  process.exit(1);
}

const data = await res.json();
const models = data?.data || [];
console.log('Total available models:', models.length);

const gpt6OrLuna = models.filter(m => m.id.toLowerCase().includes('luna') || m.id.toLowerCase().includes('gpt-6'));
console.log('\nGPT-6 / Luna models:');
console.log(JSON.stringify(gpt6OrLuna, null, 2));

const visionModels = models.filter(m => 
  m.id.toLowerCase().includes('vision') || 
  m.id.toLowerCase().includes('vl') || 
  m.id.toLowerCase().includes('4o') ||
  m.id.toLowerCase().includes('gemini') ||
  m.id.toLowerCase().includes('claude-3') ||
  m.id.toLowerCase().includes('sonnet')
);

console.log('\nSample Vision / Multimodal capable models on SumoPod:');
console.log(visionModels.map(m => m.id));
