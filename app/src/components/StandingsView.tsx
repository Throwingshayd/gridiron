import { Fragment, useMemo, useState } from 'react'
import type { Standings, StandingTeam } from '../types'
import { TeamLogo } from './TeamLogo'

type StandingsMode = 'conference' | 'division'

interface StandingsViewProps {
  standings: Standings
}

function record(team: StandingTeam) {
  return `${team.wins}-${team.losses}${team.ties ? `-${team.ties}` : ''}`
}

function seedLabel(seed: number) {
  if (seed === 1) return 'Bye'
  if (seed <= 4) return 'Div'
  if (seed <= 7) return 'WC'
  return ''
}

function TeamRow({
  team,
  rank,
  showSeed = false,
}: {
  team: StandingTeam
  rank: number
  showSeed?: boolean
}) {
  return (
    <div className={`standing-row${showSeed ? ' standing-row--division' : ''}`}>
      <strong className="standing-row__rank">{rank}</strong>
      <TeamLogo
        abbreviation={team.team.abbreviation}
        logo={team.team.logo}
      />
      <div className="standing-row__team">
        <strong>{team.team.displayName}</strong>
        <span>
          {showSeed
            ? `#${team.conferenceRank} ${team.conference}`
            : `${team.streak} · ${team.pointDifferential} diff`}
        </span>
      </div>
      <strong className="standing-row__record">{record(team)}</strong>
      {!showSeed && seedLabel(team.conferenceRank) && (
        <i className={`seed-badge seed-badge--${team.conferenceRank}`}>
          {seedLabel(team.conferenceRank)}
        </i>
      )}
    </div>
  )
}

export function StandingsView({ standings }: StandingsViewProps) {
  const [mode, setMode] = useState<StandingsMode>('conference')
  const divisions = useMemo(
    () =>
      Array.from(new Set(standings.teams.map((team) => team.division))).map(
        (name) => ({
          name,
          teams: standings.teams
            .filter((team) => team.division === name)
            .sort((left, right) => left.divisionRank - right.divisionRank),
        }),
      ),
    [standings.teams],
  )

  return (
    <section className="standings-view">
      <div className="segmented-control standings-mode" aria-label="Standings view">
        <button
          className={mode === 'conference' ? 'selected' : ''}
          type="button"
          onClick={() => setMode('conference')}
        >
          Playoff picture
        </button>
        <button
          className={mode === 'division' ? 'selected' : ''}
          type="button"
          onClick={() => setMode('division')}
        >
          Divisions
        </button>
      </div>

      {mode === 'conference' ? (
        <div className="conference-list">
          {(['AFC', 'NFC'] as const).map((conference) => {
            const teams = standings.teams
              .filter((team) => team.conference === conference)
              .sort(
                (left, right) =>
                  left.conferenceRank - right.conferenceRank,
              )

            return (
              <article className="standing-card" key={conference}>
                <header className={`standing-card__header standing-card__header--${conference.toLowerCase()}`}>
                  <div>
                    <span>Conference</span>
                    <h3>{conference}</h3>
                  </div>
                  <small>W–L</small>
                </header>
                <div className="standing-card__rows">
                  {teams.map((team, index) => (
                    <Fragment key={team.team.id}>
                      {index === 7 && (
                        <div className="playoff-line">
                          <span>Playoff line</span>
                          <span>In the hunt</span>
                        </div>
                      )}
                      <TeamRow team={team} rank={team.conferenceRank} />
                    </Fragment>
                  ))}
                </div>
              </article>
            )
          })}
        </div>
      ) : (
        <div className="division-list">
          {divisions.map((division) => (
            <article className="standing-card" key={division.name}>
              <header className="standing-card__header">
                <div>
                  <span>Division</span>
                  <h3>{division.name}</h3>
                </div>
                <small>W–L</small>
              </header>
              <div className="standing-card__rows">
                {division.teams.map((team) => (
                  <TeamRow
                    key={team.team.id}
                    team={team}
                    rank={team.divisionRank}
                    showSeed
                  />
                ))}
              </div>
            </article>
          ))}
        </div>
      )}
      <p className="standings-note">
        Seeds 1–4 are division leaders. Seeds 5–7 are wild cards.
      </p>
    </section>
  )
}
