import { useMemo, useState } from 'react'
import type { GameWithPlays, Play } from '../types'
import { hasPlayMovement } from './field'
import { FootballField } from './FootballField'
import { TeamLogo } from './TeamLogo'

type DetailTab = 'story' | 'field' | 'plays'
type Pace = 'key' | 'every'

interface GameDetailProps {
  game: GameWithPlays
  spoilerFree: boolean
  onClose: () => void
}

function quarterLabel(period: number) {
  if (period <= 4) return `Q${period}`
  return `OT${period - 4}`
}

function Momentum({ plays }: { plays: Play[] }) {
  const chartPlays = plays.filter((play) => play.kind !== 'kick')
  const maximum = Math.max(
    1,
    ...chartPlays.map((play) => Math.abs(play.to - play.from)),
  )

  if (chartPlays.length === 0) return null

  return (
    <section className="momentum">
      <header>
        <strong>Drive momentum</strong>
        <span>yards per play</span>
      </header>
      <div className="momentum__chart">
        <i className="momentum__axis" />
        {chartPlays.map((play) => {
          const gain = play.to - play.from
          const height = Math.max(6, (Math.abs(gain) / maximum) * 44)
          return (
            <span className="momentum__slot" key={play.id}>
              <i
                className={gain >= 0 ? 'gain' : 'loss'}
                style={{
                  height,
                  bottom: gain >= 0 ? '50%' : `calc(50% - ${height}px)`,
                }}
              />
            </span>
          )
        })}
      </div>
    </section>
  )
}

