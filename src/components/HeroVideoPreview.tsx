"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import { ASSETS } from "@/lib/constants";

const HERO_SLIDES = [...ASSETS.heroSlides];
const CAROUSEL_MS = 3600;

/**
 * laper.ai `VideoPreview` — watercolor video, then blurred bg + UI screenshot carousel.
 */
export function HeroVideoPreview() {
  const videoRef = useRef<HTMLVideoElement>(null);
  const [showSlides, setShowSlides] = useState(false);
  const [slideIndex, setSlideIndex] = useState(0);
  const [slidesReady, setSlidesReady] = useState(false);

  const preloadSlides = useCallback(async () => {
    if (slidesReady) return;
    await Promise.all(
      HERO_SLIDES.map(
        (src) =>
          new Promise<void>((resolve) => {
            const img = new Image();
            img.onload = () => resolve();
            img.onerror = () => resolve();
            img.src = src;
          }),
      ),
    );
    setSlidesReady(true);
  }, [slidesReady]);

  useEffect(() => {
    const video = videoRef.current;
    if (!video) return;

    const onEnded = async () => {
      await preloadSlides();
      setShowSlides(true);
    };

    video.addEventListener("ended", onEnded);
    return () => video.removeEventListener("ended", onEnded);
  }, [preloadSlides]);

  useEffect(() => {
    if (!showSlides) return;
    const id = window.setInterval(() => {
      setSlideIndex((i) => i + 1);
    }, CAROUSEL_MS);
    return () => window.clearInterval(id);
  }, [showSlides]);

  useEffect(() => {
    const video = videoRef.current;
    if (!video) return;

    const observer = new IntersectionObserver(
      (entries) => {
        entries.forEach((entry) => {
          if (!entry.isIntersecting) return;
          setShowSlides(false);
          setSlideIndex(0);
          video.currentTime = 0;
          void video.play().catch(() => undefined);
        });
      },
      { threshold: 0.5 },
    );

    observer.observe(video);
    return () => observer.disconnect();
  }, []);

  const slides = showSlides ? HERO_SLIDES : [];

  return (
    <div className="aspect-video isolate w-full overflow-hidden rounded-lg md:rounded-xl">
      <div className="relative h-full w-full transform-gpu bg-muted">
        <video
          ref={videoRef}
          src={ASSETS.heroVideo}
          poster={ASSETS.heroPoster}
          className="absolute inset-0 h-full w-full object-cover transition-[filter] duration-1000 ease-in-out"
          style={{
            filter: showSlides
              ? "blur(12px) brightness(0.8)"
              : "blur(0px) brightness(1)",
          }}
          autoPlay
          muted
          playsInline
          preload="metadata"
        />

        {showSlides
          ? [0, 1, 2].map((slot) => {
              const position = (slot - (slideIndex % 3) + 3) % 3;
              const offset =
                position === 0 ? 0 : position === 1 ? 1 : -1;
              const imageIndex =
                (slideIndex + offset + 100 * slides.length) % slides.length;
              const src = slides[imageIndex]!;
              const isEntrance = slideIndex === 0 && position === 0;

              let transform: string;
              let opacity: number;
              let filter: string;
              let zIndex: number;

              if (position === 0) {
                transform = "translate(-50%, -50%) scale(1)";
                opacity = 1;
                filter = "blur(0px)";
                zIndex = 3;
              } else if (position === 2) {
                transform = "translate(-150%, -50%) scale(0.85)";
                opacity = 0.5;
                filter = "blur(8px)";
                zIndex = 1;
              } else {
                transform = "translate(50%, -50%) scale(0.85)";
                opacity = 0.5;
                filter = "blur(12px)";
                zIndex = 2;
              }

              return (
                <img
                  key={slot}
                  src={src}
                  alt=""
                  className="absolute top-1/2 left-1/2 max-h-[89%] max-w-[89%] rounded-lg border border-border/60"
                  style={{
                    transition:
                      "transform 1600ms ease-in-out, opacity 1600ms ease-in-out, filter 1600ms ease-in-out",
                    willChange: "transform, opacity, filter",
                    boxShadow: "var(--shadow-lg)",
                    opacity,
                    filter,
                    transform,
                    zIndex,
                    ...(isEntrance
                      ? {
                          animation: "hero-entrance 1.6s ease-out forwards",
                        }
                      : {}),
                  }}
                />
              );
            })
          : null}
      </div>
    </div>
  );
}
