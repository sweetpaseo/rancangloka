import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import crypto from 'node:crypto';
import { renderArticleMarkdownSafely } from '../src/lib/article/renderer.ts';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

const candidatePath = path.resolve(__dirname, 'content-bootstrap/article-4-rehab/article-4-editorial-candidate-v3.md');
const outPath = path.resolve(__dirname, 'content-bootstrap/article-4-rehab/article-4-owner-preview.html');
const manifestPath = path.resolve(__dirname, 'content-bootstrap/manifests/article-4-visual-manifest.json');

const markdown = fs.readFileSync(candidatePath, 'utf8');
const candidateHash = crypto.createHash('sha256').update(markdown).digest('hex');

if (candidateHash !== '849251221a986701da4cf681e3f8ff2d08b04833115c7f6a661f59699808e257') {
  throw new Error(`INVARIANT VIOLATION: Approved manuscript hash mismatch! Expected 849251..., got ${candidateHash}`);
}

// Render markdown using canonical RancangLoka renderer
let renderedContentHtml = await renderArticleMarkdownSafely(markdown);

// Read visual manifest
const manifest = JSON.parse(fs.readFileSync(manifestPath, 'utf8'));
const coverItem = manifest.visual_items.find(v => v.slot_key === 'featured' || v.role === 'featured');
const item1 = manifest.visual_items.find(v => v.slot_key === 'inline_material_comparison_1');
const item2 = manifest.visual_items.find(v => v.slot_key === 'inline_concept_diagram_1');

const coverPath = path.resolve('public/media/images', coverItem.filename);
const img1Path = path.resolve('public/media/images', item1.filename);
const img2Path = path.resolve('public/media/images', item2.filename);

const coverBase64 = `data:image/webp;base64,${fs.readFileSync(coverPath).toString('base64')}`;
const img1Base64 = `data:image/webp;base64,${fs.readFileSync(img1Path).toString('base64')}`;
const img2Base64 = `data:image/webp;base64,${fs.readFileSync(img2Path).toString('base64')}`;

// Featured Hero Cover HTML
const coverHtml = `
<figure class="my-6 rounded-2xl overflow-hidden border border-stone-200 bg-stone-900 shadow-md" data-media-slot="featured">
  <div class="relative aspect-[16/9] w-full overflow-hidden bg-stone-900">
    <img 
      src="${coverBase64}" 
      alt="${coverItem.alt_text}" 
      class="w-full h-full object-cover" 
      fetchpriority="high"
      loading="eager" 
    />
  </div>
  <figcaption class="p-3.5 text-xs text-stone-600 bg-stone-50 border-t border-stone-200 leading-relaxed">
    <strong class="text-stone-800">Foto Sampul:</strong> ${coverItem.caption}
  </figcaption>
</figure>
`;

// Insert visual slot 1: Material Comparison
const slot1Html = `
<figure class="my-8 rounded-2xl overflow-hidden border border-stone-200 bg-stone-50 shadow-sm" data-media-slot="inline_material_comparison_1">
  <div class="relative aspect-[16/9] w-full overflow-hidden bg-stone-900">
    <img 
      src="${img1Base64}" 
      alt="${item1.alt_text}" 
      class="w-full h-full object-cover" 
      loading="lazy" 
    />
  </div>
  <figcaption class="p-3.5 text-xs text-stone-600 bg-stone-50 border-t border-stone-200 leading-relaxed">
    ${item1.caption}
  </figcaption>
</figure>
`;

// Insert visual slot 2: Thermal Concept
const slot2Html = `
<figure class="my-8 rounded-2xl overflow-hidden border border-stone-200 bg-stone-50 shadow-sm" data-media-slot="inline_concept_diagram_1">
  <div class="relative aspect-[16/9] w-full overflow-hidden bg-stone-100">
    <img 
      src="${img2Base64}" 
      alt="${item2.alt_text}" 
      class="w-full h-full object-cover" 
      loading="lazy" 
    />
  </div>
  <figcaption class="p-3.5 text-xs text-stone-600 bg-stone-50 border-t border-stone-200 leading-relaxed">
    ${item2.caption}
  </figcaption>
</figure>
`;

