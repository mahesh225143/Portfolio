// Balls in a box: they fall, pile up, and can be pushed, picked up and thrown.
export function ballBox(box, els, { calm, weights }) {
  const n = els.length, B = els.map((el, i) => ({ el, i, x: 0, y: 0, vx: 0, vy: 0, a: 0, w: 0, r: 10, lean: Math.sin(i * 4.3) * 0.2, off: 0 }))
  let W = 0, H = 0, id = 0, last = 0, rest = 0, held = null, mouse = null, started = false
  const draw = () => { for (const b of B) { b.el.style.transform = `translate3d(${(b.x - b.r).toFixed(1)}px,${(b.y - b.r).toFixed(1)}px,0)`; b.el.style.setProperty('--turn', `${b.a.toFixed(3)}rad`) } }

  function step(dt) {
    const g = 2600
    for (const b of B) {
      if (b === held?.b) { b.vx = (held.x - b.x) * 16; b.vy = (held.y - b.y) * 16; const s = Math.hypot(b.vx, b.vy), m = 3800; if (s > m) { b.vx *= m / s; b.vy *= m / s } } else b.vy += g * dt
      b.vx *= 1 - 0.35 * dt; b.vy *= 1 - 0.1 * dt
      b.x += b.vx * dt; b.y += b.vy * dt
      b.w += -Math.sin(b.a) * 26 * dt; b.w *= 1 - 2.4 * dt; b.a += b.w * dt
      const lean = Math.atan2(Math.sin(b.a - b.lean), Math.cos(b.a - b.lean)); b.a -= lean * dt * 1.5; b.off = Math.abs(lean) // the logo slowly turns upright again
    }
    for (let k = 0; k < 5; k++) {
      for (let i = 0; i < n; i++) {
        const p = B[i]
        for (let j = i + 1; j < n; j++) {
          const q = B[j], dx = q.x - p.x, dy = q.y - p.y, R = p.r + q.r, d2 = dx * dx + dy * dy
          if (d2 >= R * R || d2 === 0) continue
          const d = Math.sqrt(d2), nx = dx / d, ny = dy / d, mp = p === held?.b ? 0 : 1 / (p.r * p.r), mq = q === held?.b ? 0 : 1 / (q.r * q.r), m = mp + mq, over = (R - d) * 0.6 / m
          p.x -= nx * over * mp; p.y -= ny * over * mp; q.x += nx * over * mq; q.y += ny * over * mq
          const v = (q.vx - p.vx) * nx + (q.vy - p.vy) * ny
          if (v < 0) {
            const J = (-(1 + (v < -140 ? 0.28 : 0)) * v) / m; p.vx -= nx * J * mp; p.vy -= ny * J * mp; q.vx += nx * J * mq; q.vy += ny * J * mq
            const s = (q.vx - p.vx) * -ny + (q.vy - p.vy) * nx; p.w += (s / p.r) * 0.04; q.w += (s / q.r) * 0.04
            p.vx += -ny * s * 0.03; p.vy += nx * s * 0.03; q.vx -= -ny * s * 0.03; q.vy -= nx * s * 0.03
          }
        }
      }
      for (const b of B) {
        if (b.x < b.r) { b.x = b.r; if (b.vx < 0) b.vx *= -0.35 } else if (b.x > W - b.r) { b.x = W - b.r; if (b.vx > 0) b.vx *= -0.35 }
        if (b.y > H - b.r) { b.y = H - b.r; if (b.vy > 0) b.vy *= b.vy > 160 ? -0.3 : 0; b.vx *= 0.985; b.w += (b.vx / b.r - b.w) * 0.12 }
      }
    }
    if (mouse) for (const b of B) { // the cursor is a ball too
      if (held) break
      const dx = b.x - mouse.x, dy = b.y - mouse.y, d = Math.hypot(dx, dy) || 1, R = b.r + 12
      if (d < R && mouse.fast > 60) { const push = Math.min(1500, mouse.fast) * 0.5; b.vx += (dx / d) * push * dt * 22; b.vy += (dy / d) * push * dt * 22 - 12 }
    }
    if (mouse) mouse.fast *= 0.9
  }
  const tick = (t) => {
    const dt = Math.min(0.034, (t - last) / 1000 || 0.016); last = t
    for (let k = 0; k < 2; k++) step(dt / 2)
    draw()
    const moving = held || B.some((b) => Math.abs(b.vx) + Math.abs(b.vy) > 26 || Math.abs(b.w) > 0.06 || b.off > 0.12 || b.y < -b.r)
    rest = moving ? 0 : rest + 1
    id = rest > 40 ? 0 : requestAnimationFrame(tick)
  }
  const wake = () => { rest = 0; if (!id && started && !calm) { last = performance.now(); id = requestAnimationFrame(tick) } }
  const settle = () => { for (let i = 0; i < 900; i++) step(1 / 60); for (const b of B) { b.a = b.lean; b.w = 0 } draw() }

  function size() {
    const w = box.clientWidth, h = box.clientHeight
    if (w === W && h === H) return
    const first = !W, kx = first ? 1 : w / W
    W = w; H = h
    const unit = Math.sqrt((W * H * (W < 700 ? 0.5 : 0.5)) / weights.reduce((s, v) => s + Math.PI * v * v, 0))
    B.forEach((b, i) => {
      b.r = Math.min(unit, 92) * weights[i]
      b.el.style.width = b.el.style.height = `${(b.r * 2).toFixed(1)}px`; b.el.style.setProperty('--r', `${b.r.toFixed(1)}px`); b.el.toggleAttribute('data-small', b.r < 41)
      if (first) { const c = Math.max(2, Math.floor(W / (unit * 2.3))); b.x = (((i * 7) % c) + 0.5 + Math.sin(i * 9) * 0.2) * (W / c); b.y = -b.r - Math.floor(i / c) * unit * 2.4 - 40; b.a = Math.sin(i * 5) * 1.2 } else { b.x *= kx; b.y = Math.min(b.y, H - b.r) }
    })
    if (calm) settle(); else { draw(); wake() }
  }

  const spot = (e) => { const r = box.getBoundingClientRect(); return [e.clientX - r.left, e.clientY - r.top] }
  let moved = 0, from = null
  const down = (e) => {
    const b = B[els.indexOf(e.target.closest('.ball'))]
    if (!b || calm || e.button) return
    const [x, y] = spot(e); held = { b, x, y }; moved = 0; from = [x, y]; wake()
    try { e.target.setPointerCapture(e.pointerId) } catch { /* the finger has already left */ }
  }
  const move = (e) => {
    const [x, y] = spot(e)
    if (held) { moved = Math.max(moved, Math.hypot(x - from[0], y - from[1])); held.x = x; held.y = y; wake(); return }
    if (e.pointerType !== 'mouse' || calm) return
    const d = mouse ? Math.hypot(x - mouse.x, y - mouse.y) : 0
    mouse = { x, y, fast: Math.max(mouse?.fast ?? 0, d * 60) }; if (d > 1) wake()
  }
  const up = () => { if (held) { const b = held.b; b.vx = Math.max(-2600, Math.min(2600, b.vx)); b.vy = Math.max(-2600, Math.min(2600, b.vy)); held = null; wake() } }
  const leave = () => { mouse = null }
  box.addEventListener('pointerdown', down); addEventListener('pointermove', move); addEventListener('pointerup', up); addEventListener('pointercancel', up); box.addEventListener('pointerleave', leave)
  const seen = new ResizeObserver(size); seen.observe(box); size()
  return {
    start() { if (!started) { started = true; wake() } },
    wasDrag: () => moved > 8,
    hop(i) { const b = B[i]; if (calm || !started) return; b.vy = -520; b.vx += Math.sin(i * 3) * 120; wake() },
    stop() { cancelAnimationFrame(id); seen.disconnect(); box.removeEventListener('pointerdown', down); removeEventListener('pointermove', move); removeEventListener('pointerup', up); removeEventListener('pointercancel', up); box.removeEventListener('pointerleave', leave) },
  }
}
