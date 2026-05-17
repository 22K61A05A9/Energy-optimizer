import { useState, useEffect } from 'react'
import { appliancesApi } from '../utils/api'
import { Plus, Trash2, Zap, Star } from 'lucide-react'
import toast from 'react-hot-toast'

const NAMES = ['Air Conditioner','Refrigerator','Washing Machine','Water Heater','Television','Ceiling Fan','LED Bulb','Microwave','Computer/Laptop','Iron','Mixer/Grinder','Other']
const EMOJIS = { 'Air Conditioner':'❄️','Refrigerator':'🧊','Washing Machine':'🫧','Water Heater':'🚿','Television':'📺','Ceiling Fan':'💨','LED Bulb':'💡','Microwave':'📡','Computer/Laptop':'💻','Iron':'👕','Mixer/Grinder':'⚡','Other':'🔌' }
const DEFAULT = { name:'Air Conditioner', brand:'', star_rating:3, wattage:1600, daily_hours:8, quantity:1, age_years:0 }

function Stars({ value, onChange }) {
  return (
    <div style={{ display: 'flex', gap: '0.25rem' }}>
      {[1,2,3,4,5].map(n => (
        <button key={n} type="button" onClick={() => onChange(n)} style={{ background: 'none', border: 'none', cursor: 'pointer', padding: 2, lineHeight: 1 }}>
          <Star size={22} fill={n <= value ? '#d97706' : 'none'} color={n <= value ? '#d97706' : '#d1d5db'} />
        </button>
      ))}
      <span style={{ fontSize: '0.8125rem', color: '#6b7280', marginLeft: '0.25rem', alignSelf: 'center' }}>{value} Star BEE Rating</span>
    </div>
  )
}

