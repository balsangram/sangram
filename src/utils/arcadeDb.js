import initSqlJs from 'sql.js'
import wasmUrl from 'sql.js/dist/sql-wasm-browser.wasm?url'

const IDB_NAME = 'grand_line_arcade_sqlite'
const IDB_STORE = 'db_files'
const IDB_KEY = 'arcade.sqlite'

export const GAME_SCORE_META = {
  bingo: { label: 'Bingo', mode: 'min', unit: 'calls' },
  ttt: { label: 'Tic-Tac-Toe', mode: 'sum', unit: 'wins' },
  'ttt-prime': { label: 'TTT Prime', mode: 'sum', unit: 'wins' },
  chess: { label: 'Chess', mode: 'sum', unit: 'wins' },
  ludo: { label: 'Ludo', mode: 'sum', unit: 'wins' },
  rush: { label: 'Berry Rush', mode: 'max', unit: 'pts' },
  match: { label: 'Bounty Match', mode: 'min', unit: 'moves' },
  typing: { label: 'Typing Master', mode: 'max', unit: 'WPM' },
  'word-cannon': { label: 'Word Cannon', mode: 'max', unit: 'pts' },
}

let dbPromise = null

function openIndexedDb() {
  return new Promise((resolve, reject) => {
    if (typeof indexedDB === 'undefined') {
      resolve(null)
      return
    }
    const req = indexedDB.open(IDB_NAME, 1)
    req.onupgradeneeded = () => {
      const db = req.result
      if (!db.objectStoreNames.contains(IDB_STORE)) {
        db.createObjectStore(IDB_STORE)
      }
    }
    req.onsuccess = () => resolve(req.result)
    req.onerror = () => reject(req.error)
  })
}

async function loadSavedSqliteBytes() {
  try {
    const idb = await openIndexedDb()
    if (!idb) return null
    return await new Promise((resolve) => {
      const tx = idb.transaction(IDB_STORE, 'readonly')
      const req = tx.objectStore(IDB_STORE).get(IDB_KEY)
      req.onsuccess = () => resolve(req.result || null)
      req.onerror = () => resolve(null)
    })
  } catch {
    return null
  }
}

async function persistSqliteBytes(bytes) {
  try {
    const idb = await openIndexedDb()
    if (!idb) return
    await new Promise((resolve) => {
      const tx = idb.transaction(IDB_STORE, 'readwrite')
      tx.objectStore(IDB_STORE).put(bytes, IDB_KEY)
      tx.oncomplete = () => resolve()
      tx.onerror = () => resolve()
    })
  } catch {
    // ignore storage errors
  }
}

async function getDatabase() {
  if (!dbPromise) {
    dbPromise = (async () => {
      const init = typeof initSqlJs === 'function' ? initSqlJs : initSqlJs?.default
      const SQL = await init({
        locateFile: () => wasmUrl,
      })
      const savedBytes = await loadSavedSqliteBytes()
      const db = savedBytes ? new SQL.Database(new Uint8Array(savedBytes)) : new SQL.Database()
      db.run(`
        CREATE TABLE IF NOT EXISTS scores (
          id INTEGER PRIMARY KEY AUTOINCREMENT,
          game_id TEXT NOT NULL,
          player_name TEXT NOT NULL,
          score INTEGER NOT NULL,
          detail TEXT,
          created_at TEXT NOT NULL
        );
        CREATE INDEX IF NOT EXISTS idx_scores_game ON scores (game_id, score);
      `)
      return db
    })().catch((err) => {
      dbPromise = null
      throw err
    })
  }
  return dbPromise
}

export async function recordGameScore(gameId, playerName, score, detail = '') {
  const cleanName = String(playerName || '').trim()
  if (!cleanName || !Number.isFinite(score)) return
  const db = await getDatabase()
  db.run(
    'INSERT INTO scores (game_id, player_name, score, detail, created_at) VALUES (?, ?, ?, ?, ?)',
    [gameId, cleanName, Math.round(score), detail, new Date().toISOString()]
  )
  await persistSqliteBytes(db.export())
}

export async function getGameLeaderboard(gameId, limit = 6) {
  const meta = GAME_SCORE_META[gameId] || { mode: 'max', unit: 'pts' }
  const db = await getDatabase()

  let aggExpr = 'MAX(score)'
  let orderDir = 'DESC'
  if (meta.mode === 'sum') {
    aggExpr = 'SUM(score)'
    orderDir = 'DESC'
  } else if (meta.mode === 'min') {
    aggExpr = 'MIN(score)'
    orderDir = 'ASC'
  }

  const stmt = db.prepare(`
    SELECT
      MAX(player_name) AS playerName,
      ${aggExpr} AS bestScore,
      COUNT(*) AS gamesCount,
      MAX(detail) AS detail,
      MAX(created_at) AS updatedAt
    FROM scores
    WHERE game_id = ?
    GROUP BY LOWER(player_name)
    ORDER BY bestScore ${orderDir}, MAX(id) DESC
    LIMIT ?
  `)

  const rows = []
  stmt.bind([gameId, limit])
  while (stmt.step()) {
    rows.push(stmt.getAsObject())
  }
  stmt.free()
  return rows
}

export async function getRecentPlayers(limit = 6) {
  const db = await getDatabase()
  const stmt = db.prepare(`
    SELECT MAX(player_name) AS playerName
    FROM scores
    GROUP BY LOWER(player_name)
    ORDER BY MAX(id) DESC
    LIMIT ?
  `)
  const names = []
  stmt.bind([limit])
  while (stmt.step()) {
    const row = stmt.getAsObject()
    if (row.playerName) names.push(row.playerName)
  }
  stmt.free()
  return names
}

export async function clearGameScores(gameId) {
  const db = await getDatabase()
  db.run('DELETE FROM scores WHERE game_id = ?', [gameId])
  await persistSqliteBytes(db.export())
}

export async function getAllGamesTopScores() {
  const result = {}
  const gameIds = Object.keys(GAME_SCORE_META)
  await Promise.all(
    gameIds.map(async (id) => {
      const top = await getGameLeaderboard(id, 1)
      if (top[0]) result[id] = top[0]
    })
  )
  return result
}
