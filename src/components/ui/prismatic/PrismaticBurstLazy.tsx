"use client";

import dynamic from "next/dynamic";

export const PrismaticBurst = dynamic(
  () =>
    import("./PrismaticBurst").then((mod) => ({
      default: mod.PrismaticBurst,
    })),
  { ssr: false, loading: () => null },
);
