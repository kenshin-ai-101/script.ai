export async function register() {
  // Only skip Edge; at startup NEXT_RUNTIME is often unset on Node workers.
  if (process.env.NEXT_RUNTIME === "edge") {
    return;
  }

  const { ensureWebCrypto } = await import("@/lib/ensure-web-crypto-node");
  ensureWebCrypto();
}
