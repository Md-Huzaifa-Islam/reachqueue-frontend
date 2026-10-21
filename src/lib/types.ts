/** Response shapes of the ReachQueue API (duplicated from the backend; the repos share no code). */

export type Role = 'ADMIN' | 'MEMBER';
export interface Me {
  id: string;
  email: string;
  name: string;
  role: Role;
}

export interface Page<T> {
  items: T[];
  total: number;
  page: number;
  pageSize: number;
}

export type MailboxStatus = 'ACTIVE' | 'PAUSED' | 'ERROR';
export interface ServerCreds {
  host: string;
  port: number;
  secure: boolean;
  user: string;
  hasPassword: boolean;
}
export interface Mailbox {
  id: string;
  email: string;
  fromName: string;
  provider: 'SMTP' | 'MOCK';
  smtp: ServerCreds | null;
  imap: ServerCreds | null;
  dailyLimit: number;
  rampStart: number | null;
  rampTarget: number | null;
  rampDays: number;
  rampStartedAt: string | null;
  minDelaySec: number;
  maxDelaySec: number;
  windowDays: number[];
  windowStart: string;
  windowEnd: string;
  timezone: string;
  signature: string;
  status: MailboxStatus;
  pausedReason: string | null;
  bounceRate: number;
  sentTotal: number;
  bouncedTotal: number;
  healthSent: number;
  healthBounced: number;
  consecutiveFailures: number;
  lastError: string | null;
  lastErrorAt: string | null;
  lastPolledAt: string | null;
  createdAt: string;
  today: { date: string; limit: number; sent: number; windowOpen: boolean };
}

export type ContactStatus = 'ACTIVE' | 'BOUNCED' | 'UNSUBSCRIBED' | 'BLOCKED';
export interface Contact {
  id: string;
  email: string;
  firstName: string | null;
  lastName: string | null;
  company: string | null;
  domain: string;
  title: string | null;
  vars: Record<string, string | number | boolean>;
  status: ContactStatus;
  hotAt: string | null;
  createdAt: string;
  lists: { id: string; name: string }[];
  enrollments: number;
}
export interface ContactDetail extends Omit<Contact, 'enrollments'> {
  enrollments: (Enrollment & { campaign: { id: string; name: string; status: CampaignStatus } })[];
  replies: { id: string; subject: string; label: Label | null; receivedAt: string }[];
  suppression: Suppression | null;
}
export interface ContactList {
  id: string;
  name: string;
  createdAt: string;
  members: number;
}
export interface Mapping {
  email: string;
  firstName?: string;
  lastName?: string;
  company?: string;
  title?: string;
  vars: Record<string, string>;
}
export interface ImportPreview {
  filename: string;
  headers: string[];
  totalRows: number;
  sample: Record<string, string>[];
  mapping: Mapping;
}
export interface ImportJob {
  id: string;
  filename: string;
  status: 'QUEUED' | 'RUNNING' | 'COMPLETED' | 'FAILED';
  totalRows: number;
  imported: number;
  updated: number;
  skipped: number;
  error: string | null;
  errorRows?: { row: number; email: string; error: string }[];
  createdAt: string;
  completedAt: string | null;
  list: { id: string; name: string };
}
export interface Suppression {
  email: string;
  reason: 'UNSUBSCRIBED' | 'BOUNCED' | 'BLOCKED';
  note: string | null;
  createdAt: string;
}

export type CampaignStatus = 'DRAFT' | 'ACTIVE' | 'PAUSED' | 'COMPLETED';
export interface CampaignSettings {
  stopOnReply: boolean;
  stopOnCompanyReply: boolean;
  trackOpens: boolean;
  trackClicks: boolean;
  schedule: { days: number[]; start: string; end: string };
}
export interface Variant {
  id: string;
  stepId: string;
  label: string;
  subject: string;
  body: string;
  weight: number;
}
export interface Step {
  id: string;
  campaignId: string;
  order: number;
  type: 'EMAIL' | 'WAIT';
  waitDays: number;
  sameThread: boolean;
  variants: Variant[];
}
export interface CampaignSummary {
  id: string;
  name: string;
  status: CampaignStatus;
  settings: CampaignSettings;
  scheduleTz: string;
  launchedAt: string | null;
  completedAt: string | null;
  createdAt: string;
  enrolled: number;
  steps: number;
  mailboxes: number;
  sent: number;
  replied: number;
  positive: number;
}
export type EnrollmentStatus =
  'ACTIVE' | 'REPLIED' | 'BOUNCED' | 'UNSUBSCRIBED' | 'COMPLETED' | 'PAUSED';
