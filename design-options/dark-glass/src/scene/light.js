import * as THREE from 'three'

// Threads of light. Both kinds are thin ribbons that always face the camera, with bright heads running along them.
const COMMON = /* glsl */ `
uniform float uTime, uPixel, uWarp; uniform vec2 uLens;
attribute vec4 seed;
varying float vSide, vAlong, vFade; varying vec3 vTint;
vec3 spectrum(float h) { // red, amber, pale gold, ice, blue, violet
  h = fract(h) * 6.0;
  vec3 c = mix(vec3(1.0, 0.07, 0.045), vec3(1.0, 0.3, 0.05), smoothstep(0.0, 1.0, h));
  c = mix(c, vec3(1.0, 0.76, 0.42), smoothstep(1.0, 2.0, h));
  c = mix(c, vec3(0.3, 0.8, 1.0), smoothstep(2.0, 3.2, h));
  c = mix(c, vec3(0.07, 0.3, 1.0), smoothstep(3.2, 4.4, h));
  c = mix(c, vec3(0.34, 0.11, 1.0), smoothstep(4.4, 5.4, h));
  return mix(c, vec3(1.0, 0.1, 0.28), smoothstep(5.4, 6.0, h));
}
void ribbon(vec3 p, vec3 q, float side, float wide) {
  vec4 a = viewMatrix * vec4(p, 1.0), b = viewMatrix * vec4(q, 1.0);
  vec3 across = normalize(cross(b.xyz - a.xyz, a.xyz));
  float depth = max(0.2, -a.z), least = uPixel * depth * 1.1, w = max(wide, least);
  vFade = min(1.0, wide / least) * smoothstep(mix(3.0, 0.4, uWarp), mix(11.0, 3.0, uWarp), depth);
  vSide = side;
  a.xyz += across * side * w;
  gl_Position = projectionMatrix * a;
}`
const GLOW = { blending: THREE.AdditiveBlending, transparent: false, depthWrite: false, side: THREE.DoubleSide } // not "transparent", so the glass can bend it

function strip(segments, count) {
  const g = new THREE.InstancedBufferGeometry(), p = new Float32Array((segments + 1) * 6), index = []
  for (let i = 0; i <= segments; i++) {
    p.set([i / segments, -1, 0, i / segments, 1, 0], i * 6)
    if (i < segments) { const a = i * 2; index.push(a, a + 1, a + 3, a, a + 3, a + 2) }
  }
  g.setAttribute('position', new THREE.BufferAttribute(p, 3)); g.setIndex(index)
  const seeds = new Float32Array(count * 4)
  let s = 7
  const rnd = () => ((s = (s * 16807) % 2147483647) / 2147483647)
  for (let i = 0; i < seeds.length; i++) seeds[i] = rnd()
  g.setAttribute('seed', new THREE.InstancedBufferAttribute(seeds, 4))
  g.instanceCount = count
  return g
}

// The long threads that run through the whole journey. `route` is a list of [z, x, y, spread, brightness].
export function longLight(route, count, shared) {
  const N = 512, zA = route[0][0], zB = route.at(-1)[0], data = new Float32Array(N * 4)
  const curve = (k, z) => {
    let i = 1
    while (i < route.length - 2 && route[i + 1][0] > z) i++
    const [p0, p1, p2, p3] = [route[i - 1], route[i], route[i + 1], route[Math.min(route.length - 1, i + 2)]]
    const t = Math.min(1, Math.max(0, (z - p1[0]) / (p2[0] - p1[0]))), h = p2[0] - p1[0]
    const m1 = ((p2[k] - p0[k]) / (p2[0] - p0[0])) * h, m2 = p3 === p2 ? 0 : ((p3[k] - p1[k]) / (p3[0] - p1[0])) * h
    return (2 * t ** 3 - 3 * t ** 2 + 1) * p1[k] + (t ** 3 - 2 * t ** 2 + t) * m1 + (3 * t ** 2 - 2 * t ** 3) * p2[k] + (t ** 3 - t ** 2) * m2
  }
  for (let i = 0; i < N; i++) { const z = zA + ((zB - zA) * i) / (N - 1); for (let k = 0; k < 4; k++) data[i * 4 + k] = curve(k + 1, z) }
  const path = new THREE.DataTexture(data, N, 1, THREE.RGBAFormat, THREE.FloatType)
  path.minFilter = path.magFilter = THREE.LinearFilter; path.needsUpdate = true
  const uniforms = { ...shared, path: { value: path }, uFrom: { value: 0 }, uSpan: { value: 80 }, uSplit: { value: 0 }, uPower: { value: 1 } }
  const mesh = new THREE.Mesh(strip(140, count), new THREE.ShaderMaterial({
    ...GLOW, uniforms,
    vertexShader: /* glsl */ `${COMMON}
      uniform sampler2D path; uniform float uFrom, uSpan, uSplit;
      varying vec4 vSeed; varying float vPower;
      vec3 at(float z) {
        vec4 c = texture2D(path, vec2((${zA.toFixed(1)} - z) / ${(zA - zB).toFixed(1)}, 0.5));
        float turn = seed.x * 6.28318 + (max(z, -60.0) + min(z + 60.0, 0.0) * 0.08) * (0.012 + seed.z * 0.028), r = c.z * (0.12 + pow(seed.y, 0.8));
        vPower = c.w * mix(0.1, 1.0, smoothstep(0.3, 4.5, c.z)); // a tight bundle is many threads in one place, so each is dimmer
        return vec3(c.xy + r * vec2(cos(turn), sin(turn) * 0.72), z);
      }
      void main() {
        float t = position.x, z = uFrom - uSpan * mix(t, t * t, 0.55);
        vec3 p = at(z);
        ribbon(p, at(z - 0.12), position.y, 0.006 + 0.02 * seed.w * seed.w);
        vAlong = z; vSeed = seed;
        float split = smoothstep(uSplit + 0.6, uSplit - 9.0, z) * step(0.34, seed.z);
        vTint = mix(mix(vec3(1.0, 0.93, 0.84), vec3(0.86, 0.93, 1.0), seed.y), spectrum(seed.x), split * 0.92);
        vFade *= smoothstep(0.0, 0.05, t) * smoothstep(1.0, 0.72, t);
      }`,
    fragmentShader: /* glsl */ `
      uniform float uTime, uWarp, uPower; varying float vSide, vAlong, vFade, vPower; varying vec3 vTint; varying vec4 vSeed;
      void main() {
        float q = fract(vAlong * (0.022 + vSeed.y * 0.02) + uTime * (0.07 + vSeed.x * 0.13) + vSeed.w);
        float head = exp(-q * 9.0) * smoothstep(0.0, 0.012, q) * 6.5 + exp(-q * 2.4) * 0.5;
        float edge = 1.0 - vSide * vSide;
        gl_FragColor = vec4(vTint * (0.06 + head * 0.75 + uWarp * 1.3) * edge * edge * vFade * vPower * uPower, 1.0);
      }`,
  }))
  mesh.frustumCulled = false; mesh.renderOrder = 2
  return { mesh, uniforms, dispose: () => path.dispose() }
}

