import fs from 'node:fs';

const filePath = 'scripts/content-bootstrap/trials/pilot-gpt6-luna-10000/candidate-art10000-final-corrected.md';
let content = fs.readFileSync(filePath, 'utf8');

const targetSectionOld = `## Luas bukaan menurut SNI: hitung luas efektif dan aturan hunian deret

Untuk ruang hunian, SNI 03-6572-2001 dan pembaruan terkini SNI 6572-2:2024 Pasal 6.5.1 menetapkan luas efektif bukaan ventilasi alami minimal 5% dari luas lantai atau minimal 0,5 m². Angka ini adalah acuan resmi; klaim bahwa SNI 6572-2:2024 mewajibkan bukaan 10% untuk residensial tidak memiliki dasar pasal.

Yang perlu kamu perhatikan adalah **luas efektif bukaan**, bukan sekadar ukuran kasar kusen jendela. Bingkai jendela, profil kisi-kisi, dan kasa nyamuk akan memangkas luas bersih yang benar-benar dapat dilalui angin. Bukaan juga wajib terhubung langsung ke udara luar. Jendela yang membuka ke garasi tertutup atau lorong buntu tidak diakui sebagai ventilasi alami luar.

Bagaimana penerapannya pada **unit hunian deret** (*row house / townhouse*) lebar 5–6 meter yang sisi kanan dan kirinya menempel dinding batas tetangga? Dalam SNI 6572-2:2024 Pasal 6.5, terdapat dua ketentuan teknis untuk ruang dalam yang terhimpit:

Pertama, **Pengecualian Ruang Bersebelahan (*Adjoining Spaces*)**. Ruang tengah yang tidak menempel dinding luar diperbolehkan berventilasi alami melalui ruang di depannya atau area belakang. Syaratnya, bukaan penghubung antar-ruang terbuka leluasa tanpa pintu masif (seperti sekat bernapas atau partisi kisi), dan total bukaan luar dihitung berdasarkan akumulasi luas gabungan kedua ruangan tersebut.

Kedua, **Pengecualian Bantuan Ventilasi Mekanis**. Jika ruang tengah terisolasi total dan bukaan alami langsung maupun inner court tidak memungkinkan, SNI mengecualikan keharusan bukaan alami asalkan kamu memasang ventilasi mekanis (*exhaust fan* dengan saluran ducting ke luar) yang menjamin laju pertukaran udara bersih secara stabil.

Selain itu, SNI 6572-2:2024 Pasal 6.6 menetapkan jarak aman lubang bukaan atau *inlet* udara bersih minimal 3 meter dari sumber kontaminasi luar (seperti cerobong buangan, saluran sanitasi, atau knalpot kendaraan di garasi/carport).

Bagaimana jika lebar fasad rumahmu hanya 5 meter sehingga sulit mencapai jarak 3 meter dari area carport?

Pasal 6.6 memberikan **pengecualian jarak inlet** yang realistis:
- Jarak dapat dikurangi jika bukaan inlet ditempatkan pada elevasi lebih tinggi (misalnya jendela lantai dua atau kisi clerestory di atas kanopi masif) sehingga terlindung dari akumulasi gas buang kendaraan di lantai bawah.
- Terdapat partisi atau kanopi masif pemisah yang membelokkan aliran udara antara knalpot dan lubang bukaan.
- Untuk buangan lokal berkapasitas kecil (seperti pembuangan exhaust fan kamar mandi), standar mengizinkan jarak pemisahan yang lebih dekat (1 hingga 1,5 meter), bukan mutlak 3 meter.`;

const targetSectionNew = `## Luas bukaan menurut SNI: hitung luas efektif dan tata ruang rumah deret

Untuk ruang hunian, SNI 03-6572-2001 dan SNI 6572-2:2024 Pasal 6.5.1 menetapkan luas efektif bukaan ventilasi alami minimal 5% dari luas lantai atau minimal 0,5 m² yang terhubung langsung ke udara luar. Angka 5% ini adalah acuan resmi; klaim bahwa standar residensial mewajibkan bukaan 10% tidak berdasar pasal.

Yang perlu kamu perhatikan adalah **luas efektif bukaan**, bukan sekadar ukuran terluar kusen jendela. Bingkai jendela, profil kisi-kisi, dan kasa nyamuk akan mengurangi luas bersih yang dapat dilalui angin. Bukaan juga wajib bermuara ke udara terbuka; jendela yang hanya membuka ke garasi tertutup atau lorong buntu tidak memenuhi fungsi ventilasi luar.

Bagaimana penerapannya pada **rumah deret** selebar 5–6 meter yang sisi kanan dan kirinya menempel dinding tetangga? Karena dinding samping tidak bisa dilubangi, ruang tengah praktis mengandalkan sirkulasi terusan dari fasad depan dan area belakang.

Jika ruang tengah jauh dari dinding luar, penataan denah harus menjaga jalur udara tetap terbuka, misalnya dengan memakai sekat bernapas atau kisi peneduh. Jika bukaan alami langsung maupun taman dalam tidak memungkinkan di lahan sempitmu, ruang tengah sebaiknya dibantu dengan ventilasi mekanis (*exhaust fan*) untuk memastikan sirkulasi udara tetap berganti secara berkala.

Perhatikan pula posisi udara masuk di bagian depan rumah. Hindari menempatkan lubang angin sejajar langsung dengan knalpot kendaraan di carport atau saluran pembuangan. Bila ruang depan terbatas, menempatkan bukaan udara di posisi yang lebih tinggi—seperti jendela lantai dua atau kisi ventilasi di atas kanopi—dapat membantu menarik udara yang lebih bersih ke dalam rumah.`;

content = content.replace(targetSectionOld, targetSectionNew);
fs.writeFileSync(filePath, content, 'utf8');
console.log('✅ Updated candidate-art10000-final-corrected.md with grounded, non-fabricated SNI interpretations.');
