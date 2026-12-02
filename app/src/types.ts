export type GameStatus = 'pre' | 'live' | 'final'
export type PlayKind = 'pass' | 'run' | 'kick' | 'penalty' | 'other'
export type LeaderCategory = 'passing' | 'rushing' | 'receiving'

export interface Team {
  id: string
  abbreviation: string
  displayName: string
  logo: string
}

export interface Game {
  id: string
  date: string
  status: GameStatus
  statusText: string
  venue: string
  home: Team
  away: Team
  homeScore: number
  awayScore: number
  homeHalftimeScore?: number
  awayHalftimeScore?: number
}

export interface Play {
  id: string
  sequence: number
  driveId: string
  period: number
  clock: string
  downDistance: string
  possession: string
  kind: PlayKind
  from: number
  to: number
  flightFrom?: number
  flightTo?: number
  distance?: number
  movement?: boolean
  text: string
  players: string[]
  homeScore: number
  awayScore: number
  scoring: boolean
  important: boolean
}

export interface PlayerStat {
  label: string
  value: string
}

export interface PlayerLeader {
  category: LeaderCategory
  teamId: string
  playerId: string
  name: string
  headshot: string
  jersey: string
  stats: PlayerStat[]
}

export interface GameWithPlays extends Game {
  plays: Play[]
  leaders?: PlayerLeader[]
}

export interface StandingTeam {
  team: Team
  conference: 'AFC' | 'NFC'
  division: string
  conferenceRank: number
  divisionRank: number
  wins: number
  losses: number
  ties: number
  streak: string
  pointDifferential: string
}

export interface Standings {
  seasonYear: number
  teams: StandingTeam[]
}
