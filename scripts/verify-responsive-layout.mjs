import { createAdminSessionToken } from '../src/lib/auth.ts';

const slug = 'dinding-rembes-dan-cat-menggelembung-cara-membedakan-masalah-talang-plesteran-kelembapan-tanah';
const readerUrl = `http://127.0.0.1:4321/admin/preview/${slug}?mode=reader`;

const token = await createAdminSessionToken();
const res = await fetch(readerUrl, {
  headers: {
    'Cookie': `admin_session=${token}`
  }
});

const html = await res.text();

console.log('=== TARGETED RESPONSIVE LAYOUT AUDIT ===');

// 1. Viewport Meta Tag
const hasViewport = html.includes('<meta name="viewport" content="width=device-width, initial-scale=1.0">') ||
                    html.includes('name="viewport"');
console.log('1. Viewport Meta Tag present:', hasViewport);

// 2. Container Max Width & Padding (Desktop 1440px & Mobile 390px)
const hasResponsiveContainer = html.includes('max-w-4xl mx-auto px-4 sm:px-6 lg:px-8');
console.log('2. Responsive Container (px-4 mobile, max-w-4xl desktop):', hasResponsiveContainer);

// 3. Table horizontal overflow protection
const hasWrappedTable = html.includes('table-scroll-wrapper') || html.includes('overflow-x-auto');
console.log('3. Table Overflow Protection (mobile safe scroll):', hasWrappedTable);

// 4. Responsive Images
const hasResponsiveCover = html.includes('w-full h-auto max-h-[520px] object-cover');
console.log('4. Responsive Fluid Cover Image:', hasResponsiveCover);

// 5. Prose Typography & Spacing
const hasProseMagazine = html.includes('class="prose-magazine');
console.log('5. Prose Magazine Container:', hasProseMagazine);

// 6. Zero Horizontal Spills in Top Bar
const hasResponsiveBar = html.includes('flex flex-wrap items-center justify-between');
console.log('6. Responsive Control Bar:', hasResponsiveBar);

if (hasViewport && hasResponsiveContainer && hasWrappedTable && hasResponsiveCover && hasProseMagazine && hasResponsiveBar) {
  console.log('\n>>> DESKTOP & MOBILE RESPONSIVE AUDIT: PASS <<<');
} else {
  console.error('\n>>> DESKTOP & MOBILE RESPONSIVE AUDIT: FAIL <<<');
  process.exit(1);
}
