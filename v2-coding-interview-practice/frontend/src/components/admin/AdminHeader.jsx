export default function AdminHeader({ onRefresh, navigate, onLogout, onOpenSettings }) {
  return (
    <header className="runner-header admin-header">
      <div><h1>Coding Interview Practice</h1><p className="admin-description">Administration</p></div>
      <nav aria-label="Admin navigation">
        <button className="secondary" onClick={onRefresh}>Refresh</button>
        <button className="secondary" onClick={onOpenSettings}>API key</button>
        <button className="secondary" onClick={() => navigate('/')}>Coding Interview Practice</button>
        <button className="secondary" onClick={() => { onLogout(); navigate('/login') }}>Log out</button>
      </nav>
    </header>
  )
}
