import React, { useEffect, useRef, useState } from 'react'
import { ArrowLeft, ArrowRight, Check, CircleCheck, CircleAlert, MessageSquare,
  Play, Send, Sparkles, SquarePen, SlidersHorizontal, ClipboardCheck } from 'lucide-react'

const format = num=>num.toLocaleString('en-US')

export async function post(id, path, body, key) {
  const res = await fetch('/api/scenarios/'+id+'/'+path, {
    method:'POST', headers:{'Content-Type':'application/json', ...(key && {'X-Google-API-Key':key})},
    body:JSON.stringify(body)
  })
  if(!res.headers.get('content-type')?.includes('application/json')) throw new Error('Review service unavailable. Try again.')
  const data = await res.json()
  if(!res.ok) throw new Error(data.error||'Request failed. Try again.')
  return data
}

export function Coach({scenario,design,notes,apiKey,settings,active}) {
  const math = !!scenario.formula
  const [question,type] = useState('')
  const [turns,append] = useState([])
  const [busy,wait] = useState(false)
  const [err,fail] = useState('')
  const log = useRef(null)
  useEffect(()=>{
    if(active && log.current) log.current.scrollTop=log.current.scrollHeight
  },[active,turns,busy])
  async function ask(e) {
    e.preventDefault()
    if(!apiKey) return settings()
    if(busy||!question.trim()) return
    wait(true)
    fail('')
    try {
      const response=await post(scenario.id,'coach',{design,question,notes,history:turns.slice(-6)},apiKey)
      append([...turns,{role:'learner',text:question},{role:'coach',text:response.answer}])
      type('')
    } catch(e){ fail(e.message) }
    finally {wait(false)}
  }
  return <div className="conversation" hidden={!active}>
    <div ref={log} role="log">
      {!turns.length && <><h2>{math?'Talk through the math':'Talk through your design'}</h2>
        <p>{math?'Gemini can help with the formula, your answer and your scratch work.':'Gemini can challenge assumptions using your current choices and notes.'}</p>
        {(math ? ['Give me a hint without the answer.','Explain the intuition behind this formula.','Check my working one step at a time.'] :
          scenario.metric ? ['Role-play the customer. Let me lead discovery.','Challenge my proposed KPI.','Give feedback on my recommendation.'] :
          ['Give me one hint without revealing the answer.','What assumption should I test first?','Interview me about a tradeoff in my design.']).map(q=>
          <button key={q} disabled={busy} onClick={()=>type(q)}>{q}<ArrowRight/></button>)}</>}
      {turns.map(({role,text},i)=><div className={'turn '+role} key={i}><strong>{role==='coach'?'Gemini':'You'}</strong><p>{text}</p></div>)}
      {busy && <p>Asking Gemini…</p>}
    </div>
    <form onSubmit={ask}>
      {err && <p role="alert">{err}</p>}
      <textarea aria-label="Ask the coach" value={question} disabled={busy} maxLength={1500} onChange={e=>type(e.target.value)} placeholder={math?'Why does this formula work?':'How could I simplify this design?'}/>
      <div className="row"><small>Optional AI coaching</small>
        <button className="primary" disabled={busy || (!!apiKey && !question.trim())}>{apiKey?'Send':'Add Gemini key'}<Send/></button></div>
    </form>
  </div>
}

export function Tracking({draft,update}) {
  return <div className="tracking">
    <label>Progress<select value={draft.status||'Not attempted'} onChange={e=>update({status:e.target.value})}>
      {['Not attempted','Started','Completed'].map(v=><option key={v}>{v}</option>)}</select></label>
    <label>Confidence<select value={draft.confidence||''} onChange={e=>update({confidence:e.target.value})}>
      <option value="">Rate yourself</option>{['Unsure','Getting there','Confident'].map(v=><option key={v}>{v}</option>)}</select></label>
  </div>
}

