import type { CSSProperties } from 'react'
import type { Game } from '../types'
import { teamColor, teamTextColor } from '../data/teamColors'
import { TeamLogo } from './TeamLogo'

interface GameCardProps {
  game: Game
  spoilerFree: boolean
  onOpen: (game: Game) => void
}

interface TeamRowStyle extends CSSProperties {
  '--team-color': string
  '--team-ink': string
}

function TeamRow({
  abbreviation,
  name,
  logo,
  score,
  hidden,
}: {
  abbreviation: string
  name: string
  logo: string
  score: number
  hidden: boolean
}) {
  const background = teamColor(abbreviation)
  const style: TeamRowStyle = {
    '--team-color': background,
    '--team-ink': teamTextColor(background),
  }

  return (
    <div className="game-card__team" style={style}>
      <div className="team-identity">
        <TeamLogo abbreviation={abbreviation} logo={logo} />
        <div>
          <strong>{abbreviation}</strong>
          <span>{name}</span>
        </div>
      </div>
      <strong className="team-score">{hidden ? '—' : score}</strong>
    </div>
  )
}

export function GameCard({ game, spoilerFree, onOpen }: GameCardProps) {
  const hidden = spoilerFree && game.status !== 'pre'
  const statusText =
    game.status === 'pre'
      ? new Intl.DateTimeFormat('en-AU', {
          timeZone: 'Australia/Melbourne',
          weekday: 'short',
          hour: 'numeric',
          minute: '2-digit',
        }).format(new Date(game.date))
      : game.status === 'live'
        ? game.statusText
        : 'Final'

  return (
    <button className="game-card" type="button" onClick={() => onOpen(game)}>
      <TeamRow
        abbreviation={game.away.abbreviation}
        name={game.away.displayName}
        logo={game.away.logo}
        score={game.awayScore}
        hidden={hidden || game.status === 'pre'}
      />
      <TeamRow
        abbreviation={game.home.abbreviation}
        name={game.home.displayName}
        logo={game.home.logo}
        score={game.homeScore}
        hidden={hidden || game.status === 'pre'}
      />
      <div className="game-card__footer">
        <span
          className={`status-pill status-pill--${hidden ? 'hidden' : game.status}`}
        >
          {hidden
            ? 'Ready to catch up'
            : statusText}
        </span>
        <span className="open-label">Open</span>
      </div>
    </button>
  )
}
