import fs from 'node:fs';

const bundle = fs.readFileSync('dist/_worker.js/index.js', 'utf8');

const patterns = [
  { name: 'Google API key', regex: /AIza[0-9A-Za-z-_]{35}/ },
  { name: 'OpenAI key', regex: /sk-[a-zA-Z0-9]{20,}/ },
  { name: 'OpenRouter key', regex: /sk-or-v1-[a-f0-9]{64}/ },
  { name: 'GitHub token', regex: /ghp_[0-9a-zA-Z]{36}/ },
  { name: 'SumoPod Secret', regex: /SUMOPOD_[A-Z0-9_]{10,}/ },
  { name: 'Hardcoded Bearer Token', regex: /Bearer\s+[a-zA-Z0-9_\-\.]{20,}/ }
];

let leaksFound = 0;
for (const { name, regex } of patterns) {
  const match = bundle.match(regex);
  if (match) {
    console.error(`[LEAK DETECTED] ${name}: ${match[0].slice(0, 8)}...`);
    leaksFound++;
  }
}

if (leaksFound === 0) {
  console.log('✅ ZERO SECRETS FOUND in compiled production bundle dist/_worker.js/index.js');
} else {
  process.exit(1);
}
