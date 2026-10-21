'use client';

import Link from 'next/link';

import { FunnelTiles } from '@/components/campaign/analytics-tab';
import { BarList, DailyChart } from '@/components/charts';
import { PageHeader } from '@/components/shell/app-shell';
import { CampaignBadge, MailboxBadge } from '@/components/status-badge';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { Skeleton } from '@/components/ui/skeleton';
import { Table, TBody, TD, TH, THead, TR } from '@/components/ui/table';
import { LABEL_NAMES, num, pct } from '@/lib/format';
import { useMailboxHealth, useOverview } from '@/lib/queries';

export default function AnalyticsPage() {
  const overview = useOverview(30);
  const health = useMailboxHealth();
  const o = overview.data;
  return (
    <>
      <PageHeader
        title="Analytics"
        description="All campaigns, mailbox health and how well replies are classified."
      />
      {!o ? (
        <Skeleton className="h-96" />
      ) : (
        <div className="space-y-5">
          <FunnelTiles t={o.totals} />
          <div className="grid gap-5 lg:grid-cols-3">
            <Card className="lg:col-span-2">
              <CardHeader>
                <CardTitle>Daily activity (30 days)</CardTitle>
              </CardHeader>
              <CardContent>
                <DailyChart data={o.daily} />
              </CardContent>
            </Card>
            <Card>
              <CardHeader>
                <CardTitle>Reply labels</CardTitle>
                <CardDescription>Human corrections override the AI label.</CardDescription>
              </CardHeader>
              <CardContent>
                <BarList
                  items={o.labels
                    .filter((l) => l.count > 0)
                    .sort((a, b) => b.count - a.count)
                    .map((l) => ({ key: l.label, label: LABEL_NAMES[l.label], value: l.count }))}
                />
              </CardContent>
            </Card>
          </div>
          <Card>
            <CardHeader>
              <CardTitle>Campaigns</CardTitle>
            </CardHeader>
            <Table>
              <THead>
                <TR>
                  <TH>Campaign</TH>
                  <TH className="text-right">Sent</TH>
                  <TH className="text-right">Open rate</TH>
                  <TH className="text-right">Reply rate</TH>
                  <TH className="text-right">Positive reply rate</TH>
                  <TH className="text-right">Bounce rate</TH>
                  <TH className="text-right">Unsubscribed</TH>
                </TR>
              </THead>
              <TBody>
                {o.campaigns.map((c) => (
                  <TR key={c.id}>
                    <TD>
                      <Link
                        href={`/campaigns/${c.id}?tab=analytics`}
                        className="font-medium hover:underline"
                      >
                        {c.name}
                      </Link>{' '}
                      <CampaignBadge status={c.status} />
                    </TD>
                    <TD className="text-right tabular-nums">{num(c.stats.sent)}</TD>
                    <TD className="text-right tabular-nums">{pct(c.stats.openRate)}</TD>
                    <TD className="text-right tabular-nums">{pct(c.stats.replyRate)}</TD>
                    <TD className="text-right tabular-nums">{pct(c.stats.positiveReplyRate)}</TD>
                    <TD className="text-right tabular-nums">{pct(c.stats.bounceRate)}</TD>
                    <TD className="text-right tabular-nums">{num(c.stats.unsubscribed)}</TD>
                  </TR>
                ))}
              </TBody>
            </Table>
          </Card>
          <div className="grid gap-5 xl:grid-cols-2">
            <Card>
              <CardHeader>
                <CardTitle>Mailbox health</CardTitle>
              </CardHeader>
              <Table>
                <THead>
                  <TR>
                    <TH>Mailbox</TH>
                    <TH>Status</TH>
                    <TH className="text-right">Today</TH>
                    <TH className="text-right">7 days</TH>
                    <TH className="text-right">Bounce rate</TH>
                  </TR>
                </THead>
                <TBody>
                  {health.data?.map((m) => (
                    <TR key={m.id}>
                      <TD className="text-sm">{m.email}</TD>
                      <TD>
                        <MailboxBadge status={m.status} />
                      </TD>
                      <TD className="text-right tabular-nums">
                        {m.sentToday}/{m.limitToday}
                        {m.warmingUp && (
                          <div className="text-xs text-muted-foreground">warming up</div>
                        )}
                      </TD>
                      <TD className="text-right tabular-nums">
                        {num(m.sent7d)}
                        <div className="text-xs text-muted-foreground">{m.replies7d} replies</div>
                      </TD>
                      <TD
                        className={`text-right tabular-nums ${m.bounceRate > 0.05 ? 'text-destructive' : ''}`}
                      >
                        {pct(m.bounceRate)}
                      </TD>
                    </TR>
                  ))}
                </TBody>
              </Table>
            </Card>
            <Card data-testid="accuracy">
              <CardHeader>
                <CardTitle>Classification accuracy</CardTitle>
                <CardDescription>
                  Agreement with human review: {num(o.accuracy.reviewed)} of{' '}
                  {num(o.accuracy.classified)} replies were confirmed or corrected in the Unibox.
                </CardDescription>
              </CardHeader>
              <CardContent className="space-y-4">
                <div className="flex items-baseline gap-2">
                  <span className="text-3xl font-semibold tabular-nums">
                    {pct(o.accuracy.accuracy)}
                  </span>
                  <span className="text-sm text-muted-foreground">
                    {o.accuracy.agreed} agreed / {o.accuracy.reviewed} reviewed
                  </span>
                </div>
                <Table>
                  <THead>
                    <TR>
                      <TH>Label</TH>
                      <TH className="text-right">Reviewed</TH>
                      <TH className="text-right">Precision</TH>
                      <TH className="text-right">Recall</TH>
                    </TR>
                  </THead>
                  <TBody>
                    {o.accuracy.perLabel
                      .filter((l) => l.reviewed > 0)
                      .map((l) => (
                        <TR key={l.label}>
                          <TD>{LABEL_NAMES[l.label]}</TD>
                          <TD className="text-right tabular-nums">{l.reviewed}</TD>
                          <TD className="text-right tabular-nums">{pct(l.precision, 0)}</TD>
                          <TD className="text-right tabular-nums">{pct(l.recall, 0)}</TD>
                        </TR>
                      ))}
                  </TBody>
                </Table>
                {o.accuracy.corrections.length > 0 && (
                  <div className="text-xs text-muted-foreground">
                    Most common corrections:{' '}
                    {o.accuracy.corrections
                      .slice(0, 4)
                      .map((c) => {
                        const [from, to] = c.pair.split('→') as [
                          keyof typeof LABEL_NAMES,
                          keyof typeof LABEL_NAMES,
                        ];
                        return `${LABEL_NAMES[from]} → ${LABEL_NAMES[to]} (${c.count})`;
                      })
                      .join(' · ')}
                  </div>
                )}
              </CardContent>
            </Card>
          </div>
        </div>
      )}
    </>
  );
}
