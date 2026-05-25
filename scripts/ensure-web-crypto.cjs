/**
 * Node preload: Turbopack/dev workers may run before instrumentation.ts.
 * Next.js 16 RSC cache-busting calls crypto.subtle.digest without a guard.
 */
const { webcrypto } = require("node:crypto");

function ensureWebCrypto() {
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

ensureWebCrypto();
