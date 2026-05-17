import { useState, useRef, useEffect } from 'react'
import { MessageCircle, X, Send, Zap, Bot } from 'lucide-react'
import { chatApi } from '../../utils/api'

const QUICK = ['Why is my bill high?', 'Which appliance costs most?', 'How to reduce AC cost?', 'Is solar worth it?']

export default function Chatbot() {
  const [open, setOpen] = useState(false)
  const [messages, setMessages] = useState([
    { role: 'assistant', text: 'Hi! I\'m your AI energy advisor powered by Google Gemini. Ask me anything about your electricity bill — I give personalised advice based on your actual data.' }
  ])
  const [input, setInput] = useState('')
  const [loading, setLoading] = useState(false)
  const bottomRef = useRef()

  useEffect(() => { bottomRef.current?.scrollIntoView({ behavior: 'smooth' }) }, [messages, open])

  const send = async (text) => {
    const msg = text || input.trim()
    if (!msg || loading) return
    setInput('')
    setMessages(p => [...p, { role: 'user', text: msg }])
    setLoading(true)
    try {
      const res = await chatApi.send(msg)
      setMessages(p => [...p, { role: 'assistant', text: res.data.reply }])
    } catch {
      setMessages(p => [...p, { role: 'assistant', text: 'Sorry, could not connect. Please try again.' }])
    } finally { setLoading(false) }
  }

  return (
    <>
      <button onClick={() => setOpen(!open)} style={{
        position: 'fixed', bottom: '1.5rem', right: '1.5rem', zIndex: 1000,
        width: 54, height: 54, borderRadius: '50%', background: '#16a34a',
        border: 'none', cursor: 'pointer', display: 'flex', alignItems: 'center', justifyContent: 'center',
        boxShadow: '0 4px 16px rgba(22,163,74,0.45)',
      }}>
        {open ? <X size={22} color="white" /> : <MessageCircle size={22} color="white" />}
      </button>

      {open && (
        <div style={{
          position: 'fixed', bottom: '5.5rem', right: '1.5rem', zIndex: 999,
          width: 340, height: 490, background: 'white', borderRadius: 16,
          border: '1px solid #e5e7eb', display: 'flex', flexDirection: 'column',
          boxShadow: '0 20px 60px rgba(0,0,0,0.15)',
        }}>
          <div style={{ padding: '0.875rem 1rem', borderBottom: '1px solid #f3f4f6', display: 'flex', gap: '0.625rem', alignItems: 'center' }}>
            <div style={{ background: '#dcfce7', borderRadius: 8, padding: '0.375rem', display: 'flex' }}>
              <Bot size={16} color="#16a34a" />
            </div>
            <div>
              <div style={{ fontWeight: 600, fontSize: '0.875rem' }}>AI Energy Advisor</div>
              <div style={{ fontSize: '0.6875rem', color: '#9ca3af' }}>Powered by Google Gemini · Free</div>
            </div>
          </div>

          <div style={{ flex: 1, overflowY: 'auto', padding: '0.75rem', display: 'flex', flexDirection: 'column', gap: '0.625rem' }}>
            {messages.map((m, i) => (
              <div key={i} style={{ display: 'flex', justifyContent: m.role === 'user' ? 'flex-end' : 'flex-start' }}>
                <div style={{
                  maxWidth: '85%', padding: '0.5rem 0.75rem',
                  borderRadius: m.role === 'user' ? '12px 12px 2px 12px' : '12px 12px 12px 2px',
                  background: m.role === 'user' ? '#16a34a' : '#f3f4f6',
                  color: m.role === 'user' ? 'white' : '#1f2937',
                  fontSize: '0.8125rem', lineHeight: 1.55,
                }}>
                  {m.text}
                </div>
              </div>
            ))}
            {loading && (
              <div style={{ display: 'flex', justifyContent: 'flex-start' }}>
                <div style={{ background: '#f3f4f6', borderRadius: '12px 12px 12px 2px', padding: '0.5rem 0.875rem', fontSize: '0.75rem', color: '#9ca3af' }}>
                  Thinking…
                </div>
              </div>
            )}
            <div ref={bottomRef} />
          </div>

          {messages.length === 1 && (
            <div style={{ padding: '0 0.75rem', display: 'flex', flexWrap: 'wrap', gap: '0.375rem' }}>
              {QUICK.map(q => (
                <button key={q} onClick={() => send(q)} style={{
                  background: '#f0fdf4', border: '1px solid #bbf7d0', borderRadius: 20,
                  padding: '0.25rem 0.625rem', fontSize: '0.6875rem', color: '#15803d',
                  cursor: 'pointer', fontFamily: 'inherit',
                }}>{q}</button>
              ))}
            </div>
          )}

          <div style={{ padding: '0.75rem', borderTop: '1px solid #f3f4f6', display: 'flex', gap: '0.5rem' }}>
            <input value={input} onChange={e => setInput(e.target.value)}
              onKeyDown={e => e.key === 'Enter' && !e.shiftKey && send()}
              placeholder="Ask about your electricity bill…"
              style={{ flex: 1, fontSize: '0.8125rem', borderRadius: 20, padding: '0.4rem 0.875rem' }} />
            <button onClick={() => send()} disabled={!input.trim() || loading} style={{
              background: '#16a34a', border: 'none', borderRadius: '50%', width: 34, height: 34,
              display: 'flex', alignItems: 'center', justifyContent: 'center', cursor: 'pointer', flexShrink: 0,
            }}>
              <Send size={14} color="white" />
            </button>
          </div>
        </div>
      )}
    </>
  )
}
