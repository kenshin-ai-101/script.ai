"use client";

import { useEffect, useMemo, useRef } from "react";
import type { LoroShot } from "@/lib/laper-loro";
import {
  BentMediaCarousel,
  type BentCarouselItem,
} from "@/components/app/project/storyboard/bent-carousel/BentMediaCarousel";
import { createEmptyFrameImage } from "@/components/app/project/storyboard/bent-carousel/createEmptyFrameImage";

export type ShotPreviewItem = {
  shot: LoroShot;
  index: number;
  label: string;
};

type ShotPreviewCarouselProps = {
  items: ShotPreviewItem[];
  activeIndex: number;
  loadingIndices?: number[];
  onIndexChange: (index: number) => void;
  bend?: number;
  borderRadius?: number;
  textColor?: string;
  font?: string;
  scrollSpeed?: number;
  scrollEase?: number;
  className?: string;
};

function toCarouselItems(items: ShotPreviewItem[]): BentCarouselItem[] {
  return items.map((item) => {
    const image = item.shot.storyboardImage?.trim();
    return {
      image: image || createEmptyFrameImage(item.label),
      text: item.label,
    };
  });
}

/** Production-aligned bent WebGL carousel for the shot studio. */
export function ShotPreviewCarousel({
  items,
  activeIndex,
  loadingIndices,
  onIndexChange,
  bend = 3,
  borderRadius = 0.08,
  textColor = "#ffffff",
  font = "bold 26px Inter, sans-serif",
  scrollSpeed = 2,
  scrollEase = 0.05,
  className = "",
}: ShotPreviewCarouselProps) {
  const containerRef = useRef<HTMLDivElement>(null);
  const carouselRef = useRef<BentMediaCarousel | null>(null);
  const onIndexChangeRef = useRef(onIndexChange);

  const itemSignature = useMemo(
    () => items.map((item) => `${item.shot.id}:${item.label}`).join("\u00a7"),
    [items],
  );

  const carouselItems = useMemo(() => toCarouselItems(items), [items]);
  const carouselItemsRef = useRef(carouselItems);
  carouselItemsRef.current = carouselItems;

  const loadingKey = useMemo(
    () =>
      Array.isArray(loadingIndices)
        ? loadingIndices.slice().sort((a, b) => a - b).join(",")
        : "",
    [loadingIndices],
  );

  useEffect(() => {
    onIndexChangeRef.current = onIndexChange;
  }, [onIndexChange]);

  // Keep WebGL instance stable across activeIndex changes (production behavior).
  useEffect(() => {
    const container = containerRef.current;
    if (!container || items.length === 0) return;

    const carousel = new BentMediaCarousel(container, {
      items: carouselItemsRef.current,
      bend,
      textColor,
      borderRadius,
      font,
      scrollSpeed,
      scrollEase,
      onIndexChange: (index) => onIndexChangeRef.current(index),
    });

    carouselRef.current = carousel;
    carousel.setActiveIndex(activeIndex);
    carousel.scroll.current = carousel.scroll.target;
    carousel.scroll.last = carousel.scroll.target;

    const resizeObserver = new ResizeObserver(() => {
      carousel.onResize();
    });
    resizeObserver.observe(container);
    requestAnimationFrame(() => carousel.onResize());

    return () => {
      resizeObserver.disconnect();
      carousel.destroy();
      carouselRef.current = null;
    };
  }, [
    itemSignature,
    bend,
    textColor,
    borderRadius,
    font,
    scrollSpeed,
    scrollEase,
    items.length,
    // eslint-disable-next-line react-hooks/exhaustive-deps -- activeIndex via setActiveIndex; images via updateItemImages
  ]);

  useEffect(() => {
    carouselRef.current?.updateItemImages(carouselItems);
  }, [carouselItems]);

  useEffect(() => {
    carouselRef.current?.setActiveIndex(activeIndex);
  }, [activeIndex]);

  useEffect(() => {
    const indices = loadingKey
      ? loadingKey.split(",").map((value) => Number(value))
      : [];
    carouselRef.current?.setLoadingIndices(indices);
  }, [loadingKey, itemSignature]);

  if (items.length === 0) {
    return (
      <div className="flex h-full w-full items-center justify-center text-sm text-white/60">
        —
      </div>
    );
  }

  return (
    <div
      ref={containerRef}
      className={`h-full w-full cursor-grab overflow-hidden active:cursor-grabbing ${className}`}
    />
  );
};
