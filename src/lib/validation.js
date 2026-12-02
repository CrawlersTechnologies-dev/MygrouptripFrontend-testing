/**
 * Canonical Trip Name validation and sanitization utility for MyGroupTrip.
 * Rules:
 * - Required
 * - Trims leading/trailing whitespace
 * - Collapses repeated internal whitespace to a single space
 * - Minimum 3 characters
 * - Maximum 50 characters
 * - Must contain at least one letter or number (supports Unicode characters)
 * - Rejects names containing only spaces/special characters
 */

export const MIN_TRIP_NAME_LENGTH = 3;
export const MAX_TRIP_NAME_LENGTH = 50;
export const MAX_NAME_LEN = 50;
export const MAX_DESC_LEN = 500;
export const MAX_AGENCY_DESC_LEN = 1000;

export function cleanTripName(name) {
  if (typeof name !== "string") return "";
  return name.trim().replace(/\s+/g, " ");
}

/**
 * @param {unknown} name
 * @param {{ minLength?: number, maxLength?: number }} [options]
 * @returns {{ isValid: boolean, error: string | null, cleaned: string }}
 */
export function validateTripName(name, options = {}) {
  const minLength = options.minLength ?? MIN_TRIP_NAME_LENGTH;
  const maxLength = options.maxLength ?? MAX_TRIP_NAME_LENGTH;
  const cleaned = cleanTripName(name);

  if (!cleaned) {
    return {
      isValid: false,
      error: "Trip name is required.",
      cleaned: "",
    };
  }

  // Must contain at least one letter or number across any Unicode language/script
  const hasAlphanumeric = /[\p{L}\p{N}]/u.test(cleaned);
  if (!hasAlphanumeric) {
    return {
      isValid: false,
      error: "Please enter a valid trip name.",
      cleaned,
    };
  }

  if (cleaned.length < minLength) {
    return {
      isValid: false,
      error: `Trip name must be at least ${minLength} characters.`,
      cleaned,
    };
  }

  if (cleaned.length > maxLength) {
    return {
      isValid: false,
      error: `Trip name must be ${maxLength} characters or less.`,
      cleaned,
    };
  }

  return {
    isValid: true,
    error: null,
    cleaned,
  };
}
