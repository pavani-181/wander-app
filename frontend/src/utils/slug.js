import { placeDetails } from "../data/places";

/**
 * Convert a place name to a URL slug.
 * "Ajanta Caves" → "ajanta-caves"
 */
export const toSlug = (name) =>
  name.toLowerCase().replace(/\s+/g, "-");

/**
 * Reverse-map a slug back to the canonical place name key used in placeDetails.
 * "ajanta-caves" → "Ajanta Caves"
 */
export const fromSlug = (slug) =>
  Object.keys(placeDetails).find((name) => toSlug(name) === slug) ?? null;
