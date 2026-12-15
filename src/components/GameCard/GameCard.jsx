import { useCallback, useEffect, useId, useState } from 'react'
import { createPortal } from 'react-dom'
import {
  ArrowLeft,
  ArrowRight,
  ChevronRight,
  Crosshair,
  Crown,
  Database,
  Dices,
  Gamepad2,
  Grid3x3,
  Hash,
  Keyboard,
  Sparkles,
  Trash2,
  Trophy,
  UserCheck,
  X,
  Zap,
} from 'lucide-react'
import {
  clearGameScores,
  GAME_SCORE_META,
  getAllGamesTopScores,
  getGameLeaderboard,
  getRecentPlayers,
  recordGameScore,
} from '../../utils/arcadeDb'
import { BerryRushGame, BountyMatchGame } from './BerryAndMemoryGames'
import BingoTracker from './BingoTracker'
import ChessGame from './ChessGame'
import LudoGame from './LudoGame'
import TicTacToeGames from './TicTacToeGames'
import TypingMasterGame from './TypingMasterGame'
import WordCannonGame from './WordCannonGame'
import styles from './GameCard.module.css'

const GAME_CARDS = [
  { id: 'typing', label: 'Typing Master', desc: 'Measure live WPM speed & accuracy', icon: Keyboard },
  { id: 'word-cannon', label: 'Word Cannon', desc: 'Type falling words to blast targets', icon: Crosshair },
  { id: 'bingo', label: 'Bingo', desc: 'Paperless 5×5 sheet tracker', icon: Hash },
  { id: 'ttt', label: 'Tic-Tac-Toe', desc: 'Classic 3×3 vs CPU or 2P', icon: Grid3x3 },
  { id: 'ttt-prime', label: 'TTT Prime', desc: 'Max 3 marks · no draws', icon: Zap },
  { id: 'chess', label: 'Chess', desc: 'Full 8×8 board vs CPU or 2P', icon: Crown },
  { id: 'ludo', label: 'Ludo', desc: '4-corner cross board & dice', icon: Dices },
  { id: 'rush', label: 'Berry Rush', desc: 'Catch Berries & dodge cannons', icon: Gamepad2 },
  { id: 'match', label: 'Bounty Match', desc: '3D pirate memory card flip', icon: Sparkles },
]

function LeaderboardPanel({ gameId, rows, loading, onClear }) {
  const meta = GAME_SCORE_META[gameId] || { label: gameId, unit: 'pts' }

  return (
    <div className={styles.sqliteBoard}>
      <div className={styles.sqliteBoardHead}>
        <span className={styles.sqliteTag}>
          <Database size={12} aria-hidden="true" />
          <span>SQLite High Scores · {meta.label}</span>
        </span>
        {rows.length > 0 ? (
          <button
            type="button"
            className={styles.clearDbBtn}
            title="Clear saved scores for this game"
            onClick={onClear}
          >
            <Trash2 size={12} />
            <span>Clear</span>
          </button>
        ) : null}
      </div>

      {loading ? (
        <p className={styles.sqliteEmpty}>Loading SQLite records...</p>
      ) : rows.length === 0 ? (
        <p className={styles.sqliteEmpty}>No scores recorded yet. Play a round to set the mark!</p>
      ) : (
        <ol className={styles.leaderList}>
          {rows.map((row, idx) => (
            <li key={`${row.playerName}-${idx}`} className={styles.leaderRow}>
              <span className={`${styles.leaderRank} ${idx === 0 ? styles.leaderRankTop : ''}`}>
                #{idx + 1}
              </span>
              <span className={styles.leaderName}>{row.playerName}</span>
              <span className={styles.leaderDetail}>{row.detail || `${row.gamesCount}×`}</span>
              <strong className={styles.leaderScore}>
                {row.bestScore} {meta.unit}
              </strong>
            </li>
          ))}
        </ol>
      )}
    </div>
  )
}

