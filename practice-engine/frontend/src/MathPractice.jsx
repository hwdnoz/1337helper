import React, { useRef, useState } from 'react'
import { ArrowLeft, ArrowRight, Calculator, Check, CircleAlert, CircleCheck, MessageSquare, RotateCcw } from 'lucide-react'
import { Coach, post, Tracking } from './Studio'
import './math.css'

// Each demonstration uses its own example so it doesn't give away an exercise.
const plots = {
  losses: {
    variable:'Residual', min:-3, max:3, start:2, step:0.1, top:9,
    lines:[['Absolute error', Math.abs], ['Squared error', r=>r*r]]
  },
  entropy: {
    variable:'P(class 1)', min:0.01, max:0.99, start:0.75, step:0.01, top:5,
    lines:[['Label 1', p=>-Math.log(p)], ['Label 0', p=>-Math.log(1-p)]]
  },
  gradients: {
    variable:'Weight w', min:-1, max:5, start:4, step:0.1, bottom:-6, top:9,
    lines:[['Loss (w − 2)²', w=>(w-2)**2], ['Slope', w=>2*(w-2)]]
  },
  penalties: {
    variable:'Weight w', min:-3, max:3, start:2.5, step:0.1, top:4.5,
    lines:[['L1 · 0.5|w|', w=>0.5*Math.abs(w)], ['L2 · 0.5w²', w=>0.5*w*w]]
  },
  probability: {
    variable:'Base rate', min:0, max:1, start:0.1, step:0.01, top:1,
    lines:[['Prior', p=>p], ['Given an alert', p=>.9*p/(.9*p+.1*(1-p))]]
  },
  geometry: {
    variable:'Angle (°)', min:0, max:180, start:60, step:1, bottom:-1, top:1,
    lines:[['Cosine similarity', a=>Math.cos(a*Math.PI/180)]]
  },
  metrics: {
    variable:'Recall', min:0, max:1, start:0.4, step:0.01, top:1,
    lines:[['Precision', ()=>0.8], ['F1 score', r=>1.6*r/(0.8+r)]]
  }
}

const display = x=>Number(x.toFixed(3))

export function MathPlot({topic}) {
  const {variable,min,max,start,step,top,bottom=0,lines} = plots[topic]
  const [value, setValue] = useState(start)
  const x = n=>34+344*(n-min)/(max-min)
  const y = n=>132-120*(n-bottom)/(top-bottom)
  const grid = [bottom, (bottom+top)/2, top]
  return <div className="walkthrough plot">
    <div className="legends" aria-live="polite">{lines.map(([label,fn],i)=>
      <span key={label} className={'line'+i}>{label} <b>{display(fn(value))}</b></span>)}</div>
    <svg viewBox="0 0 394 156" role="img" aria-label={lines.map(([label,fn])=>label+' '+display(fn(value))).join(', ')}>
      {grid.map(n=><g key={n}>
        <path className="gridline" d={'M34 '+y(n)+' H378'}/>
        <text x="27" y={y(n)+4} textAnchor="end">{display(n)}</text>
      </g>)}
      {bottom<0 && <path className="gridline" d={'M34 '+y(0)+' H378'}/>}
      {[min,(min+max)/2,max].map(n=><text key={n} x={x(n)} y="151" textAnchor="middle">{display(n)}</text>)}
      <path className="cursor" d={'M'+x(value)+' 12 V132'}/>
      {lines.map(([label,fn],i)=><g key={label} className={'line'+i}>
        <polyline fill="none" stroke="currentColor" strokeWidth="2.5" points={Array.from({length:101},(_,j)=>{
          const n=min+(max-min)*j/100
          return x(n)+','+y(fn(n))
        }).join(' ')}/>
        <circle cx={x(value)} cy={y(fn(value))} r="5.5" fill="currentColor" stroke="#153b33" strokeWidth="2"/>
      </g>)}
    </svg>
    <label>{variable}<input aria-label={variable} type="range" min={min} max={max} step={step}
      value={value} onChange={e=>setValue(Number(e.target.value))}/><output>{value}</output></label>
  </div>
}

function Feedback({result, item}) {
  const {calculation,reasoning,solution} = result
  const passed = calculation && reasoning
  const title = passed ? 'Both correct' : solution ? 'Worked solution' : 'Try again'
  return <section role="status" className="math-feedback">
    <h2>{title}</h2>
    {calculation!==undefined && <div className="checks">
      {[['Calculation',calculation],['Explanation',reasoning]].map(([name,fits])=>
        <span key={name} className={fits?'right':'retry'}>
          {fits?<CircleCheck/>:<CircleAlert/>}{name} {fits?'correct':'incorrect'}
        </span>)}
    </div>}
    {solution ? <>
      <h3>Calculation · {solution.answer}</h3>
      <ol>{solution.steps.map(step=><li key={step}>{step}</li>)}</ol>
      <h3>{item.options[solution.correct]}</h3>
      <p>{solution.explanation}</p>
    </> : <p>{!calculation ? 'Check the formula and intermediate values. Round only at the end.' :
      'Your number is right. Think about what would change if the inputs changed.'}</p>}
  </section>
}

