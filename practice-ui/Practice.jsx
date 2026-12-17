import React, { useState } from 'react'
import { ArrowRight, BookOpen, BrainCircuit, Calculator, ChevronLeft, ChevronRight,
  CircleCheck, CircleDashed, CodeXml, Database, MessagesSquare, Network, Puzzle,
  RotateCcw, Settings2, X } from 'lucide-react'
import './practice.css'

const paths = {
  coding: ['LeetCode', CodeXml],
  'system-design': ['System Design', Network],
  'machine-learning': ['ML Engineering', BrainCircuit],
  fde: ['FDE', MessagesSquare]
}

export function PracticeHeader({ track, home, quiz, inQuiz, math, settings, children }) {
  const [offline, setOffline] = useState('')
  const [label, Icon] = paths[track]

  async function change(next) {
    if (next === track) return home()
    if (track !== 'coding' && next !== 'coding') {
      location.hash = next
      return
    }
    // The two local servers have separate lifecycles. Keep the lesson open on failure.
    const url = next === 'coding' ? 'http://localhost:3101/' : 'http://127.0.0.1:3201/#' + next
    try {
      await fetch(url, { method:'HEAD', mode:'no-cors', cache:'no-store', signal:AbortSignal.timeout(3000) })
      location.assign(url)
    } catch {
      setOffline(next)
    }
  }

  return <header className="topbar"><div className="frame">
    <button className="brand plain" onClick={home} aria-label={label+' home'}>
      <span><Icon/></span>Interview Practice
    </button>
    <nav className="paths" aria-label="Practice paths">
      {Object.entries(paths).map(([id,[name,Mark]])=>
        <button key={id} data-track={id} aria-current={id===track?'page':undefined}
          title={id==='fde'?'Forward Deployed Engineering':name}
          onClick={()=>change(id)}><Mark/>{name}</button>)}
    </nav>
    <div className="compact-path">
      <Icon/>
      <select aria-label="Practice track" value={track} onChange={e=>change(e.target.value)}>
        {Object.entries(paths).map(([id,[name]])=><option key={id} value={id}>{name}</option>)}
      </select>
    </div>
    <nav className="actions" aria-label="App navigation">
      {children}
      <button className="plain" onClick={inQuiz ? home : quiz}>
        {inQuiz ? <><BookOpen/>{math?'Math topics':'Patterns'}</> :
          math ? <><Calculator/>Math quiz</> : <><Puzzle/>Pattern quiz</>}
      </button>
      <button aria-label="AI settings" title="AI settings" onClick={settings}><Settings2/></button>
    </nav>
    {offline && <dialog ref={el=>{if(el && !el.open)el.showModal()}} onCancel={()=>setOffline('')}>
      <div className="row"><h2>Start {paths[offline][0]}</h2><button aria-label="Close" onClick={()=>setOffline('')}><X/></button></div>
      <p>That practice server is unavailable. Run this command from the project folder in a second terminal.</p>
      <code>make {offline==='coding'?'local':offline}</code>
      <p>Keep the current server running to switch back.</p>
      <button className="primary" onClick={()=>change(offline)}>Try again <ArrowRight/></button>
    </dialog>}
  </div></header>
}

export function StepCaption({ step, steps, go }) {
  const last = step===steps.length-1
  return <div className="demo-caption">
    <div className="step-controls">
      <button aria-label="Previous step" onClick={()=>go(step-1)} disabled={!step}><ChevronLeft/></button>
      <span>{step+1}/{steps.length}</span>
      <button aria-label={last?'Replay':'Next step'} onClick={()=>go(last?0:step+1)}>{last?<RotateCcw/>:<ChevronRight/>}</button>
    </div>
    <p aria-live="polite">{steps[step]}</p>
  </div>
}

export function Library({ title, topics, active, select, icons, progress, heading,
  open, badge, busy, section, extra, kind='Pattern', children }) {
  const topic = topics[active]
  const count = t => t.cases.filter(c=>progress[c.id]?.status==='Completed').length
  const completed = topics.reduce((n,t)=>n+count(t),0)
  const total = topics.reduce((n,t)=>n+t.cases.length,0)
  const pad = n => String(n).padStart(2,'0')
  return <main className="library frame">
    <aside className="rail">
      {section}
      <div className="rail-top"><h2>{title}</h2><small>{completed} / {total}</small></div>
      <progress max={total} value={completed} aria-label="Completed exercises"/>
      <select className="topic-picker" aria-label={kind} value={topic.id ?? active} onChange={e=>select(e.target.selectedIndex)}>
        {topics.map((t,i)=><option value={t.id ?? i} key={t.name}>{t.name} · {count(t)}/{t.cases.length}</option>)}
      </select>
      <nav aria-label={kind==='Math topic'?'Math topics':title}>
        {topics.map((t,i)=>{
          const Icon = icons[i]
          return <button key={t.name} aria-current={i===active?'page':undefined} onClick={()=>select(i)}>
            <Icon/>{t.name}<span>{count(t)===t.cases.length ? <CircleCheck/> : count(t)+'/'+t.cases.length}</span></button>
        })}
      </nav>
      <p className="storage"><Database/> Progress saved in this browser</p>
    </aside>
    <section className="lessons">
      <div className="hero">
        <div className="intro">
          <small className="eyebrow">{kind} {pad(active+1)} / {pad(topics.length)}</small>
          <h1>{topic.name}</h1>
          <p>{topic.idea}</p>
        </div>
        {children}
      </div>
      <div className="case-heading"><h2>{heading}</h2><span>{count(topic)} of {topic.cases.length} completed</span></div>
      <div className="cards">{topic.cases.map((c,i)=>{
        const record = progress[c.id]
        return <button key={c.id} disabled={busy} onClick={()=>open(c.id)}>
          <span className="symbol">{badge(c,i)}</span>
          <span className="name">{c.name}<span>{c.subtitle}{record?.confidence && ' · '+record.confidence}</span></span>
          <span className="status" data-value={record?.status}>{record?.status==='Completed'?<CircleCheck/>:<CircleDashed/>}{record?.status||'Not attempted'}</span>
          <ArrowRight/>
        </button>
      })}</div>
      {extra}
    </section>
  </main>
}

export function KeySettings({close,apiKey,save,model, coding=false}) {
  const [draft,edit] = useState(apiKey)
  return <dialog ref={element=>{if(element && !element.open)element.showModal()}} onCancel={close} aria-labelledby="settings-title">
    <div className="row"><h2 id="settings-title">AI coach settings</h2><button aria-label="Close" onClick={close}><X/></button></div>
    <p>Lessons and quizzes work without a key. {coding ? 'Use Gemini for coaching, generating solutions and fetching new problems.' : 'The optional coach uses '+model+'.'}</p>
    <p>{coding ? 'Requests can include your code and recent chat. The local server records model prompts and replies.' : 'Coach requests include the scenario, your work, notes and recent chat.'} Your key stays in this tab’s session storage and is sent through the local backend for AI requests.</p>
    <form onSubmit={e=>{e.preventDefault(); save(draft.trim())}}>
      <label>Gemini API key<input type="password" autoComplete="off" value={draft} onChange={e=>edit(e.target.value)}/></label>
      <div className="row"><a href="https://aistudio.google.com/apikey" rel="noreferrer" target="_blank">Get a key ↗</a>
      {apiKey && <button type="button" onClick={()=>save('')}>Clear key</button>}
      <button className="primary" disabled={!draft.trim()}>Save key</button></div>
    </form>
  </dialog>
}
