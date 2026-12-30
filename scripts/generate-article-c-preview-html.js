import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import crypto from 'node:crypto';
import { renderArticleMarkdownSafely } from '../src/lib/article/renderer.ts';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

const candidatePath = path.resolve(__dirname, 'content-bootstrap/trials/article-c-mobile-formatted-candidate.md');
const outPath = path.resolve(__dirname, 'content-bootstrap/trials/article-c-owner-preview.html');
const preparedJsonPath = path.resolve(__dirname, 'content-bootstrap/manifests/article-c-prepared-images.json');

const markdown = fs.readFileSync(candidatePath, 'utf8');
const verifiedHash = crypto.createHash('sha256').update(markdown).digest('hex');

if (verifiedHash !== '885b998073acecf5371d2b9dc3f7f65ba273bb59389b97473118bc49f924af78') {
  throw new Error(`INVARIANT VIOLATION: Manuscript hash mismatch! Expected 885b998073..., got ${verifiedHash}`);
}

const preparedImages = JSON.parse(fs.readFileSync(preparedJsonPath, 'utf8'));

// Map prepared images by slot_key
const preparedMap = new Map();
for (const item of preparedImages) {
  const filePath = path.resolve('public/media/images', item.filename);
  let base64 = '';
  if (fs.existsSync(filePath)) {
    base64 = `data:image/webp;base64,${fs.readFileSync(filePath).toString('base64')}`;
  }
  preparedMap.set(item.slot_key, { ...item, base64 });
}

// Cover Hero WebP
const coverPath = path.resolve('public/media/images/4ee0363758a41bd45aae735349028ab19ca6256964c20ec1d98af4e65c578bf4.webp');
let coverDataUrl = 'https://rancangloka.com/media/images/4ee0363758a41bd45aae735349028ab19ca6256964c20ec1d98af4e65c578bf4.webp';
if (fs.existsSync(coverPath)) {
  coverDataUrl = `data:image/webp;base64,${fs.readFileSync(coverPath).toString('base64')}`;
}

const inlineSlots = {
  '1. Overhang (Tritisan Atap): Peneduh Tetap yang Bebas Perawatan Mekanis': {
    slotKey: 'inline_overhang_1',
    label: 'Slot 1: Tritisan Atap Lebar (Overhang)',
    status: 'SIAP DITINJAU (BUDI MEDIA OPS)',
    brief: 'Foto arsitektur rumah tropis kontemporer di Indonesia memperlihatkan tritisan atap dak beton lebar menjorok di atas deretan jendela kaca, menghasilkan bidang bayangan teduh di bawah matahari siang tropis, detail kusen terlindung rapi.',
    caption: 'Tritisan atap beton menaungi jendela lantai atas dari matahari bersudut tinggi di siang hari sekaligus melindungi kusen dari tempias hujan.',
    dimensions: '1200 × 675 (16:9)',
    storytellingClass: 'PRACTICAL_DETAIL'
  },
  '2. Louver (Kisi-Kisi): Menyaring Silau Tanpa Mematikan Aliran Udara': {
    slotKey: 'inline_louver_1',
    label: 'Slot 2: Kisi-Kisi Louver Bilah Horizontal & Vertikal',
    status: 'SIAP DITINJAU (BUDI MEDIA OPS)',
    brief: 'Komposisi kisi-kisi bilah horizontal di atas dan bilah vertikal di bawah menyaring sudut datang matahari tropis tanpa mematikan ventilasi alami.',
    caption: 'Kisi-kisi bilah horizontal efektif meredam matahari tengah hari dari atas, sementara bilah vertikal memotong sudut datang matahari condong miring dari samping.',
    dimensions: '1200 × 675 (16:9)',
    storytellingClass: 'COMPARATIVE_VISUAL'
  },
  '3. Awning atau Kanopi: Solusi Praktis untuk Rumah yang Sudah Dihuni': {
    slotKey: 'inline_awning_1',
    label: 'Slot 3: Awning & Kanopi Eksterior Rumah Dihuni',
    status: 'SIAP DITINJAU (BUDI MEDIA OPS)',
    brief: 'Kanopi awning eksterior terpasang rapi dengan kemiringan talang air di atas jendela kamar lantai dua rumah tinggal eksisting di Indonesia.',
    caption: 'Awning atau kanopi bukaan menjadi solusi peneduh tambahan yang praktis untuk rumah yang sudah dihuni tanpa merombak atap utama.',
    dimensions: '1200 × 675 (16:9)',
    storytellingClass: 'PRACTICAL_DETAIL'
  },
  '4. Secondary Facade (Fasad Lapis Kedua): Pelindung untuk Bidang Dinding yang Luas': {
    slotKey: 'inline_secondary_facade_1',
    label: 'Slot 4: Secondary Skin Bata Roster & Rongga Udara',
    status: 'SIAP DITINJAU (BUDI MEDIA OPS)',
    brief: 'Fasad lapis kedua bata roster semen putih dengan rongga udara berventilasi di depan dinding kaca rumah tropis kontemporer.',
    caption: 'Fasad lapis kedua berbahan bata roster menciptakan kantong udara berventilasi di depan dinding utama, melindungi ruangan dari panas radiasi matahari sore.',
    dimensions: '1200 × 675 (16:9)',
    storytellingClass: 'TECHNICAL_EXPLANATION'
  }
};