// Inject Featured Cover right after H1
const h1Close = renderedContentHtml.indexOf('</h1>');
if (h1Close !== -1) {
  renderedContentHtml = 
    renderedContentHtml.substring(0, h1Close + 5) + 
    coverHtml + 
    renderedContentHtml.substring(h1Close + 5);
}

// Inject slot 1 after anchor phrase
const anchorPhrase = 'Perbedaan bentuk fisik ini—kepingan modular yang bertumpuk versus lembaran panjang menerus';
if (renderedContentHtml.includes(anchorPhrase)) {
  const pClose = renderedContentHtml.indexOf('</p>', renderedContentHtml.indexOf(anchorPhrase));
  if (pClose !== -1) {
    renderedContentHtml = 
      renderedContentHtml.substring(0, pClose + 4) + 
      slot1Html + 
      renderedContentHtml.substring(pClose + 4);
  }
}

// Inject slot 2 after heading 2
const targetH2 = 'Kinerja Termal: Sifat Bahan vs Kenyamanan Nyata di Rumah';
if (renderedContentHtml.includes(targetH2)) {
  const h2Close = renderedContentHtml.indexOf('</h2>', renderedContentHtml.indexOf(targetH2));
  if (h2Close !== -1) {
    renderedContentHtml = 
      renderedContentHtml.substring(0, h2Close + 5) + 
      slot2Html + 
      renderedContentHtml.substring(h2Close + 5);
  }
}

