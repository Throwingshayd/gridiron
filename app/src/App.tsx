import { useCallback, useEffect, useMemo, useRef, useState } from 'react'
import { GameCard } from './components/GameCard'
import { GameDetail } from './components/GameDetail'
import { fetchGame, fetchGames } from './data/espn'
import { fallbackGame, fallbackGames } from './data/fallback'
import { sortGamesNewestFirst } from './data/games'
import type { Game, GameWithPlays } from './types'
import './App.css'

type Filter = 'all' | 'live' | 'final'
type HomeTab = 'scores' | 'catchup'

interface NavigatorWithStandalone extends Navigator {
  standalone?: boolean
}

const GAMES_CACHE_KEY = 'gridiron-games'

function cachedGames(): Game[] {
  try {
    const stored = JSON.parse(localStorage.getItem(GAMES_CACHE_KEY) ?? '[]')
    return Array.isArray(stored) && stored.length > 0 ? stored : fallbackGames
  } catch {
    return fallbackGames
  }
}

function cachedGame(game: Game): GameWithPlays | undefined {
  try {
    const stored = JSON.parse(
      localStorage.getItem(`gridiron-game-${game.id}`) ?? 'null',
    )
    return stored?.plays?.length ? stored : undefined
  } catch {
    return undefined
  }
}

function isStandalone() {
  return (
    window.matchMedia('(display-mode: standalone)').matches ||
    Boolean((navigator as NavigatorWithStandalone).standalone)
  )
}

