'use client';

import { useQueryClient } from '@tanstack/react-query';
import { UserPlus } from 'lucide-react';
import Link from 'next/link';
import { useState } from 'react';
import { toast } from 'sonner';

import { EnrollmentBadge } from '@/components/status-badge';
import { Button } from '@/components/ui/button';
import { Card } from '@/components/ui/card';
import { Input, NativeSelect } from '@/components/ui/input';
import { Pagination } from '@/components/ui/pagination';
import { Table, TBody, TD, TH, THead, TR } from '@/components/ui/table';
import { api, errorMessage } from '@/lib/api';
import { num, personName, relative, titleCase } from '@/lib/format';
import { useEnrollments, useLists } from '@/lib/queries';
import type { Campaign, EnrollmentStatus } from '@/lib/types';
import { cn } from '@/lib/utils';

const STATUSES: EnrollmentStatus[] = [
  'ACTIVE',
  'PAUSED',
  'REPLIED',
  'COMPLETED',
  'BOUNCED',
  'UNSUBSCRIBED',
];

export function ContactsTab({ campaign }: { campaign: Campaign }) {
  const qc = useQueryClient();
  const lists = useLists();
  const [listId, setListId] = useState('');
  const [status, setStatus] = useState<string>('');
  const [q, setQ] = useState('');
  const [page, setPage] = useState(1);
  const [busy, setBusy] = useState(false);
  const enrollments = useEnrollments(campaign.id, { status, q, page });
  const counts = campaign.enrollmentCounts;
  const steps = campaign.steps;

  const enroll = async () => {
    setBusy(true);
    try {
      const r = await api<{ enrolled: number; skippedSuppressed: number; alreadyEnrolled: number }>(
        `/campaigns/${campaign.id}/enroll`,
        { method: 'POST', body: { listId } },
      );
      toast.success(
        `Enrolled ${r.enrolled} contacts${r.skippedSuppressed ? ` · ${r.skippedSuppressed} suppressed skipped` : ''}${r.alreadyEnrolled ? ` · ${r.alreadyEnrolled} already in` : ''}`,
      );
      await qc.invalidateQueries({ queryKey: ['campaign', campaign.id] });
      await qc.invalidateQueries({ queryKey: ['campaigns'] });
    } catch (err) {
      toast.error(errorMessage(err));
    } finally {
      setBusy(false);
    }
  };
  const stepLabel = (order: number) => {
    const idx = steps.filter((s) => s.type === 'EMAIL').findIndex((s) => s.order === order);
    return idx >= 0 ? `Email ${idx + 1}` : '—';
  };

  return (
    <div className="space-y-4">
      {campaign.status !== 'COMPLETED' && (
        <Card className="flex flex-wrap items-end gap-3 p-4">
          <div className="min-w-56 flex-1 space-y-1.5">
            <label htmlFor="enroll-list" className="text-sm font-medium">
              Enroll a contact list
            </label>
            <NativeSelect
              id="enroll-list"
              value={listId}
              onChange={(e) => setListId(e.target.value)}
            >
              <option value="">Choose a list…</option>
              {lists.data?.map((l) => (
                <option key={l.id} value={l.id}>
                  {l.name} ({num(l.members)})
                </option>
              ))}
            </NativeSelect>
          </div>
          <Button onClick={enroll} disabled={!listId} loading={busy}>
            <UserPlus /> Enroll
          </Button>
          <p className="w-full text-xs text-muted-foreground">
            Suppressed and already-enrolled contacts are skipped. In an active campaign new contacts
            start right away.
          </p>
        </Card>
      )}
      <div className="flex flex-wrap gap-2" role="group" aria-label="Filter by status">
        <button
          type="button"
          onClick={() => {
            setStatus('');
            setPage(1);
          }}
          className={cn(
            'rounded-full border px-3 py-1 text-xs',
            !status && 'border-primary bg-accent font-medium',
          )}
        >
          All {num(Object.values(counts).reduce((a, b) => a + (b ?? 0), 0))}
        </button>
        {STATUSES.filter((s) => counts[s]).map((s) => (
          <button
            key={s}
            type="button"
            onClick={() => {
              setStatus(s);
              setPage(1);
            }}
            className={cn(
              'rounded-full border px-3 py-1 text-xs',
              status === s && 'border-primary bg-accent font-medium',
            )}
          >
            {titleCase(s)} {num(counts[s] ?? 0)}
          </button>
        ))}
        <Input
          value={q}
          onChange={(e) => {
            setQ(e.target.value);
            setPage(1);
          }}
          placeholder="Search email…"
          className="ml-auto h-8 w-56"
          aria-label="Search enrolled contacts"
        />
      </div>
      <Card>
        <Table>
          <THead>
            <TR>
              <TH>Contact</TH>
              <TH>Status</TH>
              <TH>Next step</TH>
              <TH>Mailbox</TH>
              <TH className="text-right">Sent</TH>
              <TH>Updated</TH>
            </TR>
          </THead>
          <TBody>
            {enrollments.data?.items.map((e) => (
              <TR key={e.id}>
                <TD>
                  <div className="font-medium">{personName(e.contact)}</div>
                  <div className="text-xs text-muted-foreground">
                    {e.contact.email}
                    {e.contact.company ? ` · ${e.contact.company}` : ''}
                  </div>
                </TD>
                <TD>
                  <EnrollmentBadge status={e.status} />
                  {e.stopReason && (
                    <div className="mt-0.5 text-xs text-muted-foreground">
                      {titleCase(e.stopReason)}
                    </div>
                  )}
                </TD>
                <TD className="text-sm">
                  {e.status === 'ACTIVE' && e.nextSendAt ? (
                    <>
                      {stepLabel(e.currentStepOrder)}{' '}
                      <span className="text-muted-foreground">· {relative(e.nextSendAt)}</span>
                    </>
                  ) : e.status === 'PAUSED' && e.pausedUntil ? (
                    <span className="text-muted-foreground">Resumes {relative(e.pausedUntil)}</span>
                  ) : (
                    <span className="text-muted-foreground">—</span>
                  )}
                </TD>
                <TD className="text-sm text-muted-foreground">
                  {e.mailbox?.email ?? 'Assigned on first send'}
                </TD>
                <TD className="text-right tabular-nums">{e.sent}</TD>
                <TD className="whitespace-nowrap text-sm text-muted-foreground">
                  {relative(e.updatedAt)}
                </TD>
              </TR>
            ))}
            {enrollments.data?.items.length === 0 && (
              <TR>
                <TD colSpan={6} className="py-8 text-center text-muted-foreground">
                  No contacts here yet.
                </TD>
              </TR>
            )}
          </TBody>
        </Table>
        {enrollments.data && (
          <Pagination
            page={page}
            pageSize={enrollments.data.pageSize}
            total={enrollments.data.total}
            onPage={setPage}
          />
        )}
      </Card>
      <p className="text-xs text-muted-foreground">
        Open a contact from{' '}
        <Link href="/contacts" className="underline">
          Contacts
        </Link>{' '}
        to see every campaign they are in.
      </p>
    </div>
  );
}