function Review({result,edit,coach}) {
  const {capacity:c,checks,followup}=result
  const count = checks.filter(check=>check.fits).length + Number(c.fits)
  return <div className="review">
    <div className="row"><h2>{count} of {checks.length+1} checks met</h2><button onClick={edit}><SquarePen/> Revise</button></div>
    <p>{checks.length===3?'The rollout check applies this pilot’s agreed thresholds.':'These checks cover the brief’s constraints. Other designs can also work.'}</p>
    <section className={'verdict '+(c.fits?'pass':'miss')}>
      <h3>{c.fits?<CircleCheck/>:<CircleAlert/>}{c.label}</h3>
      {c.reason ? <p>{c.reason}</p> : <>
      <div className="meter"><span style={{width: Math.min(100,c.used/c.available*100)+'%'}}/></div>
      <div className="row"><strong>Required {format(c.used)}</strong><strong>Available {format(c.available)}</strong></div>
      <p>{c.formula} = {format(c[c.computed==='demand'?'used':'available'])}.</p></>}
      <p>{c.advice}</p>
    </section>
    {checks.map(check=><section key={check.label} className={'verdict '+(check.fits?'pass':'miss')}>
      <h3>{check.fits?<CircleCheck/>:<CircleAlert/>}{check.label} · {check.selected.name}</h3>
      <p>{check.selected.reason}</p>
      {!check.fits && <p><strong>Consider {check.suggested.name.toLowerCase()}.</strong> {check.suggested.reason}</p>}
    </section>)}
    <div className="follow"><small className="eyebrow">Interviewer follow-up</small><h3>{followup}</h3>
      <div className="row"><button onClick={edit}>Revise answer</button><button onClick={coach}><Sparkles/> Ask coach</button></div></div>
  </div>
}

