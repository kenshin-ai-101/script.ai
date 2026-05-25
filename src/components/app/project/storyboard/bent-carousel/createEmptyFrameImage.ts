/** Matches production shot-studio empty-frame placeholder (800×450 canvas). */
export function createEmptyFrameImage(label: string): string {
  const canvas = document.createElement("canvas");
  canvas.width = 800;
  canvas.height = 450;
  const ctx = canvas.getContext("2d");
  if (!ctx) return "";

  const gradient = ctx.createLinearGradient(0, 0, 800, 450);
  gradient.addColorStop(0, "#2b2d30");
  gradient.addColorStop(1, "#1a1c1f");
  ctx.fillStyle = gradient;
  ctx.fillRect(0, 0, 800, 450);

  ctx.strokeStyle = "rgba(255, 255, 255, 0.18)";
  ctx.lineWidth = 3;
  ctx.setLineDash([12, 10]);
  ctx.strokeRect(24, 24, 752, 402);
  ctx.setLineDash([]);

  ctx.fillStyle = "rgba(255, 255, 255, 0.85)";
  ctx.font = "bold 96px Inter, sans-serif";
  ctx.textAlign = "center";
  ctx.textBaseline = "middle";
  ctx.fillText(label || "—", 400, 200);

  ctx.fillStyle = "rgba(255, 255, 255, 0.45)";
  ctx.font = "400 22px Inter, sans-serif";
  ctx.fillText("Empty Frame", 400, 290);

  return canvas.toDataURL("image/png");
}
