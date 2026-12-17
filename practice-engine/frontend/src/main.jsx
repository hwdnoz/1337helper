import React, { useEffect, useState } from 'react'
import { createRoot } from 'react-dom/client'
import { ArrowRight, ArrowLeft, ArrowUpRight,
  Network, Layers3, Database, GitFork, ListOrdered, Copy, Gauge, Search, Server,
  ArrowDownUp, RotateCcw, Link, ShoppingBag, UserRound, Radio, Headphones,
  Mail, Receipt, Image, Activity, Building, Truck, Wallet, Heart, Music, Puzzle, CircleCheck,
  UserPlus, FileDown, Library as LibraryIcon, Package, FileText, UsersRound,
  ChartNoAxesCombined, Workflow, BookOpenCheck, ListChecks, Box, MessagesSquare,
  ChartSpline, Sigma, TrendingDown, Scale, Dices, MoveUpRight, Target } from 'lucide-react'
import '@fontsource-variable/dm-sans/index.css'
import { KeySettings, Library, PracticeHeader, StepCaption } from '@practice/Practice'
import Studio from './Studio'
import './style.css'
import { MathExercise, MathPlot, MathQuiz } from './MathPractice'

const patternIcons = [Layers3, GitFork, ListOrdered, Database, Copy, Gauge, Search]
const topicIcons = {
  'system-design':patternIcons,
  'machine-learning':[Database,Network,RotateCcw,Box,Search,UsersRound,Activity],
  math:[ChartSpline,Sigma,TrendingDown,Scale,Dices,MoveUpRight,Target],
  fde:[MessagesSquare,ChartNoAxesCombined,ListChecks,Workflow,UsersRound,BookOpenCheck,Activity]
}
const caseIcons = [Link, ShoppingBag, UserRound, Wallet, Radio, Headphones, Mail, Receipt,
  Image, Activity, Building, Truck, ArrowDownUp, Heart, Music, UserPlus, FileDown,
  LibraryIcon, Package, FileText]
const storage = 'interview-practice.1'
const keyName = 'interview-practice.gemini'
const read = (key, session = false) => {
  try { return JSON.parse((session ? sessionStorage : localStorage).getItem(key)) } catch { return null }
}
function Walkthrough({ pattern }) {
  const [step, go] = useState(0)
  const branched = ['balance', 'replica', 'shard', 'rate'].includes(pattern.id)
  const icons = pattern.id==='vectors' ? [FileText,Copy,Layers3,Database] :
    pattern.sizing.label==='Rollout' ? [Headphones,Search,Puzzle,CircleCheck] :
    [UserRound, Server, patternIcons[['cache','balance','queue','shard','replica','rate','index'].indexOf(pattern.id)] || Layers3, Database]
  const points = branched ? [[50,85],[205,85],[383,37],[383,134]] : [[50,84],[169,84],[288,84],[407,84]]
  const paths = branched ? ['M80 85 H175','M235 85 H265 Q285 85 285 65 V57 Q285 37 305 37 H353','M235 85 H265 Q285 85 285 105 V114 Q285 134 305 134 H353']
    : ['M80 84 H139','M199 84 H258','M318 84 H377']
  return <div className="walkthrough">
    <svg viewBox="0 0 460 185" role="img" aria-label={pattern.nodes.join(', ')}>
      {paths.map((path,i) => <g key={i} className={step === i ? 'hot' : ''}>
        <path className="wire" d={path}/>
        {step === i && <circle className="pulse" r="4"><animateMotion dur="1.7s" repeatCount="indefinite" path={path}/></circle>}
      </g>)}
      {points.map(([x,y],i) => {
        const Icon = branched && i > 1 ? (pattern.id === 'rate' && i === 3 ? RotateCcw : Server) : icons[i]
        return <g key={i} transform={'translate('+x+' '+y+')'} className={i === step+1 ? 'node current' : 'node'}>
          <rect x="-29" y="-29" width="58" height="58" rx="13"/>
          <Icon x={-13} y={-13} size={26} strokeWidth={1.7}/>
          <text textAnchor="middle" y={47}>{pattern.nodes[i]}</text>
        </g>
      })}
    </svg>
    <StepCaption steps={pattern.steps} step={step} go={go}/>
  </div>
}

