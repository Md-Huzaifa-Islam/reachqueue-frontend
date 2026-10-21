'use client';

import { useTheme } from 'next-themes';
import { useEffect, useRef, useState } from 'react';

/**
 * Renders email HTML in a sandboxed iframe (no scripts, no same-origin access): email bodies are
 * user-authored or come from outside, so they never run in the app's page. Height follows content.
 */
export function EmailFrame({
  html,
  title,
  className,
}: {
  html: string;
  title: string;
  className?: string;
}) {
  const ref = useRef<HTMLIFrameElement>(null);
  const [height, setHeight] = useState(120);
  // Follow the app's theme (not the OS): the frame's canvas and text must match the page.
  const dark = useTheme().resolvedTheme === 'dark';
  const doc = `<!doctype html><html><head><meta charset="utf-8"><base target="_blank"><style>
    html{color-scheme:${dark ? 'dark' : 'light'};background:transparent}
    body{margin:0;padding:2px;font:14px/1.55 Inter,ui-sans-serif,system-ui,sans-serif;color:${dark ? '#e8e9ee' : '#1f2430'};background:transparent;word-wrap:break-word}
    p{margin:0 0 .75em} a{color:${dark ? '#a5b4fc' : '#4f46e5'}}
    mark{background:${dark ? '#854d0e' : '#fde68a'};color:inherit;border-radius:3px;padding:0 2px}
  </style></head><body>${html}</body></html>`;
  useEffect(() => {
    const f = ref.current;
    if (!f) return;
    const measure = () => {
      try {
        const h = f.contentDocument?.body?.scrollHeight;
        if (h) setHeight(Math.min(2000, h + 8));
      } catch {
        // Cross-origin (shouldn't happen with srcDoc); keep the default height.
      }
    };
    f.addEventListener('load', measure);
    return () => f.removeEventListener('load', measure);
  }, [html]);
  return (
    <iframe
      ref={ref}
      title={title}
      srcDoc={doc}
      // allow-same-origin only lets us measure the height; without allow-scripts nothing runs.
      sandbox="allow-same-origin allow-popups allow-popups-to-escape-sandbox"
      className={className ?? 'w-full border-0 bg-transparent'}
      style={{ height, colorScheme: dark ? 'dark' : 'light' }}
    />
  );
}
