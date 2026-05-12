type LogEntry = {
  ts: string
  level: 'info' | 'warn' | 'error'
  msg: string
  data?: any
}

const STORAGE_KEY = 'debug_logs'
const MAX_ENTRIES = 500

function readLogs(): LogEntry[] {
  try {
    const raw = localStorage.getItem(STORAGE_KEY)
    if (!raw) return []
    const arr = JSON.parse(raw)
    return Array.isArray(arr) ? arr : []
  } catch {
    return []
  }
}

function writeLogs(entries: LogEntry[]) {
  try {
    localStorage.setItem(STORAGE_KEY, JSON.stringify(entries.slice(-MAX_ENTRIES)))
  } catch (e) {
    console.warn('[debugLogger] Failed to persist logs', e)
  }
}

function push(level: LogEntry['level'], msg: string, data?: any) {
  const entry: LogEntry = { ts: new Date().toISOString(), level, msg, data }
  const current = readLogs()
  current.push(entry)
  writeLogs(current)
  const prefix = `[${entry.ts}] [${level}]`
  if (level === 'error') console.error(prefix, msg, data)
  else if (level === 'warn') console.warn(prefix, msg, data)
  else console.info(prefix, msg, data)
}

export const debugLogger = {
  log: (msg: string, data?: any) => push('info', msg, data),
  warn: (msg: string, data?: any) => push('warn', msg, data),
  error: (msg: string, data?: any) => push('error', msg, data),
  read: () => readLogs(),
  clear: () => writeLogs([]),
}

// Expose logs for quick inspection
// eslint-disable-next-line @typescript-eslint/ban-ts-comment
// @ts-ignore
window.__debugLogs = readLogs

// Utilitário de limpeza global para usar no console
// eslint-disable-next-line @typescript-eslint/ban-ts-comment
// @ts-ignore
window.__forceCleanSession = async () => {
  try { await (window as any).supabase?.auth?.signOut?.() } catch {}
  try {
    const projectRef = (import.meta.env.VITE_SUPABASE_URL || '').split('https://')[1]?.split('.')[0] || ''
    const sbKey = projectRef ? `sb-${projectRef}-auth-token` : 'sb-auth-token'
    localStorage.removeItem(sbKey)
    localStorage.clear()
    sessionStorage.clear()
    const anyIndexedDB = indexedDB as any
    const dbs = typeof anyIndexedDB?.databases === 'function' ? await anyIndexedDB.databases() : []
    for (const db of dbs || []) { if (db && db.name) indexedDB.deleteDatabase(db.name) }
  } catch {}
  return 'OK'
}
