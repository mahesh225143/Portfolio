import * as THREE from 'three'

// The lights of a dark photo studio, as a function of direction. The glass, the tiles and the
// liquid metal all reflect the same lights.
export const STUDIO = /* glsl */ `
float panel(vec3 d, vec3 n, vec3 r, vec2 s, float e) {
  float k = dot(d, n);
  if (k <= 0.0) return 0.0;
  vec2 p = abs(vec2(dot(d, r), dot(d, cross(n, r))) / k) - s;
  return smoothstep(e, 0.0, max(p.x, p.y));
}
vec3 studio(vec3 d) {
  vec3 c = vec3(0.006, 0.007, 0.009) + vec3(0.035, 0.038, 0.045) * smoothstep(-0.3, 1.0, d.y);
  c += vec3(1.0, 0.9, 0.78) * 13.0 * panel(d, normalize(vec3(-1.0, 0.1, 0.45)), normalize(vec3(0.45, 0.0, 1.0)), vec2(0.09, 1.15), 0.05);
  c += vec3(0.8, 0.9, 1.0) * 11.0 * panel(d, normalize(vec3(1.0, 0.0, 0.2)), normalize(vec3(0.2, 0.0, -1.0)), vec2(0.06, 1.5), 0.05);
  c += vec3(1.0) * 2.6 * panel(d, normalize(vec3(0.1, 1.0, 0.25)), vec3(1.0, 0.0, 0.0), vec2(1.1, 0.3), 0.25);
  c += vec3(0.85, 0.92, 1.0) * 5.0 * panel(d, normalize(vec3(0.15, -0.5, 1.0)), vec3(1.0, 0.0, 0.0), vec2(1.7, 0.035), 0.05);
  c += vec3(1.0, 0.95, 0.9) * 8.0 * panel(d, normalize(vec3(0.4, 0.45, -1.0)), normalize(vec3(1.0, 0.0, 0.4)), vec2(0.7, 0.05), 0.05);
  return c;
}`

export function studioLight(gl) {
  const scene = new THREE.Scene()
  const ball = new THREE.Mesh(new THREE.SphereGeometry(5, 48, 32), new THREE.ShaderMaterial({
    side: THREE.BackSide,
    vertexShader: 'varying vec3 d; void main() { d = position; gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0); }',
    fragmentShader: `varying vec3 d; ${STUDIO} void main() { gl_FragColor = vec4(studio(normalize(d)), 1.0); }`,
  }))
  scene.add(ball)
  const pmrem = new THREE.PMREMGenerator(gl), target = pmrem.fromScene(scene, 0, 0.1, 20, { size: 512 })
  ball.geometry.dispose(); ball.material.dispose(); pmrem.dispose()
  return target
}
