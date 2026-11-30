import type { Play, Team } from '../types'

const CLOCK_EVENT =
  /^(end (quarter|game)|official timeout|timeout|two-minute warning)/i

export function hasPlayMovement(play: Play) {
  return play.movement !== false && !CLOCK_EVENT.test(play.text.trim())
}

export function formatFieldPosition(
  yard: number,
  offense: Team,
  defense: Team,
) {
  const position = Math.max(0, Math.min(100, Math.round(yard)))
  if (position === 0) return `${offense.abbreviation} goal line`
  if (position === 50) return 'Midfield'
  if (position === 100) return `${defense.abbreviation} end zone`
  return position < 50
    ? `${offense.abbreviation} ${position}`
    : `${defense.abbreviation} ${100 - position}`
}
