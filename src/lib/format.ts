import type {
  CampaignStatus,
  ContactStatus,
  EnrollmentStatus,
  Label,
  MailboxStatus,
} from './types';

export const LABEL_NAMES: Record<Label, string> = {
  INTERESTED: 'Interested',
  MEETING_REQUEST: 'Meeting request',
  NOT_NOW: 'Not now',
  NOT_INTERESTED: 'Not interested',
  UNSUBSCRIBE: 'Unsubscribe',
  OUT_OF_OFFICE: 'Out of office',
  WRONG_PERSON: 'Wrong person',
  OTHER: 'Other',
};

type Variant = 'default' | 'secondary' | 'outline' | 'success' | 'warning' | 'destructive';

export const LABEL_VARIANT: Record<Label, Variant> = {
  INTERESTED: 'success',
  MEETING_REQUEST: 'default',
  NOT_NOW: 'warning',
  NOT_INTERESTED: 'secondary',
  UNSUBSCRIBE: 'destructive',
  OUT_OF_OFFICE: 'outline',
  WRONG_PERSON: 'secondary',
  OTHER: 'outline',
};

export const CAMPAIGN_VARIANT: Record<CampaignStatus, Variant> = {
  DRAFT: 'outline',
  ACTIVE: 'success',
  PAUSED: 'warning',
  COMPLETED: 'secondary',
};

export const MAILBOX_VARIANT: Record<MailboxStatus, Variant> = {
  ACTIVE: 'success',
  PAUSED: 'warning',
  ERROR: 'destructive',
};

export const ENROLLMENT_VARIANT: Record<EnrollmentStatus, Variant> = {
  ACTIVE: 'default',
  REPLIED: 'success',
  BOUNCED: 'destructive',
  UNSUBSCRIBED: 'destructive',
  COMPLETED: 'secondary',
  PAUSED: 'warning',
};

export const CONTACT_VARIANT: Record<ContactStatus, Variant> = {
  ACTIVE: 'secondary',
  BOUNCED: 'destructive',
  UNSUBSCRIBED: 'warning',
  BLOCKED: 'outline',
};

export const titleCase = (s: string) => s.charAt(0) + s.slice(1).toLowerCase().replace(/_/g, ' ');

export const pct = (v: number, digits = 1) => `${(v * 100).toFixed(digits)}%`;
export const num = (v: number) => new Intl.NumberFormat('en').format(v);

const rtf = new Intl.RelativeTimeFormat('en', { numeric: 'auto' });
/** "3 min ago", "in 2 hr", "yesterday". */
export function relative(iso: string | Date, now = Date.now()): string {
  const diff = (new Date(iso).getTime() - now) / 1000;
  const abs = Math.abs(diff);
  if (abs < 45) return 'just now';
  if (abs < 3600) return rtf.format(Math.round(diff / 60), 'minute');
  if (abs < 86_400) return rtf.format(Math.round(diff / 3600), 'hour');
  if (abs < 30 * 86_400) return rtf.format(Math.round(diff / 86_400), 'day');
  return new Intl.DateTimeFormat('en', { day: 'numeric', month: 'short' }).format(new Date(iso));
}

export const WEEKDAYS = ['Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat', 'Sun'];

/** "Mon–Fri 08:00–18:00 America/New_York" */
export function windowLabel(days: number[], start: string, end: string, tz?: string): string {
  const sorted = [...days].sort();
  const allDay = start === end;
  let d: string;
  if (sorted.length === 7) d = 'Every day';
  else if (sorted.join() === '1,2,3,4,5') d = 'Mon–Fri';
  else d = sorted.map((x) => WEEKDAYS[x - 1]).join(', ');
  return `${d}${allDay ? ', all day' : ` ${start}–${end}`}${tz ? ` · ${tz}` : ''}`;
}

export function personName(
  c: { firstName?: string | null; lastName?: string | null; email?: string } | null | undefined,
): string {
  if (!c) return '';
  return [c.firstName, c.lastName].filter(Boolean).join(' ') || c.email || '';
}
