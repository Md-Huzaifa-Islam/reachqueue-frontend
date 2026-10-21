import { Badge } from '@/components/ui/badge';
import { LABEL_NAMES, LABEL_VARIANT } from '@/lib/format';
import type { Label } from '@/lib/types';

export function LabelBadge({
  label,
  className,
}: {
  label: Label | null | undefined;
  className?: string;
}) {
  if (!label)
    return (
      <Badge variant="outline" className={className}>
        Classifying…
      </Badge>
    );
  return (
    <Badge variant={LABEL_VARIANT[label]} className={className}>
      {LABEL_NAMES[label]}
    </Badge>
  );
}
