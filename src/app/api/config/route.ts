import { PUBLIC_API_URL } from '@/lib/server-env';

export const dynamic = 'force-dynamic';

/** Runtime configuration the browser needs (no rebuild per environment). */
export function GET() {
  return Response.json({ publicApiUrl: PUBLIC_API_URL });
}
