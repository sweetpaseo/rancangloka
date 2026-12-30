/**
 * LokaBridge API Client Module
 * File: extensions/lokamedia/src/bridge/bridge-api.js
 *
 * Handles authenticated communication with RancangLoka Shared Editorial Gateway
 * and LokaBridge Studio Import Orchestrator.
 */
import { detectEnvironment } from '../constants.js';

export class BridgeApiClient {
  constructor({ baseUrl, deviceToken, environment = null, fetchImpl = globalThis.fetch } = {}) {
    this.baseUrl = String(baseUrl ?? '').replace(/\/+$/, '');
    this.deviceToken = String(deviceToken ?? '').trim();
    this.environment = environment ? String(environment).toLowerCase() : detectEnvironment(this.baseUrl);
    this.fetchImpl = fetchImpl;
  }

  assertEnvironmentConsistency() {
    const detected = detectEnvironment(this.baseUrl);
    if (this.environment !== detected) {
      const error = new Error(`ENVIRONMENT_URL_MISMATCH: configured '${this.environment}' but target '${this.baseUrl}' resolves to '${detected}'`);
      error.code = 'ENVIRONMENT_URL_MISMATCH';
      error.status = 400;
      throw error;
    }
  }

  authHeaders() {
    if (this.deviceToken) {
      return { Authorization: `Bearer ${this.deviceToken}` };
    }

    if (this.environment === 'local') {
      return {
        'X-RL-Dev-Mode': 'tokenless',
        'X-RL-Device-Id': 'dev_local_tokenless'
      };
    }

    const error = new Error('DEVICE_TOKEN_REQUIRED: pilih token perangkat untuk environment staging/production.');
    error.code = 'DEVICE_TOKEN_REQUIRED';
    error.status = 401;
    throw error;
  }

  headers(extra = {}) {
    return {
      'Content-Type': 'application/json',
      'X-LokaBridge-Version': '1.1.0',
      ...this.authHeaders(),
      ...extra
    };
  }

  async request(path, options = {}) {
    this.assertEnvironmentConsistency();
    const url = `${this.baseUrl}${path}`;
    const customHeaders = options.headers || {};
    const isFormData = typeof globalThis.FormData !== 'undefined' && options.body instanceof globalThis.FormData;

    const reqHeaders = isFormData
      ? {
          'X-LokaBridge-Version': '1.1.0',
          ...this.authHeaders(),
          ...customHeaders
        }
      : this.headers(customHeaders);

    // Window.fetch requires its native global receiver; calling it as this.fetchImpl()
    // binds `this` to the API client and throws "Illegal invocation" in Chrome.
    let res;
    try {
      res = await this.fetchImpl.call(globalThis, url, {
        ...options,
        headers: reqHeaders
      });
    } catch (cause) {
      const err = new Error(`Koneksi gagal saat meminta ${path}. Periksa URL Gateway, koneksi, dan izin CORS. Detail: ${cause?.message || 'network error'}`);
      err.code = 'BRIDGE_NETWORK_ERROR';
      err.cause = cause;
      throw err;
    }

    const data = await res.json().catch(() => ({}));
    if (!res.ok) {
      const err = new Error(data.message || data.code || `HTTP_${res.status}`);
      err.status = res.status;
      err.code = data.code;
      err.data = data;
      throw err;
    }
    return data;
  }

  /**
   * Ping / Healthcheck & Connection Test
   */
  async checkHealth() {
    try {
      const ctx = await this.getEditorialContext();
      return { connected: true, version: ctx?.version || '1.1.0', error: null };
    } catch (err) {
      return { connected: false, version: null, error: err.message };
    }
  }

  /**
   * Retrieve Editorial Guidelines, Voice & Tone, and Golden #9993
   */
  async getEditorialContext() {
    const res = await this.request('/api/internal/v1/bridge/context', { method: 'GET' });
    return res.data;
  }

  /**
   * Check keyword cannibalization & slug availability
   */
  async checkKeyword(keyword, slug = '') {
    const query = new URLSearchParams({ keyword, slug }).toString();
    const res = await this.request(`/api/internal/v1/bridge/keywords/check?${query}`, { method: 'GET' });
    return res.data;
  }

  /**
   * Submit / Stage an Import Job to the Server Orchestrator
   */
  async submitImportJob(packagePayload) {
    const res = await this.request('/api/internal/v1/bridge/jobs', {
      method: 'POST',
      body: JSON.stringify(packagePayload)
    });
    return res;
  }

  /**
   * Get detailed status of an Import Job
   */
  async getImportJob(jobId) {
    const res = await this.request(`/api/internal/v1/bridge/jobs/${jobId}`, {
      method: 'GET'
    });
    return res;
  }

  /**
   * Retry a failed component or asset
   */
  async retryJobAsset(jobId, visualId, replacementUrl) {
    const res = await this.request(`/api/internal/v1/bridge/jobs/${jobId}`, {
      method: 'POST',
      body: JSON.stringify({
        action: 'retry_asset',
        visual_id: visualId,
        replacement_url: replacementUrl
      })
    });
    return res;
  }

  /**
   * Retry all pipelines for a job
   */
  async retryJobPipelines(jobId) {
    const res = await this.request(`/api/internal/v1/bridge/jobs/${jobId}`, {
      method: 'POST',
      body: JSON.stringify({ action: 'retry_pipelines' })
    });
    return res;
  }

  /**
   * Upload an image asset to RancangLoka media ingress
   */
  async uploadAsset(fileOrBlob, visualId = 'cover_hero', role = 'cover_hero', altText = '', caption = '') {
    const formData = new globalThis.FormData();
    formData.append('file', fileOrBlob, `${visualId}.jpg`);
    formData.append('visual_id', visualId);
    formData.append('role', role);
    formData.append('alt_text', altText);
    formData.append('caption', caption);

    const res = await this.request('/api/internal/v1/bridge/assets/upload', {
      method: 'POST',
      body: formData
    });
    return res;
  }

  /**
   * Get Publication Calendar Slots in Asia/Jakarta (WIB)
   */
  async getCalendarSlots(dateStr) {
    const query = dateStr ? `?date=${encodeURIComponent(dateStr)}` : '';
    const res = await this.request(`/api/internal/v1/bridge/calendar/slots${query}`, {
      method: 'GET'
    });
    return res.calendar;
  }
}
