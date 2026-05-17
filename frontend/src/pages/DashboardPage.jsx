import { useState, useEffect } from 'react'
import { useNavigate } from 'react-router-dom'
import { billsApi, recsApi } from '../utils/api'
import { useAuth } from '../hooks/useAuth'
import { TrendingUp, TrendingDown, Minus, Zap, IndianRupee, Lightbulb, CheckCircle, Circle } from 'lucide-react'
import { LineChart, Line, XAxis, YAxis, CartesianGrid, Tooltip, ResponsiveContainer, PieChart, Pie, Cell } from 'recharts'
import toast from 'react-hot-toast'

const COLORS = ['#16a34a','#2563eb','#d97706','#7c3aed','#dc2626','#0891b2','#be185d']

function StatCard({ label, value, sub, icon: Icon, color = '#16a34a', bg = '#dcfce7' }) {
  return (
    <div className="card" style={{ display: 'flex', gap: '1rem', alignItems: 'flex-start' }}>
      <div style={{ background: bg, borderRadius: 10, padding: '0.625rem', flexShrink: 0 }}>
        <Icon size={20} color={color} />
      </div>
      <div>
        <div style={{ fontSize: '0.75rem', color: '#6b7280', marginBottom: '0.2rem' }}>{label}</div>
        <div style={{ fontSize: '1.375rem', fontWeight: 700, color: '#111827' }}>{value}</div>
        {sub && <div style={{ fontSize: '0.75rem', color: '#9ca3af', marginTop: '0.1rem' }}>{sub}</div>}
      </div>
    </div>
  )
}

