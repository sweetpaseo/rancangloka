import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);
const rootDir = path.resolve(__dirname, '..');

let key = '';
for (const rel of ['.env', '.env.local', '../.env']) {
  const f = path.resolve(rootDir, rel);
  if (fs.existsSync(f)) {
    const lines = fs.readFileSync(f, 'utf8').split('\n');
    for (const l of lines) {
      const trimmed = l.trim();
      if (trimmed.startsWith('KLING_API_KEY=')) {
        key = trimmed.slice('KLING_API_KEY='.length).trim().replace(/^['"]|['"]$/g, '');
      }
    }
  }
}

if (!key) {
  console.error('KLING_API_KEY not found');
  process.exit(1);
}

const now = Date.now();
const oneMonthAgo = now - 30 * 24 * 3600 * 1000;
const tomorrow = now + 24 * 3600 * 1000;

try {
  const res = await fetch(`https://api-singapore.klingai.com/account?start_time=${oneMonthAgo}&end_time=${tomorrow}`, {
    headers: {
      Authorization: `Bearer ${key}`,
      'Content-Type': 'application/json'
    }
  });

  const data = await res.json();
  console.log('Account Query Result:');
  console.log(JSON.stringify(data, null, 2));

  // Also query account/costs
  const costsRes = await fetch(`https://api-singapore.klingai.com/account/costs?start_time=${oneMonthAgo}&end_time=${tomorrow}`, {
    headers: {
      Authorization: `Bearer ${key}`,
      'Content-Type': 'application/json'
    }
  });
  const costsData = await costsRes.json();
  console.log('\nCosts Query Result:');
  console.log(JSON.stringify(costsData, null, 2));
} catch (err) {
  console.error('Error querying Kling account:', err);
}
