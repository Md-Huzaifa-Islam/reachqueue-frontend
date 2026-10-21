import { getToken } from 'next-auth/jwt';
import type { NextRequest } from 'next/server';

import { API_INTERNAL_URL } from '@/lib/server-env';

export const dynamic = 'force-dynamic';

/**
 * Same-origin proxy to the backend API. Adds the signed-in user's API token (kept inside the
 * encrypted Auth.js cookie) as a Bearer header, so the browser never holds it and no CORS is
 * needed.
 */
async function proxy(req: NextRequest, ctx: { params: Promise<{ path: string[] }> }) {
  const { path } = await ctx.params;
  const url = new URL(req.url);
  const target = `${API_INTERNAL_URL}/api/v1/${path.map(encodeURIComponent).join('/')}${url.search}`;
  const token = await getToken({
    req,
    secret: process.env.AUTH_SECRET,
    secureCookie: url.protocol === 'https:' || req.headers.get('x-forwarded-proto') === 'https',
  });
  const headers = new Headers();
  for (const name of ['content-type', 'accept', 'x-request-id']) {
    const v = req.headers.get(name);
    if (v) headers.set(name, v);
  }
  const forwardedFor = req.headers.get('x-forwarded-for');
  if (forwardedFor) headers.set('x-forwarded-for', forwardedFor);
  if (typeof token?.apiToken === 'string') headers.set('authorization', `Bearer ${token.apiToken}`);
  const hasBody = !['GET', 'HEAD'].includes(req.method);
  const res = await fetch(target, {
    method: req.method,
    headers,
    body: hasBody ? await req.arrayBuffer() : undefined,
    cache: 'no-store',
    redirect: 'manual',
  });
  const out = new Headers();
  for (const name of ['content-type', 'retry-after', 'x-request-id', 'location']) {
    const v = res.headers.get(name);
    if (v) out.set(name, v);
  }
  return new Response(res.status === 204 ? null : res.body, { status: res.status, headers: out });
}

export { proxy as GET, proxy as POST, proxy as PATCH, proxy as PUT, proxy as DELETE };
