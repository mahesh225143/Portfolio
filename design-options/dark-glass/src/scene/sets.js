import * as THREE from 'three'
import { certificates, projects, toolGroups } from '../content.js'
import { links } from './light.js'
import { emblem, darkGlass, enamel, slab, words } from './parts.js'

export const TOOLS = toolGroups.flatMap((g) => g.tools)
export const LOGOS = [...new Set([...TOOLS.map((t) => t[1]), ...projects.flatMap((p) => p.flow.map((f) => f[0])), ...certificates.map((c) => c[2])])]
export const WHITE = ['github-icon', 'express'] // black logos, shown in white on the dark background
export const LIGHTER = ['mysql-icon', 'webhooks', 'java'] // logos with dark parts, lifted so they show on black

// The colour each system lends to the light that leaves it
const COLOURS = { 'adobe-icon': '#ff3b2f', fusion: '#9a5cff', salesforce: '#19a8f0', webhooks: '#f0508f', react: '#4fd8ff', redux: '#9b6cff', express: '#ffffff', 'nodejs-icon': '#6fd23f', 'mongodb-icon': '#2fd06a', 'ui-reply': '#ffffff', 'ui-done': '#ffffff', 'ui-people': '#59b6ff', 'ui-assets': '#ffb054', 'ui-payment': '#5b8cff' }
const colour = (icon) => new THREE.Color(COLOURS[icon] ?? '#ffffff')

// Where the systems of each project stand: [x, y, z], and which are joined. `ring` is the one the glass ring goes round.
const PLANS = {
  acknowledgements: { wide: [[-3.9, -0.7, 1.8], [0, 0.15, 0], [3.9, 0.85, -1.8]], tall: [[-1.5, 1.75, 0.4], [0.75, 0.1, 0], [-1.2, -1.75, 0.3]], joins: [[0, 1], [1, 2]], ring: 1 },
  wbs: { wide: [[-3.9, 0.95, 0], [0, -0.6, 0.6], [3.9, 0.95, 0]], tall: [[1.4, 1.75, 0], [-0.75, 0.1, 0.3], [1.3, -1.75, 0]], joins: [[0, 1], [1, 2]], ring: 1 },
  salesforce: { wide: [[-3.7, 0.2, -1.2], [0, -0.2, 0], [3.7, 0.2, 1.4]], tall: [[-1.45, 1.8, 0], [0.8, 0.3, 0], [-1, -1.7, 0.3]], joins: [[0, 1], [1, 2]], ring: 1 },
  integration: { wide: [[-4.7, -0.5, 0.6], [-1.75, 0.5, 0], [1.35, -0.15, 0], [4.6, 1.35, -0.6], [4.6, -1.35, 0.6]], tall: [[-1.5, 2.3, 0], [1.45, 1.75, 0], [-0.75, -0.15, 0], [-1.5, -2.3, 0], [1.4, -1.95, 0]], joins: [[0, 1], [1, 2], [2, 3], [2, 4]], ring: 2, beside: true },
  shop: { wide: [[-5, 0.9, 0], [-2.7, -0.75, 0.6], [0, 0.35, 0], [2.6, -0.65, 0.4], [5, 1.2, -0.4], [5.1, -1.35, 0.6]], tall: [[-1.5, 2.35, 0], [1.4, 2.15, 0], [-1.75, 0.35, 0], [0.35, -0.25, 0], [-1.45, -2.2, 0], [1.5, -2.2, 0]], joins: [[0, 1], [1, 2], [2, 3], [3, 4], [3, 5]], ring: 3, beside: true },
  tasks: { wide: [[-3.9, 0.1, 0.8], [0, 1.35, -0.8], [3.9, 0.1, -0.2], [0.1, -1.4, 1]], tall: [[-1.35, 1.75, 0], [1.4, 1.2, 0], [0.15, -0.8, 0], [-1.3, -2.1, 0]], joins: [[0, 1], [1, 2], [2, 3], [3, 0]], ring: 2 },
}

export function toolWall(shapes, tall) {
  const rows = tall ? [4, 4, 4, 4, 4, 3, 3] : [8, 9, 9], pitch = tall ? [1.46, 1.3] : [1.58, 1.58], size = tall ? 1.24 : 1.4
  const set = new THREE.Group(), tiles = []
  let n = 0
  rows.forEach((count, row) => {
    for (let i = 0; i < count; i++, n++) {
      const [name, icon, , short] = TOOLS[n], off = i - (count - 1) / 2
      const e = emblem(shapes[icon], { label: short ?? name, size, text: tall ? 0.2 : 0.175, width: size * 0.92 })
      const a = tall ? 0 : off * 0.092, R = 17 // the wall bends towards you on wide screens
      const rest = new THREE.Vector3(tall ? off * pitch[0] : Math.sin(a) * R, ((rows.length - 1) / 2 - row) * pitch[1], tall ? 0 : (1 - Math.cos(a)) * R * 1.4)
      const hit = new THREE.Mesh(slab(1, 1, 0.13, 0.06), new THREE.MeshBasicMaterial({ visible: false }))
      hit.scale.setScalar(pitch[0] * 0.98); hit.position.copy(rest); hit.userData.icon = icon
      e.tint.value.copy(new THREE.Color(COLOURS[icon] ?? '#cfe0ff'))
      set.add(e.g, hit)
      tiles.push({ ...e, icon, rest, yaw: -a * 1.5, hit, out: 0, turn: 0, order: Math.abs(off) * 0.7 + row * 0.5, wild: [Math.sin(n * 12.9) * 0.5, Math.sin(n * 78.2) * 0.5, Math.sin(n * 37.7) * 0.5] })
    }
  })
  return { set, tiles }
}

