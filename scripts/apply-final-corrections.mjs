import fs from 'node:fs';

const filePath = 'scripts/content-bootstrap/trials/pilot-gpt6-luna-10000/candidate-art10000-final-corrected.md';
let content = fs.readFileSync(filePath, 'utf8');

// 1. Correct internal link
content = content.replace(
  'panduan [rekayasa ventilasi silang alami rumah tropis hemat energi](/rekayasa-ventilasi-silang-alami-rumah-tropis-hemat-energi)',
  'panduan [dasar pencahayaan dan bukaan alami rumah tropis](/dasar-pencahayaan-alami-untuk-rumah-tropis-prinsip-desain-bukaan-dan-kenyamanan-ruang)'
);

// 2. Refine SNI Section to accurately include Row House / Unit Hunian Deret Exceptions
const oldSniSection = `## Luas bukaan menurut SNI: hitung luas efektifnya

Untuk ruang hunian, SNI 03-6572-2001 dan pembaruan terkini SNI 6572-2:2024 Pasal 6.5.1 menetapkan luas efektif bukaan ventilasi alami minimal 5% dari luas lantai atau minimal 0,5 m². Jadi, klaim bahwa SNI 6572-2:2024 mewajibkan bukaan sebesar 10% tidak tepat.

Yang perlu diperhatikan adalah **luas efektif bukaan**, bukan hanya ukuran luar kusen atau lubang pada dinding. Bingkai, bilah, kasa, dan elemen pelindung lain mengurangi luas yang benar-benar dapat dilewati udara. Bukaan juga harus terhubung ke udara luar. Jendela yang membuka ke ruang tertutup tidak otomatis menjadi ventilasi luar.

SNI 6572-2:2024 Pasal 6.6 juga mensyaratkan lubang bukaan atau *inlet* berjarak minimal 3 meter dari sumber kontaminasi, seperti saluran buangan, cerobong, atau knalpot. Saat memilih lokasi bukaan, periksa pula potensi udara masuk membawa asap, bau, atau polutan dari area sekitar.`;

const newSniSection = `## Luas bukaan menurut SNI: hitung luas efektif dan aturan hunian deret

Untuk ruang hunian, SNI 03-6572-2001 dan pembaruan terkini SNI 6572-2:2024 Pasal 6.5.1 menetapkan luas efektif bukaan ventilasi alami minimal 5% dari luas lantai atau minimal 0,5 m². Angka ini adalah acuan resmi; klaim bahwa SNI 6572-2:2024 mewajibkan bukaan 10% untuk residensial tidak memiliki dasar pasal.

Yang perlu kamu perhatikan adalah **luas efektif bukaan**, bukan sekadar ukuran kasar kusen jendela. Bingkai jendela, profil kisi-kisi, dan kasa nyamuk akan memangkas luas bersih yang benar-benar dapat dilalui angin. Bukaan juga wajib terhubung langsung ke udara luar. Jendela yang membuka ke garasi tertutup atau lorong buntu tidak diakui sebagai ventilasi alami luar.

Bagaimana penerapannya pada **unit hunian deret** (*row house / townhouse*) lebar 5–6 meter yang sisi kanan dan kirinya menempel dinding tetangga?
Dalam SNI 6572-2:2024 Pasal 6.5, terdapat ketentuan dan pengecualian teknis untuk ruang dalam yang terhimpit:
1. **Pengecualian Ruang Bersebelahan (*Adjoining Spaces*)**: Ruang tengah yang tidak berbatasan langsung dengan dinding luar diperbolehkan berventilasi alami melalui ruang di depannya (atau area belakang), asalkan bukaan antar-ruang terbuka leluasa tanpa pintu tertutup (seperti bukaan sekat bernapas atau partisi kisi) dan bukaan ke luar dihitung berdasarkan akumulasi luas lantai kedua ruangan tersebut.
2. **Pengecualian Bantuan Ventilasi Mekanis**: Jika posisi ruang tengah terisolasi dan tidak memungkinkan memiliki bukaan alami langsung ke luar ruangan maupun ke inner court, SNI mengecualikan keharusan bukaan alami asalkan kamu melengkapinya dengan ventilasi mekanis (*exhaust fan* dengan saluran ducting ke luar) yang menjamin laju pertukaran udara bersih minimum secara berkelanjutan.

Selain itu, SNI 6572-2:2024 Pasal 6.6 mensyaratkan lubang bukaan atau *inlet* udara bersih berjarak minimal 3 meter dari sumber kontaminasi, seperti cerobong dapur, saluran buangan sanitasi, atau knalpot kendaraan di garasi. Saat merencanakan posisi bukaan depan, pastikan udara yang ditarik masuk adalah udara segar, bukan asap atau hawa pembuangan.`;

if (content.includes(oldSniSection)) {
  content = content.replace(oldSniSection, newSniSection);
  console.log('✅ SNI section updated with row house exception.');
} else {
  console.log('⚠️ oldSniSection not matched exactly.');
}

fs.writeFileSync(filePath, content, 'utf8');
console.log('✅ candidate-art10000-final-corrected.md saved.');
