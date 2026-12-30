/**
 * RancangLoka — Digen AI Image Provider Adapter
 *
 * Integrates Digen Agent OpenAPI (`https://api.digen.ai/v2/gateway/agent/openapi/v1`)
 * into RancangLoka's ImageProviderAdapter abstraction.
 *
 * Authentication:
 * - Reads `DIGEN_API_KEY` from constructor options, environment, or local `.env`.
 * - Sends `Authorization: Bearer <DIGEN_API_KEY>`.
 * - Zero credential leakage in logs or thrown error messages.
 */

import fs from 'node:fs';
import path from 'node:path';
import type {
  ImageProviderAdapter,
  ImageGenerationRequest,
  ImageGenerationResult,
  ProviderErrorCode
} from './image-provider-types.ts';
import { ImageProviderError } from './image-provider-types.ts';
import { validateImageBinary } from './image-validation.ts';

export const DIGEN_API_BASE = 'https://api.digen.ai/v2/gateway/agent/openapi/v1';
export const DIGEN_DEFAULT_WORKFLOW = 'skill_agent';
export const DIGEN_DEFAULT_TIMEOUT_MS = 180000;

/**
 * Canonical skill ID -> name map so CLI/programmatic callers passing only `skillId`
 * still pin the exact Digen image skill instead of falling back to `image_edit`.
 */
export const DIGEN_KNOWN_SKILLS: Record<number, string> = {
  102876: 'flux-3-image-klein',
  125601: 'krea-2',
  108055: 'moss-image',
  129832: 'minimax-h3-image',
  125864: 'gpt-image',
  34888: 'image_edit'
};

export interface DigenAdapterOptions {
  apiKey?: string;
  baseUrl?: string;
  workflow?: string;
  skillId?: number;
  skillName?: string;
  autoConfirm?: boolean;
  timeoutMs?: number;
  fetchFn?: typeof fetch;
}

export interface DigenSseEvent {
  event?: string;
  type?: string;
  phase?: string;
  status?: string;
  sequence?: number;
  data?: any;
  raw?: string;
}

/**
 * Safely resolves `DIGEN_API_KEY` from options, env, or `.env` files without logging secrets.
 */
