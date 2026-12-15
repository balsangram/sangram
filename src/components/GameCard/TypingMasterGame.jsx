import { useEffect, useRef, useState } from 'react'
import { Keyboard, RotateCcw, Trophy } from 'lucide-react'
import styles from './GameCard.module.css'

const TIME_OPTIONS = [15, 30, 60]

const PASSAGES = [
  'Building scalable backends with clean architecture, modern APIs, and fast databases keeps every product reliable under heavy load.',
  'JavaScript closures, async promises, and clean React hooks make complex user interfaces effortless to maintain and joyful to use.',
  'Sailing across the Grand Line requires a sharp navigator, a steady Log Pose, and a crew ready for sudden storms on open water.',
  'Good engineers measure latency before optimizing, cache hot queries in Redis, and keep indexes lean on PostgreSQL tables.',
  'Consistent daily practice turns slow typing into smooth muscle memory where ideas flow straight from mind to screen.',
]

function buildPromptText() {
  const pool = [...PASSAGES]
  for (let i = pool.length - 1; i > 0; i -= 1) {
    const j = Math.floor(Math.random() * (i + 1))
    ;[pool[i], pool[j]] = [pool[j], pool[i]]
  }
  return pool.slice(0, 3).join(' ')
}

export default function TypingMasterGame({ dbBestWpm = 0, onRecordScore }) {
  const [duration, setDuration] = useState(30)
  const [prompt, setPrompt] = useState(() => buildPromptText())
  const [typed, setTyped] = useState('')
  const [status, setStatus] = useState('idle') // 'idle' | 'running' | 'done'
  const [timeLeft, setTimeLeft] = useState(30)
  const [totalKeystrokes, setTotalKeystrokes] = useState(0)
  const [errorCount, setErrorCount] = useState(0)

  const inputRef = useRef(null)
  const startTimeRef = useRef(null)
  const recordedRef = useRef(false)
  const onRecordScoreRef = useRef(onRecordScore)

  useEffect(() => {
    onRecordScoreRef.current = onRecordScore
  }, [onRecordScore])

  const resetTest = (nextDuration = duration) => {
    recordedRef.current = false
    startTimeRef.current = null
    setPrompt(buildPromptText())
    setTyped('')
    setStatus('idle')
    setTimeLeft(nextDuration)
    setTotalKeystrokes(0)
    setErrorCount(0)
    setTimeout(() => inputRef.current?.focus(), 20)
  }

  // Countdown tick while running
  useEffect(() => {
    if (status !== 'running') return undefined

    const interval = setInterval(() => {
      const elapsedSec = (Date.now() - (startTimeRef.current || Date.now())) / 1000
      const remaining = Math.max(0, Math.ceil(duration - elapsedSec))
      setTimeLeft(remaining)
      if (remaining <= 0) {
        setStatus('done')
      }
    }, 150)

    return () => clearInterval(interval)
  }, [status, duration])

  // Compute live metrics
  let correctChars = 0
  for (let i = 0; i < typed.length; i += 1) {
    if (typed[i] === prompt[i]) correctChars += 1
  }

  const elapsedSeconds =
    status === 'idle'
      ? 0
      : status === 'done'
        ? Math.max(1, duration - timeLeft || duration)
        : Math.max(1, duration - timeLeft)

  const liveWpm =
    elapsedSeconds > 0 && correctChars > 0
      ? Math.round((correctChars / 5) / (elapsedSeconds / 60))
      : 0

  const accuracy =
    totalKeystrokes > 0
      ? Math.max(0, Math.min(100, Math.round(((totalKeystrokes - errorCount) / totalKeystrokes) * 100)))
      : 100

  // Record finished WPM to SQLite once
  useEffect(() => {
    if (status === 'done' && !recordedRef.current && liveWpm > 0) {
      recordedRef.current = true
      onRecordScoreRef.current?.(liveWpm, `${accuracy}% acc · ${duration}s`)
    }
  }, [status, liveWpm, accuracy, duration])

  const handleInputChange = (event) => {
    if (status === 'done') return
    const nextValue = event.target.value

    if (status === 'idle' && nextValue.length > 0) {
      startTimeRef.current = Date.now()
      setStatus('running')
    }

    if (nextValue.length > typed.length) {
      const addedStart = typed.length
      const addedLen = nextValue.length - typed.length
      let newErrors = 0
      for (let idx = addedStart; idx < nextValue.length; idx += 1) {
        if (nextValue[idx] !== prompt[idx]) newErrors += 1
      }
      setTotalKeystrokes((prev) => prev + addedLen)
      if (newErrors > 0) setErrorCount((prev) => prev + newErrors)
    }

    const clamped = nextValue.slice(0, prompt.length)
    setTyped(clamped)

    if (clamped.length >= prompt.length) {
      const elapsedSec = Math.max(1, Math.round((Date.now() - (startTimeRef.current || Date.now())) / 1000))
      setTimeLeft(Math.max(0, duration - elapsedSec))
      setStatus('done')
    }
  }

  return (
    <div className={styles.gamePane}>
      <div className={styles.subBar}>
        <div className={styles.subToggleGroup}>
          {TIME_OPTIONS.map((sec) => (
            <button
              key={sec}
              type="button"
              className={`${styles.subToggleBtn} ${duration === sec ? styles.subToggleActive : ''}`}
              onClick={() => {
                setDuration(sec)
                resetTest(sec)
              }}
            >
              <span>{sec}s</span>
            </button>
          ))}
        </div>

        <button
          type="button"
          className={styles.miniResetBtn}
          aria-label="New typing passage"
          title="Restart test"
          onClick={() => resetTest(duration)}
        >
          <RotateCcw size={13} />
        </button>
      </div>

      <div className={styles.hudRow}>
        <div className={styles.hudStat}>
          <span className={styles.hudLabel}>WPM</span>
          <strong className={styles.hudValue}>{liveWpm}</strong>
        </div>
        <div className={styles.hudStat}>
          <span className={styles.hudLabel}>Acc</span>
          <strong className={styles.hudValue}>{accuracy}%</strong>
        </div>
        <div className={styles.hudStat}>
          <span className={styles.hudLabel}>Time</span>
          <strong className={styles.hudValue}>{timeLeft}s</strong>
        </div>
        <div className={styles.hudStat}>
          <span className={styles.hudLabel}>Best</span>
          <strong className={styles.hudValue}>
            <Trophy size={12} className={styles.trophyIcon} aria-hidden="true" />
            {Math.max(dbBestWpm || 0, status === 'done' ? liveWpm : 0)}
          </strong>
        </div>
      </div>

      <div
        className={styles.typingBox}
        onClick={() => inputRef.current?.focus()}
        role="presentation"
      >
        <input
          ref={inputRef}
          type="text"
          autoFocus
          autoCapitalize="off"
          autoComplete="off"
          autoCorrect="off"
          spellCheck={false}
          aria-label="Type the shown passage"
          className={styles.typingHiddenInput}
          value={typed}
          onChange={handleInputChange}
        />

        <p className={styles.typingPassage} aria-live="off">
          {prompt.split('').map((char, idx) => {
            let stateClass = styles.typingPending
            if (idx < typed.length) {
              stateClass = typed[idx] === char ? styles.typingCorrect : styles.typingWrong
            } else if (idx === typed.length && status !== 'done') {
              stateClass = styles.typingCurrent
            }
            return (
              <span key={idx} className={`${styles.typingChar} ${stateClass}`}>
                {char}
              </span>
            )
          })}
        </p>

        {status === 'idle' ? (
          <p className={styles.typingStartHint}>
            <Keyboard size={13} aria-hidden="true" />
            <span>Start typing anywhere to begin the {duration}s speed test</span>
          </p>
        ) : null}
      </div>

      {status === 'done' ? (
        <div className={styles.typingResultCard}>
          <div>
            <span className={styles.hudLabel}>Final Speed</span>
            <p className={styles.typingFinalWpm}>
              {liveWpm} WPM · <span className={styles.typingFinalAcc}>{accuracy}% accuracy</span>
            </p>
          </div>
          <button type="button" className={styles.playAgainLink} onClick={() => resetTest(duration)}>
            Try Again
          </button>
        </div>
      ) : (
        <div className={styles.statusFooter}>
          <span className={styles.statusMsg}>
            Typed: {typed.length}/{prompt.length} chars · Errors: {errorCount}
          </span>
        </div>
      )}
    </div>
  )
}

