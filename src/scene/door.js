import * as THREE from 'three'

// The doorway: a glass arch, the sky inside it, and the light it throws on the floor.
export const DOOR = { half: 1.02, straight: 2.3, get height() { return this.straight + this.half } }

// Bends what is behind the glass, each colour by a little more than the last: that makes the rainbow edges.
const IOR = 1.4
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
  totalDiffuse = seen * vec3(0.9, 0.95, 1.0) * (1.0 - EnvironmentBRDF(normal, normalize(vViewPosition), vec3(0.03), 1.0, 0.02));`

// A bar of glass with softly squared edges, swept along the arch.
function archBar(wide, deep, foot = 0) {
  const { half, straight } = DOOR, line = [], bars = 26, turn = 72, across = 40
  for (let i = 0; i < bars; i++) line.push([-half, foot + ((straight - foot) * i) / bars, -1, 0])
  for (let i = 0; i <= turn; i++) { const a = Math.PI * (1 - i / turn); line.push([Math.cos(a) * half, straight + Math.sin(a) * half, Math.cos(a), Math.sin(a)]) }
  for (let i = bars - 1; i >= 0; i--) line.push([half, foot + ((straight - foot) * i) / bars, 1, 0])
  const pos = [], nor = [], index = [], n = across + 1, pw = (v) => Math.sign(v) * Math.abs(v) ** 0.62
  line.forEach(([x, y, nx, ny], i) => {
    for (let j = 0; j <= across; j++) {
      const a = (j / across) * Math.PI * 2, c = Math.cos(a), s = Math.sin(a), o = pw(c) * wide, z = pw(s) * deep
      pos.push(x + nx * o, y + ny * o, z)
      const m = new THREE.Vector3(nx * Math.sign(c) * Math.abs(c) ** 1.38 / wide, ny * Math.sign(c) * Math.abs(c) ** 1.38 / wide, Math.sign(s) * Math.abs(s) ** 1.38 / deep).normalize()
      nor.push(m.x, m.y, m.z)
      if (i < line.length - 1 && j < across) { const p = i * n + j, q = p + n; index.push(p, q, q + 1, p, q + 1, p + 1) }
    }
  })
  const g = new THREE.BufferGeometry()
  g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); g.setAttribute('normal', new THREE.Float32BufferAttribute(nor, 3)); g.setIndex(index)
  return g
}

export function glassDoor() {
  const g = archBar(0.15, 0.2), long = archBar(0.15, 0.2, -3), uniforms = { uBehind: { value: null }, uThick: { value: 0.62 } }
  const real = new THREE.MeshPhysicalMaterial({ color: '#000000', metalness: 0, roughness: 0.03, ior: IOR, envMapIntensity: 1.1, side: THREE.DoubleSide, forceSinglePass: true })
  const simple = new THREE.MeshPhysicalMaterial({ color: '#0b1a3a', metalness: 0, roughness: 0.06, transparent: true, opacity: 0.35, depthWrite: false, envMapIntensity: 1.3, side: THREE.DoubleSide, forceSinglePass: true })
  real.onBeforeCompile = (s) => {
    Object.assign(s.uniforms, uniforms)
    s.vertexShader = s.vertexShader.replace('#include <common>', '#include <common>\nvarying vec3 vSpot;').replace('#include <begin_vertex>', '#include <begin_vertex>\nvSpot = (modelMatrix * vec4(position, 1.0)).xyz;')
    s.fragmentShader = s.fragmentShader.replace('#include <common>', '#include <common>\nvarying vec3 vSpot; uniform sampler2D uBehind; uniform float uThick; uniform mat4 projectionMatrix;').replace('#include <transmission_fragment>', BEND)
  }
  const mesh = new THREE.Mesh(g, real)
  mesh.renderOrder = 10
  const mirror = new THREE.Mesh(g, simple.clone()); mirror.scale.y = -1; mirror.material.opacity = 0.1; mirror.material.envMapIntensity = 0.25; mirror.renderOrder = 4
  return { mesh, mirror, uniforms, real, simple, short: g, long }
}

// The sky in the doorway. As the camera flies in, it turns into the flat blue page that follows.
const SKY = /* glsl */ `
  float hash(vec2 p) { return fract(sin(dot(p, vec2(41.3, 289.1))) * 43758.5); }
  float noise(vec2 p) { vec2 i = floor(p), f = fract(p); f = f * f * (3.0 - 2.0 * f); return mix(mix(hash(i), hash(i + vec2(1, 0)), f.x), mix(hash(i + vec2(0, 1)), hash(i + vec2(1, 1)), f.x), f.y); }
  float cloud(vec2 p) { return noise(p) * 0.55 + noise(p * 2.1 + 7.0) * 0.28 + noise(p * 4.3 + 3.0) * 0.17; }
  vec3 sky(float y) { return mix(mix(vec3(0.62, 0.83, 1.0), vec3(0.12, 0.45, 0.98), smoothstep(0.0, 0.62, y)), vec3(0.01, 0.17, 0.82), smoothstep(0.45, 1.0, y)); }`

export function doorLight() {
  const uniforms = { uTime: { value: 0 }, uFull: { value: 0 }, uPower: { value: 1 }, uGlow: { value: 1 }, uNight: { value: 0 }, uScreen: { value: new THREE.Vector2(1, 1) } }
  const vertexShader = 'varying vec2 q; void main() { q = position.xy; gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0); }'
  const inside = `const float H = ${DOOR.half.toFixed(3)}, S = ${DOOR.straight.toFixed(3)};
    float arch(vec2 p) { return p.y > S ? length(p - vec2(0.0, S)) - H : abs(p.x) - H; }`
  const g = new THREE.PlaneGeometry(DOOR.half * 2.2, DOOR.height + 0.1).translate(0, DOOR.height / 2, 0)
  const tall = new THREE.PlaneGeometry(DOOR.half * 2.2, DOOR.height + 3.1).translate(0, DOOR.height / 2 - 1.5, 0)
  const blend = { blending: THREE.CustomBlending, blendSrc: THREE.SrcAlphaFactor, blendDst: THREE.OneMinusSrcAlphaFactor, transparent: false }
  const panel = new THREE.Mesh(g, new THREE.ShaderMaterial({ ...blend, uniforms, vertexShader, fragmentShader: /* glsl */ `
    varying vec2 q; uniform float uTime, uFull, uPower, uNight; uniform vec2 uScreen; ${inside} ${SKY}
    void main() {
      float d = arch(q), a = smoothstep(0.012, -0.012, d);
      if (a < 0.01) discard;
      float y = mix(clamp(q.y / (S + H), 0.0, 1.0), gl_FragCoord.y / uScreen.y, uFull);
      vec3 c = sky(y);
      float k = smoothstep(0.42, 0.85, cloud(vec2(q.x * 0.9 + uTime * 0.035, q.y * 1.7))) * (1.0 - uFull);
      c = mix(c, vec3(0.94, 0.97, 1.0), k * smoothstep(1.05, 0.25, y) * 0.85);
      c *= 1.0 + 0.5 * exp(-abs(d) * 9.0) * (1.0 - uFull); // brighter along the frame
      c = mix(c * uPower, mix(vec3(0.012, 0.04, 0.2), vec3(0.002, 0.005, 0.03), smoothstep(0.1, 0.95, q.y / (S + H))), uNight);
      gl_FragColor = vec4(c, a);
    }` }))
  panel.renderOrder = 1
  const mirror = new THREE.Mesh(g, new THREE.ShaderMaterial({ ...blend, depthWrite: false, side: THREE.DoubleSide, uniforms, vertexShader, fragmentShader: /* glsl */ `
    varying vec2 q; uniform float uFull, uGlow; ${inside} ${SKY}
    void main() { float a = smoothstep(0.1, -0.1, arch(q)) * exp(-q.y * 0.75) * 0.5 * (1.0 - uFull); if (a < 0.004) discard; gl_FragColor = vec4(sky(clamp(q.y / (S + H), 0.0, 1.0)) * uGlow, a); }` }))
  mirror.scale.y = -1; mirror.renderOrder = 0
  // light on the floor in front of the door, and a soft halo behind it
  const pool = new THREE.Mesh(new THREE.PlaneGeometry(16, 12).rotateX(-Math.PI / 2).translate(0, 0, 4), new THREE.ShaderMaterial({ blending: THREE.AdditiveBlending, depthWrite: false, transparent: false, uniforms,
    vertexShader: 'varying vec2 q; void main() { q = position.xz; gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0); }',
    fragmentShader: `varying vec2 q; uniform float uFull, uGlow; void main() {
      float z = max(q.y, 0.0), w = 0.9 + z * 0.34, beam = smoothstep(w + 0.25 + z * 0.5, w - 0.15 - z * 0.3, abs(q.x)) * exp(-z * 0.42) * step(0.0, q.y);
      gl_FragColor = vec4((vec3(0.2, 0.5, 1.0) * beam * 0.55 + vec3(0.03, 0.09, 0.3) * exp(-length(q * vec2(0.45, 0.6)) * 0.9) * smoothstep(-2.0, 1.2, q.y) * smoothstep(8.0, 3.0, abs(q.x))) * uGlow * (1.0 - uFull), 1.0); }` }))
  pool.renderOrder = 2
  const halo = new THREE.Mesh(new THREE.PlaneGeometry(13, 13).translate(0, 1.9, -0.6), new THREE.ShaderMaterial({ blending: THREE.AdditiveBlending, depthWrite: false, transparent: false, uniforms, vertexShader,
    fragmentShader: `varying vec2 q; uniform float uFull, uGlow, uNight; ${inside} void main() { float d = max(0.0, arch(q)); gl_FragColor = vec4((vec3(0.03, 0.14, 0.55) * exp(-d * 1.5) * 0.75 + vec3(0.2, 0.45, 1.0) * exp(-d * 9.0) * 0.4) * uGlow * (1.0 - uFull) * max(uNight, smoothstep(0.0, 0.2, q.y)), 1.0); }` }))
  halo.renderOrder = -1
  return { panel, mirror, pool, halo, uniforms, short: g, tall }
}
