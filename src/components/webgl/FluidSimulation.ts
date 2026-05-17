import * as THREE from "three";
import {
  advectionFragmentShader,
  clearFragmentShader,
  curlFragmentShader,
  displayFragmentShader,
  divergenceFragmentShader,
  fullscreenVertexShader,
  gradientSubtractFragmentShader,
  pressureFragmentShader,
  splatFragmentShader,
  vorticityFragmentShader,
} from "./shaders";

type FBO = {
  read: THREE.WebGLRenderTarget;
  write: THREE.WebGLRenderTarget;
  swap: () => void;
};

function createFBO(
  width: number,
  height: number,
  type: THREE.TextureDataType,
): FBO {
  const options: THREE.RenderTargetOptions = {
    minFilter: THREE.LinearFilter,
    magFilter: THREE.LinearFilter,
    format: THREE.RGBAFormat,
    type,
    depthBuffer: false,
    stencilBuffer: false,
  };
  const read = new THREE.WebGLRenderTarget(width, height, options);
  const write = new THREE.WebGLRenderTarget(width, height, options);
  return {
    read,
    write,
    swap() {
      const temp = this.read;
      this.read = this.write;
      this.write = temp;
    },
  };
}


export type FluidSimulationOptions = {
  simResolution?: number;
  dyeResolution?: number;
  densityDissipation?: number;
  velocityDissipation?: number;
  pressureIterations?: number;
  curlStrength?: number;
  splatRadius?: number;
  splatForce?: number;
};

export class FluidSimulation {
  private renderer: THREE.WebGLRenderer;
  private camera: THREE.OrthographicCamera;
  private scene: THREE.Scene;
  private mesh: THREE.Mesh;
  private simWidth = 0;
  private simHeight = 0;
  private dyeWidth = 0;
  private dyeHeight = 0;
  private aspect = 1;
  private texelSize = new THREE.Vector2();
  private dyeTexelSize = new THREE.Vector2();
  private lastTime = 0;
  private animationId = 0;
  private disposed = false;
  private pointer = new THREE.Vector2(0.5, 0.5);
  private pointerDown = new THREE.Vector2(0.5, 0.5);
  private pointerMoved = false;

  private velocity!: FBO;
  private density!: FBO;
  private divergence!: THREE.WebGLRenderTarget;
  private curl!: THREE.WebGLRenderTarget;
  private pressure!: FBO;

  private splatProgram!: THREE.ShaderMaterial;
  private advectionProgram!: THREE.ShaderMaterial;
  private divergenceProgram!: THREE.ShaderMaterial;
  private curlProgram!: THREE.ShaderMaterial;
  private vorticityProgram!: THREE.ShaderMaterial;
  private pressureProgram!: THREE.ShaderMaterial;
  private gradientSubtractProgram!: THREE.ShaderMaterial;
  private displayProgram!: THREE.ShaderMaterial;
  private clearProgram!: THREE.ShaderMaterial;

  private readonly opts: Required<FluidSimulationOptions>;

  constructor(
    private canvas: HTMLCanvasElement,
    options: FluidSimulationOptions = {},
  ) {
    this.opts = {
      simResolution: options.simResolution ?? 128,
      dyeResolution: options.dyeResolution ?? 512,
      densityDissipation: options.densityDissipation ?? 0.97,
      velocityDissipation: options.velocityDissipation ?? 0.98,
      pressureIterations: options.pressureIterations ?? 20,
      curlStrength: options.curlStrength ?? 25,
      splatRadius: options.splatRadius ?? 0.0025,
      splatForce: options.splatForce ?? 0.55,
    };

    this.renderer = new THREE.WebGLRenderer({
      canvas,
      alpha: true,
      antialias: false,
      powerPreference: "high-performance",
    });
    this.renderer.setPixelRatio(Math.min(window.devicePixelRatio, 2));
    this.renderer.autoClear = false;

    this.camera = new THREE.OrthographicCamera(-1, 1, 1, -1, 0, 1);
    this.scene = new THREE.Scene();
    const geometry = new THREE.BufferGeometry();
    // vec3 positions — itemSize 2 breaks computeBoundingSphere in recent Three.js
    geometry.setAttribute(
      "position",
      new THREE.BufferAttribute(
        new Float32Array([-1, -1, 0, 3, -1, 0, -1, 3, 0]),
        3,
      ),
    );
    this.mesh = new THREE.Mesh(geometry);
    this.mesh.frustumCulled = false;
    this.scene.add(this.mesh);

    this.initMaterials();
    this.resize();
    this.bindEvents();
  }

