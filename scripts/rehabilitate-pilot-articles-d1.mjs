import fs from 'node:fs';
import path from 'node:path';
import { DatabaseSync } from 'node:sqlite';
import { fileURLToPath } from 'node:url';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

const dir = '.wrangler/state/v3/d1/miniflare-D1DatabaseObject';
const f = fs.readdirSync(dir).find(x => x.endsWith('.sqlite'));
const db = new DatabaseSync(dir + '/' + f);

console.log('=============================================================');
console.log('  RancangLoka — Pilot Articles D1 Database Binding & Sync');
console.log('=============================================================');

// 1. ARTICLE 10000
const art10000Manifest = {
  manifest_version: '1.0.0',
  article_id: 10000,
  article_slug: 'menata-denah-rumah-lebar-5-6-meter-solusi-sirkulasi-bukaan-ruang-tengah-tidak-pengap',
  featured: {
    src: '/experimental-media/candidates/art10000_v2_cover_seedream-pro.jpg',
    alt: 'Foto ruang keluarga rumah 5 meter bergaya tropis modern menghadap ke inner court terbuka dengan cahaya alami melimpah dan pintu geser aluminium terbuka.',
    caption: 'Ruang tengah yang lapang pada denah rumah 5 meter: Bukaan inner court tanpa atap memasok cahaya alami merata dan mengalirkan hawa sejuk melintasi ruang keluarga.'
  },
  visual_items: [
    {
      visual_id: 'vis-10000-01-inner-court-detail',
      slot_key: 'inline_detail_close_up_1',
      media_type: 'photorealistic',
      priority: 'essential',
      placement: {
        target_heading_text: 'Solusi 1: Bagaimana inner court membantu rumah mendapat udara dan cahaya?',
        position: 'after_heading'
      },
      src: '/experimental-media/candidates/art10000_v2_inline_seedream-pro.jpg',
      alt_text: 'Detail arsitektural transisi lantai ruang makan turun 10 cm ke taman kerikil inner court 1,5x2 meter dengan bukaan langit dan pintu geser hitam.',
      caption: 'Detail transisi lantai taman dalam: Penurunan level 10 sentimeter dan hamparan kerikil menjaga tempias hujan tidak membasahi lantai interior ruang makan.'
    },
    {
      visual_id: 'vis-10000-02-stair-void-stack',
      slot_key: 'inline_concept_diagram_1',
      media_type: 'technical_diagram',
      priority: 'essential',
      placement: {
        target_heading_text: 'Solusi 2: Bagaimana void tangga bekerja sebagai cerobong udara?',
        position: 'after_heading'
      },
      src: '/experimental-media/candidate-10000-s2-potongan-void-stack-ventilation-svg.svg',
      alt_text: 'Diagram potongan vertikal rumah dua lantai memperlihatkan pergerakan udara hangat naik melewati rongga tangga menuju bukaan kisi-kisi ventilasi di dinding tertinggi.',
      caption: 'Prinsip efek cerobong (stack effect): Udara hangat plafon naik secara alami dan terbuang lewat jendela clerestory di atas tangga, menarik hawa sejuk dari lantai bawah.'
    }
  ]
};

