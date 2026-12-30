/**
 * LokaBridge Studio — Master Workstation Controller & UI
 * File: extensions/lokamedia/src/bridge/bridge-ui.js
 *
 * Implements the complete LokaBridge Studio Experience in the Chrome Side Panel:
 * 1. Brief Builder (Presets & Owner Custom Angle, Keyword Preflight, Cannibalization check)
 * 2. Dynamic Prompt Builder (Modular hierarchical assembly, 1-click copy & insert)
 * 3. Content Package Parser & Smart Repair (Clipboard structured JSON, error diagnosis, targeted repair)
 * 4. Visual Production Manager (1315x660 cover, 16:9 inlines, prompt/capture/upload/approve)
 * 5. Jobs Dashboard (Real-time pipelines, per-asset progress, Reader Preview, concurrent session start)
 * 6. Production History, Publication Calendar (Asia/Jakarta), and Notifications
 */

import { BridgeApiClient } from './bridge-api.js';
import {
  parseStructuredEditorialPackage,
  stripCodeFences
} from './bridge-parser.js';
import {
  buildArticlePrompt,
  buildVisualPrompt,
  buildSmartRepairPrompt,
  PROMPT_VERSION,
  LOKA_CATEGORIES
} from './bridge-prompt-builder.js';
import {
  saveSession,
  getSession,
  listSessions,
  deleteSession,
  saveCustomAngle,
  listCustomAngles,
  addNotification,
  listNotifications,
  markNotificationRead
} from './bridge-storage.js';

function escapePreviewHtml(value) {
  return String(value ?? '').replace(/[&<>"']/g, char => ({
    '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;'
  })[char]);
}

function safePreviewUrl(value) {
  try {
    const url = new URL(String(value || ''));
    return url.protocol === 'https:' || url.protocol === 'http:' ? url.href : '';
  } catch (_) {
    return '';
  }
}

function renderEditorialReview(pkg, visualSlots) {
  const tags = Array.isArray(pkg?.tags) ? pkg.tags.filter(Boolean) : [];
  const takeaways = Array.isArray(pkg?.key_takeaways) ? pkg.key_takeaways.filter(Boolean) : [];
  const faqs = Array.isArray(pkg?.faq) ? pkg.faq.filter(item => item?.question || item?.answer) : [];
  const references = Array.isArray(pkg?.references) ? pkg.references.filter(item => item?.title || item?.url) : [];
  const slots = Array.isArray(visualSlots) ? visualSlots : [];
  const sections = [];
  const section = (title, body) => '<div class="article-review-section"><strong>' + title + '</strong>' + body + '</div>';

  if (tags.length) {
    sections.push(section('Tag', '<div class="article-review-tags">' + tags.map(tag => '<span>' + escapePreviewHtml(tag) + '</span>').join('') + '</div>'));
  }
  if (takeaways.length) {
    sections.push(section('Poin utama', '<ul>' + takeaways.map(item => '<li>' + escapePreviewHtml(item) + '</li>').join('') + '</ul>'));
  }
  if (faqs.length) {
    sections.push(section('FAQ (' + faqs.length + ')', faqs.map(item => '<div class="article-review-faq"><b>' + escapePreviewHtml(item.question || '') + '</b><p>' + escapePreviewHtml(item.answer || '') + '</p></div>').join('')));
  }
  if (references.length) {
    sections.push(section('Referensi (' + references.length + ')', '<ul>' + references.map(item => {
      const safeUrl = safePreviewUrl(item.url);
      const label = item.title || safeUrl || item.url || '';
      const link = safeUrl ? '<a href="' + escapePreviewHtml(safeUrl) + '" target="_blank" rel="noopener noreferrer">' + escapePreviewHtml(label) + '</a>' : escapePreviewHtml(label);
      return '<li>' + link + (item.notes ? '<div class="article-review-note">' + escapePreviewHtml(item.notes) + '</div>' : '') + '</li>';
    }).join('') + '</ul>'));
  }
  if (slots.length) {
    sections.push(section('Rencana visual (' + slots.length + ' slot)', '<ul>' + slots.map(slot => '<li><b>' + escapePreviewHtml(slot.visual_id || slot.role || 'visual') + '</b> — ' + escapePreviewHtml(slot.alt_text || 'Alt text belum diisi') + '<div class="article-review-note">' + escapePreviewHtml(slot.target_dimensions || '') + (slot.caption ? ' · ' + escapePreviewHtml(slot.caption) : '') + '</div></li>').join('') + '</ul>'));
  }
  return '<details class="article-review-details"><summary>Ringkasan editorial dan materi pendukung</summary>' + sections.join('') + '</details>';
}