export function MathExercise({item,topic,back,draft,update,settings,apiKey,quiz,next}) {
  const [coach,setCoach] = useState(false)
  const [result,setResult] = useState(null)
  const [busy,setBusy] = useState(false)
  const [error,setError] = useState('')
  const stage = useRef(null)
  const {value='',pick=null,notes=''} = draft
  const finished = !!result?.solution
  function change(patch) {
    if(!('notes' in patch)) {
      setError('')
      setResult(null)
    }
    update({...patch, status:draft.status==='Completed'?'Completed':'Started'})
  }
  async function check(reveal=false) {
    setBusy(true)
    setError('')
    try {
      const report = await post(item.id,'review',{value,pick,reveal,quiz:!!quiz})
      setResult(reveal && result ? {...result,...report} : report)
      if(report.solution) {
        requestAnimationFrame(()=>{
          stage.current.scrollTop = 0
          if(window.innerWidth<=740) stage.current.scrollIntoView({block:'start'})
        })
      } else {
        requestAnimationFrame(()=>{stage.current.scrollTop=stage.current.scrollHeight})
      }
    } catch(e){ setError(e.message) }
    finally {setBusy(false)}
  }
  function retry() {
    setResult(null)
    stage.current.scrollTop = 0
  }
  return <main className="frame studio math-studio">
    <button className="plain back" onClick={back}><ArrowLeft/>{quiz?'Exit math quiz':topic.name}</button>
    <div className="split">
      <aside className="brief paper">
        <div className="read">
          <small className="eyebrow">{quiz || item.subtitle}</small>
          <h1>{item.name}</h1>
          <p>{item.brief}</p>
          <div className="givens">{item.given.map(line=><div key={line}>{line}</div>)}</div>
          {!quiz && <details><summary>Formula hint</summary><p>{item.formula}</p></details>}
          <label className="notes">Scratch work
            <textarea rows="3" maxLength="4000" value={notes} onChange={e=>change({notes:e.target.value})}
              placeholder="Write down your steps…"/>
          </label>
        </div>
        {!quiz && <Tracking draft={draft} update={update}/>}
      </aside>
      <section className="work paper">
        {!quiz && <nav aria-label="Practice tools">
          <button aria-pressed={!coach} onClick={()=>setCoach(false)}><Calculator/> Exercise</button>
          <button disabled={busy} aria-pressed={coach} onClick={()=>setCoach(true)}><MessageSquare/> Coach</button>
        </nav>}
        <div className="stage" ref={stage}>
          {!coach && <>
            {!finished && <form id="attempt" onSubmit={e=>{e.preventDefault(); check()}}>
              <fieldset disabled={busy}>
                <label className="numeric">Your calculation
                  <input type="text" autoComplete="off" value={value} maxLength="64" required
                    placeholder="Decimal or fraction" aria-describedby="precision"
                    onChange={e=>change({value:e.target.value})}/>
                </label>
                <p className="hint" id="precision">Use a fraction like 2/3 or round to three decimal places.</p>
                <fieldset className="math-options">
                  <legend>{item.question}</legend>
                  {item.options.map((choice,i)=><label key={choice} className={pick===i?'chosen':''}>
                    <input type="radio" name="concept" checked={pick===i} onChange={()=>change({pick:i})}/>
                    {choice}
                  </label>)}
                </fieldset>
              </fieldset>
            </form>}
            {finished && <div className="attempt-summary">
              {value.trim() && <p>Your answer <strong>{value}</strong></p>}
              <h3>{item.question}</h3>
              {pick!==null && <p>You chose <strong>{item.options[pick]}</strong></p>}
            </div>}
            {result && <Feedback result={result} item={item}/>}
            {error && <p role="alert">{error}</p>}
          </>}
          {!quiz && <Coach scenario={item} design={{value,pick}} notes={notes} settings={settings} apiKey={apiKey} active={coach}/>}
        </div>
        {!coach && <footer>
          {finished ? <>
            {!quiz && <button onClick={retry}><RotateCcw/> Try again</button>}
            <button className="primary" onClick={()=>next(result.calculation && result.reasoning)}>
              {quiz?'Continue':'Next exercise'}<ArrowRight/>
            </button>
          </> : <>
            {quiz ? <small>One attempt per question</small> :
              <button className="plain" disabled={busy} onClick={()=>check(true)}>Show solution</button>}
            <button className="primary" type="submit" form="attempt" disabled={busy || !value.trim() || pick===null}>
              <Check/>{busy?'Checking…':'Check answer'}
            </button>
          </>}
        </footer>}
      </section>
    </div>
  </main>
}

export function MathQuiz({topics,navigate,shuffle}) {
  const deal = ()=>shuffle(topics).map(topic=>({topic,item:shuffle(topic.cases)[0]}))
  const [round,setRound] = useState(deal)
  const [answers,setAnswers] = useState([])
  const [draft,setDraft] = useState({})
  const index = answers.length
  const back = ()=>navigate('math')
  function next(passed) {
    setAnswers([...answers,passed])
    setDraft({})
  }
  if(index<round.length) return <MathExercise key={round[index].item.id} {...round[index]} draft={draft}
    update={patch=>setDraft({...draft,...patch})} back={back} next={next}
    quiz={'Math quiz · '+(index+1)+' of '+round.length}/>
  const missed = round.filter((_,i)=>!answers[i])
  return <main className="frame quiz">
    <button className="plain" onClick={back}><ArrowLeft/> All math topics</button>
    <section className="paper">
      <small className="eyebrow">Math quiz complete</small>
      <h1>{round.length-missed.length} of {round.length} correct</h1>
      <p>{missed.length?'Revisit these exercises. Each question needs both a calculation and an explanation.':'All calculations and explanations were correct.'}</p>
      <div className="options">{missed.map(({topic,item})=>
        <button key={item.id} onClick={()=>navigate('math/'+topic.id+'/'+item.id)}>{item.name}<ArrowRight/></button>)}</div>
      <button className="primary" onClick={()=>{setRound(deal()); setAnswers([])}}>Try again <RotateCcw/></button>
    </section>
  </main>
}
