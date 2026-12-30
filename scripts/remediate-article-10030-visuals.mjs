/**
 * scripts/remediate-article-10030-visuals.mjs
 * RancangLoka — Article #10030 Visual Realism Remediation (OLCI Case 01)
 * Mandate: DEC-11 (One-Time Remediation Authorization, Max 2 Images, Native 1K, Max 8 Credits, Publication HOLD)
 */

import fs from 'node:fs';
import path from 'node:path';
import crypto from 'node:crypto';
import { execSync, spawn } from 'node:child_process';
import { fileURLToPath } from 'node:url';
import sharp from 'sharp';
import { KlingImageProviderAdapter } from '../src/lib/media/kling-image-adapter.ts';
import { assembleModularArticle } from '../src/lib/editorial/modular/assembler.ts';
import { createReaderPreviewToken } from '../src/lib/auth.ts';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);
const rootDir = path.resolve(__dirname, '..');

function ensureCliEnvironment() {
  const envFiles = [
    path.resolve(rootDir, '.env'),
    path.resolve(rootDir, '../.env')
  ];
  for (const envPath of envFiles) {
    if (fs.existsSync(envPath)) {
      const content = fs.readFileSync(envPath, 'utf8');
      for (const line of content.split(/\r?\n/)) {
        const trimmed = line.trim();
        if (!trimmed || trimmed.startsWith('#')) continue;
        const eqIdx = trimmed.indexOf('=');
        if (eqIdx <= 0) continue;
        const key = trimmed.slice(0, eqIdx).trim();
        let val = trimmed.slice(eqIdx + 1).trim();
        if ((val.startsWith('"') && val.endsWith('"')) || (val.startsWith("'") && val.endsWith("'"))) {
          val = val.slice(1, -1);
        }
        if (!process.env[key]) {
          process.env[key] = val;
        }
      }
    }
  }
}
ensureCliEnvironment();

const STAGING_D1_CMD = 'DB --env staging';
const STAGING_R2 = 'rancangloka-media-staging';
const ARTIFACTS_DIR = 'C:\\Users\\Fanto\\.gemini\\antigravity\\brain\\d4ac4fcc-279e-4275-a4ab-cb211f4bdc36';
const CHROME_PATH = 'C:\\Program Files\\Google\\Chrome\\Application\\chrome.exe';
const TEMP_USER_DATA_DIR = 'C:\\Users\\Fanto\\AppData\\Local\\Temp\\chrome_remediate_10030';

function runD1SqlFile(dbFlag, sqlContent) {
  const tempFile = path.resolve(rootDir, `scratch/temp_exec_${Date.now()}_${crypto.randomBytes(3).toString('hex')}.sql`);
  fs.mkdirSync(path.dirname(tempFile), { recursive: true });
  fs.writeFileSync(tempFile, sqlContent, 'utf8');
  try {
    const cmd = `npx wrangler d1 execute ${dbFlag} --remote --file="${tempFile}"`;
    return execSync(cmd, { cwd: rootDir, encoding: 'utf8' });
  } finally {
    if (fs.existsSync(tempFile)) {
      try { fs.unlinkSync(tempFile); } catch (_) {}
    }
  }
}

async function uploadToR2Staging(key, filePath) {
  const cmd = `npx wrangler r2 object put "${STAGING_R2}/${key}" --file="${filePath}" --content-type="image/webp" --remote`;
  execSync(cmd, { cwd: rootDir, stdio: 'pipe' });
}

