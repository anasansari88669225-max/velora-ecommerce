'use client'

import { useState } from 'react'
import Link from 'next/link'
import { Eye, EyeOff } from 'lucide-react'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { Label } from '@/components/ui/label'
import { navigate, useRoute } from '@/lib/router'
import { useLogin, useRegister } from '@/hooks/api'

function AuthShell({ image, eyebrow, title, children }: { image: string; eyebrow: string; title: string; children: React.ReactNode }) {
  return (
    <div className="mx-auto max-w-7xl px-4 sm:px-6 py-10">
      <div className="grid lg:grid-cols-2 gap-10 items-stretch">
        <div className="hidden lg:block relative overflow-hidden rounded-lg min-h-[560px]">
          { }
          <img src={image} alt="" className="absolute inset-0 size-full object-cover" />
          <div className="absolute inset-0 bg-gradient-to-t from-background/90 via-background/20 to-transparent" />
          <div className="absolute bottom-0 inset-x-0 p-8">
            <p className="text-[11px] font-semibold tracking-[0.3em] uppercase text-accent mb-2">{eyebrow}</p>
            <p className="headline text-4xl max-w-xs">{title}</p>
          </div>
        </div>
        <div className="flex items-center">
          <div className="w-full max-w-md mx-auto rounded-lg border border-border bg-card p-8">{children}</div>
        </div>
      </div>
    </div>
  )
}

function DemoCredentials() {
  return (
    <div className="mt-6 rounded-md border border-dashed border-border p-4 text-xs text-muted-foreground leading-relaxed">
      <p className="font-semibold text-foreground mb-1.5">Demo accounts</p>
      <p>Customer: <span className="font-mono">demo@velora.store</span> / <span className="font-mono">Demo123!</span></p>
      <p>Admin: <span className="font-mono">admin@velora.store</span> / <span className="font-mono">Admin123!</span></p>
    </div>
  )
}

export function LoginView() {
  const route = useRoute()
  const login = useLogin()
  const [email, setEmail] = useState('')
  const [password, setPassword] = useState('')
  const [showPw, setShowPw] = useState(false)
  const next = route.query.get('next') ?? '/account'

  const submit = (e: React.FormEvent) => {
    e.preventDefault()
    if (login.isPending) return
    login.mutate(
      { email: email.trim().toLowerCase(), password },
      { onSuccess: () => navigate(next) }
    )
  }

  return (
    <AuthShell image="/images/mens.png" eyebrow="Members" title="Welcome back.">
      <h1 className="headline text-3xl">Sign In</h1>
      <p className="text-sm text-muted-foreground mt-2 mb-8">Sign in to track orders, save addresses and check out faster.</p>
      <form onSubmit={submit} className="space-y-4">
        <div>
          <Label htmlFor="login-email">Email</Label>
          <Input
            id="login-email"
            type="email"
            required
            autoComplete="email"
            value={email}
            onChange={(e) => setEmail(e.target.value)}
            placeholder="you@email.com"
            className="mt-1.5"
          />
        </div>
        <div>
          <div className="flex items-center justify-between">
            <Label htmlFor="login-password">Password</Label>
            <button
              type="button"
              onClick={() => setShowPw((v) => !v)}
              className="text-xs text-muted-foreground hover:text-foreground inline-flex items-center gap-1"
              aria-label={showPw ? 'Hide password' : 'Show password'}
            >
              {showPw ? <EyeOff className="size-3.5" /> : <Eye className="size-3.5" />}
              {showPw ? 'Hide' : 'Show'}
            </button>
          </div>
          <Input
            id="login-password"
            type={showPw ? 'text' : 'password'}
            required
            autoComplete="current-password"
            value={password}
            onChange={(e) => setPassword(e.target.value)}
            placeholder="Your password"
            className="mt-1.5"
          />
        </div>
        <Button type="submit" size="lg" className="w-full uppercase tracking-[0.15em] font-bold" disabled={login.isPending}>
          {login.isPending ? 'Signing in...' : 'Sign In'}
        </Button>
      </form>
      <p className="text-sm text-muted-foreground mt-6">
        New here?{' '}
        <Link
          href={`#/register${next !== '/account' ? `?next=${encodeURIComponent(next)}` : ''}`}
          className="text-accent hover:underline"
        >
          Create an account
        </Link>
      </p>
      <DemoCredentials />
    </AuthShell>
  )
}