  private initMaterials() {
    this.splatProgram = new THREE.ShaderMaterial({
      uniforms: {
        uTarget: { value: null },
        uAspect: { value: 1 },
        uColor: { value: new THREE.Vector3() },
        uPoint: { value: new THREE.Vector2() },
        uRadius: { value: this.opts.splatRadius },
        uStrength: { value: 1 },
      },
      vertexShader: fullscreenVertexShader,
      fragmentShader: splatFragmentShader,
      depthTest: false,
      depthWrite: false,
    });

    this.advectionProgram = new THREE.ShaderMaterial({
      uniforms: {
        uVelocity: { value: null },
        uSource: { value: null },
        uTexelSize: { value: new THREE.Vector2() },
        uDissipation: { value: 1 },
        uDt: { value: 0 },
      },
      vertexShader: fullscreenVertexShader,
      fragmentShader: advectionFragmentShader,
      depthTest: false,
      depthWrite: false,
    });

    this.divergenceProgram = new THREE.ShaderMaterial({
      uniforms: {
        uVelocity: { value: null },
        uTexelSize: { value: new THREE.Vector2() },
      },
      vertexShader: fullscreenVertexShader,
      fragmentShader: divergenceFragmentShader,
      depthTest: false,
      depthWrite: false,
    });

    this.curlProgram = new THREE.ShaderMaterial({
      uniforms: {
        uVelocity: { value: null },
        uTexelSize: { value: new THREE.Vector2() },
      },
      vertexShader: fullscreenVertexShader,
      fragmentShader: curlFragmentShader,
      depthTest: false,
      depthWrite: false,
    });

    this.vorticityProgram = new THREE.ShaderMaterial({
      uniforms: {
        uVelocity: { value: null },
        uCurl: { value: null },
        uTexelSize: { value: new THREE.Vector2() },
        uCurlStrength: { value: this.opts.curlStrength },
        uDt: { value: 0 },
      },
      vertexShader: fullscreenVertexShader,
      fragmentShader: vorticityFragmentShader,
      depthTest: false,
      depthWrite: false,
    });

    this.pressureProgram = new THREE.ShaderMaterial({
      uniforms: {
        uPressure: { value: null },
        uDivergence: { value: null },
        uTexelSize: { value: new THREE.Vector2() },
      },
      vertexShader: fullscreenVertexShader,
      fragmentShader: pressureFragmentShader,
      depthTest: false,
      depthWrite: false,
    });

    this.gradientSubtractProgram = new THREE.ShaderMaterial({
      uniforms: {
        uPressure: { value: null },
        uVelocity: { value: null },
        uTexelSize: { value: new THREE.Vector2() },
      },
      vertexShader: fullscreenVertexShader,
      fragmentShader: gradientSubtractFragmentShader,
      depthTest: false,
      depthWrite: false,
    });

    this.displayProgram = new THREE.ShaderMaterial({
      uniforms: { uDensity: { value: null } },
      vertexShader: fullscreenVertexShader,
      fragmentShader: displayFragmentShader,
      transparent: true,
      depthTest: false,
      depthWrite: false,
    });

    this.clearProgram = new THREE.ShaderMaterial({
      uniforms: { uValue: { value: 0 } },
      vertexShader: fullscreenVertexShader,
      fragmentShader: clearFragmentShader,
      depthTest: false,
      depthWrite: false,
    });
  }

  private initFramebuffers() {
    const ext = this.renderer.extensions;
    const hasFloat =
      this.renderer.capabilities.isWebGL2 ||
      (ext.has("OES_texture_float") && ext.has("OES_texture_float_linear"));
    const type = hasFloat ? THREE.HalfFloatType : THREE.UnsignedByteType;
    this.velocity = createFBO(this.simWidth, this.simHeight, type);
    this.density = createFBO(this.dyeWidth, this.dyeHeight, type);
    this.divergence = new THREE.WebGLRenderTarget(this.simWidth, this.simHeight, {
      minFilter: THREE.LinearFilter,
      magFilter: THREE.LinearFilter,
      format: THREE.RGBAFormat,
      type,
      depthBuffer: false,
      stencilBuffer: false,
    });
    this.curl = new THREE.WebGLRenderTarget(this.simWidth, this.simHeight, {
      minFilter: THREE.LinearFilter,
      magFilter: THREE.LinearFilter,
      format: THREE.RGBAFormat,
      type,
      depthBuffer: false,
      stencilBuffer: false,
    });
    this.pressure = createFBO(this.simWidth, this.simHeight, type);
  }

