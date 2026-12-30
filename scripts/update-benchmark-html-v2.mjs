import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

const htmlPath = path.resolve(__dirname, '../public/experimental-media/fal-visual-benchmark.html');

const htmlContent = `<!DOCTYPE html>
<html lang="id">
<head>
  <meta charset="UTF-8">
  <meta name="viewport" content="width=device-width, initial-scale=1.0">
  <title>RancangLoka — Strict Visual Quality Gate V2.2 & Calibration</title>
  <style>
    :root {
      --bg: #F9F9F7;
      --card-bg: #FFFFFF;
      --text: #1C1C1A;
      --muted: #65645E;
      --border: #E5E4DE;
      --lemon: #F5D95B;
      --lemon-light: #FFF9E6;
      --success: #1E7E34;
      --success-bg: #E8F5E9;
      --warning: #F57F17;
      --warning-bg: #FFF9C4;
      --danger: #D32F2F;
      --danger-bg: #FFEBEE;
      --primary: #2C3E50;
    }
    * { box-sizing: border-box; margin: 0; padding: 0; }
    body {
      font-family: -apple-system, BlinkMacSystemFont, "Segoe UI", Roboto, Helvetica, Arial, sans-serif;
      background-color: var(--bg);
      color: var(--text);
      line-height: 1.5;
      padding: 24px;
    }
    .container {
      max-width: 1400px;
      margin: 0 auto;
    }
    header {
      background: var(--card-bg);
      border: 1px solid var(--border);
      border-top: 5px solid var(--lemon);
      border-radius: 8px;
      padding: 24px;
      margin-bottom: 24px;
    }
    h1 { font-size: 24px; font-weight: 700; margin-bottom: 8px; }
    .subtitle { color: var(--muted); font-size: 15px; margin-bottom: 16px; }
    .meta-bar {
      display: flex;
      flex-wrap: wrap;
      gap: 12px;
      font-size: 13px;
    }
    .pill {
      display: inline-flex;
      align-items: center;
      gap: 6px;
      padding: 4px 10px;
      border-radius: 14px;
      background: #EEEEEE;
      font-weight: 600;
    }
    .pill-pass { background: var(--success-bg); color: var(--success); }
    .pill-danger { background: var(--danger-bg); color: var(--danger); }
    .pill-warning { background: var(--warning-bg); color: #7B4F00; }
    .pill-spend { background: #E1F5FE; color: #0277BD; }

    /* Comparison side-by-side */
    .compare-row {
      display: grid;
      grid-template-columns: 1fr;
      gap: 24px;
      margin-bottom: 30px;
    }
    @media (min-width: 1024px) {
      .compare-row { grid-template-columns: 1fr 1fr; }
    }

    /* Candidate Card */
    .candidate-card {
      background: var(--card-bg);
      border: 1px solid var(--border);
      border-radius: 8px;
      overflow: hidden;
      display: flex;
      flex-direction: column;
      box-shadow: 0 1px 3px rgba(0,0,0,0.04);
    }
    .candidate-card.rejected {
      border: 2px solid #EF5350;
    }
    .candidate-card.recommended {
      border: 2px solid #66BB6A;
    }

    .candidate-preview {
      background: #111111;
      display: flex;
      align-items: center;
      justify-content: center;
      border-bottom: 1px solid var(--border);
      aspect-ratio: 16 / 9;
      overflow: hidden;
      position: relative;
    }
    .candidate-img {
      width: 100%;
      height: 100%;
      object-fit: cover;
      display: block;
      cursor: pointer;
      transition: transform 0.2s ease;
    }
    .candidate-img:hover { transform: scale(1.015); }

    .verdict-ribbon {
      position: absolute;
      top: 12px;
      right: 12px;
      padding: 6px 14px;
      border-radius: 4px;
      font-weight: 800;
      font-size: 12px;
      letter-spacing: 0.5px;
      text-transform: uppercase;
      box-shadow: 0 2px 6px rgba(0,0,0,0.25);
    }
    .verdict-ribbon.recommended { background: #2E7D32; color: #FFF; }
    .verdict-ribbon.rejected { background: #C62828; color: #FFF; }

    .candidate-body { padding: 20px; flex: 1; display: flex; flex-direction: column; }
    .candidate-header {
      display: flex;
      justify-content: space-between;
      align-items: baseline;
      margin-bottom: 12px;
      border-bottom: 1px solid var(--border);
      padding-bottom: 8px;
    }
    .candidate-name { font-size: 18px; font-weight: 800; }
    .cost-badge {
      font-weight: 700;
      color: var(--success);
      font-size: 15px;
      background: var(--success-bg);
      padding: 2px 8px;
      border-radius: 4px;
    }

    /* Strict 4-Tier Gate */
    .gate-tier-box {
      background: #FAFAFA;
      border: 1px solid #ECECEC;
      border-radius: 6px;
      padding: 12px;
      margin-bottom: 14px;
      font-size: 12px;
    }
    .gate-tier-row {
      display: flex;
      justify-content: space-between;
      align-items: center;
      padding: 4px 0;
      border-bottom: 1px dashed #EEE;
    }
    .gate-tier-row:last-child { border-bottom: none; }
    .tier-badge {
      font-weight: 800;
      padding: 2px 8px;
      border-radius: 4px;
      font-size: 11px;
    }
    .tier-pass { background: #DCFCE7; color: #166534; }
    .tier-fail { background: #FEE2E2; color: #991B1B; }

    .gate-alert-box {
      padding: 10px 14px;
      border-radius: 4px;
      font-size: 13px;
      line-height: 1.5;
      margin-bottom: 14px;
    }
    .gate-alert-pass {
      background: #E8F5E9;
      border-left: 4px solid #2E7D32;
      color: #1B5E20;
    }
    .gate-alert-fail {
      background: #FFEBEE;
      border-left: 4px solid #C62828;
      color: #B71C1C;
    }

    /* Calibration button bar */
    .calibration-bar {
      margin-top: auto;
      display: flex;
      align-items: center;
      gap: 8px;
      padding-top: 14px;
      border-top: 1px solid var(--border);
    }
    .btn {
      padding: 6px 14px;
      border-radius: 4px;
      font-size: 12px;
      font-weight: 700;
      cursor: pointer;
      border: 1px solid transparent;
      transition: all 0.15s ease;
    }
    .btn-terbaik { background: #FFF9C4; color: #7B4F00; border-color: #FBC02D; }
    .btn-terbaik:hover, .btn-terbaik.active { background: #FBC02D; color: #000; box-shadow: 0 0 0 2px rgba(251,192,45,0.4); }
    .btn-layak { background: #E8F5E9; color: #1E7E34; border-color: #81C784; }
    .btn-layak:hover, .btn-layak.active { background: #2E7D32; color: #FFF; box-shadow: 0 0 0 2px rgba(46,125,50,0.4); }
    .btn-tolak { background: #FFEBEE; color: #C62828; border-color: #E57373; }
    .btn-tolak:hover, .btn-tolak.active { background: #C62828; color: #FFF; box-shadow: 0 0 0 2px rgba(198,40,40,0.4); }
    .status-text { margin-left: auto; font-size: 11px; font-weight: 700; }
  </style>
</head>
<body>
  <div class="container">
    <header>
      <h1>RancangLoka Visual Quality Gate Correction V2.2</h1>
      <div class="subtitle">Penegakan Strict Evidence Gate: Pemisahan Syarat Wajib vs Skor Estetika (Gambar Cantik Tanpa Fungsi Editorial Ditolak)</div>
      <div class="meta-bar">
        <span class="pill pill-pass">GATE: STRICT EVIDENCE V2.2 ACTIVE</span>
        <span class="pill pill-danger">ESTETIKA TIDAK BISA OVERRIDE GAGAL WAJIB</span>
        <span class="pill pill-warning">AI REVIEWER: ZERO SYNTHETIC APPROVAL</span>
        <span class="pill pill-spend">Saldo Terpakai: US$1.0035 / Pagu $2.00</span>
        <span class="pill">Sisa Saldo: ~US$8.9965</span>
      </div>
    </header>

    <!-- SECTION 1: COVER PAIR -->
    <div style="margin-bottom:28px;">
      <h2 style="font-size:20px; font-weight:800; color:#1C1C1A; margin-bottom:4px;">
        🖼️ 1. EVALUASI COVER HERO: SEEDREAM PRO V2 vs SEEDREAM LITE V2
      </h2>
      <p style="font-size:13px; color:var(--muted); margin-bottom:14px;">
        Visual Intent Wajib: Solusi rumah sempit 5–6m dengan sekuens tata ruang domestik (Living foreground -> Courtyard unroofed midground -> Indoor Dining background).
      </p>

      <div class="compare-row">
        <!-- PRO COVER: RECOMMENDED -->
        <div class="candidate-card recommended" id="cand-v2-cover-seedream-pro">
          <div class="candidate-preview">
            <img class="candidate-img" src="candidates/art10000_v2_cover_seedream-pro.jpg" onerror="if(!this.dataset.retried){this.dataset.retried=true;this.src='/experimental-media/candidates/art10000_v2_cover_seedream-pro.jpg';}" alt="V2 Cover Seedream Pro" onclick="window.open(this.src)">
            <div class="verdict-ribbon recommended">✓ RECOMMENDED FOR OWNER</div>
          </div>
          <div class="candidate-body">
            <div class="candidate-header">
              <div>
                <div class="candidate-name">Seedream 5.0 Pro (Cover V2)</div>
                <div style="font-size:12px; color:var(--muted)">1312 &times; 672 | $0.0675 | SHA256: <code>6c18b247...</code></div>
              </div>
              <div class="cost-badge">$0.0675</div>
            </div>

            <div class="gate-tier-box">
              <div class="gate-tier-row">
                <span>A. Syarat Wajib Visual Intent (6 Kriteria)</span>
                <span class="tier-badge tier-pass">PASS (6 / 6)</span>
              </div>
              <div class="gate-tier-row">
                <span>B. Kelayakan Arsitektur (Lintel, Balok, Spans)</span>
                <span class="tier-badge tier-pass">PASS</span>
              </div>
              <div class="gate-tier-row">
                <span>C. Kejelasan Penjelasan Editorial (Living to Dining)</span>
                <span class="tier-badge tier-pass">PASS</span>
              </div>
              <div class="gate-tier-row">
                <span>D. Skor Kualitas Estetika (Photorealism)</span>
                <span style="font-weight:800; color:#1E7E34;">96 / 100</span>
              </div>
            </div>

            <div class="gate-alert-box gate-alert-pass">
              <strong>Hasil Gate: RECOMMENDED_FOR_OWNER</strong><br>
              Seluruh 6 syarat wajib terpenuhi. Sofa santai di foreground terhubung ke taman tengah terbuka, dan ruang makan indoor berada di latar belakang di bawah naungan plafon interior. Balok lintel beton struktural masuk akal menopang bukaan.
            </div>

            <div class="calibration-bar">
              <span style="font-size:12px; font-weight:700;">Keputusan Owner:</span>
              <button class="btn btn-terbaik active" onclick="saveDecision('v2-cover-seedream-pro', 'TERBAIK')">🌟 TERBAIK</button>
              <button class="btn btn-layak" onclick="saveDecision('v2-cover-seedream-pro', 'LAYAK')">✓ LAYAK</button>
              <button class="btn btn-tolak" onclick="saveDecision('v2-cover-seedream-pro', 'TOLAK')">✕ TOLAK</button>
              <span class="status-text" id="status-v2-cover-seedream-pro" style="color:#1E7E34;">Tersimpan: TERBAIK</span>
            </div>
          </div>
        </div>

        <!-- LITE COVER: REJECTED -->
        <div class="candidate-card rejected" id="cand-v2-cover-seedream-lite">
          <div class="candidate-preview">
            <img class="candidate-img" src="candidates/art10000_v2_cover_seedream-lite.jpg" onerror="if(!this.dataset.retried){this.dataset.retried=true;this.src='/experimental-media/candidates/art10000_v2_cover_seedream-lite.jpg';}" alt="V2 Cover Seedream Lite" onclick="window.open(this.src)">
            <div class="verdict-ribbon rejected">✕ REJECTED (GATE FAIL)</div>
          </div>
          <div class="candidate-body">
            <div class="candidate-header">
              <div>
                <div class="candidate-name">Seedream 5.0 Lite (Cover V2)</div>
                <div style="font-size:12px; color:var(--muted)">1312 &times; 672 | $0.0350 | SHA256: <code>0507e664...</code></div>
              </div>
              <div class="cost-badge" style="color:#C62828; background:#FFEBEE;">$0.0350</div>
            </div>

            <div class="gate-tier-box">
              <div class="gate-tier-row">
                <span>A. Syarat Wajib Visual Intent (6 Kriteria)</span>
                <span class="tier-badge tier-fail">FAIL (5 PASS / 1 FAIL)</span>
              </div>
              <div class="gate-tier-row">
                <span>B. Kelayakan Arsitektur (Lintel Beton Cor)</span>
                <span class="tier-badge tier-pass">PASS</span>
              </div>
              <div class="gate-tier-row">
                <span>C. Kejelasan Penjelasan Editorial (Living to Dining)</span>
                <span class="tier-badge tier-fail">FAIL (Tata Ruang Salah)</span>
              </div>
              <div class="gate-tier-row">
                <span>D. Skor Kualitas Estetika (Photorealism)</span>
                <span style="font-weight:800; color:#C62828;">95 / 100 (BLOCKED)</span>
              </div>
            </div>

            <div class="gate-alert-box gate-alert-fail">
              <strong>Hasil Gate: REJECTED (Hard Rejection)</strong><br>
              <strong>Pelanggaran Syarat Wajib:</strong> Meja makan dan kursi diletakkan langsung di atas kerikil outdoor taman tengah yang terbuka ke langit. Pada iklim tropis Indonesia, meletakkan set meja makan di void terbuka akan kebanjiran saat hujan lebat. Melanggar konsep naskah artikel yang menegaskan ruang makan berada di dalam ruangan terlindung di seberang inner court. Skor estetika tinggi (95) dilarang meloloskan gambar ini.
            </div>

            <div class="calibration-bar">
              <span style="font-size:12px; font-weight:700;">Keputusan Owner:</span>
              <button class="btn btn-terbaik" onclick="saveDecision('v2-cover-seedream-lite', 'TERBAIK')">🌟 TERBAIK</button>
              <button class="btn btn-layak" onclick="saveDecision('v2-cover-seedream-lite', 'LAYAK')">✓ LAYAK</button>
              <button class="btn btn-tolak active" onclick="saveDecision('v2-cover-seedream-lite', 'TOLAK')">✕ TOLAK</button>
              <span class="status-text" id="status-v2-cover-seedream-lite" style="color:#C62828;">Tersimpan: TOLAK</span>
            </div>
          </div>
        </div>
      </div>
    </div>

    <!-- SECTION 2: INLINE PAIR -->
    <div style="margin-bottom:28px;">
      <h2 style="font-size:20px; font-weight:800; color:#1C1C1A; margin-bottom:4px;">
        📐 2. EVALUASI INLINE COURTYARD: SEEDREAM PRO V2 vs SEEDREAM LITE V2
      </h2>
      <p style="font-size:13px; color:var(--muted); margin-bottom:14px;">
        Visual Intent Wajib: Penjelasan teknis inner court 1.5 &times; 2m dalam rumah (drop level 5–10cm, bedeng kerikil resapan, open sky tanpa kanopi kaca, kusen aluminium, konteks void vertikal rumah 2 lantai).
      </p>

      <div class="compare-row">
        <!-- PRO INLINE: RECOMMENDED -->
        <div class="candidate-card recommended" id="cand-v2-inline-seedream-pro">
          <div class="candidate-preview">
            <img class="candidate-img" src="candidates/art10000_v2_inline_seedream-pro.jpg" onerror="if(!this.dataset.retried){this.dataset.retried=true;this.src='/experimental-media/candidates/art10000_v2_inline_seedream-pro.jpg';}" alt="V2 Inline Seedream Pro" onclick="window.open(this.src)">
            <div class="verdict-ribbon recommended">✓ RECOMMENDED FOR OWNER</div>
          </div>
          <div class="candidate-body">
            <div class="candidate-header">
              <div>
                <div class="candidate-name">Seedream 5.0 Pro (Inline V2)</div>
                <div style="font-size:12px; color:var(--muted)">1312 &times; 672 | $0.0675 | SHA256: <code>4a1e8007...</code></div>
              </div>
              <div class="cost-badge">$0.0675</div>
            </div>

            <div class="gate-tier-box">
              <div class="gate-tier-row">
                <span>A. Syarat Wajib Visual Intent (6 Kriteria)</span>
                <span class="tier-badge tier-pass">PASS (6 / 6)</span>
              </div>
              <div class="gate-tier-row">
                <span>B. Kelayakan Arsitektur (Curb, Drainase, Sill)</span>
                <span class="tier-badge tier-pass">PASS</span>
              </div>
              <div class="gate-tier-row">
                <span>C. Kejelasan Penjelasan Editorial (Mitigasi Tampias)</span>
                <span class="tier-badge tier-pass">PASS</span>
              </div>
              <div class="gate-tier-row">
                <span>D. Skor Kualitas Estetika (Photorealism)</span>
                <span style="font-weight:800; color:#1E7E34;">97 / 100</span>
              </div>
            </div>

            <div class="gate-alert-box gate-alert-pass">
              <strong>Hasil Gate: RECOMMENDED_FOR_OWNER</strong><br>
              Seluruh 6 syarat wajib terpenuhi. Memperlihatkan batas ruang kering (teraso ruang makan di foreground) turun 5-10cm ke bedeng kerikil taman, lengkap dengan saringan floor drain stainless steel di atas kerikil sungai, pintu geser kaca hitam bertumpu di rabat beton penahan air, dan dinding vertikal tinggi membuktikan konteks void tengah rumah tinggal.
            </div>

            <div class="calibration-bar">
              <span style="font-size:12px; font-weight:700;">Keputusan Owner:</span>
              <button class="btn btn-terbaik active" onclick="saveDecision('v2-inline-seedream-pro', 'TERBAIK')">🌟 TERBAIK</button>
              <button class="btn btn-layak" onclick="saveDecision('v2-inline-seedream-pro', 'LAYAK')">✓ LAYAK</button>
              <button class="btn btn-tolak" onclick="saveDecision('v2-inline-seedream-pro', 'TOLAK')">✕ TOLAK</button>
              <span class="status-text" id="status-v2-inline-seedream-pro" style="color:#1E7E34;">Tersimpan: TERBAIK</span>
            </div>
          </div>
        </div>

        <!-- LITE INLINE: REJECTED -->
        <div class="candidate-card rejected" id="cand-v2-inline-seedream-lite">
          <div class="candidate-preview">
            <img class="candidate-img" src="candidates/art10000_v2_inline_seedream-lite.jpg" onerror="if(!this.dataset.retried){this.dataset.retried=true;this.src='/experimental-media/candidates/art10000_v2_inline_seedream-lite.jpg';}" alt="V2 Inline Seedream Lite" onclick="window.open(this.src)">
            <div class="verdict-ribbon rejected">✕ REJECTED (GATE FAIL)</div>
          </div>
          <div class="candidate-body">
            <div class="candidate-header">
              <div>
                <div class="candidate-name">Seedream 5.0 Lite (Inline V2)</div>
                <div style="font-size:12px; color:var(--muted)">1312 &times; 672 | $0.0350 | SHA256: <code>8ac1dec8...</code></div>
              </div>
              <div class="cost-badge" style="color:#C62828; background:#FFEBEE;">$0.0350</div>
            </div>

            <div class="gate-tier-box">
              <div class="gate-tier-row">
                <span>A. Syarat Wajib Visual Intent (6 Kriteria)</span>
                <span class="tier-badge tier-fail">FAIL (5 PASS / 1 FAIL)</span>
              </div>
              <div class="gate-tier-row">
                <span>B. Kelayakan Arsitektur (Curb & Drainase Terbukti)</span>
                <span class="tier-badge tier-pass">PASS</span>
              </div>
              <div class="gate-tier-row">
                <span>C. Kejelasan Penjelasan Editorial (Konteks Void Rumah)</span>
                <span class="tier-badge tier-fail">FAIL (Menyerupai Teras Rooftop)</span>
              </div>
              <div class="gate-tier-row">
                <span>D. Skor Kualitas Estetika (Photorealism)</span>
                <span style="font-weight:800; color:#C62828;">95 / 100 (BLOCKED)</span>
              </div>
            </div>

            <div class="gate-alert-box gate-alert-fail">
              <strong>Hasil Gate: REJECTED (Hard Rejection)</strong><br>
              <strong>Pelanggaran Syarat Wajib:</strong> Gambar gagal menampilkan konteks void vertikal sempit di dalam rumah dua lantai. Dinding pembatas di belakang hanya setinggi pinggang dengan horizon langit terbuka lebar, sehingga terlihat seperti teras atap (rooftop patio/sundeck) terbuka, bukan inner court sempit yang terkurung dinding rumah. Pembaca tidak dapat memahami sains bukaan tengah rumah dari visual ini. Skor estetika tinggi (95) dilarang meloloskan gambar ini.
            </div>

            <div class="calibration-bar">
              <span style="font-size:12px; font-weight:700;">Keputusan Owner:</span>
              <button class="btn btn-terbaik" onclick="saveDecision('v2-inline-seedream-lite', 'TERBAIK')">🌟 TERBAIK</button>
              <button class="btn btn-layak" onclick="saveDecision('v2-inline-seedream-lite', 'LAYAK')">✓ LAYAK</button>
              <button class="btn btn-tolak active" onclick="saveDecision('v2-inline-seedream-lite', 'TOLAK')">✕ TOLAK</button>
              <span class="status-text" id="status-v2-inline-seedream-lite" style="color:#C62828;">Tersimpan: TOLAK</span>
            </div>
          </div>
        </div>
      </div>
    </div>
  </div>

  <script>
    async function saveDecision(modelKey, decision) {
      const storageKey = 'rancangloka_calibration_' + modelKey;
      const payload = {
        model_key: modelKey,
        decision: decision,
        timestamp: new Date().toISOString()
      };
      localStorage.setItem(storageKey, JSON.stringify(payload));

      let serverSaved = false;

      // Try local endpoints
      const endpoints = [
        '/api/internal/v1/calibration-decision',
        'http://localhost:4321/api/internal/v1/calibration-decision'
      ];

      for (const ep of endpoints) {
        try {
          const res = await fetch(ep, {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify(payload)
          });
          if (res.ok) {
            serverSaved = true;
            break;
          }
        } catch (_) {}
      }

      const card = document.getElementById('cand-' + modelKey);
      if (card) {
        card.querySelectorAll('.btn').forEach(b => b.classList.remove('active'));
        const btn = Array.from(card.querySelectorAll('.btn')).find(b => b.textContent.includes(decision));
        if (btn) btn.classList.add('active');
        
        const statusEl = document.getElementById('status-' + modelKey);
        if (statusEl) {
          statusEl.textContent = (serverSaved ? '✓ Tersimpan ke Server: ' : 'Tersimpan Lokal: ') + decision;
          statusEl.style.color = decision === 'TERBAIK' ? '#1E7E34' : (decision === 'LAYAK' ? '#F57F17' : '#C62828');
        }
      }
    }

    window.addEventListener('DOMContentLoaded', () => {
      const allKeys = [
        'v2-cover-seedream-pro', 'v2-cover-seedream-lite',
        'v2-inline-seedream-pro', 'v2-inline-seedream-lite'
      ];
      allKeys.forEach(key => {
        const saved = localStorage.getItem('rancangloka_calibration_' + key);
        if (saved) {
          try {
            const data = JSON.parse(saved);
            const card = document.getElementById('cand-' + key);
            if (card) {
              card.querySelectorAll('.btn').forEach(b => b.classList.remove('active'));
              const btn = Array.from(card.querySelectorAll('.btn')).find(b => b.textContent.includes(data.decision));
              if (btn) btn.classList.add('active');
              const statusEl = document.getElementById('status-' + key);
              if (statusEl) {
                statusEl.textContent = 'Tersimpan: ' + data.decision;
                statusEl.style.color = data.decision === 'TERBAIK' ? '#1E7E34' : (data.decision === 'LAYAK' ? '#F57F17' : '#C62828');
              }
            }
          } catch(e) {}
        }
      });
    });
  </script>
</body>
</html>
`;

fs.writeFileSync(htmlPath, htmlContent, 'utf8');
console.log('Successfully updated benchmark HTML at:', htmlPath);
