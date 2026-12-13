import { useEffect, useMemo, useState } from 'react'
import { BrowserRouter, Link, Navigate, Route, Routes, useNavigate } from 'react-router-dom'
import { ArrowRight, Clock3, DoorOpen, GraduationCap, LogIn, RefreshCw, Search, ShieldCheck, Users } from 'lucide-react'
import { AuthProvider, useAuth } from './AuthContext'
import { api, getClassrooms } from './api'
import './App.css'

const roleHomes = { admin: '/admin', teacher: '/dashboard', cr: '/dashboard' }

function ProtectedRoute({ roles, children }) {
  const { user, loading } = useAuth()
  if (loading) return <div className="loading-page">Checking your session…</div>
  if (!user) return <Navigate to="/login" replace />
  if (roles && !roles.includes(user.role)) return <Navigate to={roleHomes[user.role] || '/'} replace />
  return children
}

function Header() {
  const { user, logout } = useAuth()
  return <header className="topbar"><Link className="brand" to="/"><span className="brand-mark"><DoorOpen size={21} /></span><span>UVCE <b>Classroom</b></span></Link><nav><Link to="/">Availability</Link>{user ? <><Link to={roleHomes[user.role] || '/'}>Dashboard</Link><button className="text-button" onClick={logout}>Sign out</button></> : <Link className="nav-login" to="/login"><LogIn size={16} /> Staff login</Link>}</nav></header>
}

function PublicDashboard() {
  const [classrooms, setClassrooms] = useState([])
  const [query, setQuery] = useState('')
  const [status, setStatus] = useState('loading')
  const [error, setError] = useState('')
  const load = () => {
    setStatus('loading')
    getClassrooms().then((items) => { setClassrooms(items); setStatus('ready'); setError('') })
      .catch((issue) => { setError(issue.message); setStatus('error') })
  }
  useEffect(() => { load() }, [])
  const filtered = useMemo(() => classrooms.filter((room) => `${room.roomNumber} ${room.building || ''} ${room.floor || ''} ${room.occupancy?.subject || ''} ${room.occupancy?.branch || ''}`.toLowerCase().includes(query.toLowerCase())), [classrooms, query])
  const occupied = classrooms.filter((room) => room.occupancy).length

  return <main>
    <section className="hero"><div className="hero-copy"><div className="eyebrow"><span className="live-dot" /> LIVE CAMPUS AVAILABILITY</div><h1>Find a space to<br /><em>learn and teach.</em></h1><p>See which UVCE classrooms are available right now. Live status, clear details, no booking required.</p><a className="hero-link" href="#rooms">Explore classrooms <ArrowRight size={17} /></a></div><div className="hero-art" aria-hidden="true"><div className="art-glow"/><div className="campus-card"><div className="campus-card-top"><span className="tiny-logo"><DoorOpen size={20}/></span><span>UVCE · BENGALURU</span><span className="art-status">● LIVE</span></div><div className="building-illustration"><div className="building-roof"/><div className="building-main"><div className="building-label">UNIVERSITY VISVESVARAYA<br/>COLLEGE OF ENGINEERING</div><div className="building-columns"><i/><i/><i/><i/><i/></div><div className="building-steps"/></div></div><div className="art-caption"><span>Campus spaces</span><b>Ready when you are.</b></div></div><div className="floating-note"><span className="note-icon"><DoorOpen size={17}/></span><span><b>Real time status</b><small>Updated from campus</small></span><span className="green-dot"/></div></div></section>
    <section className="stats"><div><span className="stat-icon"><DoorOpen size={18}/></span><span><b>{status === 'ready' ? classrooms.length : '—'}</b><small>Total classrooms</small></span></div><div><span className="stat-icon mint"><CheckIcon/></span><span><b>{status === 'ready' ? classrooms.length - occupied : '—'}</b><small>Available now</small></span></div><div><span className="stat-icon amber"><Users size={18}/></span><span><b>{status === 'ready' ? occupied : '—'}</b><small>Currently in use</small></span></div><div className="stats-note"><span className="live-dot"/> Availability updates as rooms are occupied or released.</div></section>
    <section id="rooms" className="rooms-section"><div className="section-heading"><div><div className="eyebrow dark-eyebrow">CAMPUS DIRECTORY</div><h2>Classroom availability</h2><p>Browse current room status across campus.</p></div><button className="refresh-button" onClick={load} disabled={status === 'loading'}><RefreshCw size={15} className={status === 'loading' ? 'spin' : ''}/> Refresh</button></div><div className="room-toolbar"><label className="search-box"><Search size={17}/><input aria-label="Search classrooms" placeholder="Search rooms, buildings, subjects..." value={query} onChange={(event) => setQuery(event.target.value)}/><kbd>⌘ K</kbd></label><span className="room-count">{status === 'ready' ? `${filtered.length} ROOMS` : 'LOADING'}</span></div>{status === 'loading' && <div className="empty-state">Loading campus availability…</div>}{status === 'error' && <div className="empty-state error-state"><p>{error}</p><button className="button-primary" onClick={load}>Try again</button></div>}{status === 'ready' && filtered.length === 0 && <div className="empty-state">{classrooms.length ? 'No classrooms match your search.' : 'No active classrooms are listed yet.'}</div>}{status === 'ready' && filtered.length > 0 && <div className="room-grid">{filtered.map((room) => <RoomCard key={room._id} room={room}/>)}</div>}</section>
    <footer className="site-footer"><span>© 2025 UVCE Smart Classroom System</span><span>Built for a more connected campus <span className="footer-heart">✳</span></span></footer>
  </main>
}