// Light between two systems in a project: a bundle of threads that swells in the middle.
export function links(list, each, shared) {
  const g = strip(60, list.length * each), from = [], mid = [], to = [], order = [], tint = []
  for (const l of list) for (let i = 0; i < each; i++) { from.push(...l.a); mid.push(...l.m); to.push(...l.b); order.push(l.order, i / each); tint.push(...l.from, ...l.to) }
  const add = (n, a, size) => g.setAttribute(n, new THREE.InstancedBufferAttribute(new Float32Array(a), size))
  add('pa', from, 3); add('pm', mid, 3); add('pb', to, 3); add('order', order, 2)
  add('ca', tint.filter((_, i) => i % 6 < 3), 3); add('cb', tint.filter((_, i) => i % 6 > 2), 3)
  const uniforms = { ...shared, uGo: { value: 0 }, uShow: { value: 0 } }
  const mesh = new THREE.Mesh(g, new THREE.ShaderMaterial({
    ...GLOW, uniforms,
    vertexShader: /* glsl */ `${COMMON}
      attribute vec3 pa, pm, pb, ca, cb; attribute vec2 order;
      varying float vOrder, vMain;
      vec3 at(float t) {
        vec3 p = mix(mix(pa, pm, t), mix(pm, pb, t), t);
        float a = seed.x * 6.28318 + t * (2.0 + seed.y * 3.0) + uTime * 0.25, r = sin(3.14159 * t) * (0.04 + seed.z * 0.3) * step(0.06, order.y);
        return p + vec3(0.0, cos(a), sin(a)) * r;
      }
      void main() {
        float t = position.x;
        vMain = step(order.y, 0.06);
        ribbon((modelMatrix * vec4(at(t), 1.0)).xyz, (modelMatrix * vec4(at(t + 0.01), 1.0)).xyz, position.y, mix(0.007 + 0.008 * seed.w, 0.03, vMain));
        vAlong = t; vOrder = order.x; vTint = mix(ca, cb, smoothstep(0.1, 0.9, t));
      }`,
    fragmentShader: /* glsl */ `
      uniform float uGo, uShow, uTime; varying float vSide, vAlong, vFade, vOrder, vMain; varying vec3 vTint;
      void main() {
        float q = uGo - vOrder, behind = q - vAlong; // how far behind the moving drop this point is
        float on = smoothstep(-0.02, 0.05, behind), tail = exp(-max(behind, 0.0) * 3.2);
        float drawn = smoothstep(vAlong - 0.15, vAlong + 0.02, uShow * 1.2);
        float edge = 1.0 - vSide * vSide;
        vec3 c = mix(vTint, vec3(1.0), 0.25 + 0.5 * vMain * tail * on);
        gl_FragColor = vec4(c * (mix(0.16, 0.5, vMain) + on * (tail * mix(2.0, 5.0, vMain) + 0.35)) * edge * edge * vFade * drawn, 1.0);
      }`,
  }))
  mesh.frustumCulled = false; mesh.renderOrder = 2
  return { mesh, uniforms }
}