function LibraryView({ patterns, active, progress, navigate, track, math }) {
  const pattern = patterns[active]
  const icons = math ? topicIcons.math : topicIcons[track]
  const prefix = math ? 'math/' : ''
  const title = math ? 'ML math' : track==='fde' ? 'Client skills' : track==='machine-learning' ? 'ML patterns' : 'Design patterns'
  const section = track==='machine-learning' && <div className="ml-section" role="group" aria-label="ML section">
    <button aria-pressed={!math} onClick={()=>navigate('')}>Systems</button>
    <button aria-pressed={math} onClick={()=>navigate('math')}>Math &amp; losses</button>
  </div>
  const topics = patterns.map(p=>({...p, cases:p.cases.map(c=>({...c,
    subtitle:c.subtitle || c.metric || c.load[0][1].toLocaleString('en-US')+' '+c.load[0][0].toLowerCase()
  }))}))
  return <Library title={title} topics={topics} active={active} select={i=>navigate(prefix+patterns[i].id)}
    icons={icons} progress={progress} heading={math?'Practice questions':'Practice scenarios'}
    kind={math?'Math topic':track==='fde'?'Skill':'Pattern'} section={section}
    open={id=>navigate(prefix+pattern.id+'/'+id)} badge={(_,i)=>{
      const Icon = track==='system-design' ? caseIcons[active*3+i] : icons[active]
      return <Icon/>
    }}>
    {math ? <MathPlot key={pattern.id} topic={pattern.id}/> : <Walkthrough key={pattern.id} pattern={pattern}/>}
  </Library>
}

function shuffle(list) {
  const copy = [...list]
  for (let i=copy.length-1;i>0;i--) {
    const j = Math.floor(Math.random()*(i+1))
    ;[copy[i],copy[j]]=[copy[j],copy[i]]
  }
  return copy
}

function Quiz({patterns,navigate}) {
  function deal() {
    return shuffle(patterns).map((pattern,i) => {
      const scenario = shuffle(pattern.cases)[0]
      const [prompt,explanation] = i<4 ? pattern.quiz : [scenario.brief, pattern.idea]
      return {pattern,prompt,explanation}
    })
  }
  const [round,setRound] = useState(deal)
  const [answers,answer] = useState([])
  const [index,next] = useState(0)
  const item = round[index]
  const missed = round.filter((q,i)=>answers[i] && answers[i] !== q.pattern)
  const picked = answers[index]
  return <main className="quiz frame">
    <button className="plain" onClick={()=>navigate('')}><ArrowLeft/> All patterns</button>
    <section className="paper">
      {item ? <>
        <small className="eyebrow">Pattern quiz · {index+1} of {round.length}</small>
        <h1>Which pattern fits best?</h1>
        <p className="question">{item.prompt}</p>
        <div className="options">{patterns.map(p=>
          <button key={p.id} disabled={!!picked} className={!picked?'':p===item.pattern?'correct':p===picked?'wrong':''}
            onClick={()=>answer([...answers,p])}>{p.name}</button>)}</div>
        {picked && <div role="status"><h3>{picked===item.pattern?'Correct':'Best fit'} · {item.pattern.name}</h3>
          <p>{item.explanation}</p>
          <button className="primary" onClick={()=>next(index+1)}>{index===6?'View results':'Next question'} <ArrowRight/></button>
        </div>}
      </> : <>
        <small className="eyebrow">Quiz complete</small><h1>{7-missed.length} of 7 recognized</h1>
        <p>{missed.length ? 'Revisit the patterns you missed.' : 'You recognized every pattern. Try a new mix of scenarios.'}</p>
        <div className="options">{missed.map(({pattern})=><button key={pattern.id} onClick={()=>navigate(pattern.id)}>{pattern.name}<ArrowUpRight/></button>)}</div>
        <button className="primary" onClick={()=>{setRound(deal()); answer([]); next(0)}}>Try again <RotateCcw/></button>
      </>}
    </section>
  </main>
}

