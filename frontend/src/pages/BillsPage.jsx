import { useState, useEffect } from 'react'
import { billsApi } from '../utils/api'
import { Plus, Trash2, FileText, Upload } from 'lucide-react'
import toast from 'react-hot-toast'

const MONTHS = ['January','February','March','April','May','June','July','August','September','October','November','December']
const YEARS  = [2022, 2023, 2024, 2025, 2026]

const EMPTY = { month: 'January', year: 2025, units_consumed: '', total_amount: '' }

export default function BillsPage() {
  const [bills, setBills]       = useState([])
  const [showForm, setShowForm] = useState(false)
  const [tab, setTab]           = useState('manual')
  const [form, setForm]         = useState(EMPTY)
  const [file, setFile]         = useState(null)
  const [loading, setLoading]   = useState(false)

  const load = () => billsApi.getAll().then(r => setBills(r.data)).catch(() => {})
  useEffect(() => { load() }, [])

  const set = (k, v) => setForm(f => ({ ...f, [k]: v }))

  /* ── Manual submit ── */
  const submitManual = async (e) => {
    e.preventDefault()
    const u = parseFloat(form.units_consumed)
    const a = parseFloat(form.total_amount)
    if (!u || u <= 0) return toast.error('Enter valid units consumed')
    if (!a || a <= 0) return toast.error('Enter valid bill amount')
    setLoading(true)
    try {
      await billsApi.addManual({ month: form.month, year: parseInt(form.year), units_consumed: u, total_amount: a })
      toast.success('Bill added!')
      setShowForm(false); setForm(EMPTY); load()
    } catch (err) {
      toast.error(err.response?.data?.detail || 'Failed to add bill')
    } finally { setLoading(false) }
  }

  /* ── PDF upload submit ── */
  const submitUpload = async (e) => {
    e.preventDefault()
    if (!file) return toast.error('Please select a PDF file')
    setLoading(true)
    const fd = new FormData()
    fd.append('file', file)
    fd.append('month', form.month)
    fd.append('year', String(form.year))
    try {
      await billsApi.upload(fd)
      toast.success('Bill uploaded and parsed!')
      setShowForm(false); setFile(null); load()
    } catch (err) {
      toast.error(err.response?.data?.detail || 'PDF parsing failed — please use Manual Entry')
    } finally { setLoading(false) }
  }

  const del = async (id) => {
    if (!confirm('Delete this bill?')) return
    await billsApi.delete(id); load(); toast.success('Deleted')
  }

  const tariffPreview = form.units_consumed && form.total_amount
    ? (parseFloat(form.total_amount) / parseFloat(form.units_consumed)).toFixed(2)
    : null

  return (
    <div>
      <div className="page-header" style={{ display:'flex', justifyContent:'space-between', alignItems:'flex-start' }}>
        <div><h1>Electricity Bills</h1><p>Add 2–3 months of bills for the most accurate recommendations</p></div>
        <button className="btn btn-primary" onClick={() => setShowForm(!showForm)}><Plus size={15}/> Add Bill</button>
      </div>

      {showForm && (
        <div className="card" style={{ marginBottom:'1.5rem' }}>
          {/* Tab bar */}
          <div style={{ display:'flex', gap:'0.5rem', marginBottom:'1.25rem', background:'#f3f4f6', borderRadius:8, padding:'0.25rem' }}>
            {['manual','upload'].map(t => (
              <button key={t} onClick={() => setTab(t)} style={{
                flex:1, padding:'0.5rem', border:'none', borderRadius:6, cursor:'pointer',
                fontFamily:'inherit', fontWeight:500, fontSize:'0.875rem',
                background: tab===t ? 'white' : 'transparent',
                color:      tab===t ? '#111827' : '#6b7280',
                boxShadow:  tab===t ? '0 1px 3px rgba(0,0,0,0.08)' : 'none',
              }}>
                {t === 'manual' ? '✏️ Manual Entry' : '📄 Upload PDF'}
              </button>
            ))}
          </div>

          {tab === 'manual' ? (
            <form onSubmit={submitManual}>
              <div className="grid-2">
                <div className="form-group">
                  <label>Month</label>
                  <select value={form.month} onChange={e => set('month', e.target.value)}>
                    {MONTHS.map(m => <option key={m}>{m}</option>)}
                  </select>
                </div>
                <div className="form-group">
                  <label>Year</label>
                  <select value={form.year} onChange={e => set('year', e.target.value)}>
                    {YEARS.map(y => <option key={y}>{y}</option>)}
                  </select>
                </div>
                <div className="form-group">
                  <label>Units consumed (kWh)</label>
                  <input type="number" step="0.1" min="1" required
                    value={form.units_consumed}
                    onChange={e => set('units_consumed', e.target.value)}
                    placeholder="e.g. 320" />
                </div>
                <div className="form-group">
                  <label>Total bill amount (₹)</label>
                  <input type="number" step="0.01" min="1" required
                    value={form.total_amount}
                    onChange={e => set('total_amount', e.target.value)}
                    placeholder="e.g. 1850" />
                </div>
              </div>
              {tariffPreview && (
                <div style={{ background:'#f0fdf4', border:'1px solid #bbf7d0', borderRadius:8, padding:'0.625rem 0.875rem', marginBottom:'1rem', fontSize:'0.8125rem', color:'#15803d' }}>
                  Calculated tariff: <strong>₹{tariffPreview}/unit</strong>
                </div>
              )}
              <div style={{ display:'flex', gap:'0.5rem' }}>
                <button type="submit" className="btn btn-primary" disabled={loading}>{loading ? 'Saving…' : 'Save Bill'}</button>
                <button type="button" className="btn btn-outline" onClick={() => setShowForm(false)}>Cancel</button>
              </div>
            </form>
          ) : (
            <form onSubmit={submitUpload}>
              <div className="grid-2">
                <div className="form-group">
                  <label>Month</label>
                  <select value={form.month} onChange={e => set('month', e.target.value)}>
                    {MONTHS.map(m => <option key={m}>{m}</option>)}
                  </select>
                </div>
                <div className="form-group">
                  <label>Year</label>
                  <select value={form.year} onChange={e => set('year', e.target.value)}>
                    {YEARS.map(y => <option key={y}>{y}</option>)}
                  </select>
                </div>
              </div>
              <div className="form-group">
                <label>Electricity bill PDF</label>
                <input type="file" accept="application/pdf" onChange={e => setFile(e.target.files[0])} required />
                <p style={{ fontSize:'0.75rem', color:'#9ca3af', marginTop:'0.375rem' }}>
                  Units and amount will be extracted automatically. If parsing fails, use Manual Entry.
                </p>
              </div>
              <div style={{ display:'flex', gap:'0.5rem' }}>
                <button type="submit" className="btn btn-primary" disabled={loading}>
                  <Upload size={14}/>{loading ? 'Parsing PDF…' : 'Upload & Parse'}
                </button>
                <button type="button" className="btn btn-outline" onClick={() => setShowForm(false)}>Cancel</button>
              </div>
            </form>
          )}
        </div>
      )}

      {bills.length === 0 ? (
        <div className="card empty-state">
          <FileText size={48} style={{ margin:'0 auto 1rem', color:'#d1d5db', display:'block' }}/>
          <p style={{ fontWeight:600, fontSize:'1rem' }}>No bills added yet</p>
          <p style={{ fontSize:'0.875rem', marginTop:'0.5rem' }}>Add your electricity bills to start getting AI recommendations</p>
        </div>
      ) : (
        <div className="card" style={{ padding:0, overflow:'hidden' }}>
          <table style={{ width:'100%', borderCollapse:'collapse', fontSize:'0.875rem' }}>
            <thead>
              <tr style={{ background:'#f9fafb', borderBottom:'1px solid #e5e7eb' }}>
                {['Month / Year','Units (kWh)','Amount (₹)','Rate (₹/unit)','Delete'].map(h => (
                  <th key={h} style={{ padding:'0.75rem 1rem', textAlign:'left', fontWeight:600, color:'#374151', fontSize:'0.8125rem' }}>{h}</th>
                ))}
              </tr>
            </thead>
            <tbody>
              {bills.map((b, i) => (
                <tr key={b.id} style={{ borderBottom: i < bills.length-1 ? '1px solid #f3f4f6' : 'none' }}>
                  <td style={{ padding:'0.875rem 1rem', fontWeight:500 }}>{b.month} {b.year}</td>
                  <td style={{ padding:'0.875rem 1rem', fontFamily:'monospace' }}>{b.units_consumed}</td>
                  <td style={{ padding:'0.875rem 1rem', fontWeight:600, color:'#16a34a', fontFamily:'monospace' }}>₹{b.total_amount.toFixed(2)}</td>
                  <td style={{ padding:'0.875rem 1rem', color:'#6b7280', fontFamily:'monospace' }}>₹{b.tariff_rate ? b.tariff_rate.toFixed(2) : '—'}</td>
                  <td style={{ padding:'0.875rem 1rem' }}>
                    <button onClick={() => del(b.id)} className="btn btn-danger" style={{ padding:'0.35rem 0.625rem' }}>
                      <Trash2 size={13}/>
                    </button>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}
    </div>
  )
}
