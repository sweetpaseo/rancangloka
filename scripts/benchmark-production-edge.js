import https from 'node:https';

async function timeRequest(url) {
  const start = performance.now();
  return new Promise((resolve) => {
    https.get(url, res => {
      let data = '';
      res.on('data', c => data += c);
      res.on('end', () => {
        const duration = performance.now() - start;
        resolve({ url, status: res.statusCode, duration, bytes: data.length });
      });
    }).on('error', err => {
      console.error(`Fetch error for ${url}:`, err.message);
      resolve({ url, error: err.message, duration: 0, bytes: 0 });
    });
  });
}

async function runBenchmark() {
  const urls = [
    { name: 'Article 5 (id: 5)', url: 'https://rancangloka.com/kusen-aluminium-vs-upvc-untuk-rumah-tropis-di-indonesia' },
    { name: 'Article 6 (id: 6)', url: 'https://rancangloka.com/rekayasa-ventilasi-silang-alami-untuk-rumah-tropis-yang-lebih-nyaman' },
    { name: 'Article 7 (id: 7)', url: 'https://rancangloka.com/jendela-berkondensasi-kelembapan-suhu-kaca-ventilasi-thermal-bridge' },
    { name: 'Article 8 (id: 8)', url: 'https://rancangloka.com/thermal-bridge-kusen-aluminium-penyebab-panas-dingin-solusi' },
    { name: 'Article 9 (id: 9)', url: 'https://rancangloka.com/memilih-sistem-shading-luar-rumah-tropis' }
  ];

  console.log('--- PRODUCTION EDGE PERFORMANCE SMOKE (ALL 5 ARTICLES) ---');
  for (const item of urls) {
    const times = [];
    let bytes = 0;
    for (let i = 0; i < 3; i++) {
      const res = await timeRequest(item.url);
      times.push(res.duration);
      bytes = res.bytes;
    }
    const avg = times.reduce((a, b) => a + b, 0) / times.length;
    const min = Math.min(...times);
    const max = Math.max(...times);
    console.log(`${item.name}:`);
    console.log(`  HTML: ${bytes} bytes | Edge Latency: avg ${avg.toFixed(1)} ms (min: ${min.toFixed(1)} ms, max: ${max.toFixed(1)} ms)`);
  }
}

runBenchmark().catch(console.error);
