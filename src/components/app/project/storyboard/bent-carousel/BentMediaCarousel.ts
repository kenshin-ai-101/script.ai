import { Camera, Plane, Renderer, Transform, type OGLRenderingContext } from "ogl";
import { BentMediaPlane } from "./BentMediaPlane";

export type BentCarouselItem = {
  image: string;
  text: string;
};

export type BentMediaCarouselOptions = {
  items: BentCarouselItem[];
  bend?: number;
  textColor?: string;
  borderRadius?: number;
  font?: string;
  scrollSpeed?: number;
  scrollEase?: number;
  onIndexChange?: (index: number) => void;
};

type ScreenSize = { width: number; height: number };
type ViewportSize = { width: number; height: number };

function debounce<T extends (...args: never[]) => void>(fn: T, ms: number) {
  let timer: ReturnType<typeof setTimeout> | undefined;
  return (...args: Parameters<T>) => {
    clearTimeout(timer);
    timer = setTimeout(() => fn(...args), ms);
  };
}

export class BentMediaCarousel {
  container: HTMLElement;
  scrollSpeed: number;
  scroll = { ease: 0.05, current: 0, target: 0, last: 0 };
  onIndexChange?: (index: number) => void;
  realLength: number;
  lastReportedIndex = -1;
  onCheckDebounced: () => void;

  renderer!: Renderer;
  gl!: OGLRenderingContext;
  camera!: Camera;
  scene!: Transform;
  planeGeometry!: Plane;
  mediasImages: BentCarouselItem[] = [];
  medias: BentMediaPlane[] = [];
  screen!: ScreenSize;
  viewport!: ViewportSize;

  isDown = false;
  start = 0;
  scrollPosition = 0;
  raf = 0;

  boundOnResize!: () => void;
  boundOnWheel!: (event: WheelEvent) => void;
  boundOnTouchDown!: (event: MouseEvent | TouchEvent) => void;
  boundOnTouchMove!: (event: MouseEvent | TouchEvent) => void;
  boundOnTouchUp!: () => void;

  constructor(container: HTMLElement, options: BentMediaCarouselOptions) {
    const {
      items,
      bend = 3,
      textColor = "#ffffff",
      borderRadius = 0.05,
      font = "bold 30px Figtree",
      scrollSpeed = 2,
      scrollEase = 0.05,
      onIndexChange,
    } = options;

    this.container = container;
    this.scrollSpeed = scrollSpeed;
    this.scroll.ease = scrollEase;
    this.onIndexChange = onIndexChange;
    this.realLength = items.length;
    this.onCheckDebounced = debounce(this.onCheck.bind(this), 200);

    this.createRenderer();
    this.createCamera();
    this.createScene();
    this.onResize();
    this.createGeometry();
    this.createMedias(items, bend, textColor, borderRadius, font);
    this.update();
    this.addEventListeners();
  }

  private createRenderer() {
    this.renderer = new Renderer({
      alpha: true,
      antialias: true,
      dpr: Math.min(window.devicePixelRatio || 1, 2),
    });
    this.gl = this.renderer.gl;
    this.gl.clearColor(0, 0, 0, 0);
    const { canvas } = this.renderer.gl;
    canvas.style.display = "block";
    canvas.style.width = "100%";
    canvas.style.height = "100%";
    this.container.appendChild(canvas);
  }

  private createCamera() {
    this.camera = new Camera(this.gl);
    this.camera.fov = 45;
    this.camera.position.z = 20;
  }

  private createScene() {
    this.scene = new Transform();
  }

  private createGeometry() {
    this.planeGeometry = new Plane(this.gl, {
      heightSegments: 50,
      widthSegments: 100,
    });
  }

  private createMedias(
    items: BentCarouselItem[],
    bend: number,
    textColor: string,
    borderRadius: number,
    font: string,
  ) {
    this.mediasImages = items.slice();
    this.medias = this.mediasImages.map(
      (item, index) =>
        new BentMediaPlane({
          geometry: this.planeGeometry,
          gl: this.gl,
          image: item.image,
          index,
          length: this.mediasImages.length,
          renderer: this.renderer,
          scene: this.scene,
          screen: this.screen,
          text: item.text,
          viewport: this.viewport,
          bend,
          textColor,
          borderRadius,
          font,
        }),
    );
  }

  private clampScrollTarget() {
    if (!this.medias[0] || !this.realLength) return;
    const width = this.medias[0].width;
    const max = (this.realLength - 1) * width;
    if (this.scroll.target < 0) this.scroll.target = 0;
    else if (this.scroll.target > max) this.scroll.target = max;
  }

  private onTouchDown(event: MouseEvent | TouchEvent) {
    if (this.realLength <= 1) return;
    this.isDown = true;
    this.scrollPosition = this.scroll.current;
    this.start =
      "touches" in event ? event.touches[0]!.clientX : event.clientX;
  }

