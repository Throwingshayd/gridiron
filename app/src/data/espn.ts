import type {
  Game,
  GameStatus,
  GameWithPlays,
  LeaderCategory,
  Play,
  PlayKind,
  PlayerLeader,
  Standings,
  StandingTeam,
  Team,
} from '../types'

const API_ROOTS = [
  'https://site.web.api.espn.com/apis/site/v2/sports/football/nfl',
  'https://site.api.espn.com/apis/site/v2/sports/football/nfl',
]
const STANDINGS_ROOTS = [
  'https://site.web.api.espn.com/apis/v2/sports/football/nfl/standings',
  'https://site.api.espn.com/apis/v2/sports/football/nfl/standings',
]

interface UnknownRecord {
  [key: string]: unknown
}

export interface SeasonWeek {
  number: number
  label: string
  detail: string
  startDate: string
  endDate: string
}

export interface GameSchedule {
  games: Game[]
  seasonYear: number
  seasonType: number
  currentWeek: number
  weeks: SeasonWeek[]
}

interface ScheduleQuery {
  year?: number
  seasonType?: number
  week?: number
  signal?: AbortSignal
}

function record(value: unknown): UnknownRecord {
  return value !== null && typeof value === 'object'
    ? (value as UnknownRecord)
    : {}
}

function list(value: unknown): unknown[] {
  return Array.isArray(value) ? value : []
}

function text(value: unknown, fallback = ''): string {
  return typeof value === 'string' ? value : fallback
}

function number(value: unknown, fallback = 0): number {
  const parsed = Number(value)
  return Number.isFinite(parsed) ? parsed : fallback
}

function normalizeStatus(value: unknown): GameStatus {
  if (value === 'in') return 'live'
  if (value === 'post') return 'final'
  return 'pre'
}

function normalizeTeam(value: unknown): Team {
  const competitor = record(value)
  const team = record(competitor.team)
  const firstLogo = record(list(team.logos)[0])

  return {
    id: text(team.id),
    abbreviation: text(team.abbreviation, 'NFL'),
    displayName: text(team.displayName, 'NFL Team'),
    logo: text(team.logo, text(firstLogo.href)),
  }
}

function halftimeScore(value: unknown): number | undefined {
  const quarters = list(record(value).linescores)
  if (quarters.length < 2) return undefined

  let total = 0
  for (const quarter of quarters.slice(0, 2)) {
    const lineScore = record(quarter)
    const rawValue = lineScore.value ?? lineScore.displayValue
    if (rawValue === null || rawValue === undefined || rawValue === '') {
      return undefined
    }
    const parsed = Number(rawValue)
    if (!Number.isFinite(parsed)) return undefined
    total += parsed
  }
  return total
}

export function normalizeGame(value: unknown): Game {
  const event = record(value)
  const competition = record(list(event.competitions)[0])
  const competitors = list(competition.competitors)
  const home = competitors.find(
    (competitor) => record(competitor).homeAway === 'home',
  )
  const away = competitors.find(
    (competitor) => record(competitor).homeAway === 'away',
  )
  const status = record(event.status)
  const statusType = record(status.type)

  return {
    id: text(event.id),
    date: text(event.date),
    status: normalizeStatus(statusType.state),
    statusText: text(statusType.shortDetail, text(statusType.detail)),
    venue: text(record(competition.venue).fullName, 'Venue TBC'),
    home: normalizeTeam(home),
    away: normalizeTeam(away),
    homeScore: number(record(home).score),
    awayScore: number(record(away).score),
    homeHalftimeScore: halftimeScore(home),
    awayHalftimeScore: halftimeScore(away),
  }
}

