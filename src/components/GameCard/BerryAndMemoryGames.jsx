import { useCallback, useEffect, useRef, useState } from 'react'
import { Heart, Play, RotateCcw, Trophy } from 'lucide-react'
import {
  AokijiIceIcon,
  CrossedHammersIcon,
  EnelDrumIcon,
  LogPoseIcon,
  StrawHatIcon,
  SunPiratesIcon,
} from '../OnePieceIcons/OnePieceIcons'
import styles from './GameCard.module.css'

const STORAGE_BERRY_HIGH = 'grand_line_berry_high'
const STORAGE_MATCH_BEST = 'grand_line_match_best'

const MEMORY_TOKENS = [
  { id: 'strawhat', label: 'Straw Hat', Icon: StrawHatIcon },
  { id: 'logpose', label: 'Log Pose', Icon: LogPoseIcon },
  { id: 'sun', label: 'Sun Pirates', Icon: SunPiratesIcon },
  { id: 'drum', label: 'Enel Drum', Icon: EnelDrumIcon },
  { id: 'ice', label: 'Aokiji Ice', Icon: AokijiIceIcon },
  { id: 'hammer', label: 'Galley-La', Icon: CrossedHammersIcon },
]

function buildShuffledDeck() {
  const deck = [...MEMORY_TOKENS, ...MEMORY_TOKENS].map((token, idx) => ({
    ...token,
    uid: `${token.id}-${idx}-${Math.random().toString(36).slice(2, 6)}`,
  }))
  for (let i = deck.length - 1; i > 0; i -= 1) {
    const j = Math.floor(Math.random() * (i + 1))
    ;[deck[i], deck[j]] = [deck[j], deck[i]]
  }
  return deck
}

function readStoredNumber(key) {
  try {
    const raw = Number(localStorage.getItem(key))
    return Number.isFinite(raw) && raw > 0 ? raw : 0
  } catch {
    return 0
  }
}

function writeStoredNumber(key, value) {
  try {
    localStorage.setItem(key, String(value))
  } catch {
    // ignore storage errors
  }
}

function drawStrawHatBoat(ctx, x, y, flash) {
  ctx.save()
  ctx.translate(x, y)
  if (flash > 0) {
    ctx.globalAlpha = flash % 2 === 0 ? 0.45 : 0.9
  }

  ctx.fillStyle = '#78350f'
  ctx.strokeStyle = '#1e293b'
  ctx.lineWidth = 2
  ctx.beginPath()
  ctx.moveTo(-26, -2)
  ctx.lineTo(26, -2)
  ctx.lineTo(18, 12)
  ctx.lineTo(-18, 12)
  ctx.closePath()
  ctx.fill()
  ctx.stroke()

  ctx.strokeStyle = '#fbbf24'
  ctx.lineWidth = 1.6
  ctx.beginPath()
  ctx.moveTo(-20, 4)
  ctx.lineTo(20, 4)
  ctx.stroke()

  ctx.fillStyle = '#facc15'
  ctx.strokeStyle = '#1e293b'
  ctx.lineWidth = 1.4
  ctx.beginPath()
  ctx.arc(0, -6, 10, Math.PI, 0)
  ctx.closePath()
  ctx.fill()
  ctx.stroke()

  ctx.fillStyle = '#dc2626'
  ctx.fillRect(-9.5, -8.5, 19, 3)

  ctx.fillStyle = '#fde047'
  ctx.beginPath()
  ctx.ellipse(0, -5, 16, 4, 0, 0, Math.PI * 2)
  ctx.fill()
  ctx.stroke()

  ctx.restore()
}

