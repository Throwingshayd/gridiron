import type { Game } from '../types'
import { TeamLogo } from './TeamLogo'

interface GameAudioProps {
  game: Game
}

const RADIO_URL = 'https://www.siriusxm.com/sports/nfl'
const GAME_PASS_URL = 'https://www.dazn.com/en-AU/l/nfl-game-pass'

export function GameAudio({ game }: GameAudioProps) {
  return (
    <section
      className="game-audio"
      id="game-audio-panel"
      aria-labelledby="game-audio-title"
    >
      <header>
        <div>
          <span>Live game audio</span>
          <h2 id="game-audio-title">Choose your call</h2>
        </div>
        <div className="game-audio__teams" aria-hidden="true">
          <TeamLogo
            abbreviation={game.away.abbreviation}
            logo={game.away.logo}
          />
          <TeamLogo
            abbreviation={game.home.abbreviation}
            logo={game.home.logo}
          />
        </div>
      </header>

      <a
        href={RADIO_URL}
        target="_blank"
        rel="noreferrer"
        aria-label="Listen on SiriusXM: home or away radio call, subscription required"
      >
        <span className="game-audio__icon" aria-hidden="true">
          ◉
        </span>
        <span>
          <strong>Home or away radio call</strong>
          <small>SiriusXM · subscription and location restrictions may apply</small>
        </span>
        <i aria-hidden="true">↗</i>
      </a>

      <a
        href={GAME_PASS_URL}
        target="_blank"
        rel="noreferrer"
        aria-label="Open Original game commentary with NFL Game Pass on DAZN"
      >
        <span className="game-audio__icon" aria-hidden="true">
          ▶
        </span>
        <span>
          <strong>Original game commentary</strong>
          <small>NFL Game Pass on DAZN · available in Australia</small>
        </span>
        <i aria-hidden="true">↗</i>
      </a>

      <p>
        Coverage opens with the official provider. Matchbook never uses
        unofficial streams.
      </p>
    </section>
  )
}
