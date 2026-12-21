import { loadAmenityBookingConfig } from '../config/loadConfig.js';

/**
 * Deterministic phrasings for "book me a slot" requests. Checked ahead of
 * the generic embedding/keyword pipeline so a request naming one of the
 * known amenities gets the exact templated reply (amenity name filled in)
 * instead of the generic facility-booking redirect message.
 */
const BOOKING_PHRASING_PATTERNS: RegExp[] = [
  /^book me\b/i,
  /^book\b/i,
  /^can you book me\b/i,
  /^can you book\b/i,
  /^please book\b.*\bfor me\b/i,
];

export interface AmenityBookingMatch {
  amenity: string;
  message: string;
  deepLink?: string;
}

export function extractAmenityBookingRequest(message: string): AmenityBookingMatch | undefined {
  const trimmed = message.trim();
  const lower = trimmed.toLowerCase();

  const looksLikeBookingRequest = BOOKING_PHRASING_PATTERNS.some((pattern) => pattern.test(trimmed));
  if (!looksLikeBookingRequest) return undefined;

  const { amenities, messageTemplate, deepLink } = loadAmenityBookingConfig();
  const amenity = amenities.find((candidate) => lower.includes(candidate.toLowerCase()));
  if (!amenity) return undefined;

  return {
    amenity,
    message: messageTemplate.replaceAll('{amenity}', amenity),
    deepLink,
  };
}
