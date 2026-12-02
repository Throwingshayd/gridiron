import { useCallback, useEffect, useMemo, useRef, useState } from 'react'
import { GameCard } from './components/GameCard'
import { GameDetail } from './components/GameDetail'
import { StandingsView } from './components/StandingsView'
import { fetchGame, fetchSchedule, fetchStandings } from './data/espn'
import type { SeasonWeek } from './data/espn'
import { fallbackGame, fallbackGames } from './data/fallback'
import { sortGamesNewestFirst } from './data/games'
import type { Game, GameWithPlays, Standings } from './types'
import './App.css'

type Filter = 'all' | 'live' | 'final'
type HomeTab = 'scores' | 'catchup' | 'standings'

interface NavigatorWithStandalone extends Navigator {
  standalone?: boolean
}

const GAMES_CACHE_KEY = 'gridiron-games'
const STANDINGS_CACHE_KEY = 'gridiron-standings'

function weekCacheKey(year: number, seasonType: number, week: number) {
  return `${GAMES_CACHE_KEY}-${year}-${seasonType}-${week}`
}

function cachedGames(): Game[] {
  try {
    const stored = JSON.parse(localStorage.getItem(GAMES_CACHE_KEY) ?? '[]')
    return Array.isArray(stored) && stored.length > 0 ? stored : fallbackGames
  } catch {
    return fallbackGames
  }
}

