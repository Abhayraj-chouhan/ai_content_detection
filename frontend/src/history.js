const HISTORY_KEY = 'ai_detect_history'
const MAX_ITEMS = 50

export function getHistory() {
  try {
    return JSON.parse(localStorage.getItem(HISTORY_KEY) || '[]')
  } catch {
    return []
  }
}

export function addHistory(entry) {
  const list = getHistory()
  list.unshift({ ...entry, id: Date.now(), ts: new Date().toISOString() })
  if (list.length > MAX_ITEMS) list.length = MAX_ITEMS
  localStorage.setItem(HISTORY_KEY, JSON.stringify(list))
  return list
}

export function clearHistory() {
  localStorage.removeItem(HISTORY_KEY)
  return []
}
