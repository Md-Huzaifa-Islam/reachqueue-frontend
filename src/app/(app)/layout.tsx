'use client';

import { Loader2 } from 'lucide-react';

import { AppShell } from '@/components/shell/app-shell';
import { useMe } from '@/lib/queries';

/** Signed-in area. */
export default function AppLayout({ children }: { children: React.ReactNode }) {
  const me = useMe();
  if (!me.data) {
    return (
      <div className="flex min-h-dvh items-center justify-center text-muted-foreground" aria-busy>
        <Loader2 className="size-5 animate-spin" aria-label="Loading" />
      </div>
    );
  }
  return <AppShell>{children}</AppShell>;
}