function renderPreviewInline(value) {
  return escapePreviewHtml(value)
    .replace(/\[([^\]]+)\]\((https?:\/\/[^\s)]+)\)/g, '<a href="$2" target="_blank" rel="noopener noreferrer">$1</a>')
    .replace(/\*\*(.+?)\*\*/g, '<strong>$1</strong>')
    .replace(/\*(.+?)\*/g, '<em>$1</em>')
    .replace(/`([^`]+)`/g, '<code>$1</code>');
}

function isPreviewTableRow(line) {
  return /^\s*\|.*\|\s*$/.test(line);
}

function previewTableCells(line) {
  return line.trim().replace(/^\|/, '').replace(/\|$/, '').split('|').map(cell => cell.trim());
}

function renderArticlePreview(markdown) {
  const lines = String(markdown || '').replace(/\r\n/g, '\n').split('\n');
  const blocks = [];
  let i = 0;

  while (i < lines.length) {
    const line = lines[i].trim();
    if (!line) { i += 1; continue; }

    const heading = line.match(/^(#{1,6})\s+(.+)$/);
    if (heading) {
      const level = heading[1].length >= 3 ? 3 : 2;
      blocks.push('<h' + level + '>' + renderPreviewInline(heading[2]) + '</h' + level + '>');
      i += 1;
      continue;
    }

    if (isPreviewTableRow(line) && i + 1 < lines.length && /^\s*\|?\s*:?-{3,}/.test(lines[i + 1])) {
      const headers = previewTableCells(line);
      i += 2;
      const rows = [];
      while (i < lines.length && isPreviewTableRow(lines[i])) {
        rows.push(previewTableCells(lines[i]));
        i += 1;
      }
      const head = '<thead><tr>' + headers.map(cell => '<th>' + renderPreviewInline(cell) + '</th>').join('') + '</tr></thead>';
      const body = '<tbody>' + rows.map(row => '<tr>' + headers.map((_, col) => '<td>' + renderPreviewInline(row[col] || '') + '</td>').join('') + '</tr>').join('') + '</tbody>';
      blocks.push('<div class="article-preview-table-wrap"><table>' + head + body + '</table></div>');
      continue;
    }

    const listMatch = line.match(/^([-*+]\s+|\d+[.)]\s+)/);
    if (listMatch) {
      const ordered = /^\d/.test(listMatch[1]);
      const tag = ordered ? 'ol' : 'ul';
      const items = [];
      while (i < lines.length && new RegExp(ordered ? '^\\s*\\d+[.)]\\s+' : '^\\s*[-*+]\\s+').test(lines[i])) {
        items.push('<li>' + renderPreviewInline(lines[i].replace(/^\s*(?:[-*+]\s+|\d+[.)]\s+)/, '')) + '</li>');
        i += 1;
      }
      blocks.push('<' + tag + '>' + items.join('') + '</' + tag + '>');
      continue;
    }

    if (line.startsWith('>')) {
      const quote = [];
      while (i < lines.length && /^\s*>/.test(lines[i])) {
        quote.push(renderPreviewInline(lines[i].replace(/^\s*>\s?/, '')));
        i += 1;
      }
      blocks.push('<blockquote>' + quote.join('<br>') + '</blockquote>');
      continue;
    }

    const paragraph = [line];
    i += 1;
    while (i < lines.length && lines[i].trim() && !/^\s*(#{1,6}\s+|[-*+]\s+|\d+[.)]\s+|>)/.test(lines[i]) && !isPreviewTableRow(lines[i])) {
      paragraph.push(lines[i].trim());
      i += 1;
    }
    blocks.push('<p>' + renderPreviewInline(paragraph.join(' ')) + '</p>');
  }

  return blocks.join('');
}

export class BridgeUiManager {
  constructor({ container, apiClient, storage }) {
    this.container = container;
    this.api = apiClient;
    this.storage = storage;

    // Active Workstation State
    this.activeTab = 'brief'; // 'brief' | 'content' | 'visual' | 'jobs' | 'history' | 'calendar' | 'notifications' | 'settings'
    this.productionId = `prod_${Date.now()}_${Math.random().toString(36).slice(2, 6)}`;
    this.brief = {
      topic: '',
      focusKeyword: '',
      secondaryKeywords: '',
      angle: 'Problem Solving',
      customAngleNotes: '',
      referenceUrls: '',
      referenceText: '',
      targetAudience: 'Pemilik rumah tinggal tropis di Indonesia',
      category: '',
      categoryId: 0,
      provider: 'chatgpt_plus',
      scheduleDate: '',
      scheduleTime: '10:00'
    };

    this.editorialContext = null;
    this.activePackage = null;
    this.validationErrors = [];
    this.validationWarnings = [];
    this.packageGatePassed = false;
    this.visualSlots = [
      {
        visual_id: 'cover_hero',
        role: 'cover_hero',
        target_dimensions: '1315x660',
        alt_text: '',
        caption: '',
        generation_prompt: '',
        original_url: null,
        is_approved: false
      },
      {
        visual_id: 'inline_1',
        role: 'inline',
        placement_anchor: '## 1.',
        target_dimensions: '16:9',
        alt_text: '',
        caption: '',
        generation_prompt: '',
        original_url: null,
        is_approved: false
      }
    ];

    this.currentJob = null;
    this.jobPollTimer = null;
    this.unreadNotifCount = 0;
    this.visualPreviewUrls = new Map();
  }

  visualPreviewSrc(slot, index) {
    if (slot?.candidate_blob instanceof Blob) {
      const cached = this.visualPreviewUrls.get(index);
      if (cached?.blob === slot.candidate_blob) return cached.url;
      if (cached?.url) URL.revokeObjectURL(cached.url);
      const url = URL.createObjectURL(slot.candidate_blob);
      this.visualPreviewUrls.set(index, { blob: slot.candidate_blob, url });
      return url;
    }
    return slot?.original_url || '';
  }

  async init() {
    this.render();
    this.bindGlobalEvents();
    await this.loadInitialData();
  }

  async loadInitialData() {
    try {
      // Load context from Gateway
      this.editorialContext = await this.api.getEditorialContext();
      this.updateConnectionStatus(true);
    } catch (err) {
      this.updateConnectionStatus(false, err.message);
    }

    // Load unread notifications
    try {
      const notifs = await listNotifications();
      this.unreadNotifCount = notifs.filter(n => !n.read).length;
      const badge = this.container.querySelector('#notif-badge');
      if (badge) {
        badge.textContent = this.unreadNotifCount > 0 ? String(this.unreadNotifCount) : '';
        badge.style.display = this.unreadNotifCount > 0 ? 'inline-block' : 'none';
      }
    } catch (_) {}
  }

  updateConnectionStatus(connected, error = null) {
    const el = this.container.querySelector('#studio-connection-badge');
    if (!el) return;
    if (connected) {
      el.className = 'studio-badge badge-success';
      el.textContent = 'Gateway: Terhubung';
    } else {
      el.className = 'studio-badge badge-danger';
      el.textContent = 'Gateway: Terputus';
      if (error) el.title = error;
    }
  }

  render() {
    this.container.innerHTML = `
      <div class="studio-workstation">
        <!-- Sub-Header Status & Nav -->
        <div class="studio-header">
          <div class="studio-title-row">
            <div>
              <span class="studio-brand">LokaBridge Studio</span>
              <span class="studio-version">v${PROMPT_VERSION}</span>
            </div>
            <div id="studio-connection-badge" class="studio-badge badge-neutral">Memeriksa...</div>
          </div>

          <!-- Secondary Access Links -->
          <div class="studio-subbar">
            <button type="button" class="subbar-link" data-sub="history">🕒 Histori</button>
            <button type="button" class="subbar-link" data-sub="calendar">📅 Kalender</button>
            <button type="button" class="subbar-link" data-sub="notifications">
              🔔 Notifikasi <span id="notif-badge" class="notif-pill" style="display:none;">0</span>
            </button>
            <button type="button" class="subbar-link" data-sub="settings">⚙️ Settings</button>
          </div>

          <!-- Primary Navigation Tabs -->
          <nav class="studio-tabs">
            <button type="button" class="studio-tab-btn active" data-tab="brief">1. Brief</button>
            <button type="button" class="studio-tab-btn" data-tab="content">2. Naskah</button>
            <button type="button" class="studio-tab-btn" data-tab="visual">3. Gambar</button>
            <button type="button" class="studio-tab-btn" data-tab="jobs">4. Status</button>
          </nav>
        </div>

        <!-- Main Tab Panels Container -->
        <div id="studio-tab-content" class="studio-content-body">
          ${this.renderBriefTab()}
        </div>

        <div id="studio-toast" class="studio-toast" style="display:none;"></div>
      </div>
    `;
  }

  switchTab(tabName) {
    if (tabName === 'visual' && (!this.activePackage || !this.packageGatePassed)) {
      tabName = 'content';
      this.showToast(
        this.activePackage
          ? 'Perbaiki kesalahan validasi Gate A sebelum lanjut ke gambar.'
          : 'Tempel, periksa, dan validasi naskah sebelum lanjut ke gambar.',
        'warning'
      );
    }
    this.activeTab = tabName;
    const tabBtns = this.container.querySelectorAll('.studio-tab-btn');
    tabBtns.forEach(btn => {
      btn.classList.toggle('active', btn.dataset.tab === tabName);
    });

    const subLinks = this.container.querySelectorAll('.subbar-link');
    subLinks.forEach(lnk => {
      lnk.classList.toggle('active', lnk.dataset.sub === tabName);
    });

    const body = this.container.querySelector('#studio-tab-content');
    if (!body) return;

    if (tabName === 'brief') body.innerHTML = this.renderBriefTab();
    else if (tabName === 'content') body.innerHTML = this.renderContentTab();
    else if (tabName === 'visual') body.innerHTML = this.renderVisualTab();
    else if (tabName === 'jobs') body.innerHTML = this.renderJobsTab();
    else if (tabName === 'history') this.renderHistoryView(body);
    else if (tabName === 'calendar') this.renderCalendarView(body);
    else if (tabName === 'notifications') this.renderNotificationsView(body);
    else if (tabName === 'settings') body.innerHTML = this.renderSettingsView();

    this.bindTabEvents(tabName);
  }

  showToast(message, type = 'info') {
    const toast = this.container.querySelector('#studio-toast');
    if (!toast) return;
    toast.textContent = message;
    toast.className = `studio-toast toast-${type}`;
    toast.style.display = 'block';
    setTimeout(() => {
      toast.style.display = 'none';
    }, 3500);
  }

  // -------------------------------------------------------------------
  // TAB 1: BRIEF BUILDER
  // -------------------------------------------------------------------
  renderBriefTab() {
    return `
      <div class="studio-panel-tab">
        <section class="studio-card" style="border-left:3px solid var(--accent);">
          <strong>Langkah 1 dari 4 — Tentukan brief artikel</strong>
          <div style="font-size:12px; margin-top:4px;">Isi topik, keyword utama, dan kategori. Pilih sudut pandang; referensi boleh ditambahkan kalau ada. Setelah itu tekan <b>Susun & Salin Prompt</b>, lalu kirim prompt ke ChatGPT atau Gemini.</div>
        </section>
        <section class="studio-card">
          <div class="card-head">
            <h3>Detail Artikel</h3>
          </div>

          <div class="studio-form-group">
            <label>Topik / Pertanyaan Pembaca *</label>
            <input type="text" id="brief-topic" class="studio-input" placeholder="Misal: Perbandingan gypsum vs GRC untuk plafon" value="${this.brief.topic}">
          </div>

          <div class="studio-form-group">
            <label>Keyword Utama *</label>
            <div style="display:flex; gap:6px;">
              <input type="text" id="brief-keyword" class="studio-input" placeholder="Misal: plafon drop ceiling gypsum" value="${this.brief.focusKeyword}">
              <button type="button" id="btn-preflight-kw" class="btn-secondary btn-sm" title="Cek apakah topik serupa sudah pernah dibahas">Cek topik</button>
            </div>
            <div id="preflight-status" style="font-size:11px; margin-top:4px; display:none;"></div>
          </div>

          <div class="studio-form-group">
            <label>Keyword Pendukung (opsional, satu per baris)</label>
            <textarea id="brief-secondary-keywords" class="studio-textarea" rows="2" placeholder="Contoh: papan GRC; plafon tahan lembap">${escapePreviewHtml(this.brief.secondaryKeywords)}</textarea>
          </div>

          <div class="studio-form-group">
            <label>Kategori Artikel *</label>
            <select id="brief-category" class="studio-select">
              <option value="">Pilih kategori RancangLoka</option>
              ${LOKA_CATEGORIES.map(c => `<option value="${c.id}" ${Number(this.brief.categoryId) === c.id ? 'selected' : ''}>${c.name}</option>`).join('')}
            </select>
          </div>

          <div class="studio-form-group">
            <label>Sudut Artikel *</label>
            <select id="brief-angle" class="studio-select">
              <option value="Problem Solving" ${this.brief.angle === 'Problem Solving' ? 'selected' : ''}>Mencari solusi masalah</option>
              <option value="Practical Guide" ${this.brief.angle === 'Practical Guide' ? 'selected' : ''}>Panduan praktis</option>
              <option value="Material Comparison" ${this.brief.angle === 'Material Comparison' ? 'selected' : ''}>Membandingkan bahan atau produk</option>
              <option value="Technical Insight" ${this.brief.angle === 'Technical Insight' ? 'selected' : ''}>Penjelasan teknis</option>
              <option value="Architectural Inspiration" ${this.brief.angle === 'Architectural Inspiration' ? 'selected' : ''}>Inspirasi desain dan ruang</option>
              <option value="Owner Custom Angle" ${this.brief.angle === 'Owner Custom Angle' ? 'selected' : ''}>Arahan khusus dari saya</option>
            </select>
          </div>

          <div id="custom-angle-box" class="studio-form-group" style="${this.brief.angle === 'Owner Custom Angle' ? '' : 'display:none;'}">
            <div style="display:flex; justify-content:space-between; align-items:center;">
              <label>Arahan Sudut Pandang Khusus (Owner Direction)</label>
              <button type="button" id="btn-save-custom-angle" class="btn-link-action" style="font-size:10px;">Simpan Preset</button>
            </div>
            <textarea id="brief-custom-angle" class="studio-textarea" rows="2" placeholder="Tuliskan arahan editorial bebas kamu...">${this.brief.customAngleNotes}</textarea>
          </div>

          <div class="studio-form-group">
            <label>URL Referensi (Satu per baris)</label>
            <textarea id="brief-ref-urls" class="studio-textarea" rows="2" placeholder="https://example.com/source1\nhttps://example.com/source2">${escapePreviewHtml(this.brief.referenceUrls)}</textarea>
          </div>

          <div class="studio-form-group">
            <label>Catatan Riset Terverifikasi (opsional)</label>
            <textarea id="brief-reference-text" class="studio-textarea" rows="3" placeholder="Tempel ringkasan fakta, kutipan, atau data produk yang sudah diperiksa. Tandai bagian yang masih perlu diverifikasi.">${escapePreviewHtml(this.brief.referenceText)}</textarea>
          </div>

          <div class="studio-form-group">
            <label>AI yang Dipakai</label>
            <select id="brief-provider" class="studio-select">
              <option value="chatgpt_plus" ${this.brief.provider === 'chatgpt_plus' ? 'selected' : ''}>ChatGPT Plus (Browser Composer)</option>
              <option value="gemini_advanced" ${this.brief.provider === 'gemini_advanced' ? 'selected' : ''}>Gemini Advanced (Google AI)</option>
              <option value="claude_pro" ${this.brief.provider === 'claude_pro' ? 'selected' : ''}>Claude Pro (Anthropic)</option>
            </select>
          </div>

          <div class="studio-action-row" style="margin-top:12px;">
            <button type="button" id="btn-generate-article-prompt" class="btn-primary" style="width:100%;">
              ⚡ Siapkan Prompt Artikel
            </button>
          </div>
        </section>

        <!-- Prompt Modal / Preview Drawer -->
        <section id="prompt-preview-drawer" class="studio-card" style="display:none; margin-top:10px;">
          <div class="card-head">
            <h4>Prompt Artikel Siap Dipakai</h4>
            <button type="button" id="btn-close-prompt-drawer" class="btn-sm btn-ghost">✕</button>
          </div>
          <textarea id="generated-prompt-text" class="studio-textarea prompt-box" readonly></textarea>
          <div style="font-size:11px; color:var(--muted); margin:7px 0 4px;">Masukkan ke kolom AI aktif (prompt belum dikirim):</div>
          <div style="display:flex; gap:6px;">
            <button type="button" class="btn-primary btn-sm btn-send-article-prompt" data-provider="chatgpt" style="flex:1;">Ke ChatGPT</button>
            <button type="button" class="btn-secondary btn-sm btn-send-article-prompt" data-provider="gemini" style="flex:1;">Ke Gemini</button>
          </div>
          <div style="display:flex; gap:6px; margin-top:6px;">
            <button type="button" id="btn-copy-prompt" class="btn-secondary btn-sm" style="flex:1;">📋 Salin Prompt</button>
            <button type="button" id="btn-goto-content" class="btn-secondary btn-sm" style="flex:1;">Lanjut ke Langkah 2: Masukkan Naskah</button>
          </div>
        </section>
      </div>
    `;
  }

  // -------------------------------------------------------------------
  // TAB 2: CONTENT & SMART REPAIR
  // -------------------------------------------------------------------
  renderContentTab() {
    const pkg = this.activePackage;
    const hasPkg = Boolean(pkg);
    const gatePassed = Boolean(this.packageGatePassed);
    const visualSlots = Array.isArray(this.visualSlots) ? this.visualSlots : [];

    return `
      <div class="studio-panel-tab">
        <section class="studio-card" style="border-left:3px solid var(--accent);">
          <strong>Langkah 2 dari 4 — Masukkan dan periksa artikel</strong>
          <div style="font-size:12px; margin-top:4px;">Tempel seluruh JSON jawaban AI, lalu tekan <b>Periksa & Validasi Naskah</b>. Kalau ada kesalahan, salin prompt perbaikan, kirim ke AI, lalu tempel hasil revisinya di sini.</div>
        </section>
        <section class="studio-card">
          <div class="card-head">
            <h3>Masukkan Naskah dari AI</h3>
            <span class="session-label">${hasPkg ? 'Naskah Termuat' : 'Menunggu Tempel JSON'}</span>
          </div>

          <div class="studio-form-group">
            <label>Tempel jawaban ChatGPT atau Gemini</label>
            <textarea id="raw-package-input" class="studio-textarea" rows="4" placeholder="Tempel blok \`\`\`json ... \`\`\` dari AI di sini..."></textarea>
          </div>

          <div class="studio-action-row">
            <button type="button" id="btn-parse-package" class="btn-secondary" style="flex:1;">🔍 Periksa &amp; Validasi Naskah</button>
            <button type="button" id="btn-smart-repair" class="btn-warning" style="flex:1; display:${this.validationErrors.length > 0 || this.validationWarnings.length > 0 ? 'block' : 'none'};">🛠️ Salin Prompt Perbaikan</button>
          </div>

          <!-- Validation Error / Warnings Banners -->
          <div id="validation-errors-box" style="margin-top:8px; display:${this.validationErrors.length > 0 ? 'block' : 'none'};">
            <div class="banner-box banner-error">
              <strong>Gagal Memenuhi Standar Gate A:</strong>
              <ul style="margin:4px 0 0 16px; padding:0;">
                ${this.validationErrors.map(e => `<li>${escapePreviewHtml(e)}</li>`).join('')}
              </ul>
            </div>
          </div>

          <div id="validation-warnings-box" style="margin-top:8px; display:${this.validationWarnings.length > 0 ? 'block' : 'none'};">
            <div class="banner-box banner-warning">
              <strong>Catatan Redaksi:</strong>
              <ul style="margin:4px 0 0 16px; padding:0;">
                ${this.validationWarnings.map(w => `<li>${escapePreviewHtml(w)}</li>`).join('')}
              </ul>
            </div>
          </div>
        </section>

        <!-- Naskah Preview & Metadata Card -->
        ${hasPkg ? `
        <section class="studio-card" style="margin-top:10px;">
          <div class="card-head">
            <h4>Preview Metadata &amp; Ringkasan</h4>
            <span class="studio-badge ${gatePassed ? 'badge-success' : 'badge-danger'}">
              ${gatePassed ? 'Gate A Lolos' : 'Perlu Perbaikan'}
            </span>
          </div>
          <div class="meta-details">
            <div><strong>Judul:</strong> ${escapePreviewHtml(pkg.title)} <span style="font-size:10px; color:var(--muted);">(${pkg.title.length} karakter)</span></div>
            <div><strong>Slug:</strong> <code>${escapePreviewHtml(pkg.slug)}</code></div>
            <div><strong>Keyword Utama:</strong> <code>${escapePreviewHtml(pkg.focus_keyword)}</code></div>
            <div><strong>Deskripsi:</strong> ${escapePreviewHtml(pkg.description || '--')}</div>
            <div><strong>Kata:</strong> ~${pkg.content_md ? pkg.content_md.split(/\s+/).filter(Boolean).length : 0} kata</div>
            <div><strong>Subbab H2:</strong> ${(pkg.content_md ? pkg.content_md.match(/^##\s+/gm) || [] : []).length} subbab</div>
          </div>

          ${renderEditorialReview(pkg, visualSlots)}

          <div class="article-preview-heading">
            <strong>Preview Artikel</strong>
            <span>${gatePassed ? 'Baca dulu, lalu pilih untuk lanjut' : 'Preview tetap tersedia; perbaiki catatan Gate A di atas'}</span>
          </div>
          <div class="article-reader-preview" aria-label="Preview isi artikel">
            <h1>${escapePreviewHtml(pkg.title)}</h1>
            ${renderArticlePreview(pkg.content_md) || '<p>Isi artikel belum ditemukan di paket ini.</p>'}
          </div>

          <div style="margin-top:10px; display:flex; gap:6px;">
            <button type="button" id="btn-goto-visual" class="btn-primary" style="flex:1;" ${gatePassed ? '' : 'disabled aria-disabled="true" title="Selesaikan validasi Gate A sebelum lanjut."'}>Naskah sudah saya periksa — lanjut ke Gambar</button>
            ${gatePassed ? '' : '<span class="article-review-blocked">Perbaiki kesalahan Gate A untuk membuka langkah berikutnya.</span>'}
          </div>
        </section>
        ` : ''}
      </div>
    `;
  }

  // -------------------------------------------------------------------
  // TAB 3: VISUAL PRODUCTION MANAGER
  // -------------------------------------------------------------------
  renderVisualTab() {
    const slots = this.visualSlots;

    return `
      <div class="studio-panel-tab">
        <section class="studio-card" style="border-left:3px solid var(--accent);">
          <strong>Langkah 3 dari 4 — Isi slot gambar</strong>
          <div style="font-size:12px; margin-top:4px;">Klik <b>ChatGPT</b> atau <b>Gemini</b> untuk mengisi prompt slot ke kolom AI aktif tanpa mengirimnya. Setelah gambar dibuat, gunakan <b>Fetch gambar</b> atau <b>Tempel gambar</b>. Keduanya tanpa memilih file dari komputer. Ulangi untuk cover, gambar inline, dan object-first; setelah siap, tekan <b>Kirim sebagai Draft</b>.</div>
        </section>
        <section class="studio-card">
          <div class="card-head">
            <h3>Gambar Artikel</h3>
            <span class="session-label">${slots.filter(s => s.is_approved).length}/${slots.length} Disetujui</span>
          </div>
          <div style="font-size:11px; color:var(--muted); margin-bottom:10px;">
            Urutan: cover 1315×660 → tiga gambar inline → satu object-first. Klik ChatGPT atau Gemini untuk mengisi prompt slot ke kolom AI aktif (belum dikirim), lalu gunakan Fetch atau Tempel untuk mengambil hasilnya.
          </div>

          <div class="slots-list">
            ${slots.map((slot, index) => `
              <div class="slot-card" data-index="${index}">
                <div class="slot-header">
                  <strong>${slot.role === 'cover_hero' ? 'Cover Hero (1315×660)' : slot.role === 'object_first' ? 'Object-First (16:9)' : `Inline Visual #${index} (16:9)`}</strong>
                  <label class="approval-toggle">
                    <input type="checkbox" class="slot-approval-chk" ${slot.is_approved ? 'checked' : ''} data-index="${index}">
                    <span>${slot.is_approved ? 'Disetujui' : 'Belum'}</span>
                  </label>
                </div>

                <div class="slot-body">
                  <div class="slot-preview-box" data-index="${index}" title="Tarik gambar dari ChatGPT ke kotak ini">
                    ${this.visualPreviewSrc(slot, index) ? `
                      <img src="${escapePreviewHtml(this.visualPreviewSrc(slot, index))}" alt="${escapePreviewHtml(slot.alt_text || '')}" class="slot-img-preview">
                    ` : `
                      <div class="slot-placeholder">Tarik gambar ke sini<br>atau gunakan Fetch / Tempel</div>
                    `}
                  </div>

                  <div class="slot-controls">
                    <div class="studio-form-group">
                      <label style="font-size:10px;">Teks Alt (Wajib SEO)</label>
                      <input type="text" class="studio-input slot-alt-input" data-index="${index}" value="${slot.alt_text || ''}" placeholder="Deskripsi gambar untuk SEO">
                    </div>
                    <div style="font-size:10px; color:var(--muted); margin:5px 0 3px;">Masukkan prompt ke kolom AI:</div>
                    <div style="display:flex; gap:4px;">
                      <button type="button" class="btn-secondary btn-sm btn-send-slot-prompt" data-index="${index}" data-provider="chatgpt" title="Isi kolom ChatGPT tanpa mengirim prompt">ChatGPT</button>
                      <button type="button" class="btn-secondary btn-sm btn-send-slot-prompt" data-index="${index}" data-provider="gemini" title="Isi kolom Gemini tanpa mengirim prompt">Gemini</button>
                    </div>
                    <div style="display:flex; gap:4px; margin-top:4px;">
                      <button type="button" class="btn-primary btn-sm btn-fetch-slot-image" data-index="${index}" title="Fetch gambar terbaru langsung dari tab ChatGPT yang aktif">Fetch gambar</button>
                      <button type="button" class="btn-secondary btn-sm btn-paste-slot-image" data-index="${index}" title="Setelah klik kanan gambar ChatGPT dan pilih Copy image, tempelkan ke slot ini">Tempel gambar</button>
                    </div>
                  </div>
                </div>
              </div>
            `).join('')}
          </div>

          <!-- Schedule Intent Section -->
          <div class="studio-card" style="margin-top:12px; background:var(--panel);">
            <div class="card-head">
              <h4>Jadwal Publikasi (Asia/Jakarta WIB)</h4>
            </div>
            <div style="display:flex; gap:6px;">
              <input type="date" id="schedule-date" class="studio-input" value="${this.brief.scheduleDate || new Date().toISOString().split('T')[0]}" style="flex:2;">
              <input type="time" id="schedule-time" class="studio-input" value="${this.brief.scheduleTime || '10:00'}" style="flex:1;">
            </div>
            <div style="font-size:10px; color:var(--muted); margin-top:4px;">
              Catatan: Status artikel tetap <code>draft</code> &amp; <code>manual_hold=1</code>. Niat jadwal akan dicatat tanpa publikasi mandiri otomatis.
            </div>
          </div>

          <div class="studio-action-row" style="margin-top:12px;">
            <button type="button" id="btn-submit-studio-package" class="btn-primary" style="width:100%;" ${!this.activePackage ? 'disabled' : ''}>
              Kirim sebagai Draft (tidak langsung terbit)
            </button>
          </div>
        </section>
      </div>
    `;
  }

  // -------------------------------------------------------------------
  // TAB 4: JOBS DASHBOARD & NOTIFICATIONS
  // -------------------------------------------------------------------
  renderJobsTab() {
    const job = this.currentJob;

    return `
      <div class="studio-panel-tab">
        <section class="studio-card" style="border-left:3px solid var(--accent);">
          <strong>Langkah 4 dari 4 — Pantau hasil</strong>
          <div style="font-size:12px; margin-top:4px;">Sesudah naskah dan visual dikirim dari langkah 3, status proses dan tautan preview draft akan muncul di sini. Artikel tetap draft; halaman ini tidak menerbitkannya.</div>
        </section>
        <section class="studio-card">
          <div class="card-head">
            <h3>Status Import Artikel</h3>
            <button type="button" id="btn-start-new-article" class="btn-secondary btn-sm">Mulai Artikel Baru</button>
          </div>

          ${job ? `
            <div class="job-summary-box">
              <div class="status-row">
                <span>Job ID</span>
                <code>${job.job_id}</code>
              </div>
              <div class="status-row">
                <span>Overall Status</span>
                <span class="studio-badge ${job.overall_status === 'COMPLETE' ? 'badge-success' : job.overall_status === 'FAILED' ? 'badge-danger' : 'badge-warning'}">
                  ${job.overall_status}
                </span>
              </div>
              ${job.reader_preview_url ? `
                <div style="margin-top:8px;">
                  <a href="${job.reader_preview_url}" target="_blank" class="btn-primary btn-sm" style="display:block; text-align:center; text-decoration:none;">
                    👁️ Buka Reader Preview Bertoken
                  </a>
                </div>
              ` : ''}
            </div>

            <!-- Pipeline Status Cards -->
            <div class="pipeline-status-list" style="margin-top:10px;">
              <h4>Status Pipeline Independen</h4>
              ${this.renderPipelinePills(job.pipeline_states)}
            </div>

            ${job.overall_status === 'FAILED' || job.overall_status === 'NEEDS_ATTENTION' ? `
              <div style="margin-top:10px;">
                <button type="button" id="btn-retry-job" class="btn-warning btn-sm" style="width:100%;">
                  🔄 Ulangi Pipeline Gagal (Targeted Retry)
                </button>
              </div>
            ` : ''}
          ` : `
            <div class="preview-placeholder">
              Belum ada draft yang dikirim. Selesaikan langkah 1–3, lalu tekan tombol kirim di tab Gambar.
            </div>
          `}
        </section>
      </div>
    `;
  }

  renderPipelinePills(states = {}) {
    const pipelines = [
      { key: 'content', label: '1. Content' },
      { key: 'seo', label: '2. SEO & Keyword' },
      { key: 'media', label: '3. Media Ingress' },
      { key: 'evidence', label: '4. Evidence Verification' },
      { key: 'internal_linking', label: '5. Internal Linking' },
      { key: 'schedule_intent', label: '6. Schedule Intent' },
      { key: 'final_assembly', label: '7. Final Assembly' },
      { key: 'integrity_verification', label: '8. Integrity Read-Back' }
    ];

    return `
      <div class="pipeline-grid">
        ${pipelines.map(p => {
          const st = states[p.key] || 'PENDING';
          const badgeClass = st === 'COMPLETE' ? 'badge-success' : st === 'FAILED' ? 'badge-danger' : st === 'RUNNING' ? 'badge-warning' : 'badge-neutral';
          return `
            <div class="pipeline-item">
              <span>${p.label}</span>
              <span class="studio-badge ${badgeClass}">${st}</span>
            </div>
          `;
        }).join('')}
      </div>
    `;
  }

  // -------------------------------------------------------------------
  // SECONDARY VIEWS: History, Calendar, Notifications, Settings
  // -------------------------------------------------------------------
  async renderHistoryView(container) {
    container.innerHTML = `
      <div class="studio-panel-tab">
        <section class="studio-card">
          <div class="card-head">
            <h3>Histori Produksi LokaBridge</h3>
            <button type="button" class="btn-sm btn-ghost btn-back-to-brief">➔ Kembali</button>
          </div>
          <div id="history-items-list" style="margin-top:8px;">Memuat riwayat...</div>
        </section>
      </div>
    `;

    const listEl = container.querySelector('#history-items-list');
    try {
      const sessions = await listSessions();
      if (!sessions || sessions.length === 0) {
        listEl.innerHTML = '<div class="preview-placeholder">Belum ada riwayat sesi produksi.</div>';
        return;
      }
      listEl.innerHTML = `
        <div class="history-list">
          ${sessions.map(s => `
            <div class="history-item-card">
              <div style="display:flex; justify-content:space-between; align-items:flex-start;">
                <strong>${s.title || '(Tanpa Judul)'}</strong>
                <span class="studio-badge badge-neutral" style="font-size:9px;">${s.production_id.slice(0, 10)}</span>
              </div>
              <div style="font-size:11px; color:var(--muted); margin-top:2px;">
                Keyword: <code>${s.focus_keyword || '--'}</code>
              </div>
              <div style="display:flex; gap:4px; margin-top:6px;">
                <button type="button" class="btn-secondary btn-sm btn-load-session" data-pid="${s.production_id}">Buka Sesi</button>
                <button type="button" class="btn-danger btn-sm btn-delete-session" data-pid="${s.production_id}">Hapus</button>
              </div>
            </div>
          `).join('')}
        </div>
      `;

      listEl.querySelectorAll('.btn-load-session').forEach(btn => {
        btn.addEventListener('click', async () => {
          const sess = await getSession(btn.dataset.pid);
          if (sess) {
            this.productionId = sess.production_id;
            this.brief.topic = sess.title || '';
            this.brief.focusKeyword = sess.focus_keyword || '';
            this.activePackage = sess.package || null;
            const restoredValidation = this.activePackage
              ? parseStructuredEditorialPackage(JSON.stringify(this.activePackage), this.productionId)
              : null;
            this.packageGatePassed = Boolean(restoredValidation?.isValid);
            this.validationErrors = restoredValidation?.errors || [];
            this.validationWarnings = restoredValidation?.warnings || [];
            this.visualSlots = sess.visual_slots || this.visualSlots;
            this.currentJob = sess.job || null;
            this.showToast('Sesi berhasil dimuat!');
            this.switchTab('brief');
          }
        });
      });

      listEl.querySelectorAll('.btn-delete-session').forEach(btn => {
        btn.addEventListener('click', async () => {
          await deleteSession(btn.dataset.pid);
          await this.renderHistoryView(container);
        });
      });
    } catch (err) {
      listEl.innerHTML = `<div class="banner-box banner-error">Gagal memuat histori: ${err.message}</div>`;
    }

    container.querySelector('.btn-back-to-brief')?.addEventListener('click', () => this.switchTab('brief'));
  }

  async renderCalendarView(container) {
    container.innerHTML = `
      <div class="studio-panel-tab">
        <section class="studio-card">
          <div class="card-head">
            <h3>Kalender Publikasi (WIB)</h3>
            <button type="button" class="btn-sm btn-ghost btn-back-to-brief">➔ Kembali</button>
          </div>
          <div style="display:flex; gap:6px; margin-top:8px;">
            <input type="date" id="cal-date-picker" class="studio-input" value="${new Date().toISOString().split('T')[0]}">
            <button type="button" id="btn-refresh-calendar" class="btn-secondary btn-sm">Periksa Slot</button>
          </div>
          <div id="calendar-slots-list" style="margin-top:10px;">Memeriksa slot...</div>
        </section>
      </div>
    `;

    const picker = container.querySelector('#cal-date-picker');
    const listEl = container.querySelector('#calendar-slots-list');

    const loadSlots = async (date) => {
      listEl.innerHTML = 'Memeriksa slot ketersediaan...';
      try {
        const cal = await this.api.getCalendarSlots(date);
        listEl.innerHTML = `
          <div class="cal-slots-grid">
            ${cal.slots.map(s => `
              <div class="cal-slot-item ${s.status === 'AVAILABLE' ? 'slot-avail' : 'slot-busy'}">
                <div style="display:flex; justify-content:space-between;">
                  <strong>Slot #${s.slot_index} (${s.time_wib})</strong>
                  <span class="studio-badge ${s.status === 'AVAILABLE' ? 'badge-success' : 'badge-warning'}">${s.status}</span>
                </div>
                ${s.article_title ? `<div style="font-size:11px; margin-top:4px;">${s.article_title}</div>` : ''}
              </div>
            `).join('')}
          </div>
        `;
      } catch (err) {
        listEl.innerHTML = `<div class="banner-box banner-error">Gagal memuat slot: ${err.message}</div>`;
      }
    };

    container.querySelector('#btn-refresh-calendar')?.addEventListener('click', () => loadSlots(picker.value));
    container.querySelector('.btn-back-to-brief')?.addEventListener('click', () => this.switchTab('brief'));
    loadSlots(picker.value);
  }

  async renderNotificationsView(container) {
    container.innerHTML = `
      <div class="studio-panel-tab">
        <section class="studio-card">
          <div class="card-head">
            <h3>Notifikasi Studio</h3>
            <button type="button" class="btn-sm btn-ghost btn-back-to-brief">➔ Kembali</button>
          </div>
          <div id="notifs-list" style="margin-top:8px;">Memuat notifikasi...</div>
        </section>
      </div>
    `;

    const listEl = container.querySelector('#notifs-list');
    try {
      const items = await listNotifications();
      if (!items || items.length === 0) {
        listEl.innerHTML = '<div class="preview-placeholder">Belum ada notifikasi.</div>';
        return;
      }
      listEl.innerHTML = `
        <div class="notif-list">
          ${items.map(n => `
            <div class="notif-card ${n.read ? 'notif-read' : 'notif-unread'}">
              <div style="display:flex; justify-content:space-between;">
                <strong>${n.title}</strong>
                <span style="font-size:10px; color:var(--muted);">${new Date(n.created_at).toLocaleTimeString('id-ID')}</span>
              </div>
              <div style="font-size:11px; margin-top:2px;">${n.message}</div>
              ${n.preview_url ? `<a href="${n.preview_url}" target="_blank" class="btn-link-action" style="font-size:10px;">Buka Preview</a>` : ''}
            </div>
          `).join('')}
        </div>
      `;

      // Mark all read
      for (const item of items) {
        if (!item.read) await markNotificationRead(item.id);
      }
      this.unreadNotifCount = 0;
      const badge = this.container.querySelector('#notif-badge');
      if (badge) badge.style.display = 'none';
    } catch (err) {
      listEl.innerHTML = `<div class="banner-box banner-error">${err.message}</div>`;
    }

    container.querySelector('.btn-back-to-brief')?.addEventListener('click', () => this.switchTab('brief'));
  }

  renderSettingsView() {
    return `
      <div class="studio-panel-tab">
        <section class="studio-card">
          <div class="card-head">
            <h3>Pengaturan LokaBridge</h3>
            <button type="button" class="btn-sm btn-ghost btn-back-to-brief">➔ Kembali</button>
          </div>
          <div class="studio-form-group">
            <label>API Gateway Base URL</label>
            <input type="text" id="setting-base-url" class="studio-input" value="${this.api.baseUrl}">
          </div>
          <div class="studio-form-group">
            <label>Device Token (lkmd_*)</label>
            <input type="password" id="setting-device-token" class="studio-input" value="${this.api.deviceToken || ''}" placeholder="Bearer token">
          </div>
          <button type="button" id="btn-save-settings" class="btn-primary" style="width:100%; margin-top:8px;">Simpan Pengaturan</button>
        </section>
      </div>
    `;
  }

  dataUrlToBlob(dataUrl) {
    const [header, encoded] = String(dataUrl || '').split(',', 2);
    const mime = header?.match(/^data:([^;]+)/)?.[1] || 'image/png';
    if (!encoded) throw new Error('Gambar dari ChatGPT tidak memiliki data yang bisa dibaca.');
    const binary = atob(encoded);
    const bytes = new Uint8Array(binary.length);
    for (let i = 0; i < binary.length; i += 1) bytes[i] = binary.charCodeAt(i);
    return new Blob([bytes], { type: mime });
  }

  async uploadVisualBlob(index, blob, sourceLabel) {
    const slot = this.visualSlots[index];
    if (!slot) throw new Error('Slot gambar tidak ditemukan.');
    if (!this.activePackage) throw new Error('Masukkan dan periksa naskah terlebih dahulu.');

    if (!(blob instanceof Blob) || !String(blob.type || '').startsWith('image/')) throw new Error('Konten yang dipilih bukan gambar yang bisa dibaca.');
    slot.candidate_blob = blob;
    slot.candidate_source = sourceLabel;
    slot.original_url = null;


    slot.is_approved = true;
    await saveSession({
      production_id: this.productionId,
      title: this.activePackage.title,
      focus_keyword: this.activePackage.focus_keyword,
      package: this.activePackage,
      visual_slots: this.visualSlots
    });
    this.showToast(`Gambar ${slot.visual_id} sudah masuk ke slot. Lanjutkan ke gambar berikutnya.`, 'success');
    this.switchTab('visual');
  }

  async sendToGeminiTab(tabId, message) {
    let firstError = null;
    try {
      const response = await chrome.tabs.sendMessage(tabId, message);
      if (response !== undefined) return response;
    } catch (error) { firstError = error; }
    if (!chrome.scripting?.executeScript) throw firstError || new Error('Gemini content script tidak merespons.');
    await chrome.scripting.executeScript({ target: { tabId }, files: ['src/providers/gemini/content-script.js'] });
    return chrome.tabs.sendMessage(tabId, message);
  }

  async sendPromptToProvider(prompt, provider, label = 'Prompt') {
    const text = String(prompt || '').trim();
    if (!text) throw new Error('Prompt belum tersedia. Siapkan prompt terlebih dahulu.');
    const tabs = await chrome.tabs.query({ active: true, lastFocusedWindow: true });
    const tab = tabs?.[0];
    const isChatGpt = provider === 'chatgpt';
    const matchesProvider = isChatGpt
      ? String(tab?.url || '').startsWith('https://chatgpt.com/')
      : String(tab?.url || '').startsWith('https://gemini.google.com/');
    if (!tab?.id || !matchesProvider) {
      throw new Error(`Buka tab percakapan ${isChatGpt ? 'ChatGPT' : 'Gemini'} yang ingin digunakan, lalu klik tombol ini lagi.`);
    }
    const request = {
      provider: isChatGpt ? 'chatgpt' : 'gemini',
      version: 1,
      type: isChatGpt ? 'CHATGPT_PROVIDER_INSERT_PROMPT' : 'GEMINI_PROVIDER_INSERT_PROMPT',
      prompt: text
    };
    const result = isChatGpt
      ? await this.sendToChatGptTab(tab.id, request)
      : await this.sendToGeminiTab(tab.id, request);
    if (!result?.ok || result.submitted) {
      const errorText = result?.error === 'COMPOSER_NOT_EMPTY'
        ? 'Kolom AI masih berisi teks. Kosongkan dulu supaya teks yang ada tidak tertimpa.'
        : result?.error === 'AUTH_REQUIRED'
          ? `Kamu belum login ke ${isChatGpt ? 'ChatGPT' : 'Gemini'} di tab aktif.`
          : result?.error === 'COMPOSER_UNAVAILABLE'
            ? 'Kolom prompt AI belum ditemukan. Pastikan tab percakapan sudah terbuka.'
            : result?.error || 'Prompt tidak berhasil dimasukkan ke kolom AI.';
      throw new Error(errorText);
    }
    this.showToast(`${label} sudah masuk ke kolom ${isChatGpt ? 'ChatGPT' : 'Gemini'}; belum dikirim.`, 'success');
  }

  async sendVisualPromptToProvider(index, provider) {
    const slot = this.visualSlots[index];
    if (!slot) throw new Error('Slot gambar tidak ditemukan.');
    await this.sendPromptToProvider(buildVisualPrompt(slot), provider, `Prompt ${slot.visual_id}`);
  }

  async sendArticlePromptToProvider(provider) {
    const prompt = this.container.querySelector('#generated-prompt-text')?.value || '';
    await this.sendPromptToProvider(prompt, provider, 'Prompt artikel');
  }

  async sendToChatGptTab(tabId, message) {
    let firstError = null;
    try {
      const response = await chrome.tabs.sendMessage(tabId, message);
      if (response !== undefined) return response;
    } catch (error) { firstError = error; }
    if (!chrome.scripting?.executeScript) throw firstError || new Error('ChatGPT content script tidak merespons.');
    await chrome.scripting.executeScript({ target: { tabId }, files: ['src/providers/chatgpt/content-script.js'] });
    return chrome.tabs.sendMessage(tabId, message);
  }

  async captureLatestChatGPTImage(index) {
    const tabs = await chrome.tabs.query({ active: true, lastFocusedWindow: true });
    const tab = tabs?.[0];
    if (!tab?.id || !(String(tab.url || '').startsWith('https://chatgpt.com/') || String(tab.url || '').startsWith('blob:https://chatgpt.com/'))) {
      throw new Error('Buka tab ChatGPT yang berisi gambar, lalu tekan Ambil dari ChatGPT.');
    }
    const captured = await this.sendToChatGptTab(tab.id, {
      provider: 'chatgpt',
      version: 1,
      type: 'CHATGPT_PROVIDER_CAPTURE_LATEST'
    });
    if (!captured?.ok || !captured.data_url) {
      throw new Error(captured?.error || 'Gambar terakhir ChatGPT belum bisa diambil.');
    }
    await this.uploadVisualBlob(index, this.dataUrlToBlob(captured.data_url), 'ChatGPT');
  }

  async pasteClipboardImage(index) {
    if (!navigator.clipboard?.read) {
      throw new Error('Clipboard belum bisa dibaca. Klik kanan gambar ChatGPT, pilih Copy image, lalu coba lagi.');
    }
    const items = await navigator.clipboard.read();
    let imageBlob = null;
    for (const item of items) {
      const imageType = item.types.find(type => ['image/png', 'image/jpeg', 'image/webp'].includes(type));
      if (imageType) {
        imageBlob = await item.getType(imageType);
        break;
      }
    }
    if (!imageBlob) throw new Error('Belum ada gambar di clipboard. Klik kanan gambar ChatGPT lalu pilih Copy image.');
    await this.uploadVisualBlob(index, imageBlob, 'clipboard');
  }

  async imageFromDrop(event) {
    const transfer = event.dataTransfer;
    const file = Array.from(transfer?.files || []).find(item => item.type?.startsWith('image/'))
      || Array.from(transfer?.items || []).map(item => item.kind === 'file' ? item.getAsFile() : null).find(item => item?.type?.startsWith('image/'));
    if (file) return file;
    const html = transfer?.getData('text/html') || '';
    const htmlSrc = html.match(/<img[^>]+src=["']([^"']+)["']/i)?.[1];
    const raw = htmlSrc || transfer?.getData('text/uri-list')?.split(/\r?\n/).find(line => line && !line.startsWith('#')) || transfer?.getData('text/plain') || '';
    if (!raw) throw new Error('Browser tidak memberikan data gambar. Klik kanan gambar ChatGPT → Copy image, lalu gunakan Tempel gambar.');
    let url;
    try { url = new URL(raw, 'https://chatgpt.com/'); } catch { throw new Error('Alamat gambar dari drag tidak valid.'); }
    if (url.protocol === 'blob:') {
      if (!raw.startsWith('blob:https://chatgpt.com/')) throw new Error('URL blob hanya didukung dari tab ChatGPT.');
      const tabs = await chrome.tabs.query({ active: true, lastFocusedWindow: true });
      const sourceTab = tabs?.[0];
      if (!sourceTab?.id || !(String(sourceTab.url || '').startsWith('https://chatgpt.com/') || String(sourceTab.url || '').startsWith('blob:https://chatgpt.com/'))) {
        throw new Error('Buka gambar atau percakapan sumber ChatGPT, lalu drag ulang ke slot.');
      }
      const captured = await this.sendToChatGptTab(sourceTab.id, {
        provider: 'chatgpt', version: 1, type: 'CHATGPT_PROVIDER_FETCH_BLOB', source_url: url.href
      });
      if (!captured?.ok || !captured.data_url) throw new Error(`Gagal membaca blob gambar ChatGPT: ${captured?.error || 'respons kosong'}`);
      return this.dataUrlToBlob(captured.data_url);
    }
    const allowed = url.protocol === 'https:' && (url.hostname === 'chatgpt.com' || url.hostname === 'googleusercontent.com' || url.hostname.endsWith('.googleusercontent.com'));
    if (!allowed) throw new Error('Sumber drag harus gambar ChatGPT atau Google yang aman.');
    const tabs = await chrome.tabs.query({ active: true, lastFocusedWindow: true });
    const sourceTab = tabs?.[0];
    if (!sourceTab?.id || !String(sourceTab.url || '').startsWith('https://chatgpt.com/')) {
      throw new Error('Buka tab ChatGPT sumber gambar, lalu drag ulang ke slot.');
    }
    const fetched = await chrome.runtime.sendMessage({
      id: crypto.randomUUID(),
      provider: 'chatgpt',
      type: 'CHATGPT_FETCH_IMAGE_BYTES',
      version: 1,
      tabId: sourceTab.id,
      src: url.href
    });
    if (!fetched?.ok || !fetched.data_url) {
      throw new Error(fetched?.error === 'IMAGE_HOST_NOT_PERMITTED'
        ? `Host gambar ${fetched.host} belum diizinkan extension. Salin gambar lalu gunakan Tempel gambar.`
        : `Gagal mengambil gambar dari browser: ${fetched?.error || 'respons kosong'}`);
    }
    return this.dataUrlToBlob(fetched.data_url);
  }

  // -------------------------------------------------------------------
  // EVENT BINDINGS
  // -------------------------------------------------------------------
  bindGlobalEvents() {
    // Primary tab navigation
    this.container.addEventListener('click', (e) => {
      const tabBtn = e.target.closest('.studio-tab-btn');
      if (tabBtn) {
        this.switchTab(tabBtn.dataset.tab);
        return;
      }
      const subLink = e.target.closest('.subbar-link');
      if (subLink) {
        this.switchTab(subLink.dataset.sub);
        return;
      }
    });

    this.bindTabEvents('brief');
  }

  bindTabEvents(tabName) {
    if (tabName === 'brief') {
      const angleSelect = this.container.querySelector('#brief-angle');
      const customBox = this.container.querySelector('#custom-angle-box');
      angleSelect?.addEventListener('change', () => {
        this.brief.angle = angleSelect.value;
        if (customBox) {
          customBox.style.display = angleSelect.value === 'Owner Custom Angle' ? 'block' : 'none';
        }
      });

      // Preflight Keyword Cannibalization
      const kwInput = this.container.querySelector('#brief-keyword');
      const preflightBtn = this.container.querySelector('#btn-preflight-kw');
      const statusBox = this.container.querySelector('#preflight-status');

      preflightBtn?.addEventListener('click', async () => {
        const kw = (kwInput?.value || '').trim();
        if (!kw) {
          alert('Masukkan focus keyword terlebih dahulu.');
          return;
        }
        statusBox.style.display = 'block';
        statusBox.textContent = 'Memeriksa kanibalisasi...';
        try {
          const res = await this.api.checkKeyword(kw);
          if (res.cannibalization_risk === 'HIGH') {
            statusBox.style.color = 'var(--danger)';
            statusBox.textContent = `⚠️ Risiko Kanibalisasi Tinggi: Ada ${res.matching_articles?.length || 0} artikel yang menggunakan kata kunci serupa.`;
          } else {
            statusBox.style.color = 'var(--accent)';
            statusBox.textContent = '✓ Kata kunci aman dan belum digunakan!';
          }
        } catch (err) {
          statusBox.style.color = 'var(--danger)';
          statusBox.textContent = `Gagal periksa: ${err.message}`;
        }
      });

      // Save custom angle preset
      this.container.querySelector('#btn-save-custom-angle')?.addEventListener('click', async () => {
        const notes = this.container.querySelector('#brief-custom-angle')?.value || '';
        if (!notes) return alert('Tuliskan catatan angle terlebih dahulu.');
        await saveCustomAngle({ label: notes.slice(0, 30), instructions: notes });
        this.showToast('Custom Angle disimpan sebagai preset!');
      });

      // Generate Article Prompt
      this.container.querySelector('#btn-generate-article-prompt')?.addEventListener('click', () => {
        this.syncBriefInputs();
        if (!this.brief.topic && !this.brief.focusKeyword) {
          return alert('Topik atau Focus Keyword wajib diisi.');
        }
        if (!this.brief.categoryId) return alert('Pilih kategori artikel terlebih dahulu.');

        const promptText = buildArticlePrompt({
          topic: this.brief.topic,
          focusKeyword: this.brief.focusKeyword,
          angle: this.brief.angle,
          customAngleNotes: this.brief.customAngleNotes,
          secondaryKeywords: this.brief.secondaryKeywords.split(/\n|,/).map(value => value.trim()).filter(Boolean),
          referenceUrls: this.brief.referenceUrls.split('\n').map(value => value.trim()).filter(Boolean),
          referenceText: this.brief.referenceText,
          targetAudience: this.brief.targetAudience,
          category: LOKA_CATEGORIES.find(c => c.id === Number(this.brief.categoryId))?.name ?? '',
          categoryId: this.brief.categoryId,
          productionId: this.productionId,
          editorialContext: this.editorialContext
        });

        const drawer = this.container.querySelector('#prompt-preview-drawer');
        const textarea = this.container.querySelector('#generated-prompt-text');
        if (drawer && textarea) {
          textarea.value = promptText;
          drawer.style.display = 'block';
          this.showToast('Prompt artikel siap. Pilih ChatGPT atau Gemini untuk memasukkannya ke kolom AI.', 'success');
        }
      });

      this.container.querySelectorAll('.btn-send-article-prompt').forEach(btn => {
        btn.addEventListener('click', async () => {
          const provider = btn.dataset.provider;
          const label = btn.textContent;
          btn.disabled = true;
          btn.textContent = 'Memasukkan...';
          try {
            await this.sendArticlePromptToProvider(provider);
          } catch (err) {
            this.showToast(`Gagal memasukkan prompt artikel: ${err.message}`, 'warning');
          } finally {
            btn.disabled = false;
            btn.textContent = label;
          }
        });
      });

      this.container.querySelector('#btn-close-prompt-drawer')?.addEventListener('click', () => {
        const drawer = this.container.querySelector('#prompt-preview-drawer');
        if (drawer) drawer.style.display = 'none';
      });

      this.container.querySelector('#btn-copy-prompt')?.addEventListener('click', () => {
        const txt = this.container.querySelector('#generated-prompt-text')?.value;
        if (txt) {
          navigator.clipboard.writeText(txt);
          this.showToast('📋 Prompt disalin!', 'success');
        }
      });

      this.container.querySelector('#btn-goto-content')?.addEventListener('click', () => {
        this.switchTab('content');
      });
    }

    if (tabName === 'content') {
      const parseBtn = this.container.querySelector('#btn-parse-package');
      const inputEl = this.container.querySelector('#raw-package-input');
      const smartRepairBtn = this.container.querySelector('#btn-smart-repair');

      parseBtn?.addEventListener('click', () => {
        const raw = inputEl?.value || '';
        if (!raw.trim()) return alert('Tempel output dari ChatGPT/Gemini terlebih dahulu.');

        const parseResult = parseStructuredEditorialPackage(raw, this.productionId);
        if (parseResult.pkg && this.brief.categoryId) {
          // The selected editorial category is authoritative; ignore a model's accidental category drift.
          parseResult.pkg.category_id = Number(this.brief.categoryId);
        }
        this.activePackage = parseResult.pkg;
        this.packageGatePassed = Boolean(parseResult.isValid);
        if (this.activePackage?.visual_slots?.length) {
          this.visualSlots = this.activePackage.visual_slots.map((slot, index) => ({
            ...slot,
            visual_id: slot.visual_id ?? (index === 0 ? 'cover_hero' : `inline_${index}`),
            role: slot.role || (index === 0 ? 'cover_hero' : 'inline'),
            is_approved: Boolean(slot.is_approved),
            original_url: slot.original_url || null
          }));
        }
        this.validationErrors = parseResult.errors || [];
        this.validationWarnings = parseResult.warnings || [];

        // Save session locally
        if (this.activePackage) {
          saveSession({
            production_id: this.productionId,
            title: this.activePackage.title,
            focus_keyword: this.activePackage.focus_keyword,
            package: this.activePackage,
            visual_slots: this.visualSlots
          });
        }

        this.switchTab('content');
        if (parseResult.isValid) {
          this.showToast('✓ Naskah lolos verifikasi Definition of Done (Gate A)!', 'success');
        } else {
          this.showToast('⚠️ Naskah memiliki kesalahan standar Gate A.', 'warning');
        }
      });

      smartRepairBtn?.addEventListener('click', () => {
        const repairPrompt = buildSmartRepairPrompt([...this.validationErrors, ...this.validationWarnings], [], this.activePackage || {}, this.editorialContext);
        navigator.clipboard.writeText(repairPrompt);
        this.showToast('🛠️ Prompt perbaikan disalin! Kirimkan ke AI untuk menindaklanjuti catatan redaksi.', 'info');
      });

      this.container.querySelector('#btn-goto-visual')?.addEventListener('click', () => {
        this.switchTab('visual');
      });
    }

    if (tabName === 'visual') {
      // Slot approval toggles
      this.container.querySelectorAll('.slot-approval-chk').forEach(chk => {
        chk.addEventListener('change', () => {
          const idx = Number(chk.dataset.index);
          if (this.visualSlots[idx]) {
            this.visualSlots[idx].is_approved = chk.checked;
            this.renderVisualTab();
          }
        });
      });

      // Alt text edits
      this.container.querySelectorAll('.slot-alt-input').forEach(inp => {
        inp.addEventListener('input', () => {
          const idx = Number(inp.dataset.index);
          if (this.visualSlots[idx]) {
            this.visualSlots[idx].alt_text = inp.value;
          }
        });
      });

      // Fill the chosen provider's composer without submitting the prompt
      this.container.querySelectorAll('.btn-send-slot-prompt').forEach(btn => {
        btn.addEventListener('click', async () => {
          const index = Number(btn.dataset.index);
          const provider = btn.dataset.provider;
          const label = btn.textContent;
          btn.disabled = true;
          btn.textContent = 'Memasukkan...';
          try {
            await this.sendVisualPromptToProvider(index, provider);
          } catch (err) {
            this.showToast(`Gagal memasukkan prompt: ${err.message}`, 'warning');
          } finally {
            btn.disabled = false;
            btn.textContent = label;
          }
        });
      });

      // Copy the prompt for this specific visual slot
      this.container.querySelectorAll('.btn-copy-slot-prompt').forEach(btn => {
        btn.addEventListener('click', () => {
          const idx = Number(btn.dataset.index);
          const slot = this.visualSlots[idx];
          if (!slot) return;
          navigator.clipboard.writeText(buildVisualPrompt(slot));
          this.showToast(`Prompt ${slot.visual_id} disalin.`, 'info');
        });
      });

      // Fetch the latest assistant image from the active ChatGPT tab
      this.container.querySelectorAll('.btn-fetch-slot-image').forEach(btn => {
        btn.addEventListener('click', async () => {
          btn.disabled = true;
          try {
            await this.captureLatestChatGPTImage(Number(btn.dataset.index));
          } catch (err) {
            this.showToast(`Gagal mengambil gambar: ${err.message}`, 'warning');
            btn.disabled = false;
          }
        });
      });

      // Paste a copied ChatGPT image directly into the selected visual slot
      this.container.querySelectorAll('.btn-paste-slot-image').forEach(btn => {
        btn.addEventListener('click', async () => {
          btn.disabled = true;
          try {
            await this.pasteClipboardImage(Number(btn.dataset.index));
          } catch (err) {
            this.showToast(`Gagal menempel gambar: ${err.message}`, 'warning');
            btn.disabled = false;
          }
        });
      });

      this.container.querySelectorAll('.slot-preview-box').forEach(box => {
        box.addEventListener('dragover', event => { event.preventDefault(); box.classList.add('slot-drop-active'); });
        box.addEventListener('dragleave', () => box.classList.remove('slot-drop-active'));
        box.addEventListener('drop', async event => {
          event.preventDefault();
          box.classList.remove('slot-drop-active');
          const index = Number(box.dataset.index);
          try {
            const blob = await this.imageFromDrop(event);
            await this.uploadVisualBlob(index, blob, 'drag-and-drop');
          } catch (err) {
            this.showToast(`Gagal memasukkan gambar: ${err.message}`, 'warning');
          }
        });
      });

      // Submit Package to Server Orchestrator
      this.container.querySelector('#btn-submit-studio-package')?.addEventListener('click', async () => {
        if (!this.activePackage) return alert('Naskah belum dimuat.');

        // Update schedule intent
        const schDate = this.container.querySelector('#schedule-date')?.value;
        const schTime = this.container.querySelector('#schedule-time')?.value;
        this.activePackage.schedule_intent = {
          requested_date: schDate,
          requested_time: schTime,
          timezone: 'Asia/Jakarta'
        };
        this.activePackage.visual_slots = this.visualSlots;

        this.showToast('Mengirimkan draf ke Server Orchestrator...', 'info');

        try {
          const pending = this.visualSlots.filter(slot => slot.candidate_blob instanceof Blob && !slot.original_url);
          for (let i = 0; i < pending.length; i += 1) {
            const slot = pending[i];
            this.showToast(`Mengunggah gambar ${i + 1}/${pending.length}: ${slot.visual_id}...`, 'info');
            const uploaded = await this.api.uploadAsset(slot.candidate_blob, slot.visual_id, slot.role, slot.alt_text, slot.caption);
            if (!uploaded?.public_url) throw new Error(`Server tidak mengembalikan URL untuk ${slot.visual_id}.`);
            slot.original_url = uploaded.public_url;
            await saveSession({ production_id: this.productionId, title: this.activePackage.title, focus_keyword: this.activePackage.focus_keyword, package: this.activePackage, visual_slots: this.visualSlots });
          }
          const payload = { ...this.activePackage, visual_slots: this.visualSlots.map(slot => {
            const { candidate_blob, candidate_source, ...cleanSlot } = slot;
            return cleanSlot;
          }) };
          const submitRes = await this.api.submitImportJob(payload);
          this.currentJob = submitRes.job;

          // Record notification
          await addNotification({
            type: 'success',
            title: 'Draf Editorial Diterima Server',
            message: `Artikel #${submitRes.job_id} berhasil di-stage. Menjalankan pipeline mandiri.`,
            job_id: submitRes.job_id,
            preview_url: submitRes.reader_preview_url
          });

          // Save session
          await saveSession({
            production_id: this.productionId,
            title: this.activePackage.title,
            focus_keyword: this.activePackage.focus_keyword,
            package: this.activePackage,
            visual_slots: this.visualSlots,
            job: this.currentJob
          });

          this.showToast('🚀 Draf berhasil di-stage! Memulai monitoring pipeline...', 'success');
          this.switchTab('jobs');
          this.startJobPolling(submitRes.job_id);
        } catch (err) {
          alert(`Gagal mengirim draf: ${err.message}`);
        }
      });
    }

    if (tabName === 'jobs') {
      // Start new article (concurrent session)
      this.container.querySelector('#btn-start-new-article')?.addEventListener('click', () => {
        this.productionId = `prod_${Date.now()}_${Math.random().toString(36).slice(2, 6)}`;
        this.brief = {
          topic: '',
          focusKeyword: '',
          secondaryKeywords: '',
          angle: 'Problem Solving',
          customAngleNotes: '',
          referenceUrls: '',
          referenceText: '',
          targetAudience: 'Pemilik rumah tinggal tropis di Indonesia',
          category: '',
          categoryId: 0,
          provider: 'chatgpt_plus',
          scheduleDate: '',
          scheduleTime: '10:00'
        };
        this.activePackage = null;
        this.validationErrors = [];
        this.validationWarnings = [];
        this.currentJob = null;
        if (this.jobPollTimer) clearInterval(this.jobPollTimer);

        this.showToast('Sesi baru dimulai! Kamu dapat langsung mengerjakan artikel berikutnya.', 'info');
        this.switchTab('brief');
      });

      // Retry failed pipeline
      this.container.querySelector('#btn-retry-job')?.addEventListener('click', async () => {
        if (!this.currentJob) return;
        this.showToast('Mengulang pipeline gagal...', 'info');
        try {
          const res = await this.api.retryJobPipelines(this.currentJob.job_id);
          this.currentJob = res.job;
          this.switchTab('jobs');
        } catch (err) {
          alert(`Gagal retry: ${err.message}`);
        }
      });
    }
  }

  syncBriefInputs() {
    this.brief.topic = this.container.querySelector('#brief-topic')?.value || '';
    this.brief.categoryId = Number(this.container.querySelector('#brief-category')?.value || 0);
    this.brief.category = LOKA_CATEGORIES.find(c => c.id === this.brief.categoryId)?.name || '';
    this.brief.focusKeyword = this.container.querySelector('#brief-keyword')?.value || '';
    this.brief.secondaryKeywords = this.container.querySelector('#brief-secondary-keywords')?.value || '';
    this.brief.angle = this.container.querySelector('#brief-angle')?.value || 'Problem Solving';
    this.brief.customAngleNotes = this.container.querySelector('#brief-custom-angle')?.value || '';
    this.brief.referenceUrls = this.container.querySelector('#brief-ref-urls')?.value || '';
    this.brief.referenceText = this.container.querySelector('#brief-reference-text')?.value || '';
    this.brief.provider = this.container.querySelector('#brief-provider')?.value || 'chatgpt_plus';
  }

  startJobPolling(jobId) {
    if (this.jobPollTimer) clearInterval(this.jobPollTimer);
    this.jobPollTimer = setInterval(async () => {
      try {
        const res = await this.api.getImportJob(jobId);
        if (res && res.job) {
          this.currentJob = res.job;
          if (this.activeTab === 'jobs') {
            const body = this.container.querySelector('#studio-tab-content');
            if (body) body.innerHTML = this.renderJobsTab();
            this.bindTabEvents('jobs');
          }
          if (res.job.overall_status === 'COMPLETE' || res.job.overall_status === 'FAILED') {
            clearInterval(this.jobPollTimer);
            this.jobPollTimer = null;
          }
        }
      } catch (_) {}
    }, 3000);
  }
}
