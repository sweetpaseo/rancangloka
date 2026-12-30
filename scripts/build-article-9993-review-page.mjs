import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { marked } from 'marked';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

const mdPath = path.resolve(__dirname, '../scripts/content-bootstrap/batch-1-import-ready/article-01-dinding-rembes.md');
const mdRaw = fs.readFileSync(mdPath, 'utf8');

// Parse frontmatter
const fmMatch = mdRaw.match(/^---\r?\n([\s\S]+?)\r?\n---\r?\n([\s\S]+)$/);
if (!fmMatch) {
  console.error('Invalid frontmatter in article-01-dinding-rembes.md');
  process.exit(1);
}

const bodyMd = fmMatch[2];

// Insert Inline Image at Section 2 (Membedakan Tiga Karakteristik Kerusakan Dinding)
const inlineAnchor = '### C. Kapilaritas Air Tanah (*Rising Damp*)';
const inlineHtmlSnippet = `
<div class="my-8 rounded-2xl overflow-hidden border border-stone-200 dark:border-stone-800 bg-stone-50 dark:bg-stone-900 shadow-sm">
  <div class="aspect-[16/9] w-full bg-stone-950 flex items-center justify-center overflow-hidden relative">
    <img src="candidates/art9993_inline_seedream-pro.jpg" onerror="this.src='/experimental-media/candidates/art9993_inline_seedream-pro.jpg'" alt="Detail Karakteristik Kapilaritas Air Tanah (Rising Damp)" class="w-full h-full object-cover" />
    <span class="absolute top-3 right-3 bg-emerald-700 text-white font-bold text-xs px-3 py-1 rounded shadow">RECOMMENDED FOR OWNER (96/100)</span>
  </div>
  <div class="p-4 sm:p-5 text-sm text-stone-700 dark:text-stone-300">
    <div class="font-bold text-stone-900 dark:text-stone-100 mb-1">Gambar 1 — Detail Teknis Zona Bawah: Karakteristik Garis Pasang Surut Kapilaritas Air Tanah (*Rising Damp*)</div>
    <div class="text-xs text-stone-500 dark:text-stone-400 mb-3">Model: Seedream 5.0 Pro ($0.0675) | Dimensi: 1312 &times; 672 | SHA256: <code>b2314a2eb...</code></div>
    <p class="text-xs leading-relaxed text-stone-600 dark:text-stone-300">
      Perhatikan batas horizontal kelembapan yang seragam 30–50 cm di atas plin keramik. Di batas penguapan ini terjadi penumpukan kristal garam putih (<em>efflorescence</em>) yang mendorong lapisan film cat hingga rapuh terkelupas. Gejala ini menuntut pemotongan jalur kapiler melalui trasram kedap air di atas sloof, bukan sekadar plamir ulang.
    </p>
  </div>
</div>
`;

let modifiedMd = bodyMd;
if (modifiedMd.includes(inlineAnchor)) {
  modifiedMd = modifiedMd.replace(inlineAnchor, inlineHtmlSnippet + '\n\n' + inlineAnchor);
} else {
  modifiedMd = modifiedMd + '\n\n' + inlineHtmlSnippet;
}

const renderedHtml = marked.parse(modifiedMd);

