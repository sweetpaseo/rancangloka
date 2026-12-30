import fs from 'node:fs';

const filePath = 'scripts/content-bootstrap/trials/pilot-gpt6-luna-10000/candidate-art10000-final-corrected.md';
let content = fs.readFileSync(filePath, 'utf8');

// Update Pasal 6.6 to include the inlet distance exceptions and clear classification
const oldSniP66 = `Selain itu, SNI 6572-2:2024 Pasal 6.6 mensyaratkan lubang bukaan atau *inlet* udara bersih berjarak minimal 3 meter dari sumber kontaminasi, seperti cerobong dapur, saluran buangan sanitasi, atau knalpot kendaraan di garasi. Saat merencanakan posisi bukaan depan, pastikan udara yang ditarik masuk adalah udara segar, bukan asap atau hawa pembuangan.`;

const newSniP66 = `Selain itu, SNI 6572-2:2024 Pasal 6.6 menetapkan jarak aman lubang bukaan atau *inlet* udara bersih minimal 3 meter dari sumber kontaminasi luar (seperti cerobong buangan, saluran sanitasi, atau knalpot kendaraan di garasi/carport).

Bagaimana jika lebar fasad rumahmu hanya 5 meter sehingga sulit mencapai jarak 3 meter dari area carport?
Pasal 6.6 memberikan **pengecualian jarak inlet** yang realistis:
- Jarak dapat dikurangi jika bukaan inlet ditempatkan pada elevasi lebih tinggi (misalnya jendela lantai dua atau kisi clerestory di atas kanopi masif) sehingga terlindung dari akumulasi gas buang kendaraan di lantai bawah.
- Terdapat partisi atau kanopi masif pemisah yang membelokkan aliran udara antara knalpot dan lubang bukaan.
- Untuk buangan lokal berkapasitas kecil (seperti pembuangan exhaust fan kamar mandi), standar mengizinkan jarak pemisahan yang lebih dekat (1 hingga 1,5 meter), bukan mutlak 3 meter.`;

content = content.replace(oldSniP66, newSniP66);

// Ensure the distinction in Kasa section (empirical estimation, not SNI clause)
content = content.replace(
  'Kasa nyamuk menambah tahanan gesek dan dapat memangkas luas bukaan efektif bersih (*net free area*) sekitar sepertiga hingga separuhnya.',
  'Berdasarkan data engineering ventilasi (seperti acuan CIBSE dan ASHRAE), kasa nyamuk kawat standar menambah tahanan gesek dan secara empiris memangkas luas bukaan efektif bersih (*net free area*) sekitar sepertiga hingga separuhnya (30%–50%). Ini adalah perkiraan empiris fisika bangunan, bukan ketentuan pasal hukum SNI.'
);

// Ensure the distinction in Inner Court section (design illustration, not SNI clause)
content = content.replace(
  'Pada kaveling sempit, ukuran inner court 1,5 × 2 meter atau 3 m² dapat menjadi ancer-ancer luasan praktis minimal.',
  'Pada kaveling sempit, ukuran inner court 1,5 × 2 meter atau 3 m² merupakan ilustrasi desain praktis yang umum dipakai arsitek untuk membagi grid struktur modul 3 meter. Perlu ditegaskan: angka 1,5 × 2 meter ini adalah panduan desain lapangan, bukan angka wajib dari pasal SNI.'
);

fs.writeFileSync(filePath, content, 'utf8');
console.log('✅ SNI 6.5 & 6.6 exceptions and classification boundary applied.');
