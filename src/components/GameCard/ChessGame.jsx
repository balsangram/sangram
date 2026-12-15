import { useEffect, useRef, useState } from 'react'
import { Bot, RotateCcw, Undo2, Users } from 'lucide-react'
import styles from './GameCard.module.css'

const UNICODE_PIECES = {
  wp: '♙',
  wn: '♘',
  wb: '♗',
  wr: '♖',
  wq: '♕',
  wk: '♔',
  bp: '♟',
  bn: '♞',
  bb: '♝',
  br: '♜',
  bq: '♛',
  bk: '♚',
}

const PIECE_VALUES = { p: 100, n: 320, b: 330, r: 500, q: 900, k: 20000 }

function createInitialState() {
  const backRank = ['r', 'n', 'b', 'q', 'k', 'b', 'n', 'r']
  const board = Array.from({ length: 8 }, () => Array(8).fill(null))
  for (let c = 0; c < 8; c += 1) {
    board[0][c] = { c: 'b', t: backRank[c] }
    board[1][c] = { c: 'b', t: 'p' }
    board[6][c] = { c: 'w', t: 'p' }
    board[7][c] = { c: 'w', t: backRank[c] }
  }
  return {
    board,
    turn: 'w',
    castling: { wK: true, wQ: true, bK: true, bQ: true },
    enPassant: null,
    capturedW: [],
    capturedB: [],
    lastMove: null,
  }
}

function cloneBoard(board) {
  return board.map((row) => row.map((cell) => (cell ? { ...cell } : null)))
}

function inside(r, c) {
  return r >= 0 && r < 8 && c >= 0 && c < 8
}

function isSquareAttacked(board, r, c, byColor) {
  const pawnDir = byColor === 'w' ? 1 : -1
  for (const dc of [-1, 1]) {
    const pr = r + pawnDir
    const pc = c + dc
    if (inside(pr, pc)) {
      const p = board[pr][pc]
      if (p && p.c === byColor && p.t === 'p') return true
    }
  }

  const knightOffsets = [
    [-2, -1],
    [-2, 1],
    [-1, -2],
    [-1, 2],
    [1, -2],
    [1, 2],
    [2, -1],
    [2, 1],
  ]
  for (const [dr, dc] of knightOffsets) {
    const nr = r + dr
    const nc = c + dc
    if (inside(nr, nc)) {
      const p = board[nr][nc]
      if (p && p.c === byColor && p.t === 'n') return true
    }
  }

  for (let dr = -1; dr <= 1; dr += 1) {
    for (let dc = -1; dc <= 1; dc += 1) {
      if (dr === 0 && dc === 0) continue
      const nr = r + dr
      const nc = c + dc
      if (inside(nr, nc)) {
        const p = board[nr][nc]
        if (p && p.c === byColor && p.t === 'k') return true
      }
    }
  }

  const diagDirs = [
    [-1, -1],
    [-1, 1],
    [1, -1],
    [1, 1],
  ]
  for (const [dr, dc] of diagDirs) {
    let nr = r + dr
    let nc = c + dc
    while (inside(nr, nc)) {
      const p = board[nr][nc]
      if (p) {
        if (p.c === byColor && (p.t === 'b' || p.t === 'q')) return true
        break
      }
      nr += dr
      nc += dc
    }
  }

  const orthoDirs = [
    [-1, 0],
    [1, 0],
    [0, -1],
    [0, 1],
  ]
  for (const [dr, dc] of orthoDirs) {
    let nr = r + dr
    let nc = c + dc
    while (inside(nr, nc)) {
      const p = board[nr][nc]
      if (p) {
        if (p.c === byColor && (p.t === 'r' || p.t === 'q')) return true
        break
      }
      nr += dr
      nc += dc
    }
  }

  return false
}

function findKing(board, color) {
  for (let r = 0; r < 8; r += 1) {
    for (let c = 0; c < 8; c += 1) {
      const p = board[r][c]
      if (p && p.c === color && p.t === 'k') return [r, c]
    }
  }
  return null
}

function isInCheck(board, color) {
  const king = findKing(board, color)
  if (!king) return false
  return isSquareAttacked(board, king[0], king[1], color === 'w' ? 'b' : 'w')
}

