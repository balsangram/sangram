import { useEffect, useRef, useState } from 'react'
import { Edit3, RotateCcw, Shuffle, Undo2 } from 'lucide-react'
import styles from './GameCard.module.css'

const BINGO_LETTERS = ['B', 'I', 'N', 'G', 'O']

const BINGO_LINES = [
  // Rows
  [0, 1, 2, 3, 4],
  [5, 6, 7, 8, 9],
  [10, 11, 12, 13, 14],
  [15, 16, 17, 18, 19],
  [20, 21, 22, 23, 24],
  // Columns
  [0, 5, 10, 15, 20],
  [1, 6, 11, 16, 21],
  [2, 7, 12, 17, 22],
  [3, 8, 13, 18, 23],
  [4, 9, 14, 19, 24],
  // Diagonals
  [0, 6, 12, 18, 24],
  [4, 8, 12, 16, 20],
]

function createShuffledBoard() {
  const nums = Array.from({ length: 25 }, (_, i) => i + 1)
  for (let i = nums.length - 1; i > 0; i -= 1) {
    const j = Math.floor(Math.random() * (i + 1))
    ;[nums[i], nums[j]] = [nums[j], nums[i]]
  }
  return nums
}

export default function BingoTracker({ onRecordScore }) {
  const [board, setBoard] = useState(() => createShuffledBoard())
  const [markedHistory, setMarkedHistory] = useState([])
  const [customFilling, setCustomFilling] = useState(false)
  const recordedWinRef = useRef(false)

  const markedSet = new Set(markedHistory)

  // Compute completed lines
  const completedLineCells = new Set()
  let completedLineCount = 0
  if (!customFilling) {
    for (const line of BINGO_LINES) {
      if (line.every((idx) => markedSet.has(board[idx]))) {
        completedLineCount += 1
        for (const idx of line) completedLineCells.add(idx)
      }
    }
  }

  const nextFillNumber = customFilling
    ? (() => {
        const used = new Set(board.filter(Boolean))
        for (let n = 1; n <= 25; n += 1) {
          if (!used.has(n)) return n
        }
        return null
      })()
    : null

  const shuffleNewSheet = () => {
    recordedWinRef.current = false
    setBoard(createShuffledBoard())
    setMarkedHistory([])
    setCustomFilling(false)
  }

  const startCustomSheet = () => {
    recordedWinRef.current = false
    setBoard(Array(25).fill(null))
    setMarkedHistory([])
    setCustomFilling(true)
  }

  const autoFillRemaining = () => {
    const used = new Set(board.filter(Boolean))
    const remaining = []
    for (let n = 1; n <= 25; n += 1) {
      if (!used.has(n)) remaining.push(n)
    }
    for (let i = remaining.length - 1; i > 0; i -= 1) {
      const j = Math.floor(Math.random() * (i + 1))
      ;[remaining[i], remaining[j]] = [remaining[j], remaining[i]]
    }
    let ptr = 0
    setBoard((prev) =>
      prev.map((val) => {
        if (val) return val
        const pick = remaining[ptr]
        ptr += 1
        return pick
      })
    )
    setCustomFilling(false)
  }

  const handleCellClick = (idx) => {
    if (customFilling) {
      if (board[idx]) return
      if (!nextFillNumber) {
        setCustomFilling(false)
        return
      }
      const nextBoard = [...board]
      nextBoard[idx] = nextFillNumber
      setBoard(nextBoard)
      if (nextFillNumber === 25) {
        setCustomFilling(false)
      }
      return
    }

    const value = board[idx]
    if (!value) return
    setMarkedHistory((prev) =>
      prev.includes(value) ? prev.filter((item) => item !== value) : [...prev, value]
    )
  }

  const handleUndo = () => {
    if (customFilling) {
      let maxVal = 0
      let maxIdx = -1
      board.forEach((val, idx) => {
        if (val && val > maxVal) {
          maxVal = val
          maxIdx = idx
        }
      })
      if (maxIdx >= 0) {
        const nextBoard = [...board]
        nextBoard[maxIdx] = null
        setBoard(nextBoard)
      }
      return
    }
    setMarkedHistory((prev) => prev.slice(0, -1))
  }

  const activeLetters = Math.min(5, completedLineCount)
  const lastCalled = markedHistory[markedHistory.length - 1]
  const hasWon = activeLetters >= 5

  useEffect(() => {
    if (hasWon && !recordedWinRef.current) {
      recordedWinRef.current = true
      onRecordScore?.(markedHistory.length, `${markedHistory.length} calls · 5 lines`)
    }
  }, [hasWon, markedHistory.length, onRecordScore])

  return (
    <div className={styles.gamePane}>
      <div className={styles.bingoBanner} aria-label={`BINGO progress: ${activeLetters} of 5 lines`}>
        {BINGO_LETTERS.map((letter, idx) => (
          <span
            key={letter}
            className={`${styles.bingoLetter} ${idx < activeLetters ? styles.bingoLetterLit : ''}`}
          >
            {letter}
          </span>
        ))}
      </div>

      <div className={styles.subBar}>
        <div className={styles.subToggleGroup}>
          <button
            type="button"
            className={styles.subToggleBtn}
            title="Generate random 1-25 sheet"
            onClick={shuffleNewSheet}
          >
            <Shuffle size={12} />
            <span>Shuffle Sheet</span>
          </button>
          <button
            type="button"
            className={`${styles.subToggleBtn} ${customFilling ? styles.subToggleActive : ''}`}
            title="Tap cells to write your own 1-25 numbers"
            onClick={customFilling ? autoFillRemaining : startCustomSheet}
          >
            <Edit3 size={12} />
            <span>{customFilling ? 'Auto-Fill Rest' : 'Custom Fill'}</span>
          </button>
        </div>

        <div className={styles.subToggleGroup}>
          <button
            type="button"
            className={styles.miniResetBtn}
            aria-label="Undo last mark"
            title="Undo last"
            disabled={customFilling ? !board.some(Boolean) : markedHistory.length === 0}
            onClick={handleUndo}
          >
            <Undo2 size={13} />
          </button>
          <button
            type="button"
            className={styles.miniResetBtn}
            aria-label="Clear marks"
            title="Clear marks (keep numbers)"
            disabled={markedHistory.length === 0 || customFilling}
            onClick={() => {
              recordedWinRef.current = false
              setMarkedHistory([])
            }}
          >
            <RotateCcw size={13} />
          </button>
        </div>
      </div>

      <div className={styles.bingoGrid}>
        {board.map((num, idx) => {
          const isMarked = !customFilling && num && markedSet.has(num)
          const isLineCell = !customFilling && completedLineCells.has(idx)
          return (
            <button
              key={idx}
              type="button"
              className={`${styles.bingoCell} ${isMarked ? styles.bingoCellMarked : ''} ${isLineCell ? styles.bingoCellLine : ''} ${customFilling && !num ? styles.bingoCellEmpty : ''}`}
              aria-label={
                customFilling
                  ? num
                    ? `Number ${num}`
                    : `Tap to place ${nextFillNumber}`
                  : `Number ${num}${isMarked ? ', crossed off' : ''}`
              }
              onClick={() => handleCellClick(idx)}
            >
              <span>{num || '·'}</span>
            </button>
          )
        })}
      </div>

      <div className={styles.statusFooter}>
        <span className={styles.statusMsg}>
          {customFilling
            ? `Tap any empty cell to place #${nextFillNumber}`
            : hasWon
              ? 'BINGO! 5 Lines Completed!'
              : `Lines: ${completedLineCount}/5 · Marked: ${markedHistory.length}/25${lastCalled ? ` · Last: #${lastCalled}` : ''}`}
        </span>
        {hasWon ? (
          <button type="button" className={styles.playAgainLink} onClick={shuffleNewSheet}>
            New Game
          </button>
        ) : null}
      </div>
    </div>
  )
}

