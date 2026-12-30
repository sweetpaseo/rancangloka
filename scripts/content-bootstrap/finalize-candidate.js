import fs from 'node:fs';
import { evaluateHumanWritingQuality } from '../../src/lib/article/human-quality.ts';

const frontmatter = `---
title: "Menata Denah Rumah Lebar 5–6 Meter: Solusi Sirkulasi, Bukaan, dan Ruang Tengah Tidak Pengap"
slug: "menata-denah-rumah-lebar-5-6-meter-solusi-sirkulasi-bukaan-ruang-tengah-tidak-pengap"
description: "Mengatasi masalah ruang tengah pengap dan panas pada denah rumah lebar 5–6 meter dengan inner court, void tangga cerobong, dan sekat bernapas."
category: "Interior & Tata Ruang"
author: "Joko"
focus_keyword: "denah rumah lebar 5–6 meter"
key_takeaways:
  - "Ruang tengah lebih mudah mendapat udara segar jika ada jalur masuk dan jalur keluar yang saling mendukung, bukan hanya satu bukaan."
  - "Inner court, void tangga, dan sekat bernapas bisa membantu cahaya serta sirkulasi, tetapi tiap opsi punya konsekuensi ruang dan konstruksi."
  - "SNI 6572-2:2024 Pasal 6.5.1 menetapkan luas efektif ventilasi alami minimal 5% dari luas lantai atau minimal 0,5 m² untuk ruang hunian."
  - "Jangan membobok dinding yang mungkin menopang beban atau melubangi dak beton tanpa pemeriksaan dan rancangan struktur."
---

`;

let rawContent = fs.readFileSync('scripts/content-bootstrap/trials/pilot-gpt6-luna-10000/candidate-art10000-final-corrected.md', 'utf8');

if (!rawContent.startsWith('---')) {
  // Add komparasi link
  rawContent = rawContent.replace(
    'perlindungan peneduh, serta hubungan skylight dengan ventilasi atas dan bawah sama-sama perlu diperhitungkan.',
    'perlindungan peneduh, serta hubungan skylight dengan ventilasi atas dan bawah sama-sama perlu diperhitungkan. Kamu juga bisa menelusuri artikel [komparasi](/komparasi) kami untuk memadukan spesifikasi material penutup yang tepat.'
  );

  const fullDoc = frontmatter + rawContent;
  fs.writeFileSync('scripts/content-bootstrap/trials/pilot-gpt6-luna-10000/candidate-art10000-final-corrected.md', fullDoc, 'utf8');
}

const finalDoc = fs.readFileSync('scripts/content-bootstrap/trials/pilot-gpt6-luna-10000/candidate-art10000-final-corrected.md', 'utf8');
const res = evaluateHumanWritingQuality(finalDoc);

console.log('--- EVALUATION ON CANONICAL FINAL CORRECTED ---');
console.log('Total Score:', res.total_score);
console.log('Decision:', res.decision);
console.log('Passed:', res.passed);
console.log('Issues:', res.issues);
console.log('Strong Areas Count:', res.strong_areas.length);
