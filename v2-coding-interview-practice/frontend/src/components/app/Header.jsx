import { Link } from 'react-router-dom'

export default function Header({ onOpenSettings, hasApiKey, children }) {
  return (
    <header className="runner-header workspace-header">
      <div className="workspace-brand">
        <span className="workspace-brand-mark" aria-hidden="true">&lt;/&gt;</span>
        <div><h1>Coding Interview Practice</h1><p>Pattern-based interview prep</p></div>
      </div>
      {children}
      <nav aria-label="Workspace navigation">
        <span className={`workspace-key-status ${hasApiKey ? 'ready' : ''}`}><span aria-hidden="true" />{hasApiKey ? 'Gemini key set' : 'Gemini optional'}</span>
        <Link to="/admin">Admin</Link>
        <button className="secondary" onClick={onOpenSettings}>Settings</button>
      </nav>
    </header>
  )
}
