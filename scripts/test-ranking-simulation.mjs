const articles = [
  { id: 2, slug: 'dasar-pencahayaan-alami-untuk-rumah-tropis-prinsip-desain-bukaan-dan-kenyamanan-ruang', title: 'Dasar Pencahayaan Alami untuk Rumah Tropis: Prinsip Desain Bukaan dan Kenyamanan Ruang', category_id: 6, description: 'Panduan tata letak jendela, skylight, dan orientasi bukaan untuk memaksimalkan terang alami tanpa memasukkan radiasi panas berlebih.', focus_keyword: 'pencahayaan alami rumah tropis', published_at: '2026-10-13T10:00:00.000Z' },
  { id: 4, slug: 'perbedaan-atap-metal-dan-genteng-beton-untuk-rumah-tropis', title: 'Atap Metal vs Genteng Beton: Mana yang Cocok untuk Rumah Tropis?', category_id: 3, description: 'Panduan teknis arsitektur komparasi mendalam antara atap metal dan genteng beton untuk rumah tropis Indonesia.', focus_keyword: null, published_at: '2026-10-15T08:00:00.000Z' },
  { id: 10, slug: 'memilih-sistem-shading-luar-rumah-tropis', title: 'Memilih Sistem Shading Luar Rumah Tropis: Panduan Desain & Material', category_id: 3, description: 'Panduan teknis arsitektur memilih sistem shading pasif eksterior: overhang atap, kisi louver vertikal, dan secondary skin untuk kenyamanan termal hunian tropis.', focus_keyword: null, published_at: '2026-10-15T09:00:00.000Z' },
  { id: 9993, slug: 'dinding-rembes-dan-cat-menggelembung-cara-membedakan-masalah-talang-plesteran-kelembapan-tanah', title: 'Dinding Rembes dan Cat Menggelembung: Cara Membedakan Masalah Talang, Plesteran, dan Kelembapan Tanah', category_id: 8, description: 'Panduan diagnosis sistematis 6 tahap membedakan masalah talang bocor, rembesan plesteran dinding luar, dan kapilaritas air tanah (rising damp).', focus_keyword: null, published_at: '2026-10-12T09:30:00.000Z' },
  { id: 9994, slug: 'retak-rambut-vs-retak-struktural-panduan-pemilik-rumah-menilai-risiko-dinding', title: 'Retak Rambut vs Retak Struktural: Cara Menilai Risiko Kerusakan Dinding Rumah', category_id: 8, description: 'Identifikasi perbedaan retak plesteran kosmetik dan retak struktural diagonal pada kolom atau balok sloof rumah tinggal.', focus_keyword: null, published_at: '2026-10-11T14:15:00.000Z' },
  { id: 9995, slug: 'penyebab-lantai-keramik-meledak-popping-dan-pencegahannya-pada-iklim-tropis', title: 'Penyebab Lantai Keramik Terangkat (Popping) dan Cara Pencegahannya di Iklim Tropis', category_id: 4, description: 'Analisis termal muai-susut keramik, delaminasi mortar adukan semen, dan fungsi krusial expansion joint pada lantai rumah tinggal.', focus_keyword: null, published_at: '2026-10-10T11:00:00.000Z' },
  { id: 9996, slug: 'perbandingan-biaya-kusen-aluminium-dan-upvc-untuk-rumah-tinggal-tropis', title: 'Kusen Aluminium vs UPVC: Analisis Daya Tahan, Ketahanan Bocor, dan Biaya Jangka Panjang', category_id: 4, description: 'Perbandingan komprehensif profil kusen aluminium anodized vs profil UPVC berserat baja untuk jendela dan pintu rumah tropis.', focus_keyword: null, published_at: '2026-10-20T08:30:00.000Z' },
  { id: 9997, slug: 'desain-ventilasi-dapur-bersih-dan-dapur-kotor-agar-asap-tidak-masuk-ruang-keluarga', title: 'Tata Letak Ventilasi Dapur Tropis: Memisahkan Dapur Kotor dan Ruang Bersih Bebas Asap', category_id: 6, description: 'Strategi penempatan exhaust fan, bukaan silang, dan pemisahan zona memasak untuk mencegah bau dan kelembapan menyebar ke seluruh rumah.', focus_keyword: null, published_at: '2026-10-09T10:45:00.000Z' },
  { id: 9998, slug: 'kusen-aluminium-vs-upvc-untuk-rumah-tropis-di-indonesia', title: 'Kusen Aluminium vs uPVC untuk Rumah Tropis di Indonesia', category_id: 4, description: 'Analisis ketahanan cuaca tropis, risiko jembatan termal (thermal bridge), kekedapan suara akustik, dan perawatan jangka panjang.', focus_keyword: null, published_at: '2026-10-14T07:00:00.000Z' }
];