function pseudoMovesForSquare(state, r, c) {
  const { board, castling, enPassant } = state
  const piece = board[r][c]
  if (!piece) return []
  const moves = []
  const enemy = piece.c === 'w' ? 'b' : 'w'

  if (piece.t === 'p') {
    const dir = piece.c === 'w' ? -1 : 1
    const startRow = piece.c === 'w' ? 6 : 1
    const nr = r + dir
    if (inside(nr, c) && !board[nr][c]) {
      moves.push({ from: [r, c], to: [nr, c] })
      const nr2 = r + dir * 2
      if (r === startRow && !board[nr2][c]) {
        moves.push({ from: [r, c], to: [nr2, c], doublePush: true })
      }
    }
    for (const dc of [-1, 1]) {
      const nc = c + dc
      if (!inside(nr, nc)) continue
      if (board[nr][nc] && board[nr][nc].c === enemy) {
        moves.push({ from: [r, c], to: [nr, nc] })
      } else if (enPassant && enPassant[0] === nr && enPassant[1] === nc) {
        moves.push({ from: [r, c], to: [nr, nc], enPassant: true })
      }
    }
    return moves
  }

  if (piece.t === 'n') {
    const offsets = [
      [-2, -1],
      [-2, 1],
      [-1, -2],
      [-1, 2],
      [1, -2],
      [1, 2],
      [2, -1],
      [2, 1],
    ]
    for (const [dr, dc] of offsets) {
      const nr = r + dr
      const nc = c + dc
      if (inside(nr, nc) && board[nr][nc]?.c !== piece.c) {
        moves.push({ from: [r, c], to: [nr, nc] })
      }
    }
    return moves
  }

  if (piece.t === 'k') {
    for (let dr = -1; dr <= 1; dr += 1) {
      for (let dc = -1; dc <= 1; dc += 1) {
        if (dr === 0 && dc === 0) continue
        const nr = r + dr
        const nc = c + dc
        if (inside(nr, nc) && board[nr][nc]?.c !== piece.c) {
          moves.push({ from: [r, c], to: [nr, nc] })
        }
      }
    }
    const homeRow = piece.c === 'w' ? 7 : 0
    if (r === homeRow && c === 4 && !isSquareAttacked(board, homeRow, 4, enemy)) {
      const canK = piece.c === 'w' ? castling.wK : castling.bK
      const canQ = piece.c === 'w' ? castling.wQ : castling.bQ
      if (
        canK &&
        !board[homeRow][5] &&
        !board[homeRow][6] &&
        board[homeRow][7]?.t === 'r' &&
        board[homeRow][7]?.c === piece.c &&
        !isSquareAttacked(board, homeRow, 5, enemy) &&
        !isSquareAttacked(board, homeRow, 6, enemy)
      ) {
        moves.push({ from: [r, c], to: [homeRow, 6], castle: 'K' })
      }
      if (
        canQ &&
        !board[homeRow][3] &&
        !board[homeRow][2] &&
        !board[homeRow][1] &&
        board[homeRow][0]?.t === 'r' &&
        board[homeRow][0]?.c === piece.c &&
        !isSquareAttacked(board, homeRow, 3, enemy) &&
        !isSquareAttacked(board, homeRow, 2, enemy)
      ) {
        moves.push({ from: [r, c], to: [homeRow, 2], castle: 'Q' })
      }
    }
    return moves
  }

  const dirs = []
  if (piece.t === 'b' || piece.t === 'q') {
    dirs.push([-1, -1], [-1, 1], [1, -1], [1, 1])
  }
  if (piece.t === 'r' || piece.t === 'q') {
    dirs.push([-1, 0], [1, 0], [0, -1], [0, 1])
  }
  for (const [dr, dc] of dirs) {
    let nr = r + dr
    let nc = c + dc
    while (inside(nr, nc)) {
      const target = board[nr][nc]
      if (!target) {
        moves.push({ from: [r, c], to: [nr, nc] })
      } else {
        if (target.c === enemy) moves.push({ from: [r, c], to: [nr, nc] })
        break
      }
      nr += dr
      nc += dc
    }
  }
  return moves
}

function applyChessMove(state, move) {
  const board = cloneBoard(state.board)
  const [fr, fc] = move.from
  const [tr, tc] = move.to
  const moving = board[fr][fc]
  const castling = { ...state.castling }
  const capturedW = [...state.capturedW]
  const capturedB = [...state.capturedB]

  let captured = board[tr][tc]
  if (move.enPassant) {
    captured = board[fr][tc]
    board[fr][tc] = null
  }
  if (captured) {
    if (captured.c === 'w') capturedW.push(captured)
    else capturedB.push(captured)
  }

  board[tr][tc] = moving
  board[fr][fc] = null

  if (moving.t === 'p' && (tr === 0 || tr === 7)) {
    board[tr][tc] = { c: moving.c, t: 'q' }
  }

  if (move.castle === 'K') {
    board[tr][5] = board[tr][7]
    board[tr][7] = null
  } else if (move.castle === 'Q') {
    board[tr][3] = board[tr][0]
    board[tr][0] = null
  }

  if (moving.t === 'k') {
    if (moving.c === 'w') {
      castling.wK = false
      castling.wQ = false
    } else {
      castling.bK = false
      castling.bQ = false
    }
  }
  if (fr === 7 && fc === 0) castling.wQ = false
  if (fr === 7 && fc === 7) castling.wK = false
  if (fr === 0 && fc === 0) castling.bQ = false
  if (fr === 0 && fc === 7) castling.bK = false
  if (tr === 7 && tc === 0) castling.wQ = false
  if (tr === 7 && tc === 7) castling.wK = false
  if (tr === 0 && tc === 0) castling.bQ = false
  if (tr === 0 && tc === 7) castling.bK = false

  return {
    board,
    turn: state.turn === 'w' ? 'b' : 'w',
    castling,
    enPassant: move.doublePush ? [(fr + tr) / 2, fc] : null,
    capturedW,
    capturedB,
    lastMove: { from: [fr, fc], to: [tr, tc] },
  }
}

