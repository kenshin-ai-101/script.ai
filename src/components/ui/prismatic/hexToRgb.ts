import * as THREE from "three";

export function hexToRgb01(hex: string): [number, number, number] {
  let raw = hex.trim();
  if (raw.startsWith("#")) raw = raw.slice(1);
  if (raw.length === 3) {
    raw = raw[0] + raw[0] + raw[1] + raw[1] + raw[2] + raw[2];
  }
  const value = parseInt(raw, 16);
  if (Number.isNaN(value) || (raw.length !== 6 && raw.length !== 8)) {
    return [1, 1, 1];
  }
  return [(value >> 16) & 255, (value >> 8) & 255, value & 255].map(
    (c) => c / 255,
  ) as [number, number, number];
}

export function createGradientTexture(colors: string[]): THREE.DataTexture {
  const slice = colors.slice(0, 64);
  const width = Math.max(slice.length, 1);
  const data = new Uint8Array(width * 4);

  if (slice.length === 0) {
    data[0] = 255;
    data[1] = 255;
    data[2] = 255;
    data[3] = 255;
  } else {
    for (let i = 0; i < slice.length; i++) {
      const [r, g, b] = hexToRgb01(slice[i]!);
      data[i * 4 + 0] = Math.round(r * 255);
      data[i * 4 + 1] = Math.round(g * 255);
      data[i * 4 + 2] = Math.round(b * 255);
      data[i * 4 + 3] = 255;
    }
  }

  const texture = new THREE.DataTexture(data, width, 1, THREE.RGBAFormat);
  texture.minFilter = THREE.LinearFilter;
  texture.magFilter = THREE.LinearFilter;
  texture.wrapS = THREE.ClampToEdgeWrapping;
  texture.wrapT = THREE.ClampToEdgeWrapping;
  texture.needsUpdate = true;
  return texture;
}