  resize() {
    const w = this.canvas.clientWidth || window.innerWidth;
    const h = this.canvas.clientHeight || window.innerHeight;
    this.renderer.setSize(w, h, false);
    this.aspect = h > 0 ? w / h : 1;

    const getRes = (base: number, res: number) => {
      const aspect = w / h;
      let rw = res;
      let rh = res;
      if (aspect > 1) rh = Math.round(res / aspect);
      else rw = Math.round(res * aspect);
      return { width: Math.max(2, rw), height: Math.max(2, rh) };
    };

    const sim = getRes(this.opts.simResolution, this.opts.simResolution);
    const dye = getRes(this.opts.dyeResolution, this.opts.dyeResolution);

    this.simWidth = sim.width;
    this.simHeight = sim.height;
    this.dyeWidth = dye.width;
    this.dyeHeight = dye.height;
    this.texelSize.set(1 / this.simWidth, 1 / this.simHeight);
    this.dyeTexelSize.set(1 / this.dyeWidth, 1 / this.dyeHeight);

    this.disposeFramebuffers();
    this.initFramebuffers();
  }

  private disposeFramebuffers() {
    const dispose = (fbo?: FBO | THREE.WebGLRenderTarget) => {
      if (!fbo) return;
      if ("read" in fbo) {
        fbo.read.dispose();
        fbo.write.dispose();
      } else {
        fbo.dispose();
      }
    };
    dispose(this.velocity);
    dispose(this.density);
    dispose(this.divergence);
    dispose(this.curl);
    dispose(this.pressure);
  }

  private bindEvents() {
    const onMove = (clientX: number, clientY: number) => {
      const rect = this.canvas.getBoundingClientRect();
      const x = (clientX - rect.left) / rect.width;
      const y = 1 - (clientY - rect.top) / rect.height;
      this.pointer.set(
        Math.min(1, Math.max(0, x)),
        Math.min(1, Math.max(0, y)),
      );
      this.pointerMoved = true;
    };

    const handlePointer = (e: PointerEvent) => onMove(e.clientX, e.clientY);
    window.addEventListener("pointermove", handlePointer, { passive: true });
    window.addEventListener("pointerdown", handlePointer, { passive: true });

    this.canvas._fluidCleanup = () => {
      window.removeEventListener("pointermove", handlePointer);
      window.removeEventListener("pointerdown", handlePointer);
    };
  }

  private blit(
    target: THREE.WebGLRenderTarget | null,
    material: THREE.ShaderMaterial,
  ) {
    this.mesh.material = material;
    this.renderer.setRenderTarget(target);
    this.renderer.render(this.scene, this.camera);
  }

  private splat(
    x: number,
    y: number,
    dx: number,
    dy: number,
    color: THREE.Vector3,
    target: FBO,
  ) {
    this.splatProgram.uniforms.uTarget.value = target.read.texture;
    this.splatProgram.uniforms.uAspect.value = this.aspect;
    this.splatProgram.uniforms.uPoint.value.set(x, y);
    this.splatProgram.uniforms.uColor.value.copy(color);
    this.splatProgram.uniforms.uRadius.value = this.opts.splatRadius;
    this.splatProgram.uniforms.uStrength.value = this.opts.splatForce;
    this.blit(target.write, this.splatProgram);
    target.swap();

    this.splatProgram.uniforms.uColor.value.set(dx, dy, 0);
    this.splatProgram.uniforms.uRadius.value = this.opts.splatRadius * 0.6;
    this.splatProgram.uniforms.uStrength.value = this.opts.splatForce * 0.35;
    this.splatProgram.uniforms.uTarget.value = this.velocity.read.texture;
    this.blit(this.velocity.write, this.splatProgram);
    this.velocity.swap();
  }

