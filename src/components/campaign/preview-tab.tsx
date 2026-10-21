'use client';

import { AlertTriangle } from 'lucide-react';
import { useState } from 'react';

import { EmailFrame } from '@/components/email-frame';
import { Badge } from '@/components/ui/badge';
import { Card } from '@/components/ui/card';
import { NativeSelect } from '@/components/ui/input';
import { Skeleton } from '@/components/ui/skeleton';
import { personName } from '@/lib/format';
import { useEnrollments, usePreview } from '@/lib/queries';
import type { Campaign } from '@/lib/types';

/** Subjects are text: show `{{missing}}` markers highlighted. */
function Subject({ text }: { text: string }) {
  const parts = text.split(/(\{\{[^}]+\}\})/g);
  return (
    <>
      {parts.map((p, i) =>
        /^\{\{/.test(p) ? (
          <mark key={i} className="rounded bg-warning/40 px-0.5 text-foreground">
            {p}
          </mark>
        ) : (
          <span key={i}>{p}</span>
        ),
      )}
    </>
  );
}

export function PreviewTab({
  campaign,
  contactId: initial,
}: {
  campaign: Campaign;
  contactId?: string;
}) {
  const [contactId, setContactId] = useState<string | undefined>(initial);
  const sample = useEnrollments(campaign.id, { page: 1 });
  const preview = usePreview(campaign.id, contactId);
  const p = preview.data;

  return (
    <div className="mx-auto max-w-3xl space-y-4">
      <div className="flex flex-wrap items-center gap-3">
        <label htmlFor="preview-contact" className="text-sm font-medium">
          Preview for
        </label>
        <NativeSelect
          id="preview-contact"
          className="w-auto min-w-64"
          value={contactId ?? p?.contact.id ?? ''}
          onChange={(e) => setContactId(e.target.value || undefined)}
        >
          {p && !sample.data?.items.some((e) => e.contact.id === p.contact.id) && (
            <option value={p.contact.id}>{p.contact.email}</option>
          )}
          {sample.data?.items.map((e) => (
            <option key={e.contact.id} value={e.contact.id}>
              {personName(e.contact)} · {e.contact.email}
            </option>
          ))}
        </NativeSelect>
      </div>
      {!p ? (
        <Skeleton className="h-64" />
      ) : (
        p.steps.map((s, i) => (
          <Card key={s.stepId} className="overflow-hidden">
            <div className="border-b bg-muted/30 px-4 py-2 text-xs text-muted-foreground">
              Email {i + 1}
              {s.sameThread && i > 0 ? ' · reply in thread' : ''}
              {s.variants.length > 1 &&
                ` · this contact gets variant ${s.variants.find((v) => v.variantId === s.chosenVariantId)?.label}`}
            </div>
            {s.variants.map((v) => (
              <div key={v.variantId} className="space-y-2 border-b px-4 py-3 last:border-0">
                <div className="flex flex-wrap items-center gap-2 text-sm">
                  {s.variants.length > 1 && (
                    <Badge variant={v.variantId === s.chosenVariantId ? 'default' : 'outline'}>
                      Variant {v.label}
                    </Badge>
                  )}
                  <span className="text-muted-foreground">From</span> {p.from.name} &lt;
                  {p.from.email}&gt;
                  <span className="text-muted-foreground">To</span> {p.contact.email}
                </div>
                <div className="font-medium">
                  <Subject text={v.subject || '(no subject)'} />
                </div>
                {v.missing.length > 0 && (
                  <p className="flex items-center gap-1.5 text-sm text-destructive" role="alert">
                    <AlertTriangle className="size-4" /> No value for{' '}
                    {v.missing.map((m) => `{{${m}}}`).join(', ')} — this blocks launch. Add a
                    fallback like {`{{${v.missing[0]}|…}}`}.
                  </p>
                )}
                <EmailFrame html={v.html} title={`Email ${i + 1} variant ${v.label} preview`} />
              </div>
            ))}
          </Card>
        ))
      )}
    </div>
  );
}
