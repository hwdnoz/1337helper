import { useEffect, useState } from 'react'

const prefix = 'coding-interview-practice.'
const legacy = prefix + 'finished.'
const current = prefix + 'progress.'
export const statuses = ['Not attempted', 'Started', 'Completed']
export const levels = ['Unsure', 'Getting there', 'Confident']

function readProgress() {
  const progress = {}
  try {
    for (let i = 0; i < localStorage.length; i++) {
      const key = localStorage.key(i)
      if (key.startsWith(legacy)) {
        const id = key.slice(legacy.length)
        progress[id] ??= { status: 'Completed' }
      }
      if (!key.startsWith(current)) continue
      const record = JSON.parse(localStorage.getItem(key))
      if (statuses.includes(record?.status)) progress[key.slice(current.length)] = record
    }
    return { progress, storageError: false }
  } catch {
    return { progress, storageError: true }
  }
}

export default function useProgress() {
  const [{ progress, storageError }, setState] = useState(readProgress)
  useEffect(() => {
    function sync(event) {
      if (!storageError && (!event.key || event.key.startsWith(prefix))) setState(readProgress())
    }
    window.addEventListener('storage', sync)
    return () => window.removeEventListener('storage', sync)
  }, [storageError])

  function update(id, change) {
    const record = { status: 'Not attempted', ...progress[id], ...change }
    let failed = storageError
    try {
      localStorage.setItem(current + id, JSON.stringify(record))
      localStorage.removeItem(legacy + id)
    } catch {
      failed = true
    }
    setState({ progress: { ...progress, [id]: record }, storageError: failed })
  }
  return { progress, update, storageError }
}
