import { describe, expect, it } from 'vitest'
import type { Game } from '../types'
import {
  normalizeGame,
  normalizePlay,
  normalizePlayerLeaders,
  normalizeSchedule,
  normalizeStandings,
  summaryGame,
} from './espn'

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

  it('uses display values when ESPN sends null numeric line scores', () => {
    const game = normalizeGame({
      id: 'game-3',
      status: { type: { state: 'post', shortDetail: 'Final' } },
      competitions: [
        {
          competitors: [
            {
              homeAway: 'home',
              team: { id: '1', abbreviation: 'LAR' },
              linescores: [
                { value: null, displayValue: '6' },
                { value: null, displayValue: '7' },
              ],
            },
            {
              homeAway: 'away',
              team: { id: '2', abbreviation: 'GB' },
              linescores: [
                { value: null, displayValue: '3' },
                { value: null, displayValue: '10' },
              ],
            },
          ],
        },
      ],
    })

    expect(game.homeHalftimeScore).toBe(13)
    expect(game.awayHalftimeScore).toBe(13)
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

  it('separates punt flight from the receiving team return', () => {
    const play = normalizePlay(
      {
        id: 'punt-1',
        type: { text: 'Punt' },
        text: 'E.Evans punts 54 yards to GB 12. S.Moore to GB 23 for 11 yards.',
        start: {
          distance: 11,
          possessionText: 'LAR 34',
          yardsToEndzone: 34,
          team: { id: '14' },
        },
        end: {
          possessionText: 'GB 23',
          yardsToEndzone: 77,
          team: { id: '9' },
        },
      },
      'drive-3',
      [
        {
          id: '14',
          abbreviation: 'LAR',
          displayName: 'Los Angeles Rams',
          logo: '',
        },
        {
          id: '9',
          abbreviation: 'GB',
          displayName: 'Green Bay Packers',
          logo: '',
        },
      ],
    )

    expect(play).toMatchObject({
      possession: '9',
      from: 66,
      to: 23,
      flightFrom: 66,
      flightTo: 12,
      important: true,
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

describe('normalizeStandings', () => {
  it('maps conference seeds, division ranks, records, and form', () => {
    const standings = normalizeStandings({
      season: { year: 2026 },
      children: [
        {
          abbreviation: 'AFC',
          children: [
            {
              name: 'AFC East',
              standings: {
                entries: [
                  {
                    team: {
                      id: '2',
                      abbreviation: 'BUF',
                      displayName: 'Buffalo Bills',
                      logos: [{ href: 'https://example.com/buf.png' }],
                    },
                    stats: [
                      { name: 'playoffSeed', value: 1 },
                      { name: 'wins', value: 10 },
                      { name: 'losses', value: 1 },
                      { name: 'ties', value: 0 },
                      { name: 'streak', displayValue: 'W7' },
                      {
                        name: 'pointDifferential',
                        displayValue: '+108',
                      },
                    ],
                  },
                ],
              },
            },
          ],
        },
      ],
    })

    expect(standings).toEqual({
      seasonYear: 2026,
      teams: [
        {
          team: {
            id: '2',
            abbreviation: 'BUF',
            displayName: 'Buffalo Bills',
            logo: 'https://example.com/buf.png',
          },
          conference: 'AFC',
          division: 'AFC East',
          conferenceRank: 1,
          divisionRank: 1,
          wins: 10,
          losses: 1,
          ties: 0,
          streak: 'W7',
          pointDifferential: '+108',
        },
      ],
    })
  })
})

describe('normalizePlayerLeaders', () => {
  it('selects each team leader by yards and retains the stat line', () => {
    const leaders = normalizePlayerLeaders({
      boxscore: {
        players: [
          {
            team: { id: '9' },
            statistics: [
              {
                name: 'receiving',
                labels: ['REC', 'YDS', 'TD', 'TGTS'],
                athletes: [
                  {
                    athlete: {
                      id: '1',
                      displayName: 'First Receiver',
                      jersey: '11',
                    },
                    stats: ['5', '48', '0', '6'],
                  },
                  {
                    athlete: {
                      id: '2',
                      displayName: 'Top Receiver',
                      jersey: '9',
                      headshot: { href: 'https://example.com/player.png' },
                    },
                    stats: ['4', '82', '1', '5'],
                  },
                ],
              },
            ],
          },
        ],
      },
    })

    expect(leaders).toEqual([
      {
        category: 'receiving',
        teamId: '9',
        playerId: '2',
        name: 'Top Receiver',
        headshot: 'https://example.com/player.png',
        jersey: '9',
        stats: [
          { label: 'REC', value: '4' },
          { label: 'YDS', value: '82' },
          { label: 'TD', value: '1' },
          { label: 'TGTS', value: '5' },
        ],
      },
    ])
  })
})

describe('summaryGame', () => {
  it('preserves known halftime totals when the summary omits line scores', () => {
    const fallback = {
      id: 'game-1',
      date: '2026-11-30T01:00:00Z',
      status: 'final',
      statusText: 'Final',
      venue: 'Test Stadium',
      home: {
        id: '14',
        abbreviation: 'LAR',
        displayName: 'Los Angeles Rams',
        logo: '',
      },
      away: {
        id: '9',
        abbreviation: 'GB',
        displayName: 'Green Bay Packers',
        logo: '',
      },
      homeScore: 26,
      awayScore: 13,
      homeHalftimeScore: 13,
      awayHalftimeScore: 13,
    } satisfies Game

    const result = summaryGame(
      {
        header: {
          competitions: [
            {
              status: { type: { state: 'post', shortDetail: 'Final' } },
              competitors: [
                {
                  homeAway: 'home',
                  score: '26',
                  team: { id: '14', abbreviation: 'LAR' },
                },
                {
                  homeAway: 'away',
                  score: '13',
                  team: { id: '9', abbreviation: 'GB' },
                },
              ],
            },
          ],
        },
      },
      fallback,
    )

    expect(result.homeHalftimeScore).toBe(13)
    expect(result.awayHalftimeScore).toBe(13)
  })
})
