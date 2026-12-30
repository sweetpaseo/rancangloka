/**
 * RancangLoka — Native Hermes Agent-to-Agent (A2A) Client
 * File: src/lib/a2a/hermes-a2a-client.ts
 *
 * Invariants & Security Guarantees:
 * 1. Native A2A Protocol: Implements standard Agent-to-Agent discovery & JSON-RPC 2.0.
 * 2. TLS & Scheme Enforcement: Strict HTTPS required; unencrypted HTTP rejected.
 * 3. Redirect Prohibition: Strict redirect: 'error' (and --no-location) prevents credential forwarding.
 * 4. Sanitized Logging: Zero token disclosure in logs, errors, or stack traces.
 * 5. Strict Inference Gate: Prevents unauthorized message/send or task generation without explicit consent.
 * 6. Dual Transport Support: Native fetch with curl-based verification fallback.
 */

import * as fs from 'node:fs';
import * as path from 'node:path';
import { execFile } from 'node:child_process';
import { promisify } from 'node:util';

const execFileAsync = promisify(execFile);

export interface HermesA2AConfig {
  /** Authenticated peer profile; the gateway token determines the real server identity. */
  peerId?: string;
  endpoint?: string;
  token?: string;
  tokenFilePath?: string;
  timeoutMs?: number;
  userAgent?: string;
}

export interface AgentCard {
  name: string;
  description: string;
  url: string;
  version: string;
  provider?: {
    organization?: string;
    url?: string;
  };
  supportedInterfaces?: Array<{
    url: string;
    protocolBinding: string;
    protocolVersion: string;
  }>;
  capabilities?: Record<string, any>;
  skills?: Array<{
    id: string;
    name: string;
    description: string;
    tags?: string[];
  }>;
  securitySchemes?: Record<string, any>;
}

export interface JsonRpcResponse<T = any> {
  jsonrpc: '2.0';
  id: string | number | null;
  result?: T;
  error?: {
    code: number;
    message: string;
    data?: any;
  };
}

export interface ConnectionHealthResult {
  healthy: boolean;
  timestamp: string;
  endpoint: string;
  agentName: string | null;
  agentVersion: string | null;
  skillsCount: number;
  authenticated: boolean;
  latencyMs: number;
  statusCode?: number;
  errorCode?: number;
  errorMessage?: string;
  reason: 'HEALTHY' | 'AUTH_FAILED' | 'AGENT_MISMATCH' | 'NETWORK_ERROR' | 'UNEXPECTED_RESPONSE';
}

const INFERENCE_TRIGGERING_METHODS = new Set([
  'message/send',
  'SendMessage',
  'tasks/create',
  'tasks/send',
  'agent/run'
]);

export class HermesA2AClient {
  private readonly endpoint: string;
  private readonly timeoutMs: number;
  private readonly userAgent: string;
  private token: string | null = null;
  private readonly tokenFilePath: string;
  private readonly peerId: string;

  constructor(config: HermesA2AConfig = {}) {
    this.peerId = config.peerId || 'gravy';
    if (!/^[a-z][a-z0-9-]{0,31}$/.test(this.peerId)) {
      throw new Error('[SECURITY] Invalid A2A peer profile identifier.');
    }
    const rawEndpoint = config.endpoint || 'https://hermes-iklme1-9900.eu6.sumopod.my.id/';
    if (!rawEndpoint.startsWith('https://')) {
      throw new Error(`[SECURITY] Invalid endpoint '${rawEndpoint}'. Native Hermes A2A requires strict HTTPS.`);
    }
    this.endpoint = rawEndpoint.endsWith('/') ? rawEndpoint : `${rawEndpoint}/`;
    this.timeoutMs = config.timeoutMs || 15000;
    this.userAgent = config.userAgent || 'curl/8.9.1';

    const defaultSecretPath = path.resolve(
      process.cwd(),
      'state',
      'staging',
      'secrets',
      `hermes-a2a-${this.peerId}.secret`
    );
    this.tokenFilePath = config.tokenFilePath || defaultSecretPath;

    if (config.token) {
      this.token = config.token.trim();
    } else {
      this.token = this.loadToken();
    }
  }

