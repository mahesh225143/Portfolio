import { useEffect, useMemo, useRef, useState } from 'react'
import { Canvas, useFrame, useThree } from '@react-three/fiber'
import * as THREE from 'three'
import { calm, clamp, ease, mix, smooth, track } from '../motion.js'
import { ROW, rowAt } from '../row.js'
import { CARD, makeCards } from './cards.js'
import { DOOR, doorLight, glassDoor } from './door.js'
import { DROPS, liquidMetal } from './liquid.js'
import { makePicture } from './post.js'
import { studioLight } from './studio.js'

const FOV = 30, WORK = -60 // where the project row stands, far behind the door

// What must fit where. `at` is the middle of the view, `w` and `h` what has to be seen, `free` the part of the window
// it may use (left, right, top, bottom), `lift` the height of the camera. `top` hangs the arch that far below the top edge.
const VIEWS = {
  wide: {
    hero: { at: [0, 1.78, 0], w: 6, h: 3.85, lift: 0.03, free: [0, 1, 0.13, 0.9] },
    work: { at: [0, 0.94, WORK], w: 7.3, h: 2.5, lift: 0.07, free: [0, 1, 0.14, 0.63] },
    end: { at: [0, 0, 0], top: 0.1, w: 3.15, h: 1.2, lift: 0, free: [0, 1, 0, 1] },
  },
  tall: {
    hero: { at: [0, 1.7, 0], w: 2.9, h: 3.6, lift: 0.03, free: [0, 1, 0.09, 0.52] },
    work: { at: [0, 0.94, WORK], w: 3.6, h: 2.5, lift: 0.07, free: [0, 1, 0.16, 0.56] },
    end: { at: [0, 0, 0], top: 0.11, w: 2.24, h: 2, lift: 0, free: [0, 1, 0, 1] },
  },
  low: {
    hero: { at: [0, 1.78, 0], w: 3, h: 3.75, lift: 0.03, free: [0.3, 0.7, 0.1, 0.98] },
    work: { at: [0, 0.94, WORK], w: 4.4, h: 2.5, lift: 0.06, free: [0, 0.6, 0.12, 0.95] },
    end: { at: [0, 0, 0], top: 0.04, w: 3.6, h: 1, lift: 0, free: [0, 1, 0, 1] },
  },
}
function pose(v, size) {
  const aspect = size.width / size.height, [l, r, t, b] = v.free, half = Math.tan((FOV * Math.PI) / 360)
  const far = Math.max(v.w / (2 * half * aspect * (r - l)), v.h / (2 * half * (b - t)))
  const at = v.top === undefined ? v.at : [v.at[0], DOOR.height + 0.15 - far * half * (1 - 2 * v.top), v.at[2]]
  return { at, far, lift: v.lift, sx: l + r - 1, sy: 1 - t - b }
}

// Night colours behind everything: [top, bottom, glow], where the glow sits, and how strong it is.
const MOODS = {
  hero: ['#04060f', '#0a1130', '#17307c', 0.5, 0.3, 0.55],
  room: ['#0a0c20', '#232750', '#3a4a9a', 0.5, 0.15, 0.5],
  work: ['#03050d', '#131c4c', '#3f62c9', 0.5, 0.2, 0.62],
  end: ['#03040c', '#0b1234', '#20409c', 0.5, 0.45, 0.7],
}

