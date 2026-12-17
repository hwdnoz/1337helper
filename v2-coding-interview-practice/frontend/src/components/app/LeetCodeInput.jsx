import { useState } from 'react'

export default function LeetCodeInput({ number, onOpen, busy }) {
  const [value, setValue] = useState(number || '')
  const [fresh, setFresh] = useState(false)
  const valid = /^[1-9]\d{0,8}$/.test(value)
  return <form className="problem-picker" onSubmit={async event => {
    event.preventDefault()
    if (valid && !busy) {
      const opened = await onOpen(value, fresh)
      if (opened) setFresh(false)
    }
  }}>
    <label htmlFor="leetcode-number">LeetCode #</label>
    <input id="leetcode-number" inputMode="numeric" aria-label="LeetCode problem number" placeholder="e.g. 5"
      value={value} maxLength={9} disabled={!!busy} onChange={event => setValue(event.target.value)} />
    <button className="secondary" disabled={!!busy || !valid}>{busy === 'problem' ? 'Loading…' : fresh ? 'Get fresh from Gemini' : 'Get problem'}</button>
    <label className="fresh-choice" title="Ask Gemini for a new statement and ten cases. A successful request replaces the saved copy."><input type="checkbox" checked={fresh} disabled={!!busy}
      onChange={event => setFresh(event.target.checked)} />Bypass cache</label>
  </form>
}
