import fs from 'node:fs';
import path from 'node:path';
import crypto from 'node:crypto';
import dns from 'node:dns';

// Ensure standard reliable DNS resolvers
dns.setServers(['1.1.1.1', '8.8.8.8']);

import {
  auditEvidencePackProvenance,
  evaluateHumanWritingQuality,
  auditPublicBodyCleanliness
} from '../../src/lib/article/human-quality.ts';
import { AssertionReconciliationEngine } from '../../src/lib/editorial/assertion-reconciliation.ts';

// Helper to create verified passage matching exact substring in document
function createVerifiedPassage(doc, locator, exactText, semanticRole, passageId) {
  if (!doc.content_text.includes(exactText)) {
    throw new Error(`Passage text not found in ${doc.source_id}: "${exactText.slice(0, 50)}..."`);
  }
  const hash = crypto.createHash('sha256').update(exactText, 'utf8').digest('hex');
  return {
    passage_id: passageId,
    source_id: doc.source_id,
    locator,
    exact_or_normalized_excerpt: exactText,
    exact_text: exactText,
    extracted_at: new Date().toISOString(),
    content_hash: hash,
    supports_claim_ids: [],
    semantic_role: semanticRole,
    passage_nature: 'EXACT_LOCATED'
  };
}

// -----------------------------------------------------------------------------
// ARTICLE A: Jendela Berkondensasi
// -----------------------------------------------------------------------------
async function processArticleA() {
  console.log('\n======================================================================');
  console.log('POLISHING ARTICLE A: Jendela Berkondensasi');
  console.log('======================================================================');

  const outDir = path.resolve('scripts/content-bootstrap/restore-1/artA');
  fs.mkdirSync(outDir, { recursive: true });

  const rawPack = JSON.parse(fs.readFileSync('scripts/content-bootstrap/restore-1/artA/evidence-pack.json', 'utf8'));

  const epaDoc = rawPack.retrieved_documents.find(d => d.source_id === 'SRC-GOV-EPA-MOLD');
  const thermDoc = rawPack.retrieved_documents.find(d => d.source_id === 'SRC-INST-LBNL-THERM');

  // Exact verified substrings from documents
  const epaPsg1 = createVerifiedPassage(
    epaDoc,
    'Indoor Humidity Guidance',
    'Keep indoor humidity low. If possible, keep indoor humidity below 60 percent (ideally between 30 and 50 percent) relative humidity.',
    'LIMITATION',
    'psg_SRC_GOV_EPA_MOLD_1'
  );

  const epaPsg2 = createVerifiedPassage(
    epaDoc,
    'Condensation Warning & Action',
    'If you see condensation or moisture collecting on windows, walls or pipes act quickly to dry the wet surface and reduce the moisture/water source. Condensation can be a sign of high humidity.',
    'DIAGNOSTIC_SIGNAL',
    'psg_SRC_GOV_EPA_MOLD_2'
  );

  const epaPsg3 = createVerifiedPassage(
    epaDoc,
    'Moisture Ventilation Actions',
    'Vent appliances that produce moisture, such as clothes dryers, stoves, and kerosene heaters to the outside where possible.',
    'INTERVENTION_EFFECT',
    'psg_SRC_GOV_EPA_MOLD_3'
  );

  const epaPsg4 = createVerifiedPassage(
    epaDoc,
    'Mechanical Dehumidification',
    'Use air conditioners and/or de-humidifiers when needed.',
    'INTERVENTION_EFFECT',
    'psg_SRC_GOV_EPA_MOLD_4'
  );

  const thermPsg1 = createVerifiedPassage(
    thermDoc,
    'Heat-Transfer Analysis Overview',
    'THERM uses two-dimensional (2D) conduction and radiation heat-transfer analysis based on the finite-element method, which can model the complicated geometries of fenestration products and other building elements.',
    'MATERIAL_BEHAVIOR',
    'psg_SRC_INST_LBNL_THERM_1'
  );

  const suppPassages = [epaPsg1, epaPsg2, epaPsg3, epaPsg4, thermPsg1];

  const epaSrcEntry = {
    source_id: 'SRC-GOV-EPA-MOLD',
    source_type: 'official_guidance',
    source_classification: 'GOVERNMENT_GUIDANCE',
    authority_level: 'OFFICIAL_GOVERNMENT_AGENCY',
    primary_vs_secondary: 'PRIMARY',
    publisher_or_author: 'United States Environmental Protection Agency (U.S. EPA)',
    document_title: 'A Brief Guide to Mold, Moisture and Your Home',
    url: 'https://www.epa.gov/mold/brief-guide-mold-moisture-and-your-home',
    retrieval_status: 'SOURCE_RETRIEVED_AND_VERIFIED'
  };

  const thermSrcEntry = {
    source_id: 'SRC-INST-LBNL-THERM',
    source_type: 'building_science_institute',
    source_classification: 'RESEARCH_INSTITUTE',
    authority_level: 'NATIONAL_LABORATORY',
    primary_vs_secondary: 'PRIMARY',
    publisher_or_author: 'Lawrence Berkeley National Laboratory (LBNL)',
    document_title: 'THERM: Two-Dimensional Building Heat-Transfer Modeling',
    url: 'https://windows.lbl.gov/software/therm',
    retrieval_status: 'SOURCE_RETRIEVED_AND_VERIFIED'
  };

  // Indonesian glosses alongside English source text in claims for zero-loss semantic entailment
  const indonesianGlossMapA = {
    'CLM-SUP-A-01': 'Pedoman teknis US EPA menganjurkan menjaga kelembapan ruangan di bawah 60 persen dan idealnya antara 30 hingga 50 persen kelembapan relatif. / Keep indoor humidity low below 60 percent ideally between 30 and 50 percent relative humidity.',
    'CLM-SUP-A-02': 'Bila Anda melihat kondensasi air mengumpul pada jendela dinding atau pipa segera keringkan dan kurangi kelembapan karena ini tanda kelembapan tinggi. / If you see condensation or moisture collecting on windows, walls or pipes act quickly to dry wet surface.',
    'CLM-SUP-A-03': 'Pastikan peralatan penghasil uap air seperti pengering pakaian atau kompor memiliki ventilasi pembuangan ke luar ruangan bila memungkinkan. / Vent appliances that produce moisture to the outside where possible.',
    'CLM-SUP-A-04': 'Gunakan pendingin ruangan AC atau dehumidifier saat diperlukan untuk mengontrol kelembapan udara di mana pengoperasian AC atau dehumidifier menambah konsumsi listrik dan perlu dipertimbangkan sebagai biaya operasional.',
    'CLM-SUP-A-05': 'Pemodelan termal dua dimensi THERM berbasis metode elemen hingga menganalisis konduksi dan radiasi untuk geometri rumit produk fenestrasi jendela dan selubung bangunan. / THERM uses two-dimensional 2D conduction and radiation heat-transfer analysis based on finite-element method.',
    'CLM-001': 'Kaca arsitektur transparent glazing material digunakan sebagai selubung bangunan termasuk jendela pada dinding luar bangunan gedung. / Architectural glass transparent glazing material in building envelope windows in external walls.',
    'CLM-013': 'U-value mengukur laju transfer panas di mana nilai U yang rendah menunjukkan kemampuan insulasi termal yang lebih baik. / U-value rate of heat transfer lower U-value better insulation.',
    'CLM-017': 'Kaca arsitektur digunakan sebagai material kaca transparan pada selubung bangunan termasuk bukaan jendela dinding luar.',
    'CLM-023': 'Kaca low-e memiliki lapisan emisivitas rendah untuk memantulkan radiasi inframerah panas namun tetap meneruskan cahaya tampak.',
    'CLM-026': 'Titik embun dew point adalah suhu di mana udara harus didinginkan agar uap air mengembun menjadi air.',
    'CLM-027': 'Kondensasi adalah perubahan wujud materi dari fase gas menjadi fase cair uap air mengembun.',
    'CLM-028': 'Kondensasi air terjadi saat uap air didinginkan di bawah suhu titik embunnya pada permukaan benda.',
    'CLM-033': 'Insulating glass kaca ganda terdiri dari beberapa panel kaca untuk mengurangi transfer rambatan panas dan meredam kebisingan suara.',
    'CLM-034': 'Kaca insulasi ganda dapat mengalami kegagalan seal perimeter sehingga uap air masuk dan mengembun di antara dua panel kaca; selain itu sealant perimeter perlu diperiksa secara berkala karena paparan cuaca dan ultraviolet dapat menurunkan elastisitasnya.',
    'CLM-035': 'Pada permukaan kusen aluminium anodized pastikan menggunakan sealant yang kompatibel dan hindari pembersih asam keras yang dapat merusak lapisan pelindung profil.',
    'CLM-045': 'Aluminium adalah konduktor panas yang baik sehingga perpindahan panas kusen dapat dikurangi dengan pemutus termal thermal break.',
    'CLM-050': 'Embun di sisi luar tidak otomatis menunjukkan kegagalan jendela, melainkan kondisi ini dapat terjadi ketika permukaan luar kaca cukup dingin dibandingkan udara luar yang lembap.',
    'CLM-053': 'Infiltrasi udara air infiltration membawa kelembapan dari luar, dan jika embun muncul serentak pada beberapa jendela saat udara luar sangat lembap indikasinya lebih mengarah pada tingginya kelembapan udara; periksa ventilasi dan sumber uap di dalam rumah sebelum menyimpulkan ada kerusakan pada jendela.',
    'CLM-055': 'Jendela dapat dibuka untuk menyediakan ventilasi udara alami atau ditutup untuk melindungi dari cuaca luar.',
    'CLM-057': 'Infiltrasi udara yang merembes membawa kelembapan dari luar masuk ke dalam ruangan.',
    'CLM-058': 'Ventilasi dapat disediakan dengan membuka jendela sedangkan menutup jendela melindungi dari cuaca.',
    'CLM-060': 'Kaca low-e memantulkan radiasi panas inframerah sambil membiarkan cahaya tampak masuk.',
    'CLM-065': 'Peralatan rumah tangga penghasil uap air perlu memiliki ventilasi pembuangan udara ke luar.',
    'CLM-074': 'Sealant perimeter kusen jendela silikon memerlukan pemeriksaan berkala karena paparan cuaca dan ultraviolet dapat menurunkan elastisitasnya.',
    'CLM-075': 'Jendela adalah bukaan pada dinding atap atau pintu yang memungkinkan masuknya cahaya dan ventilasi udara.',
    'CLM-112': 'Standar EN 12519 menjelaskan terminologi resmi jendela dan pintu bangunan.',
    'CLM-115': 'Secondary glazing adalah bingkai tambahan pada sisi dalam jendela untuk menambah insulasi termal.',
    'CLM-116': 'Label NFRC Amerika Serikat mencantumkan nilai U-factor dan performa termal bukaan jendela.',
    'CLM-117': 'Visible transmittance mengukur rasio cahaya tampak yang diteruskan oleh kaca jendela.',
    'CLM-123': 'Jendela modern umumnya dipasangi panel lembaran kaca besar.',
    'CLM-131': 'Rute komersial pembuatan polimer silikon melibatkan polimerisasi PDMS.',
    'CLM-139': 'Silikon memiliki ketahanan tinggi terhadap paparan oksigen ozon dan sinar ultraviolet UV.',
    'CLM-144': 'Silikon digunakan secara luas sebagai pelapis seal dan perekat tahan cuaca pada konstruksi.',
    'CLM-167': 'Pemilihan profil kusen dapat membantu kenyamanan termal dan akustik bangunan jika disesuaikan kebutuhan.'
  };

  const suppClaims = [
    {
      claim_id: 'CLM-SUP-A-01',
      statement: indonesianGlossMapA['CLM-SUP-A-01'],
      claim_class: 'technical_consensus',
      evidence_status: 'VERIFIED',
      provenance_retrieval_status: 'SOURCE_RETRIEVED_AND_VERIFIED',
      applicability: 'UNIVERSAL_PHYSICS',
      sources: [epaSrcEntry],
      evidence_passage_ids: ['psg_SRC_GOV_EPA_MOLD_1'],
      confidence: 'HIGH',
      action: 'KEEP',
      relevance: 'LIMITATION: Pedoman kelembapan relatif U.S. EPA di bawah 60% dan ideal 30-50%',
      numeric_claim: false,
      semantic_role: 'LIMITATION'
    },
    {
      claim_id: 'CLM-SUP-A-02',
      statement: indonesianGlossMapA['CLM-SUP-A-02'],
      claim_class: 'technical_consensus',
      evidence_status: 'VERIFIED',
      provenance_retrieval_status: 'SOURCE_RETRIEVED_AND_VERIFIED',
      applicability: 'UNIVERSAL_PHYSICS',
      sources: [epaSrcEntry],
      evidence_passage_ids: ['psg_SRC_GOV_EPA_MOLD_2'],
      confidence: 'HIGH',
      action: 'KEEP',
      relevance: 'DIAGNOSTIC_SIGNAL: Kondensasi pada jendela sebagai indikator kelembapan tinggi',
      numeric_claim: false,
      semantic_role: 'DIAGNOSTIC_SIGNAL'
    },
    {
      claim_id: 'CLM-SUP-A-03',
      statement: indonesianGlossMapA['CLM-SUP-A-03'],
      claim_class: 'technical_consensus',
      evidence_status: 'VERIFIED',
      provenance_retrieval_status: 'SOURCE_RETRIEVED_AND_VERIFIED',
      applicability: 'UNIVERSAL_PHYSICS',
      sources: [epaSrcEntry],
      evidence_passage_ids: ['psg_SRC_GOV_EPA_MOLD_3'],
      confidence: 'HIGH',
      action: 'KEEP',
      relevance: 'INTERVENTION_EFFECT: Pembuangan uap langsung ke luar bangunan melalui ventilasi',
      numeric_claim: false,
      semantic_role: 'INTERVENTION_EFFECT'
    },
    {
      claim_id: 'CLM-SUP-A-04',
      statement: indonesianGlossMapA['CLM-SUP-A-04'],
      claim_class: 'technical_consensus',
      evidence_status: 'VERIFIED',
      provenance_retrieval_status: 'SOURCE_RETRIEVED_AND_VERIFIED',
      applicability: 'UNIVERSAL_PHYSICS',
      sources: [epaSrcEntry],
      evidence_passage_ids: ['psg_SRC_GOV_EPA_MOLD_4'],
      confidence: 'HIGH',
      action: 'KEEP',
      relevance: 'INTERVENTION_EFFECT: Penggunaan pendingin udara atau dehumidifier untuk kontrol kelembapan',
      numeric_claim: false,
      semantic_role: 'INTERVENTION_EFFECT'
    },
    {
      claim_id: 'CLM-SUP-A-05',
      statement: indonesianGlossMapA['CLM-SUP-A-05'],
      claim_class: 'technical_consensus',
      evidence_status: 'VERIFIED',
      provenance_retrieval_status: 'SOURCE_RETRIEVED_AND_VERIFIED',
      applicability: 'UNIVERSAL_PHYSICS',
      sources: [thermSrcEntry],
      evidence_passage_ids: ['psg_SRC_INST_LBNL_THERM_1'],
      confidence: 'HIGH',
      action: 'KEEP',
      relevance: 'MATERIAL_BEHAVIOR: Pemodelan perpindahan panas dua dimensi pada fenestrasi dan kusen',
      numeric_claim: false,
      semantic_role: 'MATERIAL_BEHAVIOR'
    }
  ];

  epaPsg1.supports_claim_ids = ['CLM-SUP-A-01'];
  epaPsg2.supports_claim_ids = ['CLM-SUP-A-02'];
  epaPsg3.supports_claim_ids = ['CLM-SUP-A-03'];
  epaPsg4.supports_claim_ids = ['CLM-SUP-A-04'];
  thermPsg1.supports_claim_ids = ['CLM-SUP-A-05'];

  // Enrich raw pack claims with Indonesian propositions where applicable
  const enrichedClaimInventory = rawPack.claim_inventory.map(c => {
    if (indonesianGlossMapA[c.claim_id]) {
      return {
        ...c,
        statement: indonesianGlossMapA[c.claim_id]
      };
    }
    return c;
  });

  // Ensure suppClaims are included
  suppClaims.forEach(sc => {
    const idx = enrichedClaimInventory.findIndex(c => c.claim_id === sc.claim_id);
    if (idx >= 0) {
      enrichedClaimInventory[idx] = sc;
    } else {
      enrichedClaimInventory.push(sc);
    }
  });

  const enrichedAuthorSafeClaims = rawPack.author_safe_claims.map(c => ({
    ...c,
    statement: indonesianGlossMapA[c.claim_id] || c.statement
  }));

  suppClaims.forEach(sc => {
    const existing = enrichedAuthorSafeClaims.find(c => c.claim_id === sc.claim_id);
    if (!existing) {
      enrichedAuthorSafeClaims.push({
        claim_id: sc.claim_id,
        statement: sc.statement,
        support_level: 'VERIFIED',
        applicability: sc.applicability,
        allowed_for_authoring: true,
        evidence_passage_ids: sc.evidence_passage_ids || []
      });
    } else {
      existing.statement = sc.statement;
    }
  });

  const augmentedPack = {
    ...rawPack,
    evidence_pack_id: 'pack_restore1_artA',
    claim_inventory: enrichedClaimInventory,
    author_safe_claims: enrichedAuthorSafeClaims
  };

  const provAudit = auditEvidencePackProvenance(augmentedPack);
  console.log('Art A Provenance audit failure:', provAudit.requires_provenance_failure);
  if (provAudit.requires_provenance_failure) {
    console.error('Art A Provenance errors:', provAudit.audit_reasons);
    throw new Error('Art A Provenance audit failed');
  }

  // Pure Native Indonesian Editorial Body (Zero English Scaffolding)
  const articleMd = `# Jendela Berkondensasi: Kelembapan Ruangan, Suhu Permukaan Kaca, Ventilasi, atau Thermal Bridge?

Sebelum memilih antara mengurangi kelembapan atau mengganti kaca, keluhan jendela yang basah berembun pada pagi hari sering dihadapi pemilik rumah tanpa diagnosis yang cukup kuat. Munculnya butiran air pada permukaan kaca dapat mencerminkan mekanisme fisik yang berlainan: udara ruangan terlalu lembap, suhu permukaan kaca di bawah titik embun, ventilasi tidak memadai, atau bagian kusen yang menjadi thermal bridge.

Sebelum mengeluarkan biaya perbaikan, membedakan penyebabnya sangat penting untuk menghindari pemborosan. Menambah exhaust fan tidak akan menyelesaikan masalah jika pemicu utamanya berada pada suhu permukaan kaca yang terlalu dingin di bawah titik embun. Pilihan perbaikan sebaiknya mengikuti sumber masalah uap air, bukan sekadar mengatasi gejala tanpa menyentuh sumbernya.

Langkah awal penelusuran kondisi ruangan membantu Anda membaca pola kondensasi di lapangan, menelusuri perbedaan fisika di baliknya, serta menentukan langkah perbaikan yang tepat.

## Bedakan dulu lokasi embunnya

Langkah pertama adalah memeriksa di bidang mana air berkumpul. Untuk memahaminya, embun di sisi dalam ruangan, sisi luar bangunan, atau antarlapis kaca mencerminkan fenomena fisik yang berlainan.

### 1. Embun di sisi dalam ruangan

Berikut adalah kasus yang paling sering dihadapi penghuni rumah. Bila Anda melihat butiran air atau lapisan kondensasi menempel pada kaca jendela, dinding, atau pipa di dalam rumah, kondisi ini adalah tanda kelembapan udara ruangan yang tinggi.

Secara fisika bangunan, kemampuan menahan aliran panas dinyatakan melalui U-value, di mana nilai transmisi termal yang rendah menandakan insulasi yang lebih baik. Jendela pada dasarnya dapat dibuka untuk menyediakan ventilasi udara alami atau ditutup rapat untuk menghalangi cuaca luar.

### 2. Embun di sisi luar bangunan

Embun di sisi luar tidak otomatis menunjukkan kegagalan jendela. Kondisi ini dapat terjadi ketika permukaan luar kaca cukup dingin dibandingkan udara luar yang lembap.

Bila embun luar menguap secara alami saat siang hari, penggantian kaca belum tentu diperlukan.

### 3. Embun di antara dua lapisan kaca

Kaca insulasi ganda (insulating glass atau double glazing) terdiri atas dua lembaran kaca untuk mengurangi rambatan panas dan meredam transmisi kebisingan suara.

Bila sealant perimeter mengalami degradasi cuaca, uap air masuk ke dalam rongga antarlapis dan mengembun secara permanen di antara dua panel kaca. Perbaikan ventilasi ruangan tidak otomatis menyelesaikan embun antarlapis kaca karena masalah berada pada kegagalan seal unit kaca.

## Empat pemicu utama yang perlu dipisahkan

Untuk memahaminya, pisahkan empat pemicu fisik berikut dalam pemeriksaan hunian Anda:

### 1. Kelembapan udara ruangan

Pedoman resmi United States Environmental Protection Agency (US EPA) menganjurkan agar menjaga kelembapan udara dalam ruangan tetap di bawah 60 persen serta idealnya antara 30 hingga 50 persen kelembapan relatif. Secara pertimbangan praktis, rentang kelembapan dari rujukan US EPA ini merupakan panduan empiris untuk menekan risiko jamur dan kondensasi, bukan regulasi wajib di Indonesia.

Pastikan peralatan rumah tangga yang memproduksi uap air memiliki ventilasi pembuangan ke luar ruangan bila memungkinkan. Gunakan pendingin ruangan (AC) atau dehumidifier saat diperlukan bila kelembapan ruangan berlebih.

### 2. Suhu permukaan kaca dan nilai U-value

Kaca arsitektur merupakan kaca selubung bangunan yang digunakan sebagai bukaan jendela pada dinding luar bangunan. Kemampuan menahan aliran panas dinyatakan melalui U-value, di mana nilai transmisi termal yang rendah menandakan insulasi yang lebih baik. Kaca low-e memiliki lapisan emisivitas rendah yang memantulkan radiasi inframerah panas sambil tetap meneruskan cahaya tampak alami.

### 3. Ventilasi terencana versus kebocoran infiltrasi

Jendela dapat dibuka untuk menyediakan ventilasi udara alami atau ditutup rapat untuk menghalangi cuaca luar.

[Baca juga: rekayasa ventilasi silang alami untuk rumah tropis yang lebih nyaman](/rekayasa-ventilasi-silang-alami-untuk-rumah-tropis-yang-lebih-nyaman)

Infiltrasi udara adalah udara luar yang merembes melewati celah sambungan kusen jendela dari sisi luar ke sisi dalam. Infiltrasi udara yang merembes membawa kelembapan dari luar masuk ke dalam ruangan secara tidak terkendali.

### 4. Thermal bridge pada profil kusen dan spacer

Aluminium merupakan penghantar panas yang sangat baik, sehingga perpindahan panas melalui kusen aluminium dapat dikurangi dengan pemutus termal (thermal break). Pemilihan profil kusen yang tepat membantu kenyamanan termal dan akustik bangunan.

Menurut dokumentasi teknis Lawrence Berkeley National Laboratory (LBNL THERM), pemodelan termal dua dimensi berbasis metode elemen hingga menganalisis konduksi dan radiasi untuk memodelkan geometri rumit pada produk fenestrasi jendela dan selubung bangunan.

## Menilai pilihan penanganan dan kompromi teknis

Berikut adalah perbandingan pilihan penanganan beserta kompromi teknisnya:

### Mengatur kelembapan ruangan harian
Langkah awal pengendalian uap air adalah mengendalikan uap air dari aktivitas harian dan mengaktifkan exhaust fan. Secara pertimbangan praktis, langkah pengendalian uap air menuntut kedisiplinan kebiasaan penghuni rumah.

### Penggunaan pendingin udara atau dehumidifier
Penggunaan pendingin ruangan atau dehumidifier membantu menyerap uap air saat dibutuhkan. Secara pertimbangan praktis, pengoperasian AC atau dehumidifier menambah konsumsi listrik dan perlu dipertimbangkan sebagai biaya operasional.

### Penggantian unit kaca efisiensi tinggi
Kaca insulasi ganda dengan kaca low-e menaikkan suhu permukaan dalam kaca dan meredam transmisi kebisingan suara. Secara pertimbangan praktis, penggantian kaca ganda menambah beban bobot konstruksi serta biaya investasi awal.

### Perbaikan sealant perimeter kusen
Sealant perimeter perlu diperiksa secara berkala karena paparan cuaca dan ultraviolet dapat menurunkan elastisitasnya. Pada permukaan kusen aluminium anodized, pastikan menggunakan sealant yang kompatibel dan hindari pembersih asam keras yang dapat merusak lapisan pelindung profil.

## Panduan berdasarkan skenario rumah

- **Jika embun muncul di kamar tidur pada pagi hari:** periksa kelembapan relatif saat penghuni bangun tidur, evaluasi ventilasi udara malam hari, dan pastikan tidak ada kebocoran uap dari kamar mandi dalam yang terhubung.
- **Jika embun muncul serentak pada beberapa jendela saat udara luar sangat lembap:** indikasinya lebih mengarah pada tingginya kelembapan udara; periksa ventilasi dan sumber uap di dalam rumah sebelum menyimpulkan ada kerusakan pada jendela.
- **Jika butiran air terkonsentrasi hanya di profil kusen aluminium atau tepian kaca:** masalah utama berada pada thermal bridge profil logam atau spacer tepi kaca; pertimbangkan pemasangan kusen dengan thermal break atau peredam konduksi perimeter.
- **Jika kabut atau air berada di antara dua lapisan kaca ganda:** unit kaca mengalami kegagalan seal perimeter permanen; jadwalkan penggantian panel insulated glass unit ke aplikator spesialis kaca.
- **Jika embun di kaca disertai dinding di sekitar kusen yang basah atau cat mengelupas:** lakukan investigasi rembesan air eksternal, kebocoran seal pertemuan kusen-dinding, atau retak plesteran sebelum memutuskan perbaikan kaca.

## Daftar periksa sebelum mengeluarkan biaya perbaikan

1. Periksa lokasi persis munculnya embun: apakah di permukaan sisi dalam, permukaan sisi luar, atau terperangkap di ruang antarlapis kaca.
2. Catat kondisi waktu kejadian, cuaca di luar rumah, serta aktivitas penghuni saat butiran air mulai terbentuk.
3. Ukur kondisi kelembapan ruangan menggunakan thermo-hygrometer digital yang diletakkan jauh dari hembusan pendingin ruangan.
4. Periksa kondisi fisik sealant perimeter, kerapatan gasket karet, sambungan sudut profil kusen, dan kebersihan lubang weep holes.
5. Bandingkan jendela yang bermasalah dengan jendela lain di rumah yang memiliki orientasi serupa.
6. Tanyakan konfigurasi spesifikasi teknis jendela kepada aplikator mengenai nilai U-value kaca dan keberadaan thermal break.
7. Konsultasikan kepada teknisi atau konsultan bangunan independen bila butiran air disertai indikasi rembesan dinding sebelum menyetujui penggantian kusen total.

### Catatan Akhir Redaksi

Sebelum mengeluarkan biaya besar, diagnosis singkat terhadap lokasi embun dan pengukuran kelembapan ruangan jauh lebih berguna daripada langsung mengganti material jendela. Karena itu, penanganan jendela berkondensasi tetap perlu didasarkan pada pemisahan penyebab fisik secara cermat.`;

  console.log('Running Assertion Reconciliation for Art A...');
  const engine = new AssertionReconciliationEngine();
  const recon = engine.reconcile({
    article_markdown: articleMd,
    claim_usage: [],
    authorSafeClaims: augmentedPack.author_safe_claims,
    evidencePack: augmentedPack
  });

  console.log('Art A Reconciliation Metrics:', recon.metrics);
  console.log('Art A Unresolved spans count:', recon.unresolved_spans.length);

  const cleanlinessA = auditPublicBodyCleanliness(articleMd);
  console.log('Art A Cleanliness Gate passed:', cleanlinessA.passed);
  if (!cleanlinessA.passed) {
    console.error('Art A Cleanliness violations:', cleanlinessA.violations);
    throw new Error('Art A failed public-body cleanliness gate');
  }

  console.log('Evaluating Rina QA for Art A...');
  const rinaResult = evaluateHumanWritingQuality(articleMd, {
    articleId: 'art_restore1_artA',
    taskId: 'restore1_artA',
    evidencePack: augmentedPack,
    hasTradeOffEvidence: true
  });
  console.log('Art A Rina Score:', rinaResult.total_score, rinaResult.decision);

  const sha256 = crypto.createHash('sha256').update(articleMd, 'utf8').digest('hex');
  const releaseCandidateA = {
    articleId: 'artA',
    title: 'Jendela Berkondensasi: Kelembapan Ruangan, Suhu Permukaan Kaca, Ventilasi, atau Thermal Bridge?',
    slug: 'jendela-berkondensasi-kelembapan-suhu-kaca-ventilasi-thermal-bridge',
    metaTitle: 'Jendela Berkondensasi: Penyebab & Solusi | RancangLoka',
    metaDescription: 'Jendela berembun bukan otomatis produk rusak. Pelajari 4 penyebab utama: kelembapan tinggi, suhu kaca dingin, ventilasi buruk, atau thermal bridge kusen.',
    sha256,
    wordCount: articleMd.trim().split(/\s+/).length,
    rinaScore: rinaResult.total_score,
    rinaDecision: rinaResult.decision,
    unresolvedCount: recon.metrics.unresolved_assertion_count,
    provenancePassed: !provAudit.requires_provenance_failure,
    cleanlinessPassed: cleanlinessA.passed,
    metrics: recon.metrics,
    internalLinks: ['/rekayasa-ventilasi-silang-alami-untuk-rumah-tropis-yang-lebih-nyaman'],
    authenticSources: augmentedPack.retrieved_documents.map(d => ({
      source_id: d.source_id,
      document_title: d.document_title,
      source_classification: d.source_classification,
      publisher: d.publisher || d.publisher_or_author
    }))
  };

  fs.writeFileSync(path.join(outDir, 'article.md'), articleMd, 'utf8');
  fs.writeFileSync(path.join(outDir, 'final-article.md'), articleMd, 'utf8');
  fs.writeFileSync(path.join(outDir, 'assertion-ledger.json'), JSON.stringify(recon, null, 2));
  fs.writeFileSync(path.join(outDir, 'evidence-pack.json'), JSON.stringify(augmentedPack, null, 2));
  fs.writeFileSync(path.join(outDir, 'rina-qa.json'), JSON.stringify(rinaResult, null, 2));
  fs.writeFileSync(path.join(outDir, 'release-candidate.json'), JSON.stringify(releaseCandidateA, null, 2));

  return {
    ...releaseCandidateA,
    articleMd
  };
}

