import type { Sky } from "@johnmorrisdotca/tatemono-towers/three";
import { Color, DepthTexture, HalfFloatType, Mesh, PerspectiveCamera, PlaneGeometry, Scene, ShaderMaterial, Vector3, type WebGLRenderer, WebGLRenderTarget } from "three";
import { cloudBase, type FlightWeather, skySettings, type WeatherChoice } from "./weather.ts";

// The main picture and the inset can have different sizes. Keep their depth maps between draws.
function picture() {
  return new WebGLRenderTarget(1, 1, { type: HalfFloatType, depthTexture: new DepthTexture(1, 1) });
}

export class FlightSky {
  readonly sky: Sky;
  private choice: WeatherChoice;
  private renderer: WebGLRenderer;
  private main = picture();
  private inset = picture();
  private air: (WebGLRenderTarget | undefined)[] = [];
  private camera = new PerspectiveCamera();
  private screen = new Scene();
  private uniforms = {
    image: { value: this.main.texture },
    air: { value: this.main.texture },
    depth: { value: this.main.depthTexture },
    earth: { value: false },
    plume: { value: new Vector3() },
    flame: { value: new Color() },
    strength: { value: 0 },
    base: { value: cloudBase },
    nearZ: { value: 0 },
    farZ: { value: 0 },
  };
  private copy = new Mesh(new PlaneGeometry(2, 2), new ShaderMaterial({
    uniforms: this.uniforms,
    depthTest: false,
    depthWrite: false,
    vertexShader: `
      varying vec2 screen;
      varying vec3 ray;
      void main() {
        screen = uv;
        vec4 p = inverse(projectionMatrix) * vec4(position.xy, 0.5, 1.0);
        ray = (p.xyz / -p.z) * mat3(viewMatrix);
        gl_Position = vec4(position.xy, 0.0, 1.0);
      }`,
    fragmentShader: `
      varying vec2 screen;
      varying vec3 ray;
      uniform sampler2D image, air, depth;
      uniform bool earth;
      uniform vec3 plume, flame;
      uniform float strength, base, nearZ, farZ;
      void main() {
        gl_FragColor = texture2D(image, screen);
        // At the yard the Earth is painted behind the transparent canvas.
        if (earth && texture2D(depth, screen).r >= 1.0) {
          gl_FragColor.a = smoothstep(-0.6, -0.15, normalize(ray).y);
        }
        if (strength > 0.0) {
          vec4 mist = texture2D(air, screen);
          gl_FragColor.rgb = gl_FragColor.rgb * (1.0 - mist.a) + mist.rgb;
          // Only the part of the bank lit from below catches the engine glow.
          if (ray.y > 0.0 && cameraPosition.y < base) {
            float distanceToBase = (base - cameraPosition.y) / ray.y;
            float z = texture2D(depth, screen).r;
            float reach = 1.0 / mix(1.0 / nearZ, 1.0 / farZ, z);
            if (z >= 1.0 || reach >= distanceToBase) {
              vec3 fromFire = cameraPosition + ray * distanceToBase - plume;
              float falloff = 1.0 / (1.0 + dot(fromFire, fromFire) / 90000.0);
              gl_FragColor.rgb += flame * strength * falloff * mist.a;
            }
          }
        }
        #include <tonemapping_fragment>
        #include <colorspace_fragment>
      }`,
  }));

  constructor(renderer: WebGLRenderer, create: FlightWeather["createSky"], choice: WeatherChoice, earthBehind = false) {
    this.uniforms.earth.value = earthBehind;
    this.renderer = renderer;
    this.choice = choice;
    this.sky = create(renderer, skySettings(choice));
    this.copy.frustumCulled = false;
    this.screen.add(this.copy);
  }

  set(choice: WeatherChoice): void {
    if (this.choice.sky === choice.sky && this.choice.time === choice.time) return;
    this.choice = choice;
    this.sky.set(skySettings(choice));
  }

  drift(seconds: number, still: boolean): void {
    if (!still && seconds > 0 && this.choice.sky === "clouds") this.sky.drift(Math.min(seconds, 0.1));
  }

  begin(width: number, height: number, main = true): void {
    const target = main ? this.main : this.inset;
    const ratio = this.renderer.getPixelRatio();
    target.setSize(Math.max(1, Math.floor(width * ratio)), Math.max(1, Math.floor(height * ratio)));
    this.uniforms.image.value = target.texture;
    this.uniforms.depth.value = target.depthTexture;
    this.renderer.setRenderTarget(target);
    this.renderer.clear();
  }

  // The flight draws around the followed craft. The air needs the eye's height above sea level.
  finish(camera: PerspectiveCamera, height: number, main = true, fire?: { x: number; y: number; z: number; w: number; color: Color }): void {
    const { renderer, uniforms, sky } = this;
    const target = main ? this.main : this.inset;
    const eye = this.camera.copy(camera);
    eye.position.y = height;
    eye.updateMatrixWorld();
    const clear = renderer.autoClear;
    renderer.autoClear = false;
    uniforms.strength.value = 0;
    if (fire && fire.w > 0 && fire.y < cloudBase && this.choice.sky === "clouds" && this.choice.time === "night") {
      // Use the air pass itself as the mask, so gaps and foreground objects stay dark.
      const air = this.air[main ? 0 : 1] ??= new WebGLRenderTarget(1, 1, { type: HalfFloatType, depthBuffer: false });
      air.setSize(target.width, target.height);
      renderer.setRenderTarget(air);
      const alpha = renderer.getClearAlpha();
      renderer.setClearAlpha(0);
      renderer.clear();
      renderer.setClearAlpha(alpha);
      sky.air(renderer, eye, target.depthTexture!);
      uniforms.air.value = air.texture;
      uniforms.plume.value.set(fire.x, fire.y, fire.z);
      uniforms.flame.value.copy(fire.color);
      uniforms.nearZ.value = camera.near;
      uniforms.farZ.value = camera.far;
      uniforms.strength.value = Math.min(1, fire.w / 6000);
    }
    renderer.setRenderTarget(null);
    renderer.render(this.screen, eye);
    if (!uniforms.strength.value) sky.air(renderer, eye, target.depthTexture!);
    renderer.autoClear = clear;
  }

  dispose(): void {
    this.main.dispose();
    this.inset.dispose();
    for (const air of this.air) air?.dispose();
    this.copy.geometry.dispose();
    this.copy.material.dispose();
    this.sky.dispose();
  }
}
