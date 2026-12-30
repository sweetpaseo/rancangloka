# 11. Add-on & Extension Contract Registry
**System Version:** RancangLoka & Hermes Ecosystem v2.0  
**Status:** CANONICAL REFERENCE  
**Classification:** Modular Software Architecture & Developer Contracts  
**Authority:** Master Engineering Architecture  

---

## 1. Executive Summary & Plugin Architecture Vision

A core weakness identified in the System Architecture Audit was the reliance on **hardcoded if/else switches and monkey-patching** when introducing new features (e.g. adding `isRoof` or `isKitchenVentilation` directly into core planning loops).

The RancangLoka Target Architecture transitions to a **Contract-Based Extension Architecture**. New editorial archetypes, AI model providers, quality evaluators, and distribution channels can be plugged into the core engine via strongly-typed TypeScript interfaces without modifying core orchestration code.

### The Extension Invariant:
> **"Core engine files (`src/lib/editorial/`, `src/lib/publication/`) must remain open for extension, but closed for modification (Open-Closed Principle). All specialized behavior must be introduced via declared Plugin Contracts."**

---

## 2. Master Extension Points Directory

| Extension Point ID | Interface Name | Extension Purpose | Registration Hook |
|---|---|---|---|
| `EXT-01` | `ArticleArchetypePlugin` | Defines structure, evidence, and visual strategy for an archetype | `ArchetypeRegistry.register()` |
| `EXT-02` | `LLMProviderAdapter` | Connects a new language model for drafting or review | `ProviderRegistry.registerLLM()` |
| `EXT-03` | `ImageProviderAdapter` | Connects a new generative visual engine | `ProviderRegistry.registerImage()` |
| `EXT-04` | `QualityGatePlugin` | Introduces custom automated quality or compliance checks | `GatePipeline.registerGate()` |
| `EXT-05` | `DistributionChannelPlugin`| Publishes content to external platforms (Telegram, Newsletter) | `PublicationRouter.registerTarget()` |

---

## 3. Extension Contract Specifications

---

### 3.1. EXT-01: Article Archetype Plugin Contract
Allows engineering or editorial teams to add new article types (e.g. *"Architect Profile"* or *"Construction Cost Case Study"*) without touching the core planner.

```typescript
import { z } from 'zod';
import type { CanonicalArticleSchema, EvidencePackSchema, VisualStoryboardSchema } from '../contracts';

export interface ArchetypeStructureRule {
  sectionKey: string;
  sectionTitleIndonesian: string;
  purpose: string;
  minWords: number;
  maxWords: number;
  requiredEvidenceTypes: string[];
}

export interface ArchetypeVisualStrategy {
  targetImageCount: number; // e.g. 1 cover + 3 inline
  houseIdentityLockMode: 'strict_room' | 'material_focus' | 'workstation' | 'architectural' | 'none';
  defaultShotTypes: Array<{
    slot: string;
    intent: string;
    framing: string;
  }>;
}

export interface ArticleArchetypePlugin {
  readonly archetypeId: string; // e.g. 'ARC-07'
  readonly name: string;
  readonly description: string;
  readonly targetWordCountRange: [number, number];
  readonly classifierTokens: {
    positivePatterns: RegExp[];
    negativePatterns: RegExp[];
    weight: number;
  };
  
  // Editorial Contract
  getStructureBlueprint(topic: string): ArchetypeStructureRule[];
  getEvidenceRequirements(): string[];
  
  // Visual Strategy Contract
  getVisualStrategy(): ArchetypeVisualStrategy;
  
  // Custom Validation Hook (Optional)
  validateDraftSpecifics?(article: z.infer<typeof CanonicalArticleSchema>): {
    valid: boolean;
    errors: string[];
  };
}
```

#### Registration Pattern:
```typescript
import { ArchetypeRegistry } from '@/lib/editorial/archetype-registry';
import { MaterialComparisonPlugin } from '@/lib/editorial/archetypes/material-comparison';

// Registered at system boot
ArchetypeRegistry.register(new MaterialComparisonPlugin());
```

---

### 3.2. EXT-02: LLM Provider Adapter Contract
Decouples the editorial pipeline from specific AI vendors (SumoPod, OpenAI, Anthropic, local vLLM).

