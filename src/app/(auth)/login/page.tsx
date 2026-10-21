'use client';

import { CircleCheck, Gauge, Inbox, ShieldCheck } from 'lucide-react';
import { useSearchParams } from 'next/navigation';
import { signIn } from 'next-auth/react';
import { Suspense, useState } from 'react';

import { LogoMark } from '@/components/brand';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';

const DEMOS = [
  { label: 'Admin', email: 'admin@reachqueue.dev' },
  { label: 'Member', email: 'member@reachqueue.dev' },
];
const DEMO_PASSWORD = 'Demo1234!';

const POINTS = [
  {
    icon: ShieldCheck,
    title: 'Never sends twice',
    text: 'A reservation pattern makes every send crash-safe: worker restarts produce zero duplicates.',
  },
  {
    icon: Gauge,
    title: 'Respects every limit',
    text: 'Daily caps, warmup ramps, sending windows and human-like gaps per mailbox.',
  },
  {
    icon: Inbox,
    title: 'Replies sorted for you',
    text: 'Replies stop the sequence, get an AI label and land in one Unibox.',
  },
];

/** Only same-site relative paths are allowed as a post-login destination. */
function safeNext(next: string | null) {
  return next && next.startsWith('/') && !next.startsWith('//') ? next : '/campaigns';
}

function LoginForm() {
  const params = useSearchParams();
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [error, setError] = useState<string | null>(
    params.get('expired') ? 'Your session expired. Sign in again.' : null,
  );
  const [busy, setBusy] = useState(false);

  const submit = async (e: React.FormEvent) => {
    e.preventDefault();
    setBusy(true);
    setError(null);
    const res = await signIn('credentials', { email, password, redirect: false });
    if (res?.error) {
      setError(
        res.code === 'rate_limited'
          ? 'Too many attempts. Wait a minute and try again.'
          : 'Email or password is incorrect.',
      );
      setBusy(false);
      return;
    }
    // Full navigation so every query starts with the new session.
    window.location.assign(safeNext(params.get('next')));
  };

  return (
    <form
      onSubmit={submit}
      className="space-y-4"
      aria-describedby={error ? 'login-error' : undefined}
    >
      <div className="space-y-1.5">
        <Label htmlFor="email">Email</Label>
        <Input
          id="email"
          type="email"
          autoComplete="email"
          required
          value={email}
          onChange={(e) => setEmail(e.target.value)}
        />
      </div>
      <div className="space-y-1.5">
        <Label htmlFor="password">Password</Label>
        <Input
          id="password"
          type="password"
          autoComplete="current-password"
          required
          value={password}
          onChange={(e) => setPassword(e.target.value)}
        />
      </div>
      {error && (
        <p id="login-error" role="alert" className="text-sm text-destructive">
          {error}
        </p>
      )}
      <Button type="submit" className="w-full" loading={busy}>
        Sign in
      </Button>
      <div className="space-y-2 rounded-md border border-dashed p-3 text-xs text-muted-foreground">
        <div>Demo accounts (password {DEMO_PASSWORD}), click to fill:</div>
        {DEMOS.map((d) => (
          <button
            key={d.email}
            type="button"
            className="block w-full rounded px-2 py-1 text-left hover:bg-accent"
            onClick={() => {
              setEmail(d.email);
              setPassword(DEMO_PASSWORD);
            }}
          >
            <span className="font-medium text-foreground">{d.label}</span> · {d.email}
          </button>
        ))}
      </div>
    </form>
  );
}

export default function LoginPage() {
  return (
    <div className="grid min-h-dvh lg:grid-cols-2">
      <div className="flex flex-col justify-center px-6 py-12 sm:px-12">
        <div className="mx-auto w-full max-w-sm">
          <div className="mb-8 flex items-center gap-2 text-lg font-semibold">
            <LogoMark className="size-8" /> ReachQueue
          </div>
          <h1 className="text-2xl font-semibold tracking-tight">Sign in</h1>
          <p className="mb-6 mt-1 text-sm text-muted-foreground">
            Multi-mailbox cold email sequences, sent safely.
          </p>
          <Suspense>
            <LoginForm />
          </Suspense>
        </div>
      </div>
      <div className="hidden flex-col justify-center gap-6 bg-sidebar px-12 lg:flex">
        {POINTS.map((p) => (
          <div key={p.title} className="flex max-w-md gap-4">
            <div className="flex size-10 shrink-0 items-center justify-center rounded-lg bg-accent text-accent-foreground">
              <p.icon className="size-5" aria-hidden />
            </div>
            <div>
              <div className="font-medium">{p.title}</div>
              <p className="text-sm text-muted-foreground">{p.text}</p>
            </div>
          </div>
        ))}
        <p className="flex max-w-md items-center gap-2 text-xs text-muted-foreground">
          <CircleCheck className="size-3.5" aria-hidden /> Runs entirely on mock mailboxes: no real
          email is sent in the demo.
        </p>
      </div>
    </div>
  );
}
