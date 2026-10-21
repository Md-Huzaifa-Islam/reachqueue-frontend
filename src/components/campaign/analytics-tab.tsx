'use client';

import { BarList, DailyChart } from '@/components/charts';
import { StatTile } from '@/components/stat-tile';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Skeleton } from '@/components/ui/skeleton';
import { Table, TBody, TD, TH, THead, TR } from '@/components/ui/table';
import { LABEL_NAMES, num, pct } from '@/lib/format';
import type { CampaignAnalytics, Label } from '@/lib/types';

export function FunnelTiles({ t }: { t: CampaignAnalytics['totals'] }) {
  return (
    <div className="grid grid-cols-2 gap-3 sm:grid-cols-4 lg:grid-cols-8">
      <StatTile label="Sent" value={num(t.sent)} />
      <StatTile label="Delivered" value={num(t.delivered)} />
      <StatTile label="Opened" value={pct(t.openRate)} hint={num(t.opened)} />
      <StatTile label="Clicked" value={pct(t.clickRate)} hint={num(t.clicked)} />
      <StatTile label="Replied" value={pct(t.replyRate)} hint={num(t.replied)} />
      <StatTile label="Positive replies" value={pct(t.positiveReplyRate)} hint={num(t.positive)} />
      <StatTile label="Bounced" value={pct(t.bounceRate)} hint={num(t.bounced)} />
      <StatTile label="Unsubscribed" value={num(t.unsubscribed)} />
    </div>
  );
}

export function AnalyticsTab({
  data,
  days = 30,
}: {
  data: CampaignAnalytics | undefined;
  days?: number;
}) {
  if (!data) return <Skeleton className="h-96" />;
  const labels = Object.entries(data.labels)
    .map(([l, n]) => ({ key: l, label: LABEL_NAMES[l as Label], value: n ?? 0 }))
    .sort((a, b) => b.value - a.value);
  return (
    <div className="space-y-5">
      <FunnelTiles t={data.totals} />
      <div className="grid gap-5 lg:grid-cols-3">
        <Card className="lg:col-span-2">
          <CardHeader>
            <CardTitle>Daily activity ({days} days)</CardTitle>
          </CardHeader>
          <CardContent>
            <DailyChart data={data.daily} />
          </CardContent>
        </Card>
        <Card>
          <CardHeader>
            <CardTitle>Reply labels</CardTitle>
          </CardHeader>
          <CardContent>
            {labels.length ? (
              <BarList items={labels} />
            ) : (
              <p className="text-sm text-muted-foreground">No replies yet.</p>
            )}
          </CardContent>
        </Card>
      </div>
      <Card>
        <CardHeader>
          <CardTitle>Steps and A/B variants</CardTitle>
        </CardHeader>
        <Table>
          <THead>
            <TR>
              <TH>Step / variant</TH>
              <TH className="text-right">Sent</TH>
              <TH className="text-right">Open rate</TH>
              <TH className="text-right">Click rate</TH>
              <TH className="text-right">Reply rate</TH>
              <TH className="text-right">Positive</TH>
              <TH className="text-right">Bounced</TH>
            </TR>
          </THead>
          <TBody>
            {data.steps.map((s, i) => {
              const best =
                s.variants.length > 1
                  ? s.variants.reduce((a, b) => (b.stats.replyRate > a.stats.replyRate ? b : a))
                  : null;
              return [
                <TR key={s.stepId} className="bg-muted/30 font-medium">
                  <TD>Email {i + 1}</TD>
                  <TD className="text-right tabular-nums">{num(s.stats.sent)}</TD>
                  <TD className="text-right tabular-nums">{pct(s.stats.openRate)}</TD>
                  <TD className="text-right tabular-nums">{pct(s.stats.clickRate)}</TD>
                  <TD className="text-right tabular-nums">{pct(s.stats.replyRate)}</TD>
                  <TD className="text-right tabular-nums">{num(s.stats.positive)}</TD>
                  <TD className="text-right tabular-nums">{num(s.stats.bounced)}</TD>
                </TR>,
                ...(s.variants.length > 1
                  ? s.variants.map((v) => (
                      <TR key={v.variantId}>
                        <TD className="pl-8">
                          Variant {v.label}{' '}
                          <span className="text-xs text-muted-foreground">· weight {v.weight}</span>
                          {best?.variantId === v.variantId && v.stats.sent > 0 && (
                            <span className="ml-2 text-xs font-medium text-success">leading</span>
                          )}
                          <div className="max-w-md truncate text-xs text-muted-foreground">
                            {v.subject}
                          </div>
                        </TD>
                        <TD className="text-right tabular-nums">{num(v.stats.sent)}</TD>
                        <TD className="text-right tabular-nums">{pct(v.stats.openRate)}</TD>
                        <TD className="text-right tabular-nums">{pct(v.stats.clickRate)}</TD>
                        <TD className="text-right tabular-nums">{pct(v.stats.replyRate)}</TD>
                        <TD className="text-right tabular-nums">{num(v.stats.positive)}</TD>
                        <TD className="text-right tabular-nums">{num(v.stats.bounced)}</TD>
                      </TR>
                    ))
                  : []),
              ];
            })}
          </TBody>
        </Table>
      </Card>
    </div>
  );
}
