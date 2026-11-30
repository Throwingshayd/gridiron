import type { CSSProperties } from 'react'
import { teamColor } from '../data/teamColors'
import type {
  GameWithPlays,
  LeaderCategory,
  PlayerLeader,
  Team,
} from '../types'
import { TeamLogo } from './TeamLogo'

interface GameStatsProps {
  game: GameWithPlays
  locked: boolean
  onReveal: () => void
}

interface LeaderStyle extends CSSProperties {
  '--leader-color': string
}

const CATEGORY_DETAILS: Record<
  LeaderCategory,
  { title: string; subtitle: string; metrics: string[] }
> = {
  passing: {
    title: 'Quarterbacks',
    subtitle: 'Passing leaders',
    metrics: ['C/ATT', 'TD', 'INT', 'QBR'],
  },
  rushing: {
    title: 'Rushing',
    subtitle: 'Top ball carriers',
    metrics: ['CAR', 'AVG', 'TD', 'LONG'],
  },
  receiving: {
    title: 'Receiving',
    subtitle: 'Top receivers',
    metrics: ['REC', 'AVG', 'TD', 'TGTS'],
  },
}

const CATEGORIES: LeaderCategory[] = ['passing', 'rushing', 'receiving']

function statValue(leader: PlayerLeader, label: string) {
  return leader.stats.find((stat) => stat.label === label)?.value ?? '—'
}

function LeaderCard({
  leader,
  team,
}: {
  leader: PlayerLeader
  team: Team
}) {
  const style: LeaderStyle = {
    '--leader-color': teamColor(team.abbreviation),
  }

  return (
    <article className="leader-card" style={style}>
      <header>
        <TeamLogo
          abbreviation={team.abbreviation}
          logo={team.logo}
          size="small"
        />
        <span>{team.abbreviation}</span>
      </header>
      <div className="leader-card__player">
        {leader.headshot ? (
          <img src={leader.headshot} alt="" />
        ) : (
          <span className="leader-card__portrait">
            {leader.name
              .split(' ')
              .map((part) => part[0])
              .join('')
              .slice(0, 2)}
          </span>
        )}
        <div>
          <strong>{leader.name}</strong>
          {leader.jersey && <small>#{leader.jersey}</small>}
        </div>
      </div>
      <div className="leader-card__yards">
        <strong>{statValue(leader, 'YDS')}</strong>
        <span>yards</span>
      </div>
      <dl>
        {CATEGORY_DETAILS[leader.category].metrics.map((label) => (
          <div key={label}>
            <dt>{label}</dt>
            <dd>{statValue(leader, label)}</dd>
          </div>
        ))}
      </dl>
    </article>
  )
}

export function GameStats({ game, locked, onReveal }: GameStatsProps) {
  if (locked) {
    return (
      <section className="stats-lock">
        <strong>Full-game stats are hidden</strong>
        <p>Reveal them when you are ready to see the complete game.</p>
        <button className="primary-button" type="button" onClick={onReveal}>
          Reveal final and stats
        </button>
      </section>
    )
  }

  const leaders = game.leaders ?? []
  if (leaders.length === 0) {
    return (
      <section className="notice">
        Player statistics are not available for this game yet.
      </section>
    )
  }

  return (
    <section className="stats-view">
      {CATEGORIES.map((category) => {
        const detail = CATEGORY_DETAILS[category]
        return (
          <section className="stat-group" key={category}>
            <header>
              <div>
                <h3>{detail.title}</h3>
                <span>{detail.subtitle}</span>
              </div>
              <b>YDS</b>
            </header>
            <div className="stat-group__leaders">
              {[game.away, game.home].map((team) => {
                const leader = leaders.find(
                  (candidate) =>
                    candidate.category === category &&
                    candidate.teamId === team.id,
                )
                return leader ? (
                  <LeaderCard
                    key={`${category}-${team.id}`}
                    leader={leader}
                    team={team}
                  />
                ) : null
              })}
            </div>
          </section>
        )
      })}
    </section>
  )
}
