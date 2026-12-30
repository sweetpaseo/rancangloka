/**
 * LokaBridge Studio — Structured Article Parser & Client Validation
 * File: extensions/lokamedia/src/bridge/bridge-parser.js
 *
 * Parses versioned JSON packages (primary clipboard path) or Markdown fallbacks,
 * runs preflight validations, and isolates fields for Smart Repair.
 */

export function stripCodeFences(text) {
  if (!text || typeof text !== 'string') return '';
  let cleaned = text.trim();
  // Strip outer ```json ... ``` or ```markdown ... ``` or ``` ... ```
  if (cleaned.startsWith('```')) {
    cleaned = cleaned.replace(/^```(?:json|markdown)?\s*\n?/, '').replace(/\n?```\s*$/, '').trim();
  }
  return cleaned;
}

export function parseStructuredEditorialPackage(rawInput, defaultProductionId = `prod_${Date.now()}`) {
  if (!rawInput || typeof rawInput !== 'string') {
    return {
      isValid: false,
      pkg: null,
      errors: ['Input naskah kosong.'],
      warnings: [],
      missingFields: ['content']
    };
  }

  const cleaned = stripCodeFences(rawInput);
  let parsedJson = null;

  try {
    parsedJson = JSON.parse(cleaned);
  } catch (_) {
    // Not JSON, check if it's markdown
  }

  if (parsedJson && typeof parsedJson === 'object' && !Array.isArray(parsedJson)) {
    return validateAndNormalizeJsonPackage(parsedJson, defaultProductionId);
  }

  // Fallback: Parse as raw assistant Markdown
  return parseMarkdownFallback(cleaned, defaultProductionId);
}

