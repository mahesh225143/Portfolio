// Where each stop stands in the dark, and how the camera looks at it.
// `at` is the middle of the view, `w` and `h` are what must fit in the free part of the window (`free`: left,
// right, top, bottom as fractions), `turn` and `lift` are the camera's angle.
export const PLACES = {
  hero: [0, 0, 0], tools: [0, 0, -50],
  acknowledgements: [-7, 2, -92], wbs: [8, -2, -126], salesforce: [-6, -3, -160], integration: [7, 3, -194], shop: [-7, 1, -228], tasks: [6, -2, -262],
  certificates: [0, 2, -298], contact: [0, 0, -345],
}
export const FOV = 30

const VIEWS = {
  wide: {
    hero: { at: [0, 0, 0], w: 6.4, h: 6.5, turn: 0, lift: 0, free: [0.4, 0.98, 0.0, 0.9] },
    tools: { at: [0, 0, 0], w: 15.6, h: 4.75, turn: 0, lift: 0, free: [0.03, 0.97, 0.1, 0.69] },
    acknowledgements: { at: [0, 0, 0], w: 9.6, h: 3.6, turn: 0.34, lift: 0.1, free: [0.05, 0.95, 0.12, 0.62] },
    wbs: { at: [0, 0, 0], w: 9.6, h: 4, turn: -0.12, lift: -0.16, free: [0.05, 0.95, 0.11, 0.62] },
    salesforce: { at: [0, 0, 0], w: 9, h: 3.6, turn: -0.5, lift: 0.08, free: [0.05, 0.95, 0.12, 0.62] },
    integration: { at: [0, 0, 0], w: 10.6, h: 4.6, turn: 0.16, lift: 0.06, free: [0.05, 0.95, 0.1, 0.63] },
    shop: { at: [0, 0, 0], w: 11.6, h: 4.5, turn: -0.2, lift: 0.14, free: [0.05, 0.95, 0.1, 0.63] },
    tasks: { at: [0, 0, 0], w: 9, h: 4.5, turn: 0.28, lift: 0.12, free: [0.05, 0.95, 0.1, 0.63] },
    certificates: { at: [0, 0, 0], w: 12, h: 3.6, turn: 0.2, lift: 0.04, free: [0.04, 0.96, 0.12, 0.72] },
    contact: { at: [0, 0, 0], w: 8.2, h: 7.7, turn: 0, lift: 0, free: [0.02, 0.98, 0.02, 0.98] },
  },
  tall: {
    hero: { at: [0, 0, 0], w: 6.7, h: 6.3, turn: 0, lift: 0, free: [0.02, 1.02, 0.27, 0.74] },
    tools: { at: [0, 0, 0], w: 5.9, h: 9, turn: 0, lift: 0, free: [0.03, 0.97, 0.09, 0.73] },
    acknowledgements: { at: [0, 0, 0], w: 5, h: 5, turn: 0.2, lift: 0.06, free: [0.05, 0.95, 0.1, 0.56] },
    wbs: { at: [0, 0, 0], w: 5, h: 5, turn: -0.14, lift: -0.06, free: [0.05, 0.95, 0.1, 0.56] },
    salesforce: { at: [0, 0, 0], w: 5, h: 5, turn: -0.22, lift: 0.06, free: [0.05, 0.95, 0.1, 0.56] },
    integration: { at: [0, -0.1, 0], w: 5, h: 5.9, turn: 0.12, lift: 0.05, free: [0.05, 0.95, 0.1, 0.57] },
    shop: { at: [0, -0.1, 0], w: 5, h: 5.9, turn: -0.12, lift: 0.08, free: [0.05, 0.95, 0.1, 0.59] },
    tasks: { at: [0, 0.1, 0], w: 5, h: 5.7, turn: 0.16, lift: 0.08, free: [0.05, 0.95, 0.1, 0.58] },
    certificates: { at: [0, 0, 0], w: 4.9, h: 7.1, turn: 0.14, lift: 0.03, free: [0.05, 0.95, 0.19, 0.95] },
    contact: { at: [0, 0, 0], w: 6.5, h: 6.6, turn: 0, lift: 0, free: [-0.1, 1.1, 0.14, 0.78] },
  },
}

// Sideways phones: the 3D on the left, the words on the right.
const LEFT = [0.03, 0.54, 0.16, 0.92]
VIEWS.low = {
  ...VIEWS.wide,
  hero: { at: [0, 0, 0], w: 6.4, h: 6.3, turn: 0, lift: 0, free: [0.16, 0.6, 0.12, 1] },
  tools: { ...VIEWS.wide.tools, free: [0.03, 0.97, 0.21, 0.7] },
  ...Object.fromEntries(['acknowledgements', 'wbs', 'salesforce', 'integration', 'shop', 'tasks'].map((id) => [id, { ...VIEWS.tall[id], free: LEFT }])),
  certificates: { ...VIEWS.wide.certificates, free: [0.04, 0.96, 0.15, 0.7] },
  contact: { ...VIEWS.wide.contact, w: 5.6, h: 5.6 },
}

// Turns a view into a camera pose: target, distance (as a logarithm), angles and lens shift.
export function pose(id, size, shape) {
  const aspect = size.width / size.height, v = VIEWS[shape][id], [l, r, , b] = v.free, t = Math.max(v.free[2], id === 'tools' ? 88 / size.height : 0), // clear of the menu
    half = Math.tan((FOV * Math.PI) / 360)
  const far = Math.max(v.w / (2 * half * aspect * (r - l)), v.h / (2 * half * (b - t)))
  return [...PLACES[id].map((n, i) => n + v.at[i]), Math.log(far), v.turn, v.lift, l + r - 1, 1 - t - b]
}

// The road the light follows: [z, x, y, spread, brightness]
export const ROUTE = (() => {
  const road = [[46, -40, -11, 4, 0.8], [26, -24, -6.5, 2.6, 0.9], [12, -11.5, -2.9, 1.6, 1], [4, -3.4, -0.9, 0.95, 1], [0, 0, 0, 0.75, 1.1], [-6, 6.4, 1.5, 1.6, 1.1], [-15, 11, 2.4, 3.4, 1], [-32, 5, 1, 6, 0.8], [-50, 0, -1, 10, 0.3], [-70, 0, -1, 7, 0.8]]
  // Past the tools the road runs straight, so the light streams by in clean lines.
  road.push([-92, 0, -1, 9, 0.7], [-298, 0, -1, 9, 0.7])
  road.push([-330, 0, -1, 5.5, 0.7], [-345, 0, 0, 2.4, 0.9], [-372, 0, 0, 0.5, 1.2], [-420, 0, 0, 0.2, 1])
  return road
})()
