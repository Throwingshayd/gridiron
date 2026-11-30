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