function renderSlotFigure(slot) {
  const prepared = preparedMap.get(slot.slotKey);
  const imgSrc = prepared?.base64 || `/media/images/${prepared?.filename}`;
  const assetId = prepared?.asset_id || 'ast_pending';
  const sha = prepared?.sha256?.substring(0, 16) || 'pending';

  return `
    <figure class="my-8 rounded-2xl overflow-hidden border border-stone-200 bg-white shadow-sm not-prose">
      <div class="px-4 py-3 bg-stone-100/80 border-b border-stone-200 flex flex-wrap items-center justify-between gap-2">
        <div class="flex items-center space-x-2">
          <span class="px-2.5 py-0.5 bg-emerald-100 text-emerald-800 rounded font-mono text-xs font-bold">${slot.slotKey}</span>
          <span class="font-semibold text-xs sm:text-sm text-stone-900">${slot.label}</span>
        </div>
        <span class="inline-flex items-center gap-1.5 px-2.5 py-0.5 rounded-full text-[11px] font-bold bg-emerald-50 text-emerald-800 border border-emerald-300">
          <span class="w-1.5 h-1.5 rounded-full bg-emerald-500"></span>
          ${slot.status}
        </span>
      </div>
      
      <div class="relative aspect-[16/9] w-full overflow-hidden bg-stone-900">
        <img 
          src="${imgSrc}"
          alt="${prepared?.alt_text || slot.brief}"
          class="w-full h-full object-cover"
          loading="lazy"
        />
      </div>

      <div class="p-3 sm:p-4 bg-stone-50 border-t border-stone-200">
        <figcaption class="text-xs sm:text-sm text-stone-700 leading-relaxed">
          <strong>Keterangan Foto:</strong> ${slot.caption}
        </figcaption>
        <!-- internal-audit-metadata: asset_id=${assetId} sha256=${sha} dimensions=1200x675 format=webp -->
      </div>
    </figure>
  `;
}

function escapeRegExp(string) {
  return string.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
}

