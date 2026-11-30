import { describe, expect, it } from 'vitest'
import type { Game } from '../types'
import { gameStatusLabel, sortGamesNewestFirst } from './games'

function game(id: string, date: string) {
  return { id, date } as Game
}

describe('sortGamesNewestFirst', () => {
  it('puts upcoming and recently played games above earlier-week games', () => {
    const thursday = game('thursday', '2026-11-26T17:00:00Z')
    const sunday = game('sunday', '2026-11-29T18:00:00Z')
    const monday = game('monday', '2026-11-30T01:00:00Z')

    expect(
      sortGamesNewestFirst([thursday, monday, sunday]).map(
        (candidate) => candidate.id,
      ),
    ).toEqual(['monday', 'sunday', 'thursday'])
  })

  it('does not mutate the feed order held in state', () => {
    const games = [
      game('older', '2026-11-26T17:00:00Z'),
      game('newer', '2026-11-30T01:00:00Z'),
    ]

    sortGamesNewestFirst(games)

    expect(games.map((candidate) => candidate.id)).toEqual(['older', 'newer'])
  })
})

describe('gameStatusLabel', () => {
  it('does not present an ESPN placeholder kickoff as a confirmed time', () => {
    const placeholder = {
      date: '2027-01-10T05:00:00Z',
      status: 'pre',
      statusText: 'TBD',
    } as Game

    expect(gameStatusLabel(placeholder)).toBe('Time TBC')
  })
})
