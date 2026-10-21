'use client';

import { useQueryClient } from '@tanstack/react-query';
import { Mail, Pause, Pencil, Play, Plug, Plus, TrendingUp } from 'lucide-react';
import { useState } from 'react';
import { toast } from 'sonner';

import { MailboxForm } from '@/components/mailbox-form';
import { PageHeader } from '@/components/shell/app-shell';
import { MailboxBadge } from '@/components/status-badge';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { Card } from '@/components/ui/card';
import { EmptyState } from '@/components/ui/empty-state';
import { Skeleton } from '@/components/ui/skeleton';
import { Table, TBody, TD, TH, THead, TR } from '@/components/ui/table';
import { api, errorMessage } from '@/lib/api';
import { num, pct, relative, windowLabel } from '@/lib/format';
import { useMailboxes, useMe } from '@/lib/queries';
import type { Mailbox } from '@/lib/types';

export default function MailboxesPage() {
  const qc = useQueryClient();
  const me = useMe();
  const mailboxes = useMailboxes(true);
  const [editing, setEditing] = useState<Mailbox | null>(null);
  const [open, setOpen] = useState(false);
  const admin = me.data?.role === 'ADMIN';

  const setStatus = async (m: Mailbox, status: 'ACTIVE' | 'PAUSED') => {
    try {
      await api(`/mailboxes/${m.id}`, { method: 'PATCH', body: { status } });
      await qc.invalidateQueries({ queryKey: ['mailboxes'] });
      toast.success(status === 'ACTIVE' ? `${m.email} resumed` : `${m.email} paused`);
    } catch (err) {
      toast.error(errorMessage(err));
    }
  };
  const test = async (m: Mailbox) => {
    const r = await api<{ ok: boolean; ms: number; message: string }>(`/mailboxes/${m.id}/test`, {
      method: 'POST',
    });
    if (r.ok) toast.success(`${r.message} (${r.ms} ms)`);
    else toast.error(r.message);
  };

  return (
    <>
      <PageHeader
        title="Mailboxes"
        description="Sending accounts with daily caps, warmup, sending windows and health checks."
        actions={
          admin && (
            <Button
              onClick={() => {
                setEditing(null);
                setOpen(true);
              }}
            >
              <Plus /> Add mailbox
            </Button>
          )
        }
      />
      <Card>
        {mailboxes.isLoading ? (
          <Skeleton className="m-4 h-40" />
        ) : !mailboxes.data?.length ? (
          <EmptyState
            icon={Mail}
            title="No mailboxes"
            description="Add a mock mailbox for the demo, or a real SMTP/IMAP account."
          />
        ) : (
          <Table>
            <THead>
              <TR>
                <TH>Mailbox</TH>
                <TH>Status</TH>
                <TH>Today</TH>
                <TH>Pacing &amp; window</TH>
                <TH className="text-right">Bounce rate</TH>
                <TH className="text-right">Sent (all time)</TH>
                <TH />
              </TR>
            </THead>
            <TBody>
              {mailboxes.data.map((m) => {
                const share = m.today.limit ? Math.min(1, m.today.sent / m.today.limit) : 0;
                return (
                  <TR key={m.id}>
                    <TD>
                      <div className="whitespace-nowrap font-medium">{m.email}</div>
                      <div className="text-xs text-muted-foreground">
                        {m.fromName} ·{' '}
                        {m.provider === 'MOCK' ? 'mock' : `SMTP ${m.smtp?.host ?? ''}`}
                      </div>
                    </TD>
                    <TD>
                      <MailboxBadge status={m.status} />
                      {m.pausedReason && (
                        <div className="mt-0.5 max-w-56 text-xs text-muted-foreground">
                          {m.pausedReason}
                        </div>
                      )}
                      {m.lastError && m.status !== 'ACTIVE' && (
                        <div
                          className="max-w-56 truncate text-xs text-destructive"
                          title={m.lastError}
                        >
                          {m.lastError}
                        </div>
                      )}
                    </TD>
                    <TD className="min-w-40">
                      <div className="flex items-center justify-between text-xs">
                        <span className="tabular-nums">
                          {m.today.sent} / {m.today.limit}
                        </span>
                        {m.today.limit < m.dailyLimit && m.rampDays > 0 && (
                          <Badge variant="outline">
                            <TrendingUp className="size-3" /> warming up
                          </Badge>
                        )}
                      </div>
                      <div className="mt-1 h-1.5 rounded-full bg-muted" aria-hidden>
                        <div
                          className="h-1.5 rounded-full bg-primary"
                          style={{ width: `${share * 100}%` }}
                        />
                      </div>
                    </TD>
                    <TD className="text-xs text-muted-foreground">
                      <div>
                        {m.maxDelaySec > 0
                          ? `${m.minDelaySec}–${m.maxDelaySec}s between sends`
                          : 'No pacing'}
                      </div>
                      <div>
                        {windowLabel(m.windowDays, m.windowStart, m.windowEnd, m.timezone)}{' '}
                        {m.today.windowOpen ? (
                          <span className="text-success">· open</span>
                        ) : (
                          '· closed'
                        )}
                      </div>
                    </TD>
                    <TD className="text-right tabular-nums">
                      <span className={m.bounceRate > 0.05 ? 'text-destructive' : ''}>
                        {pct(m.bounceRate)}
                      </span>
                      <div className="text-xs text-muted-foreground">{m.bouncedTotal} bounced</div>
                    </TD>
                    <TD className="text-right tabular-nums">
                      {num(m.sentTotal)}
                      {m.lastPolledAt && (
                        <div className="text-xs text-muted-foreground">
                          inbox checked {relative(m.lastPolledAt)}
                        </div>
                      )}
                    </TD>
                    <TD>
                      <div className="flex justify-end gap-1">
                        <Button
                          variant="ghost"
                          size="icon"
                          onClick={() => test(m)}
                          aria-label={`Test ${m.email}`}
                          title="Test connection"
                        >
                          <Plug />
                        </Button>
                        {admin && (
                          <>
                            {m.status === 'ACTIVE' ? (
                              <Button
                                variant="ghost"
                                size="icon"
                                onClick={() => setStatus(m, 'PAUSED')}
                                aria-label={`Pause ${m.email}`}
                                title="Pause"
                              >
                                <Pause />
                              </Button>
                            ) : (
                              <Button
                                variant="ghost"
                                size="icon"
                                onClick={() => setStatus(m, 'ACTIVE')}
                                aria-label={`Resume ${m.email}`}
                                title="Resume"
                              >
                                <Play />
                              </Button>
                            )}
                            <Button
                              variant="ghost"
                              size="icon"
                              onClick={() => {
                                setEditing(m);
                                setOpen(true);
                              }}
                              aria-label={`Edit ${m.email}`}
                              title="Edit"
                            >
                              <Pencil />
                            </Button>
                          </>
                        )}
                      </div>
                    </TD>
                  </TR>
                );
              })}
            </TBody>
          </Table>
        )}
      </Card>
      <p className="mt-3 text-xs text-muted-foreground">
        Auto-pause: a mailbox pauses when its bounce rate goes above 5% (after 50 sends since it was
        last resumed) or after 3 consecutive SMTP failures.
      </p>
      {open && (
        <MailboxForm
          key={editing?.id ?? 'new'}
          mailbox={editing}
          open={open}
          onOpenChange={setOpen}
        />
      )}
    </>
  );
}