```typescript
export interface LLMPromptRequest {
  systemPrompt: string;
  userPrompt: string;
  temperature?: number;
  maxTokens?: number;
  responseFormat?: 'text' | 'json';
  traceMetadata: {
    articleSlug: string;
    stage: string;
    staffRole: string;
  };
}

export interface LLMResponse {
  content: string;
  usage: {
    promptTokens: number;
    completionTokens: number;
    totalTokens: number;
  };
  latencyMs: number;
  providerModelId: string;
}

export interface LLMProviderAdapter {
  readonly providerId: string; // e.g. 'sumopod', 'openrouter', 'vllm'
  readonly displayName: string;
  
  isAvailable(): Promise<boolean>;
  generate(request: LLMPromptRequest): Promise<LLMResponse>;
  estimateCost(usage: LLMResponse['usage']): number;
}
```

---

### 3.3. EXT-03: Image Generation Provider Adapter Contract
Abstracts image generation vendors (Kling, Fal.ai, ComfyUI) behind a consistent interface with strict cost accounting.

```typescript
export interface ImageGenerationRequest {
  prompt: string;
  negativePrompt: string;
  aspectRatio: '16:9';
  referenceImageUrls?: string[];
  conditioningMode?: 'multi_view_series' | 'style_reference' | 'depth_map';
  cameraAngleRig?: string;
  articleSlug: string;
  slot: string;
}

export interface ImageGenerationTask {
  taskId: string;
  provider: string;
  status: 'PENDING' | 'SUCCESS' | 'FAILED';
  estimatedUnits: number;
  resultImageUrls?: string[];
  error?: string;
}

export interface ImageProviderAdapter {
  readonly providerId: string; // e.g. 'kling_omni', 'fal_flux'
  
  // Pre-flight check before charging
  preflightCheck(request: ImageGenerationRequest): {
    canExecute: boolean;
    unitCost: number;
    rationale: string;
  };
  
  // Initiates generation task (Zero auto-retry)
  submitTask(request: ImageGenerationRequest): Promise<ImageGenerationTask>;
  
  // Polls task status
  pollTask(taskId: string): Promise<ImageGenerationTask>;
}
```

---

### 3.4. EXT-04: Quality Gate Plugin Contract
Enables adding specialized validation rules (e.g. SEO link health, legal compliance, accessibility checks) into the editorial pipeline.

```typescript
export interface QualityGateEvaluationContext {
  article: any;
  evidencePack?: any;
  mediaAssets?: any[];
  environment: 'staging' | 'production';
}

export interface QualityGateResult {
  gateId: string;
  passed: boolean;
  score?: number; // 0.0 to 1.0
  severity: 'BLOCKING' | 'ADVISORY';
  findings: Array<{
    code: string;
    message: string;
    location?: string;
    suggestedFix?: string;
  }>;
}

export interface QualityGatePlugin {
  readonly gateId: string; // e.g. 'GATE-ACCESSIBILITY-01'
  readonly name: string;
  readonly targetStages: Array<'draft' | 'review' | 'pre_publish'>;
  
  evaluate(context: QualityGateEvaluationContext): Promise<QualityGateResult>;
}
```

---

### 3.5. EXT-05: Distribution Channel Plugin Contract
Allows broadcasting published articles to secondary distribution channels once the First Article Gate passes.

```typescript
export interface PublishedArticlePayload {
  articleId: number;
  slug: string;
  title: string;
  excerpt: string;
  canonicalUrl: string;
  featuredImageUrl: string;
  publishedAt: string;
  tags: string[];
}

export interface DistributionChannelPlugin {
  readonly channelId: string; // e.g. 'DIST-TELEGRAM', 'DIST-NEWSLETTER'
  readonly channelName: string;
  
  // Executed on actual publication
  broadcast(article: PublishedArticlePayload): Promise<{
    success: boolean;
    externalPostId?: string;
    error?: string;
  }>;
}
```

---

## 4. Lifecycle Hooks & Event Emission

Plugins interact with the core engine lifecycle through typed events:

```mermaid
sequenceDiagram
    participant Engine as Hermes Core Engine
    participant Registry as Plugin Registry
    participant Plugin as Archetype / Gate Plugin

    Engine->>Registry: Emit 'PRE_PLANNING' (Topic)
    Registry->>Plugin: Match Classifier (ARC-01..06)
    Plugin-->>Registry: Return Matched Archetype Blueprint
    Registry-->>Engine: Inject Structure & Evidence Rules

    Engine->>Engine: Joko Drafting & Polishing
    
    Engine->>Registry: Emit 'POST_DRAFT_VALIDATION' (Body)
    Registry->>Plugin: Execute Registered Quality Gates
    Plugin-->>Registry: Return Findings (PASS/FAIL)
    Registry-->>Engine: Gate Decision
```

---

## 5. Verification and Compliance

- Plugin configurations are validated at boot time via TypeScript type checks.
- Invalid plugin return shapes trigger graceful degradation and fallback to standard defaults.
- Zero untyped `any` parameters permitted in plugin contracts.
