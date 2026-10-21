import 'next-auth';
import 'next-auth/jwt';

declare module 'next-auth' {
  interface User {
    apiToken?: string;
    role?: string;
  }
  interface Session {
    user: { id: string; name?: string | null; email?: string | null; role?: unknown };
  }
}

declare module 'next-auth/jwt' {
  interface JWT {
    apiToken?: string;
    role?: string;
  }
}
