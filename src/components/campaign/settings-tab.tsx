'use client';

import { useQueryClient } from '@tanstack/react-query';
import { useState } from 'react';
import { toast } from 'sonner';

import { MailboxBadge } from '@/components/status-badge';
import { Button } from '@/components/ui/button';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { Checkbox } from '@/components/ui/checkbox';
import { Input, NativeSelect } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Switch } from '@/components/ui/switch';
import { api, errorMessage } from '@/lib/api';
import { WEEKDAYS } from '@/lib/format';
import { useMailboxes } from '@/lib/queries';
import { TIMEZONES } from '@/lib/timezones';
import type { Campaign, CampaignSettings } from '@/lib/types';
import { cn } from '@/lib/utils';

export function DaysPicker({
  value,
  onChange,
  label,
}: {
  value: number[];
  onChange: (d: number[]) => void;
  label: string;
}) {
  return (
    <div className="flex flex-wrap gap-1" role="group" aria-label={label}>
      {WEEKDAYS.map((d, i) => {
        const on = value.includes(i + 1);
        return (
          <button
            key={d}
            type="button"
            aria-pressed={on}
            onClick={() =>
              onChange(on ? value.filter((x) => x !== i + 1) : [...value, i + 1].sort())
            }
            className={cn(
              'h-8 w-11 rounded-md border text-xs',
              on ? 'border-primary bg-primary text-primary-foreground' : 'hover:bg-accent',
            )}
          >
            {d}
          </button>
        );
      })}
    </div>
  );
}

export function SettingsTab({ campaign }: { campaign: Campaign }) {
  const qc = useQueryClient();
  const mailboxes = useMailboxes();
  const [s, setS] = useState<CampaignSettings>(campaign.settings);
  const [tz, setTz] = useState(campaign.scheduleTz);
  const [selected, setSelected] = useState(campaign.mailboxes.map((m) => m.id));
  const [saving, setSaving] = useState(false);
  const allDay = s.schedule.start === s.schedule.end;

  const save = async () => {
    setSaving(true);
    try {
      await api(`/campaigns/${campaign.id}`, {
        method: 'PATCH',
        body: { settings: s, scheduleTz: tz, mailboxIds: selected },
      });
      await qc.invalidateQueries({ queryKey: ['campaign', campaign.id] });
      toast.success('Settings saved');
    } catch (err) {
      toast.error(errorMessage(err));
    } finally {
      setSaving(false);
    }
  };
  const toggle = (key: keyof Omit<CampaignSettings, 'schedule'>, label: string, hint: string) => (
    <label className="flex items-start justify-between gap-4 py-2">
      <span>
        <span className="text-sm font-medium">{label}</span>
        <span className="block text-xs text-muted-foreground">{hint}</span>
      </span>
      <Switch
        checked={s[key]}
        onCheckedChange={(v) => setS({ ...s, [key]: v })}
        aria-label={label}
      />
    </label>
  );

  return (
    <div className="grid max-w-5xl gap-5 lg:grid-cols-2">
      <Card>
        <CardHeader>
          <CardTitle>Sending mailboxes</CardTitle>
          <CardDescription>
            First emails rotate round-robin across healthy mailboxes; follow-ups stay on the mailbox
            that sent step 1.
          </CardDescription>
        </CardHeader>
        <CardContent className="space-y-1">
          {mailboxes.data?.map((m) => (
            <label
              key={m.id}
              className="flex items-center gap-2 rounded px-1.5 py-1.5 text-sm hover:bg-accent"
            >
              <Checkbox
                checked={selected.includes(m.id)}
                onChange={(e) =>
                  setSelected((x) =>
                    e.target.checked ? [...x, m.id] : x.filter((y) => y !== m.id),
                  )
                }
              />
              <span className="flex-1 truncate">{m.email}</span>
              <span className="text-xs text-muted-foreground">
                {m.today.sent}/{m.today.limit} today
              </span>
              <MailboxBadge status={m.status} />
            </label>
          ))}
        </CardContent>
      </Card>
      <Card>
        <CardHeader>
          <CardTitle>Schedule</CardTitle>
          <CardDescription>
            Emails go out only when this schedule and the mailbox&apos;s own window are both open.
          </CardDescription>
        </CardHeader>
        <CardContent className="space-y-4">
          <DaysPicker
            label="Sending days"
            value={s.schedule.days}
            onChange={(days) => setS({ ...s, schedule: { ...s.schedule, days } })}
          />
          <div className="flex flex-wrap items-end gap-3">
            <div className="space-y-1.5">
              <Label htmlFor="sch-start">From</Label>
              <Input
                id="sch-start"
                type="time"
                value={s.schedule.start}
                onChange={(e) => setS({ ...s, schedule: { ...s.schedule, start: e.target.value } })}
                className="w-32"
              />
            </div>
            <div className="space-y-1.5">
              <Label htmlFor="sch-end">To</Label>
              <Input
                id="sch-end"
                type="time"
                value={s.schedule.end}
                onChange={(e) => setS({ ...s, schedule: { ...s.schedule, end: e.target.value } })}
                className="w-32"
              />
            </div>
            <div className="min-w-48 flex-1 space-y-1.5">
              <Label htmlFor="sch-tz">Timezone</Label>
              <NativeSelect id="sch-tz" value={tz} onChange={(e) => setTz(e.target.value)}>
                {[...new Set([tz, ...TIMEZONES])].map((z) => (
                  <option key={z}>{z}</option>
                ))}
              </NativeSelect>
            </div>
          </div>
          {allDay && (
            <p className="text-xs text-muted-foreground">Same start and end time means all day.</p>
          )}
        </CardContent>
      </Card>
      <Card className="lg:col-span-2">
        <CardHeader>
          <CardTitle>Behaviour</CardTitle>
        </CardHeader>
        <CardContent className="divide-y">
          {toggle(
            'stopOnReply',
            'Stop on reply',
            'A reply ends the sequence for that contact. Auto-replies pause it instead.',
          )}
          {toggle(
            'stopOnCompanyReply',
            'Stop on company reply',
            'A reply also stops everyone else at the same company domain (never for gmail.com etc.).',
          )}
          {toggle('trackOpens', 'Track opens', 'Adds a 1×1 pixel with a signed token.')}
          {toggle(
            'trackClicks',
            'Track clicks',
            'Links go through a signed redirect. The unsubscribe link is never rewritten.',
          )}
        </CardContent>
      </Card>
      <div className="lg:col-span-2">
        <Button onClick={save} loading={saving}>
          Save settings
        </Button>
      </div>
    </div>
  );
}
