import fs from 'node:fs';
import path from 'node:path';

function loadDotEnv(filePath = path.resolve(process.cwd(), '.env')) {
  if (!fs.existsSync(filePath)) return;
  const content = fs.readFileSync(filePath, 'utf8');
  for (const rawLine of content.split(/\r?\n/)) {
    const line = rawLine.trim();
    if (!line || line.startsWith('#')) continue;
    const eq = line.indexOf('=');
    if (eq === -1) continue;
    const key = line.slice(0, eq).trim();
    let val = line.slice(eq + 1).trim();
    if (
      (val.startsWith('"') && val.endsWith('"')) ||
      (val.startsWith("'") && val.endsWith("'"))
    ) {
      val = val.slice(1, -1);
    }
    if (process.env[key] === undefined) {
      process.env[key] = val;
    }
  }
}

loadDotEnv();

export const config = {
  port: Number(process.env.PORT || 3000),
  host: process.env.HOST || '0.0.0.0',
  baseURL: process.env.BETTER_AUTH_URL || `http://localhost:${process.env.PORT || 3000}`,
  secret: process.env.BETTER_AUTH_SECRET || '',
  trustedOrigins: (process.env.TRUSTED_ORIGINS || '')
    .split(',')
    .map((s) => s.trim())
    .filter(Boolean),
  databasePath: path.resolve(process.cwd(), process.env.DATABASE_PATH || './data/panel.db'),
  servicesConf: process.env.SERVICES_CONF || '/etc/services.conf',
  logsDir: process.env.LOGS_DIR || '/var/log',
  envsDir: process.env.ENVS_DIR || '/etc/edge-panel/envs',
  staticDir: path.resolve(process.cwd(), process.env.STATIC_DIR || '../dashboard-web/dist'),
  alpineScript: process.env.ALPINE_SCRIPT || '',
  allowSignup: process.env.ALLOW_SIGNUP === 'true',
  adminEmail: (process.env.ADMIN_EMAIL || '').trim().toLowerCase(),
  adminPassword: process.env.ADMIN_PASSWORD || '',
  adminName: (process.env.ADMIN_NAME || 'Admin').trim() || 'Admin',
};
