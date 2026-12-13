import { Component, lazy, Suspense, useCallback, useEffect, useRef, useState } from 'react'
import { about, certificates, education, jobs, person, projects, toolGroups, toolsIntro } from './content.js'

const World = lazy(() => import('./scene/World.jsx'))

// Every place the camera stops, in page order. Where they are is set in scene/journey.js.
const STOPS = ['hero', 'tools', ...projects.map((p) => p.id), 'certificates', 'contact']
const LAST = STOPS.length - 1
const TOOLS = toolGroups.flatMap((g) => g.tools)
const list = new Intl.ListFormat('en-IN', { type: 'conjunction' })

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
    f()
    m.addEventListener('change', f)
    return () => m.removeEventListener('change', f)
  }, [query])
  return on
}

const clamp = (n) => Math.min(1, Math.max(0, n))

// Follows the scroll. `tour` is how far along the room the camera is, as a stop number.
function useTour(sheet) {
  const tour = useRef(0)
  const [state, set] = useState({ stop: 0, covered: false })
  useEffect(() => {
    const els = [...document.querySelectorAll('[data-stop]')]
    const f = () => {
      const vh = window.innerHeight, r = sheet.current.getBoundingClientRect()
      // The camera moves to the last stop behind the solid section, where nobody can see the jump.
      const last = r.top + r.bottom < vh
      let i = els.findLastIndex((el) => el.getBoundingClientRect().top <= 1)
      i = Math.max(0, i)
      let at
      if (last) at = LAST
      else if (i >= LAST - 1) at = LAST - 1
      else {
        const b = els[i].getBoundingClientRect(), rest = vh * 0.3 // stand still for a moment at each stop
        at = i + clamp((-b.top - rest) / (b.height - rest))
      }
      tour.current = at
      els.forEach((el, n) => {
        const show = 1 - clamp((Math.abs(at - n) - 0.02) / 0.17)
        el.style.setProperty('--show', show.toFixed(3))
        el.toggleAttribute('data-away', show < 0.05)
      })
      const next = { stop: Math.round(at), covered: r.top <= 0 && r.bottom >= vh }
      sheet.current.style.setProperty('--run', clamp((vh * 0.6 - r.top) / r.height).toFixed(4))
      set((s) => (Object.keys(next).every((k) => s[k] === next[k]) ? s : next))
    }
    // Moving with the Tab key brings the camera along.
    const focus = (e) => {
      const el = e.target.closest('[data-stop]')
      if (el && Number(el.style.getPropertyValue('--show')) < 0.9) el.scrollIntoView({ block: 'start', behavior: 'instant' })
    }
    f()
    window.addEventListener('scroll', f, { passive: true })
    window.addEventListener('resize', f)
    document.addEventListener('focusin', focus)
    return () => { window.removeEventListener('scroll', f); window.removeEventListener('resize', f); document.removeEventListener('focusin', focus) }
  }, [sheet])
  return { tour, ...state }
}

const LINKS = [['Tools', '#tools'], ['Projects', '#projects'], ['Experience', '#experience'], ['Contact', '#contact']]

function Header() {
  const [open, setOpen] = useState(false)
  useEffect(() => {
    if (!open) return
    const f = (e) => e.key === 'Escape' && setOpen(false)
    window.addEventListener('keydown', f)
    return () => window.removeEventListener('keydown', f)
  }, [open])
  return (
    <header className={`bar${open ? ' open' : ''}`}>
      <a className="brand" href="#top" onClick={() => setOpen(false)}>{person.name}</a>
      <button className="menu" aria-expanded={open} aria-controls="nav" onClick={() => setOpen(!open)}>{open ? 'Close' : 'Menu'}</button>
      <nav id="nav">
        {LINKS.map(([t, h]) => <a key={h} href={h} onClick={() => setOpen(false)}>{t}</a>)}
        <a href={person.cvView} target="_blank" rel="noopener noreferrer">CV</a>
      </nav>
    </header>
  )
}

const Stop = ({ id, anchor, label, children, className = '' }) => (
  <section className={`stop ${className}`} id={anchor ?? id} data-stop aria-labelledby={label}>
    <div className="hold"><div className="panel">{children}</div></div>
  </section>
)

function Tools({ shown, picked, onChoose }) {
  const tool = TOOLS.find((t) => t[1] === shown)
  return (
    <Stop id="tools" label="tools-title" className="tools">
      <div className="title">
        <h2 id="tools-title" className={tool ? 'sr' : ''}>Tools I work with</h2>
        {tool && <p className="huge" key={tool[0]} aria-hidden="true">{tool[0]}</p>}
      </div>
      <div className="side">
        <p>{tool ? tool[2] : toolsIntro}</p>
      </div>
      <p className="sr" aria-live="polite">{picked && tool ? `${tool[0]}. ${tool[2]}` : ''}</p>
      <div className="list">
        {toolGroups.map((g) => (
          <ul key={g.id} aria-label={g.title}>
            {g.tools.map(([name, icon]) => <li key={name}><button aria-pressed={icon === picked} onFocus={(e) => e.target.matches(':focus-visible') && onChoose(icon, true)} onClick={() => onChoose(icon, true)}>{name}</button></li>)}
          </ul>
        ))}
      </div>
    </Stop>
  )
}

