'use client';

import { useQueryClient } from '@tanstack/react-query';
import { Clock, Mail, Plus, Reply, Trash2 } from 'lucide-react';
import { useState } from 'react';
import { toast } from 'sonner';

import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { Card } from '@/components/ui/card';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Switch } from '@/components/ui/switch';
import { api, errorMessage } from '@/lib/api';
import { pct } from '@/lib/format';
import type { Campaign, CampaignAnalytics, Step, Variant } from '@/lib/types';
import { cn } from '@/lib/utils';
import { EmailEditor } from './email-editor';

type VariantStats = CampaignAnalytics['steps'][number]['variants'][number]['stats'];

function VariantEditor({
  variant,
  showSubject,
  threadSubject,
  stats,
  canDelete,
  onSaved,
}: {
  variant: Variant;
  showSubject: boolean;
  threadSubject: string | null;
  stats?: VariantStats;
  canDelete: boolean;
  onSaved: () => Promise<unknown>;
}) {
  const [subject, setSubject] = useState(variant.subject);
  const [body, setBody] = useState(variant.body);
  const [weight, setWeight] = useState(variant.weight);
  const [saving, setSaving] = useState(false);
  const dirty = subject !== variant.subject || body !== variant.body || weight !== variant.weight;

  const save = async () => {
    setSaving(true);
    try {
      await api(`/variants/${variant.id}`, { method: 'PATCH', body: { subject, body, weight } });
      await onSaved();
      toast.success(`Variant ${variant.label} saved`);
    } catch (err) {
      toast.error(errorMessage(err));
    } finally {
      setSaving(false);
    }
  };

  const remove = async () => {
    try {
      const r = await api<{ disabled?: boolean } | undefined>(`/variants/${variant.id}`, {
        method: 'DELETE',
      });
      await onSaved();
      toast.success(
        r?.disabled
          ? `Variant ${variant.label} has sent emails, so it was switched off (weight 0)`
          : `Variant ${variant.label} deleted`,
      );
    } catch (err) {
      toast.error(errorMessage(err));
    }
  };

  return (
    <div className="space-y-3">
      {showSubject ? (
        <div className="space-y-1.5">
          <Label htmlFor={`subj-${variant.id}`}>Subject</Label>
          <Input
            id={`subj-${variant.id}`}
            value={subject}
            onChange={(e) => setSubject(e.target.value)}
            placeholder="{Quick|Short} question about {{company|your team}}"
          />
        </div>
      ) : (
        <p className="flex items-center gap-1.5 text-sm text-muted-foreground">
          <Reply className="size-3.5" aria-hidden /> Sent as a reply in the same thread
          {threadSubject ? (
            <>
              : <span className="font-medium text-foreground">Re: {threadSubject}</span>
            </>
          ) : null}
        </p>
      )}
      <EmailEditor label={`Variant ${variant.label} body`} value={body} onChange={setBody} />
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div className="flex items-center gap-2 text-sm">
          <Label htmlFor={`w-${variant.id}`} className="text-muted-foreground">
            Weight
          </Label>
          <Input
            id={`w-${variant.id}`}
            type="number"
            min={0}
            max={100}
            className="h-8 w-20"
            value={weight}
            onChange={(e) => setWeight(Math.max(0, Math.min(100, Number(e.target.value))))}
          />
          {stats && stats.sent > 0 && (
            <span className="text-xs text-muted-foreground" data-testid="variant-stats">
              {stats.sent} sent · {pct(stats.openRate)} opened · {pct(stats.replyRate)} replied ·{' '}
              {stats.positive} positive
            </span>
          )}
        </div>
        <div className="flex gap-2">
          {canDelete && (
            <Button
              variant="ghost"
              size="sm"
              onClick={remove}
              aria-label={`Delete variant ${variant.label}`}
            >
              <Trash2 />
            </Button>
          )}
          <Button size="sm" onClick={save} disabled={!dirty} loading={saving}>
            {dirty ? 'Save' : 'Saved'}
          </Button>
        </div>
      </div>
    </div>
  );
}

