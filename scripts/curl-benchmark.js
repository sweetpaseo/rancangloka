import { execSync } from 'node:child_process';

const slugs = [
  'kusen-aluminium-vs-upvc-untuk-rumah-tropis-di-indonesia',
  'rekayasa-ventilasi-silang-alami-untuk-rumah-tropis-yang-lebih-nyaman',
  'jendela-berkondensasi-kelembapan-suhu-kaca-ventilasi-thermal-bridge',
  'thermal-bridge-kusen-aluminium-penyebab-panas-dingin-solusi',
  'memilih-sistem-shading-luar-rumah-tropis'
];

console.log('--- PRODUCTION EDGE HTTP SMOKE BENCHMARK ---');
for (const slug of slugs) {
  const url = `https://rancangloka.com/${slug}`;
  try {
    const cmd = `curl.exe -s -o NUL -w "%{http_code} | Total: %{time_total}s | Size: %{size_download} bytes" ${url}`;
    const res = execSync(cmd).toString().trim();
    console.log(`${slug}:\n  ${res}`);
  } catch (err) {
    console.error(`Error curling ${slug}:`, err.message);
  }
}