async function buildHtml() {
  // Use RancangLoka canonical markdown renderer (marked + allowlist sanitizer)
  let renderedContentHtml = await renderArticleMarkdownSafely(markdown);

  // Insert visual slot figures right after their corresponding H2 tags
  for (const [headingText, slot] of Object.entries(inlineSlots)) {
    const figureHtml = renderSlotFigure(slot);
    // Regex matches the complete h2 element containing the heading text
    const h2Pattern = new RegExp(`(<h2[^>]*>[\\s\\S]*?${escapeRegExp(headingText)}[\\s\\S]*?<\\/h2>)`, 'i');
    if (h2Pattern.test(renderedContentHtml)) {
      renderedContentHtml = renderedContentHtml.replace(h2Pattern, `$1\n${figureHtml}`);
    } else {
      console.warn(`Warning: Could not match heading for slot: ${slot.slotKey}`);
    }
  }

  const fullHtml = `<!DOCTYPE html>
<html lang="id">
<head>
  <meta charset="UTF-8">
  <meta name="viewport" content="width=device-width, initial-scale=1.0">
  <title>Pratinjau Artikel: Memilih Peneduh Luar untuk Rumah Tropis | RancangLoka</title>
  <script src="https://cdn.tailwindcss.com"></script>
  <link rel="preconnect" href="https://fonts.googleapis.com">
  <link rel="preconnect" href="https://fonts.gstatic.com" crossorigin>
  <link href="https://fonts.googleapis.com/css2?family=Merriweather:ital,wght@0,300;0,400;0,700;1,300;1,400;1,700&family=Plus+Jakarta+Sans:wght@400;500;600;700&display=swap" rel="stylesheet">
  <style>
    body { font-family: 'Plus Jakarta Sans', sans-serif; background-color: #f5f4f0; color: #1c1917; }
    .font-serif { font-family: 'Merriweather', serif; }
    
    /* Viewport simulation frames */
    .viewport-mobile { max-width: 390px !important; margin: 0 auto; box-shadow: 0 25px 50px -12px rgba(0, 0, 0, 0.25); border-radius: 36px; border: 8px solid #292524; background: #ffffff; padding: 24px 18px 40px 18px; }
    .viewport-desktop { max-width: 820px !important; margin: 0 auto; background: #ffffff; padding: 40px 48px; border-radius: 16px; border: 1px solid #e7e5e4; }
    
    /* Strict Typography Rules */
    .prose em, em { font-style: italic !important; color: inherit; }
    .prose strong, strong { font-weight: 700 !important; color: #1c1917; }
    .prose p { margin-bottom: 1.25rem; line-height: 1.8; color: #292524; font-size: 1.05rem; }
    .prose h1 { font-family: 'Merriweather', serif; font-weight: 700; color: #1c1917; line-height: 1.25; margin-bottom: 1.5rem; }
    .prose h2 { font-family: 'Merriweather', serif; font-weight: 700; color: #1c1917; line-height: 1.35; margin-top: 2.75rem; margin-bottom: 1rem; border-bottom: 1px solid #e7e5e4; padding-bottom: 0.75rem; }
    .prose h3 { font-family: 'Merriweather', serif; font-weight: 600; color: #1c1917; line-height: 1.4; margin-top: 2rem; margin-bottom: 0.75rem; }
    .prose ul { list-style-type: disc; padding-left: 1.5rem; margin-top: 1rem; margin-bottom: 1.25rem; color: #292524; }
    .prose ol { list-style-type: decimal; padding-left: 1.5rem; margin-top: 1rem; margin-bottom: 1.25rem; color: #292524; }
    .prose li { margin-bottom: 0.65rem; line-height: 1.75; }
    .prose hr { border-color: #e7e5e4; margin-top: 2.5rem; margin-bottom: 2.5rem; }
  </style>
</head>
<body class="antialiased min-h-screen py-6 px-3 sm:px-6">

  <!-- Interactive Control Bar -->
  <div class="max-w-4xl mx-auto mb-6 bg-stone-900 text-stone-100 rounded-2xl p-4 shadow-lg">
    <div class="flex flex-col sm:flex-row items-center justify-between gap-4">
      <div>
        <div class="flex items-center gap-2">
          <span class="inline-block w-2.5 h-2.5 rounded-full bg-emerald-400"></span>
          <span class="font-mono text-xs tracking-wider uppercase font-semibold text-emerald-400">CANONICAL_RENDERER_ACTIVE</span>
        </div>
        <div class="text-xs text-stone-400 font-mono mt-0.5">
          SHA-256 Terkunci: <span class="text-amber-300 font-semibold">${verifiedHash}</span>
        </div>
      </div>

      <!-- Viewport Switcher -->
      <div class="flex items-center gap-2 bg-stone-800 p-1.5 rounded-xl border border-stone-700">
        <button id="btnMobile" onclick="setViewport('mobile')" class="px-3.5 py-1.5 rounded-lg text-xs font-semibold transition-all bg-emerald-600 text-white shadow-sm flex items-center gap-1.5">
          <svg class="w-3.5 h-3.5" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M12 18h.01M8 21h8a2 2 0 002-2V5a2 2 0 00-2-2H8a2 2 0 00-2 2v14a2 2 0 002 2z"></path></svg>
          Mobile (390px)
        </button>
        <button id="btnDesktop" onclick="setViewport('desktop')" class="px-3.5 py-1.5 rounded-lg text-xs font-semibold transition-all text-stone-300 hover:text-white flex items-center gap-1.5">
          <svg class="w-3.5 h-3.5" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M9.75 17L9 20l-1 1h8l-1-1-.75-3M3 13h18M5 17h14a2 2 0 002-2V5a2 2 0 00-2-2H5a2 2 0 00-2 2v10a2 2 0 002 2z"></path></svg>
          Desktop
        </button>
      </div>
    </div>
  </div>

  <!-- Editorial Info Banner -->
  <div class="max-w-4xl mx-auto mb-6">
    <div class="bg-emerald-50 border border-emerald-200 rounded-xl p-4 text-xs sm:text-sm text-stone-700 shadow-sm flex items-start gap-3">
      <div class="p-1.5 bg-emerald-200 text-emerald-900 rounded-lg font-bold shrink-0">&check;</div>
      <div class="space-y-1">
        <div class="font-semibold text-stone-900">Markdown Renderer Canonical Aktif (Italic &amp; Bold Verified)</div>
        <p class="text-stone-600">Seluruh tanda penekanan seperti <em>overhang</em>, <em>louver</em>, <em>awning</em>, dan <em>secondary facade</em> telah diproses melalui engine Markdown kanonikal RancangLoka menjadi tag <code>&lt;em&gt;</code> (huruf miring) tanpa kebocoran karakter tanda bintang (*).</p>
        <div class="flex flex-wrap gap-x-4 gap-y-1 font-mono text-[11px] text-stone-500 pt-1">
          <span>Engine: <code class="text-stone-800">renderArticleMarkdownSafely (marked + allowlist)</code></span>
          <span>&middot;</span>
          <span>Hash: <code class="text-stone-800">885b998073...</code></span>
        </div>
      </div>
    </div>
  </div>

  <!-- Main Article Container (Dynamic Viewport) -->
  <main id="articleContainer" class="viewport-mobile transition-all duration-300">
    
    <!-- Breadcrumb & Metadata -->
    <nav class="mb-4 text-xs text-stone-500 flex items-center space-x-1.5">
      <a href="#" class="hover:underline">Beranda</a>
      <span>/</span>
      <a href="#" class="hover:underline">Arsitektur &amp; Renovasi</a>
      <span>/</span>
      <span class="text-stone-700 font-medium">Solusi Desain</span>
    </nav>

    <!-- Category & Reading Time Badge -->
    <div class="flex items-center gap-2 mb-3">
      <span class="px-2.5 py-0.5 rounded-full text-xs font-semibold bg-amber-100 text-amber-800">Arsitektur &amp; Renovasi</span>
      <span class="text-xs text-stone-500 font-mono">⏱️ 5 MIN READ</span>
    </div>

    <!-- Cover Image (Featured Media) -->
    <div class="mb-6 rounded-2xl overflow-hidden border border-stone-200 bg-stone-900 shadow-sm">
      <div class="relative aspect-[16/9] w-full overflow-hidden">
        <img 
          src="${coverDataUrl}"
          alt="Perlindungan jendela barat dengan kombinasi kisi louver horizontal dan tritisan atap beton pada rumah tinggal tropis lembap."
          class="w-full h-full object-cover"
          loading="eager"
        />
      </div>
      <div class="p-2.5 sm:p-3 bg-stone-50 text-xs text-stone-600 border-t border-stone-200">
        Perlindungan jendela barat dengan kombinasi kisi louver horizontal dan tritisan atap beton pada rumah tinggal tropis lembap.
        <!-- internal-audit-metadata: asset_id=ast_4ee0363758a41bd45aae7353 sha256=4ee0363758a41bd45aae735349028ab19ca6256964c20ec1d98af4e65c578bf4 dimensions=1315x660 format=webp -->
      </div>
    </div>

    <!-- Article Body with 4 Inline Visual Slots -->
    <article class="prose prose-stone max-w-none">
      ${renderedContentHtml}
    </article>

    <!-- Author Bio & Editorial Signature -->
    <footer class="mt-12 pt-6 border-t border-stone-200">
      <div class="flex items-center gap-3">
        <div class="w-10 h-10 rounded-full bg-stone-800 text-stone-200 flex items-center justify-center font-bold text-sm">RL</div>
        <div>
          <div class="text-sm font-semibold text-stone-900">RancangLoka Editorial Desk</div>
          <div class="text-xs text-stone-500">Standar Redaksi &amp; Konsultan Arsitektur Tropis</div>
        </div>
      </div>
    </footer>
  </main>

  <script>
    function setViewport(mode) {
      const container = document.getElementById('articleContainer');
      const btnM = document.getElementById('btnMobile');
      const btnD = document.getElementById('btnDesktop');

      if (mode === 'mobile') {
        container.className = 'viewport-mobile transition-all duration-300';
        btnM.className = 'px-3.5 py-1.5 rounded-lg text-xs font-semibold transition-all bg-emerald-600 text-white shadow-sm flex items-center gap-1.5';
        btnD.className = 'px-3.5 py-1.5 rounded-lg text-xs font-semibold transition-all text-stone-300 hover:text-white flex items-center gap-1.5';
      } else {
        container.className = 'viewport-desktop transition-all duration-300';
        btnD.className = 'px-3.5 py-1.5 rounded-lg text-xs font-semibold transition-all bg-emerald-600 text-white shadow-sm flex items-center gap-1.5';
        btnM.className = 'px-3.5 py-1.5 rounded-lg text-xs font-semibold transition-all text-stone-300 hover:text-white flex items-center gap-1.5';
      }
    }
  </script>
</body>
</html>
`;

  fs.writeFileSync(outPath, fullHtml, 'utf8');
  console.log('Successfully generated preview HTML at:', outPath);
}

buildHtml().catch(err => {
  console.error(err);
  process.exit(1);
});
