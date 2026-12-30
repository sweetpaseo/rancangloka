import fs from 'node:fs';
import { DatabaseSync } from 'node:sqlite';

const dir = '.wrangler/state/v3/d1/miniflare-D1DatabaseObject';
const f = fs.readdirSync(dir).find(x => x.endsWith('.sqlite'));
const db = new DatabaseSync(dir + '/' + f);

// 1. Process 9999 (Balkon)
let art9999 = db.prepare('SELECT content_md FROM articles WHERE id = 9999').get().content_md;
art9999 = art9999
  .replace('Dari sana, Anda dapat menentukan', 'Dari sana, kamu dapat menentukan')
  .replace('luas balkon Anda:', 'luas balkon rumahmu:')
  .replace('Anda dapat mengubah suasananya', 'Kamu dapat mengubah suasananya')
  .replace('dapat Anda pelajari di ulasan', 'bisa kamu pelajari di ulasan')
  .replace('Anda bisa memanfaatkan barang', 'Kamu bisa memanfaatkan barang');

// 2. Process 9992 (Japandi)
let art9992 = db.prepare('SELECT content_md FROM articles WHERE id = 9992').get().content_md;
art9992 = art9992
  .replace('Ketika melangkah masuk ke dalam rumah bergaya Japandi, Anda akan langsung merasakan', 'Ketika melangkah masuk ke rumah bergaya Japandi, kamu akan langsung merasakan')
  .replace('Anda dapat menggunakan panduan pembagian visual 60-30-10.', 'kamu bisa memakai panduan pembagian visual 60-30-10.')
  .replace('Anda dapat menerapkannya pada lantai parket', 'Kamu bisa menerapkannya pada lantai parket')
  .replace('Anda bisa menggunakan warna hitam arang', 'Kamu bisa memakai warna hitam arang')
  .replace('mengharuskan Anda mengukur luas dinding secara presisi.', 'mengharuskanmu mengukur luas dinding secara presisi.')
  .replace('kenyamanan anggota keluarga Anda.', 'kenyamanan anggota keluargamu.')
  .replace('Anda tetap bisa memilih furnitur berketinggian standar', 'kamu tetap bisa memilih furnitur berketinggian standar')
  .replace('Anda juga bisa menambahkan aksen pelengkap', 'Kamu juga bisa menambahkan aksen pelengkap')
  .replace('perlu Anda ketahui sejak awal.', 'perlu kamu ketahui sejak awal.')
  .replace('mengharuskan Anda membuang barang-barang yang masih berguna.', 'mengharuskanmu membuang barang-barang yang masih berguna.')
  .replace('## Panduan Menata Berdasarkan Kondisi Rumah Anda', '## Panduan Menata Sesuai Kondisi Rumahmu')
  .replace('disesuaikan dengan kebutuhan Anda:', 'disesuaikan dengan kebutuhan rumahmu:')
  .replace('**Jika Anda memiliki ruang keluarga atau apartemen berukuran mungil**', '**Jika kamu memiliki ruang keluarga atau apartemen mungil**')
  .replace('Anda juga bisa meletakkan tanaman hijau', 'Kamu juga bisa meletakkan tanaman hijau')
  .replace('**Jika Anda ingin menciptakan kamar tidur yang lebih menenangkan**', '**Jika kamu ingin menata kamar tidur yang lebih menenangkan**')
  .replace('saat Anda berbaring.', 'saat kamu berbaring.')
  .replace('Anda bisa mulai dari benda-benda kecil', 'Kamu bisa mulai dari benda-benda kecil')
  .replace('mewajibkan rumah Anda menjadi 100 persen minimalis.', 'mewajibkan rumahmu menjadi 100 persen minimalis.')
  .replace('di rumah Anda.', 'di rumahmu.');

// Check remaining Anda
const anda9999 = (art9999.match(/\bAnda\b/g) || []).length;
const anda9992 = (art9992.match(/\bAnda\b/g) || []).length;

console.log('Article 9999 remaining "Anda":', anda9999);
console.log('Article 9992 remaining "Anda":', anda9992);

if (anda9999 === 0 && anda9992 === 0) {
  // Update D1
  db.prepare('UPDATE articles SET content_md = ? WHERE id = 9999').run(art9999);
  db.prepare('UPDATE articles SET content_md = ? WHERE id = 9992').run(art9992);
  console.log('D1 successfully updated with Conversational Editorial 2.1 for 9999 and 9992!');
} else {
  console.log('Warning: some "Anda" remain, check text!');
}
