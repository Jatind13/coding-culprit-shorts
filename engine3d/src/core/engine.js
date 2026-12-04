// Renderer + the Blueprint 3D look: ACES tone curve, cool studio light, bloom on the glowing accents, FXAA, vignette + grain.
//   const E = makeEngine(canvas)   ·   E.render(scene, camera, { bloom, exposure, vignette })
// No shadows and no depth of field: they cost seconds per frame without a graphics card and the look doesn't need them.
import * as THREE from 'three';
import { EffectComposer } from 'three/addons/postprocessing/EffectComposer.js';
import { RenderPass } from 'three/addons/postprocessing/RenderPass.js';
import { UnrealBloomPass } from 'three/addons/postprocessing/UnrealBloomPass.js';
import { ShaderPass } from 'three/addons/postprocessing/ShaderPass.js';
import { OutputPass } from 'three/addons/postprocessing/OutputPass.js';
import { FXAAShader } from 'three/addons/shaders/FXAAShader.js';
import { RoomEnvironment } from 'three/addons/environments/RoomEnvironment.js';

export const W = 1080, H = 1920;
/** render quality from the URL: ?res=0.75 renders 3D at 75% size (upscaled), ?aa=0 turns MSAA off (FXAA stays) */
const Q = new URLSearchParams(typeof location !== 'undefined' ? location.search : '');
export const RES = +(Q.get('res') || 1), AA = +(Q.get('aa') ?? 0);
const GRADE = {
  uniforms: { tDiffuse: { value: null }, uVig: { value: 0.45 }, uGrain: { value: 0.018 }, uTime: { value: 0 } },
  vertexShader: 'varying vec2 vUv; void main(){ vUv = uv; gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0); }',
  fragmentShader: `uniform sampler2D tDiffuse; uniform float uVig, uGrain, uTime; varying vec2 vUv;
    float h(vec2 p){ return fract(sin(dot(p, vec2(12.9898, 78.233)) + uTime * 7.13) * 43758.5453); }
    void main(){ vec4 c = texture2D(tDiffuse, vUv); vec2 d = vUv - 0.5; d.x *= 0.5625;
      c.rgb *= 1.0 - uVig * smoothstep(0.2, 0.8, length(d) * 1.5);
      c.rgb += (h(vUv * 1000.0) - 0.5) * uGrain; gl_FragColor = c; }`,
};

export function makeEngine(canvas, { w = W, h = H, samples = 0 } = {}) {
  const renderer = new THREE.WebGLRenderer({ canvas, antialias: false, preserveDrawingBuffer: true });
  renderer.setSize(w, h, false); renderer.setPixelRatio(1);
  renderer.toneMapping = THREE.ACESFilmicToneMapping; renderer.toneMappingExposure = 1.0; renderer.outputColorSpace = THREE.SRGBColorSpace;
  const pmrem = new THREE.PMREMGenerator(renderer), envMap = pmrem.fromScene(new RoomEnvironment(), 0.04).texture;
  const rt = new THREE.WebGLRenderTarget(w, h, { type: THREE.HalfFloatType, samples });
  const composer = new EffectComposer(renderer, rt); composer.setSize(w, h);
  const rp = new RenderPass(new THREE.Scene(), new THREE.PerspectiveCamera()); composer.addPass(rp);
  const bloom = new UnrealBloomPass(new THREE.Vector2(w / 2, h / 2), 0.9, 0.55, 0.55); composer.addPass(bloom);
  composer.addPass(new OutputPass());
  const fxaa = new ShaderPass(FXAAShader); fxaa.material.uniforms.resolution.value.set(1 / w, 1 / h); composer.addPass(fxaa);
  const grade = new ShaderPass(GRADE); composer.addPass(grade);
  return {
    renderer, envMap, composer,
    /** look = { bloom, bloomThreshold, exposure, vignette, grain, t } */
    render(scene, camera, look = {}) {
      rp.scene = scene; rp.camera = camera;
      bloom.strength = look.bloom ?? 0.9; bloom.threshold = look.bloomThreshold ?? 0.55; bloom.radius = 0.55;
      renderer.toneMappingExposure = look.exposure ?? 1.0;
      grade.uniforms.uVig.value = look.vignette ?? 0.45; grade.uniforms.uGrain.value = look.grain ?? 0.018; grade.uniforms.uTime.value = look.t ?? 0;
      composer.render();
    },
  };
}
export function camera(fov = 34) { return new THREE.PerspectiveCamera(fov, W / H, 0.05, 200); }
