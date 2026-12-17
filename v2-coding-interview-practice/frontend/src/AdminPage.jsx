import { useState, useEffect } from 'react'
import { useNavigate } from 'react-router-dom'
import AdminControls from './components/admin/AdminControls'
import SettingsModal from './components/app/SettingsModal'
import AdminHeader from './components/admin/AdminHeader'
import PromptEditorModal from './components/admin/PromptEditorModal'
import './styles/admin.css'
import { API_URL } from './config'

const AVAILABLE_MODELS = ['gemini-2.5-flash', 'gemini-2.5-flash-lite']
const money = value => '$' + value.toFixed(5)

export default function AdminPage({ onLogout }) {
  const navigate = useNavigate()
  const [entries, setEntries] = useState(null)
  const [error, setError] = useState('')
  const [data, setData] = useState({ prompts: [] })
  const [settings, setSettings] = useState({ currentModel: '' })
  const [settingsOpen, setSettingsOpen] = useState(false)
  const [ui, setUi] = useState({ selectedPrompt: null, editedPromptContent: '', savingPrompt: false })

  async function refresh() {
    setError('')
    loadCurrentModel()
    loadPrompts()
    try {
      const response = await fetch(API_URL + '/api/cache/entries')
      const result = await response.json()
      if (!result.success) throw new Error()
      setEntries(result.entries)
    } catch {
      setError('Could not load saved problems. Check the Python service and refresh.')
    }
  }
  useEffect(() => { refresh() }, [])

  const loadCurrentModel = async () => {
    try {
      const res = await fetch(`${API_URL}/api/current-model`)
      const responseData = await res.json()

      if (responseData.success) {
        setSettings(prev => ({ ...prev, currentModel: responseData.model }))
      }
    } catch (error) {
      console.error('Failed to load current model:', error)
    }
  }

  const changeModel = async (model) => {
    try {
      const res = await fetch(`${API_URL}/api/current-model`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ model })
      })
      const responseData = await res.json()

      if (responseData.success) {
        setSettings(prev => ({ ...prev, currentModel: responseData.model }))
        alert(`Model changed to ${responseData.model}`)
      }
    } catch (error) {
      console.error('Failed to change model:', error)
      alert('Failed to change model')
    }
  }

  const loadPrompts = async () => {
    try {
      const res = await fetch(`${API_URL}/api/prompts`)
      const responseData = await res.json()
      if (responseData.success) {
        setData(prev => ({ ...prev, prompts: responseData.prompts }))
      }
    } catch (error) {
      console.error('Failed to load prompts:', error)
    }
  }

  const openPromptEditor = async (promptName) => {
    try {
      const res = await fetch(`${API_URL}/api/prompts/${promptName}`)
      const responseData = await res.json()
      if (responseData.success) {
        setUi(prev => ({
          ...prev,
          selectedPrompt: { name: promptName, content: prev.editedPromptContent, source: 'memory', is_edited: true },
          editedPromptContent: responseData.prompt.content
        }))
      }
    } catch (error) {
      console.error('Failed to load prompt:', error)
    }
  }

  const savePrompt = async () => {
    if (!ui.selectedPrompt) return
    setUi(prev => ({ ...prev, savingPrompt: true }))
    try {
      const res = await fetch(`${API_URL}/api/prompts/${ui.selectedPrompt.name}`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ content: ui.editedPromptContent })
      })
      const responseData = await res.json()
      if (responseData.success) {
        alert('Prompt saved!')
        setUi(prev => ({
          ...prev,
          selectedPrompt: { ...ui.selectedPrompt, content: prev.editedPromptContent, source: 'memory', is_edited: true }
        }))
        loadPrompts()
      } else {
        alert('Failed to save: ' + responseData.error)
      }
    } catch (error) {
      console.error('Failed to save prompt:', error)
      alert('Failed to save prompt')
    } finally {
      setUi(prev => ({ ...prev, savingPrompt: false }))
    }
  }

  const resetPrompt = async () => {
    if (!ui.selectedPrompt || !confirm('Reset to default?')) return
    try {
      const res = await fetch(`${API_URL}/api/prompts/${ui.selectedPrompt.name}`, {
        method: 'DELETE'
      })
      const responseData = await res.json()
      if (responseData.success) {
        alert('Reset to default!')
        setUi(prev => ({
          ...prev,
          selectedPrompt: { name: ui.selectedPrompt.name, content: responseData.content, is_edited: false, source: 'default' },
          editedPromptContent: responseData.content
        }))
        loadPrompts()
      } else {
        alert('Failed to reset: ' + responseData.error)
      }
    } catch (error) {
      console.error('Failed to reset prompt:', error)
      alert('Failed to reset prompt')
    }
  }

  const closePromptEditor = () => {
    setUi(prev => ({ ...prev, selectedPrompt: null, editedPromptContent: '' }))
  }

  return <main className="app admin-page">
    <AdminHeader onRefresh={refresh} navigate={navigate} onLogout={onLogout} onOpenSettings={() => setSettingsOpen(true)} />
    <SettingsModal isOpen={settingsOpen} onClose={() => setSettingsOpen(false)} />
    <section className="admin-section problem-cache">
      <h2>Problem cache</h2>
      <p className="admin-description">Each saved Gemini problem includes its statement and ten cases. The 21 built-in problems need no API call and don’t count toward savings.</p>
      {error && <p role="alert">{error}</p>}
      {!error && !entries && <p>Loading…</p>}
      {entries && <>
        <div className="admin-stats-grid">{[
          ['Saved problems', entries.length],
          ['Requests avoided', entries.reduce((sum, row) => sum + row.reuses, 0)],
          ['Estimated savings', money(entries.reduce((sum, row) => sum + row.savings, 0))]
        ].map(([label, value]) => <div className="stat-card" key={label}><div className="stat-label">{label}</div><strong className="stat-value">{value}</strong></div>)}</div>
        {entries.length === 0 && <p className="admin-description">Get a problem from Gemini to save the first entry.</p>}
        {entries.map(row => <div className="cache-line" key={row.number}>
          <strong>#{row.number} · {row.title}</strong><span>{row.reuses} {row.reuses === 1 ? 'reuse' : 'reuses'}</span><span>{money(row.savings)} saved</span>
        </div>)}
        <details><summary>How savings are estimated</summary>
          <p>Each reuse counts the original generation’s token cost at standard paid text rates. Per million tokens, Flash 2.5 uses $0.30 input and $2.50 output, and Flash-Lite 2.5 uses $0.10 and $0.40. Missing token counts use roughly four characters per token. Free tiers and discounts can reduce actual savings. <a href="https://ai.google.dev/gemini-api/docs/pricing" target="_blank" rel="noreferrer">Gemini pricing ↗</a></p>
          {entries.some(row => row.unpriced) && <p>Reuses with unknown model pricing are excluded from the dollar estimate.</p>}
        </details>
      </>}
    </section>
    <AdminControls currentModel={settings.currentModel} availableModels={AVAILABLE_MODELS}
      prompts={data.prompts.filter(prompt => prompt.name !== 'test_case_generation')}
      onModelChange={changeModel} onPromptSelect={openPromptEditor} />
    {ui.selectedPrompt && <PromptEditorModal prompt={ui.selectedPrompt} editedContent={ui.editedPromptContent}
      saving={ui.savingPrompt} onContentChange={value => setUi(prev => ({ ...prev, editedPromptContent: value }))}
      onSave={savePrompt} onReset={resetPrompt} onClose={closePromptEditor} />}
  </main>
}
