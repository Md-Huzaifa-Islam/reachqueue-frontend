'use client';

import { keepPreviousData, useMutation, useQuery, useQueryClient } from '@tanstack/react-query';

import { api } from './api';
import type {
  Accuracy,
  Campaign,
  CampaignAnalytics,
  CampaignSummary,
  ContactDetail,
  Contact,
  ContactList,
  EnrollmentRow,
  Failures,
  ImportJob,
  LaunchIssue,
  Mailbox,
  MailboxHealth,
  Me,
  MockEmailDetail,
  MockEmailRow,
  Notification,
  OpsQueues,
  Overview,
  Page,
  Preview,
  ReplyCounts,
  ReplyDetail,
  ReplyRow,
  SendRate,
  Settings,
  Suppression,
} from './types';

export const qs = (params: Record<string, string | number | boolean | undefined | null>) => {
  const p = new URLSearchParams();
  for (const [k, v] of Object.entries(params))
    if (v !== undefined && v !== null && v !== '') p.set(k, String(v));
  const s = p.toString();
  return s ? `?${s}` : '';
};

export const useMe = () =>
  useQuery({ queryKey: ['me'], queryFn: () => api<Me>('/auth/me'), staleTime: 60_000 });
export const useUsers = () => useQuery({ queryKey: ['users'], queryFn: () => api<Me[]>('/users') });
export const useSettings = () =>
  useQuery({ queryKey: ['settings'], queryFn: () => api<Settings>('/settings') });
export const useNotifications = () =>
  useQuery({
    queryKey: ['notifications'],
    queryFn: () => api<{ items: Notification[]; unread: number }>('/notifications'),
    refetchInterval: 15_000,
  });

export const useMailboxes = (live = false) =>
  useQuery({
    queryKey: ['mailboxes'],
    queryFn: () => api<Mailbox[]>('/mailboxes'),
    refetchInterval: live ? 10_000 : false,
  });

export const useContacts = (p: {
  q?: string;
  status?: string;
  listId?: string;
  hot?: boolean;
  page: number;
}) =>
  useQuery({
    queryKey: ['contacts', p],
    queryFn: () =>
      api<Page<Contact>>(`/contacts${qs({ ...p, hot: p.hot ? 'true' : undefined, pageSize: 25 })}`),
    placeholderData: keepPreviousData,
  });
export const useContact = (id: string | null) =>
  useQuery({
    queryKey: ['contact', id],
    queryFn: () => api<ContactDetail>(`/contacts/${id}`),
    enabled: Boolean(id),
  });
export const useLists = () =>
  useQuery({ queryKey: ['lists'], queryFn: () => api<ContactList[]>('/lists') });
export const useImports = (poll = false) =>
  useQuery({
    queryKey: ['imports'],
    queryFn: () => api<ImportJob[]>('/imports'),
    refetchInterval: poll ? 1500 : false,
  });
export const useImport = (id: string | null) =>
  useQuery({
    queryKey: ['import', id],
    queryFn: () => api<ImportJob>(`/imports/${id}`),
    enabled: Boolean(id),
    refetchInterval: (q) =>
      q.state.data && ['COMPLETED', 'FAILED'].includes(q.state.data.status) ? false : 1000,
  });
export const useSuppression = (p: { q?: string; reason?: string; page: number }) =>
  useQuery({
    queryKey: ['suppression', p],
    queryFn: () => api<Page<Suppression>>(`/suppression${qs({ ...p, pageSize: 25 })}`),
    placeholderData: keepPreviousData,
  });

export const useCampaigns = () =>
  useQuery({
    queryKey: ['campaigns'],
    queryFn: () => api<CampaignSummary[]>('/campaigns'),
    refetchInterval: 20_000,
  });
export const useCampaign = (id: string) =>
  useQuery({ queryKey: ['campaign', id], queryFn: () => api<Campaign>(`/campaigns/${id}`) });
export const useLaunchIssues = (id: string, enabled = true) =>
  useQuery({
    queryKey: ['campaign', id, 'issues'],
    queryFn: () => api<{ issues: LaunchIssue[] }>(`/campaigns/${id}/issues`),
    enabled,
  });
export const usePreview = (id: string, contactId?: string) =>
  useQuery({
    queryKey: ['campaign', id, 'preview', contactId ?? null],
    queryFn: () => api<Preview>(`/campaigns/${id}/preview${qs({ contactId })}`),
  });
