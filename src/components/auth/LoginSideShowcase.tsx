"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import { useDictionary } from "@/i18n/dictionary-context";
import { LOGIN_SIDE_VIDEO, pickLoginScript } from "@/lib/login-scripts";
import { LoginScriptCarousel } from "@/components/auth/LoginScriptCarousel";

export function LoginSideShowcase() {
  const { locale } = useDictionary();
  const videoRef = useRef<HTMLVideoElement>(null);
  const [showCarousel, setShowCarousel] = useState(false);
  const [carouselFading, setCarouselFading] = useState(false);
  const [script, setScript] = useState(() => pickLoginScript(locale));

  const replayVideo = useCallback(() => {
    const video = videoRef.current;
    if (!video) return;
    video.currentTime = 0;
    void video.play().catch(() => undefined);
  }, []);

  useEffect(() => {
    setScript(pickLoginScript(locale));
    setShowCarousel(false);
    setCarouselFading(false);
    replayVideo();
  }, [locale, replayVideo]);

  useEffect(() => {
    const video = videoRef.current;
    if (!video) return;

    const onEnded = () => {
      setCarouselFading(true);
      window.setTimeout(() => {
        setScript(pickLoginScript(locale));
        setShowCarousel(true);
        setCarouselFading(false);
      }, 500);
    };

    video.addEventListener("ended", onEnded);
    return () => video.removeEventListener("ended", onEnded);
  }, [locale]);

  const handleCarouselComplete = useCallback(() => {
    setCarouselFading(true);
    window.setTimeout(() => {
      setShowCarousel(false);
      setCarouselFading(false);
      replayVideo();
    }, 500);
  }, [replayVideo]);

  const videoVisible = !showCarousel || carouselFading;
  const carouselVisible = showCarousel && !carouselFading;

  return (
    <div
      className="relative overflow-hidden rounded-2xl shadow-md"
      style={{
        width: "clamp(20rem, 35.8125rem, 35.8125rem)",
        aspectRatio: "9 / 16",
        maxHeight: "calc(100vh - 10rem)",
        boxShadow: "0px 4px 20px 0px rgba(0, 0, 0, 0.04)",
      }}
    >
      <div
        className={`absolute inset-0 transition-opacity duration-500 ${
          videoVisible ? "opacity-100" : "opacity-0"
        }`}
      >
        <video
          ref={videoRef}
          className="h-full w-full object-cover"
          autoPlay
          muted
          playsInline
          preload="auto"
        >
          <source src={LOGIN_SIDE_VIDEO} type="video/mp4" />
        </video>
      </div>
      <div
        className={`absolute inset-0 transition-opacity duration-500 ${
          carouselVisible ? "opacity-100" : "opacity-0"
        }`}
      >
        {showCarousel && (
          <LoginScriptCarousel script={script} onComplete={handleCarouselComplete} />
        )}
      </div>
    </div>
  );
}
