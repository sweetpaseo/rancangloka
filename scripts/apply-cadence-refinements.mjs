import fs from 'node:fs';

const filePath = 'scripts/content-bootstrap/trials/pilot-gpt6-luna-10000/candidate-art10000-final-corrected.md';
let content = fs.readFileSync(filePath, 'utf8');

// 1. Replace "mekanisme" with natural phrasing
content = content.replace(
  'Agar mekanisme ini dapat bekerja, udara perlu memiliki jalur masuk dan keluar yang jelas.',
  'Agar cara kerja aliran ini efektif, udara perlu memiliki jalur masuk dan keluar yang jelas.'
);

// 2. Refine SNI row house paragraphs for breathing & structure
const targetSniOld = `Bagaimana penerapannya pada **unit hunian deret** (*row house / townhouse*) lebar 5–6 meter yang sisi kanan dan kirinya menempel dinding tetangga?
Dalam SNI 6572-2:2024 Pasal 6.5, terdapat ketentuan dan pengecualian teknis untuk ruang dalam yang terhimpit:
1. **Pengecualian Ruang Bersebelahan (*Adjoining Spaces*)**: Ruang tengah yang tidak berbatasan langsung dengan dinding luar diperbolehkan berventilasi alami melalui ruang di depannya (atau area belakang), asalkan bukaan antar-ruang terbuka leluasa tanpa pintu tertutup (seperti bukaan sekat bernapas atau partisi kisi) dan bukaan ke luar dihitung berdasarkan akumulasi luas lantai kedua ruangan tersebut.
2. **Pengecualian Bantuan Ventilasi Mekanis**: Jika posisi ruang tengah terisolasi dan tidak memungkinkan memiliki bukaan alami langsung ke luar ruangan maupun ke inner court, SNI mengecualikan keharusan bukaan alami asalkan kamu melengkapinya dengan ventilasi mekanis (*exhaust fan* dengan saluran ducting ke luar) yang menjamin laju pertukaran udara bersih minimum secara berkelanjutan.`;

const targetSniNew = `Bagaimana penerapannya pada **unit hunian deret** (*row house / townhouse*) lebar 5–6 meter yang sisi kanan dan kirinya menempel dinding batas tetangga? Dalam SNI 6572-2:2024 Pasal 6.5, terdapat dua ketentuan teknis untuk ruang dalam yang terhimpit:

Pertama, **Pengecualian Ruang Bersebelahan (*Adjoining Spaces*)**. Ruang tengah yang tidak menempel dinding luar diperbolehkan berventilasi alami melalui ruang di depannya atau area belakang. Syaratnya, bukaan penghubung antar-ruang terbuka leluasa tanpa pintu masif (seperti sekat bernapas atau partisi kisi), dan total bukaan luar dihitung berdasarkan akumulasi luas gabungan kedua ruangan tersebut.

Kedua, **Pengecualian Bantuan Ventilasi Mekanis**. Jika ruang tengah terisolasi total dan bukaan alami langsung maupun inner court tidak memungkinkan, SNI mengecualikan keharusan bukaan alami asalkan kamu memasang ventilasi mekanis (*exhaust fan* dengan saluran ducting ke luar) yang menjamin laju pertukaran udara bersih secara stabil.`;

content = content.replace(targetSniOld, targetSniNew);

// 3. Refine Conclusion for paragraph breathing & canonical warm advisory handoff
const targetConclusionOld = `## Kesimpulan

Ruang tengah yang pengap biasanya membutuhkan jalur udara yang dirancang menyeluruh, bukan hanya jendela depan yang lebih besar. Gunakan ketentuan luas bukaan efektif minimal 5% dari luas lantai atau minimal 0,5 m² untuk ruang hunian sesuai SNI yang disebutkan, lalu pastikan bukaan terhubung ke udara luar dan memenuhi jarak aman dari sumber kontaminasi. Perhitungkan pula pengurangan luas akibat kasa, desain anti-tempias, kondisi inner court, serta pembuangan panas di bagian atas. Sebelum mengubah dinding atau struktur, minta pemeriksaan ahli. Pada akhirnya, kunci kenyamanan **denah rumah lebar 5–6 meter** adalah memastikan setiap meter persegi ruang tengah memiliki akses cahaya alami dan jalur pembuangan udara yang saling terhubung, tanpa mengorbankan keselamatan struktur bangunan rumahmu.`;

const targetConclusionNew = `## Kesimpulan

Ruang tengah yang pengap biasanya membutuhkan jalur udara yang dirancang menyeluruh, bukan sekadar memperbesar jendela depan. Gunakan ketentuan luas bukaan efektif minimal 5% dari luas lantai untuk ruang hunian sesuai SNI, lalu pastikan bukaan terhubung ke udara luar dan berjarak aman dari polutan. Perhitungkan pula pengurangan luas akibat kasa nyamuk, desain kisi anti-tempias, serta pembuangan panas di area plafon. Sebelum membongkar sekat atau mengubah dinding, selalu minta penilaian ahli struktur.

Tidak ada satu solusi yang sempurna untuk semua tata letak. Pilihlah pendekatan yang paling sesuai dengan kondisi nyata rumah dan anggaranmu: jika kamu memiliki sisa kaveling di belakang, inner court adalah pilihan terbaik; namun jika luas tanah terbatas, kombinasi void tangga dan sekat bernapas bisa menjadi jalan keluar yang jauh lebih praktis. Pada akhirnya, kunci kenyamanan **denah rumah lebar 5–6 meter** adalah memastikan setiap meter persegi ruang tengah memiliki akses cahaya alami dan jalur pembuangan udara yang saling terhubung, tanpa mengorbankan keselamatan struktur bangunan rumahmu.`;

content = content.replace(targetConclusionOld, targetConclusionNew);

fs.writeFileSync(filePath, content, 'utf8');
console.log('✅ Refinements applied successfully.');
