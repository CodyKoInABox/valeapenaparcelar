/** Shared SVG chart helpers (no external chart library). */

export function clamp(value: number, min: number, max: number): number {
  return Math.min(max, Math.max(min, value))
}

/** Nice round upper bound for chart axes. */
export function niceCeil(value: number): number {
  if (!Number.isFinite(value) || value <= 0) return 1
  const exp = Math.floor(Math.log10(value))
  const fraction = value / 10 ** exp
  let nice: number
  if (fraction <= 1) nice = 1
  else if (fraction <= 2) nice = 2
  else if (fraction <= 5) nice = 5
  else nice = 10
  return nice * 10 ** exp
}

export function buildAreaPath(
  points: ReadonlyArray<{ x: number; y: number }>,
  baselineY: number,
): string {
  if (points.length === 0) return ''
  const first = points[0]!
  const last = points[points.length - 1]!
  const line = points.map((p, i) => `${i === 0 ? 'M' : 'L'}${p.x},${p.y}`).join(' ')
  return `${line} L${last.x},${baselineY} L${first.x},${baselineY} Z`
}

export function buildLinePath(
  points: ReadonlyArray<{ x: number; y: number }>,
): string {
  return points.map((p, i) => `${i === 0 ? 'M' : 'L'}${p.x},${p.y}`).join(' ')
}
