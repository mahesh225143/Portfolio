import { useEffect, useMemo, useRef, useState } from 'react'
import { Canvas, useFrame, useThree } from '@react-three/fiber'
import * as THREE from 'three'
import { projects } from '../content.js'
import { FOV, PLACES, pose, ROUTE } from './journey.js'
import { longLight } from './light.js'
import { DROPS, liquidMetal } from './liquid.js'
import { loadLogos, solidLogo } from './logo.js'
import { FONT, words } from './parts.js'
import { makePicture } from './post.js'
import { glassRing } from './ring.js'
import { certificateSet, LIGHTER, LOGOS, projectSet, toolWall, WHITE } from './sets.js'
import { studioLight } from './studio.js'

const clamp = (x) => Math.min(1, Math.max(0, x))
const smooth = (a, b, x) => { const t = clamp((x - a) / (b - a)); return t * t * (3 - 2 * t) }
const ease = (t) => t * t * t * (t * (t * 6 - 15) + 10)
const mix = (a, b, t) => a + (b - a) * t
const STEP = 1.35 // seconds for a drop to travel between two systems

function build(gl, { shapes, shape, light }) {
  const tall = shape === 'tall', stack = shape !== 'wide' // `stack`: not much width, so things go above each other
  const scene = new THREE.Scene(), studio = studioLight(gl)
  scene.background = new THREE.Color('#040507')
  const shared = { uTime: { value: 0 }, uPixel: { value: 0.001 }, uWarp: { value: 0 }, uLens: { value: new THREE.Vector2() } }
  const trails = longLight(ROUTE, light ? 70 : 112, shared), ring = glassRing(), liquid = liquidMetal()
  scene.add(trails.mesh, ring.mesh, liquid.mesh)
  const name = (stack ? ['Mahesh', 'Kumar', 'Pallagani'] : ['Mahesh Kumar', 'Pallagani']).map((t) => {
    const m = words(t, { px: stack ? 260 : 300, height: 1, weight: 780, stretch: 'expanded', track: -0.045, opaque: true, colour: '#eceef1' })
    m.renderOrder = 1; scene.add(m)
    return m
  })
  const put = (id, set) => { set.position.set(...PLACES[id]); scene.add(set); return set }
  const wall = toolWall(shapes, tall), plates = certificateSet(shapes, tall)
  put('tools', wall.set); put('certificates', plates.set)
  const works = Object.fromEntries(projects.map((p) => { const w = projectSet(p, shapes, stack, shared); put(p.id, w.set); return [p.id, w] }))
  // Each material mirrors the studio at its own strength, and the studio can turn.
  const spin = new THREE.Euler()
  const mirror = (m) => { if (m?.isMeshStandardMaterial) { m.envMap = studio.texture; m.envMapRotation = spin } }
  scene.traverse((o) => mirror(o.material)); mirror(ring.simple)
  return {
    scene, spin, shared, trails, ring, liquid, name, wall, plates, works,
    dispose() {
      const seen = new Set()
      scene.traverse((o) => { o.geometry?.dispose(); for (const m of [o.material].flat()) if (m && !seen.has(m)) { seen.add(m); m.map?.dispose(); m.dispose() } })
      trails.dispose(); studio.dispose()
    },
  }
}

const bez = (l, t, out) => out.set(0, 0, 0).addScaledVector(l.A, (1 - t) ** 2).addScaledVector(l.M, 2 * t * (1 - t)).addScaledVector(l.B, t * t)

