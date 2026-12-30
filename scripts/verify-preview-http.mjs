const url = 'https://rancangloka-staging.chandrajoyko.workers.dev/admin/preview/perbandingan-gipsum-vs-papan-semen-grc-kalsiboard-rumah-tinggal?preview_token=eyJ2IjoxLCJ0eXBlIjoicmVhZGVyX3ByZXZpZXciLCJzbHVnIjoicGVyYmFuZGluZ2FuLWdpcHN1bS12cy1wYXBhbi1zZW1lbi1ncmMta2Fsc2lib2FyZC1ydW1haC10aW5nZ2FsIiwiYXJ0aWNsZV9pZCI6MTAwMTksImlhdCI6MTc5NTU0MjA5MCwiZXhwIjoxNzk1NjI4NDkwLCJzY29wZSI6InJlYWRfb25seSJ9.vWUKdEahXeuSISsIF7Z0pEkAAzX_0pHJdQ7w3QFZxLg';

async function verify() {
  const res = await fetch(url);
  console.log('HTTP Status:', res.status);
  const html = await res.text();
  console.log('HTML Length:', html.length);
  console.log('Contains Section 1:', html.includes('Mengenal Karakter Fisik'));
  console.log('Contains Table:', html.includes('Parameter Perbandingan'));
  console.log('Contains SNI Reference:', html.includes('SNI 03-6384-2000'));
  console.log('Contains FAQ Accordion:', html.includes('details class') || html.includes('faq') || html.includes('Apakah plafon gipsum bisa dipasang'));
  
  const h2s = html.match(/<h2[^>]*>([\s\S]*?)<\/h2>/gi) || [];
  console.log('H2 Headings (' + h2s.length + '):');
  for (const h of h2s) {
    console.log('  • ' + h.replace(/<[^>]+>/g, '').trim());
  }

  const figures = html.match(/<figure[^>]*>/gi) || [];
  console.log('Figures count in DOM:', figures.length);
}

verify().catch(console.error);
