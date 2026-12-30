# 📑 RANCANGLOKA_GEMINI_LIGHT_PROMPT_AB_REPORT
**Status:** `TRIAL_B_COMPLETE — AWAITING_OWNER_READING_JUDGMENT`  
**Tanggal / Waktu:** 2026-10-22T22:30:00+07:00  
**Eksekutor:** Antigravity (Sole Execution Agent)  
**Mode:** Controlled Local Prompt Engineering A/B Trial  
**Otoritas Produksi:** ZERO (`AUTO_PUBLISH = OFF`, status strictly `draft`, zero mutations to D1 Article 9992)  

---

## 1. Latar Belakang & Tujuan Uji Coba

Pada pengujian sebelumnya, model **Gemini 3.8 Flash** (`gemini/gemini-3.8-flash`) berhasil menghasilkan naskah sepanjang 1.480 kata menggunakan prompt sistem Joko V3 kanonikal. Meskipun jauh lebih baik dibanding model sebelumnya (`gpt-5.6-luna`), gaya bahasanya masih menyisakan kekakuan formal (*overly formal wording*) dan beberapa frasa artifisial (*"memberi penegasan struktural"*, *"menolak kekosongan steril"*, *"tekstur taktil asli"*).

Pemilik menduga bahwa prompt editorial Joko V3 yang sangat panjang dan sarat aturan pembatas justru **menekan keluwesan alami (*suppressing natural language quality*)** model Gemini 3.8 Flash.

Uji coba ini menguji hipotesis tersebut dengan memberikan **prompt editorial yang jauh lebih ringkas (*Light Editorial Prompt*)**, sementara subjek artikel (Japandi), materi riset terverifikasi (klaim dan sumber rujukan), model AI (`gemini/gemini-3.8-flash`), suhu (`0.6`), dan target panjang naskah (~1.200–1.500 kata) dijaga sama persis.

---

## 2. Perbandingan Metadata & Efisiensi Token

| Parameter | Versi A (Joko V3 Heavy Prompt) | Versi B (Light Editorial Prompt) |
| :--- | :--- | :--- |
| **Model ID** | `gemini/gemini-3.8-flash` | `gemini/gemini-3.8-flash` |
| **Provider** | SumoPod API | SumoPod API |
| **Suhu (*Temperature*)** | `0.6` | `0.6` |
| **Batas Token (*Max Tokens*)** | `8000` | `8000` |
| **Input Prompt Tokens** | **7.544 tokens** | **831 tokens (~9x lebih hemat)** |
| **Completion Output Tokens** | `5.449 tokens` *(termasuk reasoning)* | `4.104 tokens` *(termasuk reasoning)* |
| **Total Tokens** | **12.993 tokens** | **4.935 tokens (~62% lebih hemat)** |
| **Latensi Generasi** | `48.989 ms` (~49 detik) | `47.901 ms` (~48 detik) |
| **Jumlah Kata Naskah** | `1.480 kata` | `1.608 kata` |
| **Bahan Riset** | Klaim CLM-JAP-01 s.d. 06 + 2 Sumber | Klaim CLM-JAP-01 s.d. 06 + 2 Sumber |
| **Identitas Penulis** | Dewan Redaksi RancangLoka | Dewan Redaksi RancangLoka |

---

## 3. Lokasi Berkas Artefak

