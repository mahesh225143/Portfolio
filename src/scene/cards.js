import * as THREE from 'three'
import { projects } from '../content.js'

// Project screens. Each one is drawn from the project's real steps: its systems, its labels and how they connect.
export const CARD = { w: 3.2, h: 2 }
const W = 1280, H = 800
const LOOKS = {
  acknowledgements: { paper: '#d3261b', ink: '#fff3df', line: '#ffd9b0', disc: '#fff6e8', tag: '#1d0a08' },
  wbs: { paper: '#f5ead2', ink: '#151a3a', line: '#2f59d9', disc: '#ffffff', tag: '#151a3a' },
  salesforce: { paper: '#1469e0', ink: '#f3f9ff', line: '#d5ecff', disc: '#ffffff', tag: '#f3f9ff' },
  integration: { paper: '#231456', ink: '#efe6ff', line: '#b394ff', disc: '#f6f1ff', tag: '#efe6ff' },
  shop: { paper: '#0c0d12', ink: '#ffd64d', line: '#ffd64d', disc: '#fffaf0', tag: '#f6f1e2' },
  tasks: { paper: '#0e5a3d', ink: '#eafbe2', line: '#a8f0bd', disc: '#fbfff6', tag: '#eafbe2' },
}
// Where each system stands on the screen, and which ones are joined.
const PLANS = {
  acknowledgements: [[[240, 560], [640, 500], [1040, 560]], [[0, 1], [1, 2]]],
  wbs: [[[240, 500], [640, 575], [1040, 500]], [[0, 1], [1, 2]]],
  salesforce: [[[240, 560], [640, 500], [1040, 560]], [[0, 1], [1, 2]]],
  integration: [[[170, 540], [460, 600], [750, 520], [1090, 345], [1090, 610]], [[0, 1], [1, 2], [2, 3], [2, 4]]],
  shop: [[[150, 500], [380, 610], [610, 500], [840, 610], [1110, 360], [1110, 610]], [[0, 1], [1, 2], [2, 3], [3, 4], [3, 5]]],
  tasks: [[[230, 590], [520, 450], [830, 590], [1100, 420]], [[0, 1], [1, 2], [2, 3], [3, 0]]],
}
const SERIF = '"Newsreader Variable"', SANS = '"Mona Sans Variable"'

async function picture(name, ink) {
  let svg = await (await fetch(`/icons/${name}.svg`)).text()
  const [, , w, h] = svg.match(/viewBox="([^"]+)"/)[1].split(/\s+/).map(Number)
  if (name.startsWith('ui-')) svg = svg.replace(/fill="(?!none)[^"]*"/g, `fill="${ink}"`).replace('<svg', `<svg fill="${ink}"`)
  svg = svg.replace(/<svg([^>]*)>/, (_, a) => `<svg${a.replace(/\s(width|height)="[^"]*"/g, '')} width="${w}" height="${h}">`)
  const i = new Image()
  i.src = `data:image/svg+xml;charset=utf-8,${encodeURIComponent(svg)}`
  await i.decode()
  return [i, w / h]
}

const wrap = (g, text, width) => { const out = ['']; for (const w of text.split(' ')) { const t = `${out.at(-1)} ${w}`.trim(); if (g.measureText(t).width > width && out.at(-1)) out.push(w); else out[out.length - 1] = t } return out }

