import fs from 'node:fs';
import path from 'node:path';
import { KlingImageProviderAdapter, KLING_MODEL_V3 } from '../src/lib/media/kling-image-adapter.ts';

const envContent = fs.readFileSync('.env', 'utf8');
const keyLine = envContent.split('\n').find(l => l.trim().startsWith('KLING_API_KEY='));
const key = keyLine ? keyLine.split('=')[1].trim().replace(/^['"]|['"]$/g, '') : '';

const adapter = new KlingImageProviderAdapter({ apiKey: key, model: KLING_MODEL_V3 });
const res = await adapter.queryTask('953441446743390375');
console.log('Task Status:', res.task_status);
console.log('Images:', JSON.stringify(res.task_result?.images, null, 2));

if (res.task_result?.images?.[0]?.url) {
  const imgUrl = res.task_result.images[0].url;
  const imgRes = await fetch(imgUrl);
  const buf = Buffer.from(await imgRes.arrayBuffer());
  const dest = 'storage/experimental-media/candidates/cand_10015_kling_inline2_thermal_transfer.png';
  fs.writeFileSync(dest, buf);
  console.log(`Saved ${(buf.length / 1024 / 1024).toFixed(2)} MB to ${dest}`);
}
