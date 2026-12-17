import { exampleCall, formatValue } from './ProblemReader'

export default function CaseResults({ problem, output, running }) {
  const results = output?.results
  const passed = results?.filter(row => row.passed).length
  return <section className="case-results">
    <header aria-live="polite">
      <h2>{running ? 'Running…' : results ? passed + ' of 10 passed' : '10 test cases'}</h2>
      {output && <time dateTime={output.at.toISOString()}>Finished at {output.at.toLocaleTimeString()}</time>}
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
