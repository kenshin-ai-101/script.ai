"use client";

import { Header } from "@/components/Header";
import { Footer } from "@/components/Footer";
import { WebGLBackground } from "@/components/webgl/WebGLBackground";

export function MarketingShell({
  children,
  webgl = false,
}: {
  children: React.ReactNode;
  webgl?: boolean;
}) {
  return (
    <>
      {webgl && <WebGLBackground />}
      <div className={webgl ? "relative z-10" : ""}>
        <Header />
        <main>{children}</main>
        <Footer />
      </div>
    </>
  );
}
