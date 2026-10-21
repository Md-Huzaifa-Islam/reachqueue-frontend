'use client';

import { useQueryClient } from '@tanstack/react-query';
import { ExternalLink, Play, RotateCcw } from 'lucide-react';
import { toast } from 'sonner';

import { SendRateChart } from '@/components/charts';
import { PageHeader } from '@/components/shell/app-shell';
import { StatTile } from '@/components/stat-tile';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { Table, TBody, TD, TH, THead, TR } from '@/components/ui/table';
import { api, errorMessage } from '@/lib/api';
import { num, relative } from '@/lib/format';
import { useFailures, useMe, useOpsQueues, useRuntimeConfig, useSendRate } from '@/lib/queries';

const ROLES = ['scheduler', 'sender', 'inbox-poller', 'classifier', 'webhooks', 'reply-simulator'];

export default function OpsPage() {
  const qc = useQueryClient();
  const me = useMe();
  const queues = useOpsQueues();
  const rate = useSendRate(60);
  const failures = useFailures();
  const cfg = useRuntimeConfig();
  const admin = me.data?.role === 'ADMIN';

  const run = async (fn: () => Promise<unknown>, ok: string) => {
    try {
      await fn();
      toast.success(ok);
      await qc.invalidateQueries({ queryKey: ['ops'] });
    } catch (err) {
      toast.error(errorMessage(err));
    }
  };
  const alive = new Set(
    queues.data?.workers.map((w) => w.service.split('+')[0]?.replace(/^load-/, '')) ?? [],
  );
  const workerUp = (role: string) => queues.data?.workers.some((w) => w.service.includes(role));

  return (
    <>
      <PageHeader
        title="Ops"
        description="Live queues, throughput and failures across the worker processes."
        actions={
          <>
            {admin && (
              <Button
                variant="outline"
                onClick={() =>
                  run(() => api('/ops/scheduler/run', { method: 'POST' }), 'Scheduler tick ran')
                }
              >
                <Play /> Run scheduler now
              </Button>
            )}
            {cfg.data && (
              <Button asChild variant="outline">
                <a href={`${cfg.data.publicApiUrl}/admin/queues`} target="_blank" rel="noreferrer">
                  Bull Board <ExternalLink />
                </a>
              </Button>
            )}
          </>
        }
      />
      <div className="space-y-5">
        <div className="grid grid-cols-2 gap-3 lg:grid-cols-4">
          <StatTile
            label="Sent in the last hour"
            value={num(rate.data?.lastHour ?? 0)}
            hint={`${rate.data?.perMinuteAvg ?? 0} per minute on average`}
          />
          <StatTile
            label="Sends in flight"
            value={num(queues.data?.sends.inFlight ?? 0)}
            hint="queued or waiting on a mailbox's throttle"
          />
          <StatTile
            label="Due, waiting for capacity"
            value={num(queues.data?.sends.dueNotQueued ?? 0)}
            hint="queued by the next scheduler tick"
          />
          <StatTile
            label="Failed jobs"
            value={num(queues.data?.queues.reduce((s, q) => s + q.failed, 0) ?? 0)}
          />
        </div>
        <Card>
          <CardHeader>
            <CardTitle>Emails sent per minute (last hour)</CardTitle>
          </CardHeader>
          <CardContent>{rate.data && <SendRateChart data={rate.data.series} />}</CardContent>
        </Card>
        <div className="grid gap-5 lg:grid-cols-3">
          <Card className="lg:col-span-2">
            <CardHeader>
              <CardTitle>Queues</CardTitle>
              <CardDescription>BullMQ on Redis, refreshed every 3 seconds.</CardDescription>
            </CardHeader>
            <Table>
              <THead>
                <TR>
                  <TH>Queue</TH>
                  <TH className="text-right">Waiting</TH>
                  <TH className="text-right">Active</TH>
                  <TH className="text-right">Delayed</TH>
                  <TH className="text-right">Failed</TH>
                  <TH className="text-right">Completed (recent)</TH>
                </TR>
              </THead>
              <TBody>
                {queues.data?.queues.map((q) => (
                  <TR key={q.name}>
                    <TD className="font-medium">
                      {q.name}
                      {q.paused ? (
                        <Badge variant="warning" className="ml-2">
                          paused
                        </Badge>
                      ) : null}
                    </TD>
                    <TD className="text-right tabular-nums">{num(q.waiting + q.prioritized)}</TD>
                    <TD className="text-right tabular-nums">{num(q.active)}</TD>
                    <TD className="text-right tabular-nums">{num(q.delayed)}</TD>
                    <TD className={`text-right tabular-nums ${q.failed ? 'text-destructive' : ''}`}>
                      {num(q.failed)}
                    </TD>
                    <TD className="text-right tabular-nums text-muted-foreground">
                      {num(q.completed)}
                    </TD>
                  </TR>
                ))}
              </TBody>
            </Table>
          </Card>
          <Card>
            <CardHeader>
              <CardTitle>Worker processes</CardTitle>
              <CardDescription>Heartbeats every 10 s.</CardDescription>
            </CardHeader>
            <CardContent>
              <ul className="space-y-2 text-sm">
                {ROLES.map((r) => (
                  <li key={r} className="flex items-center justify-between">
                    <span className="font-mono text-xs">{r}</span>
                    {workerUp(r) ? (
                      <Badge variant="success">running</Badge>
                    ) : (
                      <Badge variant="destructive">no heartbeat</Badge>
                    )}
                  </li>
                ))}
              </ul>
              {alive.size === 0 && (
                <p className="mt-2 text-xs text-muted-foreground">
                  Start the workers with docker compose up.
                </p>
              )}
            </CardContent>
          </Card>
        </div>
        <Card>
          <CardHeader>
            <CardTitle>Failures</CardTitle>
            <CardDescription>
              Jobs that ran out of retries, and sends that failed (transient errors are retried 5×
              with backoff first).
            </CardDescription>
          </CardHeader>
          <Table>
            <THead>
              <TR>
                <TH>What</TH>
                <TH>Error</TH>
                <TH>When</TH>
                <TH />
              </TR>
            </THead>
            <TBody>
              {failures.data?.jobs.map((j) => (
                <TR key={`${j.queue}-${j.id}`}>
                  <TD>
                    <span className="font-mono text-xs">
                      {j.queue}/{j.name}
                    </span>
                    <div className="text-xs text-muted-foreground">{j.attemptsMade} attempts</div>
                  </TD>
                  <TD className="max-w-md truncate text-sm text-destructive" title={j.failedReason}>
                    {j.failedReason}
                  </TD>
                  <TD className="whitespace-nowrap text-muted-foreground">
                    {j.failedAt ? relative(j.failedAt) : ''}
                  </TD>
                  <TD className="text-right">
                    {admin && (
                      <Button
                        size="sm"
                        variant="outline"
                        onClick={() =>
                          run(
                            () =>
                              api(`/ops/jobs/${j.queue}/${encodeURIComponent(j.id)}/retry`, {
                                method: 'POST',
                              }),
                            'Job retried',
                          )
                        }
                      >
                        <RotateCcw /> Retry
                      </Button>
                    )}
                  </TD>
                </TR>
              ))}
              {failures.data?.sends.map((s) => (
                <TR key={s.id}>
                  <TD>
                    <div className="text-sm">{s.toEmail}</div>
                    <div className="text-xs text-muted-foreground">
                      {s.enrollment.campaign.name} · from {s.mailbox.email} · {s.attempt} attempts
                    </div>
                  </TD>
                  <TD className="max-w-md truncate text-sm text-destructive" title={s.error ?? ''}>
                    {s.error}
                  </TD>
                  <TD className="whitespace-nowrap text-muted-foreground">
                    {relative(s.reservedAt)}
                  </TD>
                  <TD className="text-right">
                    {admin && s.enrollment.status === 'PAUSED' && (
                      <Button
                        size="sm"
                        variant="outline"
                        onClick={() =>
                          run(
                            () => api(`/ops/sends/${s.id}/retry`, { method: 'POST' }),
                            'Send re-queued',
                          )
                        }
                      >
                        <RotateCcw /> Retry
                      </Button>
                    )}
                  </TD>
                </TR>
              ))}
              {failures.data && failures.data.jobs.length + failures.data.sends.length === 0 && (
                <TR>
                  <TD colSpan={4} className="py-6 text-center text-muted-foreground">
                    No failures.
                  </TD>
                </TR>
              )}
            </TBody>
          </Table>
        </Card>
      </div>
    </>
  );
}
