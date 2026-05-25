import {
  Mesh,
  Plane,
  Program,
  Renderer,
  Texture,
  Transform,
  type OGLRenderingContext,
} from "ogl";
import { createLabelGeometry, createTextTexture } from "./createTextTexture";
import { LABEL_FRAGMENT, LABEL_VERTEX, MEDIA_FRAGMENT, MEDIA_VERTEX } from "./shaders";

type ScreenSize = { width: number; height: number };
type ViewportSize = { width: number; height: number };

type ScrollState = {
  current: number;
  last: number;
};

export type BentMediaPlaneOptions = {
  geometry: Plane;
  gl: OGLRenderingContext;
  image: string;
  index: number;
  length: number;
  renderer: Renderer;
  scene: Transform;
  screen: ScreenSize;
  text: string;
  viewport: ViewportSize;
  bend: number;
  textColor: string;
  borderRadius?: number;
  font?: string;
};

export class BentMediaPlane {
  geometry: Plane;
  gl: OGLRenderingContext;
  image: string;
  index: number;
  length: number;
  renderer: Renderer;
  scene: Transform;
  screen: ScreenSize;
  text: string;
  viewport: ViewportSize;
  bend: number;
  textColor: string;
  borderRadius: number;
  font: string;
  speed = 0;

  program!: Program;
  texture!: Texture;
  plane!: Mesh;
  title!: Mesh;

  scale = 1;
  padding = 2;
  width = 0;
  widthTotal = 0;
  x = 0;

  constructor({
    geometry,
    gl,
    image,
    index,
    length,
    renderer,
    scene,
    screen,
    text,
    viewport,
    bend,
    textColor,
    borderRadius = 0,
    font = "30px sans-serif",
  }: BentMediaPlaneOptions) {
    this.geometry = geometry;
    this.gl = gl;
    this.image = image;
    this.index = index;
    this.length = length;
    this.renderer = renderer;
    this.scene = scene;
    this.screen = screen;
    this.text = text;
    this.viewport = viewport;
    this.bend = bend;
    this.textColor = textColor;
    this.borderRadius = borderRadius;
    this.font = font;

    this.createShader();
    this.createMesh();
    this.createTitle();
    this.onResize();
  }

  private createShader() {
    const texture = new Texture(this.gl, { generateMipmaps: true });
    this.program = new Program(this.gl, {
      depthTest: false,
      depthWrite: false,
      vertex: MEDIA_VERTEX,
      fragment: MEDIA_FRAGMENT,
      uniforms: {
        tMap: { value: texture },
        uPlaneSizes: { value: [0, 0] },
        uImageSizes: { value: [0, 0] },
        uSpeed: { value: 0 },
        uTime: { value: 100 * Math.random() },
        uBorderRadius: { value: this.borderRadius },
        uShimmer: { value: 0 },
      },
      transparent: true,
    });
    this.texture = texture;
    this.loadImage();
  }

  private loadImage() {
    if (!this.image || !this.texture) return;
    const img = new Image();
    img.crossOrigin = "anonymous";
    img.src = this.image;
    img.onload = () => {
      this.texture.image = img;
      this.texture.needsUpdate = true;
      if (this.program.uniforms.uImageSizes) {
        this.program.uniforms.uImageSizes.value = [
          img.naturalWidth,
          img.naturalHeight,
        ];
      }
    };
  }

  setImage(image: string) {
    if (this.image === image) return;
    this.image = image;
    this.loadImage();
  }

  setShimmer(active: boolean) {
    if (this.program.uniforms.uShimmer) {
      this.program.uniforms.uShimmer.value = active ? 1 : 0;
    }
  }

  private createMesh() {
    this.plane = new Mesh(this.gl, {
      geometry: this.geometry,
      program: this.program,
    });
    this.plane.setParent(this.scene);
  }

  private createTitle() {
    const { texture, width, height } = createTextTexture(
      this.gl,
      this.text,
      this.font,
      this.textColor,
    );
    const geometry = createLabelGeometry(this.gl);
    const program = new Program(this.gl, {
      vertex: LABEL_VERTEX,
      fragment: LABEL_FRAGMENT,
      uniforms: { tMap: { value: texture } },
      transparent: true,
    });
    this.title = new Mesh(this.gl, { geometry, program });
    const aspect = width / height;
    const labelHeight = 0.12 * this.plane.scale.y;
    const labelWidth = labelHeight * aspect;
    this.title.scale.set(labelWidth, labelHeight, 1);
    this.title.position.y = this.plane.scale.y * -0.5 - labelHeight * 0.5 - 0.05;
    this.title.setParent(this.plane);
  }

  update(scroll: ScrollState) {
    this.plane.position.x = this.x - scroll.current;
    const offsetX = this.plane.position.x;
    const halfViewport = this.viewport.width / 2;

    if (this.bend === 0) {
      this.plane.position.y = 0;
      this.plane.rotation.z = 0;
    } else {
      const radius = Math.abs(this.bend);
      const circleCenter =
        (halfViewport * halfViewport + radius * radius) / (2 * radius);
      const clamped = Math.min(Math.abs(offsetX), halfViewport);
      const arcOffset = circleCenter - Math.sqrt(circleCenter ** 2 - clamped ** 2);

      if (this.bend > 0) {
        this.plane.position.y = -arcOffset;
        this.plane.rotation.z = -Math.sign(offsetX) * Math.asin(clamped / circleCenter);
      } else {
        this.plane.position.y = arcOffset;
        this.plane.rotation.z = Math.sign(offsetX) * Math.asin(clamped / circleCenter);
      }
    }

    this.speed = scroll.current - scroll.last;
    this.program.uniforms.uTime.value += 0.04;
    this.program.uniforms.uSpeed.value = this.speed;
  }

  onResize({
    screen,
    viewport,
  }: { screen?: ScreenSize; viewport?: ViewportSize } = {}) {
    if (screen) this.screen = screen;
    if (viewport) this.viewport = viewport;

    this.scale = this.screen.height / 1500;
    this.plane.scale.y =
      (this.viewport.height * (720 * this.scale)) / this.screen.height;
    this.plane.scale.x =
      (this.viewport.width * (1280 * this.scale)) / this.screen.width;
    this.program.uniforms.uPlaneSizes.value = [
      this.plane.scale.x,
      this.plane.scale.y,
    ];

    this.padding = 2;
    this.width = this.plane.scale.x + this.padding;
    this.widthTotal = this.width * this.length;
    this.x = this.width * this.index;
  }
}