export function BerryRushGame({ active, dbBestScore = 0, onRecordScore }) {
  const canvasRef = useRef(null)
  const [status, setStatus] = useState('idle')
  const [hud, setHud] = useState({ score: 0, lives: 3, streak: 0 })
  const [highScore, setHighScore] = useState(() => readStoredNumber(STORAGE_BERRY_HIGH))

  const stateRef = useRef({
    playerX: 200,
    targetX: null,
    keys: { left: false, right: false },
    items: [],
    popups: [],
    spawnTimer: 0,
    elapsed: 0,
    score: 0,
    lives: 3,
    streak: 0,
    invuln: 0,
  })

  const highScoreRef = useRef(highScore)
  const onRecordScoreRef = useRef(onRecordScore)
  useEffect(() => {
    highScoreRef.current = highScore
  }, [highScore])
  useEffect(() => {
    onRecordScoreRef.current = onRecordScore
  }, [onRecordScore])

  const startGame = useCallback(() => {
    stateRef.current = {
      playerX: 200,
      targetX: null,
      keys: { left: false, right: false },
      items: [],
      popups: [],
      spawnTimer: 0.25,
      elapsed: 0,
      score: 0,
      lives: 3,
      streak: 0,
      invuln: 0,
    }
    setHud({ score: 0, lives: 3, streak: 0 })
    setStatus('playing')
  }, [])

  useEffect(() => {
    if (!active || status !== 'playing') return undefined

    const onKeyDown = (event) => {
      if (event.key === 'ArrowLeft' || event.key.toLowerCase() === 'a') {
        stateRef.current.keys.left = true
        stateRef.current.targetX = null
      }
      if (event.key === 'ArrowRight' || event.key.toLowerCase() === 'd') {
        stateRef.current.keys.right = true
        stateRef.current.targetX = null
      }
    }
    const onKeyUp = (event) => {
      if (event.key === 'ArrowLeft' || event.key.toLowerCase() === 'a') {
        stateRef.current.keys.left = false
      }
      if (event.key === 'ArrowRight' || event.key.toLowerCase() === 'd') {
        stateRef.current.keys.right = false
      }
    }

    window.addEventListener('keydown', onKeyDown)
    window.addEventListener('keyup', onKeyUp)
    return () => {
      window.removeEventListener('keydown', onKeyDown)
      window.removeEventListener('keyup', onKeyUp)
    }
  }, [active, status])

  useEffect(() => {
    const canvas = canvasRef.current
    if (!canvas || !active) return undefined
    const ctx = canvas.getContext('2d')
    if (!ctx) return undefined

    let rafId = 0
    let lastTime = performance.now()
    let wavePhase = 0

    const renderFrame = (now) => {
      const dt = Math.min(0.05, (now - lastTime) / 1000)
      lastTime = now
      wavePhase += dt * 2.1

      const st = stateRef.current
      const w = canvas.width
      const h = canvas.height
      const isNight = document.documentElement.getAttribute('data-theme') === 'night'

      const skyGrad = ctx.createLinearGradient(0, 0, 0, h)
      if (isNight) {
        skyGrad.addColorStop(0, '#0b132b')
        skyGrad.addColorStop(0.75, '#162447')
        skyGrad.addColorStop(1, '#1e3a8a')
      } else {
        skyGrad.addColorStop(0, '#dbeafe')
        skyGrad.addColorStop(0.74, '#eff6ff')
        skyGrad.addColorStop(1, '#bae6fd')
      }
      ctx.fillStyle = skyGrad
      ctx.fillRect(0, 0, w, h)

      if (status === 'playing') {
        st.elapsed += dt
        if (st.invuln > 0) st.invuln = Math.max(0, st.invuln - dt)

        const moveSpeed = 320
        if (st.keys.left) st.playerX -= moveSpeed * dt
        if (st.keys.right) st.playerX += moveSpeed * dt
        if (st.targetX !== null) {
          st.playerX += (st.targetX - st.playerX) * Math.min(1, dt * 14)
        }
        st.playerX = Math.max(28, Math.min(w - 28, st.playerX))

        st.spawnTimer -= dt
        const difficulty = 1 + Math.min(1.6, st.elapsed / 32)
        if (st.spawnTimer <= 0) {
          const roll = Math.random()
          let type = 'berry'
          if (roll < 0.28) type = 'bomb'
          else if (roll < 0.42) type = 'fruit'

          st.items.push({
            type,
            x: 24 + Math.random() * (w - 48),
            y: -18,
            speed: (108 + Math.random() * 52) * difficulty,
            radius: type === 'bomb' ? 11 : 12,
          })
          st.spawnTimer = Math.max(0.26, 0.72 / difficulty)
        }

        const playerY = h - 34
        let hudDirty = false
        const nextItems = []

        for (const item of st.items) {
          item.y += item.speed * dt
          const hit = Math.hypot(item.x - st.playerX, item.y - playerY) < item.radius + 19

          if (hit) {
            if (item.type === 'bomb') {
              if (st.invuln <= 0) {
                st.lives -= 1
                st.streak = 0
                st.invuln = 0.9
                st.popups.push({ x: item.x, y: playerY - 14, text: '-1 ♥', color: '#ef4444', life: 0.75 })
                hudDirty = true
                if (st.lives <= 0) {
                  setHud({ score: st.score, lives: 0, streak: 0 })
                  if (st.score > 0) {
                    onRecordScoreRef.current?.(st.score, `${st.score} pts`)
                  }
                  if (st.score > highScoreRef.current) {
                    highScoreRef.current = st.score
                    setHighScore(st.score)
                    writeStoredNumber(STORAGE_BERRY_HIGH, st.score)
                  }
                  setStatus('gameover')
                }
              }
            } else {
              const basePts = item.type === 'fruit' ? 30 : 10
              st.streak += 1
              const bonus = st.streak >= 5 ? Math.round(basePts * 1.5) : basePts
              st.score += bonus
              st.popups.push({
                x: item.x,
                y: playerY - 16,
                text: `+${bonus}`,
                color: item.type === 'fruit' ? '#a855f7' : '#d97706',
                life: 0.7,
              })
              hudDirty = true
            }
            continue
          }

          if (item.y < h + 20) {
            nextItems.push(item)
          }
        }
        st.items = nextItems

        if (hudDirty && st.lives > 0) {
          setHud({ score: st.score, lives: st.lives, streak: st.streak })
        }
      }

      for (const item of st.items) {
        ctx.save()
        ctx.translate(item.x, item.y)
        if (item.type === 'berry') {
          ctx.fillStyle = '#fbbf24'
          ctx.strokeStyle = '#92400e'
          ctx.lineWidth = 2
          ctx.beginPath()
          ctx.arc(0, 0, 11, 0, Math.PI * 2)
          ctx.fill()
          ctx.stroke()
          ctx.fillStyle = '#78350f'
          ctx.font = 'bold 12px Georgia, serif'
          ctx.textAlign = 'center'
          ctx.textBaseline = 'middle'
          ctx.fillText('฿', 0, 1)
        } else if (item.type === 'fruit') {
          ctx.fillStyle = '#a855f7'
          ctx.strokeStyle = '#581c87'
          ctx.lineWidth = 2
          ctx.beginPath()
          ctx.arc(0, 1, 10.5, 0, Math.PI * 2)
          ctx.fill()
          ctx.stroke()
          ctx.strokeStyle = '#fef08a'
          ctx.lineWidth = 1.4
          ctx.beginPath()
          ctx.arc(-1, 1, 4.5, 0.2, Math.PI * 1.5)
          ctx.stroke()
          ctx.strokeStyle = '#15803d'
          ctx.lineWidth = 2.2
          ctx.beginPath()
          ctx.moveTo(0, -9)
          ctx.quadraticCurveTo(3, -15, 6, -13)
          ctx.stroke()
        } else {
          ctx.fillStyle = '#1e293b'
          ctx.strokeStyle = '#0f172a'
          ctx.lineWidth = 2
          ctx.beginPath()
          ctx.arc(0, 0, 10.5, 0, Math.PI * 2)
          ctx.fill()
          ctx.stroke()
          ctx.fillStyle = '#ef4444'
          ctx.beginPath()
          ctx.arc(-3, -3, 2.5, 0, Math.PI * 2)
          ctx.fill()
          ctx.fillStyle = '#facc15'
          ctx.beginPath()
          ctx.arc(5, -10, 2.5, 0, Math.PI * 2)
          ctx.fill()
        }
        ctx.restore()
      }

      const nextPopups = []
      for (const pop of st.popups) {
        pop.life -= dt
        pop.y -= 30 * dt
        if (pop.life > 0) {
          ctx.save()
          ctx.globalAlpha = Math.min(1, pop.life * 1.6)
          ctx.fillStyle = pop.color
          ctx.font = '800 13px sans-serif'
          ctx.textAlign = 'center'
          ctx.fillText(pop.text, pop.x, pop.y)
          ctx.restore()
          nextPopups.push(pop)
        }
      }
      st.popups = nextPopups

      const flashTick = st.invuln > 0 ? Math.floor(st.invuln * 14) : 0
      drawStrawHatBoat(ctx, st.playerX, h - 34 + Math.sin(wavePhase) * 2, flashTick)

      ctx.fillStyle = isNight ? 'rgba(56, 189, 248, 0.34)' : 'rgba(2, 132, 199, 0.4)'
      ctx.beginPath()
      ctx.moveTo(0, h - 18)
      for (let x = 0; x <= w; x += 20) {
        const yOffset = Math.sin(x * 0.04 + wavePhase) * 3.5
        ctx.lineTo(x, h - 18 + yOffset)
      }
      ctx.lineTo(w, h)
      ctx.lineTo(0, h)
      ctx.closePath()
      ctx.fill()

      rafId = requestAnimationFrame(renderFrame)
    }

    rafId = requestAnimationFrame(renderFrame)
    return () => cancelAnimationFrame(rafId)
  }, [active, status])

  const handlePointer = (event) => {
    if (status !== 'playing' || !canvasRef.current) return
    const rect = canvasRef.current.getBoundingClientRect()
    const normalizedX = ((event.clientX - rect.left) / rect.width) * canvasRef.current.width
    stateRef.current.targetX = normalizedX
  }

  return (
    <div className={styles.gamePane}>
      <div className={styles.hudRow}>
        <div className={styles.hudStat}>
          <span className={styles.hudLabel}>Score</span>
          <strong className={styles.hudValue}>{hud.score}</strong>
        </div>

        <div className={styles.livesRow} aria-label={`${hud.lives} lives remaining`}>
          {[0, 1, 2].map((idx) => (
            <Heart
              key={idx}
              size={15}
              className={idx < hud.lives ? styles.heartFull : styles.heartEmpty}
              fill={idx < hud.lives ? 'currentColor' : 'none'}
            />
          ))}
        </div>

        <div className={styles.hudStat}>
          <span className={styles.hudLabel}>Best</span>
          <strong className={styles.hudValue}>
            <Trophy size={12} className={styles.trophyIcon} aria-hidden="true" />
            {Math.max(highScore, dbBestScore || 0)}
          </strong>
        </div>
      </div>

      <div className={styles.canvasWrap}>
        <canvas
          ref={canvasRef}
          width={400}
          height={280}
          className={styles.canvas}
          onPointerDown={handlePointer}
          onPointerMove={(event) => {
            if (event.buttons > 0 || event.pointerType === 'mouse') {
              handlePointer(event)
            }
          }}
        />

        {status !== 'playing' ? (
          <div className={styles.canvasOverlay}>
            <p className={styles.overlayTitle}>
              {status === 'gameover' ? `Voyage Over · ${hud.score} pts` : 'Berry Rush'}
            </p>
            <p className={styles.overlayHint}>
              {status === 'gameover'
                ? hud.score >= highScore && hud.score > 0
                  ? 'New Bounty Record!'
                  : 'Dodge cannonballs & catch Berries + Devil Fruits'
                : 'Move mouse/finger or Arrow keys to catch ฿ & Devil Fruits'}
            </p>
            <button type="button" className={styles.playBtn} onClick={startGame}>
              <Play size={14} fill="currentColor" />
              <span>{status === 'gameover' ? 'Play Again' : 'Start Voyage'}</span>
            </button>
          </div>
        ) : null}
      </div>
    </div>
  )
}

