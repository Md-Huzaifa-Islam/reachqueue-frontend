'use client';

import { useQueryClient } from '@tanstack/react-query';
import {
  AlertTriangle,
  ArrowLeft,
  BarChart3,
  Eye,
  ListOrdered,
  Pause,
  Play,
  Rocket,
  Settings2,
  Trash2,
  Users,
} from 'lucide-react';
import Link from 'next/link';
import { useParams, useRouter, useSearchParams } from 'next/navigation';
import { Suspense, useState } from 'react';
import { toast } from 'sonner';

import { AnalyticsTab } from '@/components/campaign/analytics-tab';
import { ContactsTab } from '@/components/campaign/contacts-tab';
import { PreviewTab } from '@/components/campaign/preview-tab';
import { SequenceBuilder } from '@/components/campaign/sequence';
import { SettingsTab } from '@/components/campaign/settings-tab';
import { CampaignBadge } from '@/components/status-badge';
import { Button } from '@/components/ui/button';
import { Card } from '@/components/ui/card';
import { ConfirmDialog } from '@/components/ui/confirm-dialog';
import { Skeleton } from '@/components/ui/skeleton';
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs';
import { ApiError, api, errorMessage } from '@/lib/api';
import { num, relative, windowLabel } from '@/lib/format';
import { useCampaign, useCampaignAnalytics, useLaunchIssues } from '@/lib/queries';
import type { LaunchIssue } from '@/lib/types';

function Issues({
  issues,
  onPreview,
}: {
  issues: LaunchIssue[];
  onPreview: (contactEmail?: string) => void;
}) {
  return (
    <Card className="border-warning/60 bg-warning/5 p-4" role="alert" data-testid="launch-issues">
      <div className="mb-2 flex items-center gap-2 font-medium">
        <AlertTriangle className="size-4 text-warning" /> Fix{' '}
        {issues.length === 1 ? 'this' : `these ${issues.length} issues`} before launching
      </div>
      <ul className="space-y-1.5 text-sm">
        {issues.map((i, k) => (
          <li key={k}>
            {i.message}
            {i.kind === 'MISSING_VARIABLES' && i.sample?.length ? (
              <span className="text-muted-foreground">
                {' '}
                e.g.{' '}
                <button type="button" className="underline" onClick={() => onPreview(i.sample![0])}>
                  {i.sample[0]}
                </button>
              </span>
            ) : null}
          </li>
        ))}
      </ul>
    </Card>
  );
}

