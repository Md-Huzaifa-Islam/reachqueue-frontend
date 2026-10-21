'use client';

import { useQueryClient } from '@tanstack/react-query';
import { useState } from 'react';
import { toast } from 'sonner';

import { DaysPicker } from '@/components/campaign/settings-tab';
import { Button } from '@/components/ui/button';
import { Dialog, DialogContent } from '@/components/ui/dialog';
import { Input, NativeSelect, Textarea } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Switch } from '@/components/ui/switch';
import { api, errorMessage } from '@/lib/api';
import { TIMEZONES } from '@/lib/timezones';
import type { Mailbox } from '@/lib/types';

interface Server {
  host: string;
  port: number;
  secure: boolean;
  user: string;
  pass: string;
}
const emptyServer = (port: number, secure: boolean): Server => ({
  host: '',
  port,
  secure,
  user: '',
  pass: '',
});

function ServerFields({
  id,
  label,
  value,
  onChange,
  hasPassword,
}: {
  id: string;
  label: string;
  value: Server;
  onChange: (s: Server) => void;
  hasPassword: boolean;
}) {
  return (
    <fieldset className="space-y-2 rounded-md border p-3">
      <legend className="px-1 text-sm font-medium">{label}</legend>
      <div className="grid grid-cols-[1fr_6rem] gap-2">
        <Input
          aria-label={`${label} host`}
          placeholder="smtp.example.com"
          value={value.host}
          onChange={(e) => onChange({ ...value, host: e.target.value })}
        />
        <Input
          aria-label={`${label} port`}
          type="number"
          value={value.port}
          onChange={(e) => onChange({ ...value, port: Number(e.target.value) })}
        />
      </div>
      <div className="grid grid-cols-2 gap-2">
        <Input
          aria-label={`${label} username`}
          placeholder="Username"
          value={value.user}
          onChange={(e) => onChange({ ...value, user: e.target.value })}
        />
        <Input
          aria-label={`${label} password`}
          type="password"
          autoComplete="new-password"
          placeholder={hasPassword ? 'Unchanged' : 'Password / app password'}
          value={value.pass}
          onChange={(e) => onChange({ ...value, pass: e.target.value })}
        />
      </div>
      <label
        htmlFor={`${id}-tls`}
        className="flex items-center gap-2 text-xs text-muted-foreground"
      >
        <Switch
          id={`${id}-tls`}
          checked={value.secure}
          onCheckedChange={(v) => onChange({ ...value, secure: v })}
        />{' '}
        TLS on connect (465/993)
      </label>
    </fieldset>
  );
}