function App() {
  const [games, setGames] = useState<Game[]>(cachedGames)
  const [selectedGame, setSelectedGame] = useState<GameWithPlays | null>(null)
  const [filter, setFilter] = useState<Filter>('all')
  const [homeTab, setHomeTab] = useState<HomeTab>('scores')
  const [query, setQuery] = useState('')
  const [loadingGame, setLoadingGame] = useState(false)
  const [installHelp, setInstallHelp] = useState(false)
  const [source, setSource] = useState<'live' | 'fallback'>('fallback')
  const [lastUpdated, setLastUpdated] = useState<Date | null>(null)
  const [spoilerFree, setSpoilerFree] = useState(
    () => localStorage.getItem('gridiron-spoiler-free') !== 'false',
  )
  const homeScrollPosition = useRef(0)

  const refreshGames = useCallback(async () => {
    try {
      const currentGames = await fetchGames()
      if (currentGames.length > 0) {
        setGames(currentGames)
        localStorage.setItem(GAMES_CACHE_KEY, JSON.stringify(currentGames))
        setSource('live')
        setLastUpdated(new Date())
      }
    } catch {
      setSource('fallback')
    }
  }, [])

  useEffect(() => {
    const initialRefresh = window.setTimeout(() => void refreshGames(), 0)
    const timer = window.setInterval(() => {
      if (document.visibilityState === 'visible') void refreshGames()
    }, 60_000)

    return () => {
      window.clearTimeout(initialRefresh)
      window.clearInterval(timer)
    }
  }, [refreshGames])

  useEffect(() => {
    localStorage.setItem('gridiron-spoiler-free', String(spoilerFree))
  }, [spoilerFree])

  useEffect(() => {
    if (!selectedGame || selectedGame.status !== 'live') return

    const timer = window.setInterval(async () => {
      try {
        const refreshedGame = await fetchGame(selectedGame)
        setSelectedGame(refreshedGame)
        localStorage.setItem(
          `gridiron-game-${refreshedGame.id}`,
          JSON.stringify(refreshedGame),
        )
      } catch {
        // Keep the last successful game state when a refresh fails.
      }
    }, 30_000)

    return () => window.clearInterval(timer)
  }, [selectedGame])

  const openGame = async (game: Game) => {
    homeScrollPosition.current = window.scrollY
    setLoadingGame(true)
    try {
      const detailedGame =
        game.id.startsWith('demo-')
          ? fallbackGame(game)
          : await fetchGame(game)
      setSelectedGame(detailedGame)
      localStorage.setItem(
        `gridiron-game-${detailedGame.id}`,
        JSON.stringify(detailedGame),
      )
    } catch {
      setSelectedGame(cachedGame(game) ?? fallbackGame(game))
    } finally {
      setLoadingGame(false)
    }
  }

  const visibleGames = useMemo(() => {
    const normalizedQuery = query.trim().toLowerCase()
    return sortGamesNewestFirst(
      games.filter((game) => {
        const tabMatches =
          homeTab === 'scores' ||
          (homeTab === 'catchup' && game.status === 'final')
        const filterMatches = filter === 'all' || game.status === filter
        const queryMatches =
          !normalizedQuery ||
          `${game.home.displayName} ${game.away.displayName}`
            .toLowerCase()
            .includes(normalizedQuery)
        return tabMatches && filterMatches && queryMatches
      }),
    )
  }, [filter, games, homeTab, query])

  if (selectedGame) {
    return (
      <div className="app-shell">
        <GameDetail
          game={selectedGame}
          spoilerFree={spoilerFree}
          onClose={() => {
            setSelectedGame(null)
            requestAnimationFrame(() => {
              window.scrollTo({ top: homeScrollPosition.current })
            })
          }}
        />
      </div>
    )
  }

  return (
    <div className="app-shell">
      <header className="app-header">
        <div className="brand">
          <img
            src={`${import.meta.env.BASE_URL}app-icon.svg`}
            alt=""
            aria-hidden="true"
          />
          <div>
            <h1>Matchbook</h1>
            <span>Gridiron · Melbourne</span>
          </div>
        </div>
        <label className="spoiler-toggle">
          <span>Spoiler-free</span>
          <input
            type="checkbox"
            checked={spoilerFree}
            onChange={(event) => setSpoilerFree(event.target.checked)}
          />
          <i />
        </label>
      </header>

      <main className="home">
        <nav className="home-nav" aria-label="Primary navigation">
          {(
            [
              ['scores', 'Scores'],
              ['catchup', 'Catch-up'],
            ] as const
          ).map(([value, label]) => (
            <button
              className={homeTab === value ? 'selected' : ''}
              key={value}
              type="button"
              onClick={() => {
                setHomeTab(value)
                setFilter('all')
                setQuery('')
              }}
            >
              {label}
            </button>
          ))}
        </nav>

        <section className="home-heading">
          <div>
            <span className="home-heading__eyebrow">NFL games</span>
            <h2>
              {homeTab === 'catchup'
                ? 'Catch up'
                : 'Scores'}
            </h2>
            <p>
              {homeTab === 'catchup'
                ? 'Finished games, with the result hidden.'
                : 'Choose a game to begin.'}
            </p>
          </div>
          <i className={`source-badge source-badge--${source}`}>
            {source === 'live' ? 'Live data' : 'Offline'}
          </i>
        </section>

        {homeTab === 'scores' && (
          <div className="segmented-control" aria-label="Game filter">
            {(['all', 'live', 'final'] as const).map((value) => (
              <button
                className={filter === value ? 'selected' : ''}
                key={value}
                type="button"
                onClick={() => setFilter(value)}
              >
                {value === 'all' ? 'All' : value === 'live' ? 'Live' : 'Final'}
              </button>
            ))}
          </div>
        )}

        <label className="search-field">
          <span>Search</span>
          <input
            type="search"
            value={query}
            placeholder="Find a team"
            onChange={(event) => setQuery(event.target.value)}
          />
        </label>

        {loadingGame && <div className="notice">Loading game…</div>}

        <section className="game-list">
          {visibleGames.map((game) => (
            <GameCard
              key={game.id}
              game={game}
              spoilerFree={spoilerFree}
              onOpen={openGame}
            />
          ))}
          {visibleGames.length === 0 && (
            <div className="notice">No games match this view.</div>
          )}
        </section>

        <footer className="data-note">
          {lastUpdated
            ? `Updated ${new Intl.DateTimeFormat('en-AU', {
                timeZone: 'Australia/Melbourne',
                hour: 'numeric',
                minute: '2-digit',
              }).format(lastUpdated)} Melbourne time`
            : 'Waiting for the free game feed'}
        </footer>

        {!isStandalone() && (
          <section className="install-card">
            <span>Install Gridiron Matchbook</span>
            <button
              className="install-button"
              type="button"
              onClick={() => setInstallHelp((visible) => !visible)}
            >
              Install
            </button>
            {installHelp && (
              <p>On iPhone, tap Share in Safari, then Add to Home Screen.</p>
            )}
          </section>
        )}
      </main>
    </div>
  )
}

export default App
