import { useEffect, useRef, useState } from 'react'
import { certificates, education, jobs, person } from './content.js'
import { clamp, mix, smooth, useScene } from './motion.js'
import { Arrow, out, Pill, Serif, Signature } from './parts.jsx'

const START = 2016, END = new Date().getFullYear() + new Date().getMonth() / 12
const stops = [
  ...jobs.map((j) => ({ key: j.company, at: j.company, what: j.title, when: j.dates, where: j.place, groups: j.groups, span: [j.span[0], Math.min(j.span[1], END)] })),
  ...education.map(([what, at, when, span]) => ({ key: at, at, what, when, span })),
]
// The dial: 2016 at the lower left, today at the lower right.
const turn = (y) => ((y - START) / (END - START)) * 290 - 145
const at = (y, r) => { const a = ((turn(y) - 90) * Math.PI) / 180; return [300 + Math.cos(a) * r, 300 + Math.sin(a) * r] }
const arc = (a, b, r) => { const [x, y] = at(a, r), [X, Y] = at(b, r); return `M${x.toFixed(1)} ${y.toFixed(1)}A${r} ${r} 0 ${turn(b) - turn(a) > 180 ? 1 : 0} 1 ${X.toFixed(1)} ${Y.toFixed(1)}` }
const ticks = Array.from({ length: Math.floor((END - START) * 12) + 1 }, (_, i) => START + i / 12)

export function Journey() {
  const r = useRef({}).current, [now, setNow] = useState(0)
  const ref = useScene('journey', (t) => {
    if (t < -1.1 || !r.list) return
    const mid = innerHeight * (innerWidth < 900 ? 0.66 : 0.5), kids = [...r.list.children]
    let i = 0, k = 0
    kids.forEach((el, n) => { const b = el.getBoundingClientRect(); if (b.top < mid) { i = n; k = clamp((mid - b.top) / b.height) } })
    const s = stops[i], y = mix(s.span[1], s.span[0], smooth(0.12, 0.9, k)), [px, py] = at(y, 262)
    setNow(i)
    r.year.textContent = Math.floor(y + 0.02)
    r.knob.setAttribute('transform', `translate(${px.toFixed(1)} ${py.toFixed(1)})`)
    r.hand.setAttribute('transform', `rotate(${turn(y).toFixed(2)} 300 300)`)
  })
  return (
    <section ref={ref} id="experience" data-scene className="journey" aria-labelledby="journey-title">
      <h2 id="journey-title"><Serif text="Experience *and education*" /></h2>
      <div className="split">
        <div className="dial" aria-hidden="true">
          <svg viewBox="0 0 600 600">
            {ticks.map((y, i) => { const big = i % 12 === 0, [a, b] = at(y, 226), [c, d] = at(y, big ? 206 : 218); return <line key={y} x1={a} y1={b} x2={c} y2={d} className={big ? 'big' : ''} /> })}
            <path className="track" d={arc(START, END, 262)} />
            {stops.map((s, i) => <path key={s.key} d={arc(s.span[0] + 0.03, s.span[1] - 0.03, 262)} className="span" data-on={i === now || undefined} />)}
            <path ref={(e) => { r.hand = e }} className="hand" d="M300 106V150" />
            <g ref={(e) => { r.knob = e }}><circle r="15" /><circle r="6" /></g>
          </svg>
          <p><b ref={(e) => { r.year = e }}>{Math.floor(END)}</b><span>{stops[now].at}</span></p>
        </div>
        <ol ref={(e) => { r.list = e }} className="stops">
          {stops.map((s, i) => (
            <li key={s.key} data-on={i === now || undefined}>
              <p className="mono">{s.when}</p>
              <h3>{s.at}</h3>
              <p className="post">{s.what}{s.where && `, ${s.where}`}</p>
              {s.groups?.map((g) => (
                <div key={g.name ?? s.key}>
                  {g.name && <h4>{g.name}</h4>}
                  <ul>{g.points.map((t) => <li key={t}>{t}</li>)}</ul>
                </div>
              ))}
            </li>
          ))}
        </ol>
      </div>
    </section>
  )
}

export function Papers() {
  const ref = useScene('papers', () => {})
  return (
    <section ref={ref} id="certificates" data-scene className="papers" aria-labelledby="papers-title">
      <div className="lead"><span className="figure" aria-hidden="true">{certificates.length}</span><h2 id="papers-title"><Serif text="certifications, *from the makers of the tools*" /></h2></div>
      <ul>
        {certificates.map(([t, by, icon]) => <li key={t}><span className="seal"><img src={`/icons/${icon}.svg`} alt="" width="30" height="30" /></span><h3>{t}</h3><p className="mono">{by}</p></li>)}
      </ul>
    </section>
  )
}

const clock = new Intl.DateTimeFormat('en-IN', { hour: 'numeric', minute: '2-digit', timeZone: 'Asia/Kolkata' })
export function End({ flat, tall }) {
  const ref = useScene('end', () => {}), [time, setTime] = useState(() => clock.format(new Date()))
  useEffect(() => { const t = setInterval(() => setTime(clock.format(new Date())), 20000); return () => clearInterval(t) }, [])
  return (
    <section ref={ref} id="contact" data-scene className="end" aria-labelledby="contact-title">
      {flat && <img className="door" src={`/still/end${tall ? '-tall' : ''}.jpg`} alt="" />}
      <div className="say">
        <h2 id="contact-title"><Serif text="Two systems that should talk? *Let’s connect them.*" /></h2>
        <div className="row">
          <Pill href={`mailto:${person.email}`}>Email me</Pill>
          <Pill href={person.cvDownload} down tone="clear">Download my CV</Pill>
        </div>
      </div>
      <footer>
        <Signature />
        <ul>
          <li><a href={`mailto:${person.email}`}>{person.email}</a></li>
          <li><a href={`tel:${person.phone.replaceAll(' ', '')}`}>{person.phone}</a></li>
          <li><a href={person.linkedin} {...out}>LinkedIn<Arrow /></a></li>
          <li><a href={person.github} {...out}>GitHub<Arrow /></a></li>
          <li><a href={person.cvView} {...out}>View CV<Arrow /></a></li>
        </ul>
        <p className="small"><span>{time} in Hyderabad</span> <span>Product names and logos are trademarks of their owners.</span></p>
      </footer>
    </section>
  )
}
