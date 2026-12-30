import assert from 'node:assert/strict';
import { evaluateHumanWritingQuality } from '../src/lib/article/human-quality.ts';

console.log('===========================================================');
console.log('🧪 Testing V3 Rina Storytelling & QA Contract Enforcement');
console.log('===========================================================\n');

// 1. Raw LaTeX Detection Test
{
  const latexDraft = `
# Uji Coba Atap

Bayangkan Anda merenovasi rumah. Jawaban langsung: atap metal lebih ringan dibanding genteng beton.

## 1. Beban Desain
Beban mati SNI adalah $0,77\\text{ kN/m}^2$ dan bobotnya $\\approx 78,5\\text{ kg/m}^2$.
Kuda-kuda harus diperiksa dengan teliti oleh insinyur sipil.

## 2. Kesimpulan
Pilihlah yang sesuai dengan kebutuhan rumah Anda.
`;

  const res = evaluateHumanWritingQuality(latexDraft);
  const latexIssue = res.issues.find(i => i.code === 'RAW_LATEX_SYNTAX_DETECTED');
  assert.ok(latexIssue, 'Rina must detect raw LaTeX syntax');
  assert.equal(latexIssue?.severity, 'CRITICAL', 'LaTeX syntax issue must be CRITICAL');
  console.log('  ✅ PASS: Rina flags raw LaTeX math syntax deterministically');
}

// 2. Excessive Rhetorical Questions without Early Answer
{
  const questionDraft = `
# Memilih Atap Rumah

Pernahkah Anda bingung memilih atap? Apakah atap seng selalu panas? Mengapa banyak orang memilih genteng beton? Apakah biayanya mahal?

## 1. Analisis
Kita perlu melihat perbandingannya secara mendalam. Kuda-kuda kayu harus diperiksa.

## 2. Kesimpulan
Konsultasikan dengan tukang bangunan Anda.
`;

  const res = evaluateHumanWritingQuality(questionDraft, { articleIntent: 'COMPARISON' });
  const qIssue = res.issues.find(i => i.code === 'EXCESSIVE_RHETORICAL_QUESTIONS');
  assert.ok(qIssue, 'Rina must flag excessive rhetorical questions without early answer');
  console.log('  ✅ PASS: Rina flags excessive rhetorical questions without early answer');
}

// 3. Early Answer Pass Test
{
  const earlyAnswerDraft = `
# Memilih Atap Rumah

Pernahkah Anda bingung memilih atap? **Jawaban langsung:** jika rangka rumah lama terbatas, atap metal adalah pilihan paling masuk akal. Sebaliknya jika ingin suara hujan tenang, genteng beton tetap unggul.

## 1. Analisis
Struktur kuda-kuda dan beban mati harus dihitung sesuai SNI 1727:2020.

## 2. Kesimpulan
Konsultasikan dengan tukang bangunan Anda.
`;

  const res = evaluateHumanWritingQuality(earlyAnswerDraft, { articleIntent: 'COMPARISON' });
  const qIssue = res.issues.find(i => i.code === 'EXCESSIVE_RHETORICAL_QUESTIONS');
  assert.equal(qIssue, undefined, 'Early answer must satisfy early orientation requirement');
  console.log('  ✅ PASS: Early answer satisfies homeowner-first opening requirement');
}

// 4. Internal Scaffolding Leak Test
{
  const leakDraft = `
# Panduan Rumah

Jawaban langsung: atap metal lebih ringan dibanding genteng beton.
Berdasarkan data [CLM-001] dari dokumen, material ini sangat tahan cuaca.

## 1. Analisis Rangka
Kuda-kuda harus diperiksa oleh insinyur sipil.

## 2. Kesimpulan
Pilihlah sesuai kondisi rumah Anda.
`;

  const res = evaluateHumanWritingQuality(leakDraft);
  const leakIssue = res.issues.find(i => i.code === 'INTERNAL_SCAFFOLDING_LEAK');
  assert.ok(leakIssue, 'Rina must flag leaked internal claim markers');
  console.log('  ✅ PASS: Rina flags leaked internal claim markers in public text');
}

// 5. Global Scope Awareness Test
{
  const scandinavianDraft = `
# Inspirasi Desain Dapur Skandinavia Minimalis

Jawaban langsung: desain Skandinavia mengutamakan pencahayaan alami, palet warna netral kayu terang, dan fungsionalitas ruang bebas sesak.

## 1. Unsur Kayu Alami dan Garis Bersih
Penggunaan kayu ek (oak) terang dan marmer putih menciptakan suasana hangat tanpa dekorasi berlebihan. Ventilasi dan tata letak segitiga kerja dapur dioptimalkan.

## 2. Penerapan Pencahayaan dan Tata Ruang
Jendela kaca lebar memaksimalkan masuknya cahaya siang. Untuk malam hari, lampu gantung dengan suhu warna hangat (warm white) memberikan kenyamanan berkumpul keluarga.

## 3. Langkah Desain Selanjutnya
Mulailah dengan merapikan barang dan memilih material meja dapur yang mudah dibersihkan.
`;

  const res = evaluateHumanWritingQuality(scandinavianDraft, { isGlobalScope: true });
  const localIssue = res.issues.find(i => i.code === 'LACK_OF_LOCAL_CONTEXT');
  assert.equal(localIssue, undefined, 'Global scope topics must not be penalized for lacking Indonesian tropical markers');
  assert.ok(res.strong_areas.some(s => s.includes('global')), 'Strong area must acknowledge global home improvement scope');
  console.log('  ✅ PASS: Global design topics are not penalized for lack of tropical markers');
}

console.log('\n===========================================================');
console.log('🏁 All V3 Rina Storytelling & QA Contract tests passed!');
console.log('===========================================================');