export function normalizeSchedule(value: unknown): GameSchedule {
  const payload = record(value)
  const season = record(payload.season)
  const seasonType = number(season.type, 2)
  const league = record(list(payload.leagues)[0])
  const calendar = list(league.calendar)
  const seasonCalendar = record(
    calendar.find(
      (entry) => text(record(entry).value) === String(seasonType),
    ),
  )
  const weeks = list(seasonCalendar.entries).map((entry) => {
    const week = record(entry)
    return {
      number: number(week.value),
      label: text(week.label),
      detail: text(week.detail),
      startDate: text(week.startDate),
      endDate: text(week.endDate),
    }
  })

  return {
    games: list(payload.events).map(normalizeGame),
    seasonYear: number(season.year),
    seasonType,
    currentWeek: number(record(payload.week).number, weeks[0]?.number ?? 1),
    weeks,
  }
}

function standingStat(value: unknown, name: string) {
  const statistic = list(record(value).stats).find(
    (item) => text(record(item).name) === name,
  )
  return record(statistic)
}

export function normalizeStandings(value: unknown): Standings {
  const payload = record(value)
  const teams: StandingTeam[] = []

  for (const conferenceValue of list(payload.children)) {
    const conference = record(conferenceValue)
    const conferenceName = text(conference.abbreviation)
    if (conferenceName !== 'AFC' && conferenceName !== 'NFC') continue

    for (const divisionValue of list(conference.children)) {
      const division = record(divisionValue)
      const divisionName = text(division.name)
      const entries = list(record(division.standings).entries)

      entries.forEach((entryValue, index) => {
        const entry = record(entryValue)
        const team = record(entry.team)
        const logo = record(list(team.logos)[0])

        teams.push({
          team: {
            id: text(team.id),
            abbreviation: text(team.abbreviation, 'NFL'),
            displayName: text(team.displayName, 'NFL Team'),
            logo: text(logo.href),
          },
          conference: conferenceName,
          division: divisionName,
          conferenceRank: number(
            standingStat(entry, 'playoffSeed').value,
            16,
          ),
          divisionRank: index + 1,
          wins: number(standingStat(entry, 'wins').value),
          losses: number(standingStat(entry, 'losses').value),
          ties: number(standingStat(entry, 'ties').value),
          streak: text(standingStat(entry, 'streak').displayValue, '—'),
          pointDifferential: text(
            standingStat(entry, 'pointDifferential').displayValue,
            '—',
          ),
        })
      })
    }
  }

  return {
    seasonYear: number(record(payload.season).year),
    teams,
  }
}

function playKind(value: unknown): PlayKind {
  const name = text(record(value).text).toLowerCase()
  if (name.includes('penalty')) return 'penalty'
  if (name.includes('pass') || name.includes('sack')) return 'pass'
  if (name.includes('rush')) return 'run'
  if (
    name.includes('kick') ||
    name.includes('punt') ||
    name.includes('field goal')
  ) {
    return 'kick'
  }
  return 'other'
}

