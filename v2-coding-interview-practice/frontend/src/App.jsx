import { lazy, Suspense, useRef, useState } from 'react'
import useProgress from './hooks/useFinishedProblems'
import ProblemReader, { SelfAssessment, exampleCall, formatValue } from './components/app/ProblemReader'
import { patterns, byNumber } from './components/app/curriculum'
import PatternGuide, { PatternQuiz } from './components/app/PatternGuide'
import CaseResults from './components/app/CaseResults'
import { API_URL } from './config'
import { addApiKeyToBody, hasApiKey, getApiKey, setApiKey, clearApiKey } from './utils/apiKeyManager'
import { Link } from 'react-router-dom'
import '@fontsource-variable/dm-sans/index.css'
import { PracticeHeader, KeySettings } from '@practice/Practice'
import LeetCodeInput from './components/app/LeetCodeInput'
import './App.css'
import './styles/runner.css'

const CoachPanel = lazy(() => import('./components/app/CoachPanel'))
const CodeEditorPanel = lazy(() => import('./components/app/CodeEditorPanel'))

function completePlaceholder(event, setValue) {
  if (event.key === 'Tab' && !event.shiftKey && !event.ctrlKey && !event.altKey && !event.metaKey && !event.currentTarget.value) {
    event.preventDefault()
    setValue(event.currentTarget.placeholder)
  }
}

async function post(path, body) {
  const response = await fetch(API_URL + path, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(body)
  })
  if (!response.headers.get('content-type')?.includes('application/json')) {
    throw new Error(`The API at ${API_URL} returned an unexpected response (HTTP ${response.status}). Check that the Python backend is running there.`)
  }
  const data = await response.json()
  if (!response.ok || !data.success) {
    throw new Error(data.error || 'The server could not complete this request.')
  }
  return data
}

function App() {
  const [page, setPage] = useState('patterns')
  const [index, setIndex] = useState(0)
  const [problem, setProblem] = useState(null)
  const [settingsOpen, setSettingsOpen] = useState(false)
  const [loading, setLoading] = useState(false)
  const [error, setError] = useState('')
  const { progress, update, storageError } = useProgress()
  const drafts = useRef({})
  const pattern = patterns.find(item => item.problems.some(p => p.number === problem?.number))

  function guide(nextIndex) {
    setIndex(nextIndex)
    setPage('patterns')
    setError('')
  }

  async function openProblem(number, fresh = false) {
    if (loading) return
    if (fresh && !hasApiKey()) {
      setSettingsOpen(true)
      return
    }
    setLoading(true)
    setError('')
    const bundled = byNumber[number]
    try {
      const data = await post('/api/problems/' + number, addApiKeyToBody({ fresh, bundled: !!bundled }))
      let next = bundled
      if (data.problem) {
        const entry = data.problem
        next = { ...entry, starter: 'def ' + entry.signature + ':\n    pass\n',
          source: data.reused ? 'Saved Gemini problem' : 'Fresh from Gemini' }
      } else if (fresh || !next) {
        if (!hasApiKey()) setSettingsOpen(true)
        else setError('Unable to load that problem. Try again.')
        return
      }
      setProblem(next)
      setPage('practice')
      return true
    } catch (err) {
      if (bundled && !fresh) {
        setProblem(bundled)
        setPage('practice')
        return true
      } else setError(err.message)
    } finally {
      setLoading(false)
    }
  }

  return <div data-track="coding" className={'practice ' + (page==='practice'?'in-practice':'in-guide')}>
    <PracticeHeader track="coding" home={()=>guide(index)} quiz={()=>setPage('quiz')}
      inQuiz={page==='quiz'} settings={()=>setSettingsOpen(true)}>
      <Link to="/admin">Admin</Link>
    </PracticeHeader>
    {settingsOpen && <KeySettings coding apiKey={getApiKey() || ''} close={()=>setSettingsOpen(false)}
      save={value=>{
        if (value) setApiKey(value)
        else clearApiKey()
        setSettingsOpen(false)
      }}/>}
    {storageError && <p role="status">Browser storage unavailable. Progress lasts for this visit.</p>}
    {error && <div className="runner-error" role="alert">{error}<button onClick={() => setError('')}>Dismiss</button></div>}
    {page === 'patterns' && <PatternGuide index={index} select={setIndex} progress={progress} open={openProblem}
      busy={loading}>
      <LeetCodeInput key={problem?.number} number={problem?.number} onOpen={openProblem} busy={loading ? 'problem' : ''} />
    </PatternGuide>}
    {page === 'quiz' && <PatternQuiz exit={() => guide(index)} review={guide} />}
    {page === 'practice' && <Practice key={problem.number + problem.signature} problem={problem} pattern={pattern}
      back={() => guide(pattern ? patterns.indexOf(pattern) : index)} settings={() => setSettingsOpen(true)}
      picker={<LeetCodeInput number={problem.number} onOpen={openProblem} busy={loading ? 'problem' : ''}/>}
      drafts={drafts.current} record={progress[problem.number]} update={change => update(problem.number, change)} />}
  </div>
}