export function projectSet(project, shapes, tall, shared) {
  const plan = PLANS[project.id], spots = plan[tall ? 'tall' : 'wide'].map((p) => new THREE.Vector3(...p)), set = new THREE.Group()
  const size = tall ? 1.3 : 1.55
  const nodes = project.flow.map(([icon, label], i) => {
    const e = emblem(shapes[icon], { label, round: true, size: i === plan.ring ? size * 1.12 : size, place: tall && plan.beside && i === plan.ring ? 'right' : tall && project.id === 'tasks' && i === 0 ? 'above' : 'below', text: tall ? 0.25 : 0.235 })
    if (tall && plan.beside && i === plan.ring) e.name.position.x += 0.62
    else if (e.name && i === plan.ring) e.name.position.y -= tall ? 0.5 : 0.84 // clear of the glass ring
    e.tint.value.copy(colour(icon)); e.g.position.copy(spots[i]); set.add(e.g)
    return { ...e, icon, spot: spots[i], flash: 0 }
  })
  // A step that splits in two moves at the same moment.
  const depth = [0]
  plan.joins.forEach(([a, b]) => { if (depth[b] === undefined) depth[b] = depth[a] + 1 })
  const list = plan.joins.map(([a, b], i) => {
    const A = spots[a], B = spots[b], way = B.clone().sub(A).normalize(), r = size * 0.5
    const from = A.clone().addScaledVector(way, r * 0.9), to = B.clone().addScaledVector(way, -r * 0.9), mid = from.clone().add(to).multiplyScalar(0.5)
    mid.y += (i % 2 ? -0.55 : 0.55) * (tall ? 0.5 : 1); mid.z += 0.35
    return { a: from.toArray(), m: mid.toArray(), b: to.toArray(), A: from, M: mid, B: to, order: depth[a], to: colour(project.flow[b][0]).toArray(), from: colour(project.flow[a][0]).toArray(), end: b, start: a }
  })
  const light = links(list, tall ? 10 : 16, shared)
  set.add(light.mesh)
  return { set, nodes, list, light, ring: plan.ring, steps: Math.max(...list.map((l) => l.order)) + 1, size }
}

export function certificateSet(shapes, tall) {
  const set = new THREE.Group()
  const plates = certificates.map(([title, by, icon], i) => {
    const g = new THREE.Group(), glass = darkGlass(0.5), off = i - (certificates.length - 1) / 2, w = tall ? 4.7 : 2.25, h = tall ? 1.22 : 3.3
    const plate = new THREE.Mesh(slab(w, h, 0.1, 0.05), glass.m); plate.renderOrder = 3
    const coat = enamel(), logo = new THREE.Mesh(shapes[icon], coat.m), b = shapes[icon].boundingBox, k = (tall ? 0.56 : 0.78) / Math.max(b.max.x - b.min.x, b.max.y - b.min.y)
    logo.scale.setScalar(k); logo.renderOrder = 4
    const split = title.replace('Adobe Workfront ', 'Adobe Workfront|').replace('Agentforce ', 'Agentforce|').replace('AI ', 'AI|').replace('Cloud ', 'Cloud|').split('|')
    const name = words(split, { height: tall ? 0.29 : 0.265, weight: 680, align: 'left', px: 88, width: tall ? 3.4 : 1.94, gap: 1.08 }), maker = words(by, { height: tall ? 0.22 : 0.19, weight: 500, colour: '#b9bec6', align: 'left' })
    name.renderOrder = maker.renderOrder = 5
    const left = (m, x, y) => m.position.set(x + m.userData.size[0] / 2, y, 0.07)
    if (tall) { logo.position.set(-w / 2 + 0.62, (-(b.max.y - b.min.y) * k) / 2, 0.06); left(name, -w / 2 + 1.2, 0.12); left(maker, -w / 2 + 1.2, -0.4) }
    else { logo.position.set(-w / 2 + 0.2 + ((b.max.x - b.min.x) * k) / 2, 0.62, 0.06); left(name, -w / 2 + 0.17, -0.62); left(maker, -w / 2 + 0.17, -1.32) }
    g.add(plate, logo, name, maker)
    const rest = tall ? new THREE.Vector3(0, -off * 1.42, 0) : new THREE.Vector3(off * 2.52, 0, Math.abs(off) * -0.15 + off * 0.1)
    set.add(g)
    return { g, rest, yaw: tall ? 0 : 0.34, lit: glass.lit, i }
  })
  return { set, plates }
}