function playerNames(description: string): string[] {
  return Array.from(
    new Set(description.match(/\b[A-Z]\.[A-Za-z][A-Za-z'.-]*/g) ?? []),
  ).slice(0, 4)
}

function normalizedAbbreviation(value: string) {
  if (value === 'LA') return 'LAR'
  if (value === 'JAC') return 'JAX'
  return value
}

function fieldPosition(value: string, possessionTeam?: Team) {
  const match = value.match(/\b([A-Z]{2,3})\s+(\d{1,2})\b/)
  if (!match || !possessionTeam) return undefined
  const locationTeam = normalizedAbbreviation(match[1])
  const yard = number(match[2])
  return locationTeam === possessionTeam.abbreviation ? yard : 100 - yard
}

export function normalizePlay(
  value: unknown,
  driveId: string,
  teams: Team[] = [],
): Play {
  const play = record(value)
  const start = record(play.start)
  const end = record(play.end)
  const typeName = text(record(play.type).text).toLowerCase()
  const description = text(play.text, 'Play details unavailable')
  const startToGoal = number(start.yardsToEndzone, 50)
  const endToGoal = number(end.yardsToEndzone, startToGoal)
  const startTeamId = text(record(start.team).id)
  const endTeamId = text(record(end.team).id, startTeamId)
  const possession = endTeamId || startTeamId
  const possessionTeam = teams.find((team) => team.id === possession)
  const calculatedFrom =
    possession === startTeamId ? 100 - startToGoal : startToGoal
  const calculatedTo =
    possession === endTeamId ? 100 - endToGoal : endToGoal
  const from =
    fieldPosition(
      text(start.possessionText, text(start.downDistanceText)),
      possessionTeam,
    ) ?? calculatedFrom
  const to =
    fieldPosition(
      text(end.possessionText, text(end.downDistanceText)),
      possessionTeam,
    ) ?? calculatedTo
  const yardage = number(play.statYardage, startToGoal - endToGoal)
  const isPunt = typeName.includes('punt')
  const isFieldGoal = typeName.includes('field goal')
  const puntLanding = description.match(
    /punts\s+\d+\s+yards\s+to\s+(?:the\s+)?([A-Z]{2,3})\s+(\d{1,2})/i,
  )
  const flightTo = puntLanding
    ? fieldPosition(
        `${puntLanding[1].toUpperCase()} ${puntLanding[2]}`,
        possessionTeam,
      )
    : isPunt && description.toLowerCase().includes('touchback')
      ? 0
      : undefined

  return {
    id: text(play.id),
    sequence: number(play.sequenceNumber),
    driveId,
    period: number(record(play.period).number, 1),
    clock: text(record(play.clock).displayValue, '—'),
    downDistance: text(start.shortDownDistanceText, text(record(play.type).text)),
    possession,
    kind: playKind(play.type),
    from: Math.max(0, Math.min(100, from)),
    to: Math.max(0, Math.min(100, to)),
    flightFrom: isPunt ? Math.max(0, Math.min(100, from)) : undefined,
    flightTo:
      flightTo === undefined
        ? undefined
        : Math.max(0, Math.min(100, flightTo)),
    distance: number(start.distance, 10),
    movement: !(
      typeName.includes('timeout') ||
      typeName.includes('warning') ||
      typeName.includes('end period') ||
      typeName.includes('end of half') ||
      typeName.includes('end of game')
    ),
    text: description,
    players: playerNames(description),
    homeScore: number(play.homeScore),
    awayScore: number(play.awayScore),
    scoring: Boolean(play.scoringPlay),
    important:
      Boolean(play.priority) ||
      Boolean(play.scoringPlay) ||
      isPunt ||
      isFieldGoal ||
      Math.abs(yardage) >= 20,
  }
}

const LEADER_CATEGORIES: LeaderCategory[] = [
  'passing',
  'rushing',
  'receiving',
]

export function normalizePlayerLeaders(value: unknown): PlayerLeader[] {
  const boxscore = record(record(value).boxscore)

  return list(boxscore.players).flatMap((teamValue) => {
    const teamBoxscore = record(teamValue)
    const teamId = text(record(teamBoxscore.team).id)

    return LEADER_CATEGORIES.flatMap((category) => {
      const categoryStats = record(
        list(teamBoxscore.statistics).find(
          (statistic) => text(record(statistic).name) === category,
        ),
      )
      const labels = list(categoryStats.labels).map((label) => text(label))
      const yardsIndex = labels.indexOf('YDS')
      const athletes = list(categoryStats.athletes)
      const leader = athletes.reduce<UnknownRecord | undefined>(
        (best, athleteValue) => {
          const athlete = record(athleteValue)
          if (!best) return athlete
          const yards = number(list(athlete.stats)[yardsIndex])
          const bestYards = number(list(best.stats)[yardsIndex])
          return yards > bestYards ? athlete : best
        },
        undefined,
      )

      if (!leader) return []
      const athlete = record(leader.athlete)
      const playerId = text(athlete.id)
      if (!playerId) return []
      const values = list(leader.stats)

      return [
        {
          category,
          teamId,
          playerId,
          name: text(athlete.displayName, 'Player unavailable'),
          headshot: text(record(athlete.headshot).href),
          jersey: text(athlete.jersey),
          stats: labels.map((label, index) => ({
            label,
            value: text(values[index], '—'),
          })),
        },
      ]
    })
  })
}

export function summaryGame(value: unknown, fallback: Game): Game {
  const summary = record(value)
  const header = record(summary.header)
  const competition = record(list(header.competitions)[0])

  if (Object.keys(competition).length === 0) return fallback

  const normalized = normalizeGame({
    id: fallback.id,
    date: fallback.date,
    status: competition.status ?? header.status,
    competitions: [competition],
  })

  return {
    ...fallback,
    ...normalized,
    id: fallback.id,
    date: normalized.date || fallback.date,
    homeHalftimeScore:
      normalized.homeHalftimeScore ?? fallback.homeHalftimeScore,
    awayHalftimeScore:
      normalized.awayHalftimeScore ?? fallback.awayHalftimeScore,
    venue:
      normalized.venue === 'Venue TBC' ? fallback.venue : normalized.venue,
    home: {
      ...fallback.home,
      ...normalized.home,
      logo: normalized.home.logo || fallback.home.logo,
    },
    away: {
      ...fallback.away,
      ...normalized.away,
      logo: normalized.away.logo || fallback.away.logo,
    },
  }
}

async function fetchPayload(path: string, signal?: AbortSignal) {
  let finalError: Error | undefined

  for (const root of API_ROOTS) {
    try {
      const response = await fetch(`${root}/${path}`, { signal })
      if (!response.ok) {
        throw new Error(`Game feed request failed with ${response.status}`)
      }
      return record(await response.json())
    } catch (error) {
      if (signal?.aborted) throw error
      finalError = error instanceof Error ? error : new Error('Feed unavailable')
    }
  }

  throw finalError ?? new Error('Game feed unavailable')
}

export async function fetchSchedule({
  year,
  seasonType = 2,
  week,
  signal,
}: ScheduleQuery = {}): Promise<GameSchedule> {
  const query = new URLSearchParams({ limit: '100' })
  if (year) query.set('dates', String(year))
  if (week) {
    query.set('seasontype', String(seasonType))
    query.set('week', String(week))
  }
  const payload = await fetchPayload(`scoreboard?${query}`, signal)
  return normalizeSchedule(payload)
}

export async function fetchStandings(
  signal?: AbortSignal,
): Promise<Standings> {
  const query = new URLSearchParams({
    region: 'us',
    lang: 'en',
    contentorigin: 'espn',
    type: '0',
    level: '3',
  })
  let finalError: Error | undefined

  for (const root of STANDINGS_ROOTS) {
    try {
      const response = await fetch(`${root}?${query}`, { signal })
      if (!response.ok) {
        throw new Error(`Standings feed request failed with ${response.status}`)
      }
      return normalizeStandings(await response.json())
    } catch (error) {
      if (signal?.aborted) throw error
      finalError =
        error instanceof Error ? error : new Error('Standings unavailable')
    }
  }

  throw finalError ?? new Error('Standings unavailable')
}

export async function fetchGame(
  game: Game,
  signal?: AbortSignal,
): Promise<GameWithPlays> {
  const payload = await fetchPayload(`summary?event=${game.id}`, signal)
  const drives = record(payload.drives)
  const previous = list(drives.previous)
  const current = Object.keys(record(drives.current)).length
    ? [drives.current]
    : []
  const plays = [...previous, ...current]
    .flatMap((value) => {
      const drive = record(value)
      const driveId = text(drive.id)
      return list(drive.plays).map((play) =>
        normalizePlay(play, driveId, [game.home, game.away]),
      )
    })
    .filter((play) => play.id)
    .sort((left, right) => left.sequence - right.sequence)

  return {
    ...summaryGame(payload, game),
    plays,
    leaders: normalizePlayerLeaders(payload),
  }
}
