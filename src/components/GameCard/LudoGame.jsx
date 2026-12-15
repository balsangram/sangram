import { useCallback, useEffect, useMemo, useState } from 'react'
import { Bot, Dices, RotateCcw, Star, Trophy, Users } from 'lucide-react'
import styles from './GameCard.module.css'

// 52-cell clockwise outer track [row, col]
const OUTER_TRACK = [
  [6, 1], [6, 2], [6, 3], [6, 4], [6, 5],
  [5, 6], [4, 6], [3, 6], [2, 6], [1, 6], [0, 6],
  [0, 7], [0, 8],
  [1, 8], [2, 8], [3, 8], [4, 8], [5, 8],
  [6, 9], [6, 10], [6, 11], [6, 12], [6, 13], [6, 14],
  [7, 14], [8, 14],
  [8, 13], [8, 12], [8, 11], [8, 10], [8, 9],
  [9, 8], [10, 8], [11, 8], [12, 8], [13, 8], [14, 8],
  [14, 7], [14, 6],
  [13, 6], [12, 6], [11, 6], [10, 6], [9, 6],
  [8, 5], [8, 4], [8, 3], [8, 2], [8, 1], [8, 0],
  [7, 0], [6, 0],
]

const SAFE_INDICES = new Set([0, 8, 13, 21, 26, 34, 39, 47])
const STAR_INDICES = new Set([8, 21, 34, 47])

const PLAYERS = {
  red: {
    id: 'red',
    label: 'Red',
    startIdx: 0,
    homeStretch: [[7, 1], [7, 2], [7, 3], [7, 4], [7, 5]],
    yardSlots: [[1, 1], [1, 4], [4, 1], [4, 4]],
    goalSlot: [7, 6],
  },
  green: {
    id: 'green',
    label: 'Green',
    startIdx: 13,
    homeStretch: [[1, 7], [2, 7], [3, 7], [4, 7], [5, 7]],
    yardSlots: [[1, 10], [1, 13], [4, 10], [4, 13]],
    goalSlot: [6, 7],
  },
  yellow: {
    id: 'yellow',
    label: 'Yellow',
    startIdx: 26,
    homeStretch: [[7, 13], [7, 12], [7, 11], [7, 10], [7, 9]],
    yardSlots: [[10, 10], [10, 13], [13, 10], [13, 13]],
    goalSlot: [7, 8],
  },
  blue: {
    id: 'blue',
    label: 'Blue',
    startIdx: 39,
    homeStretch: [[13, 7], [12, 7], [11, 7], [10, 7], [9, 7]],
    yardSlots: [[10, 1], [10, 4], [13, 1], [13, 4]],
    goalSlot: [8, 7],
  },
}

const MODE_PRESETS = {
  bot2: { label: 'vs 1 Bot', active: ['red', 'yellow'], bots: new Set(['yellow']) },
  bot4: {
    label: 'vs 3 Bots',
    active: ['red', 'green', 'yellow', 'blue'],
    bots: new Set(['green', 'yellow', 'blue']),
  },
  pass2: { label: '2P Pass', active: ['red', 'yellow'], bots: new Set() },
  pass4: { label: '4P Pass', active: ['red', 'green', 'yellow', 'blue'], bots: new Set() },
}

const COLOR_CLASS = {
  red: styles.ludoRed,
  green: styles.ludoGreen,
  yellow: styles.ludoYellow,
  blue: styles.ludoBlue,
}

function getTokenCoord(playerId, tokenIdx, progress) {
  const cfg = PLAYERS[playerId]
  if (progress === -1) return cfg.yardSlots[tokenIdx]
  if (progress === 56) return cfg.goalSlot
  if (progress >= 51) return cfg.homeStretch[progress - 51]
  const trackIdx = (cfg.startIdx + progress) % 52
  return OUTER_TRACK[trackIdx]
}

function getTrackIndex(playerId, progress) {
  if (progress < 0 || progress > 50) return -1
  return (PLAYERS[playerId].startIdx + progress) % 52
}

function canTokenMove(progress, diceVal) {
  if (progress === 56) return false
  if (progress === -1) return diceVal === 6
  return progress + diceVal <= 56
}

