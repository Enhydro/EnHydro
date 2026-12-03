import naclUtil from "tweetnacl-util";

/**
 * Stable module-format boundary for tweetnacl-util.
 *
 * The dependency publishes CommonJS only. A default import works from both the
 * ESM and CommonJS sync builds, while named imports fail in Node's ESM loader.
 * Keep this interop decision here so every sync codec uses the same adapter.
 */
export const {
  decodeBase64,
  decodeUTF8,
  encodeBase64,
  encodeUTF8,
} = naclUtil;
