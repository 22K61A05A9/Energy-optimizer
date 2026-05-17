import { useState } from 'react'
import { Link, useNavigate } from 'react-router-dom'
import { useAuth } from '../hooks/useAuth'
import { Zap } from 'lucide-react'
import toast from 'react-hot-toast'

const STATES = ['Telangana','Andhra Pradesh','Karnataka','Maharashtra','Tamil Nadu','Delhi','Gujarat','Rajasthan','West Bengal','Uttar Pradesh','Kerala','Other']
const DISCOMS = {
  'Telangana': ['TSECPDL','TSNPDCL'],
  'Andhra Pradesh': ['APEPDCL','APSECPDCL'],
  'Karnataka': ['BESCOM','HESCOM','MESCOM','GESCOM'],
  'Maharashtra': ['MSEDCL','Adani Electricity','Tata Power Mumbai'],
  'Tamil Nadu': ['TANGEDCO'],
  'Delhi': ['BSES Rajdhani','BSES Yamuna','Tata Power Delhi'],
  'Gujarat': ['UGVCL','DGVCL','MGVCL','PGVCL'],
  'Rajasthan': ['JDVVNL','AVVNL','JVVNL'],
  'West Bengal': ['WBSEDCL','CESC'],
  'Uttar Pradesh': ['DVVNL','MVVNL','PUVVNL','PuVVNL'],
  'Kerala': ['KSEB'],
}

export default function RegisterPage() {
  const { register, loading } = useAuth()
  const navigate = useNavigate()
  const [form, setForm] = useState({ name: '', email: '', password: '', city: '', state: '', discom: '' })
  const set = (k, v) => setForm(f => ({ ...f, [k]: v }))

  const handle = async (e) => {
    e.preventDefault()
    const res = await register(form)
    if (res.success) { toast.success('Account created! Welcome to EnergyIQ.'); navigate('/') }
    else toast.error(res.error)
  }

  return (
    <div style={{ minHeight: '100vh', display: 'flex', alignItems: 'center', justifyContent: 'center', background: '#f0fdf4', padding: '1rem' }}>
      <div style={{ width: '100%', maxWidth: 440 }}>
        <div style={{ textAlign: 'center', marginBottom: '2rem' }}>
          <div style={{ display: 'inline-flex', background: '#16a34a', borderRadius: 14, padding: '0.875rem', marginBottom: '1rem' }}>
            <Zap size={30} color="white" fill="white" />
          </div>
          <h1 style={{ fontSize: '1.875rem', color: '#111827' }}>Join EnergyIQ</h1>
          <p style={{ color: '#6b7280', marginTop: '0.25rem' }}>Start reducing your electricity bill today — free</p>
        </div>
        <div className="card">
          <form onSubmit={handle}>
            <div className="form-group">
              <label>Full name</label>
              <input required value={form.name} onChange={e => set('name', e.target.value)} placeholder="Ravi Kumar" />
            </div>
            <div className="form-group">
              <label>Email address</label>
              <input type="email" required value={form.email} onChange={e => set('email', e.target.value)} placeholder="ravi@example.com" />
            </div>
            <div className="form-group">
              <label>Password</label>
              <input type="password" required minLength={6} value={form.password} onChange={e => set('password', e.target.value)} placeholder="Minimum 6 characters" />
            </div>
            <div className="grid-2">
              <div className="form-group">
                <label>City</label>
                <input value={form.city} onChange={e => set('city', e.target.value)} placeholder="Hyderabad" />
              </div>
              <div className="form-group">
                <label>State</label>
                <select value={form.state} onChange={e => { set('state', e.target.value); set('discom', '') }}>
                  <option value="">Select state</option>
                  {STATES.map(s => <option key={s}>{s}</option>)}
                </select>
              </div>
            </div>
            {form.state && DISCOMS[form.state] && (
              <div className="form-group">
                <label>Electricity board (DISCOM)</label>
                <select value={form.discom} onChange={e => set('discom', e.target.value)}>
                  <option value="">Select your board</option>
                  {DISCOMS[form.state].map(d => <option key={d}>{d}</option>)}
                </select>
              </div>
            )}
            <button type="submit" className="btn btn-primary" style={{ width: '100%', justifyContent: 'center', marginTop: '0.5rem', padding: '0.75rem' }} disabled={loading}>
              {loading ? 'Creating account…' : 'Create free account'}
            </button>
          </form>
          <p style={{ textAlign: 'center', marginTop: '1rem', fontSize: '0.875rem', color: '#6b7280' }}>
            Already have an account? <Link to="/login" style={{ color: '#16a34a', textDecoration: 'none', fontWeight: 600 }}>Sign in</Link>
          </p>
        </div>
      </div>
    </div>
  )
}
