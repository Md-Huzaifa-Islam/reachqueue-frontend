'use client';

import { useQueryClient } from '@tanstack/react-query';
import { Trash2, UserPlus } from 'lucide-react';
import { useState } from 'react';
import { toast } from 'sonner';

import { PageHeader } from '@/components/shell/app-shell';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { Checkbox } from '@/components/ui/checkbox';
import { Input, NativeSelect } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Skeleton } from '@/components/ui/skeleton';
import { Table, TBody, TD, TH, THead, TR } from '@/components/ui/table';
import { api, errorMessage } from '@/lib/api';
import { LABEL_NAMES, pct } from '@/lib/format';
import { useMe, useSettings, useUsers } from '@/lib/queries';
import type { Label as ReplyLabel, LabelAction, Settings } from '@/lib/types';

const ACTION_NAMES: Record<LabelAction, string> = {
  crm: 'Push to CRM',
  notify: 'Notify',
  hot: 'Mark hot',
  suppress: 'Suppress',
  pause_ooo: 'Pause until back',
};

function LabelActions({ settings, admin }: { settings: Settings; admin: boolean }) {
  const qc = useQueryClient();
  const [actions, setActions] = useState(settings.labelActions);
  const [saving, setSaving] = useState(false);
  const toggle = (l: ReplyLabel, a: LabelAction) =>
    setActions((x) => ({
      ...x,
      [l]: x[l].includes(a) ? x[l].filter((y) => y !== a) : [...x[l], a],
    }));
  const save = async () => {
    setSaving(true);
    try {
      await api('/settings/label-actions', { method: 'PUT', body: actions });
      await qc.invalidateQueries({ queryKey: ['settings'] });
      toast.success('Label actions saved');
    } catch (err) {
      toast.error(errorMessage(err));
    } finally {
      setSaving(false);
    }
  };
  return (
    <Card>
      <CardHeader>
        <CardTitle>What happens after a reply is labelled</CardTitle>
        <CardDescription>
          Applied when the classifier labels a reply, and again when someone re-labels it in the
          Unibox.
        </CardDescription>
      </CardHeader>
      <Table>
        <THead>
          <TR>
            <TH>Label</TH>
            {settings.actions.map((a) => (
              <TH key={a} className="text-center">
                {ACTION_NAMES[a]}
              </TH>
            ))}
          </TR>
        </THead>
        <TBody>
          {settings.labels.map((l) => (
            <TR key={l}>
              <TD className="font-medium">{LABEL_NAMES[l]}</TD>
              {settings.actions.map((a) => (
                <TD key={a} className="text-center">
                  <Checkbox
                    aria-label={`${LABEL_NAMES[l]}: ${ACTION_NAMES[a]}`}
                    disabled={!admin}
                    checked={actions[l].includes(a)}
                    onChange={() => toggle(l, a)}
                  />
                </TD>
              ))}
            </TR>
          ))}
        </TBody>
      </Table>
      {admin && (
        <CardContent className="pt-4">
          <Button onClick={save} loading={saving}>
            Save actions
          </Button>
        </CardContent>
      )}
    </Card>
  );
}

function Integrations({ settings, admin }: { settings: Settings; admin: boolean }) {
  const qc = useQueryClient();
  const [url, setUrl] = useState(settings.notifications.webhookUrl ?? '');
  const save = async () => {
    try {
      await api('/settings/notifications', {
        method: 'PUT',
        body: { webhookUrl: url.trim() || null },
      });
      await qc.invalidateQueries({ queryKey: ['settings'] });
      toast.success('Notification webhook saved');
    } catch (err) {
      toast.error(errorMessage(err));
    }
  };
  const p = settings.providers;
  return (
    <Card>
      <CardHeader>
        <CardTitle>Providers</CardTitle>
        <CardDescription>
          Set with environment variables on the backend; every provider has a mock so the demo needs
          no keys.
        </CardDescription>
      </CardHeader>
      <CardContent className="space-y-4 text-sm">
        <dl className="grid grid-cols-[10rem_1fr] gap-y-1.5">
          <dt className="text-muted-foreground">Reply classifier</dt>
          <dd>
            <Badge variant="outline">{p.llm}</Badge> {p.llmModel}
          </dd>
          <dt className="text-muted-foreground">CRM push</dt>
          <dd>
            <Badge variant="outline">{p.crm}</Badge>
          </dd>
          <dt className="text-muted-foreground">Email validation</dt>
          <dd>
            <Badge variant="outline">{p.mx}</Badge>{' '}
            {p.mx === 'dns' ? 'real MX lookups' : 'everything valid except *.invalid.test'}
          </dd>
          <dt className="text-muted-foreground">Reply simulator</dt>
          <dd>
            {settings.simulator.enabled
              ? `on: ${pct(settings.simulator.replyRate, 0)} replies, ${pct(settings.simulator.bounceRate, 0)} bounces, ${pct(settings.simulator.oooRate, 0)} out-of-office`
              : 'off'}
          </dd>
          <dt className="text-muted-foreground">Sender</dt>
          <dd>
            {settings.engine.senderConcurrency} per process,{' '}
            {settings.engine.senderGlobalConcurrency} across processes · send lease{' '}
            {settings.engine.sendLeaseSeconds}s
          </dd>
          <dt className="text-muted-foreground">Tracking links</dt>
          <dd className="font-mono text-xs">{settings.publicApiUrl}</dd>
        </dl>
        <div className="space-y-1.5">
          <Label htmlFor="hook">Hot-lead notification webhook</Label>
          <div className="flex gap-2">
            <Input
              id="hook"
              type="url"
              placeholder="https://hooks.example.com/reachqueue"
              value={url}
              onChange={(e) => setUrl(e.target.value)}
              disabled={!admin}
            />
            {admin && (
              <Button variant="outline" onClick={save}>
                Save
              </Button>
            )}
          </div>
          <p className="text-xs text-muted-foreground">
            Signed with an X-ReachQueue-Signature header (HMAC-SHA256 of the body). In-app
            notifications are always on.
          </p>
        </div>
      </CardContent>
    </Card>
  );
}

