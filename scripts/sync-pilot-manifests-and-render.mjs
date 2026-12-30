import fs from 'node:fs';
import path from 'node:path';
import { DatabaseSync } from 'node:sqlite';

const dir = '.wrangler/state/v3/d1/miniflare-D1DatabaseObject';
const f = fs.readdirSync(dir).find(x => x.endsWith('.sqlite'));
const db = new DatabaseSync(dir + '/' + f);

console.log('=============================================================');
console.log('  RancangLoka — Harmonizing Pilot Visual Manifests & D1 DB');
console.log('=============================================================');

// 1. ARTICLE 10000 MANIFEST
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
        target_heading_text: 'Inner court: ukuran awal bukan jaminan kinerja',
        position: 'after_heading'
      },
      src: '/experimental-media/candidates/art10000_v2_inline_seedream-pro.jpg',
      storage_key: '/experimental-media/candidates/art10000_v2_inline_seedream-pro.jpg',
      alt_text: 'Detail arsitektural transisi lantai ruang makan turun 10 cm ke taman kerikil inner court 1,5x2 meter dengan bukaan langit dan pintu geser hitam.',
      caption: 'Detail transisi lantai taman dalam: Penurunan level 10 sentimeter dan hamparan kerikil menjaga tempias hujan tidak membasahi lantai interior ruang makan.',
      review_status: 'APPROVED_TECHNICAL_TRUTH',
      editorial_approval: 'APPROVED_FOR_INLINE_PUBLICATION'
    },
    {
      visual_id: 'vis-10000-02-stair-void-stack',
      slot_key: 'inline_concept_diagram_1',
      media_type: 'technical_diagram',
      priority: 'essential',
      placement: {
        target_heading_text: 'Stack effect membantu membuang panas plafon',
        position: 'after_heading'
      },
      src: '/experimental-media/candidate-10000-s2-potongan-void-stack-ventilation-svg.svg',
      storage_key: '/experimental-media/candidate-10000-s2-potongan-void-stack-ventilation-svg.svg',
      alt_text: 'Diagram potongan vertikal rumah dua lantai memperlihatkan pergerakan udara hangat naik melewati rongga tangga menuju bukaan kisi-kisi ventilasi di dinding tertinggi.',
      caption: 'Prinsip efek cerobong (stack effect): Udara hangat plafon naik secara alami dan terbuang lewat jendela clerestory di atas tangga, menarik hawa sejuk dari lantai bawah.',
      review_status: 'APPROVED_TECHNICAL_TRUTH',
      editorial_approval: 'APPROVED_FOR_INLINE_PUBLICATION'
    }
  ]
};

// 2. ARTICLE 9999 MANIFEST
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
        target_heading_text: 'Meja Gantung pada Railing',
        position: 'after_heading'
      },
      src: '/experimental-media/candidate-9999-s1-meja-gantung-railing-flux-v2.jpg',
      storage_key: '/experimental-media/candidate-9999-s1-meja-gantung-railing-flux-v2.jpg',
      alt_text: 'Meja gantung lipat pada railing balkon sempit menghemat ruang sirkulasi.',
      caption: 'Meja gantung lipat pada railing: Solusi praktis meletakkan cangkir dan buku tanpa memakan luas lantai balkon.',
      review_status: 'APPROVED_TECHNICAL_TRUTH',
      editorial_approval: 'APPROVED_FOR_INLINE_PUBLICATION'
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
      storage_key: '/experimental-media/candidate-9999-s2-sudut-santai-tanaman-vertikal-flux.jpg',
      alt_text: 'Penyekat privasi kerei bambu gulung dan lentera LED di balkon apartemen tropis.',
      caption: 'Penyekat alami: Kerei bambu gulung menyaring silau sore dan menjaga privasi dari tetangga seberang.',
      review_status: 'APPROVED_TECHNICAL_TRUTH',
      editorial_approval: 'APPROVED_FOR_INLINE_PUBLICATION'
    }
  ]
};

// 3. ARTICLE 9992 MANIFEST
const art9992Manifest = {
  manifest_version: '1.0.0',
  article_id: 9992,
  article_slug: 'panduan-desain-interior-japandi-ruang-minimalis',
  featured: {
    src: '/experimental-media/candidates/art9992_cover_seedream-pro.jpg',
    alt: 'Ruang tamu tenang bergaya Japandi memadukan sofa linen netral dan meja kopi kayu jati rendah bermandikan cahaya alami pagi.',
    caption: 'Harmoni estetika Japandi: Perpaduan sofa berprofil rendah, kayu jati muda berpori alami, dan palet netral yang hangat.'
  },
  visual_items: [
    {
      visual_id: 'vis-9992-01-palet-warna-detail',
      slot_key: 'inline_detail_close_up_1',
      media_type: 'photorealistic',
      priority: 'essential',
      placement: {
        target_heading_text: 'Menata Palet Warna: Rumus 60-30-10 yang Menenangkan',
        position: 'after_heading'
      },
      src: '/experimental-media/candidates/art9992_inline_seedream-pro.jpg',
      storage_key: '/experimental-media/candidates/art9992_inline_seedream-pro.jpg',
      alt_text: 'Detail sudut ruang tamu Japandi memperlihatkan palet warna seimbang antara dinding krem lembut, meja kayu bertekstur alami, dan lampu hitam doff.',
      caption: 'Komposisi palet Japandi 60-30-10: Dinding putih hangat (60%), elemen kayu jati muda (30%), dan aksen hitam matte pada kap lampu (10%) menciptakan ruang yang tenang.',
      review_status: 'APPROVED_TECHNICAL_TRUTH',
      editorial_approval: 'APPROVED_FOR_INLINE_PUBLICATION'
    }
  ]
};

