import type { NextConfig } from "next";

import { ensureWebCrypto } from "./src/lib/ensure-web-crypto-node";

// Dev/Turbopack can spin workers before instrumentation loads — polyfill at config eval.
ensureWebCrypto();

const nextConfig: NextConfig = {
  transpilePackages: [
    "@laper/agent",
    "@laper/loro",
    "@laper/shared",
    "@laper/api-client",
    "@laper/lorosync",
    "@laper/backend-api",
  ],
  images: {
    remotePatterns: [
      { protocol: "https", hostname: "imagedelivery.net" },
      { protocol: "https", hostname: "laper.ai" },
      { protocol: "https", hostname: "r2.laper.ai" },
      { protocol: "https", hostname: "pbs.twimg.com" },
      { protocol: "https", hostname: "picsum.photos" },
    ],
  },
};

export default nextConfig;
