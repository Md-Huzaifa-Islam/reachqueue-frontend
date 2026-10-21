'use client';

import { Flame } from 'lucide-react';
import Link from 'next/link';

import { LabelBadge } from '@/components/label-badge';
import { ContactBadge, EnrollmentBadge } from '@/components/status-badge';
import { Dialog, DialogContent } from '@/components/ui/dialog';
import { Skeleton } from '@/components/ui/skeleton';
import { personName, relative, titleCase } from '@/lib/format';
import { useContact } from '@/lib/queries';

export function ContactDialog({ id, onClose }: { id: string | null; onClose: () => void }) {
  const c = useContact(id).data;
  return (
    <Dialog open={Boolean(id)} onOpenChange={(o) => !o && onClose()}>
      <DialogContent title={c ? personName(c) : 'Contact'} className="max-w-xl">
        {!c ? (
          <Skeleton className="h-40" />
        ) : (
          <div className="space-y-4 text-sm">
            <div className="flex flex-wrap items-center gap-2">
              <span>{c.email}</span>
              <ContactBadge status={c.status} />
              {c.hotAt && (
                <span className="inline-flex items-center gap-0.5 text-xs text-warning">
                  <Flame className="size-3.5" /> hot since {relative(c.hotAt)}
                </span>
              )}
            </div>
            <dl className="grid grid-cols-[7rem_1fr] gap-x-3 gap-y-1">
              <dt className="text-muted-foreground">Company</dt>
              <dd>{c.company ?? '—'}</dd>
              <dt className="text-muted-foreground">Title</dt>
              <dd>{c.title ?? '—'}</dd>
              <dt className="text-muted-foreground">Lists</dt>
              <dd>{c.lists.map((l) => l.name).join(', ') || '—'}</dd>
              {Object.entries(c.vars).map(([k, v]) => [
                <dt
                  key={`${k}-k`}
                  className="font-mono text-xs text-muted-foreground"
                >{`{{${k}}}`}</dt>,
                <dd key={`${k}-v`}>{String(v)}</dd>,
              ])}
            </dl>
            {c.suppression && (
              <p className="rounded-md border border-destructive/40 bg-destructive/5 p-2">
                Suppressed ({c.suppression.reason.toLowerCase()}){' '}
                {relative(c.suppression.createdAt)}
                {c.suppression.note ? `: ${c.suppression.note}` : ''}
              </p>
            )}
            <div>
              <h3 className="mb-1 font-medium">Campaigns</h3>
              {c.enrollments.length === 0 && (
                <p className="text-muted-foreground">Not in any campaign.</p>
              )}
              <ul className="space-y-1">
                {c.enrollments.map((e) => (
                  <li key={e.id} className="flex items-center justify-between gap-2">
                    <Link href={`/campaigns/${e.campaign.id}`} className="truncate underline">
                      {e.campaign.name}
                    </Link>
                    <span className="flex items-center gap-1.5 text-xs text-muted-foreground">
                      {e.stopReason && titleCase(e.stopReason)}{' '}
                      <EnrollmentBadge status={e.status} />
                    </span>
                  </li>
                ))}
              </ul>
            </div>
            {c.replies.length > 0 && (
              <div>
                <h3 className="mb-1 font-medium">Replies</h3>
                <ul className="space-y-1">
                  {c.replies.map((r) => (
                    <li key={r.id} className="flex items-center justify-between gap-2">
                      <Link href={`/unibox?reply=${r.id}`} className="truncate underline">
                        {r.subject}
                      </Link>
                      <LabelBadge label={r.label} />
                    </li>
                  ))}
                </ul>
              </div>
            )}
          </div>
        )}
      </DialogContent>
    </Dialog>
  );
}