function validateAndNormalizeJsonPackage(json, defaultProductionId) {
  const errors = [];
  const warnings = [];
  const missingFields = [];

  const title = (json.title || json.seo_title || '').trim();
  const focusKeyword = (json.focus_keyword || json.focusKeyword || '').trim().toLowerCase();
  const contentMd = (json.content_md || json.contentMd || json.content || '').trim();
  const description = (json.description || json.meta_description || '').trim();
  const slug = (json.slug || title).toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, '');

  if (!title) {
    errors.push("Field 'title' tidak boleh kosong.");
    missingFields.push('title');
  } else if (!/\?\s*$/.test(title)) {
    errors.push('Judul wajib berupa pertanyaan pembaca yang alami dan diakhiri tanda tanya.');
  }

  const firstBodyHeading = contentMd.match(/^#{1,2}\s+([^\n]+)\s*$/);
  const normalizeHeading = value => value.toLowerCase().replace(/[^\p{L}\p{N}\s]/gu, '').replace(/\s+/g, ' ').trim();
  if (firstBodyHeading && normalizeHeading(firstBodyHeading[1]) === normalizeHeading(title)) {
    errors.push('content_md diawali judul yang sudah tampil dari field title; hapus heading duplikat dan mulai dari paragraf pembuka.');
  }

  if (!focusKeyword) {
    errors.push("Field 'focus_keyword' tidak boleh kosong.");
    missingFields.push('focus_keyword');
  }

  if (!contentMd) {
    errors.push("Field 'content_md' tidak boleh kosong.");
    missingFields.push('content_md');
  } else {
    // Check editorial completeness by intent; material comparisons also have a minimum-depth floor.
    // Heading counts remain flexible so the model does not pad the article.

    // Keyword in first & last sentence check (ED-SEO-01)
    if (focusKeyword) {
      const cleanProse = contentMd
        .replace(/^#{1,6}\s+.*$/gm, '')
        .replace(/```[\s\S]*?```/g, '')
        .replace(/!\[.*?\]\(.*?\)/g, '')
        .replace(/\[([^\]]+)\]\([^)]+\)/g, '$1')
        .replace(/<[^>]+>/g, '')
        .replace(/\|.*?\|/g, '')
        .replace(/^[-*]\s+/gm, '')
        .trim();

      const sentences = cleanProse
        .split(/(?<=[.!?])\s+|\n+/)
        .map(s => s.trim())
        .filter(s => s.length > 15);

      if (sentences.length > 0) {
        const firstSentence = sentences[0] || '';
        const lastSentence = sentences[sentences.length - 1] || '';
        const normKw = focusKeyword.replace(/[–—]/g, '-');
        const firstNorm = firstSentence.toLowerCase().replace(/[–—]/g, '-');
        const lastNorm = lastSentence.toLowerCase().replace(/[–—]/g, '-');

        if (!firstNorm.includes(normKw)) {
          errors.push(`Focus keyword "${focusKeyword}" belum tercantum secara alami pada kalimat pertama pembukaan.`);
        }
        if (!lastNorm.includes(normKw)) {
          errors.push(`Focus keyword "${focusKeyword}" belum tercantum secara alami pada kalimat terakhir penutup.`);
        }
      }
    }
  }

  if (contentMd) {
    const articleBody = contentMd
      .replace(/^#{1,6}\s+.*$/gm, '')
      .replace(/```[\s\S]*?```/g, '')
      .replace(/!\[.*?\]\(.*?\)/g, ' ')
      .replace(/\[([^\]]+)\]\([^)]+\)/g, '$1')
      .replace(/<[^>]+>/g, ' ')
      .trim();
    const articleWordCount = articleBody.split(/\s+/).filter(Boolean).length;
    const comparisonAngle = /comparison|perbandingan/i.test(String(json.editorial_angle || ''));

    if (comparisonAngle && articleWordCount < 1200) {
      errors.push(`Artikel perbandingan baru sekitar ${articleWordCount} kata; Gate A meminta minimal 1.200 kata isi yang substantif. Perluas analisis dan skenario keputusan, bukan pengulangan.`);
    }
    const absoluteMatches = [...articleBody.matchAll(/\b(?:sama sekali|selalu|pasti|mustahil|tidak mungkin|tidak akan pernah|sepenuhnya)\b/gi)];
    const unqualifiedAbsoluteMatches = absoluteMatches.filter(match => {
      const prior = articleBody.slice(Math.max(0, match.index - 140), match.index);
      const sentencePrefix = prior.slice(Math.max(prior.lastIndexOf('.'), prior.lastIndexOf('?'), prior.lastIndexOf('!'), prior.lastIndexOf('\n')) + 1);
      const warnsAgainstAssumption = /\b(?:jangan|hindari)\b[\s\S]{0,90}\b(?:menganggap|beranggapan|menyimpulkan|mengasumsikan)\b[\s\S]{0,45}$/i.test(sentencePrefix);
      const explicitlyDeniesCertainty = /\b(?:tidak|bukan|belum)\s+(?:selalu|pasti)\b/i.test(sentencePrefix + match[0]);
      const deniesInference = /\b(?:tidak|bukan|belum)\b[\s\S]{0,60}\b(?:bisa|dapat)\s+(?:menyimpulkan|menganggap|beranggapan|mengasumsikan)\b[\s\S]{0,45}$/i.test(sentencePrefix);
      return !(warnsAgainstAssumption || explicitlyDeniesCertainty || deniesInference);
    });
    if (unqualifiedAbsoluteMatches.length > 0) {
      errors.push('Naskah memuat ungkapan mutlak yang perlu diverifikasi. Periksa konteks dan sumber setiap klaim; jika tidak didukung, tulis ulang dengan batasan yang akurat.');
    }
    if (/pada akhirnya|mahkota juara|benteng pertahanan|jawabannya tidak sesederhana itu|sekilas(?:,|\s)/i.test(articleBody)) {
      errors.push('Naskah memakai klise atau hiperbola yang bertentangan dengan gaya percakapan RancangLoka. Tulis ulang dengan kata sehari-hari dan penjelasan langsung.');
    }
    if (/\b(?:Anda|nggak|gak|enggak)\b/i.test(articleBody)) {
      errors.push('Naskah melanggar Owner Lexicon. Gunakan sapaan “kamu” serta bentuk negasi “tidak/bukan”.');
    }
    if (!articleBody.includes('?')) {
      errors.push('Badan artikel belum menunjukkan intonasi percakapan. Tambahkan setidaknya satu pertanyaan pembaca yang dijawab secara alami; jangan menambahkan tanda tanya secara dekoratif.');
    }
    const formalPhrases = articleBody.match(/\b(?:durabilitas|fluktuasi suhu|karakter fisik|karakteristik|konsekuensi|secara mendasar|pada dasarnya|di sisi lain|sebaliknya|oleh karena itu|dengan demikian|memegang peran|ketahanan alami|optimal|dipengaruhi oleh)\b/gi) || [];
    if (formalPhrases.length >= 6) {
      errors.push('Gate A gaya bahasa: diksi formal atau transisi template muncul berulang. Revisi agar terdengar seperti percakapan santai RancangLoka, dengan kata sehari-hari dan transisi yang bervariasi; pertahankan akurasi.');
    } else if (formalPhrases.length >= 4) {
      warnings.push('Diksi formal atau transisi template mulai berulang. Tulis ulang bagian terkait dengan kata sehari-hari dan alur yang terasa seperti percakapan; pertahankan akurasi.');
    }
    const proseSentences = articleBody.split(/(?<=[.!?])\s+/).filter(s => s.trim().split(/\s+/).length >= 8);
    const avgSentenceWords = proseSentences.length
      ? proseSentences.reduce((sum, s) => sum + s.trim().split(/\s+/).length, 0) / proseSentences.length
      : 0;
    if (avgSentenceWords > 30) {
      warnings.push('Rata-rata kalimat terlalu panjang. Pecah hanya saat ada jeda gagasan yang alami, lalu variasikan ritme agar nyaman dibaca keras.');
    }
  }
  // Visual slots normalization
  const visualSlots = Array.isArray(json.visual_slots) && json.visual_slots.length > 0
    ? json.visual_slots.map((s, idx) => ({
        visual_id: s.visual_id || (idx === 0 ? 'cover_hero' : `inline_${idx}`),
        role: s.role || (idx === 0 ? 'cover_hero' : 'inline'),
        placement_anchor: s.placement_anchor || null,
        visual_intent: s.visual_intent || '',
        generation_prompt: s.generation_prompt || s.alt_text || '',
        target_dimensions: s.target_dimensions || (idx === 0 ? '1315x660' : '16:9'),
        alt_text: s.alt_text || title,
        caption: s.caption || '',
        original_url: s.original_url || null,
        is_approved: Boolean(s.is_approved)
      }))
    : [
        {
          visual_id: 'cover_hero',
          role: 'cover_hero',
          target_dimensions: '1315x660',
          alt_text: title,
          caption: `Penerapan ${focusKeyword} pada hunian modern.`,
          generation_prompt: `Realistic photo of ${focusKeyword}, modern Indonesian tropical home, natural lighting, 35mm lens.`,
          original_url: null,
          is_approved: false
        },
        {
          visual_id: 'inline_1',
          role: 'inline',
          placement_anchor: '## 1.',
          target_dimensions: '16:9',
          alt_text: `Detail ${focusKeyword}`,
          caption: `Detail visual pendukung ${focusKeyword}.`,
          generation_prompt: `Close up detail of ${focusKeyword}, crisp texture, natural light.`,
          original_url: null,
          is_approved: false
        },
        {
          visual_id: 'inline_2',
          role: 'inline',
          placement_anchor: '## 2.',
          target_dimensions: '16:9',
          alt_text: `Penerapan ${focusKeyword} pada area utama.`,
          caption: `Contoh penerapan ${focusKeyword}.`,
          generation_prompt: `Photorealistic Indonesian home showing ${focusKeyword} in use, natural light.`,
          original_url: null,
          is_approved: false
        },
        {
          visual_id: 'inline_3',
          role: 'inline',
          placement_anchor: '## 3.',
          target_dimensions: '16:9',
          alt_text: `Detail tambahan ${focusKeyword}.`,
          caption: `Detail lain yang membantu menjelaskan ${focusKeyword}.`,
          generation_prompt: `Photorealistic explanatory view of ${focusKeyword} in an Indonesian home, natural light.`,
          original_url: null,
          is_approved: false
        },
        {
          visual_id: 'object_first',
          role: 'object_first',
          placement_anchor: 'Bagian yang membahas objek utama',
          target_dimensions: '16:9',
          alt_text: `Foto objek nyata terkait ${focusKeyword}.`,
          caption: `Objek utama yang dibahas dalam artikel.`,
          generation_prompt: `Photorealistic close-up of the real object or material discussed: ${focusKeyword}, accurate visible texture, no text.`,
          original_url: null,
          is_approved: false
        }
      ];

  const normalizedPkg = {
    schema_version: json.schema_version || '1.0.0',
    production_id: json.production_id || defaultProductionId,
    idempotency_key: json.idempotency_key || `bridge_pkg_${Date.now()}_${Math.random().toString(36).slice(2, 6)}`,
    revision: Number(json.revision) || 1,
    title,
    slug,
    focus_keyword: focusKeyword,
    secondary_keywords: json.secondary_keywords || [],
    search_intent: json.search_intent || 'informational',
    editorial_angle: json.editorial_angle || 'Problem Solving',
    custom_angle_notes: json.custom_angle_notes || '',
    description: description || title,
    seo_title: json.seo_title || title,
    content_md: contentMd,
    excerpt: json.excerpt || description || title,
    category_id: Number(json.category_id) || 8,
    tags: json.tags || [],
    key_takeaways: json.key_takeaways || [],
    faq: json.faq || [],
    references: json.references || [],
    schedule_intent: json.schedule_intent || null,
    visual_slots: visualSlots,
    external_source: json.external_source || {
      platform: 'chatgpt_plus',
      model: 'gpt-4o',
      captured_at: new Date().toISOString()
    }
  };

  return {
    isValid: errors.length === 0,
    pkg: normalizedPkg,
    errors,
    warnings,
    missingFields
  };
}