export function RegisterView() {
  const route = useRoute()
  const register = useRegister()
  const [name, setName] = useState('')
  const [email, setEmail] = useState('')
  const [password, setPassword] = useState('')
  const [confirm, setConfirm] = useState('')
  const [showPw, setShowPw] = useState(false)
  const [error, setError] = useState<string | null>(null)
  const next = route.query.get('next') ?? '/account'

  const pwChecks = [
    { label: 'At least 8 characters', ok: password.length >= 8 },
    { label: 'Contains a letter and a number', ok: /[A-Za-z]/.test(password) && /\d/.test(password) },
  ]

  const submit = (e: React.FormEvent) => {
    e.preventDefault()
    setError(null)
    if (password !== confirm) {
      setError('Passwords do not match.')
      return
    }
    if (register.isPending) return
    register.mutate(
      { name: name.trim(), email: email.trim().toLowerCase(), password },
      { onSuccess: () => navigate(next) }
    )
  }

  return (
    <AuthShell image="/images/womens.png" eyebrow="Join Us" title="Move differently.">
      <h1 className="headline text-3xl">Create Account</h1>
      <p className="text-sm text-muted-foreground mt-2 mb-8">One account for orders, addresses and early access to drops.</p>
      <form onSubmit={submit} className="space-y-4">
        <div>
          <Label htmlFor="reg-name">Full Name</Label>
          <Input id="reg-name" required autoComplete="name" value={name} onChange={(e) => setName(e.target.value)} placeholder="Ali Raza" className="mt-1.5" />
        </div>
        <div>
          <Label htmlFor="reg-email">Email</Label>
          <Input id="reg-email" type="email" required autoComplete="email" value={email} onChange={(e) => setEmail(e.target.value)} placeholder="you@email.com" className="mt-1.5" />
        </div>
        <div>
          <div className="flex items-center justify-between">
            <Label htmlFor="reg-password">Password</Label>
            <button
              type="button"
              onClick={() => setShowPw((v) => !v)}
              className="text-xs text-muted-foreground hover:text-foreground inline-flex items-center gap-1"
              aria-label={showPw ? 'Hide password' : 'Show password'}
            >
              {showPw ? <EyeOff className="size-3.5" /> : <Eye className="size-3.5" />}
              {showPw ? 'Hide' : 'Show'}
            </button>
          </div>
          <Input
            id="reg-password"
            type={showPw ? 'text' : 'password'}
            required
            autoComplete="new-password"
            value={password}
            onChange={(e) => setPassword(e.target.value)}
            placeholder="Minimum 8 characters"
            className="mt-1.5"
          />
          <ul className="mt-2 space-y-1">
            {pwChecks.map((c) => (
              <li key={c.label} className={c.ok ? 'text-emerald-400' : 'text-muted-foreground'}>
                <span className="text-[11px]">{c.ok ? '\u2713' : '\u2022'} {c.label}</span>
              </li>
            ))}
          </ul>
        </div>
        <div>
          <Label htmlFor="reg-confirm">Confirm Password</Label>
          <Input
            id="reg-confirm"
            type={showPw ? 'text' : 'password'}
            required
            autoComplete="new-password"
            value={confirm}
            onChange={(e) => setConfirm(e.target.value)}
            className="mt-1.5"
          />
        </div>
        {error && <p className="text-sm text-destructive">{error}</p>}
        <Button type="submit" size="lg" className="w-full uppercase tracking-[0.15em] font-bold" disabled={register.isPending || !pwChecks.every((c) => c.ok)}>
          {register.isPending ? 'Creating...' : 'Create Account'}
        </Button>
      </form>
      <p className="text-sm text-muted-foreground mt-6">
        Already a member?{' '}
        <Link href={`#/login${next !== '/account' ? `?next=${encodeURIComponent(next)}` : ''}`} className="text-accent hover:underline">
          Sign in
        </Link>
      </p>
    </AuthShell>
  )
}
