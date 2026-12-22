import { useEffect, useRef } from 'react'
import { ArrowRight, Check, CircleCheck } from 'lucide-react'
import { exampleCall, formatValue } from './ProblemReader'

export default function CaseResults({ problem, output, running, completed, onFinish, onBack }) {
  const results = output?.results
  const passed = results?.filter(row => row.passed).length
  const allPassed = !running && !output?.error && passed > 0 && passed === results.length && passed === problem.cases.length
  const panel = useRef(null)

  // A rerun can finish while the learner is reading a case further down.
  useEffect(() => {
    if (output) panel.current.scrollTop = 0
  }, [output])

  return <section className="case-results" ref={panel}>
    <header aria-live="polite">
      <h2>{running ? 'Running…' : results ? passed + ' of 10 passed' : '10 test cases'}</h2>
      {output && <time dateTime={output.at.toISOString()}>Finished at {output.at.toLocaleTimeString()}</time>}
      {allPassed && <div className="finish-problem">
        <strong><CircleCheck/>{completed ? 'Problem completed' : 'All tests passed'}</strong>
        {completed
          ? <button className="secondary" onClick={onBack}>Back to patterns <ArrowRight/></button>
          : <button className="primary" onClick={onFinish}><Check/> Finish problem</button>}
      </div>}
    </header>
    {output?.error && <p role="alert">{output.error}</p>}
    {output?.stdout && <pre>{output.stdout}</pre>}
    {problem.cases.map((item, index) => {
      const result = results?.[index]
      return <details key={index} open={result ? !result.passed : index === 0}>
        <summary><span className={result ? result.passed ? 'pass' : 'fail' : ''}>
          {result ? result.passed ? 'Pass' : 'Fail' : index + 1}</span> {item.why}</summary>
        <code>{exampleCall(problem, item)}</code>
        <p>Expected <code>{formatValue(item.expected)}</code></p>
        {result && <p>{result.error || <>Returned <code>{result.actual}</code></>}</p>}
      </details>
    })}
  </section>
}
