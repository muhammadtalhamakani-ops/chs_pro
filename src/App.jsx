import { useState } from 'react'
import Login from './Login'
import Dashboard from './Dashboard'
import ComplaintRegister from './ComplaintRegister'

function App() {
  const [view, setView] = useState('login')
  const [authToken, setAuthToken] = useState('')
  const databaseEnabled = import.meta.env.VITE_ENABLE_MONGODB === 'true'

  if (window.location.pathname === '/complaint-register') {
    return <ComplaintRegister />
  }

  async function handleSignIn(credentials) {
    if (!databaseEnabled) {
      window.setTimeout(() => setView('dashboard'), 1500)
      return
    }

    const response = await fetch('/api/auth/login', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(credentials),
    })

    const data = await response.json()
    if (!response.ok) throw new Error(data.error || 'Unable to sign in.')
    setAuthToken(data.token)
    window.setTimeout(() => setView('dashboard'), 1500)
  }

  if (view === 'dashboard') {
    return <Dashboard authToken={authToken} onLogout={() => { setAuthToken(''); setView('login') }} />
  }

  return <Login onSignIn={handleSignIn} />
}

export default App
