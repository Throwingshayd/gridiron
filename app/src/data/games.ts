import type { Game } from '../types'

function kickoffTime(game: Game) {
  const timestamp = Date.parse(game.date)
  return Number.isFinite(timestamp) ? timestamp : 0
}

export function sortGamesNewestFirst(games: Game[]) {
  return [...games].sort(
    (left, right) => kickoffTime(right) - kickoffTime(left),
  )
}

export function gameStatusLabel(game: Game) {
  if (game.status === 'live') return game.statusText
  if (game.status === 'final') return 'Final'
  if (/\bTBD\b/i.test(game.statusText)) return 'Time TBC'
  return new Intl.DateTimeFormat('en-AU', {
    timeZone: 'Australia/Melbourne',
    weekday: 'short',
    hour: 'numeric',
    minute: '2-digit',
  }).format(new Date(game.date))
}
