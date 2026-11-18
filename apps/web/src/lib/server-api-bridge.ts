import { NextResponse, type NextRequest } from 'next/server';
import { buildOlhoApiApp } from '@olho/api';

type FastifyAppInstance = Awaited<ReturnType<typeof buildOlhoApiApp>>;

declare global {
  // eslint-disable-next-line no-var
  var __olhoFastifySingletonPromise: Promise<FastifyAppInstance> | undefined;
}

async function getOlhoFastifyInstance(): Promise<FastifyAppInstance> {
  if (!globalThis.__olhoFastifySingletonPromise) {
    globalThis.__olhoFastifySingletonPromise = buildOlhoApiApp().then(async (app) => {
      await app.ready();
      return app;
    });
  }
  return globalThis.__olhoFastifySingletonPromise;
}

export async function forwardNextRequestToFastify(request: NextRequest): Promise<NextResponse> {
  const app = await getOlhoFastifyInstance();
  const url = new URL(request.url);
  const pathAndQuery = `${url.pathname}${url.search}`;

  const headers: Record<string, string> = {};
  request.headers.forEach((value, key) => {
    const lower = key.toLowerCase();
    if (lower === 'host' || lower === 'content-length' || lower === 'connection') return;
    headers[lower] = value;
  });

  const method = request.method.toUpperCase() as
    | 'GET'
    | 'POST'
    | 'PUT'
    | 'PATCH'
    | 'DELETE'
    | 'OPTIONS';

  let payload: string | undefined;
  if (method !== 'GET' && method !== 'OPTIONS') {
    const rawText = await request.text();
    if (rawText.length > 0) {
      payload = rawText;
      if (!headers['content-type']) {
        headers['content-type'] = 'application/json';
      }
    }
  }

  const injected = await app.inject({
    method,
    url: pathAndQuery,
    headers,
    payload,
  });

  const responseHeaders = new Headers();
  for (const [k, v] of Object.entries(injected.headers)) {
    if (typeof v === 'string') {
      responseHeaders.set(k, v);
    } else if (Array.isArray(v)) {
      responseHeaders.set(k, v.join(', '));
    }
  }

  return new NextResponse(injected.body, {
    status: injected.statusCode,
    headers: responseHeaders,
  });
}