export default function GameCard({ open, onClose }) {
  const [selectedGame, setSelectedGame] = useState(null)
  const [enteredGame, setEnteredGame] = useState(null)
  const [playerName, setPlayerName] = useState('')
  const [draftName, setDraftName] = useState('')
  const [nameError, setNameError] = useState('')
  const [showLeaderboard, setShowLeaderboard] = useState(false)

  const [topScoresMap, setTopScoresMap] = useState({})
  const [leaderboard, setLeaderboard] = useState([])
  const [recentPlayers, setRecentPlayers] = useState([])
  const [dbLoading, setDbLoading] = useState(false)
  const [dbError, setDbError] = useState('')
  const titleId = useId()

  const refreshOverview = useCallback(async () => {
    try {
      const map = await getAllGamesTopScores()
      setTopScoresMap(map)
    } catch {
      // ignore initial overview error
    }
  }, [])

  const refreshGameDb = useCallback(async (gameId) => {
    if (!gameId) return
    setDbLoading(true)
    setDbError('')
    try {
      const [rows, players, map] = await Promise.all([
        getGameLeaderboard(gameId, 6),
        getRecentPlayers(5),
        getAllGamesTopScores(),
      ])
      setLeaderboard(rows)
      setRecentPlayers(players)
      setTopScoresMap(map)
    } catch {
      setDbError('SQLite storage unavailable in this browser.')
      setLeaderboard([])
    } finally {
      setDbLoading(false)
    }
  }, [])

  useEffect(() => {
    if (!open) return undefined
    if (selectedGame) {
      refreshGameDb(selectedGame)
    } else {
      refreshOverview()
    }
    return undefined
  }, [open, selectedGame, refreshGameDb, refreshOverview])

  useEffect(() => {
    if (!open) return undefined
    const prevOverflow = document.body.style.overflow
    document.body.style.overflow = 'hidden'
    const onKeyDown = (event) => {
      if (event.key === 'Escape') {
        event.preventDefault()
        onClose()
      }
    }
    document.addEventListener('keydown', onKeyDown)
    return () => {
      document.body.style.overflow = prevOverflow
      document.removeEventListener('keydown', onKeyDown)
    }
  }, [open, onClose])

  const handleSelectGameCard = (gameId) => {
    setSelectedGame(gameId)
    setEnteredGame(null)
    setShowLeaderboard(false)
    setNameError('')
    if (!draftName && playerName) {
      setDraftName(playerName)
    }
  }

  const handleBackToMenu = () => {
    setSelectedGame(null)
    setEnteredGame(null)
    setShowLeaderboard(false)
    setNameError('')
  }

  const handleEnterGame = (event) => {
    event.preventDefault()
    const clean = draftName.trim()
    if (!clean) {
      setNameError('Please write your name to enter this game.')
      return
    }
    setPlayerName(clean)
    setDraftName(clean)
    setNameError('')
    setEnteredGame(selectedGame)
    setShowLeaderboard(false)
  }

  const handleRecordScore = useCallback(
    async (score, detail) => {
      if (!playerName || !selectedGame) return
      try {
        await recordGameScore(selectedGame, playerName, score, detail)
        await refreshGameDb(selectedGame)
      } catch {
        // ignore transient DB error
      }
    },
    [selectedGame, playerName, refreshGameDb]
  )

  const handleClearScores = async () => {
    if (!selectedGame) return
    try {
      await clearGameScores(selectedGame)
      await refreshGameDb(selectedGame)
    } catch {
      // ignore
    }
  }

  if (!open) return null

  const activeGameMeta = selectedGame
    ? GAME_SCORE_META[selectedGame] || { label: selectedGame, unit: 'pts' }
    : null
  const isEntered = Boolean(selectedGame && enteredGame === selectedGame && playerName)
  const topRow = leaderboard[0]

  return createPortal(
    <div
      className={styles.backdrop}
      onMouseDown={(event) => {
        if (event.target === event.currentTarget) onClose()
      }}
    >
      <section className={styles.card} role="dialog" aria-modal="true" aria-labelledby={titleId}>
        <header className={styles.header}>
          <div className={styles.headerTitle}>
            <span className={styles.wantedLabel} id={titleId}>
              WANTED
            </span>
            <span className={styles.subLabel}>
              {selectedGame ? `GRAND LINE ARCADE · ${activeGameMeta.label.toUpperCase()}` : 'GRAND LINE ARCADE · SELECT A GAME'}
            </span>
          </div>
          <button
            type="button"
            className={styles.closeBtn}
            aria-label="Close game arcade"
            onClick={onClose}
          >
            <X size={16} strokeWidth={2.2} />
          </button>
        </header>

        {!selectedGame ? (
          <div className={styles.gameCatalogGrid}>
            {GAME_CARDS.map((item) => {
              const CardIcon = item.icon
              const meta = GAME_SCORE_META[item.id]
              const top = topScoresMap[item.id]
              return (
                <button
                  key={item.id}
                  type="button"
                  className={styles.gameMenuCard}
                  onClick={() => handleSelectGameCard(item.id)}
                >
                  <span className={styles.gameMenuIcon} aria-hidden="true">
                    <CardIcon size={19} strokeWidth={2} />
                  </span>

                  <div className={styles.gameMenuBody}>
                    <span className={styles.gameMenuTitle}>{item.label}</span>
                    <span className={styles.gameMenuDesc}>{item.desc}</span>
                  </div>

                  <span
                    className={`${styles.gameMenuPill} ${top ? styles.gameMenuPillActive : ''}`}
                  >
                    {top ? `${top.playerName} · ${top.bestScore} ${meta.unit}` : 'Play'}
                  </span>

                  <ChevronRight size={16} className={styles.gameMenuArrow} aria-hidden="true" />
                </button>
              )
            })}
          </div>
        ) : (
          <>
            <div className={styles.navBackBar}>
              <button type="button" className={styles.backMenuBtn} onClick={handleBackToMenu}>
                <ArrowLeft size={13} />
                <span>All Games</span>
              </button>
              <span className={styles.activeGameName}>{activeGameMeta.label}</span>
            </div>

            {!isEntered ? (
              <div className={styles.entryGate}>
                <form className={styles.entryForm} onSubmit={handleEnterGame}>
                  <div className={styles.entryHead}>
                    <span className={styles.entryTitle}>Enter {activeGameMeta.label}</span>
                    <span className={styles.sqlitePill}>
                      <Database size={11} aria-hidden="true" />
                      <span>SQLite Saved</span>
                    </span>
                  </div>

                  <label className={styles.entryHint} htmlFor={`${titleId}-player`}>
                    Write your player name and press Enter to save your high score:
                  </label>

                  <div className={styles.entryInputRow}>
                    <input
                      id={`${titleId}-player`}
                      type="text"
                      maxLength={20}
                      autoFocus
                      className={styles.nameInput}
                      placeholder="Write your name..."
                      value={draftName}
                      onChange={(event) => {
                        setDraftName(event.target.value)
                        if (nameError) setNameError('')
                      }}
                    />
                    <button type="submit" className={styles.enterBtn}>
                      <span>Enter</span>
                      <ArrowRight size={14} />
                    </button>
                  </div>

                  {nameError ? <p className={styles.nameError}>{nameError}</p> : null}

                  {recentPlayers.length > 0 ? (
                    <div className={styles.quickPlayers}>
                      <span className={styles.quickLabel}>Recent:</span>
                      {recentPlayers.map((name) => (
                        <button
                          key={name}
                          type="button"
                          className={`${styles.quickChip} ${draftName === name ? styles.quickChipActive : ''}`}
                          onClick={() => {
                            setDraftName(name)
                            setNameError('')
                          }}
                        >
                          {name}
                        </button>
                      ))}
                    </div>
                  ) : null}
                </form>

                {dbError ? <p className={styles.nameError}>{dbError}</p> : null}
                <LeaderboardPanel
                  gameId={selectedGame}
                  rows={leaderboard}
                  loading={dbLoading}
                  onClear={handleClearScores}
                />
              </div>
            ) : (
              <>
                <div className={styles.playerBar}>
                  <div className={styles.playerTag}>
                    <UserCheck size={13} className={styles.playerIcon} aria-hidden="true" />
                    <span>{playerName}</span>
                    <button
                      type="button"
                      className={styles.changeNameBtn}
                      onClick={() => {
                        setEnteredGame(null)
                        setShowLeaderboard(false)
                      }}
                    >
                      Change
                    </button>
                  </div>

                  <button
                    type="button"
                    className={`${styles.scoreToggleBtn} ${showLeaderboard ? styles.subToggleActive : ''}`}
                    onClick={() => setShowLeaderboard((v) => !v)}
                  >
                    <Trophy size={12} className={styles.trophyIcon} aria-hidden="true" />
                    <span>
                      {topRow
                        ? `Top: ${topRow.playerName} (${topRow.bestScore} ${activeGameMeta.unit})`
                        : 'High Scores'}
                    </span>
                  </button>
                </div>

                {showLeaderboard ? (
                  <LeaderboardPanel
                    gameId={selectedGame}
                    rows={leaderboard}
                    loading={dbLoading}
                    onClear={handleClearScores}
                  />
                ) : null}

                {selectedGame === 'bingo' ? <BingoTracker onRecordScore={handleRecordScore} /> : null}
                {selectedGame === 'ttt' ? (
                  <TicTacToeGames prime={false} onRecordScore={handleRecordScore} />
                ) : null}
                {selectedGame === 'ttt-prime' ? (
                  <TicTacToeGames key="prime" prime onRecordScore={handleRecordScore} />
                ) : null}
                {selectedGame === 'chess' ? <ChessGame onRecordScore={handleRecordScore} /> : null}
                {selectedGame === 'ludo' ? <LudoGame onRecordScore={handleRecordScore} /> : null}
                {selectedGame === 'rush' ? (
                  <BerryRushGame
                    active={open && isEntered}
                    dbBestScore={topRow?.bestScore || 0}
                    onRecordScore={handleRecordScore}
                  />
                ) : null}
                {selectedGame === 'match' ? (
                  <BountyMatchGame
                    dbBestMoves={topRow?.bestScore || 0}
                    onRecordScore={handleRecordScore}
                  />
                ) : null}
                {selectedGame === 'typing' ? (
                  <TypingMasterGame
                    dbBestWpm={topRow?.bestScore || 0}
                    onRecordScore={handleRecordScore}
                  />
                ) : null}
                {selectedGame === 'word-cannon' ? (
                  <WordCannonGame
                    active={open && isEntered}
                    dbBestScore={topRow?.bestScore || 0}
                    onRecordScore={handleRecordScore}
                  />
                ) : null}
              </>
            )}
          </>
        )}
      </section>
    </div>,
    document.body
  )
}
