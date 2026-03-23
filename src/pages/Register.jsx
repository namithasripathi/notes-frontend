import { useState } from 'react'
import { useNavigate, Link } from 'react-router-dom'

const DEPTS = ['CSE','ECE','MECH','CIVIL','EEE','IT','MBA']
const SEMS  = ['1','2','3','4','5','6','7','8']

export default function Register() {
  const navigate = useNavigate()
  const [form,    setForm]    = useState({ name:'', email:'', password:'', confirm:'', department:'CSE', semester:'1' })
  const [error,   setError]   = useState('')
  const [success, setSuccess] = useState('')
  const [loading, setLoading] = useState(false)

  const onChange = e => setForm({ ...form, [e.target.name]: e.target.value })

  const handleSubmit = async (e) => {
    e.preventDefault()
    setError(''); setSuccess('')

    if (!form.name || !form.email || !form.password) { setError('Please fill all required fields.'); return }
    if (form.password.length < 6) { setError('Password must be at least 6 characters.'); return }
    if (form.password !== form.confirm) { setError('Passwords do not match.'); return }

    setLoading(true)
    try {
      const res = await fetch('http://localhost:8080/auth/register', {
        method:  'POST',
        headers: { 'Content-Type': 'application/json' },
        body:    JSON.stringify({
          name:       form.name.trim(),
          email:      form.email.trim().toLowerCase(),
          password:   form.password,
          department: form.department,
          semester:   form.semester
        })
      })
      const msg = await res.text()
      if (res.ok) {
        setSuccess('Registration successful! Redirecting to login...')
        setTimeout(() => navigate('/'), 2000)
      } else {
        setError(msg || 'Registration failed.')
      }
    } catch {
      setError('Cannot connect to server. Please start the Spring Boot backend.')
    } finally {
      setLoading(false)
    }
  }

  return (
    <div className="auth-page">

      {/* Left Panel */}
      <div className="auth-left">
        <div className="big-icon">📚</div>
        <h1>Join the Notes Community</h1>
        <p>Register now and get access to hundreds of notes shared by your college peers across all subjects and semesters.</p>
        <ul className="features">
          <li><span className="check">✓</span> Free registration</li>
          <li><span className="check">✓</span> Upload unlimited notes</li>
          <li><span className="check">✓</span> Access all shared notes</li>
          <li><span className="check">✓</span> Search by subject & department</li>
          <li><span className="check">✓</span> View & download PDFs</li>
        </ul>
      </div>

      {/* Right Form */}
      <div className="auth-right">
        <div className="auth-form-box">

          <div className="form-logo">
            <span>📚</span>
            <h2>Notes Portal</h2>
          </div>

          <h2 className="form-heading">Create Account</h2>
          <p className="form-subtext">
            Already registered? <Link to="/">Login here</Link>
          </p>

          <form onSubmit={handleSubmit}>
            {error   && <div className="alert-error">⚠ {error}</div>}
            {success && <div className="alert-success">✓ {success}</div>}

            <div className="form-group">
              <label>Full Name *</label>
              <input type="text" name="name" placeholder="Enter your full name"
                value={form.name} onChange={onChange} />
            </div>

            <div className="form-group">
              <label>Email Address *</label>
              <input type="email" name="email" placeholder="Enter your email address"
                value={form.email} onChange={onChange} />
            </div>

            <div className="grid-2">
              <div className="form-group">
                <label>Department</label>
                <select name="department" value={form.department} onChange={onChange}>
                  {DEPTS.map(d => <option key={d}>{d}</option>)}
                </select>
              </div>
              <div className="form-group">
                <label>Semester</label>
                <select name="semester" value={form.semester} onChange={onChange}>
                  {SEMS.map(s => <option key={s} value={s}>Semester {s}</option>)}
                </select>
              </div>
            </div>

            <div className="form-group">
              <label>Password *</label>
              <input type="password" name="password" placeholder="Minimum 6 characters"
                value={form.password} onChange={onChange} />
            </div>

            <div className="form-group">
              <label>Confirm Password *</label>
              <input type="password" name="confirm" placeholder="Re-enter your password"
                value={form.confirm} onChange={onChange} />
            </div>

            <button className="btn-submit" type="submit" disabled={loading}>
              {loading ? 'Registering...' : 'Create Account →'}
            </button>
          </form>
        </div>
      </div>
    </div>
  )
}