export function GameDetail({
  game,
  spoilerFree,
  onClose,
}: GameDetailProps) {
  const [tab, setTab] = useState<DetailTab>('story')
  const [pace, setPace] = useState<Pace>('key')
  const [revealIndex, setRevealIndex] = useState(0)
  const finalIndex = Math.max(0, game.plays.length - 1)
  const halftimeIndex = Math.max(
    0,
    game.plays.findLastIndex((play) => play.period <= 2),
  )
  const currentIndex = Math.min(revealIndex, finalIndex)
  const currentPlay = game.plays[currentIndex]

  const steps = useMemo(() => {
    if (pace === 'every') {
      return game.plays.map((_, index) => index)
    }

    return Array.from(
      new Set([
        0,
        ...game.plays.flatMap((play, index) =>
          play.important || play.scoring ? [index] : [],
        ),
        halftimeIndex,
        finalIndex,
      ]),
    ).sort((left, right) => left - right)
  }, [finalIndex, game.plays, halftimeIndex, pace])

  if (!currentPlay) {
    return (
      <main className="detail">
        <button className="back-button" type="button" onClick={onClose}>
          Scores
        </button>
        <section className="notice">
          Play-by-play is not available for this game yet.
        </section>
      </main>
    )
  }

  const stepIndex = Math.max(
    0,
    steps.findIndex((index) => index >= currentIndex),
  )
  const previousIndex = steps[Math.max(0, stepIndex - 1)]
  const nextIndex = steps[Math.min(steps.length - 1, stepIndex + 1)]
  const scorePlay = spoilerFree ? currentPlay : game.plays[finalIndex]
  const currentHasMovement = hasPlayMovement(currentPlay)
  const fieldPlay = currentHasMovement
    ? currentPlay
    : (game.plays
        .slice(0, currentIndex)
        .findLast((candidate) => hasPlayMovement(candidate)) ?? currentPlay)
  const drive = game.plays.filter(
    (play, index) =>
      play.driveId === fieldPlay.driveId &&
      play.possession === fieldPlay.possession &&
      hasPlayMovement(play) &&
      index <= currentIndex,
  )

  const selectStage = (index: number) => {
    setRevealIndex(index)
    setTab('field')
  }

  return (
    <main className="detail">
      <header className="detail__topbar">
        <button className="back-button" type="button" onClick={onClose}>
          Scores
        </button>
        <span className="mode-pill">
          {pace === 'key' ? 'Story mode' : 'Every play'}
        </span>
      </header>

      <section className="scoreboard">
        <div className="scoreboard__team">
          <TeamLogo
            abbreviation={game.away.abbreviation}
            logo={game.away.logo}
            size="large"
          />
          <strong>{game.away.abbreviation}</strong>
          <b>{scorePlay.awayScore}</b>
        </div>
        <div className="scoreboard__state">
          <span>
            {quarterLabel(currentPlay.period)} · {currentPlay.clock}
          </span>
          <strong>{currentPlay.downDistance || 'Play update'}</strong>
        </div>
        <div className="scoreboard__team">
          <TeamLogo
            abbreviation={game.home.abbreviation}
            logo={game.home.logo}
            size="large"
          />
          <strong>{game.home.abbreviation}</strong>
          <b>{scorePlay.homeScore}</b>
        </div>
      </section>

      <div className="segmented-control" aria-label="Reveal stage">
        <button
          className={currentIndex < halftimeIndex ? 'selected' : ''}
          type="button"
          onClick={() => selectStage(0)}
        >
          Kickoff
        </button>
        <button
          className={currentIndex === halftimeIndex ? 'selected' : ''}
          type="button"
          onClick={() => selectStage(halftimeIndex)}
        >
          Halftime
        </button>
        <button
          className={currentIndex === finalIndex ? 'selected' : ''}
          type="button"
          onClick={() => selectStage(finalIndex)}
        >
          {game.status === 'final' ? 'Reveal final' : 'Latest'}
        </button>
      </div>

      <div className="segmented-control" aria-label="Game view">
        {(['story', 'field', 'plays'] as const).map((value) => (
          <button
            className={tab === value ? 'selected' : ''}
            key={value}
            type="button"
            onClick={() => setTab(value)}
          >
            {value === 'story'
              ? 'Story'
              : value === 'field'
                ? 'Field'
                : 'Plays'}
          </button>
        ))}
      </div>

      {tab === 'story' && (
        <section className="story-options">
          <button
            className={`story-option${pace === 'key' ? ' selected' : ''}`}
            type="button"
            onClick={() => setPace('key')}
          >
            <span>
              <strong>Five-minute story</strong>
              <small>Key drives in order, with the result still hidden.</small>
            </span>
            <i>Recommended</i>
          </button>
          <button
            className={`story-option${pace === 'every' ? ' selected' : ''}`}
            type="button"
            onClick={() => setPace('every')}
          >
            <span>
              <strong>Every play</strong>
              <small>The complete game at your own pace.</small>
            </span>
          </button>
          <button
            className="primary-button"
            type="button"
            onClick={() => selectStage(0)}
          >
            Begin from kickoff
          </button>
        </section>
      )}

      {tab === 'field' && (
        <section className="field-view">
          <FootballField
            play={fieldPlay}
            drive={drive}
            home={game.home}
            away={game.away}
            showMovement={currentHasMovement}
          />
          <article className="play-bubble">
            <header>
              <strong>
                {currentPlay.players.length
                  ? currentPlay.players.join(' · ')
                  : currentPlay.downDistance}
              </strong>
              <span>{currentPlay.kind}</span>
            </header>
            <p>{currentPlay.text}</p>
          </article>
          <nav className="play-navigation" aria-label="Play navigation">
            <button
              type="button"
              disabled={stepIndex === 0}
              onClick={() => setRevealIndex(previousIndex)}
            >
              Previous
            </button>
            <span>
              {stepIndex + 1} of {steps.length}
            </span>
            <button
              className="primary-button"
              type="button"
              disabled={stepIndex === steps.length - 1}
              onClick={() => setRevealIndex(nextIndex)}
            >
              Next
            </button>
          </nav>
          <Momentum plays={drive} />
        </section>
      )}

      {tab === 'plays' && (
        <section className="play-list">
          {game.plays
            .slice(0, currentIndex + 1)
            .reverse()
            .map((play, reversedIndex) => (
              <button
                key={play.id}
                type="button"
                onClick={() => {
                  setRevealIndex(currentIndex - reversedIndex)
                  setTab('field')
                }}
              >
                <span>
                  <strong>
                    {play.players.length
                      ? play.players.join(' · ')
                      : play.downDistance}
                  </strong>
                  <small>{play.text}</small>
                </span>
                <i>
                  {quarterLabel(play.period)} {play.clock}
                </i>
              </button>
            ))}
        </section>
      )}
    </main>
  )
}