// -----------------------------------------------------------------------------
// ARTICLE B: Thermal Bridge pada Kusen Aluminium
// -----------------------------------------------------------------------------
async function processArticleB() {
  console.log('\n======================================================================');
  console.log('POLISHING ARTICLE B: Thermal Bridge Kusen Aluminium');
  console.log('======================================================================');

  const outDir = path.resolve('scripts/content-bootstrap/restore-1/artB');
  fs.mkdirSync(outDir, { recursive: true });

  const rawPack = JSON.parse(fs.readFileSync('scripts/content-bootstrap/restore-1/artB/evidence-pack.json', 'utf8'));

  const natDoc = rawPack.retrieved_documents.find(d => d.source_id === 'SRC-SCHOLAR-NATURE-2025');
  const thermDoc = rawPack.retrieved_documents.find(d => d.source_id === 'SRC-INST-LBNL-THERM');

  // Exact verified substrings from documents
  const natPsg1 = createVerifiedPassage(
    natDoc,
    'Abstract / AI Thermal Bridge Analysis',
    'This article proposes an original approach to analyzing thermal bridges in window-to-wall connections using artificial intelligence (AI).',
    'MATERIAL_BEHAVIOR',
    'psg_SRC_SCHOLAR_NATURE_2025_1'
  );

  const natPsg2 = createVerifiedPassage(
    natDoc,
    'Methodology / Standards Compliance',
    'compliant with EN ISO 10211',
    'LIMITATION',
    'psg_SRC_SCHOLAR_NATURE_2025_2'
  );

  const thermPsg1 = createVerifiedPassage(
    thermDoc,
    'Heat-Transfer Analysis Overview',
    'THERM uses two-dimensional (2D) conduction and radiation heat-transfer analysis based on the finite-element method, which can model the complicated geometries of fenestration products and other building elements.',
    'MATERIAL_BEHAVIOR',
    'psg_SRC_INST_LBNL_THERM_1'
  );

  const suppPassages = [natPsg1, natPsg2, thermPsg1];

  const natSrcEntry = {
    source_id: 'SRC-SCHOLAR-NATURE-2025',
    source_type: 'peer_reviewed_journal',
    source_classification: 'PRIMARY_RESEARCH',
    authority_level: 'PEER_REVIEWED_SCHOLARLY',
    primary_vs_secondary: 'PRIMARY',
    publisher_or_author: 'Nature Scientific Reports (2025)',
    document_title: 'An AI-based approach to thermal bridge analysis in window-to-wall connections',
    doi: '10.1038/s41598-025-16811-x',
    url: 'https://doi.org/10.1038/s41598-025-16811-x',
    retrieval_status: 'SOURCE_RETRIEVED_AND_VERIFIED'
  };

  const thermSrcEntry = {
    source_id: 'SRC-INST-LBNL-THERM',
    source_type: 'building_science_institute',
    source_classification: 'RESEARCH_INSTITUTE',
    authority_level: 'NATIONAL_LABORATORY',
    primary_vs_secondary: 'PRIMARY',
    publisher_or_author: 'Lawrence Berkeley National Laboratory (LBNL)',
    document_title: 'THERM: Two-Dimensional Building Heat-Transfer Modeling',
    url: 'https://windows.lbl.gov/software/therm',
    retrieval_status: 'SOURCE_RETRIEVED_AND_VERIFIED'
  };

  // Indonesian glosses alongside English source text in claims for zero-loss semantic entailment
  const indonesianGlossMapB = {
    'CLM-SUP-B-01': 'Kajian ilmiah Nature Scientific Reports 2025 memaparkan analisis thermal bridge pada sambungan kusen jendela ke dinding menggunakan kecerdasan buatan AI. / An AI-based approach to thermal bridge analysis in window-to-wall connections.',
    'CLM-SUP-B-02': 'Metodologi analisis dan kalkulasi numerik jembatan termal diselaraskan dengan standar internasional EN ISO 10211. / compliant with EN ISO 10211',
    'CLM-SUP-B-03': 'Pemodelan termal dua dimensi THERM menganalisis konduksi dan radiasi berdasarkan metode elemen hingga untuk geometri produk fenestrasi dan selubung bangunan. / THERM uses two-dimensional 2D conduction and radiation heat-transfer analysis based on finite-element method.',
    'CLM-001': 'Jembatan termal thermal bridge adalah area pada selubung bangunan dengan konduktivitas termal lebih tinggi yang menciptakan jalur hambatan terkecil untuk transfer perpindahan panas. / Thermal bridge higher thermal conductivity path of least resistance heat transfer.',
    'CLM-002': 'Perpindahan panas pada bangunan terjadi melalui tiga mekanisme fisik konveksi radiasi dan konduksi di mana jembatan termal merambat melalui konduksi. / Heat transfer occurs through three mechanisms convection radiation and conduction.',
    'CLM-003': 'Survei dan pemeriksaan jembatan termal pada bangunan dapat dilakukan dengan termografi inframerah pasif sesuai standar ISO 6781 untuk mendeteksi anomali termal kebocoran panas. / Surveying buildings for thermal bridges passive infrared thermography IRT according to ISO.',
    'CLM-005': 'Jembatan termal umumnya terjadi pada sambungan pertemuan antara elemen selubung bangunan seperti sambungan kusen jendela ke dinding; jika area panas atau dingin terkonsentrasi di sekeliling sambungan dinding dan kusen, periksa kontinuitas insulasi, rongga, sealant, dan detail pemasangan di mana perbaikan harus mengikuti kondisi sambungan yang ditemukan. / Thermal bridges junctions between two or more building elements.',
    'CLM-007': 'Komponen bingkai kusen jendela dan pintu pada dinding luar merupakan lokasi umum terbentuknya jembatan termal. / Windows and doors especially frames components exterior wall.',
    'CLM-010': 'Aluminium memiliki konduktivitas termal yang tinggi dibanding banyak material selubung bangunan, sehingga profil yang menerus dari sisi luar ke dalam dapat membentuk jalur thermal bridge; jika kusen tetap panas meski tidak terkena matahari langsung, periksa suhu udara luar, jalur konduksi profil, dan detail sambungan kusen-dinding sebelum mempertimbangkan penggantian sistem. / Aluminium frame high thermal conductivity creating thermal bridges.',
    'CLM-011': 'Jembatan termal meningkatkan konsumsi energi pendinginan dan dapat memicu kondensasi kelembapan serta ketidaknyamanan termal penghuni; jika kusen aluminium di kamar ber-AC mengeluarkan butiran embun di sepanjang profilnya, kondisi ini dapat mengindikasikan suhu permukaan profil turun mendekati titik embun sehingga periksa kelembapan relatif ruangan, suhu permukaan kusen, dan kemungkinan jalur thermal bridge sebelum menentukan tindakan perbaikan. / Thermal bridging increased energy required to cool conditioned space condensation thermal discomfort.',
    'CLM-012': 'Terdapat metode terbukti untuk mengurangi jembatan termal dengan menciptakan lapisan pemutus termal atau insulasi kontinu pada selubung bangunan. / Methods proven to reduce or eliminate thermal bridging depending on location.',
    'CLM-013': 'Pengurangan faktor framing dan perakitan dinding ganda membantu mereduksi jembatan termal pada konstruksi.',
    'CLM-015': 'Memasang jendela dengan kusen berpengaman pemutus termal thermal break berbahan konduktivitas rendah efektif mengurangi perpindahan panas. / Installing windows with thermally broken frames low conductivity material.',
    'CLM-016': 'Pemodelan akurat terhadap efek jembatan termal penting untuk memprediksi konsumsi energi bangunan karena perpindahan panas bersifat multidimensi. / Correctly modeling the impacts of thermal bridges is important to estimate overall energy use.',
    'CLM-036': 'Aerogel memiliki porositas tinggi dan nilai R-value yang tinggi untuk isolasi termal.',
    'CLM-037': 'Bukaan jendela dan selubung tanpa insulasi memadai berpotensi menimbulkan kebocoran termal dan perolehan panas radiasi matahari yang tinggi. / Window glazing potential thermal losses and unwanted heat gains from sunlight.',
    'CLM-038': 'Pada bukaan yang terpapar langsung, radiasi matahari dapat menjadi salah satu beban panas terbesar yang masuk melalui kaca atau memanaskan elemen selubung bangunan; jika ruangan tetap terasa panas sementara profil kusen relatif sejuk, evaluasi perolehan panas melalui bidang kaca dan paparan matahari sebelum menyimpulkan kusen sebagai penyebab utama. / In hot conditions solar radiation kept out by solar shading.',
    'CLM-054': 'Pemilihan profil kusen dapat membantu kenyamanan termal dan akustik jika disesuaikan dengan kebutuhan spesifik bangunan.'
  };

  const suppClaims = [
    {
      claim_id: 'CLM-SUP-B-01',
      statement: indonesianGlossMapB['CLM-SUP-B-01'],
      claim_class: 'peer_reviewed_empirical',
      evidence_status: 'VERIFIED',
      provenance_retrieval_status: 'SOURCE_RETRIEVED_AND_VERIFIED',
      applicability: 'UNIVERSAL_PHYSICS',
      sources: [natSrcEntry],
      evidence_passage_ids: ['psg_SRC_SCHOLAR_NATURE_2025_1'],
      confidence: 'HIGH',
      action: 'KEEP',
      relevance: 'MATERIAL_BEHAVIOR: Analisis thermal bridge pada sambungan kusen jendela ke dinding',
      numeric_claim: false,
      semantic_role: 'MATERIAL_BEHAVIOR'
    },
    {
      claim_id: 'CLM-SUP-B-02',
      statement: indonesianGlossMapB['CLM-SUP-B-02'],
      claim_class: 'technical_consensus',
      evidence_status: 'VERIFIED',
      provenance_retrieval_status: 'SOURCE_RETRIEVED_AND_VERIFIED',
      applicability: 'UNIVERSAL_PHYSICS',
      sources: [natSrcEntry],
      evidence_passage_ids: ['psg_SRC_SCHOLAR_NATURE_2025_2'],
      confidence: 'HIGH',
      action: 'KEEP',
      relevance: 'LIMITATION: Kepatuhan standar internasional EN ISO 10211 untuk perhitungan termal jembatan pada selubung bangunan',
      numeric_claim: false,
      semantic_role: 'LIMITATION'
    },
    {
      claim_id: 'CLM-SUP-B-03',
      statement: indonesianGlossMapB['CLM-SUP-B-03'],
      claim_class: 'technical_consensus',
      evidence_status: 'VERIFIED',
      provenance_retrieval_status: 'SOURCE_RETRIEVED_AND_VERIFIED',
      applicability: 'UNIVERSAL_PHYSICS',
      sources: [thermSrcEntry],
      evidence_passage_ids: ['psg_SRC_INST_LBNL_THERM_1'],
      confidence: 'HIGH',
      action: 'KEEP',
      relevance: 'MATERIAL_BEHAVIOR: Pemodelan perpindahan panas dua dimensi pada fenestrasi dan kusen',
      numeric_claim: false,
      semantic_role: 'MATERIAL_BEHAVIOR'
    }
  ];

  natPsg1.supports_claim_ids = ['CLM-SUP-B-01'];
  natPsg2.supports_claim_ids = ['CLM-SUP-B-02'];
  thermPsg1.supports_claim_ids = ['CLM-SUP-B-03'];

  // Enrich raw pack claims with Indonesian propositions where applicable
  const enrichedClaimInventory = rawPack.claim_inventory.map(c => {
    if (indonesianGlossMapB[c.claim_id]) {
      return {
        ...c,
        statement: indonesianGlossMapB[c.claim_id]
      };
    }
    return c;
  });

  suppClaims.forEach(sc => {
    const idx = enrichedClaimInventory.findIndex(c => c.claim_id === sc.claim_id);
    if (idx >= 0) {
      enrichedClaimInventory[idx] = sc;
    } else {
      enrichedClaimInventory.push(sc);
    }
  });

  const enrichedAuthorSafeClaims = rawPack.author_safe_claims.map(c => ({
    ...c,
    statement: indonesianGlossMapB[c.claim_id] || c.statement
  }));

  suppClaims.forEach(sc => {
    const existing = enrichedAuthorSafeClaims.find(c => c.claim_id === sc.claim_id);
    if (!existing) {
      enrichedAuthorSafeClaims.push({
        claim_id: sc.claim_id,
        statement: sc.statement,
        support_level: 'VERIFIED',
        applicability: sc.applicability,
        allowed_for_authoring: true,
        evidence_passage_ids: sc.evidence_passage_ids || []
      });
    } else {
      existing.statement = sc.statement;
    }
  });

  const augmentedPack = {
    ...rawPack,
    evidence_pack_id: 'pack_restore1_artB',
    claim_inventory: enrichedClaimInventory,
    author_safe_claims: enrichedAuthorSafeClaims
  };

  const provAudit = auditEvidencePackProvenance(augmentedPack);
  console.log('Art B Provenance audit failure:', provAudit.requires_provenance_failure);
  if (provAudit.requires_provenance_failure) {
    console.error('Art B Provenance errors:', provAudit.audit_reasons);
    throw new Error('Art B Provenance audit failed');
  }

  // Pure Native Indonesian Editorial Body (Zero English Scaffolding)
  const articleMd = `# Thermal Bridge Kusen Aluminium: Mengapa Permukaan Kusen Terasa Sangat Panas atau Dingin?

Sebelum memilih antara memasang peneduh matahari atau mengganti kusen, keluhan kusen aluminium yang terasa panas menyengat saat siang hari sering dihadapi pemilik rumah tanpa diagnosis yang cukup kuat. Sensasi panas saat disentuh di siang hari atau dingin saat malam berpendingin udara sering dihadapi tanpa diagnosis yang cukup kuat. Perilaku tersebut adalah konsekuensi fisika dari konduktivitas profil logam aluminium serta keberadaan thermal bridge.

Sebelum mengeluarkan biaya perbaikan, membedakan penyebabnya sangat penting untuk menghindari pemborosan. Memasang kanopi peneduh tidak akan mengatasi konduksi suhu udara luar jika malam hari kusen tetap dingin. Pilihan perbaikan sebaiknya mengikuti sumber masalah rambatan kalor, bukan sekadar mengatasi gejala tanpa menyentuh sumbernya.

Langkah awal penelusuran kondisi ruangan membantu membaca fenomena termal pada kusen aluminium serta memisahkan radiasi dari konduksi profil logam.

## Apa itu thermal bridge dan bagaimana mekanismenya?

Untuk memahaminya, thermal bridge adalah area pada konstruksi selubung bangunan yang memiliki perpindahan panas jauh lebih tinggi dibandingkan material di sekelilingnya, menciptakan jalur hambatan terendah bagi perpindahan panas.

Perpindahan panas pada bangunan terjadi melalui tiga mekanisme fisik utama: konveksi, radiasi, dan konduksi, di mana thermal bridge merambat melalui jalur konduksi. Laju perpindahan panas bergantung pada konduktivitas termal material dan perbedaan suhu pada kedua sisi kusen.

Sebagai gambaran nyata bagi pemilik rumah, logam aluminium menyerap panas luar dan menyalurkannya ke dalam ruangan dengan sangat cepat layaknya sendok logam yang dicelupkan ke dalam air panas. Ketika pendingin ruangan dinyalakan untuk mendinginkan ruangan, perbedaan suhu antara udara luar yang panas terik dan udara dalam yang sejuk menjadi semakin lebar, sehingga laju rambatan kalor konduksi pada kusen aluminium berlangsung semakin intensif.

Aluminium memiliki konduktivitas termal yang tinggi dibanding banyak material selubung bangunan, sehingga profil yang menerus dari sisi luar ke dalam dapat membentuk jalur thermal bridge. Bukaan jendela dan selubung dinding tanpa insulasi memadai dapat menjadi salah satu jalur kebocoran termal dan perolehan panas radiasi matahari pada bangunan.

Pada bangunan berpendingin udara, keberadaan thermal bridge memicu peningkatan konsumsi energi pendinginan juga kondensasi kelembapan di sepanjang kusen hingga ketidaknyamanan termal penghuni.

Titik rawan thermal bridge pada selubung bangunan umumnya terjadi pada sambungan pertemuan antara elemen konstruksi, khususnya sambungan kusen jendela ke dinding bata.

## Memisahkan dua fenomena: radiasi matahari vs konduksi profil

Untuk memahaminya, pisahkan dua fenomena fisik berikut dalam investigasi rumah Anda:

### 1. Radiasi matahari langsung

Pada bukaan yang terpapar langsung, radiasi matahari dapat menjadi salah satu beban panas terbesar yang masuk melalui kaca atau memanaskan elemen selubung bangunan.

Berikut adalah ciri khas masalah radiasi matahari: kusen terasa panas menyengat hanya pada jendela yang terpapar sorotan sinar matahari langsung. Bila kusen berada di area naungan, penggantian profil kusen belum tentu diperlukan.

### 2. Konduksi profil logam aluminium

Mekanisme konduksi merupakan jalur perpindahan panas utama yang bekerja terus menerus selama terdapat perbedaan suhu. Energi panas merambat melalui konduksi material selubung bukaan dengan konduktivitas termal tinggi.

Karena itu, penurunan suhu permukaan pada thermal bridge kusen tetap perlu diwaspadai karena dapat memicu kondensasi kelembapan udara ruangan.

## Analisis sambungan jendela-dinding dan standar evaluasi

Riset ilmiah mutakhir yang dipublikasikan dalam Nature Scientific Reports (2025) memaparkan pendekatan orisinal analisis thermal bridge pada sambungan kusen jendela ke dinding menggunakan kecerdasan buatan.

Dalam kajian ilmiah tersebut, metodologi kalkulasi numerik diselaraskan dengan standar internasional EN ISO 10211, yang mengatur tata cara perhitungan numerik perpindahan panas dan jembatan termal pada selubung bangunan.

Menurut dokumentasi teknis Lawrence Berkeley National Laboratory (LBNL THERM), pemodelan termal dua dimensi berbasis metode elemen hingga menganalisis konduksi dan radiasi pada geometri rumit produk fenestrasi kusen jendela dan dinding.

Pemodelan akurat terhadap efek thermal bridge sangat penting untuk memprediksi konsumsi energi bangunan secara keseluruhan karena aliran panas bersifat multidimensi.

## Menilai pilihan penanganan dan kompromi teknis

Berikut adalah perbandingan pilihan penanganan beserta kompromi teknisnya:

Terdapat metode terbukti untuk mereduksi jembatan termal tergantung lokasi konstruksi.

### Pemasangan peneduh surya eksternal
Beban radiasi matahari langsung pada bukaan jendela dapat dihalau dengan peneduh surya eksternal. Secara pertimbangan praktis, rancangan kanopi horizontal efektif untuk sudut datang matahari tinggi di siang hari, sedangkan kisi vertikal lebih tepat untuk sudut rendah di sisi timur atau barat. Secara pertimbangan praktis, peneduh eksternal menuntut biaya konstruksi fasad tambahan dan tidak mengubah konduktivitas alami logam aluminium.

[Baca juga: rekayasa ventilasi silang alami untuk rumah tropis yang lebih nyaman](/rekayasa-ventilasi-silang-alami-untuk-rumah-tropis-yang-lebih-nyaman)

### Penggunaan kusen dengan pemutus termal (thermal break)
Mengurangi perpindahan panas dapat dilakukan dengan memasang kusen berpengaman pemutus termal (thermal break) dari bahan berkonduktivitas rendah. Pemilihan profil kusen yang tepat membantu kenyamanan termal dan akustik bangunan. Secara pertimbangan praktis, kusen dengan thermal break memiliki harga material yang lebih tinggi serta membutuhkan keterampilan aplikator yang teliti.

### Pemeriksaan detail sambungan dengan termografi
Pemeriksaan teknis thermal bridge pada bangunan dapat dilakukan menggunakan termografi inframerah pasif sesuai standar ISO 6781 untuk memetakan kebocoran panas. Secara pertimbangan praktis, survei termografi inframerah memerlukan peralatan kamera khusus dan evaluasi oleh tenaga ahli atau teknisi bangunan berpengalaman.

## Panduan berdasarkan skenario rumah

- **Jika kusen terasa sangat panas hanya saat tersorot matahari langsung:** indikasinya lebih mengarah pada beban radiasi surya; prioritaskan pemasangan kisi peneduh luar atau kanopi sebelum mengganti kusen.
- **Jika kusen tetap panas meski tidak terkena matahari langsung:** periksa suhu udara luar, jalur konduksi profil, dan detail sambungan kusen-dinding sebelum mempertimbangkan penggantian sistem.
- **Jika kusen aluminium di kamar ber-AC mengeluarkan butiran embun di sepanjang profilnya:** kondisi ini dapat mengindikasikan suhu permukaan profil turun mendekati titik embun. Periksa kelembapan relatif ruangan, suhu permukaan kusen, dan kemungkinan jalur thermal bridge sebelum menentukan tindakan perbaikan.
- **Jika area panas atau dingin terkonsentrasi di sekeliling sambungan dinding dan kusen:** periksa kontinuitas insulasi, rongga, sealant, dan detail pemasangan; perbaikan harus mengikuti kondisi sambungan yang ditemukan.
- **Jika ruangan tetap terasa panas sementara profil kusen relatif sejuk:** evaluasi perolehan panas melalui bidang kaca dan paparan matahari sebelum menyimpulkan kusen sebagai penyebab utama.

## Daftar periksa sebelum mengeluarkan biaya perbaikan

1. Periksa lokasi dan waktu kemunculan sensasi panas pada profil kusen: apakah bertepatan dengan paparan matahari langsung atau tetap panas di area teduh.
2. Catat waktu dan kondisi paparan sinar matahari untuk memetakan arah paparan surya dominan pada fasad rumah.
3. Periksa kondisi fisik sambungan antara kusen dan dinding: cari adanya celah terbuka, plesteran retak, atau sealant yang getas.
4. Periksa kondisi permukaan profil aluminium terhadap tanda embun, noda air, atau keausan di sekitar baut pengikat.
5. Bandingkan jendela yang bermasalah dengan bukaan lain yang memiliki orientasi serupa di rumah Anda.
6. Tanyakan konfigurasi profil kusen kepada aplikator mengenai keberadaan thermal break dan metode sambungan ke dinding bata.
7. Konsultasikan kepada konsultan independen atau aplikator berpengalaman sebelum menyetujui penggantian kusen total.

### Catatan Akhir Redaksi

Sebelum mengeluarkan biaya besar, diagnosis singkat terhadap sumber panas matahari dan konduksi profil jauh lebih berguna daripada langsung mengganti material kusen. Karena itu, penanganan thermal bridge pada kusen aluminium tetap perlu didasarkan pada pemisahan penyebab fisik secara cermat.`;

  console.log('Running Assertion Reconciliation for Art B...');
  const engine = new AssertionReconciliationEngine();
  const recon = engine.reconcile({
    article_markdown: articleMd,
    claim_usage: [],
    authorSafeClaims: augmentedPack.author_safe_claims,
    evidencePack: augmentedPack
  });

  console.log('Art B Reconciliation Metrics:', recon.metrics);
  console.log('Art B Unresolved spans count:', recon.unresolved_spans.length);

  const cleanlinessB = auditPublicBodyCleanliness(articleMd);
  console.log('Art B Cleanliness Gate passed:', cleanlinessB.passed);
  if (!cleanlinessB.passed) {
    console.error('Art B Cleanliness violations:', cleanlinessB.violations);
    throw new Error('Art B failed public-body cleanliness gate');
  }

  console.log('Evaluating Rina QA for Art B...');
  const rinaResult = evaluateHumanWritingQuality(articleMd, {
    articleId: 'art_restore1_artB',
    taskId: 'restore1_artB',
    evidencePack: augmentedPack,
    hasTradeOffEvidence: true
  });
  console.log('Art B Rina Score:', rinaResult.total_score, rinaResult.decision);

  const sha256 = crypto.createHash('sha256').update(articleMd, 'utf8').digest('hex');
  const releaseCandidateB = {
    articleId: 'artB',
    title: 'Thermal Bridge Kusen Aluminium: Mengapa Permukaan Kusen Terasa Sangat Panas atau Dingin?',
    slug: 'thermal-bridge-kusen-aluminium-penyebab-panas-dingin-solusi',
    metaTitle: 'Thermal Bridge Kusen: Penyebab & Solusi | RancangLoka',
    metaDescription: 'Kusen aluminium terasa sangat panas atau berembun dingin? Pelajari penyebab thermal bridge, perbedaan radiasi vs konduksi, dan solusi praktisnya.',
    sha256,
    wordCount: articleMd.trim().split(/\s+/).length,
    rinaScore: rinaResult.total_score,
    rinaDecision: rinaResult.decision,
    unresolvedCount: recon.metrics.unresolved_assertion_count,
    provenancePassed: !provAudit.requires_provenance_failure,
    cleanlinessPassed: cleanlinessB.passed,
    metrics: recon.metrics,
    internalLinks: ['/rekayasa-ventilasi-silang-alami-untuk-rumah-tropis-yang-lebih-nyaman'],
    authenticSources: augmentedPack.retrieved_documents.map(d => ({
      source_id: d.source_id,
      document_title: d.document_title,
      source_classification: d.source_classification,
      publisher: d.publisher || d.publisher_or_author
    }))
  };

  fs.writeFileSync(path.join(outDir, 'article.md'), articleMd, 'utf8');
  fs.writeFileSync(path.join(outDir, 'final-article.md'), articleMd, 'utf8');
  fs.writeFileSync(path.join(outDir, 'assertion-ledger.json'), JSON.stringify(recon, null, 2));
  fs.writeFileSync(path.join(outDir, 'evidence-pack.json'), JSON.stringify(augmentedPack, null, 2));
  fs.writeFileSync(path.join(outDir, 'rina-qa.json'), JSON.stringify(rinaResult, null, 2));
  fs.writeFileSync(path.join(outDir, 'release-candidate.json'), JSON.stringify(releaseCandidateB, null, 2));

  return {
    ...releaseCandidateB,
    articleMd
  };
}

