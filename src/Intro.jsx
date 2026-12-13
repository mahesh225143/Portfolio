import { useMemo, useRef } from 'react'
import { about, facts, numbers, person, promise } from './content.js'
import { calm, clamp, ease, mix, smooth, useScene } from './motion.js'
import { Pill, Serif, Signature } from './parts.jsx'

// The first long scene. The numbers are screens of scroll:
// 0 the doorway, 1 through it, 1.15 the blue page, 1.75 it shrinks to an arch, 3.1 the arch opens, 3.9 about me.
const snap = (a, b, x) => (calm() ? (x >= (a + b) / 2 ? 1 : 0) : smooth(a, b, x))
const show = (el, k, y = 0) => { if (!el) return; el.style.opacity = k.toFixed(3); el.style.visibility = k < 0.01 ? 'hidden' : 'visible'; el.style.transform = y ? `translate3d(0,${y.toFixed(1)}px,0)` : 'none'; el.style.setProperty('--on', k > 0.5 ? 1 : 0) }

// The arch the page folds into: [width, height] as a share of the window, and how far down its middle sits.
const arch = (w, h) => (w < h ? [Math.min(w * 0.4, 210), h * 0.36, h * 0.47] : [Math.min(w * 0.2, 300), Math.min(h * 0.6, 520), h * 0.52])

