import { DatabaseSync } from 'node:sqlite';

const dbPath = '.wrangler/state/v3/d1/miniflare-D1DatabaseObject/37bd9da5950b040e71b09fbfd7ca57290acb451dcd5dc35acb02655fa75fa480.sqlite';
const db = new DatabaseSync(dbPath);

console.log('Attaching approved hero images in D1 draft articles...');

// 1. Article 9993 - Dinding Rembes
db.prepare(`
  UPDATE articles 
  SET featured_image = '/experimental-media/candidate-9993-flux-1-schnell-v3.jpg',
      image_alt = 'Dinding bagian dalam rumah dengan plesteran lembap dan cat menggelembung terkelupas akibat rembesan air di iklim tropis'
  WHERE id = 9993
`).run();

// 2. Article 9999 - Balkon Rumah Kecil
db.prepare(`
  UPDATE articles 
  SET featured_image = '/experimental-media/candidate-9999-flux-1-schnell.jpg',
      image_alt = 'Balkon rumah kecil ukuran 1.2x2.4 meter dengan decking kayu rapi, railing besi hitam, dan tanaman pot terawat di iklim tropis'
  WHERE id = 9999
`).run();

// 3. Article 10000 - Denah Rumah 5-6 Meter
db.prepare(`
  UPDATE articles 
  SET featured_image = '/experimental-media/candidate-10000-sdxl-lightning.jpg',
      image_alt = 'Visualisasi interior arsitektural 3D ruang keluarga rumah kompak lebar 5-6 meter dengan bukaan cahaya alami dan inner court'
  WHERE id = 10000
`).run();

const rows = db.prepare('SELECT id, slug, status, featured_image, image_alt FROM articles WHERE id IN (9993, 9999, 10000)').all();
console.log('Resulting D1 article rows:');
for (const r of rows) {
  console.log(`[ID ${r.id}] status=${r.status} | image=${r.featured_image}`);
  console.log(`  alt="${r.image_alt}"`);
}
