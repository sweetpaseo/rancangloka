import https from 'node:https';

async function fetchPage(url) {
  return new Promise((resolve, reject) => {
    https.get(url, res => {
      let data = '';
      res.on('data', c => data += c);
      res.on('end', () => resolve({ status: res.statusCode, html: data }));
    }).on('error', reject);
  });
}

function analyzeArticle(name, html) {
  const hasModule = html.includes('Artikel Pendukung untuk Keputusan Ini');
  const links = [];
  
  if (hasModule) {
    const startIdx = html.indexOf('Artikel Pendukung untuk Keputusan Ini');
    const endIdx = html.indexOf('</section>', startIdx);
    const moduleHtml = html.substring(startIdx, endIdx !== -1 ? endIdx + 10 : startIdx + 3000);
    
    // Find all <a href= in module
    const regex = /<a\s+href="([^"]+)"[^>]*>([\s\S]*?)<\/a>/g;
    let match;
    while ((match = regex.exec(moduleHtml)) !== null) {
      const text = match[2].replace(/<[^>]+>/g, '').trim();
      links.push({ href: match[1], text });
    }
  }

  // Check BACA JUGA
  const bacaJugaIdx = html.indexOf('BACA JUGA:');
  let bacaJugaHref = null;
  if (bacaJugaIdx !== -1) {
    const bjSnippet = html.substring(bacaJugaIdx, bacaJugaIdx + 400);
    const m = bjSnippet.match(/href="([^"]+)"/);
    if (m) bacaJugaHref = m[1];
  }

  // Check footer RelatedArticles
  const footerIdx = html.indexOf('Artikel Terkait');
  const footerLinks = [];
  if (footerIdx !== -1) {
    const footerSnippet = html.substring(footerIdx, footerIdx + 3000);
    const mAll = footerSnippet.match(/href="([^"]+)"/g);
    if (mAll) {
      mAll.forEach(h => {
        const urlMatch = h.match(/href="([^"]+)"/);
        if (urlMatch && !footerLinks.includes(urlMatch[1])) footerLinks.push(urlMatch[1]);
      });
    }
  }

  // Check reader reasons
  const reasons = [
    'Jika Anda mempertimbangkan elemen aluminium',
    'Sebelum mengganti kusen atau membongkar jendela',
    'Jika masalah suhu pada kusen disertai embun',
    'Untuk memahami salah satu penyebab perbedaan suhu',
    'Jika suhu permukaan kaca banyak dipengaruhi panas'
  ];
  const matchedReasons = reasons.filter(r => html.includes(r));

  return {
    name,
    hasModule,
    links,
    bacaJugaHref,
    footerLinks,
    matchedReasons
  };
}

async function main() {
  const articles = [
    { name: 'Article A (id: 7)', url: 'https://rancangloka.com/jendela-berkondensasi-kelembapan-suhu-kaca-ventilasi-thermal-bridge' },
    { name: 'Article B (id: 8)', url: 'https://rancangloka.com/thermal-bridge-kusen-aluminium-penyebab-panas-dingin-solusi' },
    { name: 'Article C (id: 9)', url: 'https://rancangloka.com/memilih-sistem-shading-luar-rumah-tropis' }
  ];

  for (const art of articles) {
    const res = await fetchPage(art.url);
    console.log(`=== ${art.name} [Status: ${res.status}] ===`);
    const analysis = analyzeArticle(art.name, res.html);
    console.log(JSON.stringify(analysis, null, 2));
  }
}

main().catch(console.error);
