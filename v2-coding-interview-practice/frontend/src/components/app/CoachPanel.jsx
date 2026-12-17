import { useEffect, useRef, useState } from 'react'
import Markdown from 'react-markdown'
import remarkMath from 'remark-math'
import rehypeKatex from 'rehype-katex'
import 'katex/dist/katex.min.css'

const starters = [
  ['Give me a hint', 'Give me one small hint, then let me try.'],
  ['Trace an example', 'Walk me through a small example and let me predict the next step.'],
  ['Check my approach', 'Help me evaluate my approach. Ask me to describe it if I haven’t yet.'],
]

export default function CoachPanel({ problem, conversation, question, setQuestion, ask, busy, completePlaceholder, error }) {
  const transcript = useRef(null)
  const input = useRef(null)
  const recognizer = useRef(null)
  const [listening, setListening] = useState(false)
  const [voiceStatus, setVoiceStatus] = useState('')
  const Recognition = window.SpeechRecognition || window.webkitSpeechRecognition
  const ready = !!problem.statement
  const pending = busy === 'coaching'

  useEffect(() => () => {
    if (recognizer.current) {
      const speech = recognizer.current
      recognizer.current = null
      speech.onresult = speech.onerror = speech.onend = null
      speech.abort()
    }
  }, [])

  useEffect(() => {
    const log = transcript.current
    const latest = log?.querySelector('[data-latest]')
    if (latest) log.scrollTop += latest.getBoundingClientRect().top - log.getBoundingClientRect().top - 14
  }, [conversation.length, pending])

  function dictate() {
    if (recognizer.current) {
      recognizer.current.stop()
      return
    }
    const speech = new Recognition()
    const prefix = question.trimEnd()
    speech.lang = navigator.language || 'en-US'
    speech.interimResults = true
    recognizer.current = speech
    speech.onresult = event => {
      const words = Array.from(event.results, result => result[0].transcript).join(' ').trim()
      if (words) setQuestion([prefix, words].filter(Boolean).join(' '))
    }
    speech.onerror = event => {
      setVoiceStatus(event.error === 'not-allowed' ? 'Microphone access was denied. Allow it in your browser or type your question.' : 'Dictation stopped. You can edit the text or try again.')
    }
    speech.onend = () => {
      recognizer.current = null
      setListening(false)
      input.current?.focus({ preventScroll: true })
    }
    try {
      speech.start()
      setListening(true)
      setVoiceStatus('')
    } catch {
      recognizer.current = null
      setVoiceStatus('Dictation could not start. Type your question or try again.')
    }
  }

  return <div className="coach-panel">
    <header className="coach-heading">
      <div><span className="coach-indicator" aria-hidden="true" /><h2>AI Coach</h2></div>
      <details className="coach-about"><summary>Powered by Gemini</summary>
        <p>Each message starts one model request. The app supplies the problem, your current code and up to six recent exchanges. Gemini suggests a next step. You decide when to edit or run Python against the ten cases.</p>
      </details>
    </header>
    <div className="coach-log" ref={transcript} role="log" aria-label="Coaching conversation" tabIndex={0}>
      {conversation.length === 0 && !pending && <div className="coach-welcome">
        <h3>Think it through</h3><p>{ready ? 'Start with what you notice about the example. Ask for a hint when you get stuck.' : 'Add a statement in the problem pane so the Coach can work from the same question.'}</p>
        {ready && <div className="coach-starters">{starters.map(([label, prompt]) =>
          <button key={label} disabled={!!busy || listening} onClick={() => ask(prompt)}>{label}<span aria-hidden="true">↗</span></button>)}</div>}
      </div>}
      {conversation.map((turn, index) => <article className={`coach-turn ${turn.role}`} key={index} data-latest={!pending && index === conversation.length - 1 ? '' : undefined}>
        <h3>{turn.role === 'user' ? 'You' : 'AI Coach'}</h3>
        {turn.role === 'assistant' ? <>
          <div className="coach-prose"><Markdown skipHtml remarkPlugins={[remarkMath]} rehypePlugins={[rehypeKatex]}>{turn.content}</Markdown></div>
          <details className="reply-details"><summary>Generation details</summary>
            <p>{turn.model || 'Gemini'}{Number.isFinite(turn.latency_ms) && ` · ${(turn.latency_ms / 1000).toFixed(1)} s model time`}</p>
            <p>Context included the problem{turn.usedCode ? ', your code' : ''} and {turn.history_messages ?? 0} prior messages.{turn.rag_doc_count > 0 && ` Retrieved ${turn.rag_doc_count} reference chunks.`}</p>
          </details>
        </> : <p>{turn.content}</p>}
      </article>)}
      {pending && <article className="coach-turn user" data-latest=""><h3>You</h3><p>{question}</p><p role="status">Gemini is thinking…</p></article>}
    </div>
    <form className="coach-compose" onSubmit={event => { event.preventDefault(); if (!busy && !listening && question.trim()) ask(question.trim()) }}>
      {error && <p className="coach-error" role="alert">{error}</p>}
      <label htmlFor="question">Your question or idea</label>
      <textarea id="question" ref={input} rows={2} value={question} readOnly={listening} disabled={!ready || !!busy}
        onKeyDown={event => { completePlaceholder(event, setQuestion); if (event.key === 'Enter' && (event.metaKey || event.ctrlKey)) event.currentTarget.form.requestSubmit() }}
        onChange={event => setQuestion(event.target.value)} placeholder="How should I approach this problem?" />
      <div className="compose-actions">
        {Recognition ? <button type="button" className="dictate" aria-pressed={listening} disabled={!ready || !!busy} onClick={dictate}>{listening ? 'Stop dictation' : 'Dictate'}</button> :
          <small>Voice input unavailable in this browser</small>}
        <button className="send" disabled={!ready || !!busy || listening || !question.trim()}>{pending ? 'Sending…' : 'Send'} <span aria-hidden="true">↑</span></button>
      </div>
      {(listening || voiceStatus) && <small role="status">{voiceStatus || 'Listening… Review the transcript before sending.'}</small>}
    </form>
  </div>
}