export async function drawPoster(project) {
  const look = LOOKS[project.id], [spots, joins] = PLANS[project.id], c = document.createElement('canvas'), m = document.createElement('canvas')
  c.width = W; c.height = H; m.width = W / 2; m.height = H / 2
  const g = c.getContext('2d'), k = m.getContext('2d'), R = spots.length > 5 ? 66 : 78
  const pics = await Promise.all(project.flow.map(([n]) => picture(n, '#1b2148')))
  g.fillStyle = look.paper; g.fillRect(0, 0, W, H)
  const glow = g.createRadialGradient(W * 0.75, 0, 0, W * 0.75, 0, W * 0.9); glow.addColorStop(0, 'rgba(255,255,255,.16)'); glow.addColorStop(1, 'rgba(0,0,0,.14)')
  g.fillStyle = glow; g.fillRect(0, 0, W, H)
  g.fillStyle = look.ink; g.textBaseline = 'alphabetic'
  g.font = `500 118px ${SERIF}`; g.letterSpacing = '-3px'
  const room = project.id === 'integration' ? 860 : project.id === 'shop' ? 880 : 1120
  wrap(g, project.title, room).forEach((t, i) => g.fillText(t, 64, 150 + i * 112))
  g.letterSpacing = '0px'
  // the lines: drawn once for the eye, and once in a second picture that says how far along the journey each point is
  const depth = [0]; joins.forEach(([a, b]) => { if (depth[b] === undefined) depth[b] = depth[a] + 1 })
  const steps = Math.max(...joins.map(([a]) => depth[a])) + 1
  k.fillStyle = '#000'; k.fillRect(0, 0, W / 2, H / 2); k.lineCap = 'round'
  joins.forEach(([a, b]) => {
    const [x0, y0] = spots[a], [x3, y3] = spots[b], back = x3 < x0, dy = back ? 120 : 0, n = 60
    const at = (t) => { const u = 1 - t, x1 = back ? x0 : x0 + (x3 - x0) * 0.5, y1 = y0 + (back ? 190 : 0), x2 = back ? x3 : x0 + (x3 - x0) * 0.5, y2 = y3 + (back ? 190 : 0); return [u ** 3 * x0 + 3 * u * u * t * x1 + 3 * u * t * t * x2 + t ** 3 * x3, u ** 3 * y0 + 3 * u * u * t * y1 + 3 * u * t * t * y2 + t ** 3 * y3 - dy * 0] }
    g.strokeStyle = look.line; g.globalAlpha = 0.75; g.lineWidth = 4; g.beginPath(); for (let i = 0; i <= n; i++) g.lineTo(...at(i / n)); g.stroke(); g.globalAlpha = 1
    k.lineWidth = 9
    for (let i = 0; i < n; i++) { const s = (depth[a] + i / n) / steps; k.strokeStyle = `rgb(${Math.round(s * 255)},255,0)`; k.beginPath(); k.moveTo(...at(i / n).map((v) => v / 2)); k.lineTo(...at((i + 1.2) / n).map((v) => v / 2)); k.stroke() }
  })
  spots.forEach(([x, y], i) => {
    const [pic, ratio] = pics[i], s = R * 1.06, w = ratio > 1 ? s : s * ratio, h = ratio > 1 ? s / ratio : s
    g.save(); g.shadowColor = 'rgba(0,0,0,.28)'; g.shadowBlur = 34; g.shadowOffsetY = 14; g.fillStyle = look.disc; g.beginPath(); g.arc(x, y, R, 0, 7); g.fill(); g.restore()
    k.fillStyle = '#000'; k.beginPath(); k.arc(x / 2, y / 2, R / 2, 0, 7); k.fill()
    g.drawImage(pic, x - w / 2, y - h / 2, w, h)
    g.fillStyle = look.ink; g.font = `600 27px ${SANS}`; g.textAlign = 'center'; g.fillText(project.flow[i][1], x, y + R + 42)
  })
  g.textAlign = 'left'
  return { art: c, way: m, line: look.line, steps }
}

export async function makeCards() {
  const arts = await Promise.all(projects.map(drawPoster))
  const shape = new THREE.PlaneGeometry(CARD.w, CARD.h, 24, 1)
  return projects.map((p, i) => {
    const art = new THREE.CanvasTexture(arts[i].art), way = new THREE.CanvasTexture(arts[i].way)
    art.colorSpace = THREE.SRGBColorSpace; art.anisotropy = 8; way.generateMipmaps = false; way.minFilter = THREE.LinearFilter
    const uniforms = { art: { value: art }, way: { value: way }, tint: { value: new THREE.Color(arts[i].line) }, uGo: { value: 0 }, uLight: { value: 1 }, uShow: { value: 1 }, uBend: { value: 0 }, uFloor: { value: 0 } }
    const make = (mirror) => new THREE.Mesh(shape, new THREE.ShaderMaterial({
      uniforms: { ...uniforms, uMirror: { value: mirror ? 1 : 0 } }, side: THREE.DoubleSide, depthWrite: !mirror,
      blending: THREE.CustomBlending, blendSrc: THREE.SrcAlphaFactor, blendDst: THREE.OneMinusSrcAlphaFactor, transparent: false, // drawn early, so the glass can bend it
      vertexShader: /* glsl */ `varying vec2 v; varying float vY; uniform float uBend;
        void main() { v = uv; vec3 p = position; p.z += p.x * p.x * uBend; vec4 w = modelMatrix * vec4(p, 1.0); vY = w.y; gl_Position = projectionMatrix * viewMatrix * w; }`,
      fragmentShader: /* glsl */ `varying vec2 v; varying float vY; uniform sampler2D art, way; uniform vec3 tint; uniform float uGo, uLight, uShow, uMirror, uFloor;
        void main() {
          vec2 s = vec2(${CARD.w.toFixed(2)}, ${CARD.h.toFixed(2)}), p = abs((v - 0.5) * s) - s * 0.5 + 0.09;
          float d = length(max(p, 0.0)) + min(max(p.x, p.y), 0.0) - 0.09, f = fwidth(d), a = smoothstep(f, -f, d) * uShow;
          if (a < 0.01) discard;
          vec3 c = texture2D(art, v).rgb; vec2 t = texture2D(way, v).rg;
          float q = uGo - t.r / max(t.g, 0.02), on = t.g * step(0.0, q) * exp(-max(q, 0.0) * 14.0);
          c = mix(c, tint, on * 0.9) + tint * on * 1.1;
          c *= uLight; c += vec3(0.5, 0.65, 1.0) * smoothstep(0.03, 0.0, abs(d + 0.008)) * 0.12;
          if (uMirror > 0.5) { float deep = uFloor - vY; a *= 0.3 * exp(-deep * 2.6); c *= 0.8; }
          gl_FragColor = vec4(c * 0.94, a);
        }`,
    }))
    const g = new THREE.Group(), face = make(false), back = make(true)
    g.add(face)
    return { id: p.id, g, face, back, uniforms, steps: arts[i].steps }
  })
}