function parseMarkdownFallback(text, defaultProductionId) {
  // Use existing heuristic regex extraction for markdown
  let title = '';
  const h1Match = text.match(/^#\s+([^\n]+)/m);
  if (h1Match) title = h1Match[1].replace(/^["'`*]+|["'`*]+$/g, '').trim();

  let focusKeyword = '';
  const kwMatch = text.match(/(?:Focus Keyword|Kata Kunci Fokus|Fokus Kata Kunci|Keyword):\s*([^\n]+)/i);
  if (kwMatch) focusKeyword = kwMatch[1].replace(/^["'`*]+|["'`*]+$/g, '').trim().toLowerCase();

  let description = '';
  const descMatch = text.match(/(?:Meta Deskripsi|Deskripsi|Description):\s*([^\n]+)/i);
  if (descMatch) description = descMatch[1].replace(/^["'`*]+|["'`*]+$/g, '').trim();

  let cleanMd = text
    .replace(/^---[\s\S]*?---\s*/, '')
    .replace(/(?:Judul|Title|Focus Keyword|Meta Deskripsi|Kategori):[^\n]*\n/gi, '')
    .trim();

  if (title && !cleanMd.startsWith('# ')) {
    cleanMd = `# ${title}\n\n${cleanMd}`;
  }

  const jsonDraft = {
    schema_version: '1.0.0',
    production_id: defaultProductionId,
    title,
    focus_keyword: focusKeyword,
    description,
    content_md: cleanMd
  };

  return validateAndNormalizeJsonPackage(jsonDraft, defaultProductionId);
}