export default function DashboardPage() {
  const { user } = useAuth()
  const navigate = useNavigate()
  const [stats, setStats] = useState(null)
  const [bills, setBills] = useState([])
  const [breakdown, setBreakdown] = useState([])
  const [recs, setRecs] = useState([])
  const [generating, setGenerating] = useState(false)
  const [checkedRecs, setCheckedRecs] = useState(new Set())

  const load = () => {
    billsApi.dashboard().then(r => setStats(r.data)).catch(() => {})
    billsApi.getAll().then(r => setBills([...r.data].reverse())).catch(() => {})
    billsApi.breakdown().then(r => setBreakdown(r.data)).catch(() => {})
    recsApi.getAll().then(r => setRecs(r.data)).catch(() => {})
  }
  useEffect(() => { load() }, [])

  const generate = async () => {
    setGenerating(true)
    try {
      await recsApi.generate()
      load()
      toast.success('AI recommendations generated!')
    } catch (err) {
      toast.error(err.response?.data?.detail || 'Add at least one bill first.')
    } finally { setGenerating(false) }
  }

  const lastBill = stats?.last_bill_amount || 0
  const checkedSavings = recs.filter(r => checkedRecs.has(r.id)).reduce((s, r) => s + r.savings_monthly, 0)
  const projected = Math.max(0, lastBill - checkedSavings)

  const TrendIcon = stats?.trend === 'up' ? TrendingUp : stats?.trend === 'down' ? TrendingDown : Minus
  const trendColor = stats?.trend === 'up' ? '#dc2626' : stats?.trend === 'down' ? '#16a34a' : '#6b7280'
  const trendBg = stats?.trend === 'up' ? '#fee2e2' : '#dcfce7'

  return (
    <div>
      <div className="page-header" style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start', flexWrap: 'wrap', gap: '1rem' }}>
        <div>
          <h1>Good day, {user?.name?.split(' ')[0]} 👋</h1>
          <p>Your personal energy overview</p>
        </div>
        <button className="btn btn-primary" onClick={generate} disabled={generating} style={{ padding: '0.625rem 1.25rem' }}>
          <Lightbulb size={15} className={generating ? 'spin' : ''} />
          {generating ? 'Analysing your data…' : 'Generate AI Recommendations'}
        </button>
      </div>

      <div className="grid-4" style={{ marginBottom: '1.5rem' }}>
        <StatCard label="Last bill amount" value={`₹${stats?.last_bill_amount?.toFixed(0) || '—'}`} sub={`${stats?.last_bill_units || '—'} units consumed`} icon={IndianRupee} />
        <StatCard label="Avg monthly bill" value={`₹${stats?.avg_monthly_amount?.toFixed(0) || '—'}`} sub={`Avg ${stats?.avg_monthly_units || '—'} units/month`} icon={Zap} color="#2563eb" bg="#dbeafe" />
        <StatCard label="Potential savings" value={`₹${stats?.total_potential_savings?.toFixed(0) || '0'}/mo`} sub="If all tips followed" icon={TrendingDown} color="#16a34a" />
        <StatCard label="Bill trend" value={stats?.trend || '—'} sub={`${stats?.total_bills || 0} bills recorded`} icon={TrendIcon} color={trendColor} bg={trendBg} />
      </div>

      <div style={{ display: 'grid', gridTemplateColumns: '2fr 1fr', gap: '1.5rem', marginBottom: '1.5rem' }}>
        <div className="card">
          <h3 style={{ marginBottom: '1rem', fontSize: '1rem' }}>Bill history — Amount (₹) & Units</h3>
          {bills.length > 0 ? (
            <ResponsiveContainer width="100%" height={220}>
              <LineChart data={bills}>
                <CartesianGrid strokeDasharray="3 3" stroke="#f3f4f6" />
                <XAxis dataKey="month" tick={{ fontSize: 11 }} />
                <YAxis tick={{ fontSize: 11 }} />
                <Tooltip formatter={(v, n) => [n === 'total_amount' ? `₹${v}` : `${v} units`, n === 'total_amount' ? 'Amount' : 'Units']} />
                <Line type="monotone" dataKey="total_amount" stroke="#16a34a" strokeWidth={2.5} dot={{ r: 4 }} name="Amount" />
                <Line type="monotone" dataKey="units_consumed" stroke="#2563eb" strokeWidth={2} dot={{ r: 3 }} strokeDasharray="5 5" name="Units" />
              </LineChart>
            </ResponsiveContainer>
          ) : (
            <div className="empty-state" style={{ padding: '2rem 0' }}>
              <p>No bills yet. <button style={{ background: 'none', border: 'none', color: '#16a34a', cursor: 'pointer', fontFamily: 'inherit', fontWeight: 600 }} onClick={() => navigate('/bills')}>Add your first bill →</button></p>
            </div>
          )}
        </div>

        <div className="card">
          <h3 style={{ marginBottom: '1rem', fontSize: '1rem' }}>Cost by appliance</h3>
          {breakdown.length > 0 ? (
            <>
              <ResponsiveContainer width="100%" height={160}>
                <PieChart>
                  <Pie data={breakdown} dataKey="monthly_cost" nameKey="name" cx="50%" cy="50%" outerRadius={65} paddingAngle={2}>
                    {breakdown.map((_, i) => <Cell key={i} fill={COLORS[i % COLORS.length]} />)}
                  </Pie>
                  <Tooltip formatter={v => [`₹${v}`, 'Est. cost']} />
                </PieChart>
              </ResponsiveContainer>
              <div style={{ marginTop: '0.75rem' }}>
                {breakdown.slice(0, 5).map((b, i) => (
                  <div key={i} style={{ display: 'flex', justifyContent: 'space-between', fontSize: '0.75rem', marginBottom: '0.3rem', alignItems: 'center' }}>
                    <span style={{ display: 'flex', alignItems: 'center', gap: '0.375rem' }}>
                      <span style={{ width: 8, height: 8, borderRadius: '50%', background: COLORS[i % COLORS.length], display: 'inline-block', flexShrink: 0 }} />
                      {b.name}
                    </span>
                    <span style={{ color: '#6b7280' }}>₹{b.monthly_cost} ({b.percentage}%)</span>
                  </div>
                ))}
              </div>
            </>
          ) : (
            <div className="empty-state" style={{ padding: '1rem 0', fontSize: '0.8125rem' }}>Add appliances to see cost breakdown</div>
          )}
        </div>
      </div>

      {recs.length > 0 && (
        <div className="card">
          <h3 style={{ marginBottom: '0.25rem', fontSize: '1rem' }}>Interactive Savings Estimator</h3>
          <p style={{ fontSize: '0.8125rem', color: '#6b7280', marginBottom: '1.25rem' }}>
            Tick the tips you plan to follow — your projected bill updates instantly.
          </p>
          <div style={{ display: 'grid', gridTemplateColumns: '1fr auto', gap: '2rem', alignItems: 'start' }}>
            <div style={{ display: 'grid', gap: '0.5rem' }}>
              {recs.slice(0, 7).map(r => (
                <label key={r.id} style={{
                  display: 'flex', alignItems: 'flex-start', gap: '0.625rem', cursor: 'pointer',
                  padding: '0.625rem', borderRadius: 8,
                  border: `1px solid ${checkedRecs.has(r.id) ? '#86efac' : '#e5e7eb'}`,
                  background: checkedRecs.has(r.id) ? '#f0fdf4' : 'white',
                  transition: 'all 0.15s',
                }}>
                  <input type="checkbox" style={{ width: 'auto', marginTop: 2 }}
                    checked={checkedRecs.has(r.id)}
                    onChange={() => {
                      setCheckedRecs(prev => {
                        const n = new Set(prev)
                        n.has(r.id) ? n.delete(r.id) : n.add(r.id)
                        return n
                      })
                    }} />
                  <div style={{ flex: 1 }}>
                    <div style={{ fontSize: '0.8125rem', fontWeight: 500, color: '#111827' }}>{r.title}</div>
                    <div style={{ fontSize: '0.75rem', color: '#16a34a', marginTop: '0.1rem' }}>Saves ₹{r.savings_monthly.toFixed(0)}/month</div>
                  </div>
                </label>
              ))}
            </div>
            <div style={{ background: '#f0fdf4', border: '2px solid #86efac', borderRadius: 14, padding: '1.5rem', textAlign: 'center', minWidth: 190 }}>
              <div style={{ fontSize: '0.75rem', color: '#6b7280', marginBottom: '0.5rem' }}>Projected next bill</div>
              <div style={{ fontSize: '2.5rem', fontWeight: 700, color: '#15803d', lineHeight: 1.1 }}>₹{projected.toFixed(0)}</div>
              <div style={{ fontSize: '0.75rem', color: '#9ca3af', marginTop: '0.35rem' }}>vs ₹{lastBill.toFixed(0)} current</div>
              {checkedSavings > 0 && (
                <div style={{ marginTop: '0.875rem', background: '#dcfce7', borderRadius: 8, padding: '0.5rem' }}>
                  <div style={{ fontSize: '0.875rem', fontWeight: 700, color: '#15803d' }}>You save ₹{checkedSavings.toFixed(0)}/mo</div>
                </div>
              )}
            </div>
          </div>
        </div>
      )}
    </div>
  )
}
