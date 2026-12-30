import { createAdminSessionToken } from '../src/lib/auth.ts';

async function checkHero() {
  const token = await createAdminSessionToken();
  const res = await fetch('http://localhost:4321/admin/preview/dinding-rembes-dan-cat-menggelembung-cara-membedakan-masalah-talang-plesteran-kelembapan-tanah', {
    headers: { Cookie: `admin_session=${token}` }
  });
  const html = await res.text();
  const match = html.match(/<article[\s\S]*?<\/header>([\s\S]*?)<div class="prose-magazine/);
  console.log('Snippet between header and prose-magazine:');
  console.log(match ? match[1].trim().slice(0, 1000) : 'NO MATCH');
}

checkHero();