const ID_STOPWORDS = new Set([
  'dan', 'atau', 'untuk', 'yang', 'di', 'ke', 'dari', 'pada', 'dengan',
  'ini', 'itu', 'cara', 'tips', 'panduan', 'analisis', 'perbedaan', 'vs',
  'mana', 'cocok', 'agar', 'tidak', 'lebih', 'bisa', 'saat', 'dalam',
  'memilih', 'menilai', 'mengenal', 'membedakan', 'penyebab', 'adalah',
  'sebagai', 'secara', 'apa', 'kapan', 'bagaimana', 'oleh', 'karena',
  'tentang', 'bagi', 'sudah', 'akan', 'hanya', 'antara', 'bukan', 'serta',
  'dapat', 'menjadi', 'terhadap', 'hingga', 'prinsip'
]);

const DOMAIN_CLUSTERS = [
  {
    name: 'roof_weather_envelope',
    terms: new Set(['atap', 'genteng', 'metal', 'beton', 'talang', 'rembes', 'bocor', 'kelembapan', 'tiris', 'hujan', 'tempias'])
  },
  {
    name: 'openings_facade_shading',
    terms: new Set(['kusen', 'aluminium', 'upvc', 'jendela', 'pintu', 'shading', 'overhang', 'louver', 'pencahayaan', 'skylight', 'bukaan'])
  },
  {
    name: 'structure_masonry',
    terms: new Set(['dinding', 'plesteran', 'retak', 'struktural', 'sloof', 'kolom', 'pondasi'])
  },
  {
    name: 'interior_flooring_ventilation',
    terms: new Set(['lantai', 'keramik', 'popping', 'ventilasi', 'dapur', 'exhaust', 'plafon', 'gypsum'])
  }
];

function extractTokens(text) {
  if (!text) return [];
  const clean = text.toLowerCase().replace(/[^a-z0-9\s]/g, ' ');
  return clean.split(/\s+/).filter(w => w.length >= 3 && !ID_STOPWORDS.has(w));
}

const CATEGORY_FAMILIES = {
  3: new Set([3, 8, 5]),
  8: new Set([8, 3, 5]),
  5: new Set([5, 3, 8, 4]),
  4: new Set([4, 5, 3]),
  1: new Set([1, 6]),
  6: new Set([6, 1]),
  2: new Set([2])
};

const DISTINCTIVE_MATERIALS = new Set([
  'kusen', 'aluminium', 'upvc', 'atap', 'genteng', 'metal', 'beton',
  'talang', 'rembes', 'bocor', 'keramik', 'lantai', 'popping', 'shading',
  'louver', 'ventilasi', 'dapur', 'exhaust', 'pencahayaan', 'skylight',
  'jendela', 'pintu', 'retak', 'plesteran', 'sloof', 'kolom', 'plafon', 'gypsum'
]);

function getDistinctiveTokens(art) {
  const tokens = extractTokens(art.title + ' ' + (art.focus_keyword || ''));
  return tokens.filter(t => DISTINCTIVE_MATERIALS.has(t));
}

function areTopicsNearDuplicate(tokensA, tokensB) {
  const setB = new Set(tokensB);
  let matches = 0;
  for (const t of tokensA) {
    if (setB.has(t)) matches++;
  }
  return matches >= 2;
}

