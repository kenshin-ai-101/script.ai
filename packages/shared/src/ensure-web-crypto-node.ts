import { webcrypto } from "node:crypto";

/**
 * Node-only: Next.js 16 RSC cache-busting calls `crypto.subtle.digest`.
 * Some dev workers expose `crypto` without `subtle` — install Node webcrypto.
 *
 * Import only from Node contexts (instrumentation, next.config, server routes).
 */
export function ensureWebCrypto(): void {
  if (typeof globalThis.crypto?.subtle?.digest === "function") {
    return;
  }

  if (
    globalThis.crypto &&
    typeof globalThis.crypto === "object" &&
    typeof globalThis.crypto.getRandomValues === "function"
  ) {
    try {
      Object.defineProperty(globalThis.crypto, "subtle", {
        value: webcrypto.subtle,
        configurable: true,
        writable: true,
      });
      if (typeof globalThis.crypto.subtle?.digest === "function") {
        return;
      }
    } catch {
      // fall through to full replacement
    }
  }

  Object.defineProperty(globalThis, "crypto", {
    value: webcrypto,
    configurable: true,
    writable: true,
  });
}
