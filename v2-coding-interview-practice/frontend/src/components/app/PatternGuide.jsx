import { useState } from 'react'
import { patterns, byNumber } from './curriculum'

import { ArrowLeft, ArrowRight, Hash, MoveHorizontal, PanelsTopLeft, Search, Layers3, GitFork, Workflow } from 'lucide-react'
import { Library, StepCaption } from '@practice/Practice'

const topics = patterns.map(p=>({
  name:p.name, idea:p.lesson,
  cases:p.problems.map(problem=>({id:problem.number, name:problem.title, subtitle:problem.difficulty}))
}))
const icons = [Hash, MoveHorizontal, PanelsTopLeft, Search, Layers3, GitFork, Workflow]

const demos = [
  [['3','8','5','3'], [[0],[0,1],[0,1,2],[0,3]], [
    'Store 3 in a set.', '8 is new. Keep both values.', '5 is new. Add it to the set.', '3 is already in the set. A duplicate!']],
  [['r','a','d','a','r'], [[0,4],[1,3],[2]], [
    'Compare the first and last r.', 'Both match. Move inward to the two a’s.', 'One letter remains. The word is a palindrome.']],
  [['1','4','2','8','3'], [[0,1,2],[1,2,3],[2,3,4]], [
    'For a width of three, the first sum is 7.', 'Drop 1 and add 8. The sum becomes 14.', 'Drop 4 and add 3. The best sum stays 14.']],
  [['1','3','5','7','9'], [[2],[3],[4]], [
    'Find 9. The middle value is 5.', 'Keep the larger half. Compare 7 with 9.', 'Only 9 remains. Its index is 4.']],
  [['(','[',']',')'], [[0],[0,1],[1,2],[0,3]], [
    'Push the opening parenthesis.', 'Push the bracket on top.', 'The closing bracket matches the top. Pop it.', 'Pop the parenthesis. The stack is empty.']],
  [['A','B','C','D'], [[0],[1,2],[3]], [
    'Start at A. Its neighbors are B and C.', 'Visit B and C at distance one. Both lead to D.', 'Visit D once at distance two.']],
  [['1','1','2','3','5'], [[0,1],[0,1,2],[1,2,3],[2,3,4]], [
    'Start with one way to reach step 0 or 1.', 'Step 2 can follow either. Add 1 + 1.', 'Step 3 gets 1 + 2 ways.', 'Step 4 gets 2 + 3 ways.']]
]

function Walkthrough({ index }) {
  const [step, setStep] = useState(0)
  const [values, highlights, captions] = demos[index]
  return <div className="walkthrough" aria-label="Pattern walkthrough">
    <div className={'tiles' + (index === 5 ? ' graph' : '')}>
      {values.map((value, i) => <span key={i} className={highlights[step].includes(i) ? 'lit' : ''}>{value}</span>)}
    </div>
    <StepCaption steps={captions} step={step} go={setStep}/>
  </div>
}

export default function PatternGuide({ index, select, progress, open, busy, children }) {
  const extra = Object.keys(progress).filter(id => !byNumber[id] && progress[id].status !== 'Not attempted')
  return <Library title="Coding patterns" topics={topics} active={index} select={select}
    icons={icons} progress={progress} heading="Practice problems" open={open}
    busy={busy} badge={item=>'#'+item.id} extra={<>
      {children}
      {extra.length > 0 && <details className="extra-practice"><summary>Other problems ({extra.length})</summary>
        {extra.map(id => <button key={id} onClick={() => open(id)} disabled={busy}>#{id} · {progress[id].status}</button>)}
      </details>}
    </>}>
    <Walkthrough key={index} index={index}/>
  </Library>
}

function shuffle(items) {
  const result = [...items]
  for (let i = result.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1))
    ;[result[i], result[j]] = [result[j], result[i]]
  }
  return result
}

// Mix familiar statements with new scenarios. Hide titles until the learner answers.
function quizRound() {
  return shuffle(patterns).map((pattern, i) => {
    if (i >= 4) return { pattern, question: pattern.quiz, reason: pattern.reason }
    const problem = pattern.problems[Math.floor(Math.random() * pattern.problems.length)]
    return { pattern, question: problem.statement, reason: problem.clue, problem }
  })
}

export function PatternQuiz({ review, exit }) {
  const [questions, setQuestions] = useState(quizRound)
  const [answers, setAnswers] = useState([])
  const [round, setRound] = useState(0)
  const prompt = questions[round]
  const picked = answers[round]
  const score = answers.filter((answer, i) => answer === questions[i].pattern).length
  return <main className="quiz frame">
    <button className="plain" onClick={exit}><ArrowLeft/> All patterns</button>
    <section className="paper">
    {prompt ? <>
      <small className="eyebrow">Pattern quiz · {round + 1} of {questions.length}</small>
      <h1>Which pattern fits best?</h1>
      <p className="question">{prompt.question}</p>
      <div className="options">{patterns.map(option =>
        <button key={option.name} disabled={!!picked} className={!picked?'':option===prompt.pattern?'correct':option===picked?'wrong':''}
          onClick={() => setAnswers([...answers, option])}>{option.name}</button>)}</div>
      {picked && <div role="status"><h3>{picked === prompt.pattern ? 'Correct' : 'Best fit'} · {prompt.pattern.name}</h3>
        {prompt.problem && <strong>#{prompt.problem.number} · {prompt.problem.title}</strong>}
        <p>{prompt.reason}</p><button className="primary" onClick={() => setRound(round + 1)}>{round === 6 ? 'See score' : 'Next question'} <ArrowRight/></button></div>}
    </> : <>
      <h1>{score} of 7 recognized</h1>
      <p>{score === 7 ? 'You recognized all seven patterns.' : 'Review the patterns you missed.'}</p>
      <div className="options">{questions.map(({ pattern: item }, i) => item !== answers[i] &&
        <button className="review-pattern" key={item.name} onClick={() => review(patterns.indexOf(item))}>{item.name} <ArrowRight/></button>)}</div>
      <button className="primary" onClick={() => { setAnswers([]); setRound(0); setQuestions(quizRound()) }}>Try again</button>
    </>}
    </section>
  </main>
}
