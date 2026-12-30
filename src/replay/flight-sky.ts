import type { Sky } from "@johnmorrisdotca/tatemono-towers/three";
import { AlwaysDepth, Color, DepthTexture, HalfFloatType, Mesh, PerspectiveCamera, PlaneGeometry, Scene, ShaderMaterial, Vector3, type WebGLRenderer, WebGLRenderTarget } from "three";
import { ease } from "./place.ts";
import { cloudBase, cloudTop, type FlightWeather, orbitalSky, skySettings, type WeatherChoice } from "./weather.ts";

// The main picture and the inset can have different sizes. Keep their depth maps between draws.
function picture() {
  return new WebGLRenderTarget(1, 1, { type: HalfFloatType, samples: 4, depthTexture: new DepthTexture(1, 1) });
}

export class FlightSky {
  readonly sky: Sky;
  readonly tint: Color;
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
    plume: { value: new Vector3() },
    flame: { value: new Color() },
    airStrength: { value: 0 },
    strength: { value: 0 },
    base: { value: cloudBase },
    nearZ: { value: 0 },
    farZ: { value: 0 },
  };
  private copy = new Mesh(new PlaneGeometry(2, 2), new ShaderMaterial({
    uniforms: this.uniforms,
    // the picture's depth goes to the screen with it, for what is drawn afterwards
    depthFunc: AlwaysDepth,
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
      uniform vec3 plume, flame;
      uniform float airStrength, strength, base, nearZ, farZ;
      void main() {
        gl_FragColor = texture2D(image, screen);
        gl_FragDepth = texture2D(depth, screen).r;
        if (strength > 0.0) {
          vec4 mist = texture2D(air, screen) * airStrength;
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
        // Match air drawn straight to the screen at the bottom of the fade.
        if (airStrength > 0.0 && strength == 0.0) {
          vec4 mist = texture2D(air, screen);
          vec3 colour = mist.rgb / max(mist.a, 1e-6);
          #ifdef TONE_MAPPING
            colour = toneMapping(colour);
          #endif
          gl_FragColor.rgb = mix(gl_FragColor.rgb, linearToOutputTexel(vec4(colour, 1.0)).rgb, mist.a * airStrength);
        }
      }`,
  }));

  constructor(renderer: WebGLRenderer, create: FlightWeather["createSky"], choice: WeatherChoice) {
    this.renderer = renderer;
    this.choice = choice;
    this.sky = create(renderer, skySettings(choice));
    this.tint = this.sky.sun.color.clone();
    this.copy.frustumCulled = false;
    this.screen.add(this.copy);
  }

  set(choice: WeatherChoice): void {
    if (this.choice.sky === choice.sky && this.choice.time === choice.time) return;
    this.choice = choice;
    this.sky.set(skySettings(choice));
    this.tint.copy(this.sky.sun.color);
  }

  drift(seconds: number, still: boolean): void {
    if (!still && seconds > 0 && this.choice.sky === "clouds") this.sky.drift(Math.min(seconds, 0.1));
  }

  // Let the dome show through distant ground before the near pass clears the globe's depth.
  groundFade(eyeKm: number): number {
    if (this.choice.sky !== "clouds") return 0;
    return ease(cloudTop, cloudTop + 200, eyeKm * 1000) * (1 - orbitalSky(eyeKm));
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
    const local = 1 - orbitalSky(height / 1000);
    uniforms.strength.value = 0;
    if (local > 0 && fire && fire.w > 0 && fire.y < cloudBase && this.choice.sky === "clouds" && this.choice.time === "night") {
      uniforms.plume.value.set(fire.x, fire.y, fire.z);
      uniforms.flame.value.copy(fire.color);
      uniforms.nearZ.value = camera.near;
      uniforms.farZ.value = camera.far;
      uniforms.strength.value = Math.min(1, fire.w / 6000);
    }
    const direct = local === 1 && !uniforms.strength.value;
    uniforms.airStrength.value = direct ? 0 : local;
    if (uniforms.airStrength.value > 0) {
      // Use the air pass itself as the mask, so gaps and foreground objects stay dark.
      const at = main ? 0 : 1;
      this.air[at] ??= new WebGLRenderTarget(1, 1, { type: HalfFloatType, depthBuffer: false });
      const air = this.air[at]!;
      air.setSize(target.width, target.height);
      renderer.setRenderTarget(air);
      const alpha = renderer.getClearAlpha();
      renderer.setClearAlpha(0);
      renderer.clear();
      renderer.setClearAlpha(alpha);
      sky.air(renderer, eye, target.depthTexture!);
      uniforms.air.value = air.texture;
    }
    renderer.setRenderTarget(null);
    renderer.render(this.screen, eye);
    if (direct) sky.air(renderer, eye, target.depthTexture!);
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
