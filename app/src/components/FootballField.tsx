import { useEffect, useRef } from 'react'
import type { Play, Team } from '../types'
import { formatFieldPosition } from './field'
import { TeamLogo } from './TeamLogo'

interface FootballFieldProps {
  play: Play
  home: Team
  away: Team
  showMovement?: boolean
}

function fieldX(yard: number) {
  return 10 + Math.max(0, Math.min(100, yard))
}

function gainLabel(play: Play) {
  const gain = Math.round(play.to - play.from)
  const description = play.text.toLowerCase()
  if (play.kind === 'penalty') {
    if (description.includes('no play')) return 'Penalty · no play'
    return gain === 0
      ? 'Penalty · no move'
      : `Penalty · ${gain > 0 ? '+' : ''}${gain} yd`
  }
  if (description.includes('field goal')) {
    return description.includes('good') ? 'Field goal · good' : 'Field goal attempt'
  }
  if (play.kind === 'kick') {
    if (description.includes('touchback')) return 'Touchback'
    if (description.includes('fair catch')) return 'Fair catch'
    const returnYards = description.match(/for (-?\d+) yards/)
    return returnYards ? `Return · ${returnYards[1]} yd` : 'Kick / return'
  }
  if (gain === 0) return 'No gain'
  return `${gain > 0 ? '+' : ''}${gain} yd`
}