export default function App() {
  const still = useMedia('(prefers-reduced-motion: reduce)')
  const tall = useMedia('(max-aspect-ratio: 1/1)'), low = useMedia('(min-aspect-ratio: 1/1) and (max-height: 520px)'), shape = tall ? 'tall' : low ? 'low' : 'wide'
  const light = useMedia('(pointer: coarse) and (max-width: 1100px)')
  const sheet = useRef(null)
  const { tour, stop, covered } = useTour(sheet)
  const [ready, setReady] = useState(false)
  const [flat, setFlat] = useState(false)
  const [picked, setPicked] = useState(null), [hover, setHover] = useState(null), [turn, setTurn] = useState(-1)
  const onReady = useCallback(() => setReady(true), [])
  const onFail = useCallback(() => setFlat(true), [])
  const choose = useCallback((icon, keep) => setPicked((c) => (c === icon && !keep ? null : icon)), [])
  const atTools = STOPS[stop] === 'tools'
  // Until the visitor points at a tool, the light visits them one by one.
  useEffect(() => {
    if (!atTools) { setTurn(-1); setPicked(null); return }
    if (still || picked || hover) return
    const t = setInterval(() => setTurn((n) => (n + 1) % TOOLS.length), 2600)
    return () => clearInterval(t)
  }, [atTools, still, picked, hover])
  const shown = atTools ? hover ?? picked ?? TOOLS[turn]?.[1] ?? null : null

  return (
    <div className={`page${flat ? ' flat' : ''}`}>
      <a className="skip" href="#tools">Skip to tools</a>
      <div className={`stage${ready || flat ? ' ready' : ''}`} aria-hidden="true">
        {flat && <img key={STOPS[stop]} src={`/still/${STOPS[stop]}${tall ? '-tall' : ''}.jpg`} alt="" />}
        <Guard onFail={onFail}>
          <Suspense fallback={null}>
            {!flat && <World key={`${shape}${light}`} ids={STOPS} stop={stop} tour={tour} chosen={shown} onChoose={choose} onHover={setHover} still={still} shape={shape} light={light} paused={covered} onReady={onReady} onFail={onFail} />}
          </Suspense>
        </Guard>
      </div>

      <Header />

      <main id="top">
        <Stop id="hero" label="title" className="hero">
          <div className="title">
            <h1 id="title"><span className="name">{person.name}.</span> {person.headline}</h1>
          </div>
          <div className="side">
            <p>{person.lead}</p>
            <div className="actions">
              <a className="btn solid" href={person.cvDownload}>Download CV</a>
              <a className="btn" href="#projects">See my projects</a>
            </div>
          </div>
        </Stop>

        <Tools shown={shown} picked={picked} onChoose={choose} />

        {projects.map((p, i) => (
          <Stop key={p.id} id={p.id} anchor={i === 0 ? 'projects' : p.id} label={`${p.id}-title`} className="project">
            <div className="title"><h2 id={`${p.id}-title`}>{p.title}</h2></div>
            <div className="side">
              <p>{p.text}</p>
              <ol className="steps" aria-label="How it works">{p.steps.map((s) => <li key={s}>{s}</li>)}</ol>
              <p className="built">{p.at ? `Built at ${p.at}` : 'Built'} with {list.format(p.tools)}.</p>
            </div>
          </Stop>
        ))}

        <Stop id="certificates" label="certificates-title" className="certificates">
          <div className="title"><h2 id="certificates-title">Certifications</h2></div>
          <div className="side"><p>Five certifications, from Adobe, Salesforce and Google Cloud.</p></div>
          <ul className="steps">{certificates.map(([t, by]) => <li key={t}>{t}, {by}</li>)}</ul>
        </Stop>

        <div className="sheet" ref={sheet}>
          <section id="experience" className="wrap">
            <h2>Experience</h2>
            <p className="statement">{about[0]} {about[1]}</p>
            <div className="line">
              {jobs.map((j) => (
                <article className="job" key={j.company}>
                  <header>
                    <h3>{j.company}</h3>
                    <p>{j.title}</p>
                    <p className="quiet">{j.dates}<br />{j.place}</p>
                  </header>
                  <div className="duties">
                    {j.groups.map((g) => (
                      <div key={g.name ?? j.company}>
                        {g.name && <h4>{g.name}</h4>}
                        <ul>{g.points.map((t) => <li key={t}>{t}</li>)}</ul>
                      </div>
                    ))}
                  </div>
                </article>
              ))}
              <section className="job" aria-labelledby="education-title">
                <header><h3 id="education-title">Education</h3></header>
                <ul className="duties schools">
                  {education.map(([t, at, when]) => <li key={t}><h4>{t}</h4><p className="quiet">{at}<br />{when}</p></li>)}
                </ul>
              </section>
            </div>
          </section>
        </div>

        <Stop id="contact" label="contact-title" className="contact">
          <h2 id="contact-title">Hiring, or have two systems that should talk?</h2>
          <p>I'm in Hyderabad, and open to work here or remotely within India.</p>
          <div className="actions">
            <a className="btn solid" href={`mailto:${person.email}`}>Email me</a>
            <a className="btn" href={person.cvView} target="_blank" rel="noopener noreferrer">View CV</a>
          </div>
          <ul className="reach">
            <li><a href={`mailto:${person.email}`}>{person.email}</a></li>
            <li><a href={`tel:${person.phone.replaceAll(' ', '')}`}>{person.phone}</a></li>
            <li><a href={person.linkedin} target="_blank" rel="noopener noreferrer">LinkedIn</a></li>
            <li><a href={person.github} target="_blank" rel="noopener noreferrer">GitHub</a></li>
          </ul>
        </Stop>
      </main>
      <footer className="foot">Product names and logos are trademarks of their owners.</footer>
    </div>
  )
}