export default function AppliancesPage() {
  const [appliances, setAppliances] = useState([])
  const [presets, setPresets] = useState({})
  const [showForm, setShowForm] = useState(false)
  const [form, setForm] = useState(DEFAULT)
  const [loading, setLoading] = useState(false)

  const load = () => appliancesApi.getAll().then(r => setAppliances(r.data)).catch(() => {})
  useEffect(() => {
    load()
    appliancesApi.getPresets().then(r => setPresets(r.data)).catch(() => {})
  }, [])

  const set = (k, v) => setForm(f => ({ ...f, [k]: v }))

  useEffect(() => {
    if (presets[form.name] && form.star_rating) {
      const w = presets[form.name][form.star_rating] || presets[form.name][3]
      if (w) set('wattage', w)
    }
  }, [form.name, form.star_rating])

  const submit = async (e) => {
    e.preventDefault()
    setLoading(true)
    try {
      await appliancesApi.add({ ...form, wattage: parseFloat(form.wattage), daily_hours: parseFloat(form.daily_hours), quantity: parseInt(form.quantity), age_years: parseFloat(form.age_years) })
      toast.success('Appliance added!')
      setShowForm(false); setForm(DEFAULT); load()
    } catch { toast.error('Failed to add appliance') }
    finally { setLoading(false) }
  }

  const remove = async (id) => { await appliancesApi.delete(id); load(); toast.success('Removed') }

  const totalKwh = appliances.reduce((s, a) => s + (a.monthly_kwh || 0), 0)
  const estimatedCost = totalKwh * 6

  return (
    <div>
      <div className="page-header" style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start' }}>
        <div><h1>My Appliances</h1><p>Add appliances with their BEE star ratings for accurate AI analysis</p></div>
        <button className="btn btn-primary" onClick={() => setShowForm(!showForm)}><Plus size={15} /> Add Appliance</button>
      </div>

      {appliances.length > 0 && (
        <div className="grid-2" style={{ marginBottom: '1.5rem' }}>
          <div className="card" style={{ display: 'flex', gap: '1rem', alignItems: 'center' }}>
            <div style={{ background: '#dbeafe', borderRadius: 10, padding: '0.625rem' }}><Zap size={20} color="#2563eb" /></div>
            <div>
              <div style={{ fontSize: '0.75rem', color: '#6b7280' }}>Estimated monthly consumption</div>
              <div style={{ fontSize: '1.5rem', fontWeight: 700 }}>{totalKwh.toFixed(1)} <span style={{ fontSize: '0.875rem', color: '#6b7280', fontWeight: 400 }}>kWh/month</span></div>
            </div>
          </div>
          <div className="card" style={{ display: 'flex', gap: '1rem', alignItems: 'center' }}>
            <div style={{ background: '#dcfce7', borderRadius: 10, padding: '0.625rem' }}><Zap size={20} color="#16a34a" /></div>
            <div>
              <div style={{ fontSize: '0.75rem', color: '#6b7280' }}>Estimated monthly cost (@₹6/unit)</div>
              <div style={{ fontSize: '1.5rem', fontWeight: 700 }}>₹{estimatedCost.toFixed(0)} <span style={{ fontSize: '0.875rem', color: '#6b7280', fontWeight: 400 }}>approx</span></div>
            </div>
          </div>
        </div>
      )}

      {showForm && (
        <div className="card" style={{ marginBottom: '1.5rem' }}>
          <h3 style={{ marginBottom: '1.25rem', fontSize: '1rem' }}>Add new appliance</h3>
          <form onSubmit={submit}>
            <div className="grid-2">
              <div className="form-group">
                <label>Appliance type</label>
                <select value={form.name} onChange={e => set('name', e.target.value)}>
                  {NAMES.map(n => <option key={n}>{n}</option>)}
                </select>
              </div>
              <div className="form-group">
                <label>Brand (optional)</label>
                <input value={form.brand} onChange={e => set('brand', e.target.value)} placeholder="e.g. LG, Samsung, Voltas" />
              </div>
            </div>
            <div className="form-group">
              <label>BEE Star Rating <span style={{ color: '#9ca3af', fontWeight: 400 }}>(check the yellow label on your appliance)</span></label>
              <Stars value={form.star_rating} onChange={v => set('star_rating', v)} />
            </div>
            <div className="grid-2">
              <div className="form-group">
                <label>Wattage (W) <span style={{ fontSize: '0.7rem', color: '#16a34a' }}>auto-filled from star rating</span></label>
                <input type="number" min="1" required value={form.wattage} onChange={e => set('wattage', e.target.value)} />
              </div>
              <div className="form-group">
                <label>Daily usage (hours/day)</label>
                <input type="number" min="0.1" max="24" step="0.5" required value={form.daily_hours} onChange={e => set('daily_hours', e.target.value)} />
              </div>
              <div className="form-group">
                <label>Quantity</label>
                <input type="number" min="1" value={form.quantity} onChange={e => set('quantity', e.target.value)} />
              </div>
              <div className="form-group">
                <label>Age (years)</label>
                <input type="number" min="0" step="0.5" value={form.age_years} onChange={e => set('age_years', e.target.value)} />
              </div>
            </div>
            <div style={{ background: '#f0fdf4', border: '1px solid #bbf7d0', borderRadius: 8, padding: '0.75rem', marginBottom: '1rem', fontSize: '0.8125rem', color: '#15803d' }}>
              📊 Estimated: <strong>{((form.wattage * form.daily_hours * 30 * form.quantity) / 1000).toFixed(1)} kWh/month</strong> → approx <strong>₹{(((form.wattage * form.daily_hours * 30 * form.quantity) / 1000) * 6).toFixed(0)}/month</strong>
            </div>
            <div style={{ display: 'flex', gap: '0.5rem' }}>
              <button type="submit" className="btn btn-primary" disabled={loading}>{loading ? 'Adding…' : 'Add Appliance'}</button>
              <button type="button" className="btn btn-outline" onClick={() => setShowForm(false)}>Cancel</button>
            </div>
          </form>
        </div>
      )}

      {appliances.length === 0 && !showForm ? (
        <div className="card empty-state">
          <Zap size={48} style={{ margin: '0 auto 1rem', color: '#d1d5db', display: 'block' }} />
          <p style={{ fontWeight: 600, fontSize: '1rem' }}>No appliances added</p>
          <p style={{ fontSize: '0.875rem', marginTop: '0.5rem' }}>Add your appliances with BEE star ratings to get precise AI recommendations</p>
        </div>
      ) : (
        <div style={{ display: 'grid', gap: '0.75rem' }}>
          {appliances.map(a => (
            <div key={a.id} className="card" style={{ display: 'flex', alignItems: 'center', gap: '1rem', padding: '1rem 1.25rem' }}>
              <div style={{ fontSize: '1.5rem', width: 40, textAlign: 'center', flexShrink: 0 }}>{EMOJIS[a.name] || '⚡'}</div>
              <div style={{ flex: 1 }}>
                <div style={{ fontWeight: 600, fontSize: '0.9375rem' }}>{a.name} {a.quantity > 1 ? `×${a.quantity}` : ''}</div>
                <div style={{ fontSize: '0.8125rem', color: '#6b7280', marginTop: '0.2rem' }}>
                  {a.brand && `${a.brand} · `}
                  {'⭐'.repeat(a.star_rating || 0)}{a.star_rating ? ` (${a.star_rating}-star)` : ''} · {a.wattage}W · {a.daily_hours}h/day
                  {a.age_years > 0 ? ` · ${a.age_years} yrs old` : ''}
                </div>
              </div>
              <div style={{ textAlign: 'right', flexShrink: 0 }}>
                <div style={{ fontWeight: 700, color: '#16a34a', fontSize: '1rem' }}>{a.monthly_kwh} kWh</div>
                <div style={{ fontSize: '0.75rem', color: '#9ca3af' }}>≈ ₹{((a.monthly_kwh || 0) * 6).toFixed(0)}/month</div>
              </div>
              <button onClick={() => remove(a.id)} className="btn btn-danger" style={{ padding: '0.4rem', flexShrink: 0 }}><Trash2 size={14} /></button>
            </div>
          ))}
        </div>
      )}
    </div>
  )
}
