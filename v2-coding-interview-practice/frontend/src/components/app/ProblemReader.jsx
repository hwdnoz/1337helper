import Markdown from 'react-markdown'
import { statuses, levels } from '../../hooks/useFinishedProblems'

export function formatValue(value) {
  if (typeof value === 'boolean') return value ? 'True' : 'False'
  if (value === null) return 'None'
  if (Array.isArray(value)) return '[' + value.map(formatValue).join(', ') + ']'
  return JSON.stringify(value)
}

export function exampleCall(problem, item) {
  return problem.name + '(' + item.args.map(formatValue).join(', ') + ')'
}

export function SelfAssessment({ record, update }) {
  return <div className="self-assessment">
      <label>Progress<select aria-label="Progress" value={record?.status || statuses[0]} onChange={event => update({ status: event.target.value })}>
        {statuses.map(item => <option key={item}>{item}</option>)}</select></label>
      <label>Confidence<select aria-label="Confidence" value={record?.confidence || ''} onChange={event => update({ confidence: event.target.value })}>
        <option value="">Rate yourself</option>{levels.map(item => <option key={item}>{item}</option>)}</select></label>
    </div>
}

export default function ProblemReader({ problem, pattern }) {
  const sample = problem.cases?.[0]
  return <article className="problem-reader" tabIndex={0} aria-label="Problem statement and examples">
    <div className="reader-meta"><span>#{problem.number}</span>{problem.difficulty && <span>{problem.difficulty}</span>}
      <span>{problem.source}</span></div>
    <h2>{problem.title}</h2>
    <div className="problem-statement"><Markdown skipHtml>{problem.statement}</Markdown></div>
    {sample && <section className="worked-example"><h3>Example</h3><dl>
      <dt>Call</dt><dd><code>{exampleCall(problem, sample)}</code></dd>
      <dt>Returns</dt><dd><code>{formatValue(sample.expected)}</code></dd>
    </dl><p>{sample.why}</p></section>}
    {pattern && <details className="pattern-tip"><summary>Why {pattern.name.toLowerCase()}?</summary><p>{problem.clue || pattern.lesson}</p></details>}
    {problem.slug && <p className="reader-source"><a href={`https://leetcode.com/problems/${problem.slug}/`} target="_blank" rel="noreferrer">Original problem ↗</a></p>}
  </article>
}
