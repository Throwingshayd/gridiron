import { useEffect, useMemo, useRef, useState } from 'react'
import type { GameWithPlays } from '../types'
import { hasPlayMovement } from './field'
import { FootballField } from './FootballField'
import { GameAudio } from './GameAudio'
import { GameStats } from './GameStats'
import { TeamLogo } from './TeamLogo'

type DetailTab = 'story' | 'field' | 'plays' | 'stats'
type Pace = 'key' | 'every'

const DETAIL_TABS: { value: DetailTab; label: string }[] = [
  { value: 'story', label: 'Story' },
  { value: 'field', label: 'Field' },
  { value: 'plays', label: 'Plays' },
  { value: 'stats', label: 'Stats' },
]

interface GameDetailProps {
  game: GameWithPlays
  spoilerFree: boolean
  onClose: () => void
}

function quarterLabel(period: number) {
  if (period <= 4) return `Q${period}`
  return `OT${period - 4}`
}

export function GameDetail({
  game,
  spoilerFree,
  onClose,
}: GameDetailProps) {
  const [tab, setTab] = useState<DetailTab>('story')
  const [pace, setPace] = useState<Pace>('key')
  const [showAudio, setShowAudio] = useState(false)
  const audioButton = useRef<HTMLButtonElement>(null)
  const [scoreStage, setScoreStage] = useState(spoilerFree ? 0 : 2)
  const [revealIndex, setRevealIndex] = useState(() =>
    spoilerFree ? 0 : Math.max(0, game.plays.length - 1),
  )
  const finalIndex = Math.max(0, game.plays.length - 1)
  const halftimeIndex = Math.max(
    0,
    game.plays.findLastIndex((play) => play.period <= 2),
  )
  const currentIndex = Math.min(revealIndex, finalIndex)
  const currentPlay = game.plays[currentIndex]

  useEffect(() => {
    if (!showAudio) return

    const closeOnEscape = (event: KeyboardEvent) => {
      if (event.key !== 'Escape') return
      setShowAudio(false)
      requestAnimationFrame(() => audioButton.current?.focus())
    }
    window.addEventListener('keydown', closeOnEscape)
    return () => window.removeEventListener('keydown', closeOnEscape)
  }, [showAudio])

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
        <header className="detail__topbar">
          <button className="back-button" type="button" onClick={onClose}>
            Scores
          </button>
          <button
            className="audio-button"
            ref={audioButton}
            type="button"
            aria-expanded={showAudio}
            aria-controls="game-audio-panel"
            onClick={() => setShowAudio((visible) => !visible)}
          >
            <span aria-hidden="true">◉</span>
            Listen
          </button>
        </header>
        {showAudio && <GameAudio game={game} />}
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
  const halftimePlay = game.plays[halftimeIndex]
  const awayScore =
    scoreStage === 0
      ? '—'
      : scoreStage === 1
        ? (game.awayHalftimeScore ?? halftimePlay.awayScore)
        : game.awayScore
  const homeScore =
    scoreStage === 0
      ? '—'
      : scoreStage === 1
        ? (game.homeHalftimeScore ?? halftimePlay.homeScore)
        : game.homeScore
  const currentHasMovement = hasPlayMovement(currentPlay)
  const fieldPlay = currentHasMovement
    ? currentPlay
    : (game.plays
        .slice(0, currentIndex)
        .findLast((candidate) => hasPlayMovement(candidate)) ?? currentPlay)
  const stageIndexes = [0, halftimeIndex, finalIndex]
  const stageName =
    scoreStage === 0
      ? 'kickoff'
      : scoreStage === 1
        ? 'halftime'
        : game.status === 'final'
          ? 'final'
          : 'latest play'

  const selectStage = (index: number) => {
    setRevealIndex(index)
  }

  return (
    <main className="detail">
      <header className="detail__topbar">
        <button className="back-button" type="button" onClick={onClose}>
          Scores
        </button>
        <button
          className="audio-button"
          ref={audioButton}
          type="button"
          aria-expanded={showAudio}
          aria-controls="game-audio-panel"
          onClick={() => setShowAudio((visible) => !visible)}
        >
          <span aria-hidden="true">◉</span>
          Listen
        </button>
      </header>

      {showAudio && <GameAudio game={game} />}

      <section className="scoreboard">
        <div className="scoreboard__team">
          <TeamLogo
            abbreviation={game.away.abbreviation}
            logo={game.away.logo}
            size="large"
          />
          <strong>{game.away.abbreviation}</strong>
          <b>{awayScore}</b>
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
          <b>{homeScore}</b>
        </div>
      </section>

      <section className={`score-slider score-slider--${scoreStage}`}>
        <header>
          <strong>Score reveal</strong>
          <span>
            {scoreStage === 0
              ? 'Scores hidden'
              : scoreStage === 1
                ? 'Halftime score'
                : game.status === 'final'
                  ? 'Full-time score'
                  : 'Latest score'}
          </span>
        </header>
        <div className="score-slider__input">
          <input
            type="range"
            min="0"
            max="2"
            step="1"
            value={scoreStage}
            aria-label="Score reveal stage"
            aria-valuetext={
              scoreStage === 0
                ? 'No information'
                : scoreStage === 1
                  ? 'Halftime'
                  : game.status === 'final'
                    ? 'Full-time'
                    : 'Latest'
            }
            onChange={(event) => {
              const stage = Number(event.target.value)
              setScoreStage(stage)
              selectStage(stageIndexes[stage])
            }}
          />
          <div className="score-slider__ticks" aria-hidden="true">
            <i />
            <i />
            <i />
          </div>
        </div>
        <div className="score-slider__labels" aria-hidden="true">
          <span>No info</span>
          <span>Halftime</span>
          <span>{game.status === 'final' ? 'Full-time' : 'Latest'}</span>
        </div>
      </section>

      <div className="segmented-control game-tabs" aria-label="Game view">
        {DETAIL_TABS.map(({ value, label }) => (
          <button
            className={tab === value ? 'selected' : ''}
            key={value}
            type="button"
            onClick={() => setTab(value)}
          >
            {label}
          </button>
        ))}
      </div>

      {tab === 'story' && (
        <section className="story-start">
          <header>
            <strong>Choose your pace</strong>
          </header>
          <div className="pace-selector">
            <button
              className={pace === 'key' ? 'selected' : ''}
              type="button"
              onClick={() => setPace('key')}
            >
              <strong>Key plays</strong>
              <small>Quick catch-up</small>
            </button>
            <button
              className={pace === 'every' ? 'selected' : ''}
              type="button"
              onClick={() => setPace('every')}
            >
              <strong>Every play</strong>
              <small>Complete game</small>
            </button>
          </div>
          <p>
            {pace === 'key'
              ? 'Scoring drives, big plays and kicks.'
              : 'Move through the full play-by-play at your own pace.'}
          </p>
          <button
            className="primary-button"
            type="button"
            onClick={() => {
              setTab('field')
            }}
          >
            Start from {stageName}
          </button>
        </section>
      )}

      {tab === 'field' && (
        <section className="field-view">
          <FootballField
            play={fieldPlay}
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

      {tab === 'stats' && (
        <GameStats
          game={game}
          locked={
            game.status === 'final' && scoreStage < 2
          }
          onReveal={() => {
            setScoreStage(2)
            setRevealIndex(finalIndex)
            setTab('stats')
          }}
        />
      )}
    </main>
  )
}