export interface Campaign {
  id: string;
  name: string;
  status: CampaignStatus;
  settings: CampaignSettings;
  scheduleTz: string;
  launchedAt: string | null;
  completedAt: string | null;
  createdAt: string;
  steps: Step[];
  mailboxes: { id: string; email: string; fromName: string; status: MailboxStatus }[];
  enrollmentCounts: Partial<Record<EnrollmentStatus, number>>;
}
export interface LaunchIssue {
  kind:
    | 'NO_STEPS'
    | 'NO_VARIANTS'
    | 'EMPTY_CONTENT'
    | 'NO_MAILBOXES'
    | 'NO_CONTACTS'
    | 'MISSING_VARIABLES';
  message: string;
  stepOrder?: number;
  variantId?: string;
  variable?: string;
  contacts?: number;
  sample?: string[];
}
export interface Enrollment {
  id: string;
  campaignId: string;
  contactId: string;
  mailboxId: string | null;
  currentStepOrder: number;
  nextSendAt: string | null;
  status: EnrollmentStatus;
  stopReason: string | null;
  pausedUntil: string | null;
  lastError: string | null;
  createdAt: string;
  updatedAt: string;
}
export interface EnrollmentRow extends Enrollment {
  contact: {
    id: string;
    email: string;
    firstName: string | null;
    lastName: string | null;
    company: string | null;
  };
  mailbox: { id: string; email: string } | null;
  sent: number;
  replies: number;
}
export interface Preview {
  contact: {
    id: string;
    email: string;
    firstName: string | null;
    lastName: string | null;
    company: string | null;
  };
  from: { name: string; email: string };
  steps: {
    stepId: string;
    order: number;
    sameThread: boolean;
    chosenVariantId: string | null;
    variants: {
      variantId: string;
      label: string;
      subject: string;
      html: string;
      missing: string[];
    }[];
  }[];
}

export const LABELS = [
  'INTERESTED',
  'MEETING_REQUEST',
  'NOT_NOW',
  'NOT_INTERESTED',
  'UNSUBSCRIBE',
  'OUT_OF_OFFICE',
  'WRONG_PERSON',
  'OTHER',
] as const;
export type Label = (typeof LABELS)[number];

export interface ReplyRow {
  id: string;
  mailboxId: string;
  enrollmentId: string | null;
  fromEmail: string;
  fromName: string | null;
  subject: string;
  body: string;
  receivedAt: string;
  isAuto: boolean;
  label: Label | null;
  correctedLabel: Label | null;
  effectiveLabel: Label | null;
  confidence: number | null;
  summary: string | null;
  readAt: string | null;
  matchedBy: 'HEADER' | 'FALLBACK' | null;
  mailbox: { id: string; email: string };
  enrollment: {
    id: string;
    status: EnrollmentStatus;
    campaign: { id: string; name: string };
    contact: {
      id: string;
      firstName: string | null;
      lastName: string | null;
      company: string | null;
    };
  } | null;
}
export type ThreadItem =
  | {
      kind: 'sent';
      id: string;
      at: string;
      subject: string;
      html: string;
      step: number;
      variant: string;
    }
  | {
      kind: 'received';
      id: string;
      at: string;
      subject: string;
      text: string;
      label: Label | null;
      isAuto: boolean;
    }
  | {
      kind: 'manual';
      id: string;
      at: string;
      subject: string;
      text: string;
      status: 'RESERVED' | 'SENT' | 'FAILED';
      error: string | null;
    };
export interface ReplyDetail extends Omit<ReplyRow, 'enrollment' | 'mailbox'> {
  suggestedReply: string | null;
  classifiedBy: string | null;
  classifyAttempts: number;
  oooUntil: string | null;
  reviewedAt: string | null;
  mailbox: { id: string; email: string; fromName: string };
  enrollment: (Enrollment & { campaign: { id: string; name: string } }) | null;
  contact: {
    id: string;
    email: string;
    firstName: string | null;
    lastName: string | null;
    company: string | null;
    title: string | null;
    status: ContactStatus;
    hotAt: string | null;
  } | null;
  thread: ThreadItem[];
}
export interface ReplyCounts {
  total: number;
  unread: number;
  byLabel: Record<string, { total: number; unread: number }>;
}

