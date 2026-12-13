import * as THREE from 'three'
import { SVGLoader } from 'three/addons/loaders/SVGLoader.js'
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js'

// Turns a logo file into one solid object: centred, standing on y = 0.
export async function loadLogos(names) {
  const list = await Promise.all(names.map(async (n) => [n, await (await fetch(`/icons/${n}.svg`)).text()]))
  return Object.fromEntries(list)
}

// Gradients are painted point by point. Each one gets a stand-in colour so its shapes can be found later.
function gradients(svg) {
  const found = {}
  const text = svg.replace(/fill="url\(#([^)]+)\)"/g, (all, id) => {
    const m = svg.match(new RegExp(`<linearGradient([^>]*id="${id}"[^>]*)>([\\s\\S]*?)</linearGradient>`))
    if (!m) return all
    const stand = `#fe00${(Object.keys(found).length + 16).toString(16)}`
    const n = (k) => parseFloat(m[1].match(new RegExp(`${k}="([^"]+)"`))[1]) / 100
    found[stand] = {
      from: [n('x1'), n('y1')], to: [n('x2'), n('y2')],
      stops: [...m[2].matchAll(/<stop([^>]*)>/g)].map(([, t]) => [parseFloat(t.match(/offset="([^"]+)"/)?.[1] ?? 0) / 100, new THREE.Color().setStyle(t.match(/stop-color="([^"]+)"/)[1])]),
    }
    return `fill="${stand}"`
  })
  return { text, found }
}

function paint({ from, to, stops }, u, v, out) {
  const dx = to[0] - from[0], dy = to[1] - from[1]
  const t = Math.min(1, Math.max(0, ((u - from[0]) * dx + (v - from[1]) * dy) / (dx * dx + dy * dy)))
  const i = Math.max(1, stops.findIndex(([o]) => o >= t)), [a, A] = stops[i - 1], [b, B] = stops[i]
  return out.copy(A).lerp(B, Math.min(1, Math.max(0, (t - a) / (b - a || 1))))
}

const length = (points) => points.reduce((sum, p, i) => sum + p.distanceTo(points[(i + 1) % points.length]), 0)

export function solidLogo(svg, { width, height, depth = 0.075, bevel = 0.011, white = false, light = false }) {
  const [, , w, h] = svg.match(/viewBox="([^"]+)"/)[1].split(/\s+/).map(Number)
  const k = Math.min(width / w, height / h)
  const { text, found } = gradients(svg)
  const { paths } = new SVGLoader().parse(text)
  const parts = []
  for (const path of paths) {
    const { fill, fillOpacity } = path.userData.style
    if (!fill || fill === 'none' || fillOpacity === 0) continue
    const shapes = path.toShapes()
    if (!shapes.length) continue
    // Round the edges less on thin strokes, or they would close up.
    let area = 0, edge = 0
    for (const s of shapes) {
      const { shape, holes } = s.extractPoints(8)
      area += Math.abs(THREE.ShapeUtils.area(shape)) - holes.reduce((n, h) => n + Math.abs(THREE.ShapeUtils.area(h)), 0)
      edge += length(shape) + holes.reduce((n, h) => n + length(h), 0)
    }
    const inset = Math.min((bevel * 0.45) / k, ((2 * area) / edge) * 0.14)
    const g = new THREE.ExtrudeGeometry(shapes, { depth: depth / k, bevelThickness: inset * 2.2, bevelSize: inset, bevelOffset: -inset, bevelSegments: 3, curveSegments: 10 })
    g.translate(0, 0, bevel / k - inset * 2.2) // keep every front face level
    const colour = new THREE.Color().setStyle(fill)
    if (white) colour.set('#f2f4f7')
    else if (light && colour.getHSL({}).l < 0.4) colour.offsetHSL(0, 0, 0.26)
    else if (colour.getHSL({}).l < 0.08) colour.set('#1b1d20')
    const n = g.attributes.position.count
    const c = new Float32Array(n * 3)
    if (found[fill]) {
      g.computeBoundingBox()
      const { min, max } = g.boundingBox, p = g.attributes.position
      for (let i = 0; i < n; i++) paint(found[fill], (p.getX(i) - min.x) / (max.x - min.x), (p.getY(i) - min.y) / (max.y - min.y), colour).toArray(c, i * 3)
    } else for (let i = 0; i < n; i++) colour.toArray(c, i * 3)
    g.setAttribute('color', new THREE.BufferAttribute(c, 3))
    g.deleteAttribute('uv')
    parts.push(g)
  }
  // Shapes drawn later sit a hair in front, as they do in the flat logo.
  parts.forEach((g, i) => g.translate(0, 0, (Math.min(0.004, 0.02 / parts.length) * i) / k))
  const g = mergeGeometries(parts)
  g.scale(k, -k, k)
  // Flipping upside down also flips the faces, so turn them back.
  const p = g.attributes
  for (const a of [p.position, p.normal, p.color]) for (let i = 0; i < a.count; i += 3) for (let c = 0; c < 3; c++) { const t = a.array[i * 3 + c]; a.array[i * 3 + c] = a.array[(i + 2) * 3 + c]; a.array[(i + 2) * 3 + c] = t }
  g.computeBoundingBox()
  const b = g.boundingBox
  g.translate(-(b.min.x + b.max.x) / 2, -b.min.y, -(b.min.z + b.max.z) / 2)
  g.computeBoundingBox()
  return g
}
