import { useEffect, useState } from 'react'
import { Bot, RotateCcw, Users } from 'lucide-react'
import styles from './GameCard.module.css'

const WIN_LINES = [
  [0, 1, 2],
  [3, 4, 5],
  [6, 7, 8],
  [0, 3, 6],
  [1, 4, 7],
  [2, 5, 8],
  [0, 4, 8],
  [2, 4, 6],
]

function getWinner(board) {
  for (const [a, b, c] of WIN_LINES) {
    if (board[a] && board[a] === board[b] && board[a] === board[c]) {
      return { winner: board[a], line: [a, b, c] }
    }
  }
  return null
}

function buildPrimeBoard(xQueue, oQueue) {
  const board = Array(9).fill(null)
  for (const idx of xQueue) board[idx] = 'X'
  for (const idx of oQueue) board[idx] = 'O'
  return board
}

function classicMinimax(board, isMaximizing) {
  const res = getWinner(board)
  if (res) return res.winner === 'O' ? 10 : -10
  if (board.every(Boolean)) return 0

  if (isMaximizing) {
    let best = -Infinity
    for (let i = 0; i < 9; i += 1) {
      if (!board[i]) {
        board[i] = 'O'
        best = Math.max(best, classicMinimax(board, false))
        board[i] = null
      }
    }
    return best
  }

  let best = Infinity
  for (let i = 0; i < 9; i += 1) {
    if (!board[i]) {
      board[i] = 'X'
      best = Math.min(best, classicMinimax(board, true))
      board[i] = null
    }
  }
  return best
}

function pickClassicCpuMove(board) {
  let bestScore = -Infinity
  let bestMove = -1
  for (let i = 0; i < 9; i += 1) {
    if (!board[i]) {
      board[i] = 'O'
      const score = classicMinimax(board, false)
      board[i] = null
      if (score > bestScore) {
        bestScore = score
        bestMove = i
      }
    }
  }
  return bestMove
}

function pickPrimeCpuMove(xQueue, oQueue) {
  const currentBoard = buildPrimeBoard(xQueue, oQueue)
  const emptyCells = []
  for (let i = 0; i < 9; i += 1) {
    if (!currentBoard[i]) emptyCells.push(i)
  }
  if (emptyCells.length === 0) return -1

  // 1. Immediate win for O
  for (const cell of emptyCells) {
    const nextO = [...(oQueue.length >= 3 ? oQueue.slice(1) : oQueue), cell]
    const nextBoard = buildPrimeBoard(xQueue, nextO)
    if (getWinner(nextBoard)?.winner === 'O') return cell
  }

  // 2. Filter moves that do NOT hand X an immediate win on next turn
  const nextXBase = xQueue.length >= 3 ? xQueue.slice(1) : xQueue
  const safeMoves = emptyCells.filter((cell) => {
    const nextO = [...(oQueue.length >= 3 ? oQueue.slice(1) : oQueue), cell]
    const boardAfterO = buildPrimeBoard(xQueue, nextO)
    for (let xCell = 0; xCell < 9; xCell += 1) {
      if (!boardAfterO[xCell]) {
        const boardAfterX = buildPrimeBoard([...nextXBase, xCell], nextO)
        if (getWinner(boardAfterX)?.winner === 'X') return false
      }
    }
    return true
  })

  const candidates = safeMoves.length > 0 ? safeMoves : emptyCells
  if (candidates.includes(4)) return 4
  const corners = candidates.filter((c) => c === 0 || c === 2 || c === 6 || c === 8)
  if (corners.length > 0) return corners[Math.floor(Math.random() * corners.length)]
  return candidates[Math.floor(Math.random() * candidates.length)]
}

