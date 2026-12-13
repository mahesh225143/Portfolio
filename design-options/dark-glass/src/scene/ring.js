import * as THREE from 'three'

// A ring of solid glass with a three-sided, twisted body that never stops turning through itself.
const IOR = 1.42
const SHAPE = /* glsl */ `
uniform float uTime, uLobe, uTube;
varying vec3 vSpot;
vec3 ringAt(float u, float v) {
  float t = uTime;
  float r = uTube * (1.0 + uLobe * cos(3.0 * v + 2.0 * u + t * 0.55) + 0.1 * sin(u * 2.0 - t * 0.4));
  float R = 1.0 + 0.035 * sin(2.0 * u + t * 0.35);
  vec3 out_ = vec3(cos(u), sin(u), 0.0);
  return out_ * R + vec3(0.0, 0.0, 0.07 * sin(3.0 * u - t * 0.5)) + (out_ * cos(v) + vec3(0.0, 0.0, 1.1) * sin(v)) * r;
}`

// Bends what is behind the glass, each colour by a little more than the last: that makes the rainbow edges.
const BEND = /* glsl */ `
  vec3 eye = normalize(cameraPosition - vSpot), face = normalize((vec4(normal, 0.0) * viewMatrix).xyz), seen = vec3(0.0), all = vec3(0.0);
  for (int i = 0; i < 6; i++) {
    float h = float(i) / 5.0;
    vec3 ray = normalize(refract(-eye, face, 1.0 / (${IOR.toFixed(3)} + (h - 0.5) * 0.15))) * uThick;
    vec4 c = projectionMatrix * viewMatrix * vec4(vSpot + ray, 1.0);
    vec3 share = max(vec3(0.0), 1.0 - abs(h - vec3(0.08, 0.5, 0.92)) * vec3(2.2, 2.6, 2.2));
    seen += share * texture2D(uBehind, c.xy / c.w * 0.5 + 0.5).rgb; all += share;
  }
  seen /= all;
  totalDiffuse = seen * pow(vec3(0.485, 0.565, 0.687), vec3(uThick / 5.0)) * (1.0 - EnvironmentBRDF(normal, normalize(vViewPosition), vec3(0.03), 1.0, 0.02));`

export function glassRing() {
  const around = 260, across = 72, n = (around + 1) * (across + 1)
  const uv = new Float32Array(n * 3), index = []
  for (let i = 0, k = 0; i <= around; i++) for (let j = 0; j <= across; j++, k++) {
    uv[k * 3] = (i / around) * Math.PI * 2; uv[k * 3 + 1] = (j / across) * Math.PI * 2
    if (i < around && j < across) { const a = k, b = k + across + 1; index.push(a, b, b + 1, a, b + 1, a + 1) }
  }
  const g = new THREE.BufferGeometry()
  g.setAttribute('position', new THREE.BufferAttribute(uv, 3)); g.setAttribute('normal', new THREE.BufferAttribute(new Float32Array(n * 3), 3)); g.setIndex(index)
  const uniforms = { uTime: { value: 0 }, uLobe: { value: 0.3 }, uTube: { value: 0.33 }, uBehind: { value: null }, uThick: { value: 1 } }
  const real = new THREE.MeshPhysicalMaterial({ color: '#000000', metalness: 0, roughness: 0.02, ior: IOR, envMapIntensity: 1.25 })
  // For devices that cannot bend light fast enough: the same ring with reflections only.
  const simple = new THREE.MeshPhysicalMaterial({ color: '#05070b', metalness: 0, roughness: 0.05, transparent: true, opacity: 0.3, depthWrite: false, envMapIntensity: 1.6, blending: THREE.CustomBlending, blendSrc: THREE.OneFactor, blendDst: THREE.OneMinusSrcAlphaFactor })
  real.onBeforeCompile = simple.onBeforeCompile = (s) => {
    Object.assign(s.uniforms, uniforms)
    s.vertexShader = s.vertexShader.replace('#include <common>', `#include <common>\n${SHAPE}`)
      .replace('#include <beginnormal_vertex>', `
        vec3 here = ringAt(position.x, position.y);
        vec3 objectNormal = normalize(cross(ringAt(position.x + 0.004, position.y) - here, ringAt(position.x, position.y + 0.004) - here));`)
      .replace('#include <begin_vertex>', 'vec3 transformed = here; vSpot = (modelMatrix * vec4(here, 1.0)).xyz;')
  }
  const shape = real.onBeforeCompile
  real.onBeforeCompile = (s) => {
    shape(s)
    s.fragmentShader = s.fragmentShader.replace('#include <common>', '#include <common>\nvarying vec3 vSpot; uniform sampler2D uBehind; uniform float uThick; uniform mat4 projectionMatrix;').replace('#include <transmission_fragment>', BEND)
  }
  const mesh = new THREE.Mesh(g, real)
  mesh.frustumCulled = false; mesh.renderOrder = 10 // after everything the glass can bend
  return { mesh, uniforms, real, simple }
}