function build(gl, { light }) {
  const scene = new THREE.Scene(), studio = studioLight(gl)
  const uniforms = { uTime: { value: 0 }, top: { value: new THREE.Color() }, low: { value: new THREE.Color() }, glow: { value: new THREE.Color() }, spot: { value: new THREE.Vector3() }, uAspect: { value: 1 }, uFloor: { value: 0 } }
  const wall = new THREE.Mesh(new THREE.PlaneGeometry(2, 2), new THREE.ShaderMaterial({ uniforms, depthTest: false, depthWrite: false,
    vertexShader: 'varying vec2 v; void main() { v = uv; gl_Position = vec4(position.xy, 1.0, 1.0); }',
    fragmentShader: /* glsl */ `varying vec2 v; uniform float uTime, uAspect, uFloor; uniform vec3 top, low, glow, spot;
      void main() {
        vec2 p = (v - spot.xy) * vec2(uAspect, 1.0); p.x += sin(uTime * 0.11 + v.y * 2.0) * 0.08;
        vec3 c = mix(low, top, smoothstep(0.0, 0.85, v.y)) + glow * spot.z * exp(-dot(p, p) * 3.2) * 0.55;
        c += glow * uFloor * 0.8 * exp(-abs(v.y - spot.y) * 9.0) * exp(-p.x * p.x * 0.9); // a thin line of light where the floor begins
        gl_FragColor = vec4(c, 1.0);
      }` }))
  wall.frustumCulled = false; wall.renderOrder = -20
  const door = glassDoor(), sky = doorLight(), liquid = liquidMetal(), gate = new THREE.Group()
  gate.add(sky.halo, sky.mirror, sky.panel, sky.pool, door.mirror, door.mesh)
  liquid.mesh.renderOrder = 3
  // dust in the light
  const n = light ? 70 : 150, spots = new Float32Array(n * 4)
  for (let i = 0; i < n; i++) spots.set([Math.sin(i * 127.1) * 4.5, ((i * 0.618) % 1) * 4.2, Math.cos(i * 311.7) * 4 + 1, (i * 0.37) % 1], i * 4)
  const dots = new THREE.BufferGeometry()
  dots.setAttribute('position', new THREE.BufferAttribute(new Float32Array(n * 3), 3)); dots.setAttribute('spot', new THREE.BufferAttribute(spots, 4))
  const dust = new THREE.Points(dots, new THREE.ShaderMaterial({ uniforms: { uTime: uniforms.uTime, uSize: { value: 1 }, uShow: { value: 1 } }, blending: THREE.AdditiveBlending, depthWrite: false, transparent: false,
    vertexShader: 'attribute vec4 spot; uniform float uTime, uSize; varying float k; void main() { vec3 p = spot.xyz; p.y = mod(p.y + uTime * (0.03 + spot.w * 0.05), 4.2); p.x += sin(uTime * 0.2 + spot.w * 40.0) * 0.3; vec4 a = modelViewMatrix * vec4(p, 1.0); k = smoothstep(0.0, 0.5, p.y) * smoothstep(4.2, 3.2, p.y) * (0.3 + 0.7 * fract(spot.w * 7.0)) * smoothstep(0.8, 3.0, -a.z); gl_PointSize = uSize * (0.012 + 0.02 * spot.w) / max(0.5, -a.z); gl_Position = projectionMatrix * a; }',
    fragmentShader: 'varying float k; uniform float uShow; void main() { float d = length(gl_PointCoord - 0.5); gl_FragColor = vec4(vec3(0.5, 0.72, 1.0) * smoothstep(0.5, 0.0, d) * k * uShow, 1.0); }' }))
  dust.frustumCulled = false; dust.renderOrder = 5
  scene.add(wall, gate, liquid.mesh, dust)
  for (const m of [door.real, door.simple, door.mirror.material]) m.envMap = studio.texture
  return {
    scene, uniforms, door, sky, liquid, gate, dust,
    dispose() { const seen = new Set(); scene.traverse((o) => { o.geometry?.dispose(); if (o.material && !seen.has(o.material)) { seen.add(o.material); o.material.dispose() } }); door.simple.dispose(); for (const g of [door.short, door.long, sky.short, sky.tall]) g.dispose(); studio.dispose() },
  }
}

// A point on the arch: u runs from the left foot (0) over the top to the right foot (1).
function onArch(u, out, wide = 0) {
  const { half, straight } = DOOR, r = half + wide, turn = Math.PI * r, all = turn + straight * 2, s = clamp(u) * all
  if (s < straight) return out.set(-r, s)
  if (s > straight + turn) return out.set(r, all - s)
  const a = Math.PI - (s - straight) / r
  return out.set(Math.cos(a) * r, straight + Math.sin(a) * r)
}

