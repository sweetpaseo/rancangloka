import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { EditorialLlmProvider } from '../src/lib/editorial/editorial-llm-provider.ts';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);
const rootDir = path.resolve(__dirname, '..');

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

const budiLlmProvider = new EditorialLlmProvider({
  provider: 'sumopod',
  apiKey: sumopodKey,
  endpoint: 'https://ai.sumopod.com/v1/chat/completions',
  model: 'gpt-6-luna',
  timeoutMs: 90000
});

async function main() {
  const budiSystemPrompt = `You are Budi, Head of Media & Visual Director at RancangLoka.
You independently craft highly specific, professional architectural photography prompts for Kling AI image generation.
CRITICAL CONTRACT:
You must provide the actual ready-to-run English image prompt in "revised_prompt" and the English negative prompt in "revised_negative_prompt".
Do NOT output placeholders, disclaimers, or meta-commentary inside the prompt fields. Output valid JSON only.`;

  const budiUserPrompt = `Subject: Residential Smart Lock Entrance Door (Article #10030 Cover Hero).
Owner Feedback on previous image:
"The foreground door and background door create a confusing impression of duplicated door leaves. There must be only ONE clear entrance door."

Compositional Invariant to Enforce:
1. Exactly ONE single solid teak entrance door, completely closed, cleanly fitted into its single timber frame/jamb.
2. The door is set within an authentic tropical residential veranda wall (textured plastered off-white or exposed concrete).
3. Perspective: Straight-on eye-level frontal shot or very gentle 10-degree architectural view. Clean planar geometry.
4. ABSOLUTELY ZERO open doors, ZERO background doors visible behind, ZERO double-door leaves, ZERO corridors, ZERO reflection illusions.
5. Hardware: A single, realistically scaled matte black mortise smart lock escutcheon plate (approx 36 cm high, ~17% of door height) cleanly mounted on the door stile at waist height (100 cm). Ergonomic lever handle.
6. Style: Documentary architectural interior/exterior photography, natural morning light, realistic wood grain and brushed metal finish. No CGI, no cartoon, no text/logos.

Output JSON format:
{
  "budi_reflection": "Your Indonesian explanation of why the previous dual-door perspective failed",
  "revised_prompt": "Your complete English prompt for Kling Image 3.0 Native 1K",
  "revised_negative_prompt": "Your complete English negative prompt",
  "editorial_caption": "Indonesian caption",
  "proposed_alt_text": "Indonesian alt text"
}`;

  const res = await budiLlmProvider.generate({
    messages: [
      { role: 'system', content: budiSystemPrompt },
      { role: 'user', content: budiUserPrompt }
    ],
    model: 'gpt-6-luna',
    temperature: 0.3,
    maxTokens: 1500
  });

  console.log('Budi Output:\n', res.content);
}

main().catch(console.error);