function createInitialTokens(activeIds) {
  const map = {}
  for (const id of activeIds) {
    map[id] = [-1, -1, -1, -1]
  }
  return map
}

export default function LudoGame({ onRecordScore }) {
  const [modeKey, setModeKey] = useState('bot2')
  const modeCfg = MODE_PRESETS[modeKey]
  const [tokens, setTokens] = useState(() => createInitialTokens(MODE_PRESETS.bot2.active))
  const [turnIdx, setTurnIdx] = useState(0)
  const [dice, setDice] = useState(null)
  const [rolling, setRolling] = useState(false)
  const [sixStreak, setSixStreak] = useState(0)
  const [winner, setWinner] = useState(null)
  const [message, setMessage] = useState('Red rolls first!')

  const currentPlayer = modeCfg.active[turnIdx % modeCfg.active.length]
  const isBotTurn = modeCfg.bots.has(currentPlayer)
  const movableIndices = useMemo(
    () =>
      dice !== null && !winner
        ? tokens[currentPlayer]
            .map((prog, idx) => (canTokenMove(prog, dice) ? idx : -1))
            .filter((idx) => idx >= 0)
        : [],
    [dice, winner, tokens, currentPlayer]
  )

  const resetGame = useCallback((nextModeKey = modeKey) => {
    const cfg = MODE_PRESETS[nextModeKey]
    setTokens(createInitialTokens(cfg.active))
    setTurnIdx(0)
    setDice(null)
    setRolling(false)
    setSixStreak(0)
    setWinner(null)
    setMessage(`${PLAYERS[cfg.active[0]].label} rolls first!`)
  }, [modeKey])

  const advanceTurn = useCallback((nextStreak = 0) => {
    setDice(null)
    setSixStreak(nextStreak)
    setTurnIdx((prev) => (prev + 1) % modeCfg.active.length)
  }, [modeCfg.active.length])

  const executeTokenMove = useCallback(
    (tokenIdx, rolledVal) => {
      const playerTokens = [...tokens[currentPlayer]]
      const oldProg = playerTokens[tokenIdx]
      if (!canTokenMove(oldProg, rolledVal)) return

      const nextProg = oldProg === -1 ? 0 : oldProg + rolledVal
      playerTokens[tokenIdx] = nextProg

      const nextAllTokens = { ...tokens, [currentPlayer]: playerTokens }
      let captured = false

      const destTrackIdx = getTrackIndex(currentPlayer, nextProg)
      if (destTrackIdx >= 0 && !SAFE_INDICES.has(destTrackIdx)) {
        for (const oppId of modeCfg.active) {
          if (oppId === currentPlayer) continue
          const oppArr = [...nextAllTokens[oppId]]
          let hitOpp = false
          oppArr.forEach((oppProg, oppIdx) => {
            if (getTrackIndex(oppId, oppProg) === destTrackIdx) {
              oppArr[oppIdx] = -1
              hitOpp = true
              captured = true
            }
          })
          if (hitOpp) nextAllTokens[oppId] = oppArr
        }
      }

      setTokens(nextAllTokens)

      if (playerTokens.every((prog) => prog === 56)) {
        setWinner(currentPlayer)
        setDice(null)
        setMessage(`${PLAYERS[currentPlayer].label} Wins the Match!`)
        if (!modeCfg.bots.has(currentPlayer)) {
          onRecordScore?.(1, `${PLAYERS[currentPlayer].label} win`)
        }
        return
      }

      const bonusRoll = rolledVal === 6 || captured || nextProg === 56
      if (bonusRoll) {
        const reason = captured ? 'Captured! Bonus roll' : nextProg === 56 ? 'Token Home! Bonus roll' : 'Rolled 6! Roll again'
        setDice(null)
        setMessage(`${PLAYERS[currentPlayer].label}: ${reason}`)
      } else {
        const nextPlayer = modeCfg.active[(turnIdx + 1) % modeCfg.active.length]
        setMessage(`${PLAYERS[nextPlayer].label}'s turn`)
        advanceTurn(0)
      }
    },
    [tokens, currentPlayer, modeCfg.active, modeCfg.bots, turnIdx, advanceTurn, onRecordScore]
  )

  const handleRollDice = useCallback(() => {
    if (rolling || dice !== null || winner) return
    setRolling(true)

    setTimeout(() => {
      const rolled = 1 + Math.floor(Math.random() * 6)
      setRolling(false)

      const nextSixStreak = rolled === 6 ? sixStreak + 1 : 0
      if (nextSixStreak >= 3) {
        const nextPlayer = modeCfg.active[(turnIdx + 1) % modeCfg.active.length]
        setMessage(`${PLAYERS[currentPlayer].label} rolled three 6s! Skipped → ${PLAYERS[nextPlayer].label}`)
        advanceTurn(0)
        return
      }

      setSixStreak(nextSixStreak)
      setDice(rolled)

      const valid = tokens[currentPlayer]
        .map((prog, idx) => (canTokenMove(prog, rolled) ? idx : -1))
        .filter((idx) => idx >= 0)

      if (valid.length === 0) {
        const nextPlayer = modeCfg.active[(turnIdx + 1) % modeCfg.active.length]
        setMessage(`${PLAYERS[currentPlayer].label} rolled ${rolled} · No moves`)
        setTimeout(() => {
          setMessage(`${PLAYERS[nextPlayer].label}'s turn`)
          advanceTurn(0)
        }, 650)
      } else {
        setMessage(`${PLAYERS[currentPlayer].label} rolled ${rolled} · Pick a highlighted piece`)
      }
    }, 260)
  }, [rolling, dice, winner, sixStreak, modeCfg.active, turnIdx, currentPlayer, tokens, advanceTurn])

  // Automated bot turns
  useEffect(() => {
    if (!isBotTurn || winner || rolling) return undefined

    if (dice === null) {
      const t = setTimeout(handleRollDice, 450)
      return () => clearTimeout(t)
    }

    if (movableIndices.length > 0) {
      const t = setTimeout(() => {
        // Pick best bot move: finish -> capture -> deploy -> furthest
        let bestIdx = movableIndices[0]
        let bestScore = -999
        for (const idx of movableIndices) {
          const oldProg = tokens[currentPlayer][idx]
          const nextProg = oldProg === -1 ? 0 : oldProg + dice
          let score = nextProg
          if (nextProg === 56) score += 200
          if (oldProg === -1) score += 80
          const destIdx = getTrackIndex(currentPlayer, nextProg)
          if (destIdx >= 0 && !SAFE_INDICES.has(destIdx)) {
            for (const oppId of modeCfg.active) {
              if (oppId === currentPlayer) continue
              if (tokens[oppId].some((op) => getTrackIndex(oppId, op) === destIdx)) {
                score += 150
              }
            }
          }
          if (score > bestScore) {
            bestScore = score
            bestIdx = idx
          }
        }
        executeTokenMove(bestIdx, dice)
      }, 480)
      return () => clearTimeout(t)
    }
    return undefined
  }, [isBotTurn, winner, rolling, dice, movableIndices, tokens, currentPlayer, modeCfg.active, handleRollDice, executeTokenMove])

  // Index tokens by grid cell "r-c" for rendering
  const cellTokens = {}
  for (const playerId of modeCfg.active) {
    tokens[playerId].forEach((prog, idx) => {
      const [r, c] = getTokenCoord(playerId, idx, prog)
      const key = `${r}-${c}`
      if (!cellTokens[key]) cellTokens[key] = []
      cellTokens[key].push({
        playerId,
        tokenIdx: idx,
        movable: playerId === currentPlayer && !isBotTurn && movableIndices.includes(idx),
      })
    })
  }

  return (
    <div className={styles.gamePane}>
      <div className={styles.subBar}>
        <div className={styles.subToggleGroup}>
          {Object.entries(MODE_PRESETS).map(([key, cfg]) => (
            <button
              key={key}
              type="button"
              className={`${styles.subToggleBtn} ${modeKey === key ? styles.subToggleActive : ''}`}
              onClick={() => {
                setModeKey(key)
                resetGame(key)
              }}
            >
              {key.startsWith('bot') ? <Bot size={11} /> : <Users size={11} />}
              <span>{cfg.label}</span>
            </button>
          ))}
        </div>

        <button
          type="button"
          className={styles.miniResetBtn}
          aria-label="Restart Ludo"
          title="Restart Ludo"
          onClick={() => resetGame(modeKey)}
        >
          <RotateCcw size={13} />
        </button>
      </div>

      <div className={styles.ludoLayout}>
        <div className={styles.ludoBoard} role="grid" aria-label="Ludo board">
          {Array.from({ length: 225 }, (_, cellIdx) => {
            const r = Math.floor(cellIdx / 15)
            const c = cellIdx % 15
            const key = `${r}-${c}`
            const items = cellTokens[key] || []

            let zoneClass = styles.ludoTrackCell
            let isStar = false

            if (r < 6 && c < 6) zoneClass = styles.ludoYardRed
            else if (r < 6 && c > 8) zoneClass = styles.ludoYardGreen
            else if (r > 8 && c > 8) zoneClass = styles.ludoYardYellow
            else if (r > 8 && c < 6) zoneClass = styles.ludoYardBlue
            else if (r >= 6 && r <= 8 && c >= 6 && c <= 8) zoneClass = styles.ludoCenter
            else if (r === 7 && c >= 1 && c <= 5) zoneClass = styles.ludoLaneRed
            else if (c === 7 && r >= 1 && r <= 5) zoneClass = styles.ludoLaneGreen
            else if (r === 7 && c >= 9 && c <= 13) zoneClass = styles.ludoLaneYellow
            else if (c === 7 && r >= 9 && r <= 13) zoneClass = styles.ludoLaneBlue
            else {
              const trackPos = OUTER_TRACK.findIndex(([tr, tc]) => tr === r && tc === c)
              if (trackPos === 0) zoneClass = styles.ludoLaneRed
              else if (trackPos === 13) zoneClass = styles.ludoLaneGreen
              else if (trackPos === 26) zoneClass = styles.ludoLaneYellow
              else if (trackPos === 39) zoneClass = styles.ludoLaneBlue
              else if (STAR_INDICES.has(trackPos)) isStar = true
            }

            return (
              <div key={key} className={`${styles.ludoCell} ${zoneClass}`}>
                {isStar && items.length === 0 ? (
                  <Star size={9} className={styles.ludoStarIcon} aria-hidden="true" />
                ) : null}
                {r === 7 && c === 7 && items.length === 0 ? (
                  <Trophy size={11} className={styles.ludoGoalIcon} aria-hidden="true" />
                ) : null}

                {items.length > 0 ? (
                  <div className={styles.ludoTokenStack}>
                    {items.map((item) => (
                      <button
                        key={`${item.playerId}-${item.tokenIdx}`}
                        type="button"
                        disabled={!item.movable}
                        aria-label={`${PLAYERS[item.playerId].label} token ${item.tokenIdx + 1}`}
                        className={`${styles.ludoToken} ${COLOR_CLASS[item.playerId]} ${item.movable ? styles.ludoTokenMovable : ''}`}
                        onClick={() => item.movable && executeTokenMove(item.tokenIdx, dice)}
                      />
                    ))}
                  </div>
                ) : null}
              </div>
            )
          })}
        </div>

        <div className={styles.ludoControls}>
          <div className={styles.ludoTurnPill}>
            <span className={`${styles.ludoTurnDot} ${COLOR_CLASS[currentPlayer]}`} />
            <span>{winner ? `${PLAYERS[winner].label} Won!` : `${PLAYERS[currentPlayer].label}'s Turn`}</span>
          </div>

          <button
            type="button"
            disabled={isBotTurn || dice !== null || rolling || Boolean(winner)}
            className={`${styles.diceBtn} ${rolling ? styles.diceSpinning : ''}`}
            onClick={handleRollDice}
          >
            <Dices size={16} />
            <span>{rolling ? '...' : dice ? `Rolled ${dice}` : 'Roll Dice'}</span>
          </button>

          <span className={styles.ludoMsg}>{message}</span>
        </div>
      </div>
    </div>
  )
}
