"use client";

import { useEffect, useState } from "react";
import { motion } from "framer-motion";
import { Button } from "@/components/ui/Button";
import { useDictionary } from "@/i18n/dictionary-context";
import { useGoogleSignIn } from "@/hooks/useGoogleSignIn";
import { MarketingContainer } from "@/components/layout/MarketingContainer";

const GLOW_COLORS = [
  "rgba(255, 107, 107, 0.8)",
  "rgba(255, 179, 71, 0.7)",
  "rgba(253, 253, 150, 0.6)",
  "rgba(119, 221, 119, 0.6)",
  "rgba(59, 130, 246, 0.7)",
  "rgba(139, 92, 246, 0.8)",
] as const;

/** Stable px strings so SSR and client hydration match (avoids float drift in transforms). */
function motionPx(value: number) {
  return `${Math.round(value)}px`;
}

const GLOW_ORBS = GLOW_COLORS.map((color, index) => {
  const angle = (index / GLOW_COLORS.length) * Math.PI * 2;
  const phase = index * 47;
  const restX = motionPx(300 * Math.cos(angle));
  const restY = motionPx(90 * Math.sin(angle));

  return {
    color,
    rest: { x: restX, y: restY },
    hover: {
      x: [
        restX,
        motionPx(320 * Math.cos(angle + 0.01 * phase)),
        motionPx(280 * Math.cos(angle + 0.02 * phase)),
        motionPx(310 * Math.cos(angle + 0.015 * phase)),
        restX,
      ],
      y: [
        restY,
        motionPx(100 * Math.sin(angle + 0.01 * phase)),
        motionPx(80 * Math.sin(angle + 0.02 * phase)),
        motionPx(95 * Math.sin(angle + 0.015 * phase)),
        restY,
      ],
    },
  };
});

export function TryLaperCta() {
  const { dict, locale } = useDictionary();
  const startGoogleSignIn = useGoogleSignIn();
  const [hovered, setHovered] = useState(false);
  const [glowReady, setGlowReady] = useState(false);

  useEffect(() => {
    setGlowReady(true);
  }, []);

  return (
    <section className="relative pb-20 md:pb-32">
      <MarketingContainer className="relative z-10">
        <motion.div
          initial={{ opacity: 0, y: 30 }}
          whileInView={{ opacity: 1, y: 0 }}
          viewport={{ once: true }}
          transition={{ duration: 0.5 }}
          className="relative mx-auto max-w-7xl px-0"
        >
          <h2 className="mb-8 text-center text-2xl font-medium leading-none tracking-[-0.02em] text-foreground md:mb-12 md:text-display-xl">
            {dict.cta.title}
          </h2>

          <motion.div
            className="relative mb-16 flex justify-center"
            onHoverStart={() => setHovered(true)}
            onHoverEnd={() => setHovered(false)}
          >
            <motion.div
              whileHover={{ scale: 1.05 }}
              whileTap={{ scale: 0.95 }}
              transition={{ type: "spring", stiffness: 400, damping: 17 }}
              className="relative"
            >
              {hovered && (
                <motion.div
                  className="absolute inset-0 rounded-full"
                  initial={{ opacity: 0 }}
                  animate={{ opacity: 1 }}
                  style={{
                    background: `conic-gradient(
                      from 0deg,
                      #ff6b6b 0deg,
                      #ffb347 60deg,
                      #fdfd96 120deg,
                      #77dd77 180deg,
                      #3b82f6 240deg,
                      #8b5cf6 300deg,
                      #ff6b6b 360deg
                    )`,
                    padding: "3px",
                    WebkitMask:
                      "linear-gradient(#fff 0 0) content-box, linear-gradient(#fff 0 0)",
                    WebkitMaskComposite: "xor",
                    mask: "linear-gradient(#fff 0 0) content-box, linear-gradient(#fff 0 0)",
                    maskComposite: "exclude",
                  }}
                />
              )}
              <Button
                variant="secondary"
                size="large"
                className="relative z-10 text-primary shadow-lg"
                onClick={() => startGoogleSignIn()}
              >
                {dict.nav.getStarted}
              </Button>
            </motion.div>
          </motion.div>
        </motion.div>
      </MarketingContainer>

      {glowReady ? (
        <motion.div
          className="pointer-events-none absolute bottom-0 left-1/2 h-[31.25rem] w-[62.5rem] -translate-x-1/2 overflow-visible"
          aria-hidden
          initial={false}
        >
          {GLOW_ORBS.map((orb, index) => (
            <motion.div
              key={orb.color}
              className="absolute"
              initial={{ opacity: 0.33, scale: 1, ...orb.rest }}
              animate={
                hovered
                  ? {
                      opacity: 1,
                      scale: [1, 1.1, 0.95, 1.05, 1],
                      x: orb.hover.x,
                      y: orb.hover.y,
                    }
                  : { opacity: 0.33, scale: 1, ...orb.rest }
              }
              transition={
                hovered
                  ? {
                      opacity: { duration: 0.4 },
                      scale: {
                        duration: 3 + index * 0.2,
                        repeat: Infinity,
                        ease: "easeInOut",
                      },
                      x: {
                        duration: 4 + index * 0.3,
                        repeat: Infinity,
                        ease: "easeInOut",
                      },
                      y: {
                        duration: 4 + index * 0.3,
                        repeat: Infinity,
                        ease: "easeInOut",
                      },
                    }
                  : { duration: 0.4 }
              }
              style={{
                left: "50%",
                top: "200px",
                width: "200px",
                height: "200px",
                backgroundColor: orb.color,
                filter: hovered
                  ? "blur(140px) brightness(1.2) saturate(1.3)"
                  : "blur(140px)",
              }}
            />
          ))}
          <motion.div
            className="absolute inset-0 blur-[3.75rem]"
            initial={{ opacity: 0.2 }}
            animate={{ opacity: hovered ? 0.1 : 0.2 }}
            transition={{ duration: 0.4 }}
            style={{
              backgroundImage: `radial-gradient(ellipse 50% 30% at center top,
              rgba(82, 108, 75, 0.5) 0%,
              rgba(116, 137, 110, 0.3) 50%,
              transparent 100%)`,
            }}
          />
        </motion.div>
      ) : (
        <motion.div
          className="pointer-events-none absolute bottom-0 left-1/2 h-[31.25rem] w-[62.5rem] -translate-x-1/2 overflow-visible"
          aria-hidden
        />
      )}
    </section>
  );
}