function Scene({ shapes, ids, tour, chosen, onChoose, onHover, still, shape, light, onReady, onSlow, stop }) {
  const tall = shape === 'tall', low = shape === 'low', small = tall || low
  const { gl, camera, size, viewport } = useThree()
  const world = useMemo(() => build(gl, { shapes, shape, light }), [gl, shapes, shape, light])
  const picture = useMemo(() => makePicture(gl, world.scene, camera, world.ring), [gl, world, camera])
  const at = useRef({ s: null, t: 0, x: 0, y: 0, px: 0, py: 0, hover: null, warp: 0, frames: 0, slow: 0, queue: [], shown: 0, began: 0, id: '', drops: Array.from({ length: DROPS }, () => new THREE.Vector4()) })
  const live = useRef({})
  live.current = { stop, onChoose, onHover }

  useEffect(() => {
    const ratio = gl.getPixelRatio()
    gl.toneMapping = THREE.NoToneMapping
    picture.setSize(Math.round(size.width * ratio), Math.round(size.height * ratio))
  }, [gl, picture, size, viewport.dpr])
  useEffect(() => () => { picture.dispose(); world.dispose() }, [picture, world])

  // Prepares every stop while the first one is on screen, so the flight never stalls.
  useEffect(() => {
    picture.prepare()
    const maps = new Set()
    world.scene.traverse((o) => o.material?.map && maps.add(o.material.map))
    at.current.queue = [...maps]
  }, [picture, world])

  const poses = useMemo(() => ids.map((i) => pose(i, size, shape)), [ids, size, shape])

  // The name fills the window on the first screen, whatever its shape.
  const lines = useMemo(() => {
    const [, , , d, , , sx, sy] = poses[0], deep = 2.6, D = Math.exp(d) + deep, hh = D * Math.tan((FOV * Math.PI) / 360), hw = hh * (size.width / size.height)
    const edge = tall ? 0.9 : 1 - (2 * Math.min(72, Math.max(20, size.width * 0.04))) / size.width
    const wide = Math.max(...world.name.map((m) => m.userData.size[0])), k = Math.min(((low ? 1.04 : 2 * edge) * hw) / wide, (tall ? 0.3 : low ? 0.48 : 0.5) * hh)
    return world.name.map((m, i) => {
      const w = m.userData.size[0] * k, y = tall ? 0.7 - i * ((k * 0.96) / hh) : low ? (0.96 * k) / hh - 0.1 - i * ((k * 0.96) / hh) : 0.45 - i * ((k * 0.98) / hh)
      const side = small || i === 0 ? -edge * hw + w / 2 : edge * hw - w / 2
      return { k, x: side - sx * hw, y: (y - sy) * hh, z: -deep, way: i % 2 ? 1 : -1 }
    })
  }, [poses, size, tall, low, small, world])

  useEffect(() => {
    const ray = new THREE.Raycaster(), p = new THREE.Vector2(), a = at.current
    const what = (e) => {
      if (ids[live.current.stop] !== 'tools' || e.target.closest?.('a, button')) return null
      ray.setFromCamera(p.set((e.clientX / size.width) * 2 - 1, 1 - (e.clientY / size.height) * 2), camera)
      return ray.intersectObjects(world.wall.tiles.map((t) => t.hit))[0]?.object.userData.icon ?? null
    }
    const move = (e) => {
      if (e.pointerType === 'touch') return
      a.px = (e.clientX / size.width) * 2 - 1; a.py = (e.clientY / size.height) * 2 - 1
      const h = what(e)
      if (h !== a.hover) { a.hover = h; live.current.onHover(h); document.documentElement.style.cursor = h ? 'pointer' : '' }
    }
    const click = (e) => { const w = what(e); if (w) live.current.onChoose(w) }
    window.addEventListener('pointermove', move, { passive: true }); window.addEventListener('click', click)
    return () => { window.removeEventListener('pointermove', move); window.removeEventListener('click', click); document.documentElement.style.cursor = '' }
  }, [camera, ids, size, world])

  const tmp = useMemo(() => ({ v: new THREE.Vector3(), w: new THREE.Vector3(), q: new THREE.Vector4() }), [])

  useFrame((_, delta) => {
    const a = at.current, dt = Math.min(0.05, delta), settle = (rate) => (still ? 1 : 1 - Math.exp(-dt * rate))
    a.t += still ? 0 : dt
    const t = still ? 2.4 : a.t
    a.shown = still ? 1 : Math.min(1, a.shown + Math.min(0.12, delta) / 1.9) // the first picture builds itself

    // ---- camera: rests at each stop and rushes along the light between them
    const want = tour.current
    const before = a.s ?? want
    if (a.s === null || still || Math.abs(want - a.s) > 2.5) a.s = want
    else a.s += (want - a.s) * settle(6)
    const i = Math.min(ids.length - 2, Math.floor(a.s)), raw = a.s - i, k = still ? Math.round(raw) : ease(raw), A = poses[i], B = poses[i + 1]
    const [x, y, z, d, turn, lift, sx, sy] = A.map((v, n) => mix(v, B[n], k))
    const flight = still ? 0 : Math.sin(Math.PI * k)
    a.warp += ((still ? 0 : clamp(Math.abs(a.s - before) / Math.max(dt, 0.001) / 1.1)) * flight - a.warp) * settle(5)
    a.x += ((still ? 0 : a.px) - a.x) * settle(3.5); a.y += ((still ? 0 : a.py) - a.y) * settle(3.5)
    const yaw = turn + a.x * 0.075, up = lift - a.y * 0.045, away = Math.exp(d)
    camera.position.set(x + away * Math.sin(yaw) * Math.cos(up), y + away * Math.sin(up), z + away * Math.cos(yaw) * Math.cos(up))
    camera.lookAt(x, y, z); camera.rotateZ(a.warp * 0.12 * (i % 2 ? -1 : 1))
    camera.fov = FOV + flight * 26
    world.shared.uPixel.value = (Math.tan((camera.fov * Math.PI) / 360) / (size.height * gl.getPixelRatio())) * 2 // threads are never thinner than the screen can draw
    camera.updateProjectionMatrix()
    camera.projectionMatrix.elements[8] = -sx; camera.projectionMatrix.elements[9] = -sy
    camera.projectionMatrixInverse.copy(camera.projectionMatrix).invert(); camera.updateMatrixWorld()

    const near = Math.round(a.s), id = ids[near], rel = (n) => a.s - ids.indexOf(n), here = (n, from = 0.62, full = 0.22) => 1 - smooth(full, from, Math.abs(rel(n)))
    if (a.id !== id) { a.id = id; a.began = a.t }
    const { shared, trails, ring, liquid, wall, plates, works } = world
    shared.uTime.value = t; shared.uWarp.value = a.warp
    trails.uniforms.uFrom.value = camera.position.z + 1; trails.uniforms.uSpan.value = 78
    trails.uniforms.uPower.value = (id === 'hero' ? smooth(0.05, 0.7, a.shown) * 1.15 : id === 'tools' ? 0.2 : id === 'contact' ? 0.8 : 0.34) + flight * 0.75

    // ---- the name: slides together at the start, and parts as the camera flies through it
    const gone = clamp(rel('hero') / 0.5)
    world.name.forEach((m, n) => {
      const l = lines[n], open = still ? 0 : (1 - ease(clamp(a.shown * 1.25 - n * 0.12))) * 0.35 + ease(gone) * 1.5
      m.position.set(l.x + l.way * open * 7, l.y, l.z); m.scale.setScalar(l.k)
      m.visible = gone < 1; m.material.opacity = clamp(a.shown * 1.6 - n * 0.15) * (1 - smooth(0.35, 0.95, gone))
    })

    // ---- the glass ring: on the first screen, round one system in each project, and at the end
    const work = works[id], place = PLACES[id === 'tools' && a.s < 1 ? 'hero' : id] ?? PLACES.hero, R = ring.mesh
    ring.uniforms.uTime.value = t
    if (id === 'hero' || (id === 'tools' && a.s < 1)) {
      const grow = still ? 1 : ease(clamp(a.shown * 1.15))
      R.position.set(0, 0, 0); R.scale.setScalar(2.5 * mix(0.55, 1, grow)); ring.uniforms.uTube.value = 0.25; ring.uniforms.uLobe.value = 0.3
      R.rotation.set(0.32 + a.y * 0.16 + Math.sin(t * 0.21) * 0.06, mix(-0.62, 0, smooth(0.1, 0.9, gone)) + a.x * 0.22 + (1 - grow) * 2.2 + Math.sin(t * 0.17) * 0.1, t * 0.06)
      R.visible = true
    } else if (work) {
      const p = here(id), node = work.nodes[work.ring]
      R.position.set(...place).add(node.spot); R.scale.setScalar(work.size * 0.87 * ease(p) + 0.0001); ring.uniforms.uTube.value = 0.17; ring.uniforms.uLobe.value = 0.34
      R.rotation.set(Math.sin(t * 0.5) * 0.24, 0.3 + Math.sin(t * 0.37) * 0.35 + (1 - p) * 3, t * 0.3)
      R.visible = p > 0.01
    } else if (id === 'contact') {
      R.position.set(...place); R.scale.setScalar(3.35); ring.uniforms.uTube.value = 0.155; ring.uniforms.uLobe.value = 0.36
      R.rotation.set(a.y * 0.12, a.x * 0.16, t * 0.08); R.visible = true
    } else R.visible = false

    // ---- tools
    const tp = here('tools', 0.8, 0.12), td = rel('tools')
    wall.set.visible = tp > 0.005
    if (wall.set.visible) wall.tiles.forEach((e, n) => {
      const on = id === 'tools' && chosen === e.icon, aim = on ? 1 : 0
      e.out += (aim - e.out) * settle(8); e.turn += ((on && !still ? Math.PI * 2 : 0) - e.turn) * settle(4)
      if (!on && e.out < 0.03) e.turn = 0
      const p = ease(clamp(tp * 1.7 - e.order * 0.13)), far = 1 - p, r = e.rest, wave = still ? 0 : Math.sin(t * 0.9 - r.x * 0.55 + r.y * 0.7)
      const keep = small ? 0 : e.out // the tool that steps forward also moves in, so it stays inside the window
      e.g.position.set(r.x * (1 - keep * 0.05) * (1 + far * (td > 0 ? 2.6 : 0.4)) + e.wild[0] * far * 8, r.y * (1 - keep * 0.22) * (1 + far * (td > 0 ? 3 : 0.4)) + e.wild[1] * far * 7, r.z + (td > 0 ? 9 : -22) * far + e.wild[2] * far * 8 + e.out * (small ? 0.9 : 2) + wave * 0.07)
      e.g.rotation.set(e.wild[1] * far * 5 - a.y * 0.16 * (1 - e.out) + wave * 0.035, e.yaw * (1 - e.out) + e.wild[0] * far * 7 + a.x * 0.2 + e.turn, e.wild[2] * far * 3)
      e.g.scale.setScalar(Math.max(0.001, mix(0.5, 1, p)) * (1 + e.out * (tall ? 0.16 : 0.12)))
      const sweep = still ? 0 : Math.exp(-0.5 * (((t * 3.2 - r.x + r.y * 0.6 + 60) % 30) - 15) ** 2) // a band of light that crosses the wall
      e.lit.value += (e.out * 0.9 + sweep * 0.35 - e.lit.value) * settle(10)
    })

    // ---- projects
    let go = 0
    for (const pr of projects) {
      const w = works[pr.id], p = here(pr.id, 0.66, 0.16)
      w.set.visible = p > 0.005
      if (!w.set.visible) continue
      const active = id === pr.id, loop = w.steps * STEP + 2.3, now = active ? (a.t - a.began) % loop : 0, g = still ? w.steps + 0.4 : now / STEP - 0.55
      if (active) go = g
      w.light.uniforms.uGo.value = active || still ? g : -1; w.light.uniforms.uShow.value = ease(p)
      w.nodes.forEach((e, n) => {
        const q = ease(clamp(p * 1.5 - n * 0.1)), inc = w.list.find((l) => l.end === n && l.order < w.steps - (pr.id === 'tasks' && n === 0 ? 0 : 0)), hit = n === 0 ? g + 0.12 : inc ? g - inc.order - 0.96 : -1
        e.flash = still ? 0.25 : hit > 0 ? Math.exp(-hit * 1.5) : 0
        e.lit.value = e.flash * 1.2 + 0.12; e.lift.value = 0.34 + e.flash * 0.35
        e.g.position.copy(e.spot).multiplyScalar(1 + (1 - q) * 0.7); e.g.position.z += (1 - q) * (rel(pr.id) > 0 ? 7 : -9)
        e.g.position.y += still ? 0 : Math.sin(t * 0.8 + n * 1.7) * 0.05
        e.base.rotation.set(0, (1 - q) * 4 + Math.sin(t * 0.6 + n) * 0.12 + a.x * 0.15, 0); e.logo.rotation.y = (1 - q) * 4 + Math.sin(t * 0.6 + n) * 0.16 + a.x * 0.2
        e.g.scale.setScalar(Math.max(0.001, q) * (1 + e.flash * 0.06))
        if (e.name) e.name.material.opacity = smooth(0.6, 1, q)
      })
    }

    // ---- certificates: a light passes along the plates
    const cp = here('certificates', 0.7, 0.14)
    plates.set.visible = cp > 0.005
    const pass = still ? 2 : ((t * 0.95) % 8) - 1.2
    if (plates.set.visible) plates.plates.forEach((e) => {
      const q = ease(clamp(cp * 1.5 - e.i * 0.1)), side = rel('certificates') > 0 ? 1 : -1
      e.g.position.copy(e.rest); e.g.position.z += (1 - q) * side * 8; e.g.position.x += (1 - q) * (tall ? 0 : e.i - 2) * 2.4; e.g.position.y += (1 - q) * (tall ? 0 : (e.i % 2 ? 3 : -3)) + (still ? 0 : Math.sin(t * 0.7 + e.i) * 0.045)
      e.g.rotation.set(-a.y * 0.07, e.yaw + (1 - q) * side * 1.4 + a.x * 0.16 + (still ? 0 : Math.sin(t * 0.5 + e.i * 0.8) * 0.05), 0)
      e.lit.value = 0.1 + Math.exp(-((pass - e.i) ** 2) * 1.6) * 0.6
    })

    // ---- liquid metal
    const D = a.drops
    D.forEach((o) => o.set(0, 0, 0, 0))
    let melt = 0.05
    if (id === 'hero' || (id === 'tools' && a.s < 1 && raw < 0.5)) {
      const p = smooth(0.35, 0.95, a.shown)
      melt = 0.15
      D[0].set(Math.sin(t * 0.43) * 0.3 - 0.2, Math.cos(t * 0.37) * 0.16 - 1.15, 0.3, 0.62 * p)
      for (let n = 1; n < 6; n++) {
        const s = t * (0.34 + n * 0.055) + n * 2.1, r = 0.62 + 0.5 * Math.sin(t * 0.31 + n * 1.9)
        D[n].set(Math.cos(s) * r * 1.25 - 0.2, Math.sin(s * 0.9) * r * 0.75 - 1.1, Math.sin(s * 1.3 + n) * 0.4 + 0.3, (0.37 - n * 0.035) * p)
      }
      for (let n = 6; n < 8; n++) { // two drops that keep threading the ring
        const f = ((t * 0.1 + (n - 6) * 0.5) % 1) * 2 - 1
        D[n].set(f * 4.4, f * 1.15, -f * 3.2, 0.2 * p * smooth(1, 0.7, Math.abs(f)))
      }
    } else if (work) {
      let n = 0
      const p = here(id, 0.4, 0.15)
      melt = 0.045
      for (const l of work.list) {
        const f = go - l.order
        if (f <= 0 || f >= 1.3 || still) continue
        for (let j = 0; j < 4 && n < DROPS; j++) {
          const q = f - j * 0.075, grow = smooth(0, 0.12, q) * smooth(1, 0.9, q)
          if (grow <= 0) { n++; continue }
          bez(l, ease(clamp(q)) * 0.5 + clamp(q) * 0.5, tmp.v)
          D[n++].set(tmp.v.x + place[0], tmp.v.y + place[1], tmp.v.z + place[2] + 0.04, (0.215 - j * 0.04) * grow * p)
        }
      }
    } else if (id === 'contact') {
      melt = 0.1
      for (let n = 0; n < 8; n++) { const s = -t * 0.32 - (n % 4) * 0.13 * (1 + 0.5 * Math.sin(t * 0.4)) + (n > 3 ? Math.PI * 0.86 : 0); D[n].set(Math.cos(s) * 3.35, Math.sin(s) * 3.35, place[2] + 0.42 + Math.sin(s * 2) * 0.16, 0.36 - (n % 4) * 0.065) }
    }
    // On the way to the next stop the liquid leads the way.
    const lead = still ? 0 : smooth(0.12, 0.42, raw) * smooth(0.9, 0.62, raw)
    if (lead > 0.001) {
      camera.getWorldDirection(tmp.w)
      D.forEach((o, n) => {
        const s = t * 2.2 - n * 0.3
        tmp.v.copy(camera.position).addScaledVector(tmp.w, 9.5 - n * 0.3); tmp.v.x += Math.cos(s) * (0.3 + n * 0.07) + sx * 2.5; tmp.v.y += Math.sin(s) * (0.26 + n * 0.06) + sy * 2 - 0.2
        o.was = o.w < 0.004 ? 0 : 1; o.lerp(tmp.q.set(tmp.v.x, tmp.v.y, tmp.v.z, n < 7 ? 0.38 - n * 0.045 : 0), o.was ? lead : 1)
        o.w *= Math.max(o.was ?? 0, smooth(0.02, 0.5, lead))
      })
      melt = 0.15
    }
    liquid.uniforms.drops.value.forEach((o, n) => o.copy(D[n]))
    liquid.uniforms.melt.value = melt; liquid.uniforms.spin.value = t * 0.12
    liquid.fit(camera, melt)
    world.spin.y = t * 0.1 + a.x * 0.25

    ring.uniforms.uThick.value = 0.9 * R.scale.x
    picture.uniforms.time.value = t; picture.uniforms.warp.value = a.warp
    picture.render()

    // ---- slower devices get a slightly softer picture instead of a slow one
    // The first second is left out: loading is not a sign of a slow device.
    if (a.t > 2.5 && delta < 0.25) { a.frames++; a.slow += delta }
    if (a.frames === 60) {
      const each = a.slow / 60, r = gl.getPixelRatio()
      if (each > 1 / 42) { if (r > 0.75) onSlow(Math.max(0.75, r * 0.84)); else if (each > 1 / 28) ring.mesh.material = ring.simple }
      a.frames = 0; a.slow = 0
    }
    if (a.ready && a.queue.length) gl.initTexture(a.queue.pop()) // labels are sent to the graphics card one per frame, ahead of time
    if (!a.ready) { a.ready = true; requestAnimationFrame(onReady) }
  }, 1)
  return null
}

