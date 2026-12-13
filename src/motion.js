import Lenis from 'lenis'
import { useEffect, useRef } from 'react'

// One clock for the whole page. Each scene knows how many screens of scroll have passed since it began,
// so `track.work = 1.5` means: one and a half screens into the work scene.
export const track = { vh: 1, speed: 0 }
export const clamp = (x, a = 0, b = 1) => Math.min(b, Math.max(a, x))
export const mix = (a, b, t) => a + (b - a) * t
export const smooth = (a, b, x) => { const t = clamp((x - a) / (b - a)); return t * t * (3 - 2 * t) }
export const ease = (t) => t * t * t * (t * (t * 6 - 15) + 10)
export const calm = () => matchMedia('(prefers-reduced-motion: reduce)').matches

const scenes = new Set()
let lenis = null, last = -1, stale = true

function measure() {
  const probe = document.querySelector('[data-screen]')
  track.vh = probe?.offsetHeight || innerHeight
  for (const s of scenes) { const r = s.el.getBoundingClientRect(); s.top = r.top + scrollY; s.height = r.height }
  stale = false; last = -1
}

// Calls draw(screens, length) whenever the scroll position changes. `length` is the scroll length of the scene.
export function useScene(name, draw) {
  const ref = useRef(null), fn = useRef(draw)
  fn.current = draw
  useEffect(() => {
    const s = { name, el: ref.current, draw: (...a) => fn.current?.(...a), top: 0, height: 1 }
    scenes.add(s); stale = true
    return () => { scenes.delete(s) }
  }, [name])
  return ref
}

export function useScrollEngine() {
  useEffect(() => {
    if (!calm()) lenis = new Lenis({ lerp: 0.11, anchors: true })
    let id, y = scrollY
    const tick = (now) => {
      id = requestAnimationFrame(tick)
      lenis?.raf(now)
      if (stale) measure()
      track.speed = scrollY - y; y = scrollY
      if (scrollY === last) return
      last = scrollY
      for (const s of scenes) { const at = (scrollY - s.top) / track.vh; track[s.name] = at; s.draw(at, s.height / track.vh - 1) }
    }
    const mark = () => { stale = true }, seen = new ResizeObserver(mark)
    seen.observe(document.body); addEventListener('resize', mark); document.fonts?.ready.then(mark)
    // The Tab key can land on something in a part that has moved away: bring that part back.
    const focus = (e) => {
      const el = e.target.closest?.('[data-at]'), box = el?.closest('[data-scene]')
      if (!el || !e.target.matches(':focus-visible') || getComputedStyle(el).getPropertyValue('--on') === '1') return
      scrollTo({ top: box.getBoundingClientRect().top + scrollY + Number(el.dataset.at) * track.vh, behavior: 'instant' })
    }
    document.addEventListener('focusin', focus)
    id = requestAnimationFrame(tick)
    return () => { cancelAnimationFrame(id); seen.disconnect(); removeEventListener('resize', mark); document.removeEventListener('focusin', focus); lenis?.destroy(); lenis = null }
  }, [])
}
export const redraw = () => { stale = true }
