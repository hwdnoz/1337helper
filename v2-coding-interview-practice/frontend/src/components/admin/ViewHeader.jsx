import { useNavigate } from 'react-router-dom'

export default function ViewHeader({ title, description, onLogout, children }) {
  const navigate = useNavigate()
  return (
    <header className="runner-header admin-header">
      <div><h1>{title}</h1><p className="admin-description">{description}</p></div>
      <nav aria-label="Page navigation">
        {children}
        <button className="secondary" onClick={() => navigate('/admin')}>Admin</button>
        <button className="secondary" onClick={() => navigate('/')}>Coding Interview Practice</button>
        <button className="secondary" onClick={() => { onLogout(); navigate('/login') }}>Log out</button>
      </nav>
    </header>
  )
}
