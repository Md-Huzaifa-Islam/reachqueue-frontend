import NextAuth, { CredentialsSignin } from 'next-auth';
import Credentials from 'next-auth/providers/credentials';

import { API_INTERNAL_URL } from '@/lib/server-env';

class InvalidLogin extends CredentialsSignin {
  override code = 'invalid_credentials';
}
class RateLimited extends CredentialsSignin {
  override code = 'rate_limited';
}

interface BackendUser {
  id: string;
  email: string;
  name: string;
  role: 'ADMIN' | 'MEMBER';
}

/**
 * Auth.js (credentials). `authorize` asks the backend to check the password and receives a
 * short-lived API token. The token lives only in the encrypted Auth.js JWT cookie; the
 * browser never sees it. `/api/backend/*` reads it server-side and forwards it as a Bearer.
 */
export const { handlers, auth, signIn, signOut } = NextAuth({
  trustHost: true,
  session: { strategy: 'jwt', maxAge: 12 * 60 * 60 },
  pages: { signIn: '/login' },
  providers: [
    Credentials({
      credentials: { email: { type: 'email' }, password: { type: 'password' } },
      async authorize(credentials, request) {
        // Forward the visitor's IP: the backend rate-limits logins per client IP, and without
        // this every visitor would share the web container's bucket.
        const headers: Record<string, string> = { 'content-type': 'application/json' };
        const forwardedFor = request.headers.get('x-forwarded-for');
        if (forwardedFor) headers['x-forwarded-for'] = forwardedFor;
        const res = await fetch(`${API_INTERNAL_URL}/api/v1/auth/login`, {
          method: 'POST',
          headers,
          body: JSON.stringify({ email: credentials.email, password: credentials.password }),
          cache: 'no-store',
        });
        if (res.status === 429) throw new RateLimited();
        if (!res.ok) throw new InvalidLogin();
        const data = (await res.json()) as { token: string; user: BackendUser };
        return {
          id: data.user.id,
          email: data.user.email,
          name: data.user.name,
          apiToken: data.token,
          role: data.user.role,
        };
      },
    }),
  ],
  callbacks: {
    jwt({ token, user }) {
      if (user) {
        token.apiToken = (user as { apiToken?: string }).apiToken;
        token.role = (user as { role?: string }).role;
      }
      return token;
    },
    session({ session, token }) {
      // Never copy apiToken here: the session is readable from the browser.
      if (session.user) {
        session.user.id = token.sub ?? '';
        (session.user as { role?: unknown }).role = token.role;
      }
      return session;
    },
  },
});
