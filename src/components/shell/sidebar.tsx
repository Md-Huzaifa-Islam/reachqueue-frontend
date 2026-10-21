'use client';

import {
  Activity,
  BarChart3,
  Bell,
  Inbox,
  LogOut,
  Mail,
  MailOpen,
  Send,
  Settings,
  Users,
} from 'lucide-react';
import Link from 'next/link';
import { usePathname } from 'next/navigation';
import { signOut } from 'next-auth/react';

import { Logo } from '@/components/brand';
import { useMe, useNotifications, useReplyCounts } from '@/lib/queries';
import { cn } from '@/lib/utils';
import { ThemeToggle } from './theme-toggle';

const NAV = [
  { href: '/campaigns', label: 'Campaigns', icon: Send },
  { href: '/unibox', label: 'Unibox', icon: Inbox, badge: 'unread' as const },
  { href: '/contacts', label: 'Contacts', icon: Users },
  { href: '/mailboxes', label: 'Mailboxes', icon: Mail },
  { href: '/analytics', label: 'Analytics', icon: BarChart3 },
  { href: '/ops', label: 'Ops', icon: Activity },
  { href: '/settings', label: 'Settings', icon: Settings },
];

const DEMO = [{ href: '/mock-inbox', label: 'Mock inbox', icon: MailOpen }];

export function SidebarContent({ onNavigate }: { onNavigate?: () => void }) {
  const pathname = usePathname();
  const me = useMe();
  const counts = useReplyCounts();
  const notes = useNotifications();
  const badges = { unread: counts.data?.unread ?? 0 };

  const item = (n: {
    href: string;
    label: string;
    icon: typeof Inbox;
    badge?: keyof typeof badges;
  }) => {
    const active = pathname === n.href || pathname.startsWith(`${n.href}/`);
    const count = n.badge ? badges[n.badge] : 0;
    return (
      <Link
        key={n.href}
        href={n.href}
        onClick={onNavigate}
        aria-current={active ? 'page' : undefined}
        className={cn(
          'flex items-center gap-2.5 rounded-md px-2.5 py-1.5 text-sm text-muted-foreground transition-colors hover:bg-accent hover:text-accent-foreground',
          active && 'bg-accent font-medium text-accent-foreground',
        )}
      >
        <n.icon className="size-4" aria-hidden />
        <span className="flex-1">{n.label}</span>
        {count > 0 && (
          <span
            className="rounded-full bg-primary/15 px-1.5 text-xs font-semibold text-primary"
            aria-label={`${count} unread`}
          >
            {count}
          </span>
        )}
      </Link>
    );
  };

  return (
    <div className="flex h-full flex-col gap-4 p-3">
      <Logo className="px-1.5 pt-1" />
      <nav aria-label="Main" className="flex flex-col gap-0.5">
        {NAV.map(item)}
      </nav>
      <div>
        <div className="px-2.5 pb-1 text-xs font-medium uppercase tracking-wide text-muted-foreground/80">
          Demo
        </div>
        <nav aria-label="Demo tools" className="flex flex-col gap-0.5">
          {DEMO.map(item)}
        </nav>
      </div>
      {(notes.data?.unread ?? 0) > 0 && (
        <Link
          href="/unibox?label=MEETING_REQUEST"
          onClick={onNavigate}
          className="flex items-start gap-2 rounded-lg border bg-card p-2.5 text-xs hover:bg-accent"
        >
          <Bell className="mt-0.5 size-3.5 shrink-0 text-primary" aria-hidden />
          <span>
            <span className="font-medium">
              {notes.data!.unread} new hot lead{notes.data!.unread === 1 ? '' : 's'}
            </span>
            <span className="block text-muted-foreground">{notes.data!.items[0]?.title}</span>
          </span>
        </Link>
      )}
      <div className="mt-auto flex flex-col gap-3 border-t pt-3">
        <div className="flex items-center justify-between gap-2 px-1">
          <div className="min-w-0 text-sm">
            <div className="truncate font-medium">{me.data?.name ?? ' '}</div>
            <div className="truncate text-xs text-muted-foreground">
              {me.data?.email} · {me.data?.role === 'ADMIN' ? 'Admin' : 'Member'}
            </div>
          </div>
          <button
            type="button"
            onClick={() => void signOut({ callbackUrl: '/login' })}
            className="rounded-md p-1.5 text-muted-foreground hover:bg-accent hover:text-foreground"
            aria-label="Sign out"
            title="Sign out"
          >
            <LogOut className="size-4" />
          </button>
        </div>
        <ThemeToggle className="self-start" />
      </div>
    </div>
  );
}