export const useEnrollments = (id: string, p: { status?: string; q?: string; page: number }) =>
  useQuery({
    queryKey: ['campaign', id, 'enrollments', p],
    queryFn: () =>
      api<Page<EnrollmentRow>>(`/campaigns/${id}/enrollments${qs({ ...p, pageSize: 25 })}`),
    placeholderData: keepPreviousData,
  });
export const useCampaignAnalytics = (id: string, days = 30, live = false) =>
  useQuery({
    queryKey: ['campaign', id, 'analytics', days],
    queryFn: () => api<CampaignAnalytics>(`/analytics/campaigns/${id}${qs({ days })}`),
    refetchInterval: live ? 15_000 : false,
  });

export const useReplies = (p: {
  label?: string;
  campaignId?: string;
  q?: string;
  unread?: boolean;
  page: number;
}) =>
  useQuery({
    queryKey: ['replies', p],
    queryFn: () =>
      api<Page<ReplyRow>>(
        `/replies${qs({ ...p, unread: p.unread ? 'true' : undefined, pageSize: 30 })}`,
      ),
    placeholderData: keepPreviousData,
    refetchInterval: 10_000,
  });
export const useReplyCounts = () =>
  useQuery({
    queryKey: ['replies', 'counts'],
    queryFn: () => api<ReplyCounts>('/replies/counts'),
    refetchInterval: 10_000,
  });
export const useReply = (id: string | null) =>
  useQuery({
    queryKey: ['reply', id],
    queryFn: () => api<ReplyDetail>(`/replies/${id}`),
    enabled: Boolean(id),
  });

export const useOverview = (days = 30) =>
  useQuery({
    queryKey: ['analytics', 'overview', days],
    queryFn: () => api<Overview>(`/analytics/overview${qs({ days })}`),
  });
export const useMailboxHealth = () =>
  useQuery({
    queryKey: ['analytics', 'mailboxes'],
    queryFn: () => api<MailboxHealth[]>('/analytics/mailboxes'),
    refetchInterval: 15_000,
  });
export const useAccuracy = () =>
  useQuery({
    queryKey: ['analytics', 'accuracy'],
    queryFn: () => api<Accuracy>('/analytics/accuracy'),
  });

export const useOpsQueues = () =>
  useQuery({
    queryKey: ['ops', 'queues'],
    queryFn: () => api<OpsQueues>('/ops/queues'),
    refetchInterval: 3000,
  });
export const useSendRate = (minutes = 60) =>
  useQuery({
    queryKey: ['ops', 'rate', minutes],
    queryFn: () => api<SendRate>(`/ops/send-rate${qs({ minutes })}`),
    refetchInterval: 10_000,
  });
export const useFailures = () =>
  useQuery({
    queryKey: ['ops', 'failures'],
    queryFn: () => api<Failures>('/ops/failures'),
    refetchInterval: 15_000,
  });

export const useMockEmails = (p: { direction?: string; q?: string; page: number }) =>
  useQuery({
    queryKey: ['mock', p],
    queryFn: () => api<Page<MockEmailRow>>(`/mock/emails${qs({ ...p, pageSize: 30 })}`),
    placeholderData: keepPreviousData,
    refetchInterval: 8000,
  });
export const useMockEmail = (id: string | null) =>
  useQuery({
    queryKey: ['mock-email', id],
    queryFn: () => api<MockEmailDetail>(`/mock/emails/${id}`),
    enabled: Boolean(id),
    refetchInterval: 5000,
  });

export const useRuntimeConfig = () =>
  useQuery({
    queryKey: ['runtime-config'],
    queryFn: async () => (await fetch('/api/config')).json() as Promise<{ publicApiUrl: string }>,
    staleTime: Infinity,
  });

/** POST/PATCH/DELETE helper that invalidates the given query keys on success. */
export function useApiMutation<TBody = unknown, TResult = unknown>(
  method: 'POST' | 'PATCH' | 'PUT' | 'DELETE',
  path: string | ((body: TBody) => string),
  invalidate: unknown[][] = [],
) {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: (body: TBody) =>
      api<TResult>(typeof path === 'function' ? path(body) : path, {
        method,
        ...(method !== 'DELETE' && body !== undefined ? { body } : {}),
      }),
    onSuccess: () => Promise.all(invalidate.map((key) => qc.invalidateQueries({ queryKey: key }))),
  });
}
