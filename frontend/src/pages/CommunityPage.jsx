import { useState, useEffect } from 'react'
import { communityApi } from '../utils/api'
import { Heart, Trophy, Send, Users } from 'lucide-react'
import toast from 'react-hot-toast'

export default function CommunityPage() {
  const [tips, setTips] = useState([])
  const [leaders, setLeaders] = useState([])
  const [tip, setTip] = useState('')
  const [savings, setSavings] = useState('')
  const [tab, setTab] = useState('tips')
  const [loading, setLoading] = useState(false)

  const load = () => {
    communityApi.getTips().then(r => setTips(r.data)).catch(() => {})
    communityApi.leaderboard().then(r => setLeaders(r.data)).catch(() => {})
  }
  useEffect(() => { load() }, [])

  const post = async (e) => {
    e.preventDefault()
    if (!tip.trim()) return
    setLoading(true)
    try {
      await communityApi.postTip({ tip, savings_claimed: savings ? parseFloat(savings) : undefined })
      setTip(''); setSavings(''); load()
      toast.success('Tip shared with the community!')
    } catch { toast.error('Failed to share') }
    finally { setLoading(false) }
  }

  const like = async (id) => { await communityApi.like(id); load() }

  return (
    <div>
      <div className="page-header"><h1>Community</h1><p>Share energy-saving tips and see who's saving the most</p></div>

      <div style={{ display: 'flex', gap: '0.5rem', marginBottom: '1.5rem', background: '#f3f4f6', borderRadius: 10, padding: '0.25rem', width: 'fit-content' }}>
        {['tips','leaderboard'].map(t => (
          <button key={t} onClick={() => setTab(t)} style={{
            padding: '0.5rem 1.25rem', border: 'none', borderRadius: 8, cursor: 'pointer',
            fontFamily: 'inherit', fontWeight: 500, fontSize: '0.875rem',
            background: tab === t ? 'white' : 'transparent',
            color: tab === t ? '#111827' : '#6b7280',
            boxShadow: tab === t ? '0 1px 3px rgba(0,0,0,0.08)' : 'none',
          }}>
            {t === 'tips' ? '💡 Community Tips' : '🏆 Leaderboard'}
          </button>
        ))}
      </div>

      {tab === 'tips' && (
        <>
          <div className="card" style={{ marginBottom: '1.5rem' }}>
            <h3 style={{ marginBottom: '1rem', fontSize: '1rem' }}>Share a tip that worked for you</h3>
            <form onSubmit={post}>
              <div className="form-group">
                <textarea rows={3} value={tip} onChange={e => setTip(e.target.value)}
                  placeholder="e.g. I started using AC at 26°C instead of 22°C and saved ₹400/month! Also set a 2-hour timer instead of running all night."
                  style={{ resize: 'vertical' }} />
              </div>
              <div style={{ display: 'flex', gap: '0.75rem', alignItems: 'flex-end' }}>
                <div style={{ flex: 1 }}>
                  <label>Monthly savings achieved (₹) — optional</label>
                  <input type="number" min="0" value={savings} onChange={e => setSavings(e.target.value)} placeholder="e.g. 400" />
                </div>
                <button type="submit" className="btn btn-primary" disabled={loading || !tip.trim()}>
                  <Send size={14} /> Share Tip
                </button>
              </div>
            </form>
          </div>

          {tips.length === 0 ? (
            <div className="card empty-state">
              <Users size={48} style={{ margin: '0 auto 1rem', color: '#d1d5db', display: 'block' }} />
              <p style={{ fontWeight: 600 }}>No tips yet</p>
              <p style={{ fontSize: '0.875rem', marginTop: '0.5rem' }}>Be the first to share a money-saving tip!</p>
            </div>
          ) : (
            <div style={{ display: 'grid', gap: '0.75rem' }}>
              {tips.map(t => (
                <div key={t.id} className="card">
                  <div style={{ display: 'flex', gap: '0.75rem', alignItems: 'flex-start' }}>
                    <div style={{ flex: 1 }}>
                      <div style={{ display: 'flex', gap: '0.5rem', alignItems: 'center', marginBottom: '0.625rem', flexWrap: 'wrap' }}>
                        <div style={{ width: 30, height: 30, borderRadius: '50%', background: '#dcfce7', display: 'flex', alignItems: 'center', justifyContent: 'center', fontWeight: 700, fontSize: '0.8125rem', color: '#15803d', flexShrink: 0 }}>
                          {t.user_name?.[0]?.toUpperCase()}
                        </div>
                        <span style={{ fontSize: '0.875rem', fontWeight: 600 }}>{t.user_name}</span>
                        {t.city && <span style={{ fontSize: '0.8125rem', color: '#9ca3af' }}>· {t.city}</span>}
                        {t.savings_claimed && <span className="badge badge-green">Saved ₹{t.savings_claimed}/month</span>}
                      </div>
                      <p style={{ fontSize: '0.875rem', color: '#374151', lineHeight: 1.65 }}>{t.tip}</p>
                    </div>
                    <button onClick={() => like(t.id)} style={{ display: 'flex', flexDirection: 'column', alignItems: 'center', gap: '0.25rem', background: 'none', border: 'none', cursor: 'pointer', color: '#e11d48', flexShrink: 0 }}>
                      <Heart size={20} />
                      <span style={{ fontSize: '0.75rem', fontWeight: 600 }}>{t.likes}</span>
                    </button>
                  </div>
                </div>
              ))}
            </div>
          )}
        </>
      )}

      {tab === 'leaderboard' && (
        <div className="card" style={{ padding: 0, overflow: 'hidden' }}>
          <div style={{ padding: '1rem 1.25rem', borderBottom: '1px solid #e5e7eb', display: 'flex', alignItems: 'center', gap: '0.5rem' }}>
            <Trophy size={18} color="#d97706" />
            <h3 style={{ fontSize: '1rem' }}>Top bill reducers — month over month</h3>
          </div>
          {leaders.length === 0 ? (
            <div className="empty-state" style={{ padding: '2rem' }}>
              <p>No data yet. Keep adding bills to appear here!</p>
            </div>
          ) : (
            <table style={{ width: '100%', borderCollapse: 'collapse', fontSize: '0.875rem' }}>
              <thead>
                <tr style={{ background: '#f9fafb', borderBottom: '1px solid #e5e7eb' }}>
                  {['Rank','Name','City','Reduction'].map(h => (
                    <th key={h} style={{ padding: '0.75rem 1rem', textAlign: 'left', fontWeight: 600, color: '#374151', fontSize: '0.8125rem' }}>{h}</th>
                  ))}
                </tr>
              </thead>
              <tbody>
                {leaders.map((l, i) => (
                  <tr key={i} style={{ borderBottom: i < leaders.length - 1 ? '1px solid #f3f4f6' : 'none' }}>
                    <td style={{ padding: '0.875rem 1rem', fontSize: '1.125rem' }}>
                      {i === 0 ? '🥇' : i === 1 ? '🥈' : i === 2 ? '🥉' : `#${i+1}`}
                    </td>
                    <td style={{ padding: '0.875rem 1rem', fontWeight: 500 }}>{l.name}</td>
                    <td style={{ padding: '0.875rem 1rem', color: '#6b7280' }}>{l.city || '—'}</td>
                    <td style={{ padding: '0.875rem 1rem', fontWeight: 700, color: '#16a34a' }}>↓ {l.reduction_pct}%</td>
                  </tr>
                ))}
              </tbody>
            </table>
          )}
        </div>
      )}
    </div>
  )
}