const previewHtml = `<!DOCTYPE html>
<html lang="id">
<head>
  <meta charset="UTF-8">
  <meta name="viewport" content="width=device-width, initial-scale=1.0">
  <title>[PREVIEW COVER &amp; VISUAL] Atap Metal vs Genteng Beton: Mana yang Cocok untuk Rumah Tropis? | RancangLoka</title>
  
  <script src="https://cdn.tailwindcss.com"></script>
  <link rel="preconnect" href="https://fonts.googleapis.com">
  <link rel="preconnect" href="https://fonts.gstatic.com" crossorigin>
  <link href="https://fonts.googleapis.com/css2?family=Merriweather:ital,wght@0,300;0,400;0,700;1,300;1,400&family=Outfit:wght@400;500;600;700&display=swap" rel="stylesheet">
  
  <style>
    body { font-family: 'Outfit', sans-serif; background-color: #f5f5f4; color: #1c1917; }
    .font-serif { font-family: 'Merriweather', serif; }
    
    /* Viewport simulation frames */
    .viewport-mobile { max-width: 420px !important; margin: 0 auto; box-shadow: 0 25px 50px -12px rgba(0, 0, 0, 0.25); border-radius: 36px; border: 8px solid #292524; background: #ffffff; padding: 24px 18px 40px 18px; }
    .viewport-tablet { max-width: 768px !important; margin: 0 auto; box-shadow: 0 20px 40px -10px rgba(0, 0, 0, 0.2); border-radius: 24px; border: 6px solid #44403c; background: #ffffff; padding: 32px 36px; }
    .viewport-desktop { max-width: 880px !important; margin: 0 auto; background: #ffffff; padding: 40px 48px; border-radius: 16px; border: 1px solid #e7e5e4; box-shadow: 0 4px 6px -1px rgba(0, 0, 0, 0.05); }
    
    /* Typography & Prose Styling */
    .prose em, em { font-style: italic !important; color: inherit; }
    .prose strong, strong { font-weight: 700 !important; color: #1c1917; }
    .prose p { margin-bottom: 1.25rem; line-height: 1.8; color: #292524; font-size: 1.05rem; }
    .prose h1 { font-family: 'Merriweather', serif; font-weight: 700; color: #1c1917; line-height: 1.25; margin-bottom: 1.25rem; font-size: 1.85rem; }
    .prose h2 { font-family: 'Merriweather', serif; font-weight: 700; color: #1c1917; line-height: 1.35; margin-top: 2.75rem; margin-bottom: 1rem; border-bottom: 1px solid #e7e5e4; padding-bottom: 0.75rem; font-size: 1.4rem; }
    .prose h3 { font-family: 'Merriweather', serif; font-weight: 600; color: #1c1917; line-height: 1.4; margin-top: 2rem; margin-bottom: 0.75rem; font-size: 1.15rem; }
    .prose ul { list-style-type: disc; padding-left: 1.5rem; margin-top: 1rem; margin-bottom: 1.25rem; color: #292524; }
    .prose ol { list-style-type: decimal; padding-left: 1.5rem; margin-top: 1rem; margin-bottom: 1.25rem; color: #292524; }
    .prose li { margin-bottom: 0.65rem; line-height: 1.75; }
    .prose hr { border-color: #e7e5e4; margin-top: 2.5rem; margin-bottom: 2.5rem; }
    .prose blockquote { border-left: 4px solid #f59e0b; padding-left: 1rem; font-style: italic; color: #78350f; background: #fffbeb; padding-top: 0.75rem; padding-bottom: 0.75rem; border-radius: 0 0.5rem 0.5rem 0; margin-bottom: 1.5rem; }
    
    /* Table Styling */
    .prose table { width: 100%; border-collapse: collapse; margin-top: 1.5rem; margin-bottom: 1.5rem; font-size: 0.875rem; }
    .prose th { background-color: #f5f5f4; border: 1px solid #e7e5e4; padding: 0.75rem; font-weight: 700; text-align: left; }
    .prose td { border: 1px solid #e7e5e4; padding: 0.75rem; vertical-align: top; }
  </style>
</head>
<body class="antialiased min-h-screen py-6 px-3 sm:px-6">

  <!-- Interactive Control Bar -->
  <div class="max-w-4xl mx-auto mb-6 bg-stone-900 text-stone-100 rounded-2xl p-4 shadow-lg">
    <div class="flex flex-col sm:flex-row items-center justify-between gap-4">
      <div>
        <div class="flex items-center gap-2">
          <span class="inline-block w-2.5 h-2.5 rounded-full bg-emerald-400"></span>
          <span class="font-mono text-xs tracking-wider uppercase font-semibold text-emerald-400">ARTICLE 4 — DEDICATED COVER &amp; VISUALS READY</span>
        </div>
        <div class="text-xs text-stone-400 font-mono mt-0.5">
          SHA-256 Terkunci: <span class="text-amber-300 font-semibold">${candidateHash}</span>
        </div>
      </div>

      <!-- Viewport Switcher -->
      <div class="flex items-center gap-2 bg-stone-800 p-1.5 rounded-xl border border-stone-700">
        <button id="btnMobile" onclick="setViewport('mobile')" class="px-3 py-1.5 rounded-lg text-xs font-semibold transition-all bg-emerald-600 text-white shadow-sm flex items-center gap-1.5">
          <svg class="w-3.5 h-3.5" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M12 18h.01M8 21h8a2 2 0 002-2V5a2 2 0 00-2-2H8a2 2 0 00-2 2v14a2 2 0 002 2z"></path></svg>
          Mobile (420px)
        </button>
        <button id="btnTablet" onclick="setViewport('tablet')" class="px-3 py-1.5 rounded-lg text-xs font-semibold transition-all text-stone-300 hover:text-white flex items-center gap-1.5">
          <svg class="w-3.5 h-3.5" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M12 18h.01M7 21h10a2 2 0 002-2V5a2 2 0 00-2-2H7a2 2 0 00-2 2v14a2 2 0 002 2z"></path></svg>
          Tablet (768px)
        </button>
        <button id="btnDesktop" onclick="setViewport('desktop')" class="px-3 py-1.5 rounded-lg text-xs font-semibold transition-all text-stone-300 hover:text-white flex items-center gap-1.5">
          <svg class="w-3.5 h-3.5" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M9.75 17L9 20l-1 1h8l-1-1-.75-3M3 13h18M5 17h14a2 2 0 002-2V5a2 2 0 00-2-2H5a2 2 0 00-2 2v10a2 2 0 002 2z"></path></svg>
          Desktop
        </button>
      </div>
    </div>
  </div>

  <!-- Editorial & Visual Info Banner -->
  <div class="max-w-4xl mx-auto mb-6">
    <div class="bg-emerald-50 border border-emerald-200 rounded-xl p-4 text-xs sm:text-sm text-stone-700 shadow-sm flex items-start gap-3">
      <div class="p-1.5 bg-emerald-200 text-emerald-900 rounded-lg font-bold shrink-0">📸</div>
      <div class="space-y-1">
        <div class="font-semibold text-stone-900">Cover Khusus Baru &amp; Dua Gambar Inline Siap Ditinjau Pemilik</div>
        <p class="text-stone-600">Naskah editorial V3 (SHA-256: <code>849251...</code>) dan 2 gambar inline berstatus <strong>LOCKED &amp; APPROVED</strong>. Satu cover khusus baru (Fasad Rumah Tropis Kontemporer dengan Dua Sistem Atap) telah diproduksi dan disematkan sebagai hero cover.</p>
        <div class="flex flex-wrap gap-x-4 gap-y-1 font-mono text-[11px] text-stone-500 pt-1">
          <span>Cover: <code class="text-emerald-800 font-semibold">${coverItem.filename.substring(0, 16)}...webp</code> (1200x675)</span>
          <span>&middot;</span>
          <span>Inline 1: <code class="text-stone-800">${item1.filename.substring(0, 16)}...webp</code> (1200x675)</span>
          <span>&middot;</span>
          <span>Inline 2: <code class="text-stone-800">${item2.filename.substring(0, 16)}...webp</code> (1200x675)</span>
        </div>
      </div>
    </div>
  </div>

  <!-- SEO & SERP Preview Card -->
  <div class="max-w-4xl mx-auto mb-6 bg-white border border-stone-200 rounded-2xl p-5 shadow-sm">
    <div class="flex items-center justify-between border-b border-stone-100 pb-3 mb-3">
      <div class="flex items-center gap-2">
        <span class="text-base">🔍</span>
        <span class="font-bold text-xs uppercase tracking-wider text-stone-700">Google SERP &amp; SEO Meta Preview</span>
      </div>
      <span class="text-[11px] font-mono text-emerald-700 bg-emerald-50 px-2 py-0.5 rounded-full font-medium">Canonical Ready</span>
    </div>
    
    <!-- Google SERP Snippet Box -->
    <div class="p-3.5 bg-stone-50 border border-stone-200 rounded-xl mb-3 flex flex-col sm:flex-row items-start gap-4">
      <div class="flex-1">
        <div class="flex items-center gap-2 mb-1">
          <div class="w-4 h-4 rounded-full bg-amber-600 text-[10px] text-white flex items-center justify-center font-bold">R</div>
          <div class="text-xs text-stone-600 font-sans">
            <span>rancangloka.com</span> &rsaquo; <span>arsitektur-renovasi</span>
          </div>
        </div>
        <div class="text-blue-700 hover:underline font-medium text-base leading-snug cursor-pointer">
          Atap Metal vs Genteng Beton: Mana yang Cocok untuk Rumah Tropis? | RancangLoka
        </div>
        <div class="text-xs text-stone-600 mt-1 leading-relaxed">
          Panduan praktis memilih atap metal atau genteng beton untuk rumah tropis: perbandingan bentuk fisik, beban struktur SNI 1727, kinerja termal, kemiringan atap, dan kenyamanan istirahat saat hujan lebat.
        </div>
      </div>
      <!-- SERP Thumbnail Preview -->
      <div class="w-24 h-16 sm:w-28 sm:h-20 rounded-lg overflow-hidden border border-stone-200 shrink-0 bg-stone-900">
        <img src="${coverBase64}" alt="Thumbnail preview" class="w-full h-full object-cover" />
      </div>
    </div>

    <!-- Metadata Attributes Grid -->
    <div class="grid grid-cols-2 sm:grid-cols-4 gap-3 text-xs pt-1">
      <div>
        <span class="text-stone-400 block text-[10px] uppercase font-mono">Slug</span>
        <span class="font-mono text-stone-800 text-[11px]">perbedaan-atap-metal-dan-genteng-beton-untuk-rumah-tropis</span>
      </div>
      <div>
        <span class="text-stone-400 block text-[10px] uppercase font-mono">Kategori</span>
        <span class="font-semibold text-stone-800">Arsitektur &amp; Renovasi (ID 3)</span>
      </div>
      <div>
        <span class="text-stone-400 block text-[10px] uppercase font-mono">Penulis</span>
        <span class="font-semibold text-stone-800">RancangLoka Editorial Desk</span>
      </div>
      <div>
        <span class="text-stone-400 block text-[10px] uppercase font-mono">Waktu Baca</span>
        <span class="font-semibold text-stone-800">⏱️ 6 Menit (~2.400 kata)</span>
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
      <span class="text-stone-700 font-medium">Material &amp; Spesifikasi Atap</span>
    </nav>

    <!-- Category & Reading Time Badge -->
    <div class="flex items-center gap-2 mb-3">
      <span class="px-2.5 py-0.5 rounded-full text-xs font-semibold bg-amber-100 text-amber-800">Arsitektur &amp; Renovasi</span>
      <span class="text-xs text-stone-500 font-mono">⏱️ 6 MIN READ</span>
    </div>

    <!-- Article Body with Dedicated Cover and 2 Inline WebP Images -->
    <article class="prose prose-stone max-w-none">
      ${renderedContentHtml}
    </article>

    <!-- Author Bio Box -->
    <div class="mt-12 pt-6 border-t border-stone-200 flex items-center gap-4">
      <div class="w-12 h-12 rounded-full bg-stone-900 text-amber-400 font-bold flex items-center justify-center text-lg shadow-sm">RL</div>
      <div>
        <div class="font-bold text-sm text-stone-900">RancangLoka Editorial Desk</div>
        <div class="text-xs text-stone-500">Dewan Redaksi Spasial &amp; Spesifikasi Bangunan</div>
      </div>
    </div>

  </main>

  <script>
    function setViewport(mode) {
      const container = document.getElementById('articleContainer');
      const btnMobile = document.getElementById('btnMobile');
      const btnTablet = document.getElementById('btnTablet');
      const btnDesktop = document.getElementById('btnDesktop');
      
      const activeClass = 'px-3 py-1.5 rounded-lg text-xs font-semibold transition-all bg-emerald-600 text-white shadow-sm flex items-center gap-1.5';
      const inactiveClass = 'px-3 py-1.5 rounded-lg text-xs font-semibold transition-all text-stone-300 hover:text-white flex items-center gap-1.5';

      btnMobile.className = inactiveClass;
      btnTablet.className = inactiveClass;
      btnDesktop.className = inactiveClass;

      if (mode === 'mobile') {
        container.className = 'viewport-mobile transition-all duration-300';
        btnMobile.className = activeClass;
      } else if (mode === 'tablet') {
        container.className = 'viewport-tablet transition-all duration-300';
        btnTablet.className = activeClass;
      } else {
        container.className = 'viewport-desktop transition-all duration-300';
        btnDesktop.className = activeClass;
      }
    }
  </script>
</body>
</html>
`;

fs.writeFileSync(outPath, previewHtml, 'utf8');
console.log(`✅ Standalone Owner Preview with DEDICATED COVER and 2 Inline Images generated successfully at:`);
console.log(`   ${outPath}`);
console.log(`   Cover:    ${coverItem.filename}`);
console.log(`   Inline 1: ${item1.filename}`);
console.log(`   Inline 2: ${item2.filename}`);
