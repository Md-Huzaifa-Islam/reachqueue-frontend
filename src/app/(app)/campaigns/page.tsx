'use client';

import { Plus, Send } from 'lucide-react';
import Link from 'next/link';
import { useRouter } from 'next/navigation';
import { useState } from 'react';
import { toast } from 'sonner';

import { PageHeader } from '@/components/shell/app-shell';
import { CampaignBadge } from '@/components/status-badge';
import { Button } from '@/components/ui/button';
import { Card } from '@/components/ui/card';
import { Checkbox } from '@/components/ui/checkbox';
import { Dialog, DialogContent } from '@/components/ui/dialog';
import { EmptyState } from '@/components/ui/empty-state';
import { Input, NativeSelect } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Skeleton } from '@/components/ui/skeleton';
import { Table, TBody, TD, TH, THead, TR } from '@/components/ui/table';
import { errorMessage } from '@/lib/api';
import { num, pct, relative } from '@/lib/format';
import { useApiMutation, useCampaigns, useMailboxes } from '@/lib/queries';
import { TIMEZONES } from '@/lib/timezones';
import type { Campaign } from '@/lib/types';

function NewCampaign({
  open,
  onOpenChange,
}: {
  open: boolean;
  onOpenChange: (o: boolean) => void;
}) {
  const router = useRouter();
  const mailboxes = useMailboxes();
  const [name, setName] = useState('');
  const [tz, setTz] = useState(() => {
    const local = Intl.DateTimeFormat().resolvedOptions().timeZone;
    return TIMEZONES.includes(local) ? local : 'UTC';
  });
  const [selected, setSelected] = useState<string[]>([]);
  const create = useApiMutation<object, Campaign>('POST', '/campaigns', [['campaigns']]);

  const submit = async (e: React.FormEvent) => {
    e.preventDefault();
    try {
      const c = await create.mutateAsync({ name, scheduleTz: tz, mailboxIds: selected });
      router.push(`/campaigns/${c.id}`);
    } catch (err) {
      toast.error(errorMessage(err));
    }
  };

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent
        title="New campaign"
        description="You'll write the sequence and enroll contacts next."
      >
        <form onSubmit={submit} className="space-y-4">
          <div className="space-y-1.5">
            <Label htmlFor="c-name">Name</Label>
            <Input
              id="c-name"
              required
              maxLength={200}
              value={name}
              onChange={(e) => setName(e.target.value)}
              placeholder="Q4 founders outreach"
            />
          </div>
          <div className="space-y-1.5">
            <Label htmlFor="c-tz">Schedule timezone</Label>
            <NativeSelect id="c-tz" value={tz} onChange={(e) => setTz(e.target.value)}>
              {TIMEZONES.map((z) => (
                <option key={z}>{z}</option>
              ))}
            </NativeSelect>
          </div>
          <fieldset className="space-y-1.5">
            <legend className="text-sm font-medium">Send from</legend>
            <div className="max-h-48 space-y-1 overflow-y-auto rounded-md border p-2">
              {mailboxes.data?.map((m) => (
                <label
                  key={m.id}
                  className="flex items-center gap-2 rounded px-1.5 py-1 text-sm hover:bg-accent"
                >
                  <Checkbox
                    checked={selected.includes(m.id)}
                    onChange={(e) =>
                      setSelected((s) =>
                        e.target.checked ? [...s, m.id] : s.filter((x) => x !== m.id),
                      )
                    }
                  />
                  <span className="flex-1 truncate">{m.email}</span>
                  {m.status !== 'ACTIVE' && (
                    <span className="text-xs text-muted-foreground">{m.status.toLowerCase()}</span>
                  )}
                </label>
              ))}
              {mailboxes.data?.length === 0 && (
                <p className="p-1 text-sm text-muted-foreground">
                  No mailboxes yet. Add one first.
                </p>
              )}
            </div>
          </fieldset>
          <div className="flex justify-end gap-2">
            <Button type="button" variant="ghost" onClick={() => onOpenChange(false)}>
              Cancel
            </Button>
            <Button type="submit" loading={create.isPending}>
              Create campaign
            </Button>
          </div>
        </form>
      </DialogContent>
    </Dialog>
  );
}

export default function CampaignsPage() {
  const campaigns = useCampaigns();
  const [open, setOpen] = useState(false);
  return (
    <>
      <PageHeader
        title="Campaigns"
        description="Multi-step sequences sent across your mailboxes."
        actions={
          <Button onClick={() => setOpen(true)}>
            <Plus /> New campaign
          </Button>
        }
      />
      <Card>
        {campaigns.isLoading ? (
          <div className="space-y-2 p-4">
            {[0, 1, 2].map((i) => (
              <Skeleton key={i} className="h-10" />
            ))}
          </div>
        ) : !campaigns.data?.length ? (
          <EmptyState
            icon={Send}
            title="No campaigns yet"
            description="Create a campaign, write a sequence and enroll a list."
          />
        ) : (
          <Table>
            <THead>
              <TR>
                <TH>Campaign</TH>
                <TH>Status</TH>
                <TH className="text-right">Contacts</TH>
                <TH className="text-right">Sent</TH>
                <TH className="text-right">Replies</TH>
                <TH className="text-right">Positive</TH>
                <TH>Created</TH>
              </TR>
            </THead>
            <TBody>
              {campaigns.data.map((c) => (
                <TR key={c.id} className="hover:bg-muted/40">
                  <TD>
                    <Link href={`/campaigns/${c.id}`} className="font-medium hover:underline">
                      {c.name}
                    </Link>
                    <div className="text-xs text-muted-foreground">
                      {c.steps} steps · {c.mailboxes} mailboxes
                    </div>
                  </TD>
                  <TD>
                    <CampaignBadge status={c.status} />
                  </TD>
                  <TD className="text-right tabular-nums">{num(c.enrolled)}</TD>
                  <TD className="text-right tabular-nums">{num(c.sent)}</TD>
                  <TD className="text-right tabular-nums">
                    {num(c.replied)}
                    {c.sent > 0 && (
                      <span className="ml-1 text-xs text-muted-foreground">
                        ({pct(c.replied / c.sent)})
                      </span>
                    )}
                  </TD>
                  <TD className="text-right tabular-nums">{num(c.positive)}</TD>
                  <TD className="whitespace-nowrap text-muted-foreground">
                    {relative(c.createdAt)}
                  </TD>
                </TR>
              ))}
            </TBody>
          </Table>
        )}
      </Card>
      <NewCampaign open={open} onOpenChange={setOpen} />
    </>
  );
}
