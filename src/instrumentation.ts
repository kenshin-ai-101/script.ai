export async function register() {
  if (process.env.NEXT_RUNTIME !== "nodejs") {
    return;
  }

  const { ensureWebCrypto } = await import("@/lib/ensure-web-crypto-node");
  ensureWebCrypto();
}
