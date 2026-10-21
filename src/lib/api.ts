/** Browser → `/api/backend/*` (same-origin proxy that adds the API token). */

export class ApiError extends Error {
  constructor(
    readonly status: number,
    readonly code: string,
    message: string,
    readonly details?: { path: string; message: string }[],
  ) {
    super(message);
  }
}

export async function api<T>(
  path: string,
  init: { method?: string; body?: unknown; signal?: AbortSignal } = {},
): Promise<T> {
  const res = await fetch(`/api/backend${path}`, {
    method: init.method ?? 'GET',
    headers: init.body !== undefined ? { 'content-type': 'application/json' } : undefined,
    body: init.body !== undefined ? JSON.stringify(init.body) : undefined,
    signal: init.signal,
    cache: 'no-store',
  });
  if (res.status === 204) return undefined as T;
  const json = (await res.json().catch(() => null)) as {
    error?: { code: string; message: string; details?: unknown };
  } | null;
  if (!res.ok) {
    const err = json?.error;
    if (res.status === 401 && typeof window !== 'undefined') {
      const next = encodeURIComponent(window.location.pathname + window.location.search);
      window.location.assign(`/login?next=${next}&expired=1`);
    }
    throw new ApiError(
      res.status,
      err?.code ?? 'HTTP_ERROR',
      err?.message ?? `Request failed (${res.status})`,
      err?.details as never,
    );
  }
  return json as T;
}

/** First field-level message, for toasts. */
export function errorMessage(err: unknown): string {
  if (err instanceof ApiError) {
    const detail = err.details?.[0];
    return detail
      ? `${err.message}: ${detail.path ? `${detail.path} ` : ''}${detail.message}`
      : err.message;
  }
  return err instanceof Error ? err.message : 'Something went wrong';
}

/** Multipart upload (CSV imports). */
export async function apiForm<T>(path: string, form: FormData): Promise<T> {
  const res = await fetch(`/api/backend${path}`, { method: 'POST', body: form, cache: 'no-store' });
  const json = (await res.json().catch(() => null)) as {
    error?: { code: string; message: string; details?: unknown };
  } | null;
  if (!res.ok) {
    const err = json?.error;
    throw new ApiError(
      res.status,
      err?.code ?? 'HTTP_ERROR',
      err?.message ?? `Request failed (${res.status})`,
      err?.details as never,
    );
  }
  return json as T;
}
