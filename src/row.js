import { projects } from './content.js'
import { clamp, ease } from './motion.js'

// Which automation stands in the middle: the row rests on each one, then glides to the next.
export const ROW = projects.filter((p) => p.at).map((p) => p.id)
export const ROW_STEP = 0.9 // screens of scroll for each
export function rowAt(work) {
  const x = clamp(work / ROW_STEP - 0.1, 0, ROW.length - 1), i = Math.min(ROW.length - 2, Math.floor(x))
  return i + ease(clamp((x - i - 0.3) / 0.7))
}
