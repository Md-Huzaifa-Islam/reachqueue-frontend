import { NextResponse } from 'next/server';

import { auth } from '@/auth';

const PUBLIC = [/^\/login/, /^\/api\//, /^\/_next\//, /^\/favicon/];

/** Everything except sign-in needs a session. */
export default auth((req) => {
  const { pathname, search } = req.nextUrl;
  if (PUBLIC.some((r) => r.test(pathname))) return NextResponse.next();
  if (!req.auth) {
    const login = new URL('/login', req.nextUrl.origin);
    if (pathname !== '/') login.searchParams.set('next', `${pathname}${search}`);
    return NextResponse.redirect(login);
  }
  return NextResponse.next();
});

export const config = { matcher: ['/((?!_next/static|_next/image|.*\\..*).*)'] };
