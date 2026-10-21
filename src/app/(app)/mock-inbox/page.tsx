'use client';

import { useQueryClient } from '@tanstack/react-query';
import { ArrowLeft, CornerUpLeft, Info, MailOpen, Search } from 'lucide-react';
import Link from 'next/link';
import { useState } from 'react';
import { toast } from 'sonner';

import { EmailFrame } from '@/components/email-frame';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { Input, Textarea } from '@/components/ui/input';
import { Pagination } from '@/components/ui/pagination';
import { Skeleton } from '@/components/ui/skeleton';
import { api, errorMessage } from '@/lib/api';
import { relative } from '@/lib/format';
import { useMockEmail, useMockEmails } from '@/lib/queries';
import { cn } from '@/lib/utils';

const QUICK = [
  'Sounds interesting, can we talk Tuesday?',
  'Could you send me pricing and a case study?',
  'Not interested, thanks.',
  'Please remove me from your list.',
  "I'm not the right person. Try our head of operations.",
  'Maybe next quarter, we are busy right now.',
];

function Reader({ id, onBack }: { id: string; onBack: () => void }) {
  const qc = useQueryClient();
  const email = useMockEmail(id);
  const [text, setText] = useState('');
  const [ooo, setOoo] = useState(false);
  const [sending, setSending] = useState(false);
  const [sent, setSent] = useState(false);
  const e = email.data;
  if (!e) return <Skeleton className="m-4 h-64" />;

  const reply = async () => {
    setSending(true);
    try {
      await api(`/mock/emails/${e.id}/reply`, {
        method: 'POST',
        body: { body: text, outOfOffice: ooo },
      });
      setSent(true);
      setText('');
      toast.success('Reply delivered to the mock mailbox: the poller picks it up right away');
      await qc.invalidateQueries({ queryKey: ['mock-email', e.id] });
      await qc.invalidateQueries({ queryKey: ['mock'] });
    } catch (err) {
      toast.error(errorMessage(err));
    } finally {
      setSending(false);
    }
  };

  return (
    <div className="flex h-full flex-col">
      <div className="border-b p-4">
        <button
          type="button"
          onClick={onBack}
          className="mb-2 inline-flex items-center gap-1 text-sm text-muted-foreground lg:hidden"
        >
          <ArrowLeft className="size-3.5" /> Back
        </button>
        <h2 className="text-lg font-semibold">{e.subject}</h2>
        <p className="text-sm text-muted-foreground">
          From {e.fromName} &lt;{e.fromEmail}&gt; · to {e.to} ·{' '}
          {new Date(e.createdAt).toLocaleString('en', { dateStyle: 'medium', timeStyle: 'short' })}
        </p>
        <details className="mt-1 text-xs text-muted-foreground">
          <summary className="cursor-pointer select-none">Headers</summary>
          <pre className="mt-1 overflow-x-auto rounded bg-muted p-2">
            {Object.entries(e.headers)
              .map(([k, v]) => `${k}: ${v}`)
              .join('\n')}
          </pre>
        </details>
      </div>
      <div className="flex-1 space-y-3 overflow-y-auto p-4">
        <EmailFrame html={e.body} title="Received email" />
        {e.answers.map((a) => (
          <div key={a.id} className="rounded-lg border bg-accent/40 p-3 text-sm">
            <div className="mb-1 text-xs text-muted-foreground">
              Your reply · {relative(a.createdAt)}
            </div>
            <p className="whitespace-pre-wrap">{a.text}</p>
          </div>
        ))}
        {sent && (
          <p className="rounded-md border border-success/40 bg-success/10 p-3 text-sm">
            Sent. Within a few seconds it is matched to this email, classified, and the sequence
            stops.{' '}
            <Link href="/unibox" className="font-medium underline">
              Open the Unibox
            </Link>
          </p>
        )}
      </div>
      {e.direction === 'OUTBOUND' && (
        <div className="space-y-2 border-t p-4">
          <div className="flex flex-wrap gap-1.5">
            {QUICK.map((q) => (
              <button
                key={q}
                type="button"
                onClick={() => setText(q)}
                className="rounded-full border px-2.5 py-1 text-xs hover:bg-accent"
              >
                {q}
              </button>
            ))}
          </div>
          <Textarea
            aria-label="Reply as the recipient"
            value={text}
            onChange={(ev) => setText(ev.target.value)}
            rows={3}
            placeholder={`Reply as ${e.to}…`}
          />
          <div className="flex items-center justify-between gap-2">
            <label className="flex items-center gap-2 text-xs text-muted-foreground">
              <input type="checkbox" checked={ooo} onChange={(ev) => setOoo(ev.target.checked)} />{' '}
              Send as an automatic out-of-office reply
            </label>
            <Button onClick={reply} disabled={!text.trim()} loading={sending}>
              <CornerUpLeft /> Reply as recipient
            </Button>
          </div>
        </div>
      )}
    </div>
  );
}