function Practice({ problem, pattern, back, settings, picker, drafts, record, update }) {
  const draftKey = problem.number + problem.signature
  const storageKey = 'coding-interview-practice.draft.' + draftKey
  const [code, setCode] = useState(() => {
    // Switching to the other three paths unloads this app. Keep drafts local to the tab.
    try { return drafts[draftKey] ?? sessionStorage.getItem(storageKey) ?? problem.starter }
    catch { return drafts[draftKey] ?? problem.starter }
  })
  const [output, setOutput] = useState(null)
  const currentOutput = output?.problem === problem ? output : null
  const [change, setChange] = useState(null)
  const [solutionSource, setSolutionSource] = useState(null)
  const [question, setQuestion] = useState('')
  const [conversation, setConversation] = useState([])
  const [tool, setTool] = useState('code')
  const [coachError, setCoachError] = useState('')
  const [focusResults, setFocusResults] = useState(false)
  const [busy, setBusy] = useState('')
  const [error, setError] = useState('')
  const editor = useRef(null)
  const completed = record?.status === 'Completed'
  const hasCode = Boolean(code.trim()) && code.trim() !== problem.starter.trim()
  const sample = problem.cases[0]
  const context = [
    'LeetCode #' + problem.number + ' ' + problem.title,
    pattern && 'Pattern being practiced: ' + pattern.name,
    problem.statement,
    'Use the exact standalone Python signature def ' + problem.signature + ':',
    exampleCall(problem, sample) + ' returns ' + formatValue(sample.expected)
  ].filter(Boolean).join('\n')

  function edit(value, source = null) {
    drafts[draftKey] = value
    try { sessionStorage.setItem(storageKey, value) }
    catch { setError('Unable to save this draft. Copy your code before switching paths.') }
    setCode(value)
    setSolutionSource(source)
    setOutput(null)
    if (value !== problem.starter && (!record?.status || record.status === 'Not attempted')) update({ status: 'Started' })
  }

  async function generate(task, path, body, key) {
    setError('')
    setCoachError('')
    if (!hasApiKey()) {
      settings()
      return
    }
    setBusy(task)
    try {
      const data = await post('/api/jobs/' + path, addApiKeyToBody(body))
      const value = data.result?.[key]
      if (!value?.trim()) throw new Error('The model returned an empty response. Try again.')
      return { value, details: data.result }
    } catch (err) {
      if (task === 'coaching') setCoachError(err.message)
      else setError(err.message)
    } finally {
      setBusy('')
    }
  }

  async function solve() {
    if (hasCode && !window.confirm('Replace your current code with a generated solution?')) return
    const solution = await generate('solve', 'leetcode', {
      problem_number: problem.number, problem_context: context
    }, 'response')
    if (solution) {
      edit(solution.value, 'Generated by Gemini')
      setChange(null)
      setTool('code')
    }
  }

  async function applyChange(prompt) {
    const updated = await generate('change', 'code-modification', { code, prompt }, 'code')
    if (updated) {
      edit(updated.value, 'Edited by Gemini')
      setChange(null)
    }
  }

  async function run() {
    setTool('tests')
    setBusy('run')
    setError('')
    setOutput(null)
    try {
      const data = await post('/api/run', { code, function: problem.name, cases: problem.cases,
        unordered: problem.unordered || problem.number === '1' })
      if (data.results?.length !== 10) throw new Error('Restart the Python backend to enable automatic tests.')
      setOutput({ ...data, problem, at: new Date() })
    } catch (err) {
      setOutput({ error: err.message, problem, at: new Date() })
    } finally {
      setBusy('')
    }
  }

  async function askQuestion(prompt) {
    if (busy || !problem.statement || !prompt.trim()) return
    setQuestion(prompt)
    const history = conversation.slice(-12).map(({ role, content }) => ({ role, content }))
    const answer = await generate('coaching', 'coaching', { code, problem: context, question: prompt, history }, 'answer')
    if (answer) {
      const { model, latency_ms, history_messages, rag_doc_count } = answer.details
      setConversation(previous => [...previous, { role: 'user', content: prompt },
        { role: 'assistant', content: answer.value, model, latency_ms, history_messages, rag_doc_count, usedCode: hasCode }])
      setQuestion('')
    }
  }

  return (
    <main className={`runner practice-session${focusResults && tool !== 'code' ? ' runner-focused' : ''}`} data-tool={tool}>
      <nav className="pane-switch practice-tools" aria-label="Practice tools">
        <button className="return-path" onClick={back}>← {pattern?.name || 'Patterns'}</button>
        {[['code', 'Python editor'], ['coaching', 'Coach'], ['tests', 'Cases (10)']].map(([view, label]) =>
          <button key={view} aria-pressed={tool === view} onClick={() => setTool(view)}>{label}</button>)}
        {tool !== 'code' && <button className="runner-expand" aria-pressed={focusResults} onClick={() => setFocusResults(!focusResults)}>{focusResults ? 'Restore split' : 'Widen panel'}</button>}
        {picker}
      </nav>

      {error && <div className="runner-error" role="alert"><span>{error}</span><button type="button" className="secondary" onClick={() => setError('')}>Dismiss</button></div>}
      <div className="runner-workspace">
      <section className="runner-panel runner-problem" aria-label="Problem reference">
        <ProblemReader problem={problem} pattern={pattern} />
        <SelfAssessment record={record} update={update} />
      </section>

      <section className="runner-panel runner-solution" aria-label="Python editor">
        <div className="solution-view">
        <div className="runner-toolbar">
          <div className="section-heading"><h2>Your solution</h2></div>
          {problem.statement && <button className="secondary" disabled={!!busy} onClick={solve}>{busy === 'solve' ? 'Generating…' : 'Generate solution'}</button>}
          {solutionSource && <span className="runner-source" role="status">{solutionSource}</span>}
          <button disabled={!!busy || !hasCode} onClick={run}>{busy === 'run' ? 'Running…' : 'Run'}</button>
          {hasCode && change === null && <button className="secondary" disabled={!!busy} onClick={() => setChange('')}>Request a change</button>}
        </div>
        {hasCode && change !== null && (
          <form className="runner-form" onSubmit={event => { event.preventDefault(); applyChange(change) }}>
            <label htmlFor="change">What would you like to change?</label>
            <input id="change" autoFocus value={change} placeholder="Make it more concise and use fewer comments" disabled={!!busy} onKeyDown={event => completePlaceholder(event, setChange)}
              onChange={event => setChange(event.target.value)} />
            <div className="runner-actions">
              <button disabled={!!busy || !change.trim()}>{busy === 'change' ? 'Applying…' : 'Apply change'}</button>
              <button type="button" className="secondary" disabled={!!busy} onClick={() => applyChange('Remove comments from the code while preserving its behavior.')}>Remove comments</button>
              <button type="button" className="secondary" disabled={!!busy} onClick={() => setChange(null)}>Cancel</button>
            </div>
          </form>
        )}
        <Suspense fallback={<p>Loading editor…</p>}>
          <CodeEditorPanel editor={editor} code={code} onChange={value => edit(value)} busy={!!busy} />
        </Suspense>
        </div>
      </section>

      {tool !== 'code' && <section className="runner-panel runner-detail" aria-label="Learning tools">
        {tool === 'tests' && <CaseResults problem={problem} output={currentOutput} running={busy === 'run'}
          completed={completed} onFinish={() => update({ status: 'Completed' })} onBack={back} />}
        {tool === 'coaching' && <Suspense fallback={<p>Loading Coach…</p>}>
          <CoachPanel key={problem.number} problem={problem} conversation={conversation} busy={busy}
            question={question} setQuestion={setQuestion} ask={askQuestion} error={coachError}
            completePlaceholder={completePlaceholder} />
        </Suspense>}
      </section>}
      </div>
    </main>
  )
}

export default App