function EmailStep({
  step,
  index,
  firstEmail,
  threadSubject,
  editable,
  stats,
  onChanged,
}: {
  step: Step;
  index: number;
  firstEmail: boolean;
  threadSubject: string | null;
  editable: boolean;
  stats?: CampaignAnalytics['steps'][number];
  onChanged: () => Promise<unknown>;
}) {
  const [active, setActive] = useState(step.variants[0]?.id);
  const current = step.variants.find((v) => v.id === active) ?? step.variants[0];
  const totalWeight = step.variants.reduce((s, v) => s + v.weight, 0) || 1;

  const addVariant = async () => {
    try {
      const v = await api<Variant>(`/steps/${step.id}/variants`, {
        method: 'POST',
        body: { subject: current?.subject ?? '', body: current?.body ?? '', weight: 50 },
      });
      await onChanged();
      setActive(v.id);
    } catch (err) {
      toast.error(errorMessage(err));
    }
  };
  const toggleThread = async (sameThread: boolean) => {
    try {
      await api(`/steps/${step.id}`, { method: 'PATCH', body: { sameThread } });
      await onChanged();
    } catch (err) {
      toast.error(errorMessage(err));
    }
  };
  const removeStep = async () => {
    try {
      await api(`/steps/${step.id}`, { method: 'DELETE' });
      await onChanged();
    } catch (err) {
      toast.error(errorMessage(err));
    }
  };

  return (
    <Card className="p-4" data-testid={`step-${index}`}>
      <div className="mb-3 flex flex-wrap items-center gap-2">
        <span className="flex size-7 items-center justify-center rounded-full bg-primary text-xs font-semibold text-primary-foreground">
          {index}
        </span>
        <Mail className="size-4 text-muted-foreground" aria-hidden />
        <h3 className="font-medium">Email</h3>
        {stats && stats.stats.sent > 0 && (
          <span className="text-xs text-muted-foreground">
            {stats.stats.sent} sent · {pct(stats.stats.replyRate)} reply rate
          </span>
        )}
        <div className="ml-auto flex items-center gap-3">
          {!firstEmail && (
            <label className="flex items-center gap-2 text-sm text-muted-foreground">
              <Switch
                checked={step.sameThread}
                onCheckedChange={toggleThread}
                aria-label="Reply in the same thread"
              />
              Same thread
            </label>
          )}
          {editable && (
            <Button
              variant="ghost"
              size="icon"
              onClick={removeStep}
              aria-label={`Delete step ${index}`}
            >
              <Trash2 />
            </Button>
          )}
        </div>
      </div>
      <div
        className="mb-3 flex flex-wrap items-center gap-1 border-b"
        role="tablist"
        aria-label="Variants"
      >
        {step.variants.map((v) => (
          <button
            key={v.id}
            type="button"
            role="tab"
            aria-selected={v.id === current?.id}
            onClick={() => setActive(v.id)}
            className={cn(
              '-mb-px border-b-2 border-transparent px-3 py-1.5 text-sm text-muted-foreground hover:text-foreground',
              v.id === current?.id && 'border-primary font-medium text-foreground',
            )}
          >
            Variant {v.label}
            {step.variants.length > 1 && (
              <span className="ml-1 text-xs text-muted-foreground">
                {Math.round((v.weight / totalWeight) * 100)}%
              </span>
            )}
          </button>
        ))}
        {step.variants.length < 5 && (
          <button
            type="button"
            onClick={addVariant}
            className="flex items-center gap-1 px-2 py-1.5 text-sm text-primary hover:underline"
          >
            <Plus className="size-3.5" /> A/B variant
          </button>
        )}
      </div>
      {current && (
        <VariantEditor
          key={current.id}
          variant={current}
          showSubject={firstEmail || !step.sameThread}
          threadSubject={threadSubject}
          {...(stats
            ? { stats: stats.variants.find((v) => v.variantId === current.id)?.stats }
            : {})}
          canDelete={step.variants.length > 1}
          onSaved={onChanged}
        />
      )}
    </Card>
  );
}

