import { Outlet, NavLink, useNavigate } from 'react-router-dom'
import { useAuth } from '../hooks/useAuth'
import { Zap, LayoutDashboard, FileText, Cpu, Lightbulb, Users, LogOut, Bell } from 'lucide-react'
import { useState, useEffect } from 'react'
import { alertsApi } from '../utils/api'
import Chatbot from './chatbot/Chatbot'

const nav = [
  { to: '/', icon: LayoutDashboard, label: 'Dashboard', end: true },
  { to: '/bills', icon: FileText, label: 'Bills' },
  { to: '/appliances', icon: Cpu, label: 'Appliances' },
  { to: '/recommendations', icon: Lightbulb, label: 'Recommendations' },
  { to: '/community', icon: Users, label: 'Community' },
]

export default function Layout() {
  const { user, logout } = useAuth()
  const navigate = useNavigate()
  const [spike, setSpike] = useState(null)

  useEffect(() => {
    alertsApi.checkSpike().then(r => { if (r.data.spike) setSpike(r.data.message) }).catch(() => {})
  }, [])

  return (
    <div style={{ display: 'flex', minHeight: '100vh' }}>
      <aside style={{ width: 230, background: 'white', borderRight: '1px solid #e5e7eb', display: 'flex', flexDirection: 'column', position: 'sticky', top: 0, height: '100vh', flexShrink: 0 }}>
        <div style={{ padding: '1.25rem 1.25rem', borderBottom: '1px solid #e5e7eb', display: 'flex', alignItems: 'center', gap: '0.625rem' }}>
          <div style={{ background: '#16a34a', borderRadius: 8, padding: '0.4rem', display: 'flex' }}>
            <Zap size={18} color="white" fill="white" />
          </div>
          <div>
            <div style={{ fontWeight: 700, fontSize: '1rem', color: '#111827' }}>EnergyIQ</div>
            <div style={{ fontSize: '0.6875rem', color: '#6b7280' }}>Smart Bill Optimizer</div>
          </div>
        </div>
        <nav style={{ padding: '0.75rem', flex: 1 }}>
          {nav.map(({ to, icon: Icon, label, end }) => (
            <NavLink key={to} to={to} end={end} style={({ isActive }) => ({
              display: 'flex', alignItems: 'center', gap: '0.625rem',
              padding: '0.5rem 0.75rem', borderRadius: 8, marginBottom: '0.25rem',
              textDecoration: 'none', fontSize: '0.875rem', fontWeight: 500,
              background: isActive ? '#dcfce7' : 'transparent',
              color: isActive ? '#15803d' : '#4b5563',
              transition: 'all 0.15s',
            })}>
              <Icon size={16} />{label}
            </NavLink>
          ))}
        </nav>
        <div style={{ padding: '1rem', borderTop: '1px solid #e5e7eb' }}>
          <div style={{ display: 'flex', alignItems: 'center', gap: '0.5rem', marginBottom: '0.625rem' }}>
            <div style={{ width: 32, height: 32, borderRadius: '50%', background: '#dcfce7', display: 'flex', alignItems: 'center', justifyContent: 'center', fontWeight: 700, fontSize: '0.875rem', color: '#15803d', flexShrink: 0 }}>
              {user?.name?.[0]?.toUpperCase()}
            </div>
            <div style={{ minWidth: 0 }}>
              <div style={{ fontSize: '0.8125rem', fontWeight: 600, color: '#111827', whiteSpace: 'nowrap', overflow: 'hidden', textOverflow: 'ellipsis' }}>{user?.name}</div>
              <div style={{ fontSize: '0.6875rem', color: '#6b7280' }}>{user?.city || 'India'}</div>
            </div>
          </div>
          <button onClick={() => { logout(); navigate('/login') }} className="btn btn-outline" style={{ width: '100%', justifyContent: 'center', fontSize: '0.8125rem' }}>
            <LogOut size={14} /> Sign out
          </button>
        </div>
      </aside>
      <main style={{ flex: 1, padding: '2rem', overflow: 'auto' }}>
        {spike && (
          <div style={{ background: '#fef3c7', border: '1px solid #fde68a', borderRadius: 8, padding: '0.75rem 1rem', marginBottom: '1.5rem', display: 'flex', gap: '0.5rem', alignItems: 'flex-start' }}>
            <Bell size={16} color="#d97706" style={{ flexShrink: 0, marginTop: 2 }} />
            <div style={{ fontSize: '0.875rem', color: '#92400e' }}><strong>Spike Alert:</strong> {spike}</div>
            <button onClick={() => setSpike(null)} style={{ background: 'none', border: 'none', cursor: 'pointer', color: '#92400e', marginLeft: 'auto', fontSize: '1rem' }}>×</button>
          </div>
        )}
        <Outlet />
      </main>
      <Chatbot />
    </div>
  )
}