// Graphics that share the computer's memory cannot fill every pixel of a sharp screen at full speed.
const shared = () => {
  const g = document.createElement('canvas').getContext('webgl2'), e = g?.getExtension('WEBGL_debug_renderer_info')
  const name = e ? g.getParameter(e.UNMASKED_RENDERER_WEBGL) : ''
  g?.getExtension('WEBGL_lose_context')?.loseContext()
  return /intel|uhd|iris|radeon\(tm\) graphics|vega|swiftshader/i.test(name) && !/arc/i.test(name)
}

// Makes the logos one at a time, with a pause after each so the page stays responsive.
async function shapeLogos(svgs) {
  const out = {}
  for (const n of LOGOS) {
    const wide = n === 'express' ? 1.5 : 1
    out[n] = solidLogo(svgs[n], { width: wide, height: 1, depth: 0.09, bevel: 0.02, white: WHITE.includes(n), light: LIGHTER.includes(n) })
    await new Promise((r) => setTimeout(r))
  }
  return out
}

export default function World(props) {
  const [shapes, setShapes] = useState(null), [ratio, setRatio] = useState(null), [most] = useState(() => (props.light ? 1.5 : shared() ? 1 : 1.6))
  useEffect(() => {
    let on = true
    Promise.all([loadLogos(LOGOS), document.fonts.load(`780 expanded 40px ${FONT}`), document.fonts.load(`620 40px ${FONT}`)])
      .then(([svgs]) => shapeLogos(svgs)).then((s) => on && setShapes(s)).catch((e) => { console.error(e); props.onFail() })
    return () => { on = false }
  }, [props.onFail])
  if (!shapes) return null
  return (
    <Canvas dpr={ratio ?? [1, most]} frameloop={props.paused ? 'never' : 'always'} camera={{ fov: FOV, near: 0.1, far: 130 }} gl={{ antialias: false, alpha: false, powerPreference: 'high-performance' }}>
      <Scene {...props} shapes={shapes} onSlow={setRatio} />
    </Canvas>
  )
}