export interface Funnel {
  sent: number;
  delivered: number;
  bounced: number;
  opened: number;
  clicked: number;
  replied: number;
  positive: number;
  unsubscribed: number;
  openRate: number;
  clickRate: number;
  replyRate: number;
  positiveReplyRate: number;
  bounceRate: number;
}
export interface CampaignAnalytics {
  totals: Funnel;
  enrollments: Partial<Record<EnrollmentStatus, number>>;
  steps: {
    stepId: string;
    order: number;
    stats: Funnel;
    variants: {
      variantId: string;
      label: string;
      subject: string;
      weight: number;
      stats: Funnel;
    }[];
  }[];
  daily: (Funnel & { day: string })[];
  labels: Partial<Record<Label, number>>;
}
export interface Accuracy {
  classified: number;
  reviewed: number;
  agreed: number;
  accuracy: number;
  perLabel: { label: Label; reviewed: number; precision: number; recall: number }[];
  corrections: { pair: string; count: number }[];
}
export interface Overview {
  totals: Funnel;
  daily: (Funnel & { day: string })[];
  campaigns: { id: string; name: string; status: CampaignStatus; stats: Funnel }[];
  labels: { label: Label; count: number }[];
  accuracy: Accuracy;
}
export interface MailboxHealth {
  id: string;
  email: string;
  provider: 'SMTP' | 'MOCK';
  status: MailboxStatus;
  pausedReason: string | null;
  sentToday: number;
  limitToday: number;
  dailyLimit: number;
  warmingUp: boolean;
  sent7d: number;
  replies7d: number;
  sentTotal: number;
  bouncedTotal: number;
  bounceRate: number;
  consecutiveFailures: number;
  lastError: string | null;
  lastErrorAt: string | null;
}

export interface QueueStat {
  name: string;
  paused: boolean;
  waiting: number;
  active: number;
  delayed: number;
  failed: number;
  completed: number;
  prioritized: number;
}
export interface OpsQueues {
  queues: QueueStat[];
  workers: { service: string; lastBeat: string | null; ttl: number }[];
  sends: { inFlight: number; dueNotQueued: number };
}
export interface SendRate {
  series: { minute: string; sent: number }[];
  lastHour: number;
  perMinuteAvg: number;
}
export interface Failures {
  jobs: {
    queue: string;
    id: string;
    name: string;
    data: unknown;
    failedReason: string;
    attemptsMade: number;
    failedAt: string | null;
  }[];
  sends: {
    id: string;
    toEmail: string;
    error: string | null;
    attempt: number;
    reservedAt: string;
    mailbox: { email: string };
    enrollment: { id: string; status: EnrollmentStatus; campaign: { id: string; name: string } };
  }[];
}

export interface MockEmailRow {
  id: string;
  seq: number;
  mailboxId: string;
  direction: 'OUTBOUND' | 'INBOUND';
  messageId: string;
  fromEmail: string;
  fromName: string | null;
  to: string;
  subject: string;
  createdAt: string;
  snippet: string;
  isFollowUp: boolean;
  answered: boolean;
}
export interface MockEmailDetail {
  id: string;
  mailboxId: string;
  direction: 'OUTBOUND' | 'INBOUND';
  messageId: string;
  fromEmail: string;
  fromName: string | null;
  to: string;
  subject: string;
  body: string;
  text: string | null;
  headers: Record<string, string>;
  createdAt: string;
  answers: { id: string; subject: string; text: string | null; createdAt: string }[];
}

export type LabelAction = 'crm' | 'notify' | 'hot' | 'suppress' | 'pause_ooo';
export interface Settings {
  labelActions: Record<Label, LabelAction[]>;
  notifications: { webhookUrl: string | null };
  labels: Label[];
  actions: LabelAction[];
  providers: { llm: string; llmModel: string; crm: string; mx: string };
  engine: {
    schedulerIntervalMs: number;
    inboxPollIntervalMs: number;
    senderConcurrency: number;
    senderGlobalConcurrency: number;
    sendLeaseSeconds: number;
  };
  simulator: { enabled: boolean; replyRate: number; bounceRate: number; oooRate: number };
  publicApiUrl: string;
}
export interface Notification {
  id: string;
  kind: string;
  title: string;
  body: string;
  link: string | null;
  readAt: string | null;
  createdAt: string;
}