  private step(dt: number) {
    this.curlProgram.uniforms.uVelocity.value = this.velocity.read.texture;
    this.curlProgram.uniforms.uTexelSize.value = this.texelSize;
    this.blit(this.curl, this.curlProgram);

    this.vorticityProgram.uniforms.uVelocity.value = this.velocity.read.texture;
    this.vorticityProgram.uniforms.uCurl.value = this.curl.texture;
    this.vorticityProgram.uniforms.uTexelSize.value = this.texelSize;
    this.vorticityProgram.uniforms.uDt.value = dt;
    this.blit(this.velocity.write, this.vorticityProgram);
    this.velocity.swap();

    this.divergenceProgram.uniforms.uVelocity.value = this.velocity.read.texture;
    this.divergenceProgram.uniforms.uTexelSize.value = this.texelSize;
    this.blit(this.divergence, this.divergenceProgram);

    this.clearProgram.uniforms.uValue.value = 0;
    this.blit(this.pressure.write, this.clearProgram);
    this.pressure.swap();

    this.pressureProgram.uniforms.uDivergence.value = this.divergence.texture;
    this.pressureProgram.uniforms.uTexelSize.value = this.texelSize;
    for (let i = 0; i < this.opts.pressureIterations; i++) {
      this.pressureProgram.uniforms.uPressure.value =
        this.pressure.read.texture;
      this.blit(this.pressure.write, this.pressureProgram);
      this.pressure.swap();
    }

    this.gradientSubtractProgram.uniforms.uPressure.value =
      this.pressure.read.texture;
    this.gradientSubtractProgram.uniforms.uVelocity.value =
      this.velocity.read.texture;
    this.gradientSubtractProgram.uniforms.uTexelSize.value = this.texelSize;
    this.blit(this.velocity.write, this.gradientSubtractProgram);
    this.velocity.swap();

    this.advectionProgram.uniforms.uVelocity.value = this.velocity.read.texture;
    this.advectionProgram.uniforms.uSource.value = this.velocity.read.texture;
    this.advectionProgram.uniforms.uTexelSize.value = this.texelSize;
    this.advectionProgram.uniforms.uDissipation.value =
      this.opts.velocityDissipation;
    this.advectionProgram.uniforms.uDt.value = dt;
    this.blit(this.velocity.write, this.advectionProgram);
    this.velocity.swap();

    this.advectionProgram.uniforms.uVelocity.value = this.velocity.read.texture;
    this.advectionProgram.uniforms.uSource.value = this.density.read.texture;
    this.advectionProgram.uniforms.uTexelSize.value = this.dyeTexelSize;
    this.advectionProgram.uniforms.uDissipation.value =
      this.opts.densityDissipation;
    this.blit(this.density.write, this.advectionProgram);
    this.density.swap();
  }

  private renderDisplay() {
    this.displayProgram.uniforms.uDensity.value = this.density.read.texture;
    this.renderer.setRenderTarget(null);
    this.renderer.setClearColor(0xfcfdfc, 1);
    this.renderer.clear();
    this.blit(null, this.displayProgram);
  }

  start() {
    const loop = (time: number) => {
      if (this.disposed) return;
      const dt = Math.min((time - this.lastTime) / 1000, 0.016);
      this.lastTime = time;

      if (this.pointerMoved) {
        const dx = (this.pointer.x - this.pointerDown.x) * 8;
        const dy = (this.pointer.y - this.pointerDown.y) * 8;
        const color = new THREE.Vector3(
          0.12 + Math.random() * 0.08,
          0.35 + Math.random() * 0.15,
          0.18 + Math.random() * 0.1,
        );
        this.splat(
          this.pointer.x,
          this.pointer.y,
          dx,
          dy,
          color,
          this.density,
        );
        this.pointerDown.copy(this.pointer);
        this.pointerMoved = false;
      }

      this.step(dt);
      this.renderDisplay();
      this.animationId = requestAnimationFrame(loop);
    };
    this.lastTime = performance.now();
    this.animationId = requestAnimationFrame(loop);

    // Initial ambient splats
    for (let i = 0; i < 6; i++) {
      const color = new THREE.Vector3(0.08, 0.28, 0.16);
      this.splat(
        0.3 + Math.random() * 0.4,
        0.3 + Math.random() * 0.4,
        (Math.random() - 0.5) * 0.2,
        (Math.random() - 0.5) * 0.2,
        color,
        this.density,
      );
    }
  }

  getPointer(): THREE.Vector2 {
    return this.pointer;
  }

  dispose() {
    this.disposed = true;
    cancelAnimationFrame(this.animationId);
    this.disposeFramebuffers();
    this.mesh.geometry.dispose();
    [
      this.splatProgram,
      this.advectionProgram,
      this.divergenceProgram,
      this.curlProgram,
      this.vorticityProgram,
      this.pressureProgram,
      this.gradientSubtractProgram,
      this.displayProgram,
      this.clearProgram,
    ].forEach((m) => m.dispose());
    this.renderer.dispose();
    const cleanup = (
      this.canvas as HTMLCanvasElement & { _fluidCleanup?: () => void }
    )._fluidCleanup;
    cleanup?.();
  }
}

declare global {
  interface HTMLCanvasElement {
    _fluidCleanup?: () => void;
  }
}
