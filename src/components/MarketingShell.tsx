"use client";

import { Header } from "@/components/Header";
import { Footer } from "@/components/Footer";
import { PageWaves } from "@/components/waves/PageWaves";

export function MarketingShell({
  children,
  webgl = false,
}: {
  children: React.ReactNode;
  webgl?: boolean;
}) {
  return (
    <>
      {webgl && <PageWaves />}
      <div className={webgl ? "relative z-10" : ""}>
        <Header />
        <main>{children}</main>
        <Footer />
      </div>
    </>
  );
}
