import { readFileSync } from 'node:fs';
import { dirname, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';
import type { BusinessHoursEntry, ScopeCardPayload } from '@ask-saathi/shared-types';

const __dirname = dirname(fileURLToPath(import.meta.url));
const CONFIG_DIR = resolve(__dirname, '../../config');

function readJson<T>(fileName: string): T {
  return JSON.parse(readFileSync(resolve(CONFIG_DIR, fileName), 'utf-8')) as T;
}

export interface Thresholds {
  highConfidence: number;
  mediumConfidence: number;
  lowConfidenceFloor: number;
}

export interface BusinessConfig {
  hours: BusinessHoursEntry[];
  callNumber: string;
}

export interface ScopeCardConfig {
  intro: string;
  bullets: Record<string, string>;
  visibleBullets: string[];
}

export interface ActionableIntent {
  keywords: string[];
  message: string;
  deepLink?: string;
}

export interface ActionableIntentsConfig {
  intents: Record<string, ActionableIntent>;
}

export interface NegativeFeedbackKeywordsConfig {
  keywords: string[];
}

export interface AmenityBookingConfig {
  amenities: string[];
  messageTemplate: string;
  deepLink?: string;
}

export interface GroqConfig {
  model: string;
  temperature: number;
  maxTokens: number;
  timeoutMs: number;
  systemPrompt: string;
}

export interface ClarificationConfig {
  scoreFloor: number;
  scoreDelta: number;
  maxOptions: number;
}

let thresholdsCache: Thresholds | null = null;
let businessCache: BusinessConfig | null = null;
let scopeCardCache: ScopeCardConfig | null = null;
let actionableIntentsCache: ActionableIntentsConfig | null = null;
let negativeFeedbackKeywordsCache: NegativeFeedbackKeywordsConfig | null = null;
let amenityBookingCache: AmenityBookingConfig | null = null;
let groqConfigCache: GroqConfig | null = null;
let clarificationConfigCache: ClarificationConfig | null = null;

export function loadThresholds(): Thresholds {
  if (!thresholdsCache) thresholdsCache = readJson<Thresholds>('thresholds.json');
  return thresholdsCache;
}

export function loadBusinessConfig(): BusinessConfig {
  if (!businessCache) businessCache = readJson<BusinessConfig>('business.json');
  return businessCache;
}

export function loadScopeCardConfig(): ScopeCardConfig {
  if (!scopeCardCache) scopeCardCache = readJson<ScopeCardConfig>('scope-card.json');
  return scopeCardCache;
}

export function loadActionableIntents(): ActionableIntentsConfig {
  if (!actionableIntentsCache) {
    actionableIntentsCache = readJson<ActionableIntentsConfig>('actionable-intents.json');
  }
  return actionableIntentsCache;
}

export function loadNegativeFeedbackKeywords(): NegativeFeedbackKeywordsConfig {
  if (!negativeFeedbackKeywordsCache) {
    negativeFeedbackKeywordsCache = readJson<NegativeFeedbackKeywordsConfig>('negative-feedback-keywords.json');
  }
  return negativeFeedbackKeywordsCache;
}

export function loadAmenityBookingConfig(): AmenityBookingConfig {
  if (!amenityBookingCache) {
    amenityBookingCache = readJson<AmenityBookingConfig>('amenity-booking.json');
  }
  return amenityBookingCache;
}

export function loadGroqConfig(): GroqConfig {
  if (!groqConfigCache) {
    groqConfigCache = readJson<GroqConfig>('groq.json');
  }
  return groqConfigCache;
}

export function loadClarificationConfig(): ClarificationConfig {
  if (!clarificationConfigCache) {
    clarificationConfigCache = readJson<ClarificationConfig>('clarification.json');
  }
  return clarificationConfigCache;
}

export function buildScopeCardPayload(): ScopeCardPayload {
  const config = loadScopeCardConfig();
  const bullets = config.visibleBullets
    .map((key) => config.bullets[key])
    .filter((bullet): bullet is string => Boolean(bullet));
  return { intro: config.intro, bullets };
}
