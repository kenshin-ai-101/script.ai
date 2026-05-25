import { Plane, Texture, type Geometry, type OGLRenderingContext } from "ogl";

function parseFontSize(font: string): number {
  const match = font.match(/(\d+)px/);
  return match ? Number.parseInt(match[1]!, 10) : 30;
}

export function createTextTexture(
  gl: OGLRenderingContext,
  text: string,
  font = "bold 30px monospace",
  color = "black",
): { texture: Texture; width: number; height: number } {
  const canvas = document.createElement("canvas");
  const ctx = canvas.getContext("2d");
  if (!ctx) throw new Error("Could not get 2d context");

  ctx.font = font;
  const metrics = ctx.measureText(text);
  const width = Math.ceil(metrics.width);
  const fontSize = parseFontSize(font);
  const height = Math.ceil(fontSize * 1.2);

  canvas.width = width + 20;
  canvas.height = height + 20;
  ctx.font = font;
  ctx.fillStyle = color;
  ctx.textBaseline = "middle";
  ctx.textAlign = "center";
  ctx.clearRect(0, 0, canvas.width, canvas.height);
  ctx.fillText(text, canvas.width / 2, canvas.height / 2);

  const texture = new Texture(gl, { generateMipmaps: false });
  texture.image = canvas;
  return { texture, width: canvas.width, height: canvas.height };
}

/** Unit quad with position + uv for LABEL_VERTEX. */
export function createLabelGeometry(gl: OGLRenderingContext): Geometry {
  return new Plane(gl, {
    width: 1,
    height: 1,
    widthSegments: 1,
    heightSegments: 1,
  });
}
