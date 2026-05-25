import type { CanvasPath } from "react-sketch-canvas";

import { createEmptyFrameImage } from "@/components/app/project/storyboard/bent-carousel/createEmptyFrameImage";
import type { LoroShot } from "@/lib/laper-loro";

export function parseSketchPaths(json?: string): CanvasPath[] {
  if (!json?.trim()) return [];
  try {
    const parsed = JSON.parse(json) as unknown;
    return Array.isArray(parsed) ? (parsed as CanvasPath[]) : [];
  } catch {
    return [];
  }
}

/** Render stored sketch paths to a PNG data URL for table/card previews. */
export function renderSketchPreviewDataUrl(
  paths: CanvasPath[],
  width = 320,
  height = 180,
  background = "#fcfdfc",
): string {
  if (typeof document === "undefined" || paths.length === 0) return "";

  const canvas = document.createElement("canvas");
  canvas.width = width;
  canvas.height = height;
  const ctx = canvas.getContext("2d");
  if (!ctx) return "";

  ctx.fillStyle = background;
  ctx.fillRect(0, 0, width, height);

  let minX = Infinity;
  let minY = Infinity;
  let maxX = -Infinity;
  let maxY = -Infinity;

  for (const path of paths) {
    if (!path.drawMode) continue;
    for (const point of path.paths) {
      minX = Math.min(minX, point.x);
      minY = Math.min(minY, point.y);
      maxX = Math.max(maxX, point.x);
      maxY = Math.max(maxY, point.y);
    }
  }

  if (!Number.isFinite(minX)) return "";

  const padding = 18;
  const boundsWidth = Math.max(maxX - minX, 1);
  const boundsHeight = Math.max(maxY - minY, 1);
  const scale = Math.min(
    (width - padding * 2) / boundsWidth,
    (height - padding * 2) / boundsHeight,
  );

  ctx.save();
  ctx.translate(padding, padding);
  ctx.scale(scale, scale);
  ctx.translate(-minX, -minY);

  for (const path of paths) {
    if (!path.drawMode) continue;
    const points = path.paths;
    if (points.length < 2) continue;

    ctx.beginPath();
    ctx.strokeStyle = path.strokeColor || "#111827";
    ctx.lineWidth = Math.max(path.strokeWidth / scale, 1);
    ctx.lineCap = "round";
    ctx.lineJoin = "round";
    ctx.moveTo(points[0]!.x, points[0]!.y);
    for (let index = 1; index < points.length; index += 1) {
      const point = points[index]!;
      ctx.lineTo(point.x, point.y);
    }
    ctx.stroke();
  }

  ctx.restore();
  return canvas.toDataURL("image/png");
}

/** Storyboard frame source: generated image → sketch → studio empty frame. */
export function resolveShotFrameSrc(shot: LoroShot, shotLabel: string): string {
  const image = shot.storyboardImage?.trim();
  if (image) return image;

  if (typeof document === "undefined") return "";

  const sketch = renderSketchPreviewDataUrl(parseSketchPaths(shot.sketchPathsJson));
  if (sketch) return sketch;

  return createEmptyFrameImage(shotLabel);
}