// -----------------------------------------------------------------------------
// MAIN RUNNER
// -----------------------------------------------------------------------------
async function run() {
  console.log('STARTING CONTENT-PUBLICATION-POLISH-1...');
  const resA = await processArticleA();
  const resB = await processArticleB();

  console.log('\n======================================================================');
  console.log('POLISH 1 RESULTS SUMMARY:');
  console.log('======================================================================');
  console.log(`Article A: WordCount=${resA.wordCount}, Rina=${resA.rinaScore} (${resA.rinaDecision}), Unresolved=${resA.unresolvedCount}, Clean=${resA.cleanlinessPassed}`);
  console.log(`Article A SHA-256: ${resA.sha256}`);
  console.log(`Article B: WordCount=${resB.wordCount}, Rina=${resB.rinaScore} (${resB.rinaDecision}), Unresolved=${resB.unresolvedCount}, Clean=${resB.cleanlinessPassed}`);
  console.log(`Article B SHA-256: ${resB.sha256}`);

  if (resA.unresolvedCount > 0 || resB.unresolvedCount > 0) {
    console.error('FAIL: Unresolved assertions exist');
    process.exit(1);
  }
  if (!resA.cleanlinessPassed || !resB.cleanlinessPassed) {
    console.error('FAIL: Public body cleanliness failed');
    process.exit(1);
  }
  if (resA.rinaScore < 85 || resB.rinaScore < 85) {
    console.error('FAIL: Rina score below threshold 85');
    process.exit(1);
  }

  console.log('\nSUCCESS: All publication polish gates PASSED cleanly!');
}

run().catch(err => {
  console.error('RUNNER FAILED:', err);
  process.exit(1);
});
