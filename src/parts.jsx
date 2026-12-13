import { person, toolGroups } from './content.js'

export const TOOLS = toolGroups.flatMap((g) => g.tools.map((t) => ({ name: t[0], icon: t[1], use: t[2], short: t[3] ?? t[0], group: g.id })))
export const ICON = Object.fromEntries(TOOLS.map((t) => [t.name, t.icon]))

// *Stars* mark the words set in italics.
export const Serif = ({ text }) => text.split('*').map((t, i) => (i % 2 ? <em key={i}>{t}</em> : t))

export const Arrow = ({ down }) => (
  <svg viewBox="0 0 16 16" width="16" height="16" aria-hidden="true" fill="none" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round">
    {down ? <path d="M8 2.5v9M4 8l4 4 4-4" /> : <path d="M4.5 11.5l7-7M5.5 4.5h6v6" />}
  </svg>
)

export const Pill = ({ children, down, tone = 'light', ...rest }) => (
  <a className={`pill ${tone}`} {...rest}><span>{children}</span><i><Arrow down={down} /></i></a>
)

export const out = { target: '_blank', rel: 'noopener noreferrer' }

export const Signature = () => <p className="signature" aria-hidden="true">{person.first}</p>
