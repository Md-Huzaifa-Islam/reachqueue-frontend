'use client';

import { useQueryClient } from '@tanstack/react-query';
import { ArrowLeft, Bot, Flame, Inbox, Search, Send, Sparkles } from 'lucide-react';
import Link from 'next/link';
import { useSearchParams } from 'next/navigation';
import { Suspense, useEffect, useState } from 'react';
import { toast } from 'sonner';

import { EmailFrame } from '@/components/email-frame';
import { LabelBadge } from '@/components/label-badge';
import { EnrollmentBadge } from '@/components/status-badge';
import { Button } from '@/components/ui/button';
import { Input, NativeSelect, Textarea } from '@/components/ui/input';
import { Pagination } from '@/components/ui/pagination';
import { Skeleton } from '@/components/ui/skeleton';
import { api, errorMessage } from '@/lib/api';
import { LABEL_NAMES, personName, relative, titleCase } from '@/lib/format';
import { useCampaigns, useReplies, useReply, useReplyCounts } from '@/lib/queries';
import { LABELS, type Label, type ReplyDetail } from '@/lib/types';
import { cn } from '@/lib/utils';

function Folders({ label, onLabel }: { label: string; onLabel: (l: string) => void }) {
  const counts = useReplyCounts();
  const item = (key: string, name: string, n?: { total: number; unread: number }) => (
    <button
      key={key}
      type="button"
      onClick={() => onLabel(key)}
      aria-current={label === key ? 'true' : undefined}
      className={cn(
        'flex w-full items-center justify-between rounded-md px-2.5 py-1.5 text-left text-sm text-muted-foreground hover:bg-accent hover:text-foreground',
        label === key && 'bg-accent font-medium text-foreground',
      )}
    >
      <span className={cn('truncate', n && n.unread > 0 && 'font-semibold text-foreground')}>
        {name}
      </span>
      <span className="flex items-center gap-1.5 text-xs tabular-nums">
        {n && n.unread > 0 && (
          <span className="size-1.5 rounded-full bg-primary" aria-label={`${n.unread} unread`} />
        )}
        {n?.total ?? ''}
      </span>
    </button>
  );
  return (
    <nav aria-label="Reply labels" className="space-y-0.5">
      {item(
        '',
        'All replies',
        counts.data ? { total: counts.data.total, unread: counts.data.unread } : undefined,
      )}
      {LABELS.map((l) => item(l, LABEL_NAMES[l], counts.data?.byLabel[l]))}
    </nav>
  );
}