// Update Article 9999 content with railing safety details
const art9999Row = db.prepare('SELECT content_md FROM articles WHERE id = 9999').get();
if (art9999Row && !art9999Row.content_md.includes('minimal 110 sentimeter')) {
  let md = art9999Row.content_md;
  const targetStr = 'Perhatikan juga arah datangnya sinar matahari dan posisi saluran pembuangan air.';
  const addition = `Selain ukuran lantai, periksa ketinggian dan kekokohan pagar pengaman (*railing*). Demi keselamatan seluruh anggota keluarga, pastikan tinggi pagar balkon minimal 110 sentimeter dengan jarak antarjeruji tidak melebihi 10 sentimeter agar anak-anak tidak bisa memanjat atau menyelipkan kepala.\n\n`;
  md = md.replace(targetStr, addition + targetStr);
  db.prepare('UPDATE articles SET content_md = ? WHERE id = 9999').run(md);
  console.log('Updated Article 9999 content_md with railing safety specification.');
}

// Update Article 9992 content with wood equilibrium moisture content (EMC)
const art9992Row = db.prepare('SELECT content_md FROM articles WHERE id = 9992').get();
if (art9992Row && !art9992Row.content_md.includes('equilibrium moisture content')) {
  let md = art9992Row.content_md;
  const targetStr = 'Tantangan kedua berkaitan dengan penataan barang harian.';
  const addition = `Di iklim tropis lembap, pastikan kayu olahan atau solid telah melalui proses oven (*kiln-dried*) hingga mencapai kadar air seimbang (*equilibrium moisture content*) sekitar 12–15%. Langkah ini penting agar daun meja atau pintu kayu tidak mudah melengkung, retak, atau susut saat cuaca berubah panas terik.\n\n`;
  md = md.replace(targetStr, addition + targetStr);
  db.prepare('UPDATE articles SET content_md = ? WHERE id = 9992').run(md);
  console.log('Updated Article 9992 content_md with tropical wood EMC specification.');
}

// Update Database articles table
db.prepare(`UPDATE articles SET featured_image = ?, image_alt = ?, status = 'draft' WHERE id = 10000`)
  .run(art10000Manifest.featured.src, art10000Manifest.featured.alt);

db.prepare(`UPDATE articles SET featured_image = ?, image_alt = ?, status = 'draft' WHERE id = 9999`)
  .run(art9999Manifest.featured.src, art9999Manifest.featured.alt);

db.prepare(`UPDATE articles SET featured_image = ?, image_alt = ?, status = 'draft' WHERE id = 9992`)
  .run(art9992Manifest.featured.src, art9992Manifest.featured.alt);

// Save visual manifests to disk
fs.writeFileSync('scripts/content-bootstrap/manifests/article-10000-visual-manifest.json', JSON.stringify(art10000Manifest, null, 2), 'utf8');
fs.writeFileSync('scripts/content-bootstrap/manifests/job-03-visual-manifest.json', JSON.stringify(art10000Manifest, null, 2), 'utf8');
fs.writeFileSync('scripts/content-bootstrap/manifests/article-9999-visual-manifest.json', JSON.stringify(art9999Manifest, null, 2), 'utf8');
fs.writeFileSync('scripts/content-bootstrap/manifests/article-9992-visual-manifest.json', JSON.stringify(art9992Manifest, null, 2), 'utf8');

// Also save manifests into settings table for renderer
const manifests = [
  { key: `visual_manifest:article:10000`, data: art10000Manifest },
  { key: `visual_manifest:slug:menata-denah-rumah-lebar-5-6-meter-solusi-sirkulasi-bukaan-ruang-tengah-tidak-pengap`, data: art10000Manifest },
  { key: `visual_manifest:article:9999`, data: art9999Manifest },
  { key: `visual_manifest:slug:7-ide-menata-balkon-rumah-kecil-agar-nyaman`, data: art9999Manifest },
  { key: `visual_manifest:article:9992`, data: art9992Manifest },
  { key: `visual_manifest:slug:panduan-desain-interior-japandi-ruang-minimalis`, data: art9992Manifest }
];

for (const m of manifests) {
  db.prepare(`INSERT INTO settings (key, value) VALUES (?, ?) ON CONFLICT(key) DO UPDATE SET value = excluded.value`)
    .run(m.key, JSON.stringify(m.data));
}

console.log('Successfully harmonized visual manifests and articles in D1!');