1. **Naskah Versi A (Heavy Prompt — Raw Joko V3):**  
   [`scripts/content-bootstrap/trials/gemini-3-8-flash-raw-joko.md`](file:///c:/Users/Fanto/Desktop/antigravity/rancangloka/rancangloka-astro/scripts/content-bootstrap/trials/gemini-3-8-flash-raw-joko.md)  
   *(1.480 kata, dihasilkan dengan prompt sistem Joko V3 penuh)*
2. **Metadata Versi A:**  
   [`scripts/content-bootstrap/trials/gemini-3-8-flash-trial-meta.json`](file:///c:/Users/Fanto/Desktop/antigravity/rancangloka/rancangloka-astro/scripts/content-bootstrap/trials/gemini-3-8-flash-trial-meta.json)
3. **Naskah Versi B (Light Editorial Prompt — Raw):**  
   [`scripts/content-bootstrap/trials/gemini-3-8-flash-light-prompt-raw.md`](file:///c:/Users/Fanto/Desktop/antigravity/rancangloka/rancangloka-astro/scripts/content-bootstrap/trials/gemini-3-8-flash-light-prompt-raw.md)  
   *(1.608 kata, teks mentah langsung dari Gemini 3.8 Flash tanpa intervensi editor)*
4. **Metadata Versi B:**  
   [`scripts/content-bootstrap/trials/gemini-3-8-flash-light-prompt-meta.json`](file:///c:/Users/Fanto/Desktop/antigravity/rancangloka/rancangloka-astro/scripts/content-bootstrap/trials/gemini-3-8-flash-light-prompt-meta.json)
5. **Integritas D1 SQLite Artikel 9992:**  
   `id = 9992`, `status = 'draft'`, `manual_hold = 1`, `published_at = NULL` *(TIDAK BERUBAH / TIDAK TERSENTUH)*.

---

## 4. Perbandingan Berdampingan (*Side-by-Side Comparison*)

Berikut adalah perbandingan pembuka dan 5 bagian representatif antara **Versi A (Heavy Prompt)** dan **Versi B (Light Prompt)**:

### 1. Paragraf Pembuka (*Opening Paragraphs*)

| Versi A (Heavy Joko V3 Prompt) | Versi B (Light Editorial Prompt) |
| :--- | :--- |
| *Desain Japandi pada dasarnya adalah perpaduan harmonis antara kepraktisan fungsional gaya Skandinavia dan kehangatan filosofi alami Jepang. Pendekatan ini tidak menuntut kesempurnaan tampilan yang kaku, melainkan menghadirkan ruang hidup yang tenang, rapi, dan nyaman untuk dihuni sehari-hari.*<br><br>*Banyak pemilik rumah menyukai estetika rumah modern yang bersih, tetapi khawatir ruang keluarga atau kamar tidurnya akan terasa dingin seperti galeri seni. Di sinilah Japandi hadir sebagai jembatan yang mempertemukan efisiensi perabot modern dengan kehangatan material bumi yang akrab disentuh.* | *Pernahkah Anda melangkah ke dalam sebuah rumah yang langsung membuat bahu Anda turun rileks, napas terasa lebih lega, dan pikiran yang tadinya penuh mendadak hening? Ada rasa tenang yang menyergap, bukan karena ruangan itu kosong melompong seperti galeri seni modern yang kaku, melainkan karena setiap sudutnya memancarkan kehangatan yang bersahaja.*<br><br>*Kesan itulah yang kini dicari banyak orang di tengah hiruk-pikuk kehidupan modern. Dan jawaban atas kerinduan tersebut kerap bermuara pada satu nama: **Japandi**.*<br><br>*Secara sederhana, Japandi adalah perkawinan estetika yang sangat harmonis antara dua tradisi desain dari belahan dunia yang berbeda—Skandinavia di utara Eropa dan Jepang di timur Asia...* |
| **Evaluasi Kritis Versi A:** Padat dan to-the-point, tetapi sedikit formal seperti pengantar buku rujukan. | **Evaluasi Kritis Versi B:** Membuka dengan pengalaman fisik manusia yang sangat sensual (*"bahu Anda turun rileks, napas terasa lebih lega"*). Mengalir sangat hangat seperti majalah hunian premium (*Architectural Digest / Real Simple*). |

---

### 2. Filosofi Wabi-Sabi & Hygge

| Versi A (Heavy Joko V3 Prompt) | Versi B (Light Editorial Prompt) |
| :--- | :--- |
| *Dari wilayah Skandinavia lahir konsep hygge, yaitu seni menghadirkan rasa nyaman, hangat, dan kebersamaan di dalam ruang hidup yang ringkas. Sementara itu, Jepang menyumbangkan filosofi wabi-sabi, sebuah pandangan hidup yang mengapresiasi keindahan dalam ketidaksempurnaan alami serta proses penuaan material seiring berjalannya waktu. Ketika kedua cara pandang ini dipadukan, hunian dirancang untuk mengutamakan kenyamanan praktis dengan apresiasi terhadap material alami tanpa polesan berlebih. Alih-alih menyembunyikan serat kayu yang bergelombang atau warna gerabah yang tidak rata, Japandi justru merayakan karakter tersebut sebagai bagian dari keindahan rumah.* | *Wabi-Sabi mengajarkan kita untuk menemukan keindahan di dalam ketidaksempurnaan dan kefanaan alami. Dalam interior, ini tercermin dari kecintaan terhadap material apa adanya—urat kayu yang tidak seragam, gerabah tanah liat dengan tekstur sedikit kasar, atau serat kain yang tidak licin sempurna. Tidak ada dorongan untuk membuat segalanya tampak mulus tanpa cacat layaknya buatan pabrik plastik berkilap tinggi.*<br><br>*Sementara itu, Hygge (dibaca hoo-gah) adalah seni menciptakan kenyamanan, kehangatan emosional, dan momen kebersamaan yang bersahaja. Masyarakat Nordik yang menghadapi musim dingin panjang dan gelap sangat menghargai suasana rumah yang merengkuh penghuninya dengan kelembutan selimut, pencahayaan lembut, dan cangkir teh hangat di dekat kursi kayu yang kokoh.* |
| **Evaluasi Kritis Versi A:** Penjelasan filosofis rapi namun agak padat dalam satu blok. | **Evaluasi Kritis Versi B:** Memberi panduan lafal (*"dibaca hoo-gah"*), konteks asal Nordik yang merengkuh penghuninya (*"kelembutan selimut, pencahayaan lembut, dan cangkir teh hangat"*), serta kontras yang sangat manusiawi terhadap *"pabrik plastik berkilap tinggi"*. |

---

### 3. Rumus Proporsi Warna 60-30-10

| Versi A (Heavy Joko V3 Prompt) | Versi B (Light Editorial Prompt) |
| :--- | :--- |
| *Porsi terbesar, yaitu sekitar 60% luas bidang ruang, dialokasikan untuk warna dasar netral hangat. Dinding utama, plafon, atau karpet besar biasanya dibalut dengan nuansa off-white, krem, atau oatmeal lembut yang memantulkan cahaya matahari secara merata ke seluruh sudut ruangan. Selanjutnya, sekitar 30% komposisi diisi oleh nada kayu alami berwarna terang hingga medium... Sisa 10% dialokasikan untuk aksen kontras gelap guna memberi penegasan struktural agar ruangan tidak tampak datar.* | *Tidak ada warna-warna neon yang berteriak meminta perhatian. Sebaliknya, palet warna Japandi dibangun di atas ketenangan rona bumi (earthy tones) yang ditata dengan disiplin visual yang rapi... Porsi terbesar (60%) diaplikasikan pada elemen utama ruangan... Alih-alih menggunakan warna putih salju (pure white) yang menyilaukan dan dingin, Japandi lebih menyukai rona off-white, krem lembut, atau oatmeal... Sisa 10% aksen kontras gelap seperti hitam arang, abu-abu batu, atau batu sabak (slate) hadir melalui kaki meja besi ramping, bingkai foto tipis, keran air matte, atau kap lampu gantung. Kehadirannya berfungsi sebagai penegas visual yang mengikat seluruh ruangan...* |
| **Evaluasi Kritis Versi A:** Menyebut istilah kaku *"penegasan struktural"*. | **Evaluasi Kritis Versi B:** Jauh lebih deskriptif dan praktis: membedakan *"putih salju yang menyilaukan"* dengan *"oatmeal lembut"*; menyebut objek nyata seperti *"keran air matte, bingkai foto tipis, kaki meja besi ramping"*. |

---

### 4. Kejujuran Material & Pengalaman Sensorik

| Versi A (Heavy Joko V3 Prompt) | Versi B (Light Editorial Prompt) |
| :--- | :--- |
| *Prinsip ini menuntut penggunaan material utama dengan tekstur taktil asli yang minim lapisan buatan. Kayu berserat terbuka (open-pore wood) lebih disukai daripada kayu yang dilapisi pernis tebal, karena serat alaminya masih dapat dirasakan secara langsung. Sentuhan tekstil juga memegang peranan penting... Kain linen atau katun bertekstur kasar pada bantal sofa, keramik gerabah matte sebagai vas bunga, serta anyaman serat alami... alih-alih pelapis laminasi plastik berkilap tinggi...* | *Jika mata kita dimanjakan oleh warna yang lembut, maka jemari kita dimanjakan oleh kejujuran material. Japandi sangat menjunjung tinggi tekstur asli yang terasa nyata saat disentuh. Ada penolakan alami terhadap material tiruan atau laminasi sintetis berkilap tinggi yang terasa licin dan tanpa jiwa... Permukaan meja yang masih mempertahankan tekstur serat alaminya saat diraba... Material-material ini menua dengan anggun (age gracefully). Seiring berjalannya waktu, kayu jati muda akan sedikit berubah warna, linen akan semakin lembut setiap kali dicuci, dan keramik akan merekam jejak penggunaan harian. Inilah esensi keindahan sejati yang tidak lekang oleh waktu.* |
| **Evaluasi Kritis Versi A:** Menggunakan istilah artifisial terjemahan *"tekstur taktil asli"*. | **Evaluasi Kritis Versi B:** Kalimat puitis namun membumi (*"Jika mata kita dimanjakan oleh warna yang lembut, maka jemari kita dimanjakan oleh kejujuran material"*). Konsep *aging gracefully* dijelaskan lewat contoh nyata: linen yang makin lembut saat dicuci dan keramik yang merekam jejak harian. |

---

### 5. Cahaya Alami dan Pencahayaan Malam (2700K–3000K)

| Versi A (Heavy Joko V3 Prompt) | Versi B (Light Editorial Prompt) |
| :--- | :--- |
| *Pada siang hari, pencahayaan dalam ruang memprioritaskan masuknya cahaya alami matahari secara maksimal namun tetap lembut. Penggunaan tirai tipis transparan (sheer curtain) berwarna putih gading sangat dianjurkan untuk menyaring teriknya sinar matahari langsung tanpa menggelapkan ruangan, sekaligus meredam tempias panas. Ketika matahari terbenam, suasana ruang bertransisi menuju ketenangan malam hari lewat pencahayaan buatan bernuansa hangat. Lampu dengan temperatur warna antara 2700K hingga 3000K disebarkan ke beberapa sudut ruang menggunakan kap lampu berbahan kertas washi atau kain diffuser.* | *Cahaya adalah elemen tak kasat mata yang menentukan atmosfer sebuah ruang. Di negara-negara Skandinavia, cahaya alami adalah kemewahan yang dirayakan, sedangkan dalam estetika Jepang, bayangan dan temaram diolah menjadi seni yang syahdu... Hindari gorden tebal berbahan beludru gelap yang memblokir jendela. Gunakan tirai tipis transparan (sheer curtain) berwarna putih gading... Desain Japandi menjauhi lampu plafon putih terang (cool daylight) yang menyinari seluruh ruangan secara keras dari atas. Sebagai gantinya, gunakan pencahayaan bertingkat dengan temperatur warna hangat di rentang 2700K hingga 3000K (kuning hangat)... Kap kertas washi menyaring pancaran bohlam sehingga cahaya yang keluar terasa temaram, hangat, dan menenangkan saraf setelah seharian beraktivitas di luar rumah.* |
| **Evaluasi Kritis Versi A:** Teknis dan benar, tetapi agak kering. | **Evaluasi Kritis Versi B:** Menghadirkan kontras kultural yang indah (*"Skandinavia merayakan cahaya, Jepang mengolah bayangan dan temaram"*). Sangat praktis: melarang *"lampu plafon putih terang cool daylight yang menyinari keras dari atas"*. |

---

### 6. Paragraf Penutup & Serah Terima Keputusan

| Versi A (Heavy Joko V3 Prompt) | Versi B (Light Editorial Prompt) |
| :--- | :--- |
| *Pada akhirnya, kenyamanan rumah Japandi tidak dinilai dari seberapa persis ruangan Anda menyerupai foto di majalah interior. Keputusan terbaik selalu berada pada keselarasan antara keindahan visual yang Anda dambakan dengan kenyamanan nyata yang dirasakan oleh seluruh anggota keluarga setiap hari.* | *Menciptakan rumah bernuansa Japandi tidak berarti Anda harus membongkar seluruh isi rumah dan membelanjakan anggaran besar dalam semalam. Japandi justru mengundang kita untuk memperlambat langkah dan berpikir lebih jernih tentang benda apa yang benar-benar kita butuhkan di ruang hidup kita.*<br><br>*Anda bisa memulainya dari langkah-langkah kecil. Ganti bohlam lampu ruang keluarga dengan rona kuning hangat 2700K malam ini. Rapikan tumpukan kertas dari atas meja kopi, lalu letakkan sebuah vas gerabah matte sederhana dengan satu tangkai ranting kering yang anggun. Rasakan bagaimana perubahan kecil itu mulai mengubah cara Anda berinteraksi dengan ruangan Anda sendiri.*<br><br>*Pada akhirnya, rumah bergaya Japandi bukan tentang seberapa mirip hunian Anda dengan foto di majalah arsitektur. Ini adalah tentang menciptakan tempat pulang yang hangat, jujur, dan menenangkan—sebuah tempat di mana jiwa Anda bisa meletakkan lelahnya dan kembali bernapas dengan lega.* |
| **Evaluasi Kritis Versi A:** Penutup 1 paragraf, ringkas dan aman. | **Evaluasi Kritis Versi B:** Memberi aksi nyata yang sangat membumi untuk malam ini (*"Ganti bohlam lampu ruang keluarga dengan rona kuning hangat 2700K malam ini. Rapikan tumpukan kertas..."*). Kalimat pamungkasnya sangat menyentuh (*"tempat di mana jiwa Anda bisa meletakkan lelahnya dan kembali bernapas dengan lega"*). |

---

## 5. Analisis Perbandingan Menyeluruh

| Kriteria Evaluasi | Versi A (Heavy Prompt) | Versi B (Light Prompt) |
| :--- | :--- | :--- |
| **Keluwesan Bahasa Indonesia** | Formal-kaku; terkesan berhati-hati agar tidak melanggar aturan prompt. | Sangat luwes, mengalir lancar, kaya idiom alami tanpa terasa dibuat-buat. |
| **Ritme Kalimat (*Cadence*)** | Pola kalimat cenderung seragam (Subjek-Predikat-Keterangan standar). | Ritme dinamis dan berirama; memadukan kalimat pendek berbobot dengan kalimat deskriptif yang santai. |
| **Kehangatan & Keterlibatan Pembaca** | Netral-informatif seperti ensiklopedia desain atau buku panduan arsitektur. | Sangat hangat, mengajak pembaca berdialog dan merasakan ruang secara nyata (*immersive magazine experience*). |
| **Keberadaan Diksi Kaku / Translationese** | Masih ada sisa diksi kaku (*"penegasan struktural"*, *"tekstur taktil asli"*, *"kekosongan steril"*). | **Hampir nihil.** Digantikan frasa visual alami (*"penegas visual"*, *"tekstur asli yang terasa nyata saat disentuh"*, *"merengkuh penghuninya"*). |
| **Akurasi Fakta & Standar Teknis** | 100% akurat terhadap rujukan riset. | **100% akurat terhadap rujukan riset** (60-30-10, low-profile, 2700K-3000K, sheer curtain, open-pore, Wabi-Sabi/Hygge, Ma). |
| **Panjang Naskah** | 1.480 kata | 1.608 kata (panjang artikel majalah komprehensif tanpa terasa bertele-tele). |
| **Efisiensi Token Prompt** | 7.544 tokens input | **831 tokens input (hemat ~9x)**. |

---

## 6. Kelemahan yang Teramati pada Kedua Versi

1. **Kelemahan Versi A (Heavy Prompt):**
   - Prompt yang terlalu sarat aturan negatif (*"dilarang ini, dilarang itu"*) membuat model AI menulis secara defensif, sehingga kalimatnya cenderung terdengar seperti laporan kepatuhan teknis daripada bacaan santai akhir pekan.
   - Istilah-istilah dalam instruksi (*"penegasan struktural"*, *"tekstur taktil asli"*) kerap bocor secara harfiah ke dalam naskah.

2. **Kelemahan Versi B (Light Prompt):**
   - Paragraf pembuka menggunakan gaya retoris klasik majalah (*"Pernahkah Anda melangkah..."*). Meskipun sangat menarik minat pembaca (*engaging*), gaya ini tidak langsung mendefinisikan istilah Japandi di kalimat nomor 1 (definisi baru muncul di paragraf 3).
   - Sedikit melampaui batas atas target kata (1.608 kata vs target 1.500 kata), meskipun tetap dalam batas toleransi wajar (+7%).

---

## 7. Instruksi Peninjauan bagi Pemilik (Owner Reading Review)

Kedua naskah mentah lengkap tersedia untuk dibaca langsung secara berdampingan:

* 📖 **Baca Naskah Versi A (Heavy Prompt — 1.480 kata):**  
  [`scripts/content-bootstrap/trials/gemini-3-8-flash-raw-joko.md`](file:///c:/Users/Fanto/Desktop/antigravity/rancangloka/rancangloka-astro/scripts/content-bootstrap/trials/gemini-3-8-flash-raw-joko.md)
* 📖 **Baca Naskah Versi B (Light Prompt — 1.608 kata):**  
  [`scripts/content-bootstrap/trials/gemini-3-8-flash-light-prompt-raw.md`](file:///c:/Users/Fanto/Desktop/antigravity/rancangloka/rancangloka-astro/scripts/content-bootstrap/trials/gemini-3-8-flash-light-prompt-raw.md)

*Catatan: Sesuai protokol keselamatan, kami tidak mendeklarasikan pemenang permanen. Pemilik dipersilakan menilai rasa bahasa dari kedua naskah tersebut untuk menentukan arah arsitektur prompt Joko selanjutnya.*