function App() {
  const [catalog,load] = useState(null)
  const [error,fail] = useState(false)
  const [route,setRoute] = useState(location.hash.slice(1))
  const [settings,show] = useState(false)
  const [apiKey,key] = useState(()=>read(keyName,true)||'')
  const [progress,setProgress] = useState(()=>read(storage)||{})
  const [warning,warn] = useState('')
  useEffect(()=>{
    fetch('/api/patterns').then(r=>r.json()).then(load).catch(()=>fail(true))
    const update = ()=>{ setRoute(location.hash.slice(1)); window.scrollTo(0,0) }
    window.addEventListener('hashchange', update)
    return ()=>window.removeEventListener('hashchange',update)
  },[])
  useEffect(()=>{
    try { localStorage.setItem(storage,JSON.stringify(progress)) }
    catch { warn('Browser storage unavailable. Your work lasts until reload.') }
  },[progress])
  function save(value) {
    try {
      if(value) sessionStorage.setItem(keyName,JSON.stringify(value))
      else sessionStorage.removeItem(keyName)
    } catch { warn('Session storage unavailable. The key lasts until reload.') }
    key(value)
    show(false)
  }
  const [requested,...path] = route.split('/')
  const track = catalog && Object.hasOwn(catalog.tracks, requested) ? requested : catalog?.default
  const selected = catalog?.tracks[track]
  useEffect(()=>{if(selected) document.title=selected.name+' Practice'},[selected])
  const navigate = path=>{ location.hash=track+(path?'/'+path:'') }
  if(!catalog) return <main data-track="system-design" className="practice frame waiting">{error ? 'Unable to load lessons. Start the backend with make system-design and refresh.' : 'Loading patterns…'}</main>
  const math = track==='machine-learning' && path[0]==='math'
  const [current,slug] = math ? path.slice(1) : path
  const patterns = math ? selected.math : selected.patterns
  const {model} = catalog
  const active = Math.max(0,patterns.findIndex(p=>p.id===current))
  const pattern = patterns[active]
  const scenario = pattern.cases.find(c=>c.id===slug)
  function nextMath() {
    const index = pattern.cases.indexOf(scenario)+1
    const next = pattern.cases[index] ? pattern : patterns[(active+1)%patterns.length]
    navigate('math/'+next.id+'/'+(pattern.cases[index] || next.cases[0]).id)
  }
  function update(patch) {
    setProgress(prev=>({...prev,[slug]:{...prev[slug],...patch}}))
  }
  const base = math ? 'math' : ''
  return <div className="practice" data-track={track}>
    <PracticeHeader track={track} home={()=>navigate(base)} quiz={()=>navigate(math?'math/quiz':'quiz')}
      inQuiz={current==='quiz'} math={math} settings={()=>show(true)}/>
    {warning && <div role="alert">{warning}</div>}
    {math && current==='quiz' ? <MathQuiz topics={patterns} navigate={navigate} shuffle={shuffle}/> :
      current==='quiz' ? <Quiz key={track} patterns={patterns} navigate={navigate}/> :
      math && scenario ? <MathExercise key={slug} item={scenario} topic={pattern} back={()=>navigate('math/'+pattern.id)}
        draft={progress[slug]||{}} update={update} apiKey={apiKey} settings={()=>show(true)} next={nextMath}/> :
      scenario ? <Studio key={slug} scenario={scenario} pattern={pattern} back={()=>navigate(pattern.id)}
        draft={progress[slug]||{}} update={update} apiKey={apiKey} settings={()=>show(true)}/> :
      <LibraryView patterns={patterns} active={active} progress={progress} navigate={navigate} track={track} math={math}/>}
    {settings && <KeySettings close={()=>show(false)} save={save} apiKey={apiKey} model={model}/>}
  </div>
}

createRoot(document.getElementById('root')).render(<App/>)