const fullHtml = `<!DOCTYPE html>
<html lang="id">
<head>
  <meta charset="UTF-8">
  <meta name="viewport" content="width=device-width, initial-scale=1.0">
  <title>Review Editorial — Dinding Rembes & Cat Menggelembung (Artikel #9993) | RancangLoka</title>
  <link rel="preconnect" href="https://fonts.googleapis.com">
  <link rel="preconnect" href="https://fonts.gstatic.com" crossorigin>
  <link href="https://fonts.googleapis.com/css2?family=Merriweather:ital,wght@0,300;0,400;0,700;1,300;1,400&family=Plus+Jakarta+Sans:wght@400;500;600;700;800&family=JetBrains+Mono:wght@400;500;600&display=swap" rel="stylesheet">
  <style>
    :root {
      --bg: #FAFAF8;
      --card-bg: #FFFFFF;
      --border: #E5E5E0;
      --text: #1C1C1A;
      --muted: #5C5C56;
      --accent: #15803D;
      --font-sans: 'Plus Jakarta Sans', system-ui, -apple-system, sans-serif;
      --font-serif: 'Merriweather', Georgia, serif;
      --font-mono: 'JetBrains Mono', monospace;
    }
    * { box-sizing: border-box; margin: 0; padding: 0; }
    body {
      background-color: var(--bg);
      color: var(--text);
      font-family: var(--font-sans);
      line-height: 1.7;
      padding: 30px 16px;
    }
    .container { max-width: 860px; margin: 0 auto; }
    
    /* Top Banner */
    .pilot-banner {
      background: #FFFFFF;
      border: 1px solid var(--border);
      border-radius: 12px;
      padding: 18px 22px;
      margin-bottom: 30px;
      box-shadow: 0 1px 4px rgba(0,0,0,0.04);
    }
    .badge {
      display: inline-block;
      padding: 4px 10px;
      border-radius: 4px;
      font-size: 11px;
      font-weight: 800;
      letter-spacing: 0.5px;
      text-transform: uppercase;
    }
    .badge-draft { background: #FFF3E0; color: #E65100; }
    .badge-pilot { background: #E0F2FE; color: #0284C7; }
    .badge-pass { background: #E8F5E9; color: #15803D; }
    .badge-spend { background: #EDE9FE; color: #6D28D9; }

    /* Article Header */
    .article-header { margin-bottom: 24px; }
    .article-title {
      font-size: 32px;
      font-weight: 800;
      line-height: 1.25;
      color: #111111;
      margin-bottom: 12px;
    }
    .article-meta {
      font-size: 13px;
      color: var(--muted);
      display: flex;
      gap: 16px;
      flex-wrap: wrap;
      margin-bottom: 20px;
    }

    /* Cover Card */
    .cover-card {
      background: var(--card-bg);
      border: 1px solid var(--border);
      border-radius: 12px;
      overflow: hidden;
      margin-bottom: 32px;
      box-shadow: 0 2px 8px rgba(0,0,0,0.04);
    }
    .cover-preview {
      width: 100%;
      aspect-ratio: 16 / 9;
      background: #111111;
      position: relative;
      overflow: hidden;
    }
    .cover-img {
      width: 100%;
      height: 100%;
      object-fit: cover;
      display: block;
    }
    .cover-body {
      padding: 16px 20px;
    }

    /* Typography inside article */
    .prose {
      font-family: var(--font-serif);
      font-size: 17px;
      line-height: 1.85;
      color: #262624;
    }
    .prose p { margin-bottom: 1.5em; }
    .prose h1, .prose h2, .prose h3 {
      font-family: var(--font-sans);
      font-weight: 800;
      color: #111111;
      margin-top: 1.8em;
      margin-bottom: 0.6em;
      line-height: 1.3;
    }
    .prose h2 { font-size: 24px; border-bottom: 1px solid var(--border); padding-bottom: 6px; }
    .prose h3 { font-size: 19px; }
    .prose ul, .prose ol { margin-left: 24px; margin-bottom: 1.5em; }
    .prose li { margin-bottom: 0.5em; }
    .prose strong { color: #111111; font-weight: 700; }
    .prose em { font-style: italic; }
    .prose blockquote {
      border-left: 4px solid var(--accent);
      padding-left: 18px;
      font-style: italic;
      color: #444;
      margin-bottom: 1.5em;
    }
    .prose code {
      font-family: var(--font-mono);
      font-size: 13px;
      background: #EFEFE9;
      padding: 2px 6px;
      border-radius: 4px;
    }

    /* Scorecard Table */
    .qa-box {
      background: #FAFAF7;
      border: 1px solid var(--border);
      border-radius: 8px;
      padding: 14px 18px;
      margin: 16px 0;
      font-family: var(--font-sans);
      font-size: 13px;
    }
    .qa-grid {
      display: grid;
      grid-template-columns: repeat(auto-fit, minmax(170px, 1fr));
      gap: 12px;
      margin-top: 10px;
    }
    .qa-card {
      background: #FFF;
      border: 1px solid #E5E5DF;
      border-radius: 6px;
      padding: 10px 12px;
    }
    .qa-title { font-weight: 700; font-size: 11px; text-transform: uppercase; color: var(--muted); }
    .qa-val { font-size: 14px; font-weight: 800; color: #111; margin-top: 2px; }

    /* Production Action Box */
    .action-box {
      background: #F0FDF4;
      border: 2px solid #86EFAC;
      border-radius: 12px;
      padding: 24px;
      margin-top: 40px;
      font-family: var(--font-sans);
    }
  </style>
</head>
<body>
  <div class="container">
    <!-- Top Status Banner -->
    <div class="pilot-banner">
      <div style="display:flex; align-items:center; justify-content:space-between; flex-wrap:wrap; gap:10px; margin-bottom:12px;">
        <div style="display:flex; align-items:center; gap:8px;">
          <span class="badge badge-draft">STATUS: DRAFT</span>
          <span class="badge badge-pilot">PILOT: ARTICLE #9993</span>
          <span class="badge badge-pass">MODEL: SEEDREAM 5.0 PRO ($0.0675)</span>
          <span class="badge badge-spend">SPEND: $0.1350 / CAP $0.30</span>
        </div>
        <div>
          <a href="/experimental-media/fal-visual-benchmark.html" style="font-size:12px; color:#0284C7; text-decoration:none; font-weight:700;">← Kembali ke Kalibrasi #10000</a>
        </div>
      </div>
      <div style="font-size:13px; color:var(--muted);">
        <strong>Pipeline:</strong> Nadia (Visual Storyboard) &rarr; Irwan (Building Pathology Bounds) &rarr; Budi (Seedream Pro Prompting) &rarr; Rina & Budi (AI Vision Quality Gate) &rarr; JEV (Cost Supervision).
      </div>
    </div>

    <!-- Article Header -->
    <header class="article-header">
      <h1 class="article-title">Dinding Rembes dan Cat Menggelembung: Cara Membedakan Masalah Talang, Plesteran, dan Kelembapan Tanah</h1>
      <div class="article-meta">
        <span>📁 Kategori: <strong>Sistem & Konstruksi Rumah</strong></span>
        <span>✍️ Penulis: <strong>Tim Riset Materialitas RancangLoka</strong></span>
        <span>⏱️ Waktu Baca: <strong>12 Menit</strong></span>
        <span>🔑 Hash: <code>46d9bc42...</code></span>
      </div>
    </header>

    <!-- Cover Image Hero Card -->
    <div class="cover-card">
      <div class="cover-preview">
        <img class="cover-img" src="candidates/art9993_cover_seedream-pro.jpg" onerror="this.src='/experimental-media/candidates/art9993_cover_seedream-pro.jpg'" alt="Cover Hero: Dinding Rembes dan Cat Menggelembung di Ruang Tamu Tropis">
        <span style="position:absolute; top:12px; right:12px; background:#15803D; color:#FFF; font-weight:800; font-size:12px; padding:4px 10px; border-radius:4px; box-shadow:0 2px 4px rgba(0,0,0,0.2);">
          ✓ RECOMMENDED FOR OWNER (95/100)
        </span>
      </div>
      <div class="cover-body">
        <div style="font-weight:700; font-size:14px; margin-bottom:4px;">Cover Hero — Visual Masalah Dinding Interior Ruang Tamu Tropis</div>
        <div style="font-size:12px; color:var(--muted); margin-bottom:10px;">
          Model: Seedream 5.0 Pro | Biaya: $0.0675 | Dimensi: 1312 &times; 672 | Latensi: 26.57s | SHA256: <code>1d4cfafa13...</code>
        </div>
        <p style="font-size:13px; color:#444; line-height:1.6;">
          <strong>Brief Visual Nadia:</strong> Menampilkan ruang keluarga rumah tinggal Indonesia yang rapi dan terawat, namun dinding interiornya mengalami pelepuhan cat (<em>blistering</em>) halus akibat uap lembap. Mengkomunikasikan bahwa cat rusak bukan sekadar masalah kosmetik atau rumah kotor, melainkan gejala intrusi air yang memerlukan penelusuran sumber.
        </p>

        <!-- AI Quality Gate Scorecard -->
        <div class="qa-box">
          <div style="font-weight:700; color:#111; margin-bottom:4px;">Evaluasi AI Vision Quality Gate V2.2:</div>
          <div class="qa-grid">
            <div class="qa-card">
              <div class="qa-title">Nadia (Editorial Fit)</div>
              <div class="qa-val" style="color:#15803D;">PASS (95/100)</div>
              <div style="font-size:11px; color:#666;">Konteks domestik relevan</div>
            </div>
            <div class="qa-card">
              <div class="qa-title">Irwan (Konstruksi)</div>
              <div class="qa-val" style="color:#15803D;">PASS (Plausible)</div>
              <div style="font-size:11px; color:#666;">Kerusakan fisik realistis</div>
            </div>
            <div class="qa-card">
              <div class="qa-title">Budi (Fotorealisme)</div>
              <div class="qa-val" style="color:#15803D;">PASS (96/100)</div>
              <div style="font-size:11px; color:#666;">Natural lighting, zero CGI</div>
            </div>
            <div class="qa-card">
              <div class="qa-title">JEV (Cost / Quality)</div>
              <div class="qa-val" style="color:#15803D;">EXCELLENT</div>
              <div style="font-size:11px; color:#666;">$0.0675 / target $0.30</div>
            </div>
          </div>
        </div>
      </div>
    </div>

    <!-- Article Body with Inline Image -->
    <article class="prose">
      ${renderedHtml}
    </article>

    <!-- Production Review / Next Action Box for Owner -->
    <div class="action-box">
      <h3 style="font-size:18px; font-weight:800; color:#14532D; margin-bottom:8px;">
        🎯 Status Produksi & Tindakan Owner RancangLoka
      </h3>
      <p style="font-size:14px; color:#166534; line-height:1.6; margin-bottom:14px;">
        Pilot visual untuk <strong>Artikel #9993</strong> telah berhasil di-generate dan lulus pengujian AI Vision Reviewer tanpa error:
      </p>
      <ul style="font-size:13px; color:#166534; margin-left:20px; margin-bottom:16px;">
        <li><strong>Cover Hero:</strong> <code>candidates/art9993_cover_seedream-pro.jpg</code> ($0.0675, Skor 95/100).</li>
        <li><strong>Inline Rising Damp:</strong> <code>candidates/art9993_inline_seedream-pro.jpg</code> ($0.0675, Skor 96/100).</li>
        <li><strong>Total Tambahan Saldo Terpakai:</strong> <strong>US$0.1350</strong> (sisa saldo akun fal.ai: ~<strong>US$8.8615</strong>).</li>
      </ul>
      <div style="background:#FFFFFF; border:1px solid #BBF7D0; border-radius:8px; padding:14px 18px;">
        <div style="font-weight:700; font-size:13px; color:#14532D; margin-bottom:6px;">Langkah Owner Berikutnya:</div>
        <ol style="font-size:13px; color:#333; margin-left:20px; line-height:1.6;">
          <li>Review estetika dan kejelasan visual pada halaman ini ([http://localhost:4321/experimental-media/article-9993-editorial-review.html](http://localhost:4321/experimental-media/article-9993-editorial-review.html)).</li>
          <li>Untuk Artikel #10000 sebelumnya, Owner dapat menyelesaikan review produksi dan pengikatan media melalui panel CMS resmi di [http://localhost:4321/admin/preview/menata-denah-rumah-lebar-5-6-meter-solusi-sirkulasi-bukaan-ruang-tengah-tidak-pengap](http://localhost:4321/admin/preview/menata-denah-rumah-lebar-5-6-meter-solusi-sirkulasi-bukaan-ruang-tengah-tidak-pengap) atau [http://localhost:4321/admin/posts](http://localhost:4321/admin/posts).</li>
        </ol>
      </div>
    </div>
  </div>
</body>
</html>
`;

const reviewPagePath = path.resolve(__dirname, '../public/experimental-media/article-9993-editorial-review.html');
fs.writeFileSync(reviewPagePath, fullHtml, 'utf8');
console.log(`Review page generated successfully at: ${reviewPagePath}`);
