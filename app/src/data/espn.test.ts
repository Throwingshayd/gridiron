import { describe, expect, it } from 'vitest'
import { normalizeGame, normalizePlay, normalizeSchedule } from './espn'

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

describe('normalizePlay', () => {
  it('orients a kickoff around the receiving team and its final ball spot', () => {
    const play = normalizePlay(
      {
        id: 'kickoff-1',
        type: { text: 'Kickoff' },
        text: 'Kicker kicks from LA 35 to GB 11. Returned to GB 23.',
        start: {
          distance: 0,
          yardsToEndzone: 65,
          team: { id: 'LAR' },
        },
        end: {
          yardsToEndzone: 77,
          team: { id: 'GB' },
        },
      },
      'drive-1',
    )

    expect(play).toMatchObject({
      possession: 'GB',
      kind: 'kick',
      from: 65,
      to: 23,
    })
  })

  it('distinguishes penalty movement from a completed pass or run', () => {
    const play = normalizePlay(
      {
        id: 'penalty-1',
        type: { text: 'Penalty' },
        text: 'Defensive pass interference, 37 yards - No Play.',
        start: {
          distance: 10,
          yardsToEndzone: 69,
          team: { id: 'LAR' },
        },
        end: {
          yardsToEndzone: 32,
          team: { id: 'LAR' },
        },
      },
      'drive-2',
    )

    expect(play).toMatchObject({
      possession: 'LAR',
      kind: 'penalty',
      from: 31,
      to: 68,
    })
  })
})

describe('normalizeSchedule', () => {
  it('extracts the regular-season week list and selected week', () => {
    const schedule = normalizeSchedule({
      season: { year: 2026, type: 2 },
      week: { number: 12 },
      leagues: [
        {
          calendar: [
            {
              value: '2',
              entries: [
                {
                  label: 'Week 12',
                  detail: 'Nov 25-Dec 1',
                  value: '12',
                  startDate: '2026-11-25T08:00Z',
                  endDate: '2026-12-02T07:59Z',
                },
                {
                  label: 'Week 13',
                  detail: 'Dec 2-8',
                  value: '13',
                  startDate: '2026-12-02T08:00Z',
                  endDate: '2026-12-09T07:59Z',
                },
              ],
            },
          ],
        },
      ],
      events: [],
    })

    expect(schedule).toMatchObject({
      seasonYear: 2026,
      seasonType: 2,
      currentWeek: 12,
      weeks: [
        { number: 12, label: 'Week 12', detail: 'Nov 25-Dec 1' },
        { number: 13, label: 'Week 13', detail: 'Dec 2-8' },
      ],
    })
  })
})