  /**
   * Loads token safely from environment or dedicated secret file
   */
  private loadToken(): string | null {
    const peerEnvName = `HERMES_A2A_TOKEN_${this.peerId.toUpperCase().replace(/-/g, '_')}`;
    const peerToken = process.env[peerEnvName];
    if (peerToken) {
      return peerToken.trim();
    }

    // Preserve the legacy shared environment variable for Gravy only. It must
    // never become a fallback credential for a newly onboarded peer.
    if (this.peerId === 'gravy' && process.env.HERMES_A2A_TOKEN) {
      return process.env.HERMES_A2A_TOKEN.trim();
    }

    if (fs.existsSync(this.tokenFilePath)) {
      try {
        const content = fs.readFileSync(this.tokenFilePath, 'utf8').trim();
        return content.length > 0 ? content : null;
      } catch (err: any) {
        console.warn(`[A2A_WARN] Failed to read token file: ${this.sanitize(err.message)}`);
        return null;
      }
    }

    return null;
  }

  public hasToken(): boolean {
    return !!this.token && this.token.length > 0;
  }

  public getTokenMetadata(): { present: boolean; source: string } {
    if (this.token) {
      return {
        present: true,
        source: process.env[`HERMES_A2A_TOKEN_${this.peerId.toUpperCase().replace(/-/g, '_')}`]
          ? `ENV:${this.peerId}`
          : this.peerId === 'gravy' && process.env.HERMES_A2A_TOKEN ? 'ENV:gravy-legacy' : `FILE:${this.peerId}`
      };
    }
    return { present: false, source: 'NONE' };
  }

  /**
   * Sanitize error message to prevent token leakage
   */
  private sanitize(message: string): string {
    if (!message) return '';
    let result = message;
    if (this.token) {
      result = result.split(this.token).join('[REDACTED]');
    }
    // Also redact standard Bearer patterns
    result = result.replace(/Bearer\s+[A-Za-z0-9_\-\.]+/gi, 'Bearer [REDACTED]');
    return result;
  }

  /**
   * Unauthenticated Agent Card Discovery
   * GET /.well-known/agent-card.json
   */
  public async discoverAgentCard(): Promise<AgentCard> {
    const cardUrl = new URL('.well-known/agent-card.json', this.endpoint).toString();
    try {
      const response = await fetch(cardUrl, {
        method: 'GET',
        headers: {
          'Accept': 'application/json',
          'User-Agent': this.userAgent
        },
        redirect: 'error',
        signal: AbortSignal.timeout(this.timeoutMs)
      });

      if (!response.ok) {
        throw new Error(`Discovery failed with HTTP ${response.status} ${response.statusText}`);
      }

      const card = (await response.json()) as AgentCard;
      return card;
    } catch (err: any) {
      throw new Error(`[A2A_DISCOVERY_ERROR] ${this.sanitize(err.message)}`);
    }
  }

  /**
   * Authenticated JSON-RPC 2.0 Call using native Fetch transport
   */
  public async callRpc<T = any>(
    method: string,
    params: Record<string, any> = {},
    options: {
      overrideToken?: string;
      id?: string | number;
      allowInference?: boolean;
    } = {}
  ): Promise<JsonRpcResponse<T>> {
    // Safety check against unauthorized inference triggers
    if (INFERENCE_TRIGGERING_METHODS.has(method) && !options.allowInference) {
      throw new Error(
        `[SAFETY_INVARIANT] Method '${method}' triggers model inference. Dispatched blocked without explicit Owner authorization.`
      );
    }

    const effectiveToken = options.overrideToken !== undefined ? options.overrideToken : this.token;
    const headers: Record<string, string> = {
      'Content-Type': 'application/json',
      'Accept': 'application/json',
      'User-Agent': this.userAgent
    };

    if (effectiveToken) {
      headers['Authorization'] = `Bearer ${effectiveToken}`;
    }

    const requestId = options.id ?? Date.now();
    const payload = {
      jsonrpc: '2.0',
      method,
      params,
      id: requestId
    };

    try {
      const response = await fetch(this.endpoint, {
        method: 'POST',
        headers,
        body: JSON.stringify(payload),
        redirect: 'error', // Strict: prohibits credential forwarding across redirects
        signal: AbortSignal.timeout(this.timeoutMs)
      });

      const bodyText = await response.text();
      let parsed: JsonRpcResponse<T>;
      try {
        parsed = JSON.parse(bodyText);
      } catch (parseErr) {
        throw new Error(`Failed to parse response (HTTP ${response.status}): ${bodyText.substring(0, 200)}`);
      }

      return parsed;
    } catch (err: any) {
      throw new Error(`[A2A_RPC_ERROR] ${this.sanitize(err.message)}`);
    }
  }

