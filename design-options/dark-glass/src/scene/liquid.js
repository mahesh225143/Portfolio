import * as THREE from 'three'
import { STUDIO } from './studio.js'

// Liquid metal: up to eight drops that melt into each other when they come close.
export const DROPS = 8

export function liquidMetal() {
  const uniforms = {
    drops: { value: Array.from({ length: DROPS }, () => new THREE.Vector4(0, 0, 0, 0)) },
    boxMin: { value: new THREE.Vector3() }, boxMax: { value: new THREE.Vector3() },
    melt: { value: 0.06 }, pv: { value: new THREE.Matrix4() }, spin: { value: 0 }, tint: { value: new THREE.Color(1, 1, 1) },
  }
  const mesh = new THREE.Mesh(new THREE.BoxGeometry(1, 1, 1), new THREE.ShaderMaterial({
    uniforms, side: THREE.BackSide,
    blending: THREE.CustomBlending, blendSrc: THREE.SrcAlphaFactor, blendDst: THREE.OneMinusSrcAlphaFactor, transparent: false,
    vertexShader: 'varying vec3 w; void main() { vec4 p = modelMatrix * vec4(position, 1.0); w = p.xyz; gl_Position = projectionMatrix * viewMatrix * p; }',
    fragmentShader: /* glsl */ `
      varying vec3 w;
      uniform vec4 drops[${DROPS}]; uniform vec3 boxMin, boxMax, tint; uniform float melt, spin; uniform mat4 pv;
      ${STUDIO}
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
        float d = 1.0; bool hit = false;
        for (int i = 0; i < 72 && t < end; i++) { d = body(o + r * t); if (d < 0.0002 * t) { hit = true; break; } t += d * 0.9; }
        hit = hit || (t < end && d < 0.001 * t);
        // Some graphics drivers still paint skipped pixels, so a miss is also made fully see-through.
        if (!hit) { gl_FragColor = vec4(0.0); gl_FragDepth = 1.0; discard; }
        vec3 p = o + r * t; vec2 e = vec2(0.0018, -0.0018);
        vec3 n = normalize(e.xyy * body(p + e.xyy) + e.yyx * body(p + e.yyx) + e.yxy * body(p + e.yxy) + e.xxx * body(p + e.xxx));
        vec3 f = reflect(r, n);
        float c = cos(spin), s = sin(spin);
        f.xz = mat2(c, -s, s, c) * f.xz;
        float rim = pow(1.0 - max(dot(n, -r), 0.0), 4.0);
        vec3 col = (studio(f) + vec3(0.1, 0.11, 0.13) * smoothstep(-0.5, 0.9, f.y) + vec3(0.1, 0.075, 0.06) * smoothstep(0.1, -0.9, f.y)) * mix(vec3(0.82, 0.84, 0.88), vec3(1.0), rim) * tint + vec3(0.02);
        vec4 q = pv * vec4(p, 1.0);
        gl_FragDepth = hit ? q.z / q.w * 0.5 + 0.5 : 1.0;
        col *= 0.6; gl_FragColor = vec4(col / (1.0 + max(col.r, max(col.g, col.b)) * 0.28), hit ? 1.0 : 0.0); // bright, but not blinding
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
