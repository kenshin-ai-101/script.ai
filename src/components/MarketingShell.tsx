"use client";

import { Header } from "@/components/Header";
import { Footer } from "@/components/Footer";
import { PageWaves } from "@/components/waves/PageWaves";

export function MarketingShell({
  children,
  waves = false,
}: {
  children: React.ReactNode;
  waves?: boolean;
}) {
  return (
    <>
      {waves && <PageWaves />}
      <div className={waves ? "relative z-10" : ""}>
        <Header />
        <main>{children}</main>
        <Footer />
      </div>
    </>
  );
}