  /**
   * Alternate Curl-based JSON-RPC call for parity and WAF bypass verification
   */
  public async callRpcWithCurl<T = any>(
    method: string,
    params: Record<string, any> = {},
    options: {
      overrideToken?: string;
      id?: string | number;
      allowInference?: boolean;
    } = {}
  ): Promise<{ httpCode: number; body: JsonRpcResponse<T> }> {
    if (INFERENCE_TRIGGERING_METHODS.has(method) && !options.allowInference) {
      throw new Error(
        `[SAFETY_INVARIANT] Method '${method}' triggers model inference. Dispatched blocked without explicit Owner authorization.`
      );
    }

    const effectiveToken = options.overrideToken !== undefined ? options.overrideToken : this.token;
    const requestId = options.id ?? Date.now();
    const payload = JSON.stringify({
      jsonrpc: '2.0',
      method,
      params,
      id: requestId
    });

    const args = [
      '-s',
      '-S',
      '--max-time', String(Math.round(this.timeoutMs / 1000)),
      '--proto', '=https', // Prohibit non-https
      '-w', '\n%{http_code}',
      '-X', 'POST',
      this.endpoint,
      '-H', 'Content-Type: application/json',
      '-H', 'Accept: application/json',
      '-H', `User-Agent: ${this.userAgent}`,
      '-d', payload
    ];

    if (effectiveToken) {
      args.splice(args.length - 2, 0, '-H', `Authorization: Bearer ${effectiveToken}`);
    }

    try {
      const { stdout } = await execFileAsync('curl.exe', args);
      const lines = stdout.trim().split('\n');
      const httpCode = parseInt(lines[lines.length - 1], 10);
      const rawJson = lines.slice(0, lines.length - 1).join('\n').trim();

      const body: JsonRpcResponse<T> = JSON.parse(rawJson);
      return { httpCode, body };
    } catch (err: any) {
      throw new Error(`[A2A_CURL_ERROR] ${this.sanitize(err.message)}`);
    }
  }

  /**
   * Diagnostic Tasks/Get query with nonexistent ID
   * Non-destructive verification of authenticated A2A binding
   */
  public async testTaskInspection(taskId: string = 'nonexistent-verification-task') {
    return this.callRpc('tasks/get', { id: taskId });
  }

  /**
   * Comprehensive Connection Health Check
   * Fails closed: validates endpoint, agent identity, and authenticated handshake
   */
  public async checkConnectionHealth(): Promise<ConnectionHealthResult> {
    const startTime = Date.now();
    const result: ConnectionHealthResult = {
      healthy: false,
      timestamp: new Date().toISOString(),
      endpoint: this.endpoint,
      agentName: null,
      agentVersion: null,
      skillsCount: 0,
      authenticated: false,
      latencyMs: 0,
      reason: 'NETWORK_ERROR'
    };

    // 1. Agent Discovery & Identity Verification
    try {
      const card = await this.discoverAgentCard();
      result.agentName = card.name;
      result.agentVersion = card.version;
      result.skillsCount = card.skills?.length || 0;

      if (card.name !== 'rancangloka-hermes') {
        result.reason = 'AGENT_MISMATCH';
        result.errorMessage = `Expected agent 'rancangloka-hermes', but discovered '${card.name}'`;
        result.latencyMs = Date.now() - startTime;
        return result;
      }
    } catch (err: any) {
      result.reason = 'NETWORK_ERROR';
      result.errorMessage = this.sanitize(err.message);
      result.latencyMs = Date.now() - startTime;
      return result;
    }

    // 2. Authenticated Probe (Nonexistent task probe: expects code -32001)
    try {
      const probeResponse = await this.testTaskInspection('health-check-probe-task');
      result.latencyMs = Date.now() - startTime;

      if (probeResponse.error?.code === -32001) {
        // Authenticated task-not-found means auth passed and RPC server responded properly
        result.healthy = true;
        result.authenticated = true;
        result.reason = 'HEALTHY';
        return result;
      } else if (probeResponse.error?.code === -32050) {
        result.healthy = false;
        result.authenticated = false;
        result.reason = 'AUTH_FAILED';
        result.errorCode = -32050;
        result.errorMessage = 'Authentication rejected by remote peer (HTTP 401 / code -32050).';
        return result;
      } else {
        result.healthy = false;
        result.reason = 'UNEXPECTED_RESPONSE';
        result.errorCode = probeResponse.error?.code;
        result.errorMessage = probeResponse.error?.message || 'Unexpected JSON-RPC response format';
        return result;
      }
    } catch (err: any) {
      result.healthy = false;
      result.reason = 'NETWORK_ERROR';
      result.errorMessage = this.sanitize(err.message);
      result.latencyMs = Date.now() - startTime;
      return result;
    }
  }
}