  private onTouchMove(event: MouseEvent | TouchEvent) {
    if (!this.isDown) return;
    const x = "touches" in event ? event.touches[0]!.clientX : event.clientX;
    const delta = (this.start - x) * (0.025 * this.scrollSpeed);
    this.scroll.target = this.scrollPosition + delta;
    this.clampScrollTarget();
  }

  private onTouchUp() {
    this.isDown = false;
    this.onCheck();
  }

  private onWheel(event: WheelEvent) {
    if (this.realLength <= 1) return;
    const delta = event.deltaY || (event as WheelEvent & { wheelDelta?: number }).wheelDelta || 0;
    this.scroll.target += 0.2 * (delta > 0 ? this.scrollSpeed : -this.scrollSpeed);
    this.clampScrollTarget();
    this.onCheckDebounced();
  }

  private onCheck() {
    if (!this.medias[0] || !this.realLength) return;
    const width = this.medias[0].width;
    let index = Math.round(this.scroll.target / width);
    if (index < 0) index = 0;
    if (index > this.realLength - 1) index = this.realLength - 1;
    this.scroll.target = index * width;
    this.reportIndex(index);
  }

  private reportIndex(index: number) {
    if (index === this.lastReportedIndex) return;
    this.lastReportedIndex = index;
    this.onIndexChange?.(index);
  }

  updateItemImages(items: BentCarouselItem[]) {
    if (!items) return;
    const count = Math.min(items.length, this.medias.length);
    for (let i = 0; i < count; i++) {
      this.medias[i]!.setImage(items[i]!.image);
    }
  }

  setLoadingIndices(indices: number[]) {
    const loading = new Set(indices);
    this.medias.forEach((media, index) => media.setShimmer(loading.has(index)));
  }

  setActiveIndex(index: number) {
    if (!this.medias[0] || !this.realLength) return;
    let next = index;
    if (next < 0) next = 0;
    if (next > this.realLength - 1) next = this.realLength - 1;
    const width = this.medias[0].width;
    const target = next * width;
    if (target === this.scroll.target && next === this.lastReportedIndex) {
      return;
    }
    this.scroll.target = target;
    this.lastReportedIndex = next;
  }

  onResize() {
    this.screen = {
      width: this.container.clientWidth,
      height: this.container.clientHeight,
    };
    this.renderer.setSize(this.screen.width, this.screen.height);
    this.camera.perspective({
      aspect: this.screen.width / this.screen.height,
    });

    const fovRad = (this.camera.fov * Math.PI) / 180;
    const height = 2 * Math.tan(fovRad / 2) * this.camera.position.z;
    const width = height * this.camera.aspect;
    this.viewport = { width, height };

    this.medias?.forEach((media) =>
      media.onResize({ screen: this.screen, viewport: this.viewport }),
    );
  }

  update = () => {
    if (!this.gl || !this.renderer) {
      this.raf = window.requestAnimationFrame(this.update);
      return;
    }

    this.scroll.current +=
      (this.scroll.target - this.scroll.current) * this.scroll.ease;

    this.medias?.forEach((media) => media.update(this.scroll));

    this.renderer.render({ scene: this.scene, camera: this.camera });
    this.scroll.last = this.scroll.current;
    this.raf = window.requestAnimationFrame(this.update);
  };

  private addEventListeners() {
    this.boundOnResize = this.onResize.bind(this);
    this.boundOnWheel = this.onWheel.bind(this);
    this.boundOnTouchDown = this.onTouchDown.bind(this);
    this.boundOnTouchMove = this.onTouchMove.bind(this);
    this.boundOnTouchUp = this.onTouchUp.bind(this);

    window.addEventListener("resize", this.boundOnResize);
    this.container.addEventListener("wheel", this.boundOnWheel, { passive: true });
    this.container.addEventListener("mousedown", this.boundOnTouchDown);
    window.addEventListener("mousemove", this.boundOnTouchMove);
    window.addEventListener("mouseup", this.boundOnTouchUp);
    this.container.addEventListener("touchstart", this.boundOnTouchDown);
    window.addEventListener("touchmove", this.boundOnTouchMove);
    window.addEventListener("touchend", this.boundOnTouchUp);
  }

  destroy() {
    window.cancelAnimationFrame(this.raf);
    window.removeEventListener("resize", this.boundOnResize);
    this.container.removeEventListener("wheel", this.boundOnWheel);
    this.container.removeEventListener("mousedown", this.boundOnTouchDown);
    window.removeEventListener("mousemove", this.boundOnTouchMove);
    window.removeEventListener("mouseup", this.boundOnTouchUp);
    this.container.removeEventListener("touchstart", this.boundOnTouchDown);
    window.removeEventListener("touchmove", this.boundOnTouchMove);
    window.removeEventListener("touchend", this.boundOnTouchUp);

    const canvas = this.renderer?.gl?.canvas;
    if (canvas?.parentNode) {
      canvas.parentNode.removeChild(canvas);
    }
  }
}
