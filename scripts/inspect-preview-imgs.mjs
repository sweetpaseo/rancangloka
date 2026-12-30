import { createAdminSessionToken } from '../src/lib/auth.ts';

async function main() {
  const token = await createAdminSessionToken();
  const SLUG = 'insulasi-aluminium-foil-atap-rumah-tropis-efektivitas-dan-cara-pasang';
  const r = await fetch(`https://rancangloka-staging.chandrajoyko.workers.dev/admin/preview/${SLUG}?mode=reader`, {
    headers: { Cookie: `admin_session=${token}` }
  });
  console.log('Status:', r.status);
  const html = await r.text();
  const re = /<img\s+[^>]*src=["']([^"']+)["'][^>]*>/gi;
  let match;
  while ((match = re.exec(html)) !== null) {
    console.log('img src:', match[1]);
  }
}
main().catch(console.error);
