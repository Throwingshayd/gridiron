import { describe, expect, it } from 'vitest'
import { normalizeGame } from './espn'

describe('normalizeGame', () => {
  it('maps scores, logos, status, and halftime totals', () => {
    const game = normalizeGame({
      id: 'game-1',
      date: '2026-11-29T21:00:00Z',
      status: {
        type: {
          state: 'post',
          shortDetail: 'Final',
        },
      },
      competitions: [
        {
          venue: { fullName: 'Test Stadium' },
          competitors: [
            {
              homeAway: 'home',
              score: '27',
              linescores: [{ value: 7 }, { value: 10 }, { value: 3 }],
              team: {
                id: '1',
                abbreviation: 'HME',
                displayName: 'Home Team',
                logo: 'https://example.com/home.png',
              },
            },
            {
              homeAway: 'away',
              score: '24',
              linescores: [{ value: 3 }, { value: 7 }, { value: 7 }],
              team: {
                id: '2',
                abbreviation: 'AWY',
                displayName: 'Away Team',
                logo: 'https://example.com/away.png',
              },
            },
          ],
        },
      ],
    })

    expect(game).toMatchObject({
      id: 'game-1',
      status: 'final',
      venue: 'Test Stadium',
      homeScore: 27,
      awayScore: 24,
      homeHalftimeScore: 17,
      awayHalftimeScore: 10,
      home: {
        abbreviation: 'HME',
        logo: 'https://example.com/home.png',
      },
    })
  })

  it('keeps missing halftime data unknown instead of inventing a score', () => {
    const game = normalizeGame({
      id: 'game-2',
      status: { type: { state: 'pre', shortDetail: 'Sun 1:00 PM' } },
      competitions: [
        {
          competitors: [
            {
              homeAway: 'home',
              team: { id: '1', abbreviation: 'HME' },
            },
            {
              homeAway: 'away',
              team: { id: '2', abbreviation: 'AWY' },
            },
          ],
        },
      ],
    })

    expect(game.status).toBe('pre')
    expect(game.homeHalftimeScore).toBeUndefined()
    expect(game.awayHalftimeScore).toBeUndefined()
  })
})
