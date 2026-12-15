import { useCallback, useEffect, useRef, useState } from 'react'
import { Crosshair, Heart, Play, Trophy } from 'lucide-react'
import styles from './GameCard.module.css'

const WORD_BANK = [
  'react', 'node', 'redis', 'mongo', 'vite', 'docker', 'nginx', 'query',
  'async', 'hooks', 'route', 'token', 'stack', 'cache', 'index', 'schema',
  'luffy', 'zoro', 'nami', 'sunny', 'merry', 'ocean', 'storm', 'anchor',
  'canon', 'fleet', 'fruit', 'pirate', 'crown', 'gold', 'speed', 'clean',
  'build', 'deploy', 'cloud', 'frame', 'logic', 'array', 'graph', 'state',
]

function pickWord(activeWords) {
  const available = WORD_BANK.filter((w) => !activeWords.has(w[0]))
  const pool = available.length > 0 ? available : WORD_BANK
  return pool[Math.floor(Math.random() * pool.length)]
}

export default function WordCannonGame({ active, dbBestScore = 0, onRecordScore }) {
  const canvasRef = useRef(null)
  const inputRef = useRef(null)
  const [status, setStatus] = useState('idle') // 'idle' | 'playing' | 'gameover'
  const [hud, setHud] = useState({ score: 0, lives: 3, words: 0, streak: 0 })

  const stateRef = useRef({
    targets: [],
    beams: [],
    sparks: [],
    activeId: null,
    typed: '',
    nextId: 1,
    spawnTimer: 0.4,
    elapsed: 0,
    score: 0,
    lives: 3,
    words: 0,
    streak: 0,
    typoFlash: 0,
  })

  const onRecordScoreRef = useRef(onRecordScore)
  useEffect(() => {
    onRecordScoreRef.current = onRecordScore
  }, [onRecordScore])

  const startGame = useCallback(() => {
    stateRef.current = {
      targets: [],
      beams: [],
      sparks: [],
      activeId: null,
      typed: '',
      nextId: 1,
      spawnTimer: 0.35,
      elapsed: 0,
      score: 0,
      lives: 3,
      words: 0,
      streak: 0,
      typoFlash: 0,
    }
    setHud({ score: 0, lives: 3, words: 0, streak: 0 })
    setStatus('playing')
    setTimeout(() => inputRef.current?.focus(), 20)
  }, [])

  const processChar = useCallback((rawChar) => {
    const ch = rawChar.toLowerCase()
    if (!/^[a-z]$/.test(ch)) return
    const st = stateRef.current

    if (st.activeId !== null) {
      const idx = st.targets.findIndex((t) => t.id === st.activeId)
      if (idx === -1) {
        st.activeId = null
        st.typed = ''
      } else {
        const target = st.targets[idx]
        const nextTyped = st.typed + ch
        if (target.word.startsWith(nextTyped)) {
          st.typed = nextTyped
          st.beams.push({ x: target.x, y: target.y, life: 0.14 })

          if (nextTyped === target.word) {
            st.streak += 1
            st.words += 1
            const pts = target.word.length * 10 + Math.min(40, st.streak * 4)
            st.score += pts
            for (let s = 0; s < 10; s += 1) {
              const ang = (Math.PI * 2 * s) / 10
              st.sparks.push({
                x: target.x,
                y: target.y,
                vx: Math.cos(ang) * (55 + Math.random() * 55),
                vy: Math.sin(ang) * (55 + Math.random() * 55),
                color: '#fbbf24',
                life: 0.42,
              })
            }
            st.targets.splice(idx, 1)
            st.activeId = null
            st.typed = ''
            setHud({ score: st.score, lives: st.lives, words: st.words, streak: st.streak })
          }
          return
        }

        st.streak = 0
        st.typoFlash = 0.25
        setHud({ score: st.score, lives: st.lives, words: st.words, streak: 0 })
        return
      }
    }

    // Find lowest target whose first letter matches ch
    let bestTarget = null
    for (const target of st.targets) {
      if (target.word[0] === ch && (!bestTarget || target.y > bestTarget.y)) {
        bestTarget = target
      }
    }

    if (bestTarget) {
      st.activeId = bestTarget.id
      st.typed = ch
      st.beams.push({ x: bestTarget.x, y: bestTarget.y, life: 0.14 })
    } else {
      st.streak = 0
      st.typoFlash = 0.2
      setHud({ score: st.score, lives: st.lives, words: st.words, streak: 0 })
    }
  }, [])

  const processBackspace = useCallback(() => {
    const st = stateRef.current
    if (st.activeId === null) return
    if (st.typed.length > 1) {
      st.typed = st.typed.slice(0, -1)
    } else {
      st.activeId = null
      st.typed = ''
    }
  }, [])

  // Keep desktop keyboard seamless even if canvas isn't directly focused
  useEffect(() => {
    if (!active || status !== 'playing') return undefined

    const onWindowKeyDown = (event) => {
      if (document.activeElement === inputRef.current) return
      if (event.ctrlKey || event.metaKey || event.altKey) return
      if (event.key === 'Backspace') {
        event.preventDefault()
        processBackspace()
      } else if (event.key.length === 1 && /^[a-zA-Z]$/.test(event.key)) {
        event.preventDefault()
        inputRef.current?.focus()
        processChar(event.key)
      }
    }

    window.addEventListener('keydown', onWindowKeyDown)
    return () => window.removeEventListener('keydown', onWindowKeyDown)
  }, [active, status, processChar, processBackspace])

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
      wavePhase += dt * 2.2

      const st = stateRef.current
      const w = canvas.width
      const h = canvas.height
      const isNight = document.documentElement.getAttribute('data-theme') === 'night'

      const bgGrad = ctx.createLinearGradient(0, 0, 0, h)
      if (isNight) {
        bgGrad.addColorStop(0, '#091124')
        bgGrad.addColorStop(0.8, '#142242')
        bgGrad.addColorStop(1, '#1e3a8a')
      } else {
        bgGrad.addColorStop(0, '#e0f2fe')
        bgGrad.addColorStop(0.8, '#f0f9ff')
        bgGrad.addColorStop(1, '#bae6fd')
      }
      ctx.fillStyle = bgGrad
      ctx.fillRect(0, 0, w, h)

      if (status === 'playing') {
        st.elapsed += dt
        if (st.typoFlash > 0) st.typoFlash = Math.max(0, st.typoFlash - dt)

        const difficulty = 1 + Math.min(1.7, st.elapsed / 38)
        st.spawnTimer -= dt
        if (st.spawnTimer <= 0 && st.targets.length < 7) {
          const usedStarts = new Set(st.targets.map((t) => t.word[0]))
          const word = pickWord(usedStarts)
          st.targets.push({
            id: st.nextId,
            word,
            x: 54 + Math.random() * (w - 108),
            y: -16,
            speed: (24 + Math.random() * 14) * difficulty,
          })
          st.nextId += 1
          st.spawnTimer = Math.max(0.85, 1.85 / difficulty)
        }

        const waterline = h - 30
        const nextTargets = []
        let lostLife = false

        for (const target of st.targets) {
          target.y += target.speed * dt
          if (target.y >= waterline) {
            st.lives -= 1
            st.streak = 0
            lostLife = true
            if (st.activeId === target.id) {
              st.activeId = null
              st.typed = ''
            }
            for (let s = 0; s < 8; s += 1) {
              const ang = Math.PI + (Math.PI * s) / 7
              st.sparks.push({
                x: target.x,
                y: waterline,
                vx: Math.cos(ang) * 50,
                vy: Math.sin(ang) * 45,
                color: '#ef4444',
                life: 0.4,
              })
            }
            continue
          }
          nextTargets.push(target)
        }
        st.targets = nextTargets

        if (lostLife) {
          if (st.lives <= 0) {
            setHud({ score: st.score, lives: 0, words: st.words, streak: 0 })
            if (st.score > 0) {
              onRecordScoreRef.current?.(st.score, `${st.words} words`)
            }
            setStatus('gameover')
          } else {
            setHud({ score: st.score, lives: st.lives, words: st.words, streak: 0 })
          }
        }
      }

      // Draw cannon laser beams
      const cannonX = w / 2
      const cannonY = h - 22
      const nextBeams = []
      for (const beam of st.beams) {
        beam.life -= dt
        if (beam.life > 0) {
          ctx.save()
          ctx.globalAlpha = beam.life / 0.14
          ctx.strokeStyle = '#f59e0b'
          ctx.lineWidth = 3
          ctx.beginPath()
          ctx.moveTo(cannonX, cannonY)
          ctx.lineTo(beam.x, beam.y)
          ctx.stroke()
          ctx.restore()
          nextBeams.push(beam)
        }
      }
      st.beams = nextBeams

      // Draw falling word targets
      for (const target of st.targets) {
        const isLocked = target.id === st.activeId
        const word = target.word
        ctx.font = '700 13px monospace'
        const textWidth = ctx.measureText(word).width
        const boxW = textWidth + 18
        const boxH = 24

        ctx.save()
        ctx.translate(target.x, target.y)

        ctx.fillStyle = isLocked
          ? st.typoFlash > 0
            ? '#991b1b'
            : '#0f172a'
          : isNight
            ? '#1e293b'
            : '#ffffff'
        ctx.strokeStyle = isLocked ? '#f59e0b' : isNight ? '#64748b' : '#94a3b8'
        ctx.lineWidth = isLocked ? 2 : 1.4
        ctx.beginPath()
        ctx.roundRect(-boxW / 2, -boxH / 2, boxW, boxH, 6)
        ctx.fill()
        ctx.stroke()

        const startX = -textWidth / 2
        ctx.textAlign = 'left'
        ctx.textBaseline = 'middle'

        if (isLocked && st.typed.length > 0) {
          const matched = word.slice(0, st.typed.length)
          const rest = word.slice(st.typed.length)
          ctx.fillStyle = '#34d399'
          ctx.fillText(matched, startX, 0.5)
          const matchedW = ctx.measureText(matched).width
          ctx.fillStyle = '#f8fafc'
          ctx.fillText(rest, startX + matchedW, 0.5)
        } else {
          ctx.fillStyle = isNight ? '#f1f5f9' : '#1e293b'
          ctx.fillText(word, startX, 0.5)
        }

        ctx.restore()
      }

      // Draw sparks
      const nextSparks = []
      for (const sp of st.sparks) {
        sp.life -= dt
        sp.x += sp.vx * dt
        sp.y += sp.vy * dt
        if (sp.life > 0) {
          ctx.save()
          ctx.globalAlpha = sp.life * 2.2
          ctx.fillStyle = sp.color
          ctx.beginPath()
          ctx.arc(sp.x, sp.y, 2.5, 0, Math.PI * 2)
          ctx.fill()
          ctx.restore()
          nextSparks.push(sp)
        }
      }
      st.sparks = nextSparks

      // Ocean bottom wave
      ctx.fillStyle = isNight ? 'rgba(56, 189, 248, 0.34)' : 'rgba(2, 132, 199, 0.38)'
      ctx.beginPath()
      ctx.moveTo(0, h - 18)
      for (let x = 0; x <= w; x += 20) {
        ctx.lineTo(x, h - 18 + Math.sin(x * 0.04 + wavePhase) * 3)
      }
      ctx.lineTo(w, h)
      ctx.lineTo(0, h)
      ctx.closePath()
      ctx.fill()

      // Cannon turret at center bottom
      ctx.save()
      ctx.translate(cannonX, cannonY)
      ctx.fillStyle = '#78350f'
      ctx.strokeStyle = '#1e293b'
      ctx.lineWidth = 2
      ctx.beginPath()
      ctx.arc(0, 4, 12, Math.PI, 0)
      ctx.fill()
      ctx.stroke()
      ctx.fillStyle = '#334155'
      ctx.fillRect(-4, -10, 8, 12)
      ctx.restore()

      rafId = requestAnimationFrame(renderFrame)
    }

    rafId = requestAnimationFrame(renderFrame)
    return () => cancelAnimationFrame(rafId)
  }, [active, status])

  return (
    <div className={styles.gamePane}>
      <div className={styles.hudRow}>
        <div className={styles.hudStat}>
          <span className={styles.hudLabel}>Score</span>
          <strong className={styles.hudValue}>{hud.score}</strong>
        </div>

        <div className={styles.hudStat}>
          <span className={styles.hudLabel}>Words</span>
          <strong className={styles.hudValue}>{hud.words}</strong>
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
            {Math.max(dbBestScore || 0, hud.score)}
          </strong>
        </div>
      </div>

      <div
        className={styles.canvasWrap}
        onClick={() => inputRef.current?.focus()}
        role="presentation"
      >
        <input
          ref={inputRef}
          type="text"
          autoCapitalize="off"
          autoComplete="off"
          autoCorrect="off"
          spellCheck={false}
          aria-label="Type falling words"
          className={styles.typingHiddenInput}
          value=""
          onKeyDown={(event) => {
            if (status !== 'playing') return
            if (event.key === 'Backspace') {
              event.preventDefault()
              processBackspace()
            }
          }}
          onChange={(event) => {
            if (status !== 'playing') return
            const chars = event.target.value
            for (const ch of chars) {
              processChar(ch)
            }
          }}
        />

        <canvas ref={canvasRef} width={400} height={280} className={styles.canvas} />

        {status !== 'playing' ? (
          <div className={styles.canvasOverlay}>
            <p className={styles.overlayTitle}>
              {status === 'gameover' ? `Cannon Over · ${hud.score} pts` : 'Word Cannon'}
            </p>
            <p className={styles.overlayHint}>
              {status === 'gameover'
                ? `Blasted ${hud.words} words! Type faster next voyage.`
                : 'Type falling words before they hit the ocean!'}
            </p>
            <button type="button" className={styles.playBtn} onClick={startGame}>
              <Play size={14} fill="currentColor" />
              <span>{status === 'gameover' ? 'Play Again' : 'Start Firing'}</span>
            </button>
          </div>
        ) : null}
      </div>

      <div className={styles.statusFooter}>
        <span className={styles.statusMsg}>
          <Crosshair size={12} style={{ display: 'inline', marginRight: 5 }} aria-hidden="true" />
          {status === 'playing'
            ? `Streak: ${hud.streak}× · Just type any visible word`
            : 'Click Start Firing and type directly on your keyboard'}
        </span>
      </div>
    </div>
  )
}

