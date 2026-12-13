import { useRef, useState } from 'react'
import { person, projects } from './content.js'
import { calm, clamp, useScene } from './motion.js'
import { ICON, out, Pill } from './parts.jsx'
import { ROW_STEP, rowAt } from './row.js'

const row = projects.filter((p) => p.at), apps = projects.filter((p) => !p.at)

// The automations: each stands on the reflecting floor as a screen, one after another.
export function Work({ flat }) {
  const [now, setNow] = useState(0)
  const ref = useScene('work', (t) => { if (t > -1.2 && t < 5) setNow(Math.round(rowAt(t))) })
  return (
    <section ref={ref} id="work" data-scene className="scene work" style={{ '--screens': 1 + row.length * ROW_STEP }} aria-labelledby="work-title">
      <div className="pin">
        <h2 id="work-title" className="mono over">Automations I have built<span aria-hidden="true">{now + 1} of {row.length}</span></h2>
        {flat && <img className="poster" src={`/still/${row[now].id}.jpg`} alt="" />}
        {row.map((p, i) => (
          <article key={p.id} className="caption" data-on={i === now || undefined}>
            <h3><span className="mono">{p.title}, at {p.at}</span> {p.line}</h3>
            <p className="what">{p.text}</p>
            <div className="how"><ol>{p.steps.map((s) => <li key={s}>{s}</li>)}</ol></div>
          </article>
        ))}
      </div>
    </section>
  )
}

const STEP = 0.55 // screens of scroll for each step of a web app

// The web apps: a screen that plays the app's steps as you scroll.
export function Apps() {
  const [at, setAt] = useState([0, 0]), card = useRef(null)
  const all = apps.flatMap((p, a) => p.steps.map((_, s) => [a, s]))
  const ref = useScene('apps', (t) => {
    if (t < -1.2 || t > 5) return
    const n = Math.min(all.length - 1, Math.max(0, Math.floor(t / STEP)))
    setAt((c) => (c[0] === all[n][0] && c[1] === all[n][1] ? c : all[n]))
    if (card.current && !calm()) { const k = clamp(t, -1, 4); card.current.style.setProperty('--tilt', (k < 0 ? 1 - k * -1 : 0).toFixed(3)); card.current.style.setProperty('--sway', Math.sin(k * 1.9).toFixed(3)); card.current.style.setProperty('--come', clamp(-k).toFixed(3)) }
  })
  const [app, step] = at
  return (
    <section ref={ref} id="apps" data-scene className="scene apps" style={{ '--screens': 1.25 + all.length * STEP }} aria-labelledby="apps-title">
      <div className="pin">
        <h2 id="apps-title" className="mono over">Web apps I have built</h2>
        <div className="texts">
          {apps.map((p, a) => (
            <article key={p.id} data-on={a === app || undefined}>
              <h3>{p.title}</h3>
              <p className="tag"><em>{p.line}</em></p>
              <p>{p.text}</p>
              <ol>{p.steps.map((s, i) => <li key={s} data-done={(a === app && i <= step) || undefined} aria-current={a === app && i === step ? 'step' : undefined}>{s}</li>)}</ol>
              <ul className="chips" aria-label="Built with">{p.tools.map((t) => <li key={t}><img src={`/icons/${ICON[t]}.svg`} alt="" width="18" height="18" />{t}</li>)}</ul>
            </article>
          ))}
          <Pill href={person.github} tone="blue" {...out}>Code on GitHub</Pill>
        </div>
        <figure ref={card} className="device">
          <div className="slab" aria-hidden="true">
            <div className="screen" data-on={app === 0 || undefined}><Shop step={app === 0 ? step : 0} /></div>
            <div className="screen" data-on={app === 1 || undefined}><Tasks step={app === 1 ? step : 0} /></div>
          </div>
          <figcaption className="mono">Drawing of how it works, not a screenshot</figcaption>
        </figure>
      </div>
    </section>
  )
}

const SHAPES = ['M30 8a22 22 0 100 44 22 22 0 000-44z', 'M8 50L30 10l22 40z', 'M10 12h40v36H10z', 'M30 6l7 16 17 2-13 11 4 17-15-9-15 9 4-17L6 24l17-2z', 'M8 30a22 22 0 0144 0v20H8z', 'M30 8l22 22-22 22L8 30z']
const Shop = ({ step }) => (
  <div className="ui shop" data-step={step}>
    <header><b>Shop</b><span className="cart">Cart<i>{step > 0 ? 2 : 1}</i></span></header>
    <div className="goods">{SHAPES.map((d, i) => <div key={d} className="good" data-in={i === 1 || (i === 3 && step > 0) || undefined}><svg viewBox="0 0 60 60"><path d={d} /></svg><u /><s /></div>)}</div>
    <div className="order">
      <p>{['In the cart', 'Server checks the order', 'Payment'][step]}</p>
      <div className="lines"><span /><span data-in={step > 0 || undefined} /></div>
      <div className="pay"><span>{step < 2 ? 'Pay with Razorpay' : 'Paid with Razorpay'}</span></div>
    </div>
  </div>
)

const CARDS = [['a', 0, 0], ['b', 0, 1], ['c', 1, 0], ['d', 2, 0]]
const Board = ({ step, label }) => (
  <div className="board">
    <header><b>{label}</b><span className="live">{step === 2 ? 'Live' : ''}</span></header>
    <div className="cols">{['To do', 'Doing', 'Done'].map((t) => <p key={t}>{t}</p>)}
      {CARDS.map(([id, c, y]) => { const moved = id === 'a' && step > 0; return <div key={id} className={`task ${id}`} style={{ '--c': moved ? step === 2 ? 2 : 1 : c, '--y': moved ? 1 : id === 'b' && step > 0 ? 0 : y }}><u /><s /></div> })}
      <div className="task new" style={{ '--c': 0, '--y': step > 0 ? 1 : 2 }} data-in={step > 0 || undefined}><u /><s /></div>
    </div>
  </div>
)
const Tasks = ({ step }) => (
  <div className="ui tasks" data-step={step}>
    <Board step={step} label="Tasks" />
    <div className="login"><b>Sign in</b><span /><span /><i>Signed in with JWT</i></div>
    <div className="second"><Board step={step === 2 ? 2 : 0} label="Another window" /></div>
  </div>
)
