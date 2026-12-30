/**
 * RancangLoka — Admin Image Lab Types (IMAGE-LAB-V1)
 *
 * Domain contracts for architectural visual comparison across:
 * - Kling Image 3.0
 * - Kling Image 4.0
 * - Seedream 5.0 Pro
 */

export type LabModelId =
  | 'kling-v3'
  | 'kling-v4'
  | 'bytedance/seedream/v5/pro/text-to-image';

export type LabProvider = 'kling' | 'fal';

export interface LabModelInfo {
  id: LabModelId;
  name: string;
  provider: LabProvider;
  description: string;
  defaultResolution: string;
  supportedResolutions: string[];
  isAvailable: boolean;
  availabilityStatus: string;
  pricing: {
    '1k'?: number;
    '2k': number;
    '4k'?: number;
  };
}

export interface ImageLabRating {
  photorealism: number; // 1-5
  technical_accuracy: number; // 1-5
  prompt_adherence: number; // 1-5
  material_realism: number; // 1-5
  overall_editorial: number; // 1-5
  notes?: string;
  rated_at: string;
  rated_by?: string;
}

export interface ImageLabResultItem {
  model_id: LabModelId;
  requested_model_id: string;
  actual_provider_model: string;
  provider_task_id?: string;
  model_name: string;
  provider: LabProvider;
  url: string;
  thumbnail_url?: string;
  storage_key: string;
  cost_usd: number;
  latency_ms: number;
  width: number;
  height: number;
  byte_size: number;
  sha256: string;
  aspect_ratio: string;
  resolution: string;
  rating?: ImageLabRating;
}

export interface ImageLabRunRecord {
  run_id: string;
  created_at: string;
  prompt: string;
  negative_prompt?: string;
  aspect_ratio: string;
  resolution: string;
  mode: 'single' | 'comparison';
  is_dry_run: boolean;
  total_cost_usd: number;
  results: ImageLabResultItem[];
}