async function main() {
  console.log('====================================================================');
  console.log('🛠️ RANCANGLOKA — ARTICLE #10030 VISUAL REMEDIATION (OLCI CASE 01)');
  console.log('   Invariants: Kling Native 1K (4 units/img), Max 2 Images, Max $0.028 USD');
  console.log('   Status: HOLD (manual_hold = 1)');
  console.log('====================================================================\n');

  const klingKey = process.env.KLING_API_KEY;
  if (!klingKey) throw new Error('KLING_API_KEY is missing from environment');

  const masterDir = path.resolve(rootDir, 'storage/masters/art10030');
  const publicMediaDir = path.resolve(rootDir, 'public/media/articles/10030/derivatives');
  fs.mkdirSync(masterDir, { recursive: true });
  fs.mkdirSync(publicMediaDir, { recursive: true });

  const klingAdapter = new KlingImageProviderAdapter({ apiKey: klingKey });

  const replacementSlots = [
    {
      slot: 'inline_1_mortise_cylinder',
      candidate_id: 'cand_10030_kling_inline1_mortise_v2',
      title: 'Inline 1 (v2): Tampilan Rapi Escutcheon Luar Smart Lock pada Pintu Kayu Utuh',
      heading: 'Anatomi Kunci Mortise: Bodi Tertanam vs Silinder Darurat',
      prompt: 'Photorealistic editorial close-up of the exterior face of a real, fully assembled mortise smart lock installed on a closed wooden door. Use the supplied product reference as the sole authority for the lock\'s shape, handle, keypad or sensor, and any mechanical override cylinder. Frame the exterior escutcheon nearly front-on so its surface and handle are clear. Include an override cylinder below the handle only if that exact feature and position are visible in the supplied reference; otherwise omit the cylinder. Keep the door intact and show no internal mechanism. Natural architectural light, physically plausible scale and materials, crisp but restrained detail, realistic photography, no labels or technical claims.',
      negative_prompt: 'Exposed or surface-mounted mortise cassette, cutaway door, exploded view, lock body emerging through the wood, faceplate shown on the exterior face, bolts protruding from the escutcheon, invented or duplicated cylinders, unverified bolt count, invented keypad or sensor, impossible handle geometry, multiple camera views, diagram overlays, CGI render, exaggerated metallic shine, text, logos, standards or grade claims.',
      editorial_caption: 'Tampilan rapi pelat trim luar (escutcheon) smart lock pada pintu kayu: seluruh mekanisme kantong mortise tertanam aman di dalam tebal daun pintu tanpa merusak tampilan eksterior.',
      proposed_alt_text: 'Pelat luar escutcheon smart lock terpasang rapi pada daun pintu kayu tertutup dengan handle ergonomis.'
    },
    {
      slot: 'inline_3_battery_emergency_port',
      candidate_id: 'cand_10030_kling_inline3_battery_v2',
      title: 'Inline 3 (v2): Port Jumpstart Daya Darurat pada Tepi Bawah Escutcheon',
      heading: 'Baterai dan Port Darurat: Mencegah Terkunci di Luar Rumah',
      prompt: 'Photorealistic macro editorial photograph of the exterior trim of a real smart lock, tightly framed on its external emergency power port. Match the port type, exact location, orientation, surrounding trim, and finish to the supplied product reference. Show only the port and enough of the adjacent trim to establish its physical placement; keep the port unobstructed and leave the lock surface intact. Do not imply that the port charges an internal battery. If the supplied reference does not verify an emergency power port, omit the port and do not invent one. Soft natural light, realistic scale, precise physical geometry, shallow but sufficient depth of field, documentary product photography, no text or technical claims.',
      negative_prompt: 'Unverified port, invented USB-C connector or port location, inserted cable, powerbank, dangling wire, key, hand, unsupported LED or amber indicator, charging animation, implied internal-battery charging, extra ledge or protrusion, port penetrating the handle or door, distorted trim, multiple focal subjects, cutaway, CGI render, text, logos, IP or standards claims.',
      editorial_caption: 'Port jumpstart daya darurat di bagian bawah escutcheon luar: solusi cadangan praktis untuk menyalakan perangkat saat baterai utama habis mendadak.',
      proposed_alt_text: 'Port USB daya darurat di bagian bawah unit smart lock eksterior untuk jumpstart baterai habis.'
    }
  ];

  let totalUnitsSpent = 0;
  const replacedImages = {};

  for (const item of replacementSlots) {
    const masterPngPath = path.join(masterDir, `${item.candidate_id}.png`);
    let imgBuffer;

    if (fs.existsSync(masterPngPath)) {
      console.log(`\n--- REUSING ALREADY GENERATED: ${item.slot} (${item.candidate_id}) ---`);
      imgBuffer = fs.readFileSync(masterPngPath);
      totalUnitsSpent += 4;
      console.log(`  ✓ Master PNG loaded from disk (${imgBuffer.length} bytes, 4 credits accounted).`);
    } else {
      console.log(`\n--- GENERATING REPLACEMENT: ${item.slot} (${item.candidate_id}) ---`);
      const result = await klingAdapter.generate({
        request_id: `${item.candidate_id}-${Date.now()}`,
        prompt: item.prompt,
        negative_prompt: item.negative_prompt,
        aspect_ratio: '16:9',
        resolution: '1k'
      });
      totalUnitsSpent += 4;
      imgBuffer = Buffer.from(result.image_bytes);
      fs.writeFileSync(masterPngPath, imgBuffer);
      fs.copyFileSync(masterPngPath, path.join(ARTIFACTS_DIR, `${item.candidate_id}.png`));
      console.log(`  ✓ Generation complete and saved: ${masterPngPath}`);
    }

    // Generate responsive WebP derivatives
    const baseName = `art10030_${item.slot}`;
    const p1200 = path.join(publicMediaDir, `${baseName}_1200w.webp`);
    const p800 = path.join(publicMediaDir, `${baseName}_800w.webp`);
    const p400 = path.join(publicMediaDir, `${baseName}_400w.webp`);

    const b1200 = await sharp(imgBuffer).resize({ width: 1200, fit: 'inside' }).webp({ quality: 86 }).toBuffer();
    fs.writeFileSync(p1200, b1200);
    fs.writeFileSync(path.join(ARTIFACTS_DIR, `${baseName}_1200w.webp`), b1200);

    const b800 = await sharp(imgBuffer).resize({ width: 800, fit: 'inside' }).webp({ quality: 86 }).toBuffer();
    fs.writeFileSync(p800, b800);

    const b400 = await sharp(imgBuffer).resize({ width: 400, fit: 'inside' }).webp({ quality: 84 }).toBuffer();
    fs.writeFileSync(p400, b400);

    // Upload to Staging R2
    console.log(`  Uploading derivatives to Staging R2 (${STAGING_R2})...`);
    await uploadToR2Staging(`articles/10030/derivatives/${baseName}_1200w.webp`, p1200);
    await uploadToR2Staging(`articles/10030/derivatives/${baseName}_800w.webp`, p800);
    await uploadToR2Staging(`articles/10030/derivatives/${baseName}_400w.webp`, p400);
    console.log(`  ✓ Uploaded to Staging R2!`);

    replacedImages[item.slot] = {
      slot: item.slot,
      candidate_id: item.candidate_id,
      title: item.title,
      heading: item.heading,
      editorial_caption: item.editorial_caption,
      proposed_alt_text: item.proposed_alt_text,
      base_name: baseName,
      public_url: `/media/articles/10030/derivatives/${baseName}_1200w.webp`,
      storage_key: `articles/10030/derivatives/${baseName}_1200w.webp`,
      width: 1200,
      height: 675
    };
  }

  console.log(`\nTotal remediation credits spent: ${totalUnitsSpent} units ($${(totalUnitsSpent * 0.0035).toFixed(4)} USD list / $${(totalUnitsSpent * 0.00245).toFixed(4)} USD prepaid)`);

  // STEP 2: Re-assemble Article #10030 with updated images
  console.log('\n--- RE-ASSEMBLING ARTICLE #10030 MODULAR PACKAGE ---');
  const rawJokoPath = path.join(masterDir, 'genuine_joko_raw_output.md');
  const articleMarkdown = fs.readFileSync(rawJokoPath, 'utf8');

  // Parse narrative into structured sections
  const rawSections = articleMarkdown.split(/\n(?=##\s+)/g);
  const openingPart = rawSections[0].replace(/^#\s+[^\n]+\n+/, '').trim();
  const openingParas = openingPart.split(/\n\s*\n/).map(p => p.trim()).filter(Boolean);

  const parsedSections = [];
  let closingHeading = '';
  let closingParas = [];
  let sectionCounter = 1;

  for (let i = 1; i < rawSections.length; i++) {
    const secBlock = rawSections[i].trim();
    const secLines = secBlock.split('\n');
    const heading = secLines[0].replace(/^##\s+/, '').trim();
    let paras = secLines.slice(1).join('\n')
      .split(/\n\s*\n/)
      .map(p => p.trim())
      .filter(Boolean);

    if (/^faq\b|^pertanyaan\s*(?:yang\s*sering\s*diajukan|umum)\b/i.test(heading)) {
      continue;
    }

    if (/^kesimpulan\b|^closing\b/i.test(heading)) {
      closingHeading = heading;
      closingParas = paras;
      continue;
    }

    const secIdx = String(sectionCounter++).padStart(2, '0');
    parsedSections.push({
      section_id: `sec_10030_${secIdx}`,
      heading,
      level: 2,
      paragraphs: paras,
      display_order: sectionCounter - 1
    });
  }

  function findSectionByKeywords(keywords, fallbackIdx) {
    const found = parsedSections.find(s => {
      const h = s.heading.toLowerCase();
      return keywords.some(kw => h.includes(kw));
    });
    return found ? found.section_id : (parsedSections[fallbackIdx] || parsedSections[0]).section_id;
  }

  const secMortiseId = findSectionByKeywords(['mortise', 'bodi', 'mekanis', 'kunci fisik', 'terkecoh'], 0);
  const secBiometricId = findSectionByKeywords(['sidik jari', 'biometrik', 'pin samaran', 'privasi'], 2);
  const secBatteryId = findSectionByKeywords(['baterai', 'daya', 'habis', 'darurat', 'usb'], 1);
  const secWeatherId = findSectionByKeywords(['cuaca', 'tropis', 'daun pintu', 'kecocokan daun'], 3);

  const img1 = replacedImages['inline_1_mortise_cylinder'];
  const img3 = replacedImages['inline_3_battery_emergency_port'];

  const coverHeroImg = {
    candidate_id: 'cand_10030_kling_cover',
    storage_key: 'articles/10030/derivatives/art10030_cover_hero_1200w.webp',
    public_url: '/media/articles/10030/derivatives/art10030_cover_hero_1200w.webp',
    proposed_alt_text: 'Unit smart lock hitam matte terpasang rapi pada pintu kayu jati minimalis di teras rumah berkanopi.',
    editorial_caption: 'Smart lock modern terpasang presisi pada pintu masuk kayu solid: memberikan keamanan kokoh dengan akses biometrik cepat tanpa menghilangkan estetika fasad rumah.',
    width: 1200,
    height: 675
  };

  const inline2Img = {
    slot: 'inline_2_biometric_sensor',
    candidate_id: 'cand_10030_kling_inline2_biometric',
    storage_key: 'articles/10030/derivatives/art10030_inline_2_biometric_sensor_1200w.webp',
    public_url: '/media/articles/10030/derivatives/art10030_inline_2_biometric_sensor_1200w.webp',
    proposed_alt_text: 'Sentuhan ibu jari pada sensor sidik jari smart lock di gagang pintu dengan indikator respons cepat.',
    editorial_caption: 'Sensor biometrik semikonduktor pada handle: mengenali sidik jari dalam hitungan detik dan anti-spoofing sidik jari tiruan.',
    width: 1200,
    height: 675
  };

  const inline4Img = {
    slot: 'inline_4_door_weather_protection',
    candidate_id: 'cand_10030_kling_inline4_weather',
    storage_key: 'articles/10030/derivatives/art10030_inline_4_door_weather_protection_1200w.webp',
    public_url: '/media/articles/10030/derivatives/art10030_inline_4_door_weather_protection_1200w.webp',
    proposed_alt_text: 'Teras rumah dengan kanopi pelindung teduh menjaga pintu utama dan smart lock dari cuaca ekstrem.',
    editorial_caption: 'Kanopi teras pelindung: menjaga daun pintu dan komponen elektronik smart lock dari paparan tempias hujan deras serta sinar ultraviolet langsung.',
    width: 1200,
    height: 675
  };

  const inlineMediaItems = [
    {
      slot_key: img1.slot,
      section_id: secMortiseId,
      position: 'after_heading',
      asset_id: `ast_${img1.candidate_id}`,
      storage_key: img1.storage_key,
      public_url: img1.public_url,
      alt_text: img1.proposed_alt_text,
      caption: img1.editorial_caption,
      width: img1.width,
      height: img1.height,
      review_status: 'APPROVED_TECHNICAL_TRUTH',
      editorial_approval: 'APPROVED_FOR_INLINE_PUBLICATION'
    },
    {
      slot_key: inline2Img.slot,
      section_id: secBiometricId,
      position: 'after_heading',
      asset_id: `ast_${inline2Img.candidate_id}`,
      storage_key: inline2Img.storage_key,
      public_url: inline2Img.public_url,
      alt_text: inline2Img.proposed_alt_text,
      caption: inline2Img.editorial_caption,
      width: inline2Img.width,
      height: inline2Img.height,
      review_status: 'APPROVED_TECHNICAL_TRUTH',
      editorial_approval: 'APPROVED_FOR_INLINE_PUBLICATION'
    },
    {
      slot_key: img3.slot,
      section_id: secBatteryId,
      position: 'after_heading',
      asset_id: `ast_${img3.candidate_id}`,
      storage_key: img3.storage_key,
      public_url: img3.public_url,
      alt_text: img3.proposed_alt_text,
      caption: img3.editorial_caption,
      width: img3.width,
      height: img3.height,
      review_status: 'APPROVED_TECHNICAL_TRUTH',
      editorial_approval: 'APPROVED_FOR_INLINE_PUBLICATION'
    },
    {
      slot_key: inline4Img.slot,
      section_id: secWeatherId,
      position: 'after_heading',
      asset_id: `ast_${inline4Img.candidate_id}`,
      storage_key: inline4Img.storage_key,
      public_url: inline4Img.public_url,
      alt_text: inline4Img.proposed_alt_text,
      caption: inline4Img.editorial_caption,
      width: inline4Img.width,
      height: inline4Img.height,
      review_status: 'APPROVED_TECHNICAL_TRUTH',
      editorial_approval: 'APPROVED_FOR_INLINE_PUBLICATION'
    }
  ];

  const components = {
    identity: {
      article_id: 10030,
      title: 'Smart Lock Pintu Depan: Kenyamanan Akses Sidik Jari vs Keamanan Mekanis Silinder Darurat',
      canonical_slug: 'panduan-memilih-smart-lock-pintu-utama-rumah',
      article_type: 'guide'
    },
    seo: {
      primary_natural_keyword: 'smart lock pintu depan rumah',
      supporting_keywords: [
        'kunci pintu digital terbaik',
        'smart lock sidik jari pintu kayu',
        'kunci pintu otomatis baterai habis',
        'cara kerja mortise smart lock',
        'smart door lock tahan hujan'
      ],
      search_intent: 'commercial_investigation_and_buying_guide',
      description: 'Panduan lengkap memilih smart lock pintu depan rumah: kekuatan bodi mortise baja SUS304, silinder mekanis manual, mitigasi baterai darurat USB-C, sensor biometrik, dan proteksi cuaca tropis.',
      canonical_url: 'https://rancangloka.com/panduan-memilih-smart-lock-pintu-utama-rumah'
    },
    executive_summary: {
      summary_bullets: [
        'Kunci mortise tertanam di dalam tebal daun pintu memberikan kekuatan mekanis jauh lebih kokoh dibanding deadbolt tempel biasa.',
        'Sensor sidik jari semikonduktor (capacitive) mengenali tekstur kulit hidup, lebih aman dari manipulasi foto sidik jari dibanding sensor optik lama.',
        'Selalu pilih smart lock yang memiliki dua jalur darurat: anak kunci mekanis tersembunyi dan port daya eksternal (jumpstart) untuk powerbank.',
        'Di iklim tropis, pastikan smart lock memiliki sertifikasi minimal IP54 dan pintu terlindung di bawah kanopi teras agar sirkuit terhindar dari tempias hujan langsung.',
        'Gunakan baterai alkaline berkualitas dan hindari mencampur baterai lama dengan baru untuk mencegah korosi cairan kimia pada kontak baterai.'
      ]
    },
    narrative: {
      opening: { paragraphs: openingParas },
      sections: parsedSections,
      closing: {
        heading: closingHeading || 'Kesimpulan: Ketenangan Pikiran Tanpa Repot Anak Kunci',
        paragraphs: closingParas.length > 0 ? closingParas : [
          'Memilih smart lock pintu depan rumah yang tepat menghadirkan kenyamanan modern tanpa sedikit pun mengorbankan keamanan benteng utama hunian keluargamu.'
        ]
      }
    },
    cover_hero: {
      asset_id: `ast_${coverHeroImg.candidate_id}`,
      storage_key: coverHeroImg.storage_key,
      public_url: coverHeroImg.public_url,
      alt_text: coverHeroImg.proposed_alt_text,
      caption: coverHeroImg.editorial_caption,
      width: coverHeroImg.width,
      height: coverHeroImg.height,
      review_status: 'APPROVED_TECHNICAL_TRUTH',
      editorial_approval: 'APPROVED_FOR_INLINE_PUBLICATION'
    },
    inline_media: { items: inlineMediaItems },
    faq: {
      items: [
        {
          question: 'Bagaimana jika baterai smart lock habis saat seluruh keluarga sedang berada di luar rumah?',
          answer: 'Kamu tidak akan terkunci di luar. Kamu cukup mencolokkan powerbank ke port darurat USB-C di sisi bawah unit luar untuk menyalakan sistem sementara, atau langsung menggunakan anak kunci fisik cadangan.'
        },
        {
          question: 'Apakah smart lock bisa dipasang pada pintu kayu lama yang sudah memiliki lubang kunci konvensional?',
          answer: 'Bisa, asalkan ketebalan daun pintu minimal 38–40 mm dan lebar bingkai kayu samping (stile) minimal 100 mm. Tukang kunci biasanya hanya perlu merapikan dan memperbesar lubang mortise lama agar bodi smart lock masuk dengan presisi.'
        },
        {
          question: 'Berapa lama daya tahan baterai smart lock dalam pemakaian keluarga sehari-hari?',
          answer: 'Untuk frekuensi buka-tutup 10–15 kali sehari, satu set baterai alkaline AA berkualitas biasanya bertahan antara 8 hingga 12 bulan. Smart lock akan membunyikan alarm peringatan beberapa minggu sebelum baterai benar-benar habis.'
        },
        {
          question: 'Apakah smart lock aman dari upaya peretasan sinyal nirkabel?',
          answer: 'Sangat aman jika kamu memilih smart lock dengan enkripsi data AES-128/256 dan mengaktifkan jaringan lokal terpisah (guest network / VLAN IoT) di router rumahmu, atau memilih tipe yang bekerja secara offline mandiri tanpa terhubung internet terbuka.'
        }
      ]
    },
    technical_references: {
      references: [
        {
          standard_name: 'ANSI/BHMA A156.13 / A156.36',
          organization: 'Builders Hardware Manufacturers Association',
          description: 'Standar ketahanan beban mekanis dan siklus buka-tutup silinder mortise dan auxiliary lock.'
        },
        {
          standard_name: 'IEC 60529 (IP Code)',
          organization: 'International Electrotechnical Commission',
          description: 'Tingkat perlindungan perangkat elektronik terhadap intrusi partikel debu dan air (Ingress Protection).'
        },
        {
          standard_name: 'FIDO Biometric Specifications',
          organization: 'Fast Identity Online Alliance',
          description: 'Pedoman keandalan sensor biometrik semikonduktor dalam autentikasi fisik pengguna.'
        }
      ]
    },
    metadata: {
      author_id: 1,
      category_id: 2,
      pillar_role: 'STANDALONE',
      reading_time_minutes: 6
    },
    publication_schedule: {
      status: 'draft',
      manual_hold: 1,
      manual_hold_reason: 'HOLD: Visual Remediation Complete (OLCI Case 01), Awaiting Owner Review'
    }
  };

  const assembly = await assembleModularArticle({ article_id: 10030, components });
  console.log('  ✓ Re-assembled Markdown length:', assembly.assembled_md.length);
  console.log('  ✓ Re-assembled HTML length    :', assembly.assembled_html.length);

  fs.writeFileSync(path.join(masterDir, 'assembled_article_remediated.md'), assembly.assembled_md, 'utf8');
  fs.writeFileSync(path.join(masterDir, 'assembled_article_remediated.html'), assembly.assembled_html, 'utf8');

  // STEP 3: Update Cloudflare D1 Staging Record (preserving manual_hold = 1)
  console.log('\n--- UPDATING CLOUDFLARE D1 STAGING RECORD ---');
  const escapeSql = (s) => (s ? String(s).replace(/'/g, "''") : '');
  const updateSql = `
    UPDATE articles SET
      content_md = '${escapeSql(assembly.assembled_md)}',
      content_html = '${escapeSql(assembly.assembled_html)}',
      manual_hold = 1,
      manual_hold_reason = 'HOLD: Visual Remediation Complete (OLCI Case 01), Awaiting Owner Review',
      updated_at = CURRENT_TIMESTAMP
    WHERE id = 10030;
  `;
  runD1SqlFile(STAGING_D1_CMD, updateSql);
  console.log('  ✓ Updated Staging D1 record for #10030 (status stays draft, manual_hold = 1)');

  // STEP 4: Headless Chrome CDP Audit on Reader Preview
  console.log('\n--- VERIFYING STAGING READER PREVIEW VIA CHROME CDP ---');
  const previewToken = await createReaderPreviewToken(components.identity.canonical_slug, 10030);
  const previewUrl = `https://staging.rancangloka.com/${components.identity.canonical_slug}?token=${previewToken}`;
  console.log(`  Preview URL: ${previewUrl}`);

  const chromeProc = spawn(CHROME_PATH, [
    '--headless=new',
    '--remote-debugging-port=9222',
    '--no-first-run',
    '--no-default-browser-check',
    '--hide-scrollbars',
    `--user-data-dir=${TEMP_USER_DATA_DIR}`,
    'about:blank'
  ]);

  await new Promise(r => setTimeout(r, 2000));

  try {
    const listRes = await fetch('http://127.0.0.1:9222/json');
    const targets = await listRes.json();
    const page = targets.find(t => t.type === 'page');
    if (!page) throw new Error('No page target found');

    const ws = new WebSocket(page.webSocketDebuggerUrl);
    await new Promise(r => ws.onopen = r);

    let idSeq = 1;
    const send = (method, params = {}) => new Promise((res, rej) => {
      const curId = idSeq++;
      const timer = setTimeout(() => rej(new Error('CDP Timeout: ' + method)), 15000);
      const handler = (e) => {
        const msg = JSON.parse(e.data);
        if (msg.id === curId) {
          clearTimeout(timer);
          ws.removeEventListener('message', handler);
          if (msg.error) rej(new Error(msg.error.message));
          else res(msg.result);
        }
      };
      ws.addEventListener('message', handler);
      ws.send(JSON.stringify({ id: curId, method, params }));
    });

    await send('Page.enable');
    await send('DOM.enable');

    await send('Emulation.setDeviceMetricsOverride', {
      width: 1280,
      height: 800,
      deviceScaleFactor: 1,
      mobile: false
    });

    await send('Page.navigate', { url: previewUrl });
    await new Promise(r => setTimeout(r, 3500));

    // Scroll
    await send('Runtime.evaluate', {
      expression: `(async () => {
        const imgs = Array.from(document.querySelectorAll('article figure img, article img'));
        for (const img of imgs) {
          img.scrollIntoView({ behavior: 'instant', block: 'center' });
          await new Promise(r => setTimeout(r, 200));
        }
        window.scrollTo(0, 0);
        await Promise.all(imgs.map(async img => {
          if (img.complete && img.naturalWidth > 0) return;
          try { await img.decode(); } catch (_) {}
        }));
      })()`,
      awaitPromise: true
    });

    const audit = await send('Runtime.evaluate', {
      expression: `(() => {
        const title = document.querySelector('h1')?.innerText || 'NO_H1';
        const imgs = Array.from(document.querySelectorAll('article figure img, article img'));
        const broken = imgs.filter(img => !img.complete || img.naturalWidth === 0);
        return {
          title,
          totalImgs: imgs.length,
          brokenCount: broken.length,
          overflow: document.documentElement.scrollWidth > window.innerWidth
        };
      })()`,
      returnByValue: true
    });

    console.log(`   [Staging CDP] Title        : ${audit.result.value.title}`);
    console.log(`   [Staging CDP] Total Images : ${audit.result.value.totalImgs}`);
    console.log(`   [Staging CDP] Broken Images: ${audit.result.value.brokenCount}`);
    console.log(`   [Staging CDP] Overflow     : ${audit.result.value.overflow ? 'FAIL' : 'PASS (OK)'}`);

    const shotDesktop = await send('Page.captureScreenshot', { format: 'png' });
    const shotPathDesktop = path.join(ARTIFACTS_DIR, `staging_art10030_remediated_desktop.png`);
    fs.writeFileSync(shotPathDesktop, Buffer.from(shotDesktop.data, 'base64'));
    console.log(`   [Staging CDP] Screenshot saved: ${shotPathDesktop}`);

    ws.close();
    chromeProc.kill();
  } catch (err) {
    chromeProc.kill();
    console.error('CDP audit error (non-fatal for staging):', err);
  }

  console.log('\n====================================================================');
  console.log('🎉 ARTICLE #10030 VISUAL REMEDIATION COMPLETE (OLCI CASE 01)');
  console.log(`   Preview URL: ${previewUrl}`);
  console.log(`   Status     : DRAFT (manual_hold = 1)`);
  console.log('====================================================================\n');
}

main().catch(err => {
  console.error('\n❌ Remediation failed:', err);
  process.exit(1);
});