function Team({ admin }: { admin: boolean }) {
  const qc = useQueryClient();
  const me = useMe();
  const users = useUsers();
  const [form, setForm] = useState({ name: '', email: '', password: '', role: 'MEMBER' });
  const add = async (e: React.FormEvent) => {
    e.preventDefault();
    try {
      await api('/users', { method: 'POST', body: form });
      setForm({ name: '', email: '', password: '', role: 'MEMBER' });
      await qc.invalidateQueries({ queryKey: ['users'] });
      toast.success('User added');
    } catch (err) {
      toast.error(errorMessage(err));
    }
  };
  const remove = async (id: string) => {
    try {
      await api(`/users/${id}`, { method: 'DELETE' });
      await qc.invalidateQueries({ queryKey: ['users'] });
    } catch (err) {
      toast.error(errorMessage(err));
    }
  };
  return (
    <Card>
      <CardHeader>
        <CardTitle>Team</CardTitle>
        <CardDescription>Admins also manage mailboxes, settings and job retries.</CardDescription>
      </CardHeader>
      <Table>
        <TBody>
          {users.data?.map((u) => (
            <TR key={u.id}>
              <TD>
                <div className="font-medium">{u.name}</div>
                <div className="text-xs text-muted-foreground">{u.email}</div>
              </TD>
              <TD>
                <Badge variant={u.role === 'ADMIN' ? 'default' : 'secondary'}>
                  {u.role === 'ADMIN' ? 'Admin' : 'Member'}
                </Badge>
              </TD>
              <TD className="text-right">
                {admin && u.id !== me.data?.id && (
                  <Button
                    variant="ghost"
                    size="icon"
                    onClick={() => remove(u.id)}
                    aria-label={`Remove ${u.email}`}
                  >
                    <Trash2 />
                  </Button>
                )}
              </TD>
            </TR>
          ))}
        </TBody>
      </Table>
      {admin && (
        <CardContent className="pt-4">
          <form onSubmit={add} className="grid gap-2 sm:grid-cols-[1fr_1fr_1fr_8rem_auto]">
            <Input
              aria-label="Name"
              placeholder="Name"
              required
              value={form.name}
              onChange={(e) => setForm({ ...form, name: e.target.value })}
            />
            <Input
              aria-label="Email"
              type="email"
              placeholder="Email"
              required
              value={form.email}
              onChange={(e) => setForm({ ...form, email: e.target.value })}
            />
            <Input
              aria-label="Password"
              type="password"
              placeholder="Password (8+)"
              minLength={8}
              required
              value={form.password}
              onChange={(e) => setForm({ ...form, password: e.target.value })}
            />
            <NativeSelect
              aria-label="Role"
              value={form.role}
              onChange={(e) => setForm({ ...form, role: e.target.value })}
            >
              <option value="MEMBER">Member</option>
              <option value="ADMIN">Admin</option>
            </NativeSelect>
            <Button type="submit">
              <UserPlus /> Add
            </Button>
          </form>
        </CardContent>
      )}
    </Card>
  );
}

export default function SettingsPage() {
  const me = useMe();
  const settings = useSettings();
  const admin = me.data?.role === 'ADMIN';
  return (
    <>
      <PageHeader
        title="Settings"
        description={admin ? 'Workspace settings.' : 'Workspace settings (read-only for members).'}
      />
      {!settings.data ? (
        <Skeleton className="h-96" />
      ) : (
        <div className="max-w-5xl space-y-5">
          <LabelActions settings={settings.data} admin={admin} />
          <div className="grid gap-5 lg:grid-cols-2">
            <Integrations settings={settings.data} admin={admin} />
            <Team admin={admin} />
          </div>
        </div>
      )}
    </>
  );
}