function scoreRecommendation(source, cand) {
  let score = 0;
  
  // 1. Category Score
  if (cand.category_id === source.category_id) {
    score += 25;
  } else if (CATEGORY_FAMILIES[source.category_id]?.has(cand.category_id)) {
    score += 12;
  }

  // 2. Direct Token Matches
  const srcTokens = extractTokens(source.title + ' ' + (source.focus_keyword || '') + ' ' + (source.description || ''));
  const srcUnique = new Set(srcTokens);

  const candTitleTokens = extractTokens(cand.title + ' ' + (cand.focus_keyword || ''));
  const candDescTokens = extractTokens(cand.description || '');

  for (const t of candTitleTokens) {
    if (srcUnique.has(t)) {
      if (['rumah', 'tropis', 'indonesia', 'ruang', 'desain'].includes(t)) {
        score += 3;
      } else {
        score += 15;
      }
    }
  }

  for (const t of candDescTokens) {
    if (srcUnique.has(t)) {
      if (!['rumah', 'tropis', 'indonesia', 'ruang', 'desain'].includes(t)) {
        score += 6;
      }
    }
  }

  // 3. Domain Cluster Semantic Association
  for (const cluster of DOMAIN_CLUSTERS) {
    let srcHas = false;
    let candHas = false;
    for (const t of srcTokens) {
      if (cluster.terms.has(t)) { srcHas = true; break; }
    }
    for (const t of candTitleTokens.concat(candDescTokens)) {
      if (cluster.terms.has(t)) { candHas = true; break; }
    }
    if (srcHas && candHas) {
      score += 20;
    }
  }

  // 4. Recency tie-breaker
  const pubTime = cand.published_at ? new Date(cand.published_at).getTime() : 0;
  const recencyBonus = (pubTime / 1800000000000) * 2;
  score += recencyBonus;

  return score;
}

function getDiverseRecommendations(source, allCandidates, limit = 4) {
  const srcDistinctive = getDistinctiveTokens(source);

  // Score all candidates
  const scored = allCandidates
    .filter(c => c.id !== source.id)
    .map(cand => {
      const candDistinctive = getDistinctiveTokens(cand);
      const isNearDuplicateOfSource = areTopicsNearDuplicate(srcDistinctive, candDistinctive);
      const s = scoreRecommendation(source, cand);
      return { cand, score: s, distinctive: candDistinctive, isNearDuplicateOfSource };
    });

  // Separate non-duplicates of source vs near-duplicates of source
  const primaryCandidates = scored.filter(item => !item.isNearDuplicateOfSource);
  primaryCandidates.sort((a, b) => b.score - a.score || b.cand.id - a.cand.id);

  const selected = [];
  const selectedDistinctiveLists = [];

  for (const item of primaryCandidates) {
    let duplicateWithSelected = false;
    for (const prevList of selectedDistinctiveLists) {
      if (areTopicsNearDuplicate(item.distinctive, prevList)) {
        duplicateWithSelected = true;
        break;
      }
    }

    if (duplicateWithSelected) {
      continue; // Skip near-duplicate topic within recommendations!
    }

    selected.push(item);
    selectedDistinctiveLists.push(item.distinctive);
    if (selected.length >= limit) break;
  }

  return selected;
}

console.log('=== TEST FOR ARTICLE 4 (Atap Metal vs Genteng Beton) ===');
const art4 = articles.find(a => a.id === 4);
const recs4 = getDiverseRecommendations(art4, articles, 4);
recs4.forEach((r, i) => console.log(`${i+1}. [${r.score.toFixed(1)}] ${r.cand.title}`));

console.log('\n=== TEST FOR ARTICLE C (Shading Luar Rumah Tropis) ===');
const artC = articles.find(a => a.id === 10);
const recsC = getDiverseRecommendations(artC, articles, 4);
recsC.forEach((r, i) => console.log(`${i+1}. [${r.score.toFixed(1)}] ${r.cand.title}`));

console.log('\n=== TEST FOR ARTICLE 5 (Kusen Aluminium vs uPVC) ===');
const art5 = articles.find(a => a.id === 9998);
const recs5 = getDiverseRecommendations(art5, articles, 4);
recs5.forEach((r, i) => console.log(`${i+1}. [${r.score.toFixed(1)}] ${r.cand.title}`));
