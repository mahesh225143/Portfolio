import { useEffect, useRef, useState } from 'react'
import { ballBox } from './balls.js'
import { toolGroups, toolsIntro } from './content.js'
import { calm, clamp, useScene } from './motion.js'
import { Serif, TOOLS } from './parts.jsx'

const BIG = { 'adobe-icon': 1.62, fusion: 1.62, salesforce: 1.22, react: 1.16, 'nodejs-icon': 1.08 }
const order = TOOLS.map((_, i) => (i * 11) % TOOLS.length).map((i) => TOOLS[i]) // mixed, so the colours spread out

export default function Tools() {
  const box = useRef(null), world = useRef(null), wipe = useRef(null), [picked, setPicked] = useState(null), [group, setGroup] = useState(null)
  useEffect(() => {
    const w = ballBox(box.current, [...box.current.querySelectorAll('.ball')], { calm: calm(), weights: order.map((t) => BIG[t.icon] ?? 1) })
    world.current = w
    return () => w.stop()
  }, [])
  const ref = useScene('tools', (t, len) => {
    if (t > -0.45) world.current?.start()
    const k = calm() ? 0 : clamp((t - 0.75) / 0.75)
    wipe.current.style.visibility = k > 0 ? 'visible' : 'hidden'; wipe.current.style.transform = `translate3d(-50%,${((1 - k * 1.34) * innerHeight).toFixed(1)}px,0)`
  })
  const tool = TOOLS.find((t) => t.icon === picked)
  return (
    <section ref={ref} id="tools" data-scene className="scene tools" style={{ '--screens': calm() ? 1.5 : 2.6 }} aria-labelledby="tools-title">
      <div className="pin" data-at="0">
        <div className="top">
          <h2 id="tools-title"><Serif text="Tools I *work with*" /></h2>
          <div className="about-tool" aria-live="polite">
            {tool ? <p key={tool.name}><b>{tool.name}</b> {tool.use}</p> : <p>{toolsIntro}</p>}
          </div>
          <div className="groups" role="group" aria-label="Show one kind of tool">
            {toolGroups.map((g) => <button key={g.id} data-group={g.id} aria-pressed={group === g.id} onClick={() => { const on = group !== g.id; setGroup(on ? g.id : null); if (on) order.forEach((t, i) => t.group === g.id && world.current.hop(i)) }}>{g.title}</button>)}
          </div>
        </div>
        <div ref={box} className="box">
          {order.map((t, i) => (
            <button key={t.name} className="ball" data-group={t.group} data-dim={(group && group !== t.group) || undefined} aria-label={t.name} aria-pressed={picked === t.icon}
              onClick={(e) => { if (e.detail && world.current.wasDrag()) { setPicked(t.icon); return } const on = picked !== t.icon; setPicked(on ? t.icon : null); if (on) world.current.hop(i) }}>
              <span className="label"><img src={`/icons/${t.icon}.svg`} alt="" draggable="false" /><b aria-hidden="true">{t.short}</b></span>
            </button>
          ))}
        </div>
        <div ref={wipe} className="wipe" aria-hidden="true" />
      </div>
    </section>
  )
}