function getAllLegalMoves(state, color) {
  const legal = []
  for (let r = 0; r < 8; r += 1) {
    for (let c = 0; c < 8; c += 1) {
      if (state.board[r][c]?.c !== color) continue
      const candidates = pseudoMovesForSquare(state, r, c)
      for (const move of candidates) {
        const next = applyChessMove(state, move)
        if (!isInCheck(next.board, color)) legal.push(move)
      }
    }
  }
  return legal
}

function evaluateBoard(board) {
  let score = 0
  for (let r = 0; r < 8; r += 1) {
    for (let c = 0; c < 8; c += 1) {
      const p = board[r][c]
      if (!p) continue
      const centerBonus = (3.5 - Math.abs(3.5 - r)) * 4 + (3.5 - Math.abs(3.5 - c)) * 4
      const val = PIECE_VALUES[p.t] + centerBonus
      score += p.c === 'b' ? val : -val
    }
  }
  return score
}

function pickCpuChessMove(state) {
  const blackMoves = getAllLegalMoves(state, 'b')
  if (blackMoves.length === 0) return null

  let bestScore = -Infinity
  let bestMoves = []

  for (const move of blackMoves) {
    const afterBlack = applyChessMove(state, move)
    const whiteReplies = getAllLegalMoves(afterBlack, 'w')

    let replyWorst = Infinity
    if (whiteReplies.length === 0) {
      replyWorst = isInCheck(afterBlack.board, 'w') ? 100000 : 0
    } else {
      for (const reply of whiteReplies) {
        const afterWhite = applyChessMove(afterBlack, reply)
        const val = evaluateBoard(afterWhite.board)
        if (val < replyWorst) replyWorst = val
      }
    }

    if (replyWorst > bestScore) {
      bestScore = replyWorst
      bestMoves = [move]
    } else if (replyWorst === bestScore) {
      bestMoves.push(move)
    }
  }

  return bestMoves[Math.floor(Math.random() * bestMoves.length)]
}