function cachedWeekGames(year: number, seasonType: number, week: number) {
  try {
    const stored = JSON.parse(
      localStorage.getItem(weekCacheKey(year, seasonType, week)) ?? '[]',
    )
    return Array.isArray(stored) ? (stored as Game[]) : []
  } catch {
    return []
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

function cachedStandings(): Standings | null {
  try {
    const stored = JSON.parse(
      localStorage.getItem(STANDINGS_CACHE_KEY) ?? 'null',
    )
    return Array.isArray(stored?.teams) ? stored : null
  } catch {
    return null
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
  const [loadingWeek, setLoadingWeek] = useState(false)
  const [standings, setStandings] = useState<Standings | null>(
    cachedStandings,
  )
  const [loadingStandings, setLoadingStandings] = useState(false)
  const [standingsError, setStandingsError] = useState(false)
  const [installHelp, setInstallHelp] = useState(false)
  const [source, setSource] = useState<'live' | 'fallback'>('fallback')
  const [lastUpdated, setLastUpdated] = useState<Date | null>(null)
  const [spoilerFree, setSpoilerFree] = useState(
    () => localStorage.getItem('gridiron-spoiler-free') !== 'false',
  )
  const [seasonYear, setSeasonYear] = useState<number>()
  const [seasonType, setSeasonType] = useState(2)
  const [currentWeek, setCurrentWeek] = useState<number>()
  const [selectedWeek, setSelectedWeek] = useState<number>()
  const [weeks, setWeeks] = useState<SeasonWeek[]>([])
  const homeScrollPosition = useRef(0)
  const weekStrip = useRef<HTMLDivElement>(null)

  const refreshGames = useCallback(
    async (signal?: AbortSignal, showLoading = false) => {
      if (showLoading) setLoadingWeek(true)
      const requestedWeek = selectedWeek
      try {
        const schedule = await fetchSchedule({
          year: seasonYear,
          seasonType,
          week: requestedWeek,
          signal,
        })
        if (signal?.aborted) return

        setGames(schedule.games)
        setSeasonYear(schedule.seasonYear)
        setSeasonType(schedule.seasonType)
        setWeeks(schedule.weeks)
        const activeWeek = requestedWeek ?? schedule.currentWeek
        if (requestedWeek === undefined) {
          setCurrentWeek(schedule.currentWeek)
          setSelectedWeek(schedule.currentWeek)
          localStorage.setItem(
            GAMES_CACHE_KEY,
            JSON.stringify(schedule.games),
          )
        }
        localStorage.setItem(
          weekCacheKey(
            schedule.seasonYear,
            schedule.seasonType,
            activeWeek,
          ),
          JSON.stringify(schedule.games),
        )
        setSource('live')
        setLastUpdated(new Date())
      } catch {
        if (signal?.aborted) return
        const cached =
          seasonYear && requestedWeek
            ? cachedWeekGames(seasonYear, seasonType, requestedWeek)
            : cachedGames()
        if (cached.length > 0) setGames(cached)
        setSource('fallback')
      } finally {
        if (!signal?.aborted) setLoadingWeek(false)
      }
    },
    [seasonType, seasonYear, selectedWeek],
  )

  useEffect(() => {
    const controller = new AbortController()
    const initialRefresh = window.setTimeout(
      () => void refreshGames(controller.signal, true),
      0,
    )
    const shouldPoll =
      selectedWeek === undefined || selectedWeek === currentWeek
    const timer = shouldPoll
      ? window.setInterval(() => {
          if (document.visibilityState === 'visible') {
            void refreshGames(controller.signal)
          }
        }, 60_000)
      : undefined

    return () => {
      controller.abort()
      window.clearTimeout(initialRefresh)
      if (timer) window.clearInterval(timer)
    }
  }, [currentWeek, refreshGames, selectedWeek])

  useEffect(() => {
    const strip = weekStrip.current
    const selected = strip?.querySelector<HTMLElement>(
      `[data-week="${selectedWeek}"]`,
    )
    if (!strip || !selected) return
    const stripBounds = strip.getBoundingClientRect()
    const selectedBounds = selected.getBoundingClientRect()
    strip.scrollTo({
      left:
        strip.scrollLeft +
        selectedBounds.left -
        stripBounds.left -
        (strip.clientWidth - selected.clientWidth) / 2,
      behavior: 'smooth',
    })
  }, [selectedWeek, weeks])

  useEffect(() => {
    localStorage.setItem('gridiron-spoiler-free', String(spoilerFree))
  }, [spoilerFree])

  useEffect(() => {
    if (homeTab !== 'standings') return

    const controller = new AbortController()
    void fetchStandings(controller.signal)
      .then((result) => {
        setStandings(result)
        localStorage.setItem(STANDINGS_CACHE_KEY, JSON.stringify(result))
      })
      .catch(() => {
        if (!controller.signal.aborted) setStandingsError(true)
      })
      .finally(() => {
        if (!controller.signal.aborted) setLoadingStandings(false)
      })

    return () => controller.abort()
  }, [homeTab])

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

  const chooseWeek = (week: number) => {
    if (week === selectedWeek) return
    const cached =
      seasonYear === undefined
        ? []
        : cachedWeekGames(seasonYear, seasonType, week)
    setGames(cached)
    setSelectedWeek(week)
    setHomeTab('scores')
    setFilter('all')
    setQuery('')
    setLoadingWeek(true)
  }

  const selectedWeekIndex = weeks.findIndex(
    (week) => week.number === selectedWeek,
  )
  const selectedWeekOption = weeks[selectedWeekIndex]
  const moveWeek = (offset: number) => {
    const target = weeks[selectedWeekIndex + offset]
    if (target) chooseWeek(target.number)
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
              ['standings', 'Standings'],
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
                if (value === 'standings') {
                  setLoadingStandings(true)
                  setStandingsError(false)
                }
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
                : homeTab === 'standings'
                  ? 'Playoff race'
                  : 'Scores'}
            </h2>
            <p>
              {homeTab === 'catchup'
                ? 'Finished games, with the result hidden.'
                : homeTab === 'standings'
                  ? 'Conference seeds, division ranks, and the postseason line.'
                  : 'Choose a game to begin.'}
            </p>
          </div>
          <i
            className={`source-badge source-badge--${
              homeTab === 'standings'
                ? standingsError
                  ? 'fallback'
                  : 'live'
                : source
            }`}
          >
            {homeTab === 'standings'
              ? loadingStandings && !standings
                ? 'Updating'
                : standingsError
                  ? standings
                    ? 'Cached'
                    : 'Offline'
                  : 'Current'
              : source === 'live'
                ? 'Live data'
                : 'Offline'}
          </i>
        </section>

        {homeTab !== 'standings' && weeks.length > 0 && (
          <section className="week-browser" aria-label="Season week">
            <div className="week-browser__summary">
              <span>{seasonYear} regular season</span>
              <strong>
                {selectedWeekOption?.label ?? `Week ${selectedWeek}`}
              </strong>
              <small>{selectedWeekOption?.detail}</small>
            </div>
            <div className="week-picker">
              <button
                type="button"
                aria-label="Previous week"
                disabled={selectedWeekIndex <= 0}
                onClick={() => moveWeek(-1)}
              >
                ‹
              </button>
              <div className="week-strip" ref={weekStrip}>
                {weeks.map((week) => (
                  <button
                    className={selectedWeek === week.number ? 'selected' : ''}
                    data-week={week.number}
                    key={week.number}
                    type="button"
                    aria-current={
                      selectedWeek === week.number ? 'true' : undefined
                    }
                    onClick={() => chooseWeek(week.number)}
                  >
                    Week {week.number}
                    {currentWeek === week.number && <i>Current</i>}
                  </button>
                ))}
              </div>
              <button
                type="button"
                aria-label="Next week"
                disabled={selectedWeekIndex >= weeks.length - 1}
                onClick={() => moveWeek(1)}
              >
                ›
              </button>
            </div>
          </section>
        )}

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

        {homeTab !== 'standings' && (
          <label className="search-field">
            <span>Search</span>
            <input
              type="search"
              value={query}
              placeholder="Find a team"
              onChange={(event) => setQuery(event.target.value)}
            />
          </label>
        )}

        {homeTab !== 'standings' && loadingGame && (
          <div className="notice">Loading game…</div>
        )}
        {homeTab !== 'standings' && loadingWeek && (
          <div className="notice">
            Loading Week {selectedWeek ?? 'schedule'}…
          </div>
        )}

        {homeTab === 'standings' ? (
          <>
            {loadingStandings && !standings && (
              <div className="notice">Loading the playoff picture…</div>
            )}
            {standingsError && !standings && (
              <div className="notice">
                Standings are unavailable. Try again when you’re online.
              </div>
            )}
            {standings && <StandingsView standings={standings} />}
          </>
        ) : (
          <section className="game-list">
            {!loadingWeek && visibleGames.map((game) => (
              <GameCard
                key={game.id}
                game={game}
                spoilerFree={spoilerFree}
                onOpen={openGame}
              />
            ))}
            {!loadingWeek && visibleGames.length === 0 && (
              <div className="notice">No games match this view.</div>
            )}
          </section>
        )}

        {homeTab !== 'standings' && !loadingWeek && (
          <footer className="data-note">
            {lastUpdated
              ? `Updated ${new Intl.DateTimeFormat('en-AU', {
                  timeZone: 'Australia/Melbourne',
                  hour: 'numeric',
                  minute: '2-digit',
                }).format(lastUpdated)} Melbourne time`
              : 'Waiting for the free game feed'}
          </footer>
        )}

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
