'use client'

import { useEffect, useRef, useState } from 'react'
import { AnimatePresence, motion } from 'framer-motion'
import { MessageCircle, RotateCcw, Send, Sparkles, X } from 'lucide-react'
import { Button } from '@/components/ui/button'
import { navigate } from '@/lib/router'
import { formatPrice } from '@/lib/format'
import type { ChatMessage, ChatProductCard, ChatResponse } from '@/lib/types'
import { cn } from '@/lib/utils'

type WidgetMessage = {
  role: 'user' | 'assistant'
  content: string
  products?: ChatProductCard[]
  degraded?: boolean
  inventoryStatus?: ChatResponse['inventoryStatus']
}

const WELCOME: WidgetMessage = {
  role: 'assistant',
  content:
    "Hey — I'm the VELORA AI shopping assistant. I can check live stock, sizes, colors and prices across the whole drop, or help you find your next piece. What are you looking for?",
}

const SUGGESTIONS = [
  'Show me black hoodies',
  'Do you have oversized T-shirts?',
  'What sizes are available for the Apex hoodie?',
  'Show products under $50',
  'Recommend something from the new collection',
]

const STORAGE_KEY = 'velora_chat_history'

function ProductChips({ products, onOpen }: { products: ChatProductCard[]; onOpen: () => void }) {
  return (
    <div className="grid gap-2 mt-3">
      {products.map((p) => (
        <button
          key={p.slug + (p.size ?? '')}
          type="button"
          onClick={() => {
            navigate(`/product/${p.slug}`)
            onOpen()
          }}
          className="group flex items-center gap-3 rounded-md border border-border bg-card hover:border-accent/60 transition-colors p-2 text-left"
        >
          { }
          <img src={p.image ?? '/logo.svg'} alt="" className="size-11 rounded object-cover bg-secondary shrink-0" />
          <span className="min-w-0 flex-1">
            <span className="block text-xs font-medium truncate">{p.name}</span>
            <span className="block text-[11px] text-muted-foreground truncate">
              {p.colorName ?? ''}
              {p.size ? ` / ${p.size}` : ''}
              {typeof p.stock === 'number' && p.stock > 0 ? ` / ${p.stock} left` : ''}
            </span>
          </span>
          <span className="text-xs font-semibold shrink-0 group-hover:text-accent transition-colors">
            {formatPrice(p.effectivePriceCents)}
          </span>
        </button>
      ))}
    </div>
  )
}

