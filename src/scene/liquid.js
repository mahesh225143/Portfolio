import * as THREE from 'three'
import { STUDIO } from './studio.js'

// Liquid metal: up to eight drops that melt into each other when they come close.
export const DROPS = 8

export function liquidMetal() {
  const uniforms = {
    drops: { value: Array.from({ length: DROPS }, () => new THREE.Vector4(0, 0, 0, 0)) },
    boxMin: { value: new THREE.Vector3() }, boxMax: { value: new THREE.Vector3() },
    melt: { value: 0.06 }, pv: { value: new THREE.Matrix4() }, pixel: { value: 0.0006 },
  }
  const mesh = new THREE.Mesh(new THREE.BoxGeometry(1, 1, 1), new THREE.ShaderMaterial({
    uniforms, side: THREE.BackSide,
    blending: THREE.CustomBlending, blendSrc: THREE.SrcAlphaFactor, blendDst: THREE.OneMinusSrcAlphaFactor, transparent: false,
    vertexShader: 'varying vec3 w; void main() { vec4 p = modelMatrix * vec4(position, 1.0); w = p.xyz; gl_Position = projectionMatrix * viewMatrix * p; }',
    fragmentShader: /* glsl */ `
      varying vec3 w;
      uniform vec4 drops[${DROPS}]; uniform vec3 boxMin, boxMax; uniform float melt, pixel; uniform mat4 pv;
      ${STUDIO}
      vec3 soft(vec3 d) { // one large lamp high on the left, and a faint glow on the far side
        return vec3(1.0, 0.97, 0.93) * 2.1 * panel(d, normalize(vec3(-0.55, 0.8, 0.42)), normalize(vec3(0.8, 0.5, 0.1)), vec2(0.5, 0.2), 0.16)
          + vec3(0.6, 0.8, 1.0) * 0.5 * panel(d, normalize(vec3(0.95, 0.12, -0.2)), vec3(0.0, 1.0, 0.0), vec2(0.9, 0.12), 0.22);
      }
      vec3 open(vec3 d) { // what polished metal sees outdoors: bright horizon, deep sky, dark sea
        vec3 up = mix(vec3(0.86, 0.95, 1.0), mix(vec3(0.16, 0.5, 1.0), vec3(0.01, 0.09, 0.5), smoothstep(0.25, 0.95, d.y)), smoothstep(0.0, 0.34, d.y));
        vec3 down = mix(vec3(0.5, 0.72, 1.0), vec3(0.006, 0.02, 0.11), smoothstep(0.0, -0.22, d.y)) + vec3(0.16, 0.42, 0.95) * smoothstep(-0.3, -0.95, d.y);
        return d.y > 0.0 ? up * 1.25 : down;
      }
      float body(vec3 p) {
        float s[${DROPS}], near = 1e3, sum = 0.0;
        for (int i = 0; i < ${DROPS}; i++) { s[i] = drops[i].w < 0.004 ? 1e3 : length(p - drops[i].xyz) - drops[i].w; near = min(near, s[i]); }
        for (int i = 0; i < ${DROPS}; i++) sum += exp(-min(60.0, (s[i] - near) / melt));
        return near - melt * log(sum); // close drops flow into one body, and swell by a known amount at most
      }
      void main() {
        vec3 o = cameraPosition, r = normalize(w - o);
        vec3 a = (boxMin - o) / r, b = (boxMax - o) / r, lo = min(a, b), hi = max(a, b);
        float t = max(0.05, max(lo.x, max(lo.y, lo.z))), end = min(hi.x, min(hi.y, hi.z));
        float d = 1.0, near = 1.0, at = t; bool hit = false;
        for (int i = 0; i < 72 && t < end; i++) { d = body(o + r * t); if (d < 0.0002 * t) { hit = true; break; } if (d / t < near) { near = d / t; at = t; } t += d * 0.9; }
        hit = hit || (t < end && d < 0.001 * t);
        // A ray that only just misses paints part of a pixel, which keeps the outline smooth.
        // The distance is measured again here, because some drivers mix up values kept inside the loop.
        if (!hit) t = at;
        float part = hit ? 1.0 : 1.0 - smoothstep(0.0, 1.4, body(o + r * at) / (at * pixel));
        // Some graphics drivers still paint skipped pixels, so a miss is also made fully see-through.
        if (part < 0.02) { gl_FragColor = vec4(0.0); gl_FragDepth = 1.0; discard; }
        vec3 p = o + r * t; vec2 e = vec2(0.0018, -0.0018);
        vec3 n = normalize(e.xyy * body(p + e.xyy) + e.yyx * body(p + e.yyx) + e.yxy * body(p + e.yxy) + e.xxx * body(p + e.xxx));
        vec3 f = reflect(r, n);
        float rim = pow(1.0 - max(dot(n, -r), 0.0), 4.0);
        vec3 col = open(f) * mix(0.86, 1.0, rim) + soft(f);
        vec4 q = pv * vec4(p, 1.0);
        gl_FragDepth = q.z / q.w * 0.5 + 0.5;
        col *= 0.6; gl_FragColor = vec4(col / (1.0 + max(col.r, max(col.g, col.b)) * 0.28), part); // bright, but not blinding
      }`,
  }))
  mesh.frustumCulled = false
  return {
    mesh, uniforms,
    // Keeps the box tight around the drops, so only the pixels near them cost anything.
    fit(camera, melt) {
      const lo = uniforms.boxMin.value.setScalar(1e3), hi = uniforms.boxMax.value.setScalar(-1e3)
      for (const d of uniforms.drops.value) if (d.w > 0.004) {
        const r = d.w + 0.04 + melt * Math.log(DROPS)
        lo.x = Math.min(lo.x, d.x - r); lo.y = Math.min(lo.y, d.y - r); lo.z = Math.min(lo.z, d.z - r)
        hi.x = Math.max(hi.x, d.x + r); hi.y = Math.max(hi.y, d.y + r); hi.z = Math.max(hi.z, d.z + r)
      }
      mesh.visible = lo.x < hi.x
      mesh.position.copy(lo).add(hi).multiplyScalar(0.5); mesh.scale.copy(hi).sub(lo)
      uniforms.pv.value.multiplyMatrices(camera.projectionMatrix, camera.matrixWorldInverse)
    },
  }
}