export function MailboxForm({
  mailbox,
  open,
  onOpenChange,
}: {
  mailbox: Mailbox | null;
  open: boolean;
  onOpenChange: (o: boolean) => void;
}) {
  const qc = useQueryClient();
  const m = mailbox;
  const [email, setEmail] = useState(m?.email ?? '');
  const [fromName, setFromName] = useState(m?.fromName ?? '');
  const [provider, setProvider] = useState<'MOCK' | 'SMTP'>(m?.provider ?? 'MOCK');
  const [smtp, setSmtp] = useState<Server>(
    m?.smtp ? { ...m.smtp, pass: '' } : emptyServer(587, false),
  );
  const [imap, setImap] = useState<Server>(
    m?.imap ? { ...m.imap, pass: '' } : emptyServer(993, true),
  );
  const [dailyLimit, setDailyLimit] = useState(m?.dailyLimit ?? 50);
  const [ramp, setRamp] = useState(Boolean(m?.rampDays));
  const [rampStart, setRampStart] = useState(m?.rampStart ?? 10);
  const [rampTarget, setRampTarget] = useState(m?.rampTarget ?? 50);
  const [rampDays, setRampDays] = useState(m?.rampDays || 14);
  const [minDelay, setMinDelay] = useState(m?.minDelaySec ?? 60);
  const [maxDelay, setMaxDelay] = useState(m?.maxDelaySec ?? 180);
  const [days, setDays] = useState(m?.windowDays ?? [1, 2, 3, 4, 5]);
  const [start, setStart] = useState(m?.windowStart ?? '08:00');
  const [end, setEnd] = useState(m?.windowEnd ?? '18:00');
  const [tz, setTz] = useState(m?.timezone ?? 'UTC');
  const [signature, setSignature] = useState(m?.signature ?? '');
  const [saving, setSaving] = useState(false);

  const server = (s: Server) => ({
    host: s.host,
    port: s.port,
    secure: s.secure,
    user: s.user,
    ...(s.pass ? { pass: s.pass } : {}),
  });
  const submit = async (e: React.FormEvent) => {
    e.preventDefault();
    setSaving(true);
    const body = {
      fromName,
      dailyLimit,
      rampDays: ramp ? rampDays : 0,
      rampStart: ramp ? rampStart : null,
      rampTarget: ramp ? rampTarget : null,
      minDelaySec: minDelay,
      maxDelaySec: maxDelay,
      windowDays: days,
      windowStart: start,
      windowEnd: end,
      timezone: tz,
      signature,
      ...(provider === 'SMTP' ? { smtp: server(smtp), imap: imap.host ? server(imap) : null } : {}),
    };
    try {
      if (m) await api(`/mailboxes/${m.id}`, { method: 'PATCH', body });
      else await api('/mailboxes', { method: 'POST', body: { ...body, email, provider } });
      await qc.invalidateQueries({ queryKey: ['mailboxes'] });
      await qc.invalidateQueries({ queryKey: ['analytics', 'mailboxes'] });
      toast.success(m ? 'Mailbox updated' : 'Mailbox added');
      onOpenChange(false);
    } catch (err) {
      toast.error(errorMessage(err));
    } finally {
      setSaving(false);
    }
  };

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent
        title={m ? `Edit ${m.email}` : 'Add mailbox'}
        description="Credentials are encrypted at rest (AES-256-GCM) and never shown again."
        className="max-h-[90dvh] max-w-2xl overflow-y-auto"
      >
        <form onSubmit={submit} className="space-y-4">
          <div className="grid gap-3 sm:grid-cols-2">
            <div className="space-y-1.5">
              <Label htmlFor="mb-email">Email address</Label>
              <Input
                id="mb-email"
                type="email"
                required
                disabled={Boolean(m)}
                value={email}
                onChange={(e) => setEmail(e.target.value)}
              />
            </div>
            <div className="space-y-1.5">
              <Label htmlFor="mb-name">From name</Label>
              <Input
                id="mb-name"
                required
                value={fromName}
                onChange={(e) => setFromName(e.target.value)}
              />
            </div>
          </div>
          {!m && (
            <div className="space-y-1.5">
              <Label htmlFor="mb-provider">Type</Label>
              <NativeSelect
                id="mb-provider"
                value={provider}
                onChange={(e) => setProvider(e.target.value as 'MOCK' | 'SMTP')}
              >
                <option value="MOCK">Mock mailbox (demo: emails land in the Mock inbox)</option>
                <option value="SMTP">SMTP + IMAP (real account)</option>
              </NativeSelect>
            </div>
          )}
          {provider === 'SMTP' && (
            <div className="grid gap-3 sm:grid-cols-2">
              <ServerFields
                id="smtp"
                label="SMTP (sending)"
                value={smtp}
                onChange={setSmtp}
                hasPassword={Boolean(m?.smtp?.hasPassword)}
              />
              <ServerFields
                id="imap"
                label="IMAP (replies)"
                value={imap}
                onChange={setImap}
                hasPassword={Boolean(m?.imap?.hasPassword)}
              />
            </div>
          )}
          <div className="grid gap-3 sm:grid-cols-3">
            <div className="space-y-1.5">
              <Label htmlFor="mb-limit">Daily limit</Label>
              <Input
                id="mb-limit"
                type="number"
                min={0}
                value={dailyLimit}
                onChange={(e) => setDailyLimit(Number(e.target.value))}
              />
            </div>
            <div className="space-y-1.5">
              <Label htmlFor="mb-min">Min gap (s)</Label>
              <Input
                id="mb-min"
                type="number"
                min={0}
                value={minDelay}
                onChange={(e) => setMinDelay(Number(e.target.value))}
              />
            </div>
            <div className="space-y-1.5">
              <Label htmlFor="mb-max">Max gap (s)</Label>
              <Input
                id="mb-max"
                type="number"
                min={0}
                value={maxDelay}
                onChange={(e) => setMaxDelay(Number(e.target.value))}
              />
            </div>
          </div>
          <div className="space-y-2 rounded-md border p-3">
            <label className="flex items-center justify-between text-sm font-medium">
              Warmup ramp
              <Switch checked={ramp} onCheckedChange={setRamp} aria-label="Warmup ramp" />
            </label>
            {ramp && (
              <div className="flex flex-wrap items-center gap-2 text-sm text-muted-foreground">
                Grow from
                <Input
                  aria-label="Ramp start"
                  type="number"
                  className="h-8 w-20"
                  value={rampStart}
                  onChange={(e) => setRampStart(Number(e.target.value))}
                />
                to
                <Input
                  aria-label="Ramp target"
                  type="number"
                  className="h-8 w-20"
                  value={rampTarget}
                  onChange={(e) => setRampTarget(Number(e.target.value))}
                />
                emails/day over
                <Input
                  aria-label="Ramp days"
                  type="number"
                  className="h-8 w-20"
                  value={rampDays}
                  onChange={(e) => setRampDays(Number(e.target.value))}
                />
                days (never above the daily limit).
              </div>
            )}
          </div>
          <div className="space-y-2">
            <Label>Sending window</Label>
            <DaysPicker label="Mailbox sending days" value={days} onChange={setDays} />
            <div className="flex flex-wrap gap-2">
              <Input
                aria-label="Window start"
                type="time"
                className="w-32"
                value={start}
                onChange={(e) => setStart(e.target.value)}
              />
              <Input
                aria-label="Window end"
                type="time"
                className="w-32"
                value={end}
                onChange={(e) => setEnd(e.target.value)}
              />
              <NativeSelect
                aria-label="Mailbox timezone"
                className="w-auto flex-1"
                value={tz}
                onChange={(e) => setTz(e.target.value)}
              >
                {[...new Set([tz, ...TIMEZONES])].map((z) => (
                  <option key={z}>{z}</option>
                ))}
              </NativeSelect>
            </div>
          </div>
          <div className="space-y-1.5">
            <Label htmlFor="mb-sig">Signature (HTML, variables allowed)</Label>
            <Textarea
              id="mb-sig"
              rows={2}
              value={signature}
              onChange={(e) => setSignature(e.target.value)}
              placeholder="<p>Best,<br>{{senderName}}</p>"
            />
          </div>
          <div className="flex justify-end gap-2">
            <Button type="button" variant="ghost" onClick={() => onOpenChange(false)}>
              Cancel
            </Button>
            <Button type="submit" loading={saving}>
              {m ? 'Save' : 'Add mailbox'}
            </Button>
          </div>
        </form>
      </DialogContent>
    </Dialog>
  );
}