function Scene({ cards, shape, light, onReady, onSlow }) {
  const { gl, camera, size, viewport } = useThree(), still = useMemo(calm, [])
  const world = useMemo(() => build(gl, { light }), [gl, light])
  const picture = useMemo(() => makePicture(gl, world.scene, camera, world.door), [gl, world, camera])
  const views = useMemo(() => Object.fromEntries(Object.entries(VIEWS[shape]).map(([k, v]) => {
    // On upright screens the doorway stands on top of the words, however much room they take.
    const words = shape === 'tall' && k === 'hero' && document.querySelector('.hello')?.offsetTop
    return [k, pose(words ? { ...v, free: [0, 1, 0.09, clamp(words / size.height - 0.015, 0.34, 0.56)] } : v, size)]
  })), [shape, size])
  const a = useRef({ t: 0, shown: 0, x: 0, y: 0, px: 0, py: 0, row: 0, mood: null, frames: 0, slow: 0, queue: [], drops: Array.from({ length: DROPS }, () => new THREE.Vector4()), p: new THREE.Vector2(), c: new THREE.Color(), spot: new THREE.Vector3() }).current

  useEffect(() => {
    const k = gl.getPixelRatio()
    gl.toneMapping = THREE.NoToneMapping
    picture.setSize(Math.round(size.width * k), Math.round(size.height * k))
    world.sky.uniforms.uScreen.value.set(Math.round(size.width * k), Math.round(size.height * k))
    world.dust.material.uniforms.uSize.value = size.height * k * 1.9
    world.liquid.uniforms.pixel.value = (2 * Math.tan((FOV * Math.PI) / 360)) / (size.height * k)
    a.dirty = true
  }, [gl, picture, size, viewport.dpr, world, a])
  useEffect(() => {
    const floor = new THREE.Group(); floor.scale.y = -1
    for (const c of cards) { world.scene.add(c.g); floor.add(c.back) }
    world.scene.add(floor)
    picture.prepare()
    a.queue = cards.flatMap((c) => [c.uniforms.art.value, c.uniforms.way.value])
    return () => { for (const c of cards) world.scene.remove(c.g); world.scene.remove(floor) }
  }, [cards, picture, world, a])
  useEffect(() => () => { picture.dispose(); world.dispose() }, [picture, world])
  useEffect(() => {
    const move = (e) => { if (e.pointerType !== 'touch') { a.px = (e.clientX / size.width) * 2 - 1; a.py = (e.clientY / size.height) * 2 - 1 } }
    addEventListener('pointermove', move, { passive: true })
    return () => removeEventListener('pointermove', move)
  }, [size, a])

  useFrame((_, delta) => {
    const dt = Math.min(0.05, delta), settle = (k) => (still ? 1 : 1 - Math.exp(-dt * k))
    const T = track.intro ?? 0, work = track.work ?? -9, apps = track.apps ?? -9, end = track.end ?? -9, papers = track.papers ?? -9
    const mode = end > -1 ? 'end' : apps >= 0 ? 'room' : work > -1 ? 'work' : T < 1.25 ? 'hero' : 'room'
    a.t += still ? 0 : dt
    const t = still ? 3 : a.t
    a.shown = still ? 1 : Math.min(1, a.shown + Math.min(0.12, delta) / 2.2)
    if (a.ready && a.queue.length) gl.initTexture(a.queue.pop())
    // Nothing of this picture can be seen behind the blue page, the tools or the journey.
    if (a.ready && !a.dirty && ((T > 1.06 && T < 1.45) || (T > 3.95 && T < 4.95) || (apps >= 0 && papers < -1))) return
    a.dirty = false

    const { uniforms, door, sky, liquid, gate, dust } = world
    a.x += ((still ? 0 : a.px) - a.x) * settle(3); a.y += ((still ? 0 : a.py) - a.y) * settle(3)

    // ---- camera
    const v = views[mode === 'room' ? 'hero' : mode], fly = mode === 'hero' && !still ? smooth(0.1, 0.98, T) : 0
    const far = Math.exp(mix(Math.log(v.far), Math.log(0.62), fly)), yaw = a.x * 0.07 * (1 - fly), up = v.lift * (1 - fly) - a.y * 0.035 * (1 - fly)
    const tx = v.at[0], ty = mix(v.at[1], 1.6, fly), tz = v.at[2]
    camera.position.set(tx + far * Math.sin(yaw) * Math.cos(up), ty + far * Math.sin(up), tz + far * Math.cos(yaw) * Math.cos(up))
    camera.lookAt(tx, ty, tz); camera.updateProjectionMatrix()
    // The picture scrolls with the page while a scene arrives or leaves.
    const roll = mode === 'work' ? (work < 0 ? work : Math.max(0, apps + 1)) : mode === 'end' ? Math.min(0, end) : 0
    const sx = v.sx * (1 - fly), sy = v.sy * (1 - fly) + roll * 2
    camera.projectionMatrix.elements[8] = -sx; camera.projectionMatrix.elements[9] = -sy
    camera.projectionMatrixInverse.copy(camera.projectionMatrix).invert(); camera.updateMatrixWorld()

    // ---- night
    const mood = MOODS[mode], quick = a.mood === null ? 1 : settle(3.5)
    a.mood = mode
    uniforms.uTime.value = t; uniforms.uAspect.value = size.width / size.height
    for (const [n, k] of [['top', 0], ['low', 1], ['glow', 2]]) uniforms[n].value.lerp(a.c.set(mood[k]), quick)
    // In the project row the glow sits where the back edge of the floor is.
    const rim = 0.5 + (sy - Math.tan(up) / Math.tan((FOV * Math.PI) / 360)) / 2
    a.spot.set(mood[3], mode === 'work' ? rim - 0.06 : mood[4], mood[5]); uniforms.spot.value.lerp(a.spot, mode === 'work' ? 1 : quick)
    uniforms.uFloor.value += ((mode === 'work' ? 1 : 0) - uniforms.uFloor.value) * quick

    // ---- the door
    const at = mode === 'hero' || mode === 'end', grow = still ? 1 : ease(clamp(a.shown * 1.3))
    gate.visible = at
    const ending = mode === 'end' // the last scene has no floor: the frame runs on past the bottom of the window
    door.mesh.geometry = ending ? door.long : door.short; sky.panel.geometry = ending ? sky.tall : sky.short
    door.mirror.visible = sky.mirror.visible = sky.pool.visible = !ending
    sky.uniforms.uTime.value = t
    sky.uniforms.uFull.value = smooth(0.62, 0.97, fly)
    sky.uniforms.uPower.value = mix(0.2, 1, grow); sky.uniforms.uNight.value = mode === 'end' ? 1 : 0
    sky.uniforms.uGlow.value = mode === 'end' ? 0.85 + Math.sin(t * 0.5) * 0.1 : grow
    if (mode === 'hero') gate.scale.set(1, mix(0.02, 1, grow), 1); else gate.scale.set(1, 1, 1)
    dust.visible = mode !== 'work' && (mode !== 'room'); dust.material.uniforms.uShow.value = 1 - smooth(0.5, 0.9, fly)

    // ---- project screens
    const R = 11, pitch = 0.285, count = cards.length
    if (mode === 'work') a.row = still ? Math.round(rowAt(work)) : a.row + (rowAt(work) - a.row) * settle(9)
    cards.forEach((c, i) => {
      const { g, back, uniforms: u } = c
      if (mode === 'hero') {
        const s = (((i / count + t * 0.011) % 1) + 1) % 1 - 0.5, q = -s * count * pitch, come = still ? 1 : ease(clamp(a.shown * 1.5 - 0.25 - Math.abs(s) * 0.5)), k = shape === 'tall' ? 0.6 : 0.72
        g.visible = fly < 0.85 && come > 0; back.visible = false
        g.position.set(Math.sin(q) * R + (1 - come) * 5, (shape === 'tall' ? 2.45 : 2.36) + Math.sin(t * 0.5 + i) * 0.03, -1.7 + R - Math.cos(q) * R - (1 - come) * 4)
        g.rotation.set(0, -q + (1 - come) * 0.8, 0); g.scale.setScalar(k)
        u.uBend.value = 0.035; u.uLight.value = 0.86 * (shape !== 'tall' && size.height < 760 ? mix(0.1, 1, smooth(-2.6, -0.9, g.position.x)) : 1) // low windows: darker behind the words
         u.uShow.value = come * (1 - smooth(0.35, 0.8, fly)); u.uGo.value = (t * 0.22 + i * 0.3) % 1.6
        return
      }
      const n = ROW.indexOf(c.id), o = n - a.row
      g.visible = back.visible = mode === 'work' && n >= 0 && Math.abs(o) < 2.6
      if (!g.visible) return
      const q = clamp(o, -2.4, 2.4) * 0.74, r = 4.5, near = 1 - Math.min(1, Math.abs(o)), rise = n === 0 || still ? 0 : (1 - ease(clamp((work + 0.55) * 1.6))) * 3
      g.position.set(Math.sin(q) * r, CARD.h / 2 + 0.05 + near * 0.03, WORK + r - Math.cos(q) * r - rise); g.rotation.set(0, -q + a.x * 0.05 * near, 0); g.scale.setScalar(1)
      back.position.copy(g.position); back.rotation.copy(g.rotation)
      u.uBend.value = 0; u.uLight.value = mix(0.42, 1, near); u.uShow.value = shape === 'low' ? 1 - smooth(0.2, 0.7, o) : 1; u.uGo.value = still ? 0.7 : near > 0.5 ? (t * 0.42) % 1.7 : -1
    })

    // ---- liquid metal: it hangs in the doorway on the first screen, and climbs the frame on the last
    const D = a.drops
    D.forEach((o) => o.set(0, 0, 0, 0))
    let melt = 0.05
    if (mode === 'hero') {
      const k = smooth(0.4, 1, a.shown) * (1 - smooth(0.1, 0.6, fly)), away = smooth(0, 0.6, fly) * 1.6
      melt = 0.13
      D[0].set(Math.sin(t * 0.4) * 0.1, 1.5 + Math.cos(t * 0.52) * 0.1 + away * 0.3, 0.78, 0.47 * k)
      for (let n = 1; n < 7; n++) {
        const s = t * (0.4 + n * 0.06) + n * 2.2, r = 0.5 + 0.32 * Math.sin(t * 0.33 + n * 1.7) + away
        D[n].set(Math.cos(s) * r, 1.5 + Math.sin(s * 0.9 + n) * r * 1.05, 0.78 + Math.sin(s * 1.2) * 0.3, (0.3 - n * 0.03) * k)
      }
    } else if (mode === 'end') {
      melt = 0.06
      for (let n = 0; n < 6; n++) {
        const u = (t * 0.028 + (n % 3) * 0.045 + (n > 2 ? 0.5 : 0)) % 1
        onArch(u, a.p)
        D[n].set(a.p.x, a.p.y, 0.24, (0.15 - (n % 3) * 0.03) * smooth(0, 0.06, u) * smooth(1, 0.94, u))
      }
    }
    liquid.uniforms.drops.value.forEach((o, n) => o.copy(D[n]))
    liquid.uniforms.melt.value = melt;
    liquid.fit(camera, melt)

    picture.uniforms.time.value = t; picture.uniforms.warp.value = fly * (1 - smooth(0.7, 1, fly)) * 0.9
    picture.render()

    // ---- slower devices get a slightly softer picture instead of a slow one
    if (a.t > 2.5 && delta < 0.25) { a.frames++; a.slow += delta }
    if (a.frames === 60) {
      const each = a.slow / 60, k = gl.getPixelRatio()
      if (each > 1 / 42) { if (k > 0.75) onSlow(Math.max(0.75, k * 0.84)); else if (each > 1 / 28) door.mesh.material = door.simple }
      a.frames = 0; a.slow = 0
    }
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

export default function World(props) {
  const [cards, setCards] = useState(null), [ratio, setRatio] = useState(null), [most] = useState(() => (props.light ? 1.5 : shared() ? 1.15 : 1.6))
  const { onFail } = props
  useEffect(() => {
    let on = true
    Promise.all([document.fonts.load('500 100px "Newsreader Variable"'), document.fonts.load('600 27px "Mona Sans Variable"')])
      .then(makeCards).then((c) => on && setCards(c)).catch((e) => { console.error(e); onFail() })
    return () => { on = false }
  }, [onFail])
  if (!cards) return null
  return (
    <Canvas dpr={ratio ?? [1, most]} camera={{ fov: FOV, near: 0.1, far: 90 }} gl={{ antialias: false, alpha: false, powerPreference: 'high-performance' }}>
      <Scene {...props} cards={cards} onSlow={setRatio} />
    </Canvas>
  )
}