function WaitStep({
  step,
  editable,
  onChanged,
}: {
  step: Step;
  editable: boolean;
  onChanged: () => Promise<unknown>;
}) {
  const [days, setDays] = useState(step.waitDays);
  const save = async (value: number) => {
    if (value === step.waitDays || value < 1) return;
    try {
      await api(`/steps/${step.id}`, { method: 'PATCH', body: { waitDays: value } });
      await onChanged();
    } catch (err) {
      toast.error(errorMessage(err));
    }
  };
  const remove = async () => {
    try {
      await api(`/steps/${step.id}`, { method: 'DELETE' });
      await onChanged();
    } catch (err) {
      toast.error(errorMessage(err));
    }
  };
  return (
    <div className="ml-3 flex items-center gap-2 border-l-2 border-dashed py-2 pl-6 text-sm text-muted-foreground">
      <Clock className="size-4" aria-hidden />
      Wait
      <Input
        type="number"
        min={1}
        max={90}
        value={days}
        onChange={(e) => setDays(Number(e.target.value))}
        onBlur={() => void save(days)}
        className="h-8 w-16"
        aria-label="Wait days"
      />
      days, then
      {editable && (
        <Button variant="ghost" size="icon" onClick={remove} aria-label="Delete wait step">
          <Trash2 />
        </Button>
      )}
    </div>
  );
}

export function SequenceBuilder({
  campaign,
  analytics,
}: {
  campaign: Campaign;
  analytics?: CampaignAnalytics | undefined;
}) {
  const qc = useQueryClient();
  const editable = campaign.status === 'DRAFT' || campaign.status === 'PAUSED';
  const refresh = () => qc.invalidateQueries({ queryKey: ['campaign', campaign.id] });
  const add = async (type: 'EMAIL' | 'WAIT') => {
    try {
      await api(`/campaigns/${campaign.id}/steps`, {
        method: 'POST',
        body: { type, ...(type === 'WAIT' ? { waitDays: 3 } : {}) },
      });
      await refresh();
    } catch (err) {
      toast.error(errorMessage(err));
    }
  };
  const firstEmailId = campaign.steps.find((s) => s.type === 'EMAIL')?.id;
  const firstSubject =
    campaign.steps.find((s) => s.id === firstEmailId)?.variants[0]?.subject || null;
  let emailIndex = 0;

  return (
    <div className="mx-auto max-w-3xl space-y-3">
      {!editable && (
        <p className="rounded-md border bg-muted/40 px-3 py-2 text-sm text-muted-foreground">
          This campaign is {campaign.status.toLowerCase()}: email content can still be edited, but
          pause it to add, remove or reorder steps.
        </p>
      )}
      {campaign.steps.map((s) =>
        s.type === 'WAIT' ? (
          <WaitStep key={s.id} step={s} editable={editable} onChanged={refresh} />
        ) : (
          <EmailStep
            key={s.id}
            step={s}
            index={++emailIndex}
            firstEmail={s.id === firstEmailId}
            threadSubject={firstSubject}
            editable={editable}
            {...(analytics ? { stats: analytics.steps.find((x) => x.stepId === s.id) } : {})}
            onChanged={refresh}
          />
        ),
      )}
      {editable && (
        <div className="flex gap-2 pt-1">
          <Button variant="outline" onClick={() => add('WAIT')}>
            <Clock /> Add wait
          </Button>
          <Button variant="outline" onClick={() => add('EMAIL')}>
            <Mail /> Add email
          </Button>
        </div>
      )}
      <p className="pt-2 text-xs text-muted-foreground">
        Variables: <Badge variant="outline">{'{{firstName|there}}'}</Badge> uses the fallback when a
        contact has no value; without a fallback an empty value blocks launch. Spintax{' '}
        <Badge variant="outline">{'{Hi|Hello}'}</Badge> picks one option per contact.
      </p>
    </div>
  );
}
