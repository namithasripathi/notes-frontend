import { useState } from 'react'
import { useNavigate, Link } from 'react-router-dom'

export default function Login() {
  const navigate = useNavigate()
  const [email,    setEmail]    = useState('')
  const [password, setPassword] = useState('')
  const [error,    setError]    = useState('')
  const [loading,  setLoading]  = useState(false)

  const handleSubmit = async (e) => {
    e.preventDefault()
    setError('')

    /* Basic validation */
    if (!email.trim())    { setError('Please enter your email address.'); return }
    if (!password.trim()) { setError('Please enter your password.'); return }

    setLoading(true)
    try {
      const res = await fetch('http://localhost:8080/auth/login', {
        method:  'POST',
        headers: { 'Content-Type': 'application/json' },
        body:    JSON.stringify({ email: email.trim(), password: password.trim() })
      })

      const msg = await res.text()

      if (res.ok && msg === 'Login Success') {
        /* Save user info */
        localStorage.setItem('user_email', email.trim())
        localStorage.setItem('user_name',  email.trim().split('@')[0])
        /* Go to dashboard */
        navigate('/dashboard')
      } else {
        /* Show exact error from server */
        setError(msg || 'Login failed. Please try again.')
      }

    } catch (err) {
      setError('Cannot connect to server. Make sure Spring Boot is running on port 8080.')
    } finally {
      setLoading(false)
    }
  }

  return (
    <div className="auth-page">

      {/* Left Panel */}
      <div className="auth-left">
        <div className="big-icon">📚</div>
        <h1>College Notes Sharing Portal</h1>
        <p>A centralized platform for students to upload, share and access academic notes anytime, anywhere.</p>
        <ul className="features">
          <li><span className="check">✓</span> Upload and share PDF notes</li>
          <li><span className="check">✓</span> Access notes by subject &amp; semester</li>
          <li><span className="check">✓</span> View notes directly in browser</li>
          <li><span className="check">✓</span> Download for offline study</li>
          <li><span className="check">✓</span> Secure login for every student</li>
        </ul>
      </div>

      {/* Right Form */}
      <div className="auth-right">
        <div className="auth-form-box">

          <div className="form-logo">
            <span>📚</span>
            <h2>Notes Portal</h2>
          </div>

          <h2 className="form-heading">Welcome Back</h2>
          <p className="form-subtext">
            No account yet? <Link to="/register">Register here</Link>
          </p>

          <form onSubmit={handleSubmit} noValidate>
            {error && <div className="alert-error">⚠ {error}</div>}

            <div className="form-group">
              <label>Email Address</label>
              <input
                type="email"
                placeholder="Enter your registered email"
                value={email}
                onChange={e => setEmail(e.target.value)}
                autoComplete="email"
                autoFocus
              />
            </div>

            <div className="form-group">
              <label>Password</label>
              <input
                type="password"
                placeholder="Enter your password"
                value={password}
                onChange={e => setPassword(e.target.value)}
                autoComplete="current-password"
              />
            </div>

            <button className="btn-submit" type="submit" disabled={loading}>
              {loading ? 'Logging in...' : 'Login →'}
            </button>
          </form>

          <div style={{marginTop:'20px', padding:'14px', background:'#f8f9fa', borderRadius:'8px', fontSize:'13px', color:'#636e72', lineHeight:'1.7'}}>
            <strong>⚠ Before logging in make sure:</strong><br/>
            1. Spring Boot backend is running on port 8080<br/>
            2. You have registered an account first<br/>
            3. Use the same email and password you registered with
          </div>
        </div>
      </div>
    </div>
  )
}

