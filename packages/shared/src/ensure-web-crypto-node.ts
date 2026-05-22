import { webcrypto } from "node:crypto";

/**
 * Node-only: Next.js 16 RSC cache-busting calls `crypto.subtle.digest`.
 * Some dev workers expose `crypto` without `subtle` — install Node webcrypto.
 *
 * Import only from Node contexts (instrumentation node runtime, next.config, server routes).
 */
export function ensureWebCrypto(): void {
  if (typeof globalThis.crypto?.subtle?.digest === "function") {
    return;
  }

  Object.defineProperty(globalThis, "crypto", {
    value: webcrypto,
    configurable: true,
    writable: true,
  });
}