export function FootballField({
  play,
  home,
  away,
  showMovement = true,
}: FootballFieldProps) {
  const scroller = useRef<HTMLDivElement>(null)
  const offense =
    [home, away].find((team) => team.id === play.possession) ?? away
  const defense = offense.id === home.id ? away : home
  const firstDown = Math.min(100, play.from + (play.distance ?? 10))
  const activeLane = 26.7
  const labelLane = 20.7
  const labelX =
    play.to > 94
      ? fieldX(play.to) - 7
      : play.to < 6
        ? fieldX(play.to) + 7
        : fieldX(play.to)
  const movingRight = play.to >= play.from
  const isPunt =
    play.kind === 'kick' && play.text.toLowerCase().includes('punt')
  const isArcKick =
    play.kind === 'kick' &&
    (isPunt ||
      play.text.toLowerCase().includes('field goal'))
  const flightFrom = play.flightFrom ?? play.from
  const flightTo = play.flightTo ?? play.to
  const startX = fieldX(isArcKick ? flightFrom : play.from)
  const endX = fieldX(isArcKick ? flightTo : play.to)
  const arcHeight = Math.min(20, 8 + Math.abs(endX - startX) * 0.18)
  const pathMarker =
    play.kind === 'penalty' ? 'penalty-play-arrow' : 'active-play-arrow'
  const focusYard = isArcKick
    ? (Math.min(flightFrom, flightTo, play.to) +
        Math.max(flightFrom, flightTo, play.to)) /
      2
    : play.to

  useEffect(() => {
    const frame = requestAnimationFrame(() => {
      const element = scroller.current
      if (!element) return
      const ballCenter = (fieldX(focusYard) / 120) * element.scrollWidth
      const target = Math.max(
        0,
        Math.min(
          element.scrollWidth - element.clientWidth,
          ballCenter - element.clientWidth / 2,
        ),
      )
      element.scrollTo({ left: target, behavior: 'smooth' })
    })

    return () => cancelAnimationFrame(frame)
  }, [focusYard, play.id])

  return (
    <div className="field-shell">
      <div className="field-context">
        <div className="field-context__team">
          <TeamLogo
            abbreviation={offense.abbreviation}
            logo={offense.logo}
            size="small"
          />
          <span>
            <small>{offense.abbreviation} possession</small>
            <strong>
              Ball at {formatFieldPosition(play.to, offense, defense)}
            </strong>
          </span>
        </div>
        <div className="field-context__summary">
          <span>
            {showMovement ? gainLabel(play) : 'Clock event · no play'}
          </span>
          <strong>
            {showMovement && (
              <i aria-hidden="true">{movingRight ? '→' : '←'}</i>
            )}
            {formatFieldPosition(play.to, offense, defense)}
          </strong>
        </div>
      </div>

      <div className="field-scroll" ref={scroller}>
        <svg
          className="football-field"
          viewBox="0 0 120 53.333"
          role="img"
          aria-label={`${offense.displayName} driving right toward the ${defense.displayName} end zone. Ball at ${formatFieldPosition(play.to, offense, defense)}.`}
        >
          <defs>
            <filter id="ball-shadow" x="-80%" y="-80%" width="260%" height="260%">
              <feDropShadow dx="0" dy="0.5" floodOpacity="0.45" stdDeviation="0.7" />
            </filter>
            <marker
              id="active-play-arrow"
              markerHeight="4"
              markerWidth="4"
              orient="auto"
              refX="3.5"
              refY="2"
              viewBox="0 0 4 4"
            >
              <path className="play-arrow play-arrow--active" d="M 0 0 L 4 2 L 0 4 z" />
            </marker>
            <marker
              id="penalty-play-arrow"
              markerHeight="4"
              markerWidth="4"
              orient="auto"
              refX="3.5"
              refY="2"
              viewBox="0 0 4 4"
            >
              <path className="play-arrow play-arrow--penalty" d="M 0 0 L 4 2 L 0 4 z" />
            </marker>
          </defs>
          <rect className="end-zone" x="0" width="10" height="53.333" />
          <rect className="end-zone" x="110" width="10" height="53.333" />
          <text
            className="end-zone-team"
            textAnchor="middle"
            transform="translate(5 26.666) rotate(-90)"
          >
            {offense.abbreviation}
          </text>
          <text
            className="end-zone-team"
            textAnchor="middle"
            transform="translate(115 26.666) rotate(90)"
          >
            {defense.abbreviation}
          </text>

          {Array.from({ length: 10 }, (_, index) => (
            <rect
              className={index % 2 === 0 ? 'field-stripe' : 'field-stripe-alt'}
              key={index}
              x={10 + index * 10}
              width="10"
              height="53.333"
            />
          ))}

          {Array.from({ length: 11 }, (_, index) => (
            <line
              className="yard-line"
              key={index}
              x1={10 + index * 10}
              x2={10 + index * 10}
              y2="53.333"
            />
          ))}

          {[10, 20, 30, 40, 50, 60, 70, 80, 90].map((yard) => (
            <text
              className="yard-number"
              key={yard}
              x={fieldX(yard)}
              y="11"
              textAnchor="middle"
            >
              {yard <= 50 ? yard : 100 - yard}
            </text>
          ))}

          {Array.from({ length: 99 }, (_, index) => index + 1)
            .filter((yard) => yard % 5 !== 0)
            .map((yard) => (
              <g key={yard}>
                <line
                  className="hash-mark"
                  x1={fieldX(yard)}
                  x2={fieldX(yard)}
                  y1="23.1"
                  y2="24"
                />
                <line
                  className="hash-mark"
                  x1={fieldX(yard)}
                  x2={fieldX(yard)}
                  y1="29.33"
                  y2="30.23"
                />
              </g>
            ))}

          {showMovement && Boolean(play.distance) && play.kind !== 'kick' && (
            <line
              className="first-down-line"
              x1={fieldX(firstDown)}
              x2={fieldX(firstDown)}
              y1="15"
              y2="53.333"
            />
          )}
          {showMovement && (
            <line
              className="scrimmage-line"
              x1={fieldX(play.from)}
              x2={fieldX(play.from)}
              y1="15"
              y2="53.333"
            />
          )}

          {showMovement && play.from !== play.to && isArcKick && (
            <path
              className={`play-path play-path--${play.kind} play-path--active play-path--arc`}
              markerEnd={`url(#${pathMarker})`}
              d={`M ${startX} ${activeLane} Q ${(startX + endX) / 2} ${activeLane - arcHeight} ${endX} ${activeLane}`}
            />
          )}
          {showMovement &&
            isPunt &&
            play.flightTo !== undefined &&
            play.flightTo !== play.to && (
              <line
                className="play-path play-path--active play-path--return"
                markerEnd="url(#active-play-arrow)"
                x1={fieldX(play.flightTo)}
                x2={fieldX(play.to)}
                y1={activeLane}
                y2={activeLane}
              />
            )}
          {showMovement && play.from !== play.to && !isArcKick && (
            <line
              className={`play-path play-path--${play.kind} play-path--active`}
              markerEnd={`url(#${pathMarker})`}
              x1={startX}
              x2={endX}
              y1={activeLane}
              y2={activeLane}
            />
          )}
          {showMovement && (
            <circle
              className="snap-marker"
              cx={fieldX(play.from)}
              cy={activeLane}
              r="1.45"
            />
          )}

          <g
            className="ball-marker"
            filter="url(#ball-shadow)"
            transform={`translate(${fieldX(play.to)} ${activeLane})`}
          >
            <ellipse rx="2.8" ry="1.85" />
            <path d="M -1.1 0 H 1.1 M -0.55 -0.55 V 0.55 M 0 -0.55 V 0.55 M 0.55 -0.55 V 0.55" />
          </g>
          <g transform={`translate(${labelX} ${labelLane})`}>
            <rect className="ball-label" x="-6.7" y="-2.6" width="13.4" height="4.3" rx="2.15" />
            <text className="ball-label__text" dominantBaseline="central" textAnchor="middle" y="-0.35">
              BALL
            </text>
          </g>
        </svg>
      </div>

      <div className="field-legend" aria-label="Field legend">
        <span>
          <i className="legend-line legend-line--run" /> Run
        </span>
        <span>
          <i className="legend-line legend-line--pass" /> Pass
        </span>
        <span>
          <i className="legend-line legend-line--penalty" /> Penalty
        </span>
        <span>
          <i className="legend-line legend-line--scrimmage" /> Scrimmage
        </span>
        <span>
          <i className="legend-line legend-line--first" /> First down
        </span>
      </div>
    </div>
  )
}
