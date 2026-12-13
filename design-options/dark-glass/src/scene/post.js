import * as THREE from 'three'

const TAKE = 'varying vec2 v; uniform sampler2D from; uniform vec2 px;\n'
const VERT = 'varying vec2 v; void main() { v = position.xy * 0.5 + 0.5; gl_Position = vec4(position.xy, 0.0, 1.0); }'
const LEVELS = 6

// Draws the scene once, adds glow round the brightest light, then finishes the colour like film.
// The scene is kept in a compact format and the glow in ever smaller pictures, so laptop graphics can keep up.
export function makePicture(gl, scene, camera, ring) {
  const ctx = gl.getContext(), compact = gl.extensions.has('EXT_color_buffer_float')
  const kind = compact ? { type: THREE.UnsignedInt101111Type, format: THREE.RGBFormat } : { type: THREE.HalfFloatType }
  const smoothest = Math.max(0, ...(ctx.getInternalformatParameter(ctx.RENDERBUFFER, compact ? ctx.R11F_G11F_B10F : ctx.RGBA16F, ctx.SAMPLES) ?? []))
  const sheet = (more) => new THREE.WebGLRenderTarget(4, 4, { ...kind, depthBuffer: false, ...more })
  const view = sheet({ depthBuffer: true, samples: Math.min(4, smoothest) }), behind = sheet(), glow = Array.from({ length: LEVELS }, () => sheet())

  const eye = new THREE.Camera(), tri = new THREE.BufferGeometry()
  tri.setAttribute('position', new THREE.BufferAttribute(new Float32Array([-1, -1, 0, 3, -1, 0, -1, 3, 0]), 3))
  const quad = new THREE.Mesh(tri); quad.frustumCulled = false
  const pass = (uniforms, fragmentShader, more) => new THREE.ShaderMaterial({ uniforms: { from: { value: null }, px: { value: new THREE.Vector2() }, ...uniforms }, vertexShader: VERT, fragmentShader: TAKE + fragmentShader, depthTest: false, depthWrite: false, ...more })
  const bright = pass({}, `
    vec3 b(vec2 o) { vec3 c = texture2D(from, v + o * px).rgb; return c * smoothstep(1.05, 1.45, dot(c, vec3(0.2126, 0.7152, 0.0722))); }
    void main() { gl_FragColor = vec4((b(vec2(-0.5)) + b(vec2(0.5)) + b(vec2(0.5, -0.5)) + b(vec2(-0.5, 0.5))) * 0.25, 1.0); }`)
  const down = pass({}, `
    vec3 b(vec2 o) { return texture2D(from, v + o * px).rgb; }
    void main() { gl_FragColor = vec4(b(vec2(0.0)) * 0.5 + (b(vec2(-1.0)) + b(vec2(1.0)) + b(vec2(1.0, -1.0)) + b(vec2(-1.0, 1.0))) * 0.125, 1.0); }`)
  const up = pass({}, `
    vec3 b(float x, float y) { return texture2D(from, v + vec2(x, y) * px).rgb; }
    void main() { gl_FragColor = vec4((b(-1.0, 0.0) + b(1.0, 0.0) + b(0.0, -1.0) + b(0.0, 1.0)) / 12.0 + (b(-0.5, 0.5) + b(0.5, 0.5) + b(0.5, -0.5) + b(-0.5, -0.5)) / 6.0, 1.0); }`,
  { blending: THREE.CustomBlending, blendSrc: THREE.OneFactor, blendDst: THREE.OneFactor, transparent: true })
  const last = pass({ soft: { value: null }, time: { value: 0 }, warp: { value: 0 } }, /* glsl */ `
    uniform sampler2D soft; uniform float time, warp;
    vec3 film(vec3 c) { // Khronos neutral: keeps logo and text colours true, rolls bright light off to white
      float x = min(c.r, min(c.g, c.b)), o = x < 0.08 ? x - 6.25 * x * x : 0.04; c -= o;
      float p = max(c.r, max(c.g, c.b)); if (p < 0.76) return c;
      float d = 0.24, n = 1.0 - d * d / (p + d - 0.76); c *= n / p;
      return mix(c, vec3(n), 1.0 - 1.0 / (0.15 * (p - n) + 1.0));
    }
    void main() {
      vec2 q = v - 0.5; float edge = dot(q, q) * (0.006 + warp * 0.05);
      vec3 c = vec3(texture2D(from, v + q * edge).r, texture2D(from, v).g, texture2D(from, v - q * edge).b) + texture2D(soft, v).rgb * 0.17;
      c = film(max(c, 0.0));
      c = mix(c * 12.92, 1.055 * pow(max(c, 1e-5), vec3(1.0 / 2.4)) - 0.055, step(0.0031308, c));
      float n = fract(52.9829189 * fract(dot(gl_FragCoord.xy + mod(time * 60.0, 64.0) * 5.588238, vec2(0.06711056, 0.00583715))));
      gl_FragColor = vec4(c + (n - 0.5) * 0.012, 1.0);
    }`)

  // Just before the glass is drawn, what stands behind it is copied, so the glass can bend it.
  const frame = (t) => { const p = gl.properties.get(t); return p.__webglMultisampledFramebuffer ?? p.__webglFramebuffer }
  const copy = (r, s, c, g, m) => {
    if (m !== ring.real) return
    if (!frame(behind)) gl.initRenderTarget(behind)
    gl.state.bindFramebuffer(ctx.READ_FRAMEBUFFER, frame(view)); gl.state.bindFramebuffer(ctx.DRAW_FRAMEBUFFER, frame(behind))
    ctx.blitFramebuffer(0, 0, view.width, view.height, 0, 0, view.width, view.height, ctx.COLOR_BUFFER_BIT, ctx.NEAREST)
    gl.state.bindFramebuffer(ctx.READ_FRAMEBUFFER, null); gl.state.bindFramebuffer(ctx.FRAMEBUFFER, frame(view))
  }

  const draw = (material, from, to) => {
    quad.material = material; material.uniforms.from.value = from.texture; material.uniforms.px.value.set(1 / from.width, 1 / from.height)
    gl.setRenderTarget(to); gl.render(quad, eye)
  }
  return {
    uniforms: last.uniforms,
    setSize(w, h) {
      view.setSize(w, h); behind.setSize(w, h)
      glow.forEach((t, i) => t.setSize(Math.max(2, Math.round(w / 2 ** (i + 1))), Math.max(2, Math.round(h / 2 ** (i + 1)))))
    },
    prepare() { gl.setRenderTarget(view); gl.compile(scene, camera); gl.setRenderTarget(null) },
    render() {
      ring.uniforms.uBehind.value = behind.texture; ring.mesh.onBeforeRender = copy
      gl.autoClear = true
      gl.setRenderTarget(view); gl.render(scene, camera)
      gl.autoClear = false
      draw(bright, view, glow[0])
      for (let i = 1; i < LEVELS; i++) draw(down, glow[i - 1], glow[i])
      for (let i = LEVELS - 1; i > 0; i--) draw(up, glow[i], glow[i - 1])
      last.uniforms.soft.value = glow[0].texture
      draw(last, view, null)
    },
    dispose() { for (const o of [view, behind, ...glow, tri, bright, down, up, last]) o.dispose() },
  }
}
