import { createAdminSessionToken } from '../src/lib/auth.ts';

async function main() {
  const token = await createAdminSessionToken('admin-test');
  const res = await fetch('http://127.0.0.1:4321/admin/preview/menata-denah-rumah-lebar-5-6-meter-solusi-sirkulasi-bukaan-ruang-tengah-tidak-pengap', {
    headers: {
      Cookie: 'admin_session=' + token
    }
  });

  console.log('HTTP Status:', res.status);
  const html = await res.text();

  const start = html.indexOf('id="panel-approval-checklist"');
  const end = html.indexOf('id="review-section-naskah"');
  if (start !== -1 && end !== -1) {
    console.log('=== CHECKLIST PANEL HTML ===');
    console.log(html.slice(start, end));
    console.log('=== END CHECKLIST PANEL HTML ===');
  }

  const checks = [
    { label: 'Has #panel-approval-checklist', pass: html.includes('id="panel-approval-checklist"') },
    { label: 'Has Status Persetujuan Artikel', pass: html.includes('Status Persetujuan Artikel') },
    { label: 'Has Naskah Artikel row', pass: html.includes('Naskah Artikel') },
    { label: 'Has Gambar Cover row', pass: html.includes('Gambar Cover') },
    { label: 'Has Gambar S1 row', pass: html.includes('Gambar S1') },
    { label: 'Has Gambar S2 row', pass: html.includes('Gambar S2') },
    { label: 'Has completed progress (4 dari 4 selesai)', pass: html.includes('4 dari 4 selesai') },
    { label: 'Has Artikel Berikutnya navigation label', pass: html.includes('Artikel Berikutnya') },
    { label: 'Has Siap Publikasi state', pass: html.includes('Siap Publikasi') }
  ];

  for (const c of checks) {
    console.log(`${c.pass ? '✓' : '✗'} ${c.label}`);
    if (!c.pass) {
      throw new Error(`Failed check: ${c.label}`);
    }
  }

  console.log('\nAll live preview panel checks passed successfully!');
}

main().catch(err => {
  console.error(err);
  process.exit(1);
});