export default function Studio({pattern,scenario,back,draft,update,apiKey,settings}) {
  const [view,show]=useState('Design')
  const [result,setResult]=useState(null)
  const [busy,wait]=useState(false)
  const [error,fail]=useState('')
  const sizing = pattern.sizing
  const client = !!scenario.metric
  const [asked,ask] = useState(!!draft.asked)
  const [resultsVisible,reveal] = useState(!!draft.pilot)
  const design = draft.design || {size:sizing.initial, picks:pattern.choices.map(()=>0), surge:false}
  const {size,picks,surge}=design
  const notes = draft.notes || ''
  const panel = useRef(null)
  function change(patch) {
    update({...patch, ...(!draft.status || draft.status==='Not attempted'?{status:'Started'}:{})})
    if(patch.design) setResult(null)
  }
  function adjust(patch) {
    if(client && patch.picks) reveal(false)
    change({design:{...design,...patch}, ...(client && {asked:true, pilot:!patch.picks && resultsVisible})})
  }
  async function run() {
    wait(true)
    fail('')
    try {
      const report = await post(scenario.id,'review',design)
      setResult(report)
      change({})
      show('Review')
    } catch(e) {fail(e.message)}
    finally {wait(false)}
  }
  useEffect(()=>{
    panel.current.scrollTop=0
    if(view==='Review' && window.innerWidth<=740) panel.current.parentElement.scrollIntoView()
  },[view])
  const traffic=scenario.load[0][1]*(surge?1.5:1)
  return <main className="frame studio">
    <button className="plain back" onClick={back}><ArrowLeft/>{pattern.name}</button>
    <div className="split">
      <aside className="brief paper">
        <div className="read">
          <small className="eyebrow">{client?'Customer brief':'Design brief'}</small>
          <h1>{scenario.name}</h1>
          <p>{scenario.brief}</p>
          {client ? <div className="pilot">
            <small className="eyebrow">Pilot agreement</small>
            <h3>{resultsVisible?scenario.metric:asked?'Define success':'Start with discovery'}</h3>
            <p>{resultsVisible?'At least '+scenario.load[1][1]+'% and zero critical incidents before expansion.':asked?'Propose a pilot and select a KPI before comparing your recommendation with the customer’s agreement.':'Ask the customer about their workflow before suggesting a solution.'}</p>
          </div> : <div className="traffic">{scenario.load.map(([label,value])=>
            <div key={label}><strong>{format(value)}</strong><span>{label}</span></div>)}</div>
          }
          <details><summary>What to explain in an interview</summary>
          <p>{client?'Summarize what you heard. Identify the owner, baseline, proposed pilot, decision threshold and a rollback plan.':'Trace a request. Name the bottleneck and estimate its load. Explain one tradeoff and how you would detect a failure.'}</p>
          <p>{pattern.idea}</p></details>
          {client && <label className="notes">Meeting notes
            <textarea rows="4" maxLength="4000" value={notes} onChange={e=>change({notes:e.target.value})}
              placeholder="Write your recommendation, KPI and next step for the customer."/>
          </label>}
        </div>
        <Tracking draft={draft} update={update}/>
      </aside>
      <section className="work paper">
        <nav aria-label="Practice tools">{[['Design',SlidersHorizontal],['Review',ClipboardCheck],['Coach',MessageSquare]].map(([tab,Icon])=>
          <button key={tab} aria-pressed={tab===view} onClick={()=>show(tab)} disabled={(tab==='Review'&&!result)||busy}>
            <Icon/>{client && tab==='Design'?'Meeting':tab}</button>)}</nav>
        <div className="stage" ref={panel}>
          {view==='Design' && <fieldset className="design" disabled={busy}>
            {client ? <><h2>Lead the conversation</h2><p className="hint">Choose an opening question to hear from the customer.</p></> : <>
            <div className="row"><h2>Size your system</h2>
              {pattern.id!=='ann' && <div className="switch">{['Base','+50%'].map((v,i)=><button key={v} aria-pressed={surge===!!i} onClick={()=>adjust({surge:!!i})}>{v}</button>)}</div>}
            </div>
            <div className="flow">
              <div><small>{scenario.load[0][0]}</small><strong>{format(traffic)}</strong></div>
              <ArrowRight/>
              <div><small>{sizing.label}</small><strong>{size}{sizing.unit}</strong></div>
              <ArrowRight/>
              <div><small>{scenario.load[1][0]}</small><strong>{format(scenario.load[1][1])}</strong></div>
            </div>
            <label className="range">{sizing.label}
              <input type="range" min={sizing.values?0:sizing.min} max={sizing.values?sizing.values.length-1:sizing.max}
                value={sizing.values?sizing.values.indexOf(size):size} aria-valuetext={String(size)+sizing.unit}
                onChange={e=>adjust({size:sizing.values?sizing.values[e.target.value]:Number(e.target.value)})}/>
              <output>{size}{sizing.unit}</output>
            </label>
            <p className="hint">{sizing.hint}</p></>}
            {pattern.choices.map((choice,i)=>client && i>0 && !asked ? null : <div key={choice.label} className="policy">
              <h3>{choice.label}</h3>
              <div>{choice.options.map((name,j)=><button key={name} aria-pressed={(!client||asked)&&picks[i]===j} onClick={()=>{
                if(client) ask(true)
                adjust({picks:picks.map((v,k)=>k===i?j:v)})
              }}>
                {name}{(!client||asked)&&picks[i]===j && <Check/>}</button>)}</div>
              {client && i===0 && asked && <section className="pilot" role="status">
                <small className="eyebrow">Customer evidence</small><p>{scenario.evidence}</p>
              </section>}
            </div>)}
            {client && resultsVisible && <div className="policy" role="status">
              <h3>Pilot results</h3>
              <p>{scenario.metric} · {scenario.load[0][1]}% (target ≥ {scenario.load[1][1]}%) · {scenario.incidents} critical {scenario.incidents===1?'incident':'incidents'} (limit 0)</p>
              <div>{['Hold expansion','Expand one cohort'].map((action,i)=><button key={i} aria-pressed={size===i} onClick={()=>adjust({size:i})}>{action}{size===i && <Check/>}</button>)}</div>
            </div>}
            {!client && <label>Design notes
              <textarea rows="3" maxLength="4000" value={notes} onChange={e=>change({notes:e.target.value})}
                placeholder="What tradeoff are you making? How would you handle a failure?"/>
            </label>}
          </fieldset>}
          {view==='Review'&& result && <Review result={result} edit={()=>show('Design')} coach={()=>show('Coach')}/>}
          <Coach scenario={scenario} design={design} notes={notes} settings={settings} apiKey={apiKey} active={view==='Coach'}/>
        </div>
        {view==='Design' && <footer>
          {error?<span role="alert">{error}</span>:<small>{client?(resultsVisible?'Check the rollout decision':'Fictional customer pilot'):'Rule-based checks on capacity and policies'}</small>}
          {client && !resultsVisible ?
            <button className="primary" disabled={!asked} onClick={()=>{
              reveal(true)
              update({pilot:true})
              requestAnimationFrame(()=>{panel.current.scrollTop=panel.current.scrollHeight})
            }}>View pilot results <ArrowRight/></button> :
            <button className="primary" onClick={run} disabled={busy}><Play/>{busy?'Checking…':'Run review'}</button>}
        </footer>}
      </section>
    </div>
  </main>
}