// 2. ARTICLE 9999
const art9999Manifest = {
  manifest_version: '1.0.0',
  article_id: 9999,
  article_slug: '7-ide-menata-balkon-rumah-kecil-agar-nyaman',
  featured: {
    src: '/experimental-media/candidates/art9999_cover_seedream-pro.jpg',
    alt: 'Balkon kecil lantai dua bergaya tropis dengan satu kursi lipat ringkas dan pot tanaman hijau terawat rapi.',
    caption: 'Balkon kompak lantai dua: Penataan satu kursi lipat dan meja railing menjaga lantai tengah tetap lapang dan sirkulasi pintu leluasa.'
  },
  visual_items: [
    {
      visual_id: 'vis-9999-01-meja-gantung-railing',
      slot_key: 'inline_concept_diagram_1',
      media_type: 'detail_close_up',
      priority: 'essential',
      placement: {
        target_heading_text: '1. Mulai dari Mengukur dan Membersihkan Balkon',
        position: 'after_heading'
      },
      src: '/experimental-media/candidate-9999-s1-meja-gantung-railing-flux-v2.jpg',
      alt_text: 'Meja gantung lipat pada railing balkon sempit menghemat ruang sirkulasi.',
      caption: 'Meja gantung lipat pada railing: Solusi praktis meletakkan cangkir dan buku tanpa memakan luas lantai balkon.'
    },
    {
      visual_id: 'vis-9999-02-shading-dan-privasi',
      slot_key: 'inline_detail_close_up_1',
      media_type: 'detail_close_up',
      priority: 'essential',
      placement: {
        target_heading_text: '5. Gunakan Pencahayaan Hangat dan Penyekat Privasi',
        position: 'after_heading'
      },
      src: '/experimental-media/candidate-9999-s2-sudut-santai-tanaman-vertikal-flux.jpg',
      alt_text: 'Penyekat privasi kerei bambu gulung dan lentera LED di balkon apartemen tropis.',
      caption: 'Penyekat alami: Kerei bambu gulung menyaring silau sore dan menjaga privasi dari tetangga seberang.'
    }
  ]
};

// 3. ARTICLE 9992
const art9992Manifest = {
  manifest_version: '1.0.0',
  article_id: 9992,
  article_slug: 'panduan-desain-interior-japandi-ruang-minimalis',
  featured: {
    src: '/experimental-media/candidates/art9992_cover_seedream-pro.jpg',
    alt: 'Ruang tamu tenang bergaya Japandi memadukan sofa linen netral dan meja kopi kayu jati rendah bermandikan cahaya alami pagi.',
    caption: 'Harmoni estetika Japandi: Perpaduan sofa berprofil rendah, kayu jati muda berpori alami, dan palet netral yang hangat.'
  },
  visual_items: []
};

// Update Database
db.prepare(`UPDATE articles SET featured_image = ?, image_alt = ?, status = 'draft' WHERE id = 10000`)
  .run(art10000Manifest.featured.src, art10000Manifest.featured.alt);

db.prepare(`UPDATE articles SET featured_image = ?, image_alt = ?, status = 'draft' WHERE id = 9999`)
  .run(art9999Manifest.featured.src, art9999Manifest.featured.alt);

db.prepare(`UPDATE articles SET featured_image = ?, image_alt = ?, status = 'draft' WHERE id = 9992`)
  .run(art9992Manifest.featured.src, art9992Manifest.featured.alt);

// Save visual manifests
fs.writeFileSync('scripts/content-bootstrap/manifests/article-10000-visual-manifest.json', JSON.stringify(art10000Manifest, null, 2), 'utf8');
fs.writeFileSync('scripts/content-bootstrap/manifests/article-9999-visual-manifest.json', JSON.stringify(art9999Manifest, null, 2), 'utf8');
fs.writeFileSync('scripts/content-bootstrap/manifests/article-9992-visual-manifest.json', JSON.stringify(art9992Manifest, null, 2), 'utf8');

// Also save manifests into settings table for renderer
const manifests = [
  { key: `visual_manifest_10000`, data: art10000Manifest },
  { key: `visual_manifest_menata-denah-rumah-lebar-5-6-meter-solusi-sirkulasi-bukaan-ruang-tengah-tidak-pengap`, data: art10000Manifest },
  { key: `visual_manifest_9999`, data: art9999Manifest },
  { key: `visual_manifest_7-ide-menata-balkon-rumah-kecil-agar-nyaman`, data: art9999Manifest },
  { key: `visual_manifest_9992`, data: art9992Manifest },
  { key: `visual_manifest_panduan-desain-interior-japandi-ruang-minimalis`, data: art9992Manifest }
];

for (const m of manifests) {
  db.prepare(`INSERT INTO settings (key, value) VALUES (?, ?) ON CONFLICT(key) DO UPDATE SET value = excluded.value`)
    .run(m.key, JSON.stringify(m.data));
}

console.log('Successfully updated articles and visual manifests in D1 for 10000, 9999, and 9992!');