export default function Intro({ flat, tall }) {
  const r = useRef({}).current, set = (n) => (el) => { r[n] = el }
  const words = useMemo(() => { let i = 0; return about.map((p) => p.split('*').map((t, k) => ({ it: k % 2 === 1, words: t.split(/(\s+)/).map((w) => (/\S/.test(w) ? { w, i: i++ } : w)) }))) }, [])
  const total = useMemo(() => about.join(' ').split(/\s+/).length + 1, [])

  const ref = useScene('intro', (t, len) => {
    const past = t > len + 1.05
    if (past && r.past) return
    r.past = past
    const W = innerWidth, H = r.sheet.offsetHeight || innerHeight
    // first screen
    const gone = snap(0.04, 0.36, t)
    show(r.hero, 1 - gone, calm() ? 0 : -gone * 70)
    // the sheet: whole page, arch, whole page
    const on = snap(0.88, 0.98, t), fold = calm() ? snap(1.75, 2.1, t) : ease(clamp((t - 1.72) / 0.6)), open = calm() ? snap(3.1, 3.6, t) : ease(clamp((t - 3.05) / 0.85)), k = fold * (1 - open)
    const [aw, ah, ay] = arch(W, H), w = mix(W, aw, k), h = mix(H, ah, k), top = mix(0, ay - ah / 2, k), side = (W - w) / 2, round = (w / 2) * smooth(0, 0.35, k)
    r.sheet.style.visibility = on < 0.01 ? 'hidden' : 'visible'; r.sheet.style.opacity = on.toFixed(3)
    r.sheet.style.clipPath = k < 0.001 ? (t > 3.5 ? 'inset(0 round 0 0 34px 34px)' : 'none') : `inset(${top.toFixed(1)}px ${side.toFixed(1)}px ${(H - top - h).toFixed(1)}px ${side.toFixed(1)}px round ${round.toFixed(1)}px ${round.toFixed(1)}px 0 0)`
    show(r.promise, snap(0.92, 1.08, t) * (1 - snap(1.66, 1.86, t)), calm() ? 0 : mix(50, 0, smooth(0.9, 1.2, t)) - smooth(1.66, 1.95, t) * 40)
    r.clouds.style.opacity = (smooth(1.8, 2.3, t)).toFixed(3); r.clouds.style.visibility = t > 1.75 && t < 4 ? 'visible' : 'hidden'
    r.clouds.style.transform = `translate3d(calc(-50% + ${((t - 2.4) * -14).toFixed(1)}px),${(mix(H / 2, ay, k) - 600).toFixed(1)}px,0) scale(${(Math.max(w / 900, h / 1200) * 1.12).toFixed(4)})`
    // the numbers round the arch
    const count = snap(2.02, 2.5, t), leave = snap(3.02, 3.3, t)
    r.numbers.style.visibility = t > 1.95 && t < 3.35 ? 'visible' : 'hidden'; r.numbers.style.opacity = (1 - leave).toFixed(3)
    r.numbers.style.setProperty('--in', count.toFixed(3)); r.numbers.style.setProperty('--out', leave.toFixed(3))
    numbers.forEach(([n, sign], i) => {
      const own = calm() ? 1 : smooth(2.02 + i * 0.07, 2.42 + i * 0.07, t), el = r[`n${i}`], v = Math.round(n * own) + sign
      if (el.textContent !== v) el.textContent = v
      el.parentNode.style.setProperty('--own', own.toFixed(3))
    })
    // about me
    const me = snap(2.95, 3.3, t)
    r.about.style.opacity = me.toFixed(3); r.about.style.visibility = me < 0.01 ? 'hidden' : 'visible'; r.about.style.setProperty('--on', t > 3.6 ? 1 : 0)
    const read = calm() ? 1 : clamp((t - 3.75) / 0.95) * total
    if (read !== r.read) { r.read = read; for (const el of r.text.querySelectorAll('[data-w]')) { const q = calm() ? 1 : clamp(read - el.dataset.w), o = (0.2 + 0.8 * q).toFixed(2); if (el.style.opacity !== o) el.style.opacity = o } }
  })

  return (
    <section ref={ref} data-scene className="scene intro" style={{ '--screens': 6 }} aria-label="Introduction">
      <span id="about" className="mark" style={{ '--at': 3.98 }} />
      <div className="pin">
        <div ref={set('hero')} className="hero" data-at="0">
          {flat && <img className="door" src={`/still/hero${tall ? '-tall' : ''}.jpg`} alt="" />}
          <div className="hello">
            <h1><span className="mono">Hi, I&rsquo;m {person.name}</span>{' '}<span className="role">{person.role.map((t, i) => <span className="line" key={t}><span style={{ '--i': i }}>{t}{' '}</span></span>)}</span></h1>
            <div className="row">
              <Pill href={person.cvDownload} down>Download my CV</Pill>
              <a className="plain" href="#work">See my work</a>
            </div>
          </div>
          <div className="aside"><p>{person.lead}</p><Signature /></div>
        </div>

        <div ref={set('sheet')} className="sky">
          <div ref={set('clouds')} className="clouds" aria-hidden="true" />
          <div ref={set('promise')} className="promise">
            <p className="mono">What I do</p>
            <h2><Serif text={promise} /></h2>
            <Signature />
          </div>
          <div ref={set('about')} className="about" data-at="3.98">
            <div className="window" aria-hidden="true">
              <Chain />
            </div>
            <div className="words">
              <h2 className="mono">About me</h2>
              <div ref={set('text')} className="statement">
                {words.map((p, n) => (
                  <p key={n}>{p.map((t, k) => { const all = t.words.map((w) => (typeof w === 'string' ? w : <span key={w.i} data-w={w.i}>{w.w}</span>)); return t.it ? <em key={k}>{all}</em> : all })}</p>
                ))}
              </div>
            </div>
            <dl className="facts">{facts.map(([a, b]) => <div key={a}><dt>{a}</dt><dd>{b}</dd></div>)}</dl>
          </div>
        </div>

        <ul ref={set('numbers')} className="numbers">
          {numbers.map(([n, sign, what], i) => (
            <li key={what} data-n={i}>
              <span ref={set(`n${i}`)} className="figure" aria-hidden="true">0</span>
              <p><span className="sr">{n}{sign} </span>{what}</p>
              <i aria-hidden="true" />
            </li>
          ))}
        </ul>
      </div>
    </section>
  )
}

// What I do, in one picture: a change in Workfront travels through Fusion to Salesforce.
const Chain = () => (
  <div className="chain">
    <svg viewBox="0 0 100 200" preserveAspectRatio="none"><path d="M50 0C50 30 72 40 72 66S28 108 28 134 50 170 50 200" pathLength="100" /><path className="spark" d="M50 0C50 30 72 40 72 66S28 108 28 134 50 170 50 200" pathLength="100" /></svg>
    {['adobe-icon', 'fusion', 'salesforce'].map((n, i) => <span key={n} style={{ '--i': i }}><img src={`/icons/${n}.svg`} alt="" width="40" height="40" /></span>)}
  </div>
)