function CheckIcon() { return <span className="check-icon">✓</span> }
function formatRoomTime(value) {
  if (!value) return 'Not provided'
  const date = new Date(value)
  return Number.isNaN(date.getTime()) ? 'Not provided' : date.toLocaleString([], { dateStyle: 'medium', timeStyle: 'short' })
}

function RoomCard({ room, admin = false, onRelease, onDeactivate, saving = false }) {
  const active = room.occupancy
  const occupantName = active?.occupiedBy?.name || 'Staff member'
  const occupantRole = (active?.occupiedBy?.role || active?.occupantRole || 'staff').toUpperCase()

  return <article className={`room-card ${active ? 'occupied' : 'free'}`}>
    <div className="room-card-head"><span className={`room-status ${active ? 'busy' : 'available'}`}><i/>{active ? 'OCCUPIED' : 'FREE'}</span><span className="room-icon"><DoorOpen size={19}/></span></div>
    <h3 className="room-number">{room.roomNumber}</h3>
    <div className="room-location">{[room.building, room.floor && `Floor ${room.floor}`].filter(Boolean).join(' · ') || 'UVCE Campus'}</div>
    {active ? <div className="occupancy-info">
      <div><small>Subject</small><strong>{active.subject}</strong></div>
      <div><small>Branch</small><strong>{active.branch}</strong></div>
      <div><small>Occupied by</small><strong>{occupantRole} · {occupantName}</strong></div>
      <div><small>Started</small><strong>{formatRoomTime(active.startedAt)}</strong></div>
      {active.expectedEndAt && <div><small>Expected end</small><strong>{formatRoomTime(active.expectedEndAt)}</strong></div>}
    </div> : <div className="available-note"><span className="available-check">✓</span> Ready for use</div>}
    {admin && <div className="room-card-actions">{active
      ? <button className="admin-release-button" disabled={saving} onClick={() => {
          if (window.confirm(`Release classroom ${room.roomNumber}?`)) onRelease(active._id)
        }}>Admin Release</button>
      : <button className="quiet-danger" disabled={saving} onClick={() => onDeactivate(room)}>Deactivate</button>}
    </div>}
  </article>
}

function LoginPage() {
  const { login, user } = useAuth()
  const navigate = useNavigate()
  const [email, setEmail] = useState('')
  const [password, setPassword] = useState('')
  const [error, setError] = useState('')
  const [busy, setBusy] = useState(false)
  if (user) return <Navigate to={roleHomes[user.role] || '/'} replace />
  async function submit(event) {
    event.preventDefault(); setBusy(true); setError('')
    try { const signedIn = await login(email, password); navigate(roleHomes[signedIn.role] || '/') }
    catch (issue) { setError(issue.message) }
    finally { setBusy(false) }
  }
  return <main className="login-wrap"><div className="login-aside"><span className="eyebrow"><GraduationCap size={16}/> STAFF PORTAL</span><h1>Welcome<br/>back to <em>campus.</em></h1><p>Sign in to manage classroom availability and help keep campus moving.</p><div className="login-feature"><ShieldCheck size={18}/><span><b>Secure access</b><small>For UVCE teachers, CRs and administrators</small></span></div></div><form className="login-card" onSubmit={submit}><span className="login-icon"><LogIn size={21}/></span><h2>Sign in</h2><p>Use your registered staff account.</p><label>Email address<input type="email" value={email} onChange={(e) => setEmail(e.target.value)} placeholder="name@uvce.ac.in" required autoComplete="username"/></label><label>Password<input type="password" value={password} onChange={(e) => setPassword(e.target.value)} placeholder="Enter your password" required autoComplete="current-password"/></label>{error && <div className="form-error" role="alert">{error}</div>}<button className="button-primary sign-in" disabled={busy}>{busy ? 'Signing in…' : 'Sign in'} <ArrowRight size={17}/></button><small className="login-help">Need access? Contact your system administrator.</small></form></main>
}

