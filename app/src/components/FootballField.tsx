import type { Play } from '../types'

interface FootballFieldProps {
  play: Play
  drive: Play[]
}

const lanePositions = [26.7, 20, 33, 17, 36, 23, 30, 19]

function fieldX(yard: number) {
  return 10 + Math.max(0, Math.min(100, yard))
}

function lane(index: number) {
  return lanePositions[index % lanePositions.length]
}

export function FootballField({ play, drive }: FootballFieldProps) {
  const firstDown = Math.min(100, play.from + 10)

  return (
    <div className="field-shell">
      <div className="field-scroll">
        <svg
          className="football-field"
          viewBox="0 0 120 53.333"
          role="img"
          aria-label={`Football field showing the ball at yard coordinate ${play.to}`}
        >
          <rect className="end-zone" x="0" width="10" height="53.333" />
          <rect className="end-zone" x="110" width="10" height="53.333" />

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

          <line
            className="first-down-line"
            x1={fieldX(firstDown)}
            x2={fieldX(firstDown)}
            y2="53.333"
          />
          <line
            className="scrimmage-line"
            x1={fieldX(play.from)}
            x2={fieldX(play.from)}
            y2="53.333"
          />

          {drive.slice(1).map((drivePlay, index) => {
            const active = drivePlay.id === play.id
            return (
              <g key={drivePlay.id}>
                <line
                  className={`play-path play-path--${drivePlay.kind}${active ? ' play-path--active' : ''}`}
                  x1={fieldX(drivePlay.from)}
                  x2={fieldX(drivePlay.to)}
                  y1={lane(index)}
                  y2={lane(index + 1)}
                />
                <circle
                  className={`play-marker${active ? ' play-marker--active' : ''}`}
                  cx={fieldX(drivePlay.to)}
                  cy={lane(index + 1)}
                  r={active ? 2.2 : 1.6}
                />
              </g>
            )
          })}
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
          <i className="legend-line legend-line--scrimmage" /> Scrimmage
        </span>
        <span>
          <i className="legend-line legend-line--first" /> First down
        </span>
      </div>
    </div>
  )
}
