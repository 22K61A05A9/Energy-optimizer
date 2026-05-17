import { useState, useEffect } from 'react'
import { recsApi } from '../utils/api'
import { CheckCircle, Circle, TrendingDown, RefreshCw, ArrowUpCircle, Zap, Sun, Calendar } from 'lucide-react'
import toast from 'react-hot-toast'

const TYPE = {
  upgrade:     { label:'Upgrade', color:'#2563eb', bg:'#dbeafe', icon:ArrowUpCircle },
  behaviour:   { label:'Habit Change', color:'#16a34a', bg:'#dcfce7', icon:Zap },
  schedule:    { label:'Schedule', color:'#d97706', bg:'#fef3c7', icon:Calendar },
  solar:       { label:'Solar', color:'#7c3aed', bg:'#ede9fe', icon:Sun },
  replacement: { label:'Replace', color:'#dc2626', bg:'#fee2e2', icon:RefreshCw },
}
const PRI = {1:'High Impact',2:'Medium',3:'Low'}
const PRI_COLOR = {1:'#dc2626',2:'#d97706',3:'#6b7280'}

export default function RecommendationsPage() {
  const [recs, setRecs] = useState([])
  const [generating, setGenerating] = useState(false)
  const [filter, setFilter] = useState('all')

  const load = () => recsApi.getAll().then(r => setRecs(r.data)).catch(() => {})
  useEffect(() => { load() }, [])

  const generate = async () => {
    setGenerating(true)
    try {
      await recsApi.generate(); load()
      toast.success('AI recommendations updated!')
    } catch (err) { toast.error(err.response?.data?.detail || 'Please add bills and appliances first.') }
    finally { setGenerating(false) }
  }

  const toggle = async (id) => { await recsApi.toggleFollow(id); load() }

  const filtered = filter === 'all' ? recs : recs.filter(r => r.rec_type === filter)
  const totalSavings = recs.reduce((s, r) => s + r.savings_monthly, 0)
  const followedSavings = recs.filter(r => r.is_followed).reduce((s, r) => s + r.savings_monthly, 0)
  const followedCount = recs.filter(r => r.is_followed).length

  return (
    <div>
      <div className="page-header" style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start', flexWrap: 'wrap', gap: '1rem' }}>
        <div><h1>AI Recommendations</h1><p>Personalised tips powered by Google Gemini AI based on your actual data</p></div>
        <button className="btn btn-primary" onClick={generate} disabled={generating}>
          <RefreshCw size={15} style={{ animation: generating ? 'spin 1s linear infinite' : 'none' }} />
          {generating ? 'Analysing…' : 'Refresh Recommendations'}
        </button>
      </div>

      {recs.length > 0 && (
        <div className="grid-3" style={{ marginBottom: '1.5rem' }}>
          <div className="card">
            <div style={{ fontSize: '0.75rem', color: '#6b7280', marginBottom: '0.25rem' }}>Total potential savings</div>
            <div style={{ fontSize: '1.75rem', fontWeight: 700, color: '#16a34a' }}>₹{totalSavings.toFixed(0)}<span style={{ fontSize: '1rem', fontWeight: 400 }}>/month</span></div>
          </div>
          <div className="card">
            <div style={{ fontSize: '0.75rem', color: '#6b7280', marginBottom: '0.25rem' }}>You're following tips saving</div>
            <div style={{ fontSize: '1.75rem', fontWeight: 700, color: '#2563eb' }}>₹{followedSavings.toFixed(0)}<span style={{ fontSize: '1rem', fontWeight: 400 }}>/month</span></div>
          </div>
          <div className="card">
            <div style={{ fontSize: '0.75rem', color: '#6b7280', marginBottom: '0.25rem' }}>Tips followed</div>
            <div style={{ fontSize: '1.75rem', fontWeight: 700 }}>{followedCount} <span style={{ fontSize: '1rem', fontWeight: 400, color: '#6b7280' }}>of {recs.length}</span></div>
          </div>
        </div>
      )}

      <div style={{ display: 'flex', gap: '0.5rem', marginBottom: '1.25rem', flexWrap: 'wrap' }}>
        {['all','upgrade','behaviour','schedule','solar','replacement'].map(f => (
          <button key={f} onClick={() => setFilter(f)} style={{
            padding: '0.375rem 0.875rem', borderRadius: 20, cursor: 'pointer',
            fontFamily: 'inherit', fontSize: '0.8125rem', fontWeight: 500, border: '1px solid',
            background: filter === f ? '#16a34a' : 'white',
            color: filter === f ? 'white' : '#4b5563',
            borderColor: filter === f ? '#16a34a' : '#d1d5db',
            transition: 'all 0.15s',
          }}>
            {f === 'all' ? 'All' : TYPE[f]?.label}
          </button>
        ))}
      </div>

      {filtered.length === 0 ? (
        <div className="card empty-state">
          <TrendingDown size={48} style={{ margin: '0 auto 1rem', color: '#d1d5db', display: 'block' }} />
          <p style={{ fontWeight: 600, fontSize: '1rem' }}>No recommendations yet</p>
          <p style={{ fontSize: '0.875rem', marginTop: '0.5rem' }}>Add your bills and appliances, then click Refresh Recommendations</p>
        </div>
      ) : (
        <div style={{ display: 'grid', gap: '1rem' }}>
          {filtered.map(r => {
            const cfg = TYPE[r.rec_type] || TYPE.behaviour
            const Icon = cfg.icon
            return (
              <div key={r.id} className="card" style={{ borderLeft: `3px solid ${cfg.color}` }}>
                <div style={{ display: 'flex', gap: '1rem', alignItems: 'flex-start' }}>
                  <div style={{ background: cfg.bg, borderRadius: 8, padding: '0.5rem', flexShrink: 0 }}>
                    <Icon size={18} color={cfg.color} />
                  </div>
                  <div style={{ flex: 1 }}>
                    <div style={{ display: 'flex', gap: '0.5rem', alignItems: 'center', marginBottom: '0.4rem', flexWrap: 'wrap' }}>
                      <span className="badge" style={{ background: cfg.bg, color: cfg.color }}>{cfg.label}</span>
                      <span style={{ fontSize: '0.7rem', color: PRI_COLOR[r.priority], fontWeight: 600 }}>● {PRI[r.priority]}</span>
                      {r.appliance_name && <span className="badge badge-amber">{r.appliance_name}</span>}
                    </div>
                    <h3 style={{ fontSize: '0.9375rem', fontWeight: 600, marginBottom: '0.5rem', color: '#111827' }}>{r.title}</h3>
                    <p style={{ fontSize: '0.8125rem', color: '#4b5563', lineHeight: 1.65 }}>{r.message}</p>
                  </div>
                  <div style={{ textAlign: 'right', flexShrink: 0 }}>
                    <div style={{ fontWeight: 700, fontSize: '1.25rem', color: '#16a34a' }}>₹{r.savings_monthly.toFixed(0)}</div>
                    <div style={{ fontSize: '0.75rem', color: '#9ca3af' }}>per month</div>
                    <button onClick={() => toggle(r.id)} style={{
                      marginTop: '0.75rem', display: 'flex', alignItems: 'center', gap: '0.375rem',
                      background: 'none', border: 'none', cursor: 'pointer', fontFamily: 'inherit',
                      fontSize: '0.8125rem', fontWeight: 500,
                      color: r.is_followed ? '#16a34a' : '#9ca3af',
                    }}>
                      {r.is_followed ? <CheckCircle size={16} /> : <Circle size={16} />}
                      {r.is_followed ? 'Following' : 'Follow tip'}
                    </button>
                  </div>
                </div>
              </div>
            )
          })}
        </div>
      )}
    </div>
  )
}