function TeacherDashboard() {
  const { user } = useAuth()
  const [classrooms, setClassrooms] = useState([])
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState('')
  const [saving, setSaving] = useState(false)
  const [selected, setSelected] = useState('')
  const [subject, setSubject] = useState('')
  const [branch, setBranch] = useState('')
  const [expectedEndAt, setExpectedEndAt] = useState('')
  const [notice, setNotice] = useState('')
  async function refresh() {
    setLoading(true)
    try { setClassrooms(await getClassrooms()); setError('') }
    catch (issue) { setError(issue.message) }
    finally { setLoading(false) }
  }
  useEffect(() => { refresh() }, [])
  const myOccupancy = classrooms.find((room) => room.occupancy?.occupiedBy?._id === user?._id || room.occupancy?.occupiedBy === user?._id)?.occupancy
  const available = classrooms.filter((room) => !room.occupancy)
  async function occupy(event) {
    event.preventDefault(); setSaving(true); setError(''); setNotice('')
    try {
      await api.post('/occupancies', { classroomId: selected, subject, branch, expectedEndAt: new Date(expectedEndAt).toISOString() })
      setSubject(''); setBranch(''); setExpectedEndAt(''); setSelected('')
      setNotice('Classroom occupied. Its live status is now visible to everyone.')
      await refresh()
    } catch (issue) { setError(issue.message) }
    finally { setSaving(false) }
  }
  async function release(occupancyId) {
    setSaving(true); setError(''); setNotice('')
    try {
      await api.patch(`/occupancies/${occupancyId}/release`)
      setNotice('Classroom released. The occupancy remains in its history.')
      await refresh()
    } catch (issue) { setError(issue.message) }
    finally { setSaving(false) }
  }
  return <main className="workspace"><div className="workspace-title"><div><div className="eyebrow dark-eyebrow">STAFF PORTAL · {user?.role?.toUpperCase()}</div><h1>Your classroom workspace</h1><p>Update live campus availability while you teach.</p></div><button className="refresh-button" onClick={refresh} disabled={loading}><RefreshCw size={15} className={loading ? 'spin' : ''}/> Refresh</button></div>
    {notice && <div className="notice" role="status">✓ {notice}</div>}{error && <div className="form-error workspace-error" role="alert">{error}</div>}
    <section className="workspace-section"><div className="workspace-section-head"><div><h2>Currently occupying</h2><p>Only the person occupying a classroom can release it.</p></div></div>{loading ? <div className="empty-state">Loading your classroom status…</div> : myOccupancy ? <div className="current-occupancy"><div className="current-occupancy-icon"><DoorOpen size={21}/></div><div className="current-occupancy-main"><span className="room-status busy"><i/> IN USE BY YOU</span><b>{classrooms.find((room) => room.occupancy?._id === myOccupancy._id)?.roomNumber || 'Classroom'}</b><span>{myOccupancy.subject} · {myOccupancy.branch}</span><small>Started {new Date(myOccupancy.startedAt).toLocaleString([], { dateStyle: 'medium', timeStyle: 'short' })} · Expected until {new Date(myOccupancy.expectedEndAt).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })}</small></div><button className="release-button" onClick={() => release(myOccupancy._id)} disabled={saving}>Release classroom</button></div> : <div className="empty-state compact-empty">You are not occupying a classroom right now.</div>}</section>
    {!myOccupancy && <section className="workspace-section"><div className="workspace-section-head"><div><h2>Occupy a classroom</h2><p>Tell the campus which room is in use and when you expect to finish.</p></div></div>{!loading && available.length === 0 ? <div className="empty-state">No classrooms are available right now.</div> : <form className="occupy-form" onSubmit={occupy}><label>Classroom<select required value={selected} onChange={(e) => setSelected(e.target.value)}><option value="">Choose an available room</option>{available.map((room) => <option key={room._id} value={room._id}>{room.roomNumber}{room.building ? ` · ${room.building}` : ''}{room.floor ? ` · Floor ${room.floor}` : ''}</option>)}</select></label><label>Subject<input required maxLength="100" value={subject} onChange={(e) => setSubject(e.target.value)} placeholder="e.g. Database Management Systems"/></label><label>Branch / class<input required maxLength="80" value={branch} onChange={(e) => setBranch(e.target.value)} placeholder="e.g. CSE 5th semester"/></label><label>Expected end time<input type="datetime-local" required value={expectedEndAt} onChange={(e) => setExpectedEndAt(e.target.value)} min={new Date(Date.now() + 60000).toISOString().slice(0, 16)}/></label><button className="button-primary occupy-submit" disabled={saving || !available.length}>{saving ? 'Updating…' : 'Mark classroom in use'} <ArrowRight size={16}/></button></form>}</section>}
    <div className="dashboard-footnote"><ShieldCheck size={15}/> Classroom status is live availability. It does not reserve rooms for future use.</div>
  </main>
}