function Thread({ id, onBack }: { id: string; onBack: () => void }) {
  const qc = useQueryClient();
  const reply = useReply(id);
  const [draft, setDraft] = useState('');
  const [sending, setSending] = useState(false);
  const r = reply.data;

  useEffect(() => {
    // Opening marks it read: refresh counts and the list.
    if (r) void qc.invalidateQueries({ queryKey: ['replies'] });
  }, [r?.id]); // eslint-disable-line react-hooks/exhaustive-deps

  if (!r) return <Skeleton className="m-4 h-64" />;

  const relabel = async (label: Label) => {
    try {
      const res = await api<ReplyDetail & { actions: string[] }>(`/replies/${r.id}`, {
        method: 'PATCH',
        body: { label },
      });
      toast.success(
        label === r.label
          ? 'Label confirmed'
          : `Re-labelled as ${LABEL_NAMES[label]}${res.actions.length ? ` · ran: ${res.actions.join(', ')}` : ''}`,
      );
      await qc.invalidateQueries({ queryKey: ['reply', r.id] });
      await qc.invalidateQueries({ queryKey: ['replies'] });
    } catch (err) {
      toast.error(errorMessage(err));
    }
  };
  const send = async () => {
    setSending(true);
    try {
      await api(`/replies/${r.id}/respond`, { method: 'POST', body: { body: draft } });
      setDraft('');
      toast.success(`Reply queued from ${r.mailbox.email}`);
      setTimeout(() => void qc.invalidateQueries({ queryKey: ['reply', r.id] }), 1500);
    } catch (err) {
      toast.error(errorMessage(err));
    } finally {
      setSending(false);
    }
  };
  const who = personName(r.contact) || r.fromName || r.fromEmail;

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
        <div className="flex flex-wrap items-start justify-between gap-3">
          <div className="min-w-0">
            <h2 className="truncate text-lg font-semibold">{r.subject}</h2>
            <p className="text-sm text-muted-foreground">
              {who} &lt;{r.fromEmail}&gt;
              {r.contact?.company ? ` · ${r.contact.company}` : ''}
              {r.contact?.hotAt && (
                <span className="ml-2 inline-flex items-center gap-0.5 text-warning">
                  <Flame className="size-3.5" /> hot lead
                </span>
              )}
            </p>
            <p className="mt-0.5 text-xs text-muted-foreground">
              {r.enrollment ? (
                <>
                  <Link href={`/campaigns/${r.enrollment.campaign.id}`} className="underline">
                    {r.enrollment.campaign.name}
                  </Link>{' '}
                  · sequence <EnrollmentBadge status={r.enrollment.status} />
                  {r.matchedBy === 'FALLBACK' && ' · matched by sender + subject'}
                </>
              ) : (
                'Not matched to a campaign email'
              )}{' '}
              · to {r.mailbox.email}
            </p>
          </div>
          <div className="flex items-center gap-2">
            <LabelBadge label={r.correctedLabel ?? r.label} />
            <NativeSelect
              aria-label="Label"
              className="h-8 w-44"
              value={r.correctedLabel ?? r.label ?? ''}
              onChange={(e) => void relabel(e.target.value as Label)}
            >
              {!r.label && <option value="">Classifying…</option>}
              {LABELS.map((l) => (
                <option key={l} value={l}>
                  {LABEL_NAMES[l]}
                </option>
              ))}
            </NativeSelect>
          </div>
        </div>
        {r.label && (
          <div className="mt-3 rounded-lg border bg-muted/30 p-3 text-sm">
            <div className="mb-1 flex items-center gap-1.5 text-xs font-medium text-muted-foreground">
              <Sparkles className="size-3.5" /> AI: {LABEL_NAMES[r.label]} ·{' '}
              {Math.round((r.confidence ?? 0) * 100)}% confident ·{' '}
              {r.classifiedBy === 'fallback'
                ? 'keyword fallback'
                : r.classifiedBy === 'mock'
                  ? 'keyword rules (mock LLM)'
                  : r.classifiedBy}
              {r.classifyAttempts > 1 && ' · repaired once'}
              {r.correctedLabel &&
                r.correctedLabel !== r.label &&
                ` · corrected to ${LABEL_NAMES[r.correctedLabel]}`}
              {r.correctedLabel && r.correctedLabel === r.label && ' · confirmed'}
            </div>
            <p>{r.summary}</p>
            {r.oooUntil && (
              <p className="mt-1 text-muted-foreground">
                Back on{' '}
                {new Date(r.oooUntil).toLocaleDateString('en', {
                  weekday: 'long',
                  month: 'long',
                  day: 'numeric',
                })}
                : the sequence resumes then.
              </p>
            )}
            {r.label === r.correctedLabel || r.correctedLabel ? null : (
              <button
                type="button"
                className="mt-1 text-xs text-primary underline"
                onClick={() => void relabel(r.label!)}
              >
                Confirm label
              </button>
            )}
          </div>
        )}
      </div>
      <div className="flex-1 space-y-3 overflow-y-auto p-4">
        {r.thread.map((t) => (
          <div
            key={t.id}
            className={cn(
              'rounded-lg border p-3',
              t.kind === 'received' ? 'bg-card' : 'bg-accent/40',
            )}
          >
            <div className="mb-2 flex flex-wrap items-center justify-between gap-2 text-xs text-muted-foreground">
              <span className="font-medium text-foreground">
                {t.kind === 'sent'
                  ? `You · email ${t.step + 1}${t.variant !== 'A' ? ` (variant ${t.variant})` : ''}`
                  : t.kind === 'manual'
                    ? 'You · manual reply'
                    : who}
              </span>
              <span>
                {t.kind === 'manual' && t.status !== 'SENT' && `${titleCase(t.status)} · `}
                {new Date(t.at).toLocaleString('en', { dateStyle: 'medium', timeStyle: 'short' })}
              </span>
            </div>
            {t.kind === 'sent' ? (
              <EmailFrame html={t.html} title={`Sent email ${t.step + 1}`} />
            ) : (
              <p className="whitespace-pre-wrap text-sm">
                {t.kind === 'received' ? t.text.split(/\n\nOn .{3,200} wrote:/)[0] : t.text}
              </p>
            )}
          </div>
        ))}
      </div>
      {!r.isAuto && (
        <div className="border-t p-4">
          {r.suggestedReply && !draft && (
            <button
              type="button"
              onClick={() => setDraft(r.suggestedReply!)}
              className="mb-2 flex items-center gap-1.5 text-xs text-primary hover:underline"
            >
              <Bot className="size-3.5" /> Use suggested reply
            </button>
          )}
          <Textarea
            aria-label="Your reply"
            value={draft}
            onChange={(e) => setDraft(e.target.value)}
            placeholder={`Reply to ${who} from ${r.mailbox.email}…`}
            rows={4}
          />
          <div className="mt-2 flex justify-end">
            <Button onClick={send} disabled={!draft.trim()} loading={sending}>
              <Send /> Send reply
            </Button>
          </div>
        </div>
      )}
    </div>
  );
}

