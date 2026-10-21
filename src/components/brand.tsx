import Link from 'next/link';

import { cn } from '@/lib/utils';

export function LogoMark({ className }: { className?: string }) {
  return (
    <svg viewBox="0 0 32 32" aria-hidden className={cn('size-7', className)}>
      <rect width="32" height="32" rx="8" className="fill-primary" />
      <rect x="7" y="9" width="18" height="3" rx="1.5" fill="#fff" opacity="0.55" />
      <rect x="7" y="14.5" width="14" height="3" rx="1.5" fill="#fff" opacity="0.8" />
      <rect x="7" y="20" width="10" height="3" rx="1.5" fill="#fff" />
      <circle cx="23.5" cy="21.5" r="3" fill="#ffb020" />
    </svg>
  );
}

export function Logo({ href = '/campaigns', className }: { href?: string; className?: string }) {
  return (
    <Link
      href={href}
      className={cn('flex items-center gap-2 font-semibold tracking-tight', className)}
    >
      <LogoMark />
      <span>ReachQueue</span>
    </Link>
  );
}