export function resolveDigenApiKey(explicitKey?: string): string {
  if (explicitKey && explicitKey.trim()) return explicitKey.trim();
  const fromEnv = (globalThis as any).process?.env?.DIGEN_API_KEY;
  if (fromEnv && String(fromEnv).trim()) return String(fromEnv).trim();

  const cwd = (globalThis as any).process?.cwd?.() || '.';
  const candidates = [
    path.resolve(cwd, '.env'),
    path.resolve(cwd, 'rancangloka-astro/.env'),
    path.resolve(cwd, '../.env')
  ];
  for (const file of candidates) {
    try {
      if (!fs.existsSync(file)) continue;
      const lines = fs.readFileSync(file, 'utf8').split(/\r?\n/);
      for (const line of lines) {
        const trimmed = line.trim();
        if (trimmed.startsWith('DIGEN_API_KEY=')) {
          const val = trimmed.slice('DIGEN_API_KEY='.length).trim().replace(/^['"]|['"]$/g, '');
          if (val) return val;
        }
      }
    } catch {
      // Ignore unreadable candidate files
    }
  }
  return '';
}

function mapHttpToProviderCode(status: number): ProviderErrorCode {
  if (status === 401 || status === 403) return 'AUTH_ERROR';
  if (status === 429) return 'RATE_LIMIT';
  if (status >= 500) return 'PROVIDER_5XX';
  return 'INVALID_RESPONSE';
}

export interface DigenPresignAssetItem {
  asset_id?: string;
  uri?: string;
  providers?: string[];
  key?: string;
  filename?: string;
  content_type?: string;
}

function extractImageCandidatesFromValue(
  node: any,
  urls: string[],
  assetItems: DigenPresignAssetItem[],
  creditEntries: Array<{ key: string; credits: number }>,
  seen = new Set<any>()
): void {
  if (!node || typeof node !== 'object') {
    if (typeof node === 'string') {
      const mdMatches = [...node.matchAll(/!\[[^\]]*\]\((https?:\/\/[^)\s]+)\)/gi)];
      for (const m of mdMatches) {
        if (!urls.includes(m[1])) urls.push(m[1]);
      }
      const directUrls = [...node.matchAll(/https?:\/\/[^\s"'<>)]+\.(?:png|jpe?g|webp|avif)(?:\?[^\s"'<>)]*)?/gi)];
      for (const m of directUrls) {
        if (!urls.includes(m[0])) urls.push(m[0]);
      }
    }
    return;
  }

  if (seen.has(node)) return;
  seen.add(node);

  if (Array.isArray(node)) {
    for (const item of node) extractImageCandidatesFromValue(item, urls, assetItems, creditEntries, seen);
    return;
  }

  // Prefer high-res image fields over thumbnails when ordering candidates
  const urlFields = ['final_url', 'image_url', 'url', 'media_url', 'src', 'download_url', 'thumb_url'];
  const assetType = String(node.asset_type || node.type || node.mime_type || '').toLowerCase();
  const isVideo = assetType.includes('video') || assetType.includes('mp4');

  if (!isVideo) {
    for (const field of urlFields) {
      const v = node[field];
      if (typeof v === 'string' && /^https?:\/\//i.test(v)) {
        if (!urls.includes(v)) urls.push(v);
      }
    }
    const rawCredits = node.credits_consumed ?? node.credits;
    if (rawCredits !== undefined && rawCredits !== null && !Number.isNaN(Number(rawCredits))) {
      const dedupKey = String(node.asset_id || node.uri || node.key || creditEntries.length);
      if (!creditEntries.some((entry) => entry.key === dedupKey)) {
        creditEntries.push({ key: dedupKey, credits: Number(rawCredits) });
      }
    }
    if (typeof node.uri === 'string' && node.uri.startsWith('s3://') && typeof node.asset_id === 'string' && node.asset_id.trim()) {
      const providers = Array.isArray(node.providers) && node.providers.length > 0 ? node.providers : ['wasabi', 'aws'];
      if (!assetItems.some((a) => a.asset_id === node.asset_id && a.uri === node.uri)) {
        assetItems.push({ asset_id: node.asset_id.trim(), uri: node.uri.trim(), providers });
      }
    } else if (typeof node.key === 'string' && node.key.trim()) {
      if (!assetItems.some((a) => a.key === node.key.trim())) {
        assetItems.push({ key: node.key.trim() });
      }
    }
  }

  for (const val of Object.values(node)) {
    extractImageCandidatesFromValue(val, urls, assetItems, creditEntries, seen);
  }
}

export function extractGeneratedImagesFromPayload(payload: any): {
  urls: string[];
  assetKeys: string[];
  assetItems: DigenPresignAssetItem[];
  creditsConsumed?: number;
} {
  const urls: string[] = [];
  const assetItems: DigenPresignAssetItem[] = [];
  const creditEntries: Array<{ key: string; credits: number }> = [];
  extractImageCandidatesFromValue(payload, urls, assetItems, creditEntries);
  const assetKeys = assetItems.map((a) => a.key || a.uri || a.asset_id || '').filter(Boolean);
  const totalCredits =
    creditEntries.length > 0
      ? creditEntries.reduce((sum, entry) => sum + entry.credits, 0)
      : undefined;
  return {
    urls,
    assetKeys,
    assetItems,
    creditsConsumed: totalCredits
  };
}

/**
 * Parses an SSE stream chunk buffer into structured events and leftover buffer.
 */
export function parseSseEventsFromStreamText(text: string): DigenSseEvent[] {
  const events: DigenSseEvent[] = [];
  const chunks = text.split(/\r?\n\r?\n/);
  for (const chunk of chunks) {
    const trimmed = chunk.trim();
    if (!trimmed) continue;
    let eventName: string | undefined;
    const dataLines: string[] = [];
    for (const line of trimmed.split(/\r?\n/)) {
      if (line.startsWith(':')) continue;
      if (line.startsWith('event:')) {
        eventName = line.slice('event:'.length).trim();
      } else if (line.startsWith('data:')) {
        dataLines.push(line.slice('data:'.length).trim());
      }
    }
    const raw = dataLines.join('\n');
    let parsed: any = undefined;
    if (raw && raw !== '[DONE]') {
      try {
        parsed = JSON.parse(raw);
      } catch {
        parsed = raw;
      }
    }
    events.push({
      event: eventName || (typeof parsed === 'object' ? parsed?.event || parsed?.type : undefined),
      type: typeof parsed === 'object' ? parsed?.type : undefined,
      phase: typeof parsed === 'object' ? parsed?.phase : undefined,
      status: typeof parsed === 'object' ? parsed?.status : undefined,
      sequence: typeof parsed === 'object' && typeof parsed?.sequence === 'number' ? parsed.sequence : undefined,
      data: parsed,
      raw
    });
  }
  return events;
}

export class DigenImageAdapter implements ImageProviderAdapter {
  readonly providerName = 'digen_ai';
  private readonly apiKey: string;
  private readonly baseUrl: string;
  private readonly workflow: string;
  private readonly skillId?: number;
  private readonly skillName?: string;
  private readonly autoConfirm: boolean;
  private readonly timeoutMs: number;
  private readonly fetchFn: typeof fetch;

  constructor(options: DigenAdapterOptions = {}) {
    this.apiKey = resolveDigenApiKey(options.apiKey);
    this.baseUrl = (options.baseUrl || DIGEN_API_BASE).replace(/\/$/, '');
    this.workflow = options.workflow || DIGEN_DEFAULT_WORKFLOW;
    this.skillId = options.skillId;
    this.skillName = options.skillName || (options.skillId ? DIGEN_KNOWN_SKILLS[options.skillId] : undefined);
    this.autoConfirm = options.autoConfirm ?? true;
    this.timeoutMs = options.timeoutMs ?? DIGEN_DEFAULT_TIMEOUT_MS;
    this.fetchFn = options.fetchFn || fetch;
  }

  private assertKey(): void {
    if (!this.apiKey) {
      throw new ImageProviderError({
        code: 'AUTH_ERROR',
        provider: this.providerName,
        message: 'DIGEN_API_KEY is not configured. Set DIGEN_API_KEY in rancangloka-astro/.env or environment variables.'
      });
    }
  }

  private authHeaders(extra: Record<string, string> = {}): Record<string, string> {
    this.assertKey();
    return {
      Authorization: `Bearer ${this.apiKey}`,
      ...extra
    };
  }

  private async requestJson(pathSuffix: string, init: RequestInit = {}): Promise<{ status: number; data: any }> {
    const res = await this.fetchFn(`${this.baseUrl}${pathSuffix}`, {
      ...init,
      headers: this.authHeaders({
        ...(init.body ? { 'Content-Type': 'application/json' } : {}),
        ...(init.headers as Record<string, string> | undefined)
      })
    });
    const text = await res.text();
    let json: any = null;
    try {
      json = text ? JSON.parse(text) : null;
    } catch {
      json = { raw: text };
    }
    if (!res.ok) {
      const msg =
        typeof json?.message === 'object'
          ? `${json.message.code || 'ERROR'}: ${json.message.message || text}`
          : json?.message || json?.error || text || `HTTP ${res.status}`;
      throw new ImageProviderError({
        code: mapHttpToProviderCode(res.status),
        provider: this.providerName,
        httpStatus: res.status,
        message: `Digen API error (${res.status}): ${String(msg).slice(0, 300)}`
      });
    }
    return { status: res.status, data: json };
  }

  /**
   * Lists built-in and installed skills on the authenticated Digen account.
   */
  async listSkills(): Promise<{ builtin: any[]; space: any[]; max_mounted?: number; space_total?: number }> {
    const { data } = await this.requestJson('/skills', { method: 'GET' });
    return data;
  }

  /**
   * Lists active running tasks on the authenticated Digen account.
   */
  async getActiveTasks(): Promise<any> {
    const { data } = await this.requestJson('/tasks/active', { method: 'GET' });
    return data;
  }

  /**
   * Reads task details by ID.
   */
  async getTask(taskId: string): Promise<any> {
    const { data } = await this.requestJson(`/tasks/${encodeURIComponent(taskId)}`, { method: 'GET' });
    return data;
  }

  /**
   * Exchanges stored asset identifiers/URIs for temporary presigned download URLs.
   */
  async getPresignedUrls(items: DigenPresignAssetItem[]): Promise<any> {
    const { data } = await this.requestJson('/assets/presigned-urls', {
      method: 'POST',
      body: JSON.stringify({ items })
    });
    return data;
  }

  /**
   * Installs a public/official marketplace skill onto the authenticated Digen workspace.
   */
  async installSkill(skillId: number): Promise<any> {
    const { data } = await this.requestJson(`/skills/${encodeURIComponent(String(skillId))}/install`, {
      method: 'POST'
    });
    return data;
  }

  private async readSseStream(
    response: Response,
    state: { taskId: string; lastSequence: number; done: boolean; events: DigenSseEvent[] }
  ): Promise<void> {
    const headerTaskId = response.headers.get('x-task-id');
    if (headerTaskId) state.taskId = headerTaskId;

    if (!response.body) {
      const fullText = await response.text();
      for (const ev of parseSseEventsFromStreamText(fullText)) {
        await this.handleSseEvent(ev, state);
      }
      return;
    }

    const reader = response.body.getReader();
    const decoder = new TextDecoder();
    let buffer = '';

    while (true) {
      const { value, done } = await reader.read();
      if (value) buffer += decoder.decode(value, { stream: true });
      const parts = buffer.split(/\r?\n\r?\n/);
      buffer = parts.pop() || '';

      for (const part of parts) {
        for (const ev of parseSseEventsFromStreamText(part + '\n\n')) {
          await this.handleSseEvent(ev, state);
          if (state.done) {
            try { await reader.cancel(); } catch {}
            return;
          }
        }
      }
      if (done) break;
    }

    if (buffer.trim()) {
      for (const ev of parseSseEventsFromStreamText(buffer + '\n\n')) {
        await this.handleSseEvent(ev, state);
      }
    }
  }

  private async handleSseEvent(
    ev: DigenSseEvent,
    state: { taskId: string; lastSequence: number; done: boolean; events: DigenSseEvent[] }
  ): Promise<void> {
    state.events.push(ev);
    if (typeof ev.sequence === 'number' && ev.sequence > state.lastSequence) {
      state.lastSequence = ev.sequence;
    }
    const payloadTaskId = ev.data?.task_id;
    if (typeof payloadTaskId === 'string' && payloadTaskId) {
      state.taskId = payloadTaskId;
    }

    const evKind = String(ev.event || ev.type || ev.phase || ev.status || '').toLowerCase();
    if (evKind === 'await_confirmation' && this.autoConfirm && state.taskId) {
      await this.requestJson(`/tasks/${encodeURIComponent(state.taskId)}/countdown`, {
        method: 'POST',
        body: JSON.stringify({ action: 'confirm' })
      });
    }

    if (evKind === 'error' || evKind === 'failed' || ev.data?.status === 'failed') {
      const errMsg = ev.data?.message || ev.data?.error || 'Digen task execution failed';
      throw new ImageProviderError({
        code: 'PROVIDER_5XX',
        provider: this.providerName,
        message: String(errMsg).slice(0, 300)
      });
    }

    if (evKind === 'done' || ev.raw === '[DONE]' || ev.data?.done === true) {
      state.done = true;
    }
  }

  async generate(request: ImageGenerationRequest): Promise<ImageGenerationResult> {
    this.assertKey();
    const startMs = Date.now();
    const timeoutMs = request.timeout_ms ?? this.timeoutMs;
    const deadline = startMs + timeoutMs;

    // 1. Create conversation bound to workflow=skill_agent
    const { data: conv } = await this.requestJson(
      `/conversations?workflow=${encodeURIComponent(this.workflow)}`,
      {
        method: 'POST',
        body: JSON.stringify({
          client_env: { language: 'id-ID', timezone: 'Asia/Jakarta' }
        })
      }
    );

    const conversationId = conv?.conversation_id;
    if (!conversationId) {
      throw new ImageProviderError({
        code: 'INVALID_RESPONSE',
        provider: this.providerName,
        message: 'Digen /conversations did not return a conversation_id.'
      });
    }

    // 2. Build prompt & pinned skill block (auto-resolve skillName if only skillId was given)
    let resolvedSkillName = this.skillName;
    if (this.skillId && !resolvedSkillName) {
      try {
        const skills = await this.listSkills();
        const allSkills = [...(skills?.builtin || []), ...(skills?.space || [])];
        const match = allSkills.find((s: any) => Number(s.id ?? s.skill_id) === Number(this.skillId));
        if (match) {
          resolvedSkillName = String(match.name || match.display_name || '').trim() || undefined;
        }
      } catch {
        // Non-fatal: proceed without skill lookup if listing fails
      }
    }

    const blocks: any[] = [];
    if (this.skillId && resolvedSkillName) {
      blocks.push({ type: 'skill', skill_id: this.skillId, name: resolvedSkillName });
    }
    const aspectHint = request.aspect_ratio ? `Aspect ratio ${request.aspect_ratio}` : 'Aspect ratio 16:9 landscape';
    const fullPrompt = `${request.prompt}\n\nRequirement: Generate one still image only (not a video). ${aspectHint}. Photorealistic, clean natural framing with no text overlay. Execute ONE single-pass text-to-image generation and finish immediately; do NOT run any follow-up image edit, upscale, or second-pass refinement tool.`;
    blocks.push({ type: 'text', content: fullPrompt });

    // 3. Send turn and consume SSE stream (with resume on premature disconnect)
    const state = { taskId: '', lastSequence: 0, done: false, events: [] as DigenSseEvent[] };
    const chatController = new AbortController();
    const chatTimer = setTimeout(() => chatController.abort(), Math.max(1000, deadline - Date.now()));
    let chatRes: Response;
    try {
      chatRes = await this.fetchFn(`${this.baseUrl}/chat`, {
        method: 'POST',
        signal: chatController.signal,
        headers: this.authHeaders({
          'Content-Type': 'application/json',
          Accept: 'text/event-stream'
        }),
        body: JSON.stringify({
          conversation_id: conversationId,
          workflow: this.workflow,
          stream: true,
          blocks
        })
      });

      if (!chatRes.ok) {
        const errText = await chatRes.text();
        throw new ImageProviderError({
          code: mapHttpToProviderCode(chatRes.status),
          provider: this.providerName,
          httpStatus: chatRes.status,
          message: `Digen /chat failed (${chatRes.status}): ${errText.slice(0, 300)}`
        });
      }

      await this.readSseStream(chatRes, state);
    } catch (err: any) {
      if (err?.name === 'AbortError' || Date.now() >= deadline) {
        throw new ImageProviderError({
          code: 'TIMEOUT',
          provider: this.providerName,
          message: `Digen generation timed out after ${timeoutMs}ms.`
        });
      }
      throw err;
    } finally {
      clearTimeout(chatTimer);
    }

    // Resume stream if disconnected before receiving done event
    let resumeAttempts = 0;
    while (!state.done && state.taskId && Date.now() < deadline && resumeAttempts < 12) {
      resumeAttempts++;
      await new Promise((r) => setTimeout(r, 1500));
      const remaining = Math.max(1000, deadline - Date.now());
      const resumeController = new AbortController();
      const resumeTimer = setTimeout(() => resumeController.abort(), remaining);
      try {
        const resumeRes = await this.fetchFn(
          `${this.baseUrl}/chat/resume/${encodeURIComponent(state.taskId)}?after_sequence=${state.lastSequence}`,
          {
            method: 'GET',
            signal: resumeController.signal,
            headers: this.authHeaders({ Accept: 'text/event-stream' })
          }
        );
        if (!resumeRes.ok) break;
        await this.readSseStream(resumeRes, state);
      } catch (err: any) {
        if (err?.name === 'AbortError' || Date.now() >= deadline) {
          throw new ImageProviderError({
            code: 'TIMEOUT',
            provider: this.providerName,
            message: `Digen generation timed out after ${timeoutMs}ms.`
          });
        }
        throw err;
      } finally {
        clearTimeout(resumeTimer);
      }
    }

    if (!state.done && Date.now() >= deadline) {
      throw new ImageProviderError({
        code: 'TIMEOUT',
        provider: this.providerName,
        message: `Digen generation timed out after ${timeoutMs}ms.`
      });
    }

    // 4. Read conversation messages (and task record if available) to locate generated image
    const { data: msgPayload } = await this.requestJson(
      `/conversations/${encodeURIComponent(conversationId)}/messages?limit=20`,
      { method: 'GET' }
    );

    let taskPayload: any = null;
    if (state.taskId) {
      try {
        taskPayload = await this.getTask(state.taskId);
      } catch {
        // Optional fallback
      }
    }

    const fromMessages = extractGeneratedImagesFromPayload(msgPayload?.messages || msgPayload);
    const fromTask = extractGeneratedImagesFromPayload(taskPayload);
    const fromEvents = extractGeneratedImagesFromPayload(state.events);

    const scrapedUrls = [...new Set([...fromMessages.urls, ...fromTask.urls, ...fromEvents.urls])];
    const candidateItems: DigenPresignAssetItem[] = [];
    for (const item of [...fromMessages.assetItems, ...fromTask.assetItems, ...fromEvents.assetItems]) {
      if (!candidateItems.some((existing) => (existing.asset_id && existing.asset_id === item.asset_id) || (existing.key && existing.key === item.key))) {
        candidateItems.push(item);
      }
    }
    const creditsConsumed = fromMessages.creditsConsumed ?? fromTask.creditsConsumed ?? fromEvents.creditsConsumed;

    const presignedUrls: string[] = [];
    if (candidateItems.length > 0) {
      try {
        const signed = await this.getPresignedUrls(candidateItems);
        for (const item of signed?.results || []) {
          const providerUrls = item?.urls && typeof item.urls === 'object' ? Object.values(item.urls) : [];
          const u =
            item?.urls?.wasabi ||
            item?.urls?.aws ||
            providerUrls.find((val: any) => typeof val === 'string' && /^https?:\/\//i.test(val)) ||
            item?.url ||
            item?.download_url ||
            item?.presigned_url ||
            item?.final_url;
          if (typeof u === 'string' && /^https?:\/\//i.test(u)) presignedUrls.push(u);
        }
      } catch {
        // Fallback to scrapedUrls below if presigning fails
      }
    }

    const candidateUrls = [...new Set([...presignedUrls, ...scrapedUrls])];

    if (candidateUrls.length === 0) {
      throw new ImageProviderError({
        code: 'INVALID_RESPONSE',
        provider: this.providerName,
        message: 'Digen turn finished without returning a downloadable image URL.',
        details: { conversationId, taskId: state.taskId }
      });
    }

    let targetUrl = candidateUrls[0];
    let imgRes: Response | null = null;
    for (const candidate of candidateUrls) {
      targetUrl = candidate;
      let res = await this.fetchFn(candidate);
      for (let dlAttempt = 1; !res.ok && (res.status === 400 || res.status === 403 || res.status === 404) && dlAttempt <= 2; dlAttempt++) {
        await new Promise((r) => setTimeout(r, 1500 * dlAttempt));
        res = await this.fetchFn(candidate);
      }
      imgRes = res;
      if (res.ok) break;
    }
    if (!imgRes || !imgRes.ok) {
      throw new ImageProviderError({
        code: 'DOWNLOAD_FAILURE',
        provider: this.providerName,
        httpStatus: imgRes?.status,
        message: `Failed to download Digen image asset (${imgRes?.status ?? 'unknown'}).`
      });
    }

    const bytes = new Uint8Array(await imgRes.arrayBuffer());
    const validated = await validateImageBinary(bytes, this.providerName);

    return {
      provider: this.providerName,
      model: resolvedSkillName || this.workflow,
      provider_request_id: state.taskId || conversationId,
      created_at: new Date().toISOString(),
      latency_ms: Date.now() - startMs,
      mime_type: validated.mimeType,
      width: validated.width,
      height: validated.height,
      byte_size: validated.byteSize,
      sha256: validated.sha256,
      delivery_type: 'URL',
      image_bytes: bytes,
      provider_url: targetUrl,
      cost_metadata: {
        billed_units: creditsConsumed,
        pricing_tier: '1k_default',
        cost_status: creditsConsumed !== undefined ? 'ACTUAL_VERIFIED' : 'UNKNOWN',
        is_billable: true
      }
    };
  }
}
