import * as THREE from 'three'
import { RoundedBoxGeometry } from 'three/addons/geometries/RoundedBoxGeometry.js'

export const FONT = '"Mona Sans Variable"'

// Words as a picture on a flat plane. `height` is the height of one line in the 3D world.
export function words(lines, { height = 0.2, px = 96, weight = 600, colour = '#f4f5f7', stretch = 'normal', gap = 1.02, align = 'center', track = 0, opaque = false, width = Infinity } = {}) {
  const c = document.createElement('canvas'), g = c.getContext('2d'), list = [lines].flat()
  const set = () => { g.font = `${weight} ${stretch} ${px}px ${FONT}`; g.letterSpacing = `${track}em`; g.textBaseline = 'alphabetic'; g.textAlign = align; g.fillStyle = colour }
  set()
  const wide = Math.max(...list.map((l) => g.measureText(l).width)) + px * 0.12
  c.width = Math.ceil(wide); c.height = Math.ceil(px * (gap * (list.length - 1) + 1.24))
  set()
  list.forEach((l, i) => g.fillText(l, align === 'center' ? c.width / 2 : px * 0.04, px * (0.94 + i * gap)))
  const t = new THREE.CanvasTexture(c)
  t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 8
  const k = Math.min(height / px, width / c.width)
  const m = new THREE.MeshBasicMaterial({ map: t, transparent: !opaque, depthWrite: false })
  // "opaque" words are drawn early, so the glass in front can bend them.
  if (opaque) Object.assign(m, { blending: THREE.CustomBlending, blendSrc: THREE.SrcAlphaFactor, blendDst: THREE.OneMinusSrcAlphaFactor, transparent: false })
  const mesh = new THREE.Mesh(new THREE.PlaneGeometry(c.width * k, c.height * k), m)
  mesh.userData.size = [c.width * k, c.height * k]
  return mesh
}

// Polished dark glass. Reflections are added on top, and what is behind shows through a little.
export function darkGlass(opacity = 0.62) {
  const lit = { value: 0 }, tint = { value: new THREE.Color('#ffffff') }
  const m = new THREE.MeshPhysicalMaterial({ color: '#04050a', roughness: 0.32, metalness: 0, ior: 1.5, envMapIntensity: 0.22, transparent: true, opacity, blending: THREE.CustomBlending, blendSrc: THREE.OneFactor, blendDst: THREE.OneMinusSrcAlphaFactor })
  m.onBeforeCompile = (s) => {
    Object.assign(s.uniforms, { uLit: lit, uTint: tint })
    s.fragmentShader = s.fragmentShader.replace('#include <common>', '#include <common>\nuniform float uLit; uniform vec3 uTint;')
      .replace('#include <emissivemap_fragment>', `#include <emissivemap_fragment>
        float rim = pow(1.0 - abs(dot(normalize(vNormal), normalize(vViewPosition))), 2.2);
        totalEmissiveRadiance += uTint * (rim * (0.2 + uLit * 1.5) + uLit * 0.03);`)
  }
  return { m, lit, tint }
}

// The logo's own colours as polished enamel, lifted slightly so dark logos stay readable on black.
export function enamel() {
  const m = new THREE.MeshPhysicalMaterial({ vertexColors: true, metalness: 0.25, roughness: 0.24, clearcoat: 1, clearcoatRoughness: 0.12, envMapIntensity: 0.4 })
  const lift = { value: 0.42 }
  m.onBeforeCompile = (s) => {
    s.uniforms.uLift = lift
    s.fragmentShader = s.fragmentShader.replace('#include <common>', '#include <common>\nuniform float uLift;').replace('#include <emissivemap_fragment>', '#include <emissivemap_fragment>\ntotalEmissiveRadiance += vColor.rgb * uLift;')
  }
  return { m, lift }
}

const boxes = {}
export const slab = (w, h, d, r) => (boxes[[w, h, d, r]] ??= new RoundedBoxGeometry(w, h, d, 5, r))
export const disc = (() => { let g; return () => (g ??= new THREE.LatheGeometry([[0, -0.1], [0.84, -0.1], [0.93, -0.075], [0.965, 0], [0.93, 0.075], [0.84, 0.1], [0, 0.1]].map(([x, y]) => new THREE.Vector2(x, y)), 72).rotateX(Math.PI / 2)) })()

// One logo on a piece of glass, with a label.
export function emblem(shape, { label, size = 1.3, round = false, text = 0.17, place = 'in', width }) {
  const g = new THREE.Group(), glass = darkGlass(round ? 0.7 : 0.6), coat = enamel()
  const base = new THREE.Mesh(round ? disc() : slab(1, 1, 0.13, 0.06), glass.m)
  base.scale.setScalar(round ? size / 1.93 : size)
  base.renderOrder = 3
  const logo = new THREE.Mesh(shape, coat.m), box = shape.boundingBox
  const inner = place === 'in' ? 0.5 : round ? 0.56 : 0.62, k = Math.min((size * inner * 1.2) / (box.max.x - box.min.x), (size * inner) / (box.max.y - box.min.y))
  logo.scale.setScalar(k)
  logo.position.set(0, (-(box.max.y - box.min.y) * k) / 2 + (place === 'in' ? size * 0.09 : 0), size * 0.07 + 0.03)
  logo.renderOrder = 4
  g.add(base, logo)
  let name = null
  if (label) {
    name = words(label, { height: text, weight: 620, width: width ?? Infinity })
    if (place === 'in') name.position.set(0, -size * 0.355, size * 0.075)
    else if (place === 'right') name.position.set(size * 0.62 + name.userData.size[0] / 2, 0, 0.05)
    else if (place === 'above') name.position.set(0, size * 0.62 + name.userData.size[1] / 2, 0.05)
    else if (place === 'left') name.position.set(-size * 0.62 - name.userData.size[0] / 2, 0, 0.05)
    else name.position.set(0, -size * 0.5 - text * 0.95, 0.05)
    name.renderOrder = 5
    g.add(name)
  }
  return { g, base, logo, name, lit: glass.lit, tint: glass.tint, lift: coat.lift }
}