export default function ChessGame({ onRecordScore }) {
  const [vsCpu, setVsCpu] = useState(true)
  const [history, setHistory] = useState(() => [createInitialState()])
  const [selected, setSelected] = useState(null)
  const recordedRef = useRef(false)

  const current = history[history.length - 1]
  const legalMoves = getAllLegalMoves(current, current.turn)
  const inCheck = isInCheck(current.board, current.turn)
  const kingPos = inCheck ? findKing(current.board, current.turn) : null
  const isCheckmate = legalMoves.length === 0 && inCheck
  const isStalemate = legalMoves.length === 0 && !inCheck
  const gameOver = isCheckmate || isStalemate

  const selectedMoves = selected
    ? legalMoves.filter((m) => m.from[0] === selected[0] && m.from[1] === selected[1])
    : []

  const resetGame = () => {
    recordedRef.current = false
    setHistory([createInitialState()])
    setSelected(null)
  }

  const handleUndo = () => {
    if (history.length <= 1) return
    recordedRef.current = false
    const steps = vsCpu && current.turn === 'w' && history.length >= 3 ? 2 : 1
    setHistory((prev) => prev.slice(0, Math.max(1, prev.length - steps)))
    setSelected(null)
  }

  useEffect(() => {
    if (isCheckmate && !recordedRef.current) {
      recordedRef.current = true
      if (!vsCpu || current.turn === 'b') {
        onRecordScore?.(1, vsCpu ? 'Checkmate vs CPU' : 'Checkmate')
      }
    }
  }, [isCheckmate, vsCpu, current.turn, onRecordScore])

  useEffect(() => {
    if (!vsCpu || current.turn !== 'b' || gameOver) return undefined

    const timer = setTimeout(() => {
      const cpuMove = pickCpuChessMove(current)
      if (cpuMove) {
        setHistory((prev) => [...prev, applyChessMove(current, cpuMove)])
      }
    }, 280)

    return () => clearTimeout(timer)
  }, [vsCpu, current, gameOver])

  const handleSquareClick = (r, c) => {
    if (gameOver) return
    if (vsCpu && current.turn === 'b') return

    const matchingMove = selectedMoves.find((m) => m.to[0] === r && m.to[1] === c)
    if (matchingMove) {
      setHistory((prev) => [...prev, applyChessMove(current, matchingMove)])
      setSelected(null)
      return
    }

    const clickedPiece = current.board[r][c]
    if (clickedPiece && clickedPiece.c === current.turn) {
      if (selected && selected[0] === r && selected[1] === c) {
        setSelected(null)
      } else {
        setSelected([r, c])
      }
    } else {
      setSelected(null)
    }
  }

  const statusText = isCheckmate
    ? `Checkmate · ${current.turn === 'w' ? 'Black' : 'White'} Wins!`
    : isStalemate
      ? 'Stalemate · Draw'
      : vsCpu && current.turn === 'b'
        ? 'Black (CPU) thinking...'
        : `${current.turn === 'w' ? 'White' : 'Black'}'s Turn${inCheck ? ' · Check!' : ''}`

  return (
    <div className={styles.gamePane}>
      <div className={styles.subBar}>
        <div className={styles.subToggleGroup}>
          <button
            type="button"
            className={`${styles.subToggleBtn} ${vsCpu ? styles.subToggleActive : ''}`}
            onClick={() => {
              setVsCpu(true)
              resetGame()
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
              resetGame()
            }}
          >
            <Users size={13} />
            <span>2 Players</span>
          </button>
        </div>

        <div className={styles.subToggleGroup}>
          <button
            type="button"
            className={styles.miniResetBtn}
            aria-label="Undo move"
            title="Undo move"
            disabled={history.length <= 1}
            onClick={handleUndo}
          >
            <Undo2 size={13} />
          </button>
          <button
            type="button"
            className={styles.miniResetBtn}
            aria-label="New chess game"
            title="New game"
            onClick={resetGame}
          >
            <RotateCcw size={13} />
          </button>
        </div>
      </div>

      <div className={styles.capturedStrip}>
        <span className={styles.capturedLabel}>Captured:</span>
        <span className={styles.capturedList}>
          {current.capturedB.map((p, idx) => (
            <span key={`cb-${idx}`} className={styles.chessPieceBlack}>
              {UNICODE_PIECES[`b${p.t}`]}
            </span>
          ))}
          {current.capturedW.map((p, idx) => (
            <span key={`cw-${idx}`} className={styles.chessPieceWhite}>
              {UNICODE_PIECES[`w${p.t}`]}
            </span>
          ))}
          {current.capturedW.length === 0 && current.capturedB.length === 0 ? 'None' : null}
        </span>
      </div>

      <div className={styles.chessBoard} role="grid" aria-label="Chess board">
        {current.board.map((row, r) =>
          row.map((piece, c) => {
            const isLight = (r + c) % 2 === 0
            const isSelected = selected && selected[0] === r && selected[1] === c
            const targetMove = selectedMoves.find((m) => m.to[0] === r && m.to[1] === c)
            const isLast =
              current.lastMove &&
              ((current.lastMove.from[0] === r && current.lastMove.from[1] === c) ||
                (current.lastMove.to[0] === r && current.lastMove.to[1] === c))
            const isCheckedKing = kingPos && kingPos[0] === r && kingPos[1] === c

            return (
              <button
                key={`${r}-${c}`}
                type="button"
                className={`${styles.chessSq} ${isLight ? styles.chessLight : styles.chessDark} ${isLast ? styles.chessLast : ''} ${isSelected ? styles.chessSelected : ''} ${isCheckedKing ? styles.chessCheck : ''}`}
                aria-label={`Row ${8 - r} Col ${c + 1}${piece ? ` ${piece.c === 'w' ? 'White' : 'Black'} ${piece.t}` : ''}`}
                onClick={() => handleSquareClick(r, c)}
              >
                {piece ? (
                  <span
                    className={`${styles.chessPiece} ${piece.c === 'w' ? styles.chessPieceWhite : styles.chessPieceBlack}`}
                  >
                    {UNICODE_PIECES[`${piece.c}${piece.t}`]}
                  </span>
                ) : null}
                {targetMove ? (
                  <span
                    className={piece ? styles.chessCaptureRing : styles.chessMoveDot}
                    aria-hidden="true"
                  />
                ) : null}
              </button>
            )
          })
        )}
      </div>

      <div className={styles.statusFooter}>
        <span className={styles.statusMsg}>{statusText}</span>
        {gameOver ? (
          <button type="button" className={styles.playAgainLink} onClick={resetGame}>
            Play Again
          </button>
        ) : null}
      </div>
    </div>
  )
}

