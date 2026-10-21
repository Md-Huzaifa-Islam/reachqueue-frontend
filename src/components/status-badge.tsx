import { Badge } from '@/components/ui/badge';
import {
  CAMPAIGN_VARIANT,
  CONTACT_VARIANT,
  ENROLLMENT_VARIANT,
  MAILBOX_VARIANT,
  titleCase,
} from '@/lib/format';
import type { CampaignStatus, ContactStatus, EnrollmentStatus, MailboxStatus } from '@/lib/types';

export const CampaignBadge = ({ status }: { status: CampaignStatus }) => (
  <Badge variant={CAMPAIGN_VARIANT[status]}>{titleCase(status)}</Badge>
);
export const MailboxBadge = ({ status }: { status: MailboxStatus }) => (
  <Badge variant={MAILBOX_VARIANT[status]}>{titleCase(status)}</Badge>
);
export const EnrollmentBadge = ({ status }: { status: EnrollmentStatus }) => (
  <Badge variant={ENROLLMENT_VARIANT[status]}>{titleCase(status)}</Badge>
);
export const ContactBadge = ({ status }: { status: ContactStatus }) => (
  <Badge variant={CONTACT_VARIANT[status]}>{titleCase(status)}</Badge>
);