function CampaignPage() {
  const { id } = useParams<{ id: string }>();
  const router = useRouter();
  const params = useSearchParams();
  const qc = useQueryClient();
  const campaign = useCampaign(id);
  const c = campaign.data;
  const issues = useLaunchIssues(id, c?.status === 'DRAFT');
  // The daily chart covers the campaign's life (at least a week, at most 30 days).
  const ageDays = c
    ? Math.ceil((Date.now() - new Date(c.launchedAt ?? c.createdAt).getTime()) / 86_400_000) + 1
    : 30;
  const days = Math.min(30, Math.max(7, ageDays));
  const analytics = useCampaignAnalytics(id, days, c?.status === 'ACTIVE');
  const [tab, setTab] = useState(params.get('tab') ?? 'sequence');
  const [previewContact, setPreviewContact] = useState<string | undefined>();
  const [busy, setBusy] = useState(false);

  if (!c) return <Skeleton className="h-96" />;

  const changeTab = (t: string) => {
    setTab(t);
    const url = new URL(window.location.href);
    url.searchParams.set('tab', t);
    window.history.replaceState(null, '', url);
  };
  const act = async (action: 'launch' | 'pause' | 'resume') => {
    setBusy(true);
    try {
      await api(`/campaigns/${id}/${action}`, { method: 'POST' });
      toast.success(
        action === 'launch'
          ? 'Campaign launched: the scheduler picks it up within a minute'
          : action === 'pause'
            ? 'Campaign paused'
            : 'Campaign resumed',
      );
      await qc.invalidateQueries({ queryKey: ['campaign', id] });
      await qc.invalidateQueries({ queryKey: ['campaigns'] });
    } catch (err) {
      if (err instanceof ApiError && err.code === 'LAUNCH_BLOCKED')
        await qc.invalidateQueries({ queryKey: ['campaign', id, 'issues'] });
      toast.error(errorMessage(err));
    } finally {
      setBusy(false);
    }
  };
  const remove = async () => {
    try {
      await api(`/campaigns/${id}`, { method: 'DELETE' });
      await qc.invalidateQueries({ queryKey: ['campaigns'] });
      router.push('/campaigns');
    } catch (err) {
      toast.error(errorMessage(err));
    }
  };
  const showPreviewFor = async (email?: string) => {
    if (email) {
      const r = await api<{ items: { contact: { id: string } }[] }>(
        `/campaigns/${id}/enrollments?q=${encodeURIComponent(email)}&pageSize=1`,
      );
      setPreviewContact(r.items[0]?.contact.id);
    }
    changeTab('preview');
  };
  const blocking = issues.data?.issues ?? [];
  const enrolled = Object.values(c.enrollmentCounts).reduce((a, b) => a + (b ?? 0), 0);

  return (
    <div className="space-y-5">
      <div>
        <Link
          href="/campaigns"
          className="mb-2 inline-flex items-center gap-1 text-sm text-muted-foreground hover:text-foreground"
        >
          <ArrowLeft className="size-3.5" /> Campaigns
        </Link>
        <div className="flex flex-col gap-3 sm:flex-row sm:items-start sm:justify-between">
          <div className="min-w-0">
            <div className="flex items-center gap-2">
              <h1 className="truncate text-2xl font-semibold tracking-tight">{c.name}</h1>
              <CampaignBadge status={c.status} />
            </div>
            <p className="mt-1 text-sm text-muted-foreground">
              {num(enrolled)} contacts · {c.mailboxes.length} mailboxes ·{' '}
              {windowLabel(
                c.settings.schedule.days,
                c.settings.schedule.start,
                c.settings.schedule.end,
                c.scheduleTz,
              )}
              {c.launchedAt && ` · launched ${relative(c.launchedAt)}`}
            </p>
          </div>
          <div className="flex shrink-0 gap-2">
            {c.status === 'DRAFT' && (
              <Button
                onClick={() => act('launch')}
                loading={busy}
                disabled={blocking.length > 0 || issues.isLoading}
              >
                <Rocket /> Launch
              </Button>
            )}
            {c.status === 'ACTIVE' && (
              <Button variant="outline" onClick={() => act('pause')} loading={busy}>
                <Pause /> Pause
              </Button>
            )}
            {c.status === 'PAUSED' && (
              <Button onClick={() => act('resume')} loading={busy}>
                <Play /> Resume
              </Button>
            )}
            {c.status !== 'ACTIVE' && (
              <ConfirmDialog
                trigger={
                  <Button variant="ghost" size="icon" aria-label="Delete campaign">
                    <Trash2 />
                  </Button>
                }
                title="Delete this campaign?"
                description="Its steps, enrollments and send history are deleted. Contacts stay."
                confirmLabel="Delete"
                destructive
                onConfirm={remove}
              />
            )}
          </div>
        </div>
      </div>
      {c.status === 'DRAFT' && blocking.length > 0 && (
        <Issues issues={blocking} onPreview={showPreviewFor} />
      )}

      <Tabs value={tab} onValueChange={changeTab}>
        <TabsList>
          <TabsTrigger value="sequence">
            <ListOrdered /> Sequence
          </TabsTrigger>
          <TabsTrigger value="contacts">
            <Users /> Contacts
          </TabsTrigger>
          <TabsTrigger value="settings">
            <Settings2 /> Settings
          </TabsTrigger>
          <TabsTrigger value="preview">
            <Eye /> Preview
          </TabsTrigger>
          <TabsTrigger value="analytics">
            <BarChart3 /> Analytics
          </TabsTrigger>
        </TabsList>
        <TabsContent value="sequence">
          <SequenceBuilder campaign={c} analytics={analytics.data} />
        </TabsContent>
        <TabsContent value="contacts">
          <ContactsTab campaign={c} />
        </TabsContent>
        <TabsContent value="settings">
          <SettingsTab key={c.id + c.status} campaign={c} />
        </TabsContent>
        <TabsContent value="preview">
          <PreviewTab
            key={previewContact ?? 'default'}
            campaign={c}
            {...(previewContact ? { contactId: previewContact } : {})}
          />
        </TabsContent>
        <TabsContent value="analytics">
          <AnalyticsTab data={analytics.data} days={days} />
        </TabsContent>
      </Tabs>
    </div>
  );
}

export default function Page() {
  return (
    <Suspense>
      <CampaignPage />
    </Suspense>
  );
}
