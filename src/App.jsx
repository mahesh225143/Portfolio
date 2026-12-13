import { Component, lazy, Suspense, useCallback, useEffect, useState } from 'react'
import { person } from './content.js'
import Intro from './Intro.jsx'
import { End, Journey, Papers } from './Journey.jsx'
import { calm, track, useScrollEngine } from './motion.js'
import { out } from './parts.jsx'
import Tools from './Tools.jsx'
import { Apps, Work } from './Work.jsx'

const World = lazy(() => import('./scene/World.jsx'))
const LINKS = [['About', '#about'], ['Projects', '#work'], ['Tools', '#tools'], ['Experience', '#experience'], ['Contact', '#contact']]

const hasWebGL = () => {
  try { return Boolean(document.createElement('canvas').getContext('webgl2')) } catch { return false }
}

// If 3D cannot run on a device, the page shows still pictures instead.
class Guard extends Component {
  state = { failed: !hasWebGL() }
  static getDerivedStateFromError() { return { failed: true } }
  componentDidCatch() { this.props.onFail() }
  componentDidMount() { if (this.state.failed) this.props.onFail() }
  render() { return this.state.failed ? null : this.props.children }
}

function useMedia(query) {
  const [on, set] = useState(() => matchMedia(query).matches)
  useEffect(() => {
    const m = matchMedia(query), f = () => set(m.matches)
    f(); m.addEventListener('change', f)
    return () => m.removeEventListener('change', f)
  }, [query])
  return on
}

// The header is dark on light pages and light on dark ones. It steps aside while one scene scrolls over another.
function useTone() {
  const [tone, set] = useState('light')
  useEffect(() => {
    const f = () => {
      const t = track.intro ?? 0, at = (n) => track[n] ?? -9, edge = -0.05
      const away = ['work', 'apps', 'tools', 'papers', 'end'].some((n) => at(n) > (n === 'end' || n === 'papers' ? -0.9 : -0.97) && at(n) < -0.07)
      set(away ? 'away' : at('papers') > edge ? 'light' : at('journey') > -0.1 ? 'dark plate' : at('tools') > edge ? 'dark' : t > (calm() ? 3.34 : 3.55) && at('work') < edge ? 'dark' : 'light')
    }
    const id = setInterval(f, 90)
    return () => clearInterval(id)
  }, [])
  return tone
}

function Header() {
  const [open, setOpen] = useState(false), tone = useTone()
  useEffect(() => {
    if (!open) return
    const f = (e) => e.key === 'Escape' && setOpen(false)
    addEventListener('keydown', f)
    return () => removeEventListener('keydown', f)
  }, [open])
  return (
    <header className={`bar${open ? ' open' : ''}`} data-tone={open ? 'light' : tone}>
      <a className="brand" href="#top" onClick={() => setOpen(false)}>{person.name}</a>
      <nav id="nav">{LINKS.map(([t, h]) => <a key={h} href={h} onClick={() => setOpen(false)}>{t}</a>)}</nav>
      <a className="cv" href={person.cvView} {...out}>View CV</a>
      <button className="menu" aria-expanded={open} aria-controls="nav" onClick={() => setOpen(!open)}>{open ? 'Close' : 'Menu'}</button>
    </header>
  )
}

export default function App() {
  useScrollEngine()
  const tall = useMedia('(max-aspect-ratio: 1/1)'), low = useMedia('(min-aspect-ratio: 1/1) and (max-height: 520px)'), shape = tall ? 'tall' : low ? 'low' : 'wide'
  const light = useMedia('(pointer: coarse) and (max-width: 1100px)')
  const [ready, setReady] = useState(false), [flat, setFlat] = useState(false)
  const onReady = useCallback(() => setReady(true), []), onFail = useCallback(() => setFlat(true), [])
  return (
    <div className={`page${flat ? ' flat' : ''}${ready || flat ? ' ready' : ''}`} id="top">
      <a className="skip" href="#work">Skip to my projects</a>
      <div data-screen aria-hidden="true" />
      <div className="stage" aria-hidden="true">
        <Guard onFail={onFail}>
          <Suspense fallback={null}>{!flat && <World key={`${shape}${light}`} shape={shape} light={light} onReady={onReady} onFail={onFail} />}</Suspense>
        </Guard>
      </div>
      <Header />
      <main>
        <Intro flat={flat} tall={tall} />
        <Work flat={flat} />
        <Apps />
        <Tools />
        <Journey />
        <Papers />
        <End flat={flat} tall={tall} />
      </main>
    </div>
  )
}