export function BountyMatchGame({ dbBestMoves = 0, onRecordScore }) {
  const [deck, setDeck] = useState(() => buildShuffledDeck())
  const [flippedIndices, setFlippedIndices] = useState([])
  const [matchedIds, setMatchedIds] = useState([])
  const [moves, setMoves] = useState(0)
  const [bestMoves, setBestMoves] = useState(() => readStoredNumber(STORAGE_MATCH_BEST))
  const lockTimerRef = useRef(null)

  useEffect(() => {
    return () => {
      if (lockTimerRef.current) clearTimeout(lockTimerRef.current)
    }
  }, [])

  const resetDeck = () => {
    if (lockTimerRef.current) clearTimeout(lockTimerRef.current)
    setDeck(buildShuffledDeck())
    setFlippedIndices([])
    setMatchedIds([])
    setMoves(0)
  }

  const handleCardClick = (index) => {
    const card = deck[index]
    if (
      flippedIndices.length >= 2 ||
      flippedIndices.includes(index) ||
      matchedIds.includes(card.id)
    ) {
      return
    }

    const nextFlipped = [...flippedIndices, index]
    setFlippedIndices(nextFlipped)

    if (nextFlipped.length === 2) {
      const nextMoves = moves + 1
      setMoves(nextMoves)
      const [firstIdx, secondIdx] = nextFlipped
      if (deck[firstIdx].id === deck[secondIdx].id) {
        const nextMatched = [...matchedIds, card.id]
        setMatchedIds(nextMatched)
        setFlippedIndices([])
        if (nextMatched.length === MEMORY_TOKENS.length) {
          onRecordScore?.(nextMoves, `${nextMoves} moves`)
          if (bestMoves === 0 || nextMoves < bestMoves) {
            setBestMoves(nextMoves)
            writeStoredNumber(STORAGE_MATCH_BEST, nextMoves)
          }
        }
      } else {
        lockTimerRef.current = setTimeout(() => {
          setFlippedIndices([])
        }, 620)
      }
    }
  }

  const allMatched = matchedIds.length === MEMORY_TOKENS.length

  return (
    <div className={styles.gamePane}>
      <div className={styles.hudRow}>
        <div className={styles.hudStat}>
          <span className={styles.hudLabel}>Moves</span>
          <strong className={styles.hudValue}>{moves}</strong>
        </div>
        <div className={styles.hudStat}>
          <span className={styles.hudLabel}>Matched</span>
          <strong className={styles.hudValue}>
            {matchedIds.length}/{MEMORY_TOKENS.length}
          </strong>
        </div>
        <div className={styles.hudStat}>
          <span className={styles.hudLabel}>Best</span>
          <strong className={styles.hudValue}>
            <Trophy size={12} className={styles.trophyIcon} aria-hidden="true" />
            {dbBestMoves || bestMoves || '--'}
          </strong>
        </div>
        <button
          type="button"
          className={styles.miniResetBtn}
          aria-label="Restart Bounty Match"
          title="Shuffle cards"
          onClick={resetDeck}
        >
          <RotateCcw size={13} />
        </button>
      </div>

      <div className={styles.memoryGrid}>
        {deck.map((card, index) => {
          const isOpen = flippedIndices.includes(index) || matchedIds.includes(card.id)
          const isSolved = matchedIds.includes(card.id)
          const IconComponent = card.Icon
          return (
            <button
              key={card.uid}
              type="button"
              aria-label={isOpen ? card.label : 'Hidden bounty card'}
              className={`${styles.memCard} ${isOpen ? styles.memCardFlipped : ''} ${isSolved ? styles.memCardSolved : ''}`}
              onClick={() => handleCardClick(index)}
            >
              <span className={styles.memCardInner}>
                <span className={styles.memCardBack}>฿</span>
                <span className={styles.memCardFront}>
                  <IconComponent size={22} />
                </span>
              </span>
            </button>
          )
        })}
      </div>

      {allMatched ? (
        <div className={styles.winBanner}>
          <span>All {MEMORY_TOKENS.length} Bounties Matched in {moves} moves!</span>
          <button type="button" className={styles.playAgainLink} onClick={resetDeck}>
            Play Again
          </button>
        </div>
      ) : null}
    </div>
  )
}

