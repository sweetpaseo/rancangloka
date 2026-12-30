const { execSync } = require('node:child_process');
const fs = require('node:fs');
const path = require('node:path');

const envPath = path.resolve(__dirname, '../.env');
const env = fs.readFileSync(envPath, 'utf8');
const match = env.match(/FAL_KEY=["']?([^"'\r\n]+)/);

if (!match) {
  console.error('FAL_KEY not found in .env');
  process.exit(1);
}

const key = match[1].trim();

try {
  const out = execSync(`curl.exe -s -H "Authorization: Key ${key}" "https://api.fal.ai/v1/account/billing?expand=credits"`, { encoding: 'utf8' });
  console.log('FAL_BILLING_OUTPUT:');
  console.log(out);
} catch (err) {
  console.error('Failed to run curl:', err.message);
}
