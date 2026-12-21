import type { FallbackPayload } from '@ask-saathi/shared-types';
import { loadBusinessConfig } from '../config/loadConfig.js';

export const FALLBACK_APOLOGY_MESSAGE =
  "Hey, I'm really sorry I couldn't provide the right answer! If you need anything else, feel free to reach out to our team directly.";

export function buildFallbackPayload(): FallbackPayload {
  const business = loadBusinessConfig();
  return {
    message: FALLBACK_APOLOGY_MESSAGE,
    hours: business.hours,
    callNumber: business.callNumber,
  };
}