export default function MockInboxPage() {
  const [q, setQ] = useState('');
  const [page, setPage] = useState(1);
  const [selected, setSelected] = useState<string | null>(null);
  const emails = useMockEmails({ q, page });

  return (
    <div className="flex min-h-0 flex-1 flex-col lg:h-dvh lg:flex-row">
      <section
        className={cn(
          'flex min-h-0 w-full flex-col border-r lg:w-[26rem] lg:shrink-0',
          selected && 'hidden lg:flex',
        )}
      >
        <div className="space-y-2 border-b p-3">
          <h1 className="flex items-center gap-2 text-lg font-semibold">
            <MailOpen className="size-5" /> Mock inbox
          </h1>
          <p className="flex gap-1.5 text-xs text-muted-foreground">
            <Info className="mt-0.5 size-3.5 shrink-0" /> What recipients received from the mock
            mailboxes. Reply as a recipient to watch detection and AI classification live.
          </p>
          <div className="relative">
            <Search
              className="absolute left-2.5 top-2.5 size-4 text-muted-foreground"
              aria-hidden
            />
            <Input
              value={q}
              onChange={(e) => {
                setQ(e.target.value);
                setPage(1);
              }}
              placeholder="Search recipient or subject…"
              className="pl-8"
              aria-label="Search emails"
            />
          </div>
        </div>
        <ul className="flex-1 overflow-y-auto" aria-label="Emails">
          {emails.data?.items.map((m) => (
            <li key={m.id}>
              <button
                type="button"
                onClick={() => setSelected(m.id)}
                className={cn(
                  'block w-full border-b px-3 py-2.5 text-left hover:bg-muted/50',
                  selected === m.id && 'bg-accent',
                )}
              >
                <div className="flex items-center justify-between gap-2 text-sm">
                  <span className="truncate font-medium">{m.to}</span>
                  <span className="shrink-0 text-xs text-muted-foreground">
                    {relative(m.createdAt)}
                  </span>
                </div>
                <div className="truncate text-sm">{m.subject}</div>
                <div className="flex items-center gap-2">
                  <span className="truncate text-xs text-muted-foreground">from {m.fromEmail}</span>
                  {m.isFollowUp && <Badge variant="outline">follow-up</Badge>}
                  {m.answered && <Badge variant="success">replied</Badge>}
                </div>
              </button>
            </li>
          ))}
        </ul>
        {emails.data && (
          <Pagination
            page={page}
            pageSize={emails.data.pageSize}
            total={emails.data.total}
            onPage={setPage}
          />
        )}
      </section>
      <section className={cn('min-h-0 flex-1', !selected && 'hidden lg:block')}>
        {selected ? (
          <Reader key={selected} id={selected} onBack={() => setSelected(null)} />
        ) : (
          <div className="flex h-full items-center justify-center p-8 text-sm text-muted-foreground">
            Pick an email to read it as the recipient.
          </div>
        )}
      </section>
    </div>
  );
}
