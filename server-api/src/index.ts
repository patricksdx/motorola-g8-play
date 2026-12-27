import fs from 'node:fs';
import path from 'node:path';
import { serve } from '@hono/node-server';
import { Hono, type MiddlewareHandler } from 'hono';
import { cors } from 'hono/cors';
import { logger } from 'hono/logger';
import { z } from 'zod';
import { auth, ensureAuthSchema, seedAdminUser } from './auth.js';
import { config } from './config.js';
import {
  controlService,
  getServicesStatus,
  getSystemMetrics,
  isValidServiceId,
  readServiceEnv,
  readServiceLogs,
  writeServiceEnv,
} from './system.js';

type AuthSession = Awaited<ReturnType<typeof auth.api.getSession>>;

interface AppEnv {
  Variables: {
    user: NonNullable<AuthSession>['user'] | null;
    session: NonNullable<AuthSession>['session'] | null;
  };
}

const MIME_TYPES: Record<string, string> = {
  '.html': 'text/html; charset=utf-8',
  '.js': 'application/javascript; charset=utf-8',
  '.mjs': 'application/javascript; charset=utf-8',
  '.css': 'text/css; charset=utf-8',
  '.json': 'application/json; charset=utf-8',
  '.svg': 'image/svg+xml',
  '.png': 'image/png',
  '.ico': 'image/x-icon',
  '.webmanifest': 'application/manifest+json',
  '.woff2': 'font/woff2',
};

const envPayloadSchema = z.record(
  z.string().regex(/^[A-Z_][A-Z0-9_]*$/i, 'Nombre de variable inválido'),
  z.string().max(4096),
);

const app = new Hono<AppEnv>();

app.use('*', logger());

if (config.trustedOrigins.length > 0) {
  app.use(
    '/api/*',
    cors({
      origin: config.trustedOrigins,
      allowHeaders: ['Content-Type', 'Authorization'],
      allowMethods: ['GET', 'POST', 'PUT', 'DELETE', 'OPTIONS'],
      credentials: true,
    }),
  );
}

// Better Auth endpoints
app.on(['GET', 'POST'], '/api/auth/*', (c) => auth.handler(c.req.raw));

// Public healthcheck
app.get('/api/health', (c) => {
  return c.json({ ok: true, timestamp: new Date().toISOString() });
});

// Session resolver for protected API routes
const requireAuth: MiddlewareHandler<AppEnv> = async (c, next) => {
  const session = await auth.api.getSession({ headers: c.req.raw.headers });
  if (!session) {
    return c.json({ error: 'No autorizado' }, 401);
  }
  c.set('user', session.user);
  c.set('session', session.session);
  await next();
};

app.get('/api/me', requireAuth, (c) => {
  return c.json({ user: c.get('user'), session: c.get('session') });
});

app.get('/api/metrics', requireAuth, async (c) => {
  const metrics = await getSystemMetrics();
  return c.json(metrics);
});

app.get('/api/services', requireAuth, (c) => {
  return c.json({ services: getServicesStatus() });
});

app.get('/api/services/:id', requireAuth, (c) => {
  const id = c.req.param('id');
  if (!isValidServiceId(id)) {
    return c.json({ error: 'ID inválido' }, 400);
  }
  const service = getServicesStatus().find((s) => s.id === id);
  if (!service) {
    return c.json({ error: 'Servicio no encontrado' }, 404);
  }
  return c.json({ service });
});

app.post('/api/services/:id/:action', requireAuth, async (c) => {
  const id = c.req.param('id');
  const action = c.req.param('action');
  if (action !== 'start' && action !== 'stop' && action !== 'restart') {
    return c.json({ error: 'Acción inválida (usa start, stop o restart)' }, 400);
  }
  try {
    const result = await controlService(id, action);
    return c.json(result, result.ok ? 200 : 400);
  } catch (err) {
    return c.json(
      { ok: false, message: err instanceof Error ? err.message : 'Error ejecutando acción' },
      500,
    );
  }
});

app.get('/api/services/:id/logs', requireAuth, (c) => {
  const id = c.req.param('id');
  if (!isValidServiceId(id)) {
    return c.json({ error: 'ID inválido' }, 400);
  }
  const lines = Number(c.req.query('lines') || 100);
  const result = readServiceLogs(id, Number.isFinite(lines) ? lines : 100);
  return c.json({ id, ...result });
});

app.get('/api/services/:id/env', requireAuth, (c) => {
  const id = c.req.param('id');
  if (!isValidServiceId(id)) {
    return c.json({ error: 'ID inválido' }, 400);
  }
  return c.json({ id, vars: readServiceEnv(id) });
});

app.put('/api/services/:id/env', requireAuth, async (c) => {
  const id = c.req.param('id');
  if (!isValidServiceId(id)) {
    return c.json({ error: 'ID inválido' }, 400);
  }
  const body = await c.req.json().catch(() => null);
  const parsed = envPayloadSchema.safeParse(body?.vars ?? body);
  if (!parsed.success) {
    return c.json({ error: 'Variables inválidas', details: parsed.error.flatten() }, 400);
  }
  writeServiceEnv(id, parsed.data);
  return c.json({ ok: true, id, count: Object.keys(parsed.data).length });
});

// Serve static frontend (dashboard-web/dist) with SPA fallback
app.get('*', (c) => {
  if (c.req.path.startsWith('/api/')) {
    return c.json({ error: 'Ruta API no encontrada' }, 404);
  }
  if (!fs.existsSync(config.staticDir)) {
    return c.json({ error: 'Frontend estático no encontrado', staticDir: config.staticDir }, 404);
  }
  const reqPath = decodeURIComponent(c.req.path === '/' ? '/index.html' : c.req.path);
  const safePath = path.normalize(reqPath).replace(/^(\.\.(\/|\\|$))+/, '');
  let target = path.join(config.staticDir, safePath);

  if (!target.startsWith(config.staticDir)) {
    return c.text('Forbidden', 403);
  }
  if (!fs.existsSync(target) || fs.statSync(target).isDirectory()) {
    target = path.join(config.staticDir, 'index.html');
  }
  const ext = path.extname(target).toLowerCase();
  const contentType = MIME_TYPES[ext] || 'application/octet-stream';
  const data = fs.readFileSync(target);
  return new Response(data, {
    status: 200,
    headers: {
      'Content-Type': contentType,
      'Cache-Control': ext === '.html' ? 'no-cache' : 'public, max-age=31536000, immutable',
    },
  });
});

async function main() {
  await ensureAuthSchema();
  await seedAdminUser();
  serve(
    {
      fetch: app.fetch,
      port: config.port,
      hostname: config.host,
    },
    (info) => {
      console.log(`[edge-panel-api] Escuchando en http://${info.address}:${info.port}`);
      console.log(`[edge-panel-api] Better Auth URL: ${config.baseURL}`);
      console.log(`[edge-panel-api] Signup habilitado: ${config.allowSignup}`);
    },
  );
}

main().catch((err) => {
  console.error('[edge-panel-api] Error al iniciar:', err);
  process.exit(1);
});
