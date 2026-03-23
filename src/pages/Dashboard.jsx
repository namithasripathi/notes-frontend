import { useState, useEffect, useRef } from 'react'
import { useNavigate } from 'react-router-dom'

const API   = 'http://localhost:8080'
const DEPTS = ['CSE','ECE','MECH','CIVIL','EEE','IT','MBA']
const SEMS  = ['1','2','3','4','5','6','7','8']

export default function Dashboard() {
  const navigate  = useNavigate()
  const fileRef   = useRef()

  const userEmail = localStorage.getItem('user_email') || ''
  const userName  = localStorage.getItem('user_name')  || 'Student'
  const userInit  = userName.charAt(0).toUpperCase()

  /* ── STATE ── */
  const [notes,     setNotes]     = useState([])
  const [loading,   setLoading]   = useState(true)
  const [activeTab, setActiveTab] = useState('all')
  const [search,    setSearch]    = useState('')
  const [deptF,     setDeptF]     = useState('')
  const [semF,      setSemF]      = useState('')
  const [pdfFile,   setPdfFile]   = useState(null)
  const [uploading, setUploading] = useState(false)
  const [viewer,    setViewer]    = useState(null)
  const [toasts,    setToasts]    = useState([])
  const [form,      setForm]      = useState({
    title:'', subject:'', department:'CSE', semester:'1', unit:''
  })

  /* ── LOAD NOTES ── */
  const loadNotes = async () => {
    setLoading(true)
    try {
      const res  = await fetch(`${API}/notes`)
      const data = await res.json()
      setNotes(data)
    } catch {
      toast('Cannot connect to server. Start Spring Boot on port 8080.', 'err')
    } finally {
      setLoading(false)
    }
  }

  useEffect(() => { loadNotes() }, [])

  /* ── TOAST ── */
  const toast = (msg, type = 'ok') => {
    const id = Date.now()
    setToasts(t => [...t, { id, msg, type }])
    setTimeout(() => setToasts(t => t.filter(x => x.id !== id)), 3500)
  }

  /* ── FILE SELECT ── */
  const onFileSelect = (e) => {
    const file = e.target.files[0]
    if (!file) return
    if (!file.name.toLowerCase().endsWith('.pdf')) {
      toast('Only PDF files are allowed.', 'err')
      e.target.value = ''; return
    }
    if (file.size > 50 * 1024 * 1024) {
      toast('File too large. Maximum 50 MB.', 'err')
      e.target.value = ''; return
    }
    setPdfFile(file)
    if (!form.title)
      setForm(f => ({ ...f, title: file.name.replace(/\.pdf$/i,'').replace(/[_-]+/g,' ').trim() }))
  }

  /* ── UPLOAD ── */
  const handleUpload = async (e) => {
    e.preventDefault()
    if (!pdfFile)      { toast('Please choose a PDF file first.', 'err'); return }
    if (!form.title)   { toast('Please enter the note title.', 'err');    return }
    if (!form.subject) { toast('Please enter the subject name.', 'err');  return }

    setUploading(true)
    try {
      const fd = new FormData()
      fd.append('file',        pdfFile)
      fd.append('title',       form.title.trim())
      fd.append('subject',     form.subject.trim())
      fd.append('department',  form.department)
      fd.append('semester',    form.semester)
      fd.append('unit',        form.unit.trim() || 'General')
      fd.append('authorName',  userName)
      fd.append('authorEmail', userEmail)

      const res = await fetch(`${API}/notes/upload`, { method:'POST', body:fd })
      if (res.ok) {
        toast('Note uploaded successfully! ✓')
        setPdfFile(null)
        if (fileRef.current) fileRef.current.value = ''
        setForm({ title:'', subject:'', department:'CSE', semester:'1', unit:'' })
        loadNotes()
      } else {
        const msg = await res.text()
        toast(msg || 'Upload failed.', 'err')
      }
    } catch {
      toast('Cannot connect to server.', 'err')
    } finally {
      setUploading(false)
    }
  }

  /* ── VIEW PDF ── */
  const handleView = async (note) => {
    try {
      const res  = await fetch(`${API}/notes/view/${note.id}`)
      if (!res.ok) { toast('File not found on server.', 'err'); return }
      const blob = await res.blob()
      const url  = URL.createObjectURL(new Blob([blob], { type:'application/pdf' }))
      setViewer({ url, name: note.fileName || note.title + '.pdf' })
    } catch { toast('Cannot open file.', 'err') }
  }

  /* ── DOWNLOAD ── */
  const handleDownload = async (note) => {
    try {
      const res  = await fetch(`${API}/notes/download/${note.id}`)
      if (!res.ok) { toast('File not found on server.', 'err'); return }
      const blob = await res.blob()
      const url  = URL.createObjectURL(blob)
      const a    = document.createElement('a')
      a.href = url; a.download = note.fileName || note.title + '.pdf'
      document.body.appendChild(a); a.click(); document.body.removeChild(a)
      URL.revokeObjectURL(url)
      toast('Download started!')
      loadNotes()
    } catch { toast('Download failed.', 'err') }
  }

  /* ── DELETE ── */
  const handleDelete = async (id) => {
    if (!window.confirm('Are you sure you want to delete this note?')) return
    try {
      const res = await fetch(`${API}/notes/${id}`, { method:'DELETE' })
      if (res.ok) { toast('Note deleted successfully.'); loadNotes() }
      else toast('Could not delete note.', 'err')
    } catch { toast('Server error.', 'err') }
  }

  const logout = () => { localStorage.clear(); navigate('/') }

  /* ── FILTER ── */
  const filtered = notes.filter(n => {
    const q  = search.toLowerCase()
    const ms = !q || (n.title||'').toLowerCase().includes(q) || (n.subject||'').toLowerCase().includes(q) || (n.authorName||'').toLowerCase().includes(q)
    const md = !deptF || n.department === deptF
    const mm = !semF  || n.semester   === semF
    const mt = activeTab === 'all' || n.authorEmail === userEmail
    return ms && md && mm && mt
  })

  const myCount   = notes.filter(n => n.authorEmail === userEmail).length
  const totalDl   = notes.reduce((a,n) => a + (n.downloads||0), 0)
  const subCount  = new Set(notes.map(n => n.subject)).size
  const fmtDate   = d => d ? new Date(d).toLocaleDateString('en-IN') : '—'
  const fmtSize   = s => s || '—'

  return (
    <div className="dashboard-page">

      {/* ── TOPBAR ── */}
      <div className="topbar">
        <div className="topbar-brand">
          <span>📚</span>
          College Notes Sharing Portal
        </div>
        <div className="topbar-right">
          <div className="topbar-user">
            <div className="user-avatar">{userInit}</div>
            {userName}
          </div>
          <button className="btn-logout" onClick={logout}>Logout</button>
        </div>
      </div>

      <div className="page-body">

        {/* ── WELCOME BANNER ── */}
        <div className="welcome-banner">
          <div>
            <h2>Welcome, {userName}! 👋</h2>
            <p>
              The College Notes Sharing Portal allows students to upload, share and access
              academic notes through a centralized platform built with React and Spring Boot.
            </p>
          </div>
          <div className="banner-icon">📖</div>
        </div>

        {/* ── STATS ── */}
        <div className="stats-grid">
          <div className="stat-card">
            <div className="stat-icon">📄</div>
            <div className="stat-info">
              <div className="num">{notes.length}</div>
              <div className="lbl">Total Notes</div>
            </div>
          </div>
          <div className="stat-card">
            <div className="stat-icon">⬆️</div>
            <div className="stat-info">
              <div className="num">{myCount}</div>
              <div className="lbl">My Uploads</div>
            </div>
          </div>
          <div className="stat-card">
            <div className="stat-icon">⬇️</div>
            <div className="stat-info">
              <div className="num">{totalDl}</div>
              <div className="lbl">Total Downloads</div>
            </div>
          </div>
          <div className="stat-card">
            <div className="stat-icon">📚</div>
            <div className="stat-info">
              <div className="num">{subCount}</div>
              <div className="lbl">Subjects Covered</div>
            </div>
          </div>
        </div>

        {/* ── UPLOAD SECTION ── */}
        <div className="card">
          <div className="card-title">⬆ Upload Notes</div>

          <form onSubmit={handleUpload}>
            <div className="upload-grid">

              {/* File Picker */}
              <div className="span-2">
                <label className="form-label">Select PDF File *</label>
                <div className="file-pick-area" onClick={() => fileRef.current.click()}>
                  <button type="button" className="btn-pick">📂 Choose PDF File</button>
                  <div className="file-info">
                    {pdfFile ? (
                      <>
                        <p className="file-chosen">✓ {pdfFile.name}</p>
                        <p className="file-size">{(pdfFile.size/1048576).toFixed(2)} MB</p>
                      </>
                    ) : (
                      <p className="file-name">No file chosen — Click to select a PDF from your computer</p>
                    )}
                  </div>
                  <input ref={fileRef} type="file" accept=".pdf,application/pdf" onChange={onFileSelect} />
                </div>
              </div>

              {/* Title */}
              <div>
                <label className="form-label">Note Title *</label>
                <input className="form-input" type="text"
                  placeholder="e.g. Data Structures Unit 3 – Trees"
                  value={form.title}
                  onChange={e => setForm(f => ({...f, title: e.target.value}))} />
              </div>

              {/* Subject */}
              <div>
                <label className="form-label">Subject *</label>
                <input className="form-input" type="text"
                  placeholder="e.g. Data Structures"
                  value={form.subject}
                  onChange={e => setForm(f => ({...f, subject: e.target.value}))} />
              </div>

              {/* Department */}
              <div>
                <label className="form-label">Department</label>
                <select className="form-select" value={form.department}
                  onChange={e => setForm(f => ({...f, department: e.target.value}))}>
                  {DEPTS.map(d => <option key={d}>{d}</option>)}
                </select>
              </div>

              {/* Semester */}
              <div>
                <label className="form-label">Semester</label>
                <select className="form-select" value={form.semester}
                  onChange={e => setForm(f => ({...f, semester: e.target.value}))}>
                  {SEMS.map(s => <option key={s} value={s}>Semester {s}</option>)}
                </select>
              </div>

              {/* Unit */}
              <div>
                <label className="form-label">Unit / Topic</label>
                <input className="form-input" type="text"
                  placeholder="e.g. Unit 3"
                  value={form.unit}
                  onChange={e => setForm(f => ({...f, unit: e.target.value}))} />
              </div>

              {/* Submit */}
              <div style={{display:'flex', alignItems:'flex-end'}}>
                <button type="submit" className="btn-upload-submit"
                  disabled={uploading || !pdfFile}>
                  {uploading ? 'Uploading...' : '⬆ Upload Note'}
                </button>
              </div>

            </div>
          </form>
        </div>

        {/* ── NOTES SECTION ── */}
        <div className="card">
          <div className="card-title">📄 Notes Library</div>

          {/* Tabs */}
          <div className="tabs">
            <button className={`tab-btn ${activeTab==='all'?'active':''}`} onClick={() => setActiveTab('all')}>
              All Notes ({notes.length})
            </button>
            <button className={`tab-btn ${activeTab==='my'?'active':''}`} onClick={() => setActiveTab('my')}>
              My Uploads ({myCount})
            </button>
          </div>

          {/* Filters */}
          <div className="filter-bar">
            <input type="text" placeholder="🔍  Search by title, subject or author..."
              value={search} onChange={e => setSearch(e.target.value)} />
            <select value={deptF} onChange={e => setDeptF(e.target.value)}>
              <option value="">All Departments</option>
              {DEPTS.map(d => <option key={d}>{d}</option>)}
            </select>
            <select value={semF} onChange={e => setSemF(e.target.value)}>
              <option value="">All Semesters</option>
              {SEMS.map(s => <option key={s} value={s}>Semester {s}</option>)}
            </select>
          </div>

          {/* Table */}
          <div className="table-wrap">
            <table className="notes-table">
              <thead>
                <tr>
                  <th>#</th>
                  <th>Title</th>
                  <th>Subject</th>
                  <th>Department</th>
                  <th>Semester</th>
                  <th>Unit</th>
                  <th>Uploaded By</th>
                  <th>Date</th>
                  <th>Size</th>
                  <th>Downloads</th>
                  <th>Actions</th>
                </tr>
              </thead>
              <tbody>
                {loading ? (
                  <tr><td colSpan="11" className="loading-row">Loading notes from server...</td></tr>
                ) : filtered.length === 0 ? (
                  <tr>
                    <td colSpan="11">
                      <div className="empty-state">
                        <div className="empty-icon">{activeTab==='my' ? '📭' : '🔍'}</div>
                        <h3>{activeTab==='my' ? 'You have not uploaded any notes yet' : 'No notes found'}</h3>
                        <p>{activeTab==='my' ? 'Use the upload section above to share your notes.' : 'Try different search terms or filters.'}</p>
                      </div>
                    </td>
                  </tr>
                ) : (
                  filtered.map((note, i) => (
                    <tr key={note.id}>
                      <td style={{color:'#b2bec3'}}>{i+1}</td>
                      <td><strong style={{color:'#2d3436'}}>{note.title}</strong></td>
                      <td><span className="subject-tag">{note.subject}</span></td>
                      <td><span className="dept-tag">{note.department}</span></td>
                      <td><span className="sem-tag">Sem {note.semester}</span></td>
                      <td style={{color:'#636e72'}}>{note.unit || 'General'}</td>
                      <td style={{color:'#636e72'}}>{note.authorName || '—'}</td>
                      <td style={{color:'#636e72',whiteSpace:'nowrap'}}>{fmtDate(note.uploadDate)}</td>
                      <td style={{color:'#b2bec3',whiteSpace:'nowrap'}}>{fmtSize(note.fileSize)}</td>
                      <td style={{textAlign:'center',fontWeight:600,color:'#2c5364'}}>{note.downloads || 0}</td>
                      <td>
                        <div className="action-group">
                          <button className="btn-view"     onClick={() => handleView(note)}>👁 View</button>
                          <button className="btn-download" onClick={() => handleDownload(note)}>⬇ Download</button>
                          {note.authorEmail === userEmail && (
                            <button className="btn-delete" onClick={() => handleDelete(note.id)}>🗑 Delete</button>
                          )}
                        </div>
                      </td>
                    </tr>
                  ))
                )}
              </tbody>
            </table>
          </div>
        </div>
      </div>

      {/* ── PDF VIEWER ── */}
      {viewer && (
        <div className="pdf-overlay">
          <div className="pdf-container">
            <div className="pdf-topbar">
              <div className="pdf-title">
                <span>📄</span>
                <p>{viewer.name}</p>
              </div>
              <div className="pdf-topbar-btns">
                <a href={viewer.url} download={viewer.name} className="btn-pdf-dl">⬇ Download</a>
                <button className="btn-pdf-close"
                  onClick={() => { URL.revokeObjectURL(viewer.url); setViewer(null) }}>
                  ✕ Close
                </button>
              </div>
            </div>
            <iframe src={viewer.url} className="pdf-frame" title={viewer.name} />
          </div>
        </div>
      )}

      {/* ── TOASTS ── */}
      <div className="toast-wrap">
        {toasts.map(t => (
          <div key={t.id} className={`toast ${t.type==='err'?'toast-err':'toast-ok'}`}>
            {t.type==='err' ? '❌' : '✅'} {t.msg}
          </div>
        ))}
      </div>
    </div>
  )
}