function Unibox() {
  const params = useSearchParams();
  const campaigns = useCampaigns();
  const [label, setLabel] = useState(params.get('label') ?? '');
  const [campaignId, setCampaignId] = useState('');
  const [q, setQ] = useState('');
  const [unread, setUnread] = useState(false);
  const [page, setPage] = useState(1);
  const [selected, setSelected] = useState<string | null>(params.get('reply'));
  const replies = useReplies({ label, campaignId, q, unread, page });

  const select = (id: string | null) => {
    setSelected(id);
    const url = new URL(window.location.href);
    if (id) url.searchParams.set('reply', id);
    else url.searchParams.delete('reply');
    window.history.replaceState(null, '', url);
  };

  return (
    <div className="flex min-h-0 flex-1 flex-col lg:h-dvh lg:flex-row">
      <aside className="hidden w-52 shrink-0 border-r p-3 xl:block">
        <h1 className="mb-3 flex items-center gap-2 px-1 text-lg font-semibold">
          <Inbox className="size-5" /> Unibox
        </h1>
        <Folders
          label={label}
          onLabel={(l) => {
            setLabel(l);
            setPage(1);
          }}
        />
      </aside>
      <section
        className={cn(
          'flex min-h-0 w-full flex-col border-r lg:w-96 lg:shrink-0',
          selected && 'hidden lg:flex',
        )}
      >
        <div className="space-y-2 border-b p-3">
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
              placeholder="Search replies…"
              className="pl-8"
              aria-label="Search replies"
            />
          </div>
          <div className="flex gap-2">
            <NativeSelect
              aria-label="Label filter"
              className="h-8 xl:hidden"
              value={label}
              onChange={(e) => {
                setLabel(e.target.value);
                setPage(1);
              }}
            >
              <option value="">All labels</option>
              {LABELS.map((l) => (
                <option key={l} value={l}>
                  {LABEL_NAMES[l]}
                </option>
              ))}
            </NativeSelect>
            <NativeSelect
              aria-label="Campaign filter"
              className="h-8"
              value={campaignId}
              onChange={(e) => {
                setCampaignId(e.target.value);
                setPage(1);
              }}
            >
              <option value="">All campaigns</option>
              {campaigns.data?.map((c) => (
                <option key={c.id} value={c.id}>
                  {c.name}
                </option>
              ))}
            </NativeSelect>
            <label className="flex shrink-0 items-center gap-1.5 text-xs text-muted-foreground">
              <input
                type="checkbox"
                checked={unread}
                onChange={(e) => {
                  setUnread(e.target.checked);
                  setPage(1);
                }}
              />{' '}
              Unread
            </label>
          </div>
        </div>
        <ul className="flex-1 overflow-y-auto" aria-label="Replies">
          {replies.data?.items.map((r) => (
            <li key={r.id}>
              <button
                type="button"
                onClick={() => select(r.id)}
                className={cn(
                  'block w-full border-b px-3 py-2.5 text-left hover:bg-muted/50',
                  selected === r.id && 'bg-accent',
                )}
              >
                <div className="flex items-center justify-between gap-2">
                  <span className={cn('truncate text-sm', !r.readAt && 'font-semibold')}>
                    {!r.readAt && (
                      <span
                        className="mr-1.5 inline-block size-2 rounded-full bg-primary"
                        aria-label="Unread"
                      />
                    )}
                    {personName(r.enrollment?.contact) || r.fromName || r.fromEmail}
                  </span>
                  <span className="shrink-0 text-xs text-muted-foreground">
                    {relative(r.receivedAt)}
                  </span>
                </div>
                <div className="truncate text-xs text-muted-foreground">
                  {r.enrollment?.campaign.name ?? r.fromEmail}
                </div>
                <div className="mt-1 flex items-center gap-2">
                  <LabelBadge label={r.effectiveLabel} />
                  <span className="truncate text-xs text-muted-foreground">
                    {r.body.split('\n')[0]}
                  </span>
                </div>
              </button>
            </li>
          ))}
          {replies.data?.items.length === 0 && (
            <li className="p-6 text-center text-sm text-muted-foreground">No replies match.</li>
          )}
        </ul>
        {replies.data && (
          <Pagination
            page={page}
            pageSize={replies.data.pageSize}
            total={replies.data.total}
            onPage={setPage}
          />
        )}
      </section>
      <section className={cn('min-h-0 flex-1', !selected && 'hidden lg:block')}>
        {selected ? (
          <Thread key={selected} id={selected} onBack={() => select(null)} />
        ) : (
          <div className="flex h-full items-center justify-center p-8 text-sm text-muted-foreground">
            Select a reply to read the thread.
          </div>
        )}
      </section>
    </div>
  );
}

export default function UniboxPage() {
  return (
    <Suspense>
      <Unibox />
    </Suspense>
  );
}