export default function TicTacToeGames({ prime = false, onRecordScore }) {
  const [vsCpu, setVsCpu] = useState(true)
  const [turn, setTurn] = useState('X')
  const [classicBoard, setClassicBoard] = useState(() => Array(9).fill(null))
  const [xQueue, setXQueue] = useState([])
  const [oQueue, setOQueue] = useState([])
  const [scores, setScores] = useState({ X: 0, O: 0, draw: 0 })

  const board = prime ? buildPrimeBoard(xQueue, oQueue) : classicBoard
  const winInfo = getWinner(board)
  const isDraw = !prime && !winInfo && board.every(Boolean)
  const roundOver = Boolean(winInfo || isDraw)

  const fadingIndex =
    prime && !roundOver
      ? turn === 'X' && xQueue.length >= 3
        ? xQueue[0]
        : turn === 'O' && oQueue.length >= 3
          ? oQueue[0]
          : -1
      : -1

  const resetRound = () => {
    setClassicBoard(Array(9).fill(null))
    setXQueue([])
    setOQueue([])
    setTurn('X')
  }

  const placeMark = (index, player) => {
    if (prime) {
      const nextX =
        player === 'X'
          ? [...(xQueue.length >= 3 ? xQueue.slice(1) : xQueue), index]
          : xQueue
      const nextO =
        player === 'O'
          ? [...(oQueue.length >= 3 ? oQueue.slice(1) : oQueue), index]
          : oQueue
      setXQueue(nextX)
      setOQueue(nextO)

      const result = getWinner(buildPrimeBoard(nextX, nextO))
      if (result) {
        setScores((prev) => ({ ...prev, [result.winner]: prev[result.winner] + 1 }))
        if (result.winner === 'X' || !vsCpu) {
          onRecordScore?.(1, vsCpu ? 'Win vs CPU' : `${result.winner} win`)
        }
      } else {
        setTurn(player === 'X' ? 'O' : 'X')
      }
      return
    }

    const nextBoard = [...classicBoard]
    nextBoard[index] = player
    setClassicBoard(nextBoard)

    const result = getWinner(nextBoard)
    if (result) {
      setScores((prev) => ({ ...prev, [result.winner]: prev[result.winner] + 1 }))
      if (result.winner === 'X' || !vsCpu) {
        onRecordScore?.(1, vsCpu ? 'Win vs CPU' : `${result.winner} win`)
      }
    } else if (nextBoard.every(Boolean)) {
      setScores((prev) => ({ ...prev, draw: prev.draw + 1 }))
    } else {
      setTurn(player === 'X' ? 'O' : 'X')
    }
  }

  useEffect(() => {
    if (!vsCpu || turn !== 'O' || roundOver) return undefined

    const timer = setTimeout(() => {
      const move = prime ? pickPrimeCpuMove(xQueue, oQueue) : pickClassicCpuMove([...classicBoard])
      if (move >= 0) {
        if (prime) {
          const nextO = [...(oQueue.length >= 3 ? oQueue.slice(1) : oQueue), move]
          setOQueue(nextO)
          const result = getWinner(buildPrimeBoard(xQueue, nextO))
          if (result) {
            setScores((prev) => ({ ...prev, [result.winner]: prev[result.winner] + 1 }))
          } else {
            setTurn('X')
          }
        } else {
          const nextBoard = [...classicBoard]
          nextBoard[move] = 'O'
          setClassicBoard(nextBoard)
          const result = getWinner(nextBoard)
          if (result) {
            setScores((prev) => ({ ...prev, [result.winner]: prev[result.winner] + 1 }))
          } else if (nextBoard.every(Boolean)) {
            setScores((prev) => ({ ...prev, draw: prev.draw + 1 }))
          } else {
            setTurn('X')
          }
        }
      }
    }, 340)

    return () => clearTimeout(timer)
  }, [vsCpu, turn, roundOver, prime, xQueue, oQueue, classicBoard])

  const handleCellClick = (index) => {
    if (roundOver || board[index]) return
    if (vsCpu && turn === 'O') return
    placeMark(index, turn)
  }

  const statusText = winInfo
    ? `${winInfo.winner} Wins!`
    : isDraw
      ? 'Draw Round'
      : vsCpu && turn === 'O'
        ? 'CPU Thinking...'
        : `${turn}'s Turn`

  return (
    <div className={styles.gamePane}>
      <div className={styles.subBar}>
        <div className={styles.subToggleGroup}>
          <button
            type="button"
            className={`${styles.subToggleBtn} ${vsCpu ? styles.subToggleActive : ''}`}
            onClick={() => {
              setVsCpu(true)
              resetRound()
            }}
          >
            <Bot size={13} />
            <span>vs CPU</span>
          </button>
          <button
            type="button"
            className={`${styles.subToggleBtn} ${!vsCpu ? styles.subToggleActive : ''}`}
            onClick={() => {
              setVsCpu(false)
              resetRound()
            }}
          >
            <Users size={13} />
            <span>2 Players</span>
          </button>
        </div>

        <button
          type="button"
          className={styles.miniResetBtn}
          aria-label="New round"
          title="New round"
          onClick={resetRound}
        >
          <RotateCcw size={13} />
        </button>
      </div>

      <div className={styles.hudRow}>
        <div className={styles.hudStat}>
          <span className={styles.hudLabel}>X</span>
          <strong className={styles.hudValue}>{scores.X}</strong>
        </div>
        {!prime ? (
          <div className={styles.hudStat}>
            <span className={styles.hudLabel}>Draw</span>
            <strong className={styles.hudValue}>{scores.draw}</strong>
          </div>
        ) : (
          <span className={styles.primeBadge}>Max 3 Marks · Oldest Fades</span>
        )}
        <div className={styles.hudStat}>
          <span className={styles.hudLabel}>{vsCpu ? 'CPU (O)' : 'O'}</span>
          <strong className={styles.hudValue}>{scores.O}</strong>
        </div>
      </div>

      <div className={styles.tttGrid}>
        {board.map((cell, idx) => {
          const isWinCell = winInfo?.line.includes(idx)
          const isFading = fadingIndex === idx
          return (
            <button
              key={idx}
              type="button"
              className={`${styles.tttCell} ${cell === 'X' ? styles.tttX : cell === 'O' ? styles.tttO : ''} ${isWinCell ? styles.tttWin : ''} ${isFading ? styles.tttFading : ''}`}
              aria-label={`Cell ${idx + 1}: ${cell || 'empty'}${isFading ? ', disappears next' : ''}`}
              onClick={() => handleCellClick(idx)}
            >
              {cell}
            </button>
          )
        })}
      </div>

      <div className={styles.statusFooter}>
        <span className={styles.statusMsg}>{statusText}</span>
        {roundOver ? (
          <button type="button" className={styles.playAgainLink} onClick={resetRound}>
            Next Round
          </button>
        ) : null}
      </div>
    </div>
  )
}

