export type GameStatus = 'pre' | 'live' | 'final'
export type PlayKind = 'pass' | 'run' | 'kick' | 'penalty' | 'other'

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
  distance?: number
  movement?: boolean
  text: string
  players: string[]
  homeScore: number
  awayScore: number
  scoring: boolean
  important: boolean
}

export interface GameWithPlays extends Game {
  plays: Play[]
}