function AdminDashboard() {
  const { user } = useAuth()
  const [classrooms, setClassrooms] = useState([])
  const [staff, setStaff] = useState([])
  const [loading, setLoading] = useState(true)
  const [saving, setSaving] = useState(false)
  const [error, setError] = useState('')
  const [notice, setNotice] = useState('')
  const [room, setRoom] = useState({ roomNumber: '', building: '', floor: '' })
  const [member, setMember] = useState({ name: '', email: '', password: '', role: 'teacher' })
  async function refresh() {
    setLoading(true)
    try {
      const [rooms, users] = await Promise.all([getClassrooms(), api.get('/admin/users?includeInactive=true').then(({ data }) => data.users)])
      setClassrooms(rooms); setStaff(users); setError('')
    } catch (issue) { setError(issue.message) }
    finally { setLoading(false) }
  }
  useEffect(() => { refresh() }, [])
  async function addClassroom(event) {
    event.preventDefault(); setSaving(true); setError(''); setNotice('')
    try {
      await api.post('/admin/classrooms', room)
      setRoom({ roomNumber: '', building: '', floor: '' })
      setNotice('Classroom added to the active campus list.')
      await refresh()
    } catch (issue) { setError(issue.message) }
    finally { setSaving(false) }
  }
  async function toggleClassroom(classroom) {
    setSaving(true); setError(''); setNotice('')
    try {
      await api.patch(`/admin/classrooms/${classroom._id}`, { isActive: false })
      setNotice(`${classroom.roomNumber} was removed from the active classroom list.`)
      await refresh()
    } catch (issue) { setError(issue.message) }
    finally { setSaving(false) }
  }
  async function releaseOccupancy(occupancyId) {
    setSaving(true); setError(''); setNotice('')
    try {
      await api.patch(`/occupancies/${occupancyId}/release`)
      setNotice('Classroom released. The occupancy remains in its history.')
      await refresh()
    } catch (issue) { setError(issue.message) }
    finally { setSaving(false) }
  }
  async function addStaff(event) {
    event.preventDefault(); setSaving(true); setError(''); setNotice('')
    try {
      await api.post('/admin/users', member)
      setMember({ name: '', email: '', password: '', role: 'teacher' })
      setNotice('Staff account created.')
      await refresh()
    } catch (issue) { setError(issue.message) }
    finally { setSaving(false) }
  }
  async function toggleStaff(person) {
    setSaving(true); setError(''); setNotice('')
    try {
      await api.patch(`/admin/users/${person._id}`, { isActive: !person.isActive })
      setNotice(`${person.name}'s account was ${person.isActive ? 'deactivated' : 'reactivated'}.`)
      await refresh()
    } catch (issue) { setError(issue.message) }
    finally { setSaving(false) }
  }
  return <main className="workspace admin-workspace"><div className="workspace-title"><div><div className="eyebrow dark-eyebrow">ADMINISTRATION</div><h1>Campus management</h1><p>Manage classrooms and staff access for UVCE.</p></div><button className="refresh-button" onClick={refresh} disabled={loading}><RefreshCw size={15} className={loading ? 'spin' : ''}/> Refresh</button></div>
    {notice && <div className="notice" role="status">✓ {notice}</div>}{error && <div className="form-error workspace-error" role="alert">{error}</div>}
    <section className="workspace-section"><div className="workspace-section-head"><div><h2>Classrooms <span className="admin-count">{classrooms.length}</span></h2><p>Active rooms appear on the public availability page.</p></div></div><form className="admin-add-form room-add-form" onSubmit={addClassroom}><label>Room number<input required value={room.roomNumber} onChange={(e) => setRoom({ ...room, roomNumber: e.target.value })} placeholder="e.g. C-204"/></label><label>Building<input value={room.building} onChange={(e) => setRoom({ ...room, building: e.target.value })} placeholder="e.g. Main Block"/></label><label>Floor<input value={room.floor} onChange={(e) => setRoom({ ...room, floor: e.target.value })} placeholder="e.g. 2"/></label><button className="button-primary" disabled={saving}>Add classroom</button></form>{loading ? <div className="empty-state compact-empty">Loading classrooms…</div> : classrooms.length ? <div className="room-grid admin-room-grid">{classrooms.map((classroom) => <RoomCard key={classroom._id} room={classroom} admin saving={saving} onRelease={releaseOccupancy} onDeactivate={toggleClassroom}/>)}</div> : <div className="empty-state compact-empty">No active classrooms found.</div>}</section>
    <section className="workspace-section"><div className="workspace-section-head"><div><h2>Teacher and CR accounts <span className="admin-count">{staff.length}</span></h2><p>Create accounts and control who can sign in.</p></div></div><form className="admin-add-form staff-add-form" onSubmit={addStaff}><label>Full name<input required value={member.name} onChange={(e) => setMember({ ...member, name: e.target.value })} placeholder="Staff member name"/></label><label>Email address<input type="email" required value={member.email} onChange={(e) => setMember({ ...member, email: e.target.value })} placeholder="name@uvce.ac.in"/></label><label>Temporary password<input type="password" minLength="8" required value={member.password} onChange={(e) => setMember({ ...member, password: e.target.value })} placeholder="At least 8 characters"/></label><label>Role<select value={member.role} onChange={(e) => setMember({ ...member, role: e.target.value })}><option value="teacher">Teacher</option><option value="cr">Class representative</option></select></label><button className="button-primary" disabled={saving}>Create account</button></form>{loading ? <div className="empty-state compact-empty">Loading staff accounts…</div> : staff.length ? <div className="admin-list">{staff.map((person) => <div className={`admin-row ${person.isActive ? '' : 'inactive-row'}`} key={person._id}><span className="staff-avatar">{person.name?.slice(0, 1)?.toUpperCase()}</span><span className="admin-row-main"><b>{person.name}</b><small>{person.email}</small></span><span className={`role-badge ${person.role}`}>{person.role === 'cr' ? 'CLASS REP' : 'TEACHER'}</span><span className={`account-status ${person.isActive ? 'enabled' : 'disabled'}`}>{person.isActive ? 'Active' : 'Inactive'}</span><button className={person.isActive ? 'quiet-danger' : 'quiet-action'} disabled={saving} onClick={() => toggleStaff(person)}>{person.isActive ? 'Deactivate' : 'Reactivate'}</button></div>)}</div> : <div className="empty-state compact-empty">No teacher or CR accounts found.</div>}</section>
    <div className="dashboard-footnote"><ShieldCheck size={15}/> Your changes update the live campus system immediately.</div>
  </main>
}

function DashboardGate({ admin = false }) {
  if (!admin) return <TeacherDashboard />
  return <AdminDashboard />
}

function AppRoutes() {
  return <><Header/><Routes><Route path="/" element={<PublicDashboard/>}/><Route path="/login" element={<LoginPage/>}/><Route path="/dashboard" element={<ProtectedRoute roles={['teacher', 'cr']}><DashboardGate/></ProtectedRoute>}/><Route path="/admin" element={<ProtectedRoute roles={['admin']}><DashboardGate admin/></ProtectedRoute>}/><Route path="*" element={<Navigate to="/" replace/>}/></Routes></>
}

export default function App() {
  return <BrowserRouter><AuthProvider><AppRoutes/></AuthProvider></BrowserRouter>
}