export function ChatWidget() {
  const [open, setOpen] = useState(false)
  const [messages, setMessages] = useState<WidgetMessage[]>([WELCOME])
  const [input, setInput] = useState('')
  const [sending, setSending] = useState(false)
  const scrollRef = useRef<HTMLDivElement>(null)
  const historyRestored = useRef(false)

  // restore session history
  useEffect(() => {
    let frame: number | undefined
    try {
      const raw = sessionStorage.getItem(STORAGE_KEY)
      if (raw) {
        const parsed = JSON.parse(raw) as WidgetMessage[]
        if (Array.isArray(parsed) && parsed.length > 0) {
          frame = window.requestAnimationFrame(() => {
            historyRestored.current = true
            setMessages(parsed)
          })
        } else {
          historyRestored.current = true
        }
      } else {
        historyRestored.current = true
      }
    } catch {
      historyRestored.current = true
    }
    return () => {
      if (frame !== undefined) window.cancelAnimationFrame(frame)
    }
  }, [])

  // persist history
  useEffect(() => {
    if (!historyRestored.current) return
    try {
      sessionStorage.setItem(STORAGE_KEY, JSON.stringify(messages))
    } catch {
      // storage full/unavailable - ignore
    }
  }, [messages])

  // auto-scroll on new messages
  useEffect(() => {
    const el = scrollRef.current
    if (el) el.scrollTop = el.scrollHeight
  }, [messages, sending, open])

  const send = async (text?: string) => {
    const message = (text ?? input).trim()
    if (!message || sending) return
    setInput('')
    setSending(true)
    setMessages((m) => [...m, { role: 'user', content: message }])

    const history: ChatMessage[] = messages
      .filter((m) => m !== WELCOME || messages.indexOf(m) > 0)
      .slice(-8)
      .map((m) => ({ role: m.role, content: m.content }))

    try {
      const res = await fetch('/api/chat', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ message, history }),
      })
      if (!res.ok) throw new Error(`chat failed (${res.status})`)
      const data = (await res.json()) as ChatResponse
      setMessages((m) => [
        ...m,
        {
          role: 'assistant',
          content: data.reply,
          products: data.products?.slice(0, 4),
          degraded: data.degraded,
          inventoryStatus: data.inventoryStatus,
        },
      ])
    } catch {
      setMessages((m) => [
        ...m,
        {
          role: 'assistant',
          content: "I'm having trouble connecting right now. Please try again in a moment — or browse the shop while I restart.",
        },
      ])
    } finally {
      setSending(false)
    }
  }

  const clearChat = () => {
    setMessages([WELCOME])
    try {
      sessionStorage.removeItem(STORAGE_KEY)
    } catch {
      // ignore
    }
  }

  return (
    <>
      {/* floating trigger */}
      <motion.button
        type="button"
        aria-label={open ? 'Close chat assistant' : 'Open chat assistant'}
        onClick={() => setOpen((v) => !v)}
        whileHover={{ scale: 1.05 }}
        whileTap={{ scale: 0.95 }}
        className="fixed bottom-5 right-5 z-[70] size-14 rounded-full bg-accent text-white shadow-lg shadow-accent/25 flex items-center justify-center"
      >
        <AnimatePresence mode="wait" initial={false}>
          {open ? (
            <motion.span key="x" initial={{ rotate: -90, opacity: 0 }} animate={{ rotate: 0, opacity: 1 }} exit={{ rotate: 90, opacity: 0 }} transition={{ duration: 0.15 }}>
              <X className="size-6" />
            </motion.span>
          ) : (
            <motion.span key="chat" initial={{ rotate: 90, opacity: 0 }} animate={{ rotate: 0, opacity: 1 }} exit={{ rotate: -90, opacity: 0 }} transition={{ duration: 0.15 }}>
              <MessageCircle className="size-6" />
            </motion.span>
          )}
        </AnimatePresence>
        {!open && (
          <span className="absolute top-0.5 right-0.5 flex size-3">
            <span className="absolute inline-flex size-full animate-ping rounded-full bg-white opacity-60" />
            <span className="relative inline-flex size-3 rounded-full bg-white" />
          </span>
        )}
      </motion.button>

      {/* panel */}
      <AnimatePresence>
        {open && (
          <motion.div
            initial={{ opacity: 0, y: 24, scale: 0.97 }}
            animate={{ opacity: 1, y: 0, scale: 1 }}
            exit={{ opacity: 0, y: 24, scale: 0.97 }}
            transition={{ duration: 0.22, ease: 'easeOut' }}
            role="dialog"
            aria-label="VELORA AI shopping assistant"
            className="fixed z-[71] inset-x-3 bottom-24 sm:inset-x-auto sm:right-5 sm:bottom-24 h-[min(64dvh,560px)] sm:h-[560px] w-auto sm:w-[400px] rounded-xl border border-border bg-popover shadow-2xl shadow-black/60 flex flex-col overflow-hidden"
          >
            {/* header */}
            <div className="flex items-center gap-3 border-b border-border bg-background/60 px-4 py-3">
              <span className="flex size-9 items-center justify-center rounded-full bg-accent/15">
                <Sparkles className="size-4.5 text-accent" />
              </span>
              <div className="flex-1 min-w-0">
                <p className="text-sm font-semibold leading-tight">VELORA Assistant</p>
                <p className="text-[11px] text-muted-foreground flex items-center gap-1.5">
                  <span className="inline-block size-1.5 rounded-full bg-emerald-400" aria-hidden="true" />
                  {sending ? 'Checking live inventory...' : 'Online - reads live inventory'}
                </p>
              </div>
              <Button
                variant="ghost"
                size="icon"
                onClick={clearChat}
                aria-label="Clear chat"
                title="Clear chat"
                className="size-8"
              >
                <RotateCcw className="size-4" />
              </Button>
            </div>

            {/* messages */}
            <div ref={scrollRef} className="flex-1 overflow-y-auto velora-scroll px-4 py-4 space-y-4">
              {messages.map((m, i) => (
                <div key={i} className={cn('flex', m.role === 'user' ? 'justify-end' : 'justify-start')}>
                  <div className={cn('max-w-[85%]', m.role === 'user' && 'max-w-[80%]')}>
                    <div
                      className={cn(
                        'rounded-xl px-3.5 py-2.5 text-[13px] leading-relaxed whitespace-pre-line',
                        m.role === 'user'
                          ? 'bg-accent text-white rounded-br-sm'
                          : 'bg-card border border-border rounded-bl-sm'
                      )}
                    >
                      {m.content}
                      {m.inventoryStatus === 'verified' && (
                        <span className="block mt-1.5 text-[10px] uppercase tracking-wider opacity-60">
                          Generated from verified inventory data
                        </span>
                      )}
                      {m.inventoryStatus === 'unverified' && (
                        <span className="block mt-1.5 text-[10px] uppercase tracking-wider opacity-60">
                          Inventory could not be verified
                        </span>
                      )}
                    </div>
                    {m.role === 'assistant' && m.products && m.products.length > 0 && (
                      <ProductChips products={m.products} onOpen={() => setOpen(false)} />
                    )}
                  </div>
                </div>
              ))}

              {sending && (
                <div className="flex justify-start">
                  <div className="rounded-xl rounded-bl-sm bg-card border border-border px-4 py-3" aria-label="Assistant is typing">
                    <span className="flex items-center gap-1.5">
                      <span className="typing-dot size-1.5 rounded-full bg-muted-foreground" />
                      <span className="typing-dot size-1.5 rounded-full bg-muted-foreground" />
                      <span className="typing-dot size-1.5 rounded-full bg-muted-foreground" />
                    </span>
                  </div>
                </div>
              )}

              {/* suggestions */}
              {messages.length <= 1 && !sending && (
                <div className="flex flex-wrap gap-2 pt-1">
                  {SUGGESTIONS.map((s) => (
                    <button
                      key={s}
                      type="button"
                      onClick={() => send(s)}
                      className="rounded-full border border-border bg-card px-3 py-1.5 text-[11px] text-muted-foreground hover:text-foreground hover:border-accent/50 transition-colors"
                    >
                      {s}
                    </button>
                  ))}
                </div>
              )}
            </div>

            {/* input */}
            <form
              className="border-t border-border bg-background/60 p-3 flex items-center gap-2"
              onSubmit={(e) => {
                e.preventDefault()
                send()
              }}
            >
              <label htmlFor="chat-input" className="sr-only">
                Message the assistant
              </label>
              <input
                id="chat-input"
                value={input}
                onChange={(e) => setInput(e.target.value)}
                placeholder="Ask about sizes, colors, stock..."
                maxLength={500}
                disabled={sending}
                className="flex-1 rounded-lg border border-border bg-card px-3.5 py-2.5 text-[13px] outline-none placeholder:text-muted-foreground focus:border-accent/60 disabled:opacity-60"
              />
              <Button
                type="submit"
                size="icon"
                disabled={!input.trim() || sending}
                aria-label="Send message"
                className="size-10 rounded-lg bg-accent text-white hover:bg-accent/90 shrink-0"
              >
                <Send className="size-4" />
              </Button>
            </form>
          </motion.div>
        )}
      </AnimatePresence>
    </>
  )
}
