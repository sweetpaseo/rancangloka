import http from 'node:http';

const testCases = [
  { name: 'T01 Homepage', url: '/' },
  { name: 'T02 Category Hub', url: '/category/arsitektur-renovasi' },
  { name: 'T03 Archive Explorer', url: '/explore' },
  { name: 'T04 Search Results', url: '/search?q=atap' },
  { name: 'T05 Article 4', url: '/perbedaan-atap-metal-dan-genteng-beton-untuk-rumah-tropis' },
  { name: 'T05 Article C', url: '/memilih-sistem-shading-luar-rumah-tropis' },
  { name: 'T07 Problem Solver', url: '/solusi' },
  { name: 'T08 Material Comparison', url: '/komparasi' },
  { name: 'T09 Material Hub', url: '/category/material' },
  { name: 'T10 Contact', url: '/kontak' },
  { name: 'T11 About', url: '/tentang-kami' },
  { name: 'T12 Methodology', url: '/metodologi' },
  { name: 'T12 Editorial Standards', url: '/editorial-standards' },
  { name: 'T13 Privacy Policy', url: '/kebijakan-privasi' },
  { name: 'T14 HTML Sitemap Proposal', url: '/sitemap' },
  { name: 'T15 404 Page', url: '/404', expectedStatus: 404 }
];

let completed = 0;
console.log('=== COMPREHENSIVE LOCAL HTTP SMOKE CHECKS (ATLAS T01 - T15) ===');

testCases.forEach((tc) => {
  http.get('http://localhost:4321' + tc.url, (res) => {
    let data = '';
    res.on('data', c => data += c);
    res.on('end', () => {
      const expected = tc.expectedStatus || 200;
      const statusPass = res.statusCode === expected;
      const h1Count = (data.match(/<h1[^>]*>[\s\S]*?<\/h1>/gi) || []).length;
      const hasLemonPalette = data.includes('#FFFFFF') || data.includes('lemon') || data.includes('canvas') || data.includes('footer') || data.includes('section-alt');
      
      console.log(`${statusPass ? '✅' : '❌'} [${tc.name}] ${tc.url} -> Status: ${res.statusCode} | H1 Count: ${h1Count} | Palette: ${hasLemonPalette}`);
      completed++;
      if (completed === testCases.length) {
        console.log('=== ALL LOCAL SMOKE CHECKS FINISHED ===');
      }
    });
  }).on('error', err => {
    console.error(`❌ [${tc.name}] Failed: ${err.message}`);
    completed++;
  });
});
