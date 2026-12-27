import crypto from 'node:crypto';
import fs from 'node:fs';
import path from 'node:path';
import { DatabaseSync } from 'node:sqlite';
import { betterAuth } from 'better-auth';
import { getMigrations } from 'better-auth/db/migration';
import { config } from './config.js';

fs.mkdirSync(path.dirname(config.databasePath), { recursive: true });

export const db = new DatabaseSync(config.databasePath);
db.exec('PRAGMA journal_mode = WAL;');
db.exec('PRAGMA foreign_keys = ON;');

const authSecret =
  config.secret.length >= 32
    ? config.secret
    : (() => {
        console.warn(
          '[auth] BETTER_AUTH_SECRET no definido o menor a 32 chars. Usando secreto efímero (solo para desarrollo).',
        );
        return crypto.randomBytes(32).toString('base64url');
      })();

export const auth = betterAuth({
  database: db,
  baseURL: config.baseURL,
  secret: authSecret,
  trustedOrigins: config.trustedOrigins.length > 0 ? config.trustedOrigins : undefined,
  emailAndPassword: {
    enabled: true,
    disableSignUp: !config.allowSignup,
  },
  session: {
    expiresIn: 60 * 60 * 24 * 7, // 7 días
    updateAge: 60 * 60 * 24,
  },
});

export async function ensureAuthSchema(): Promise<void> {
  const migrations = await getMigrations(auth.options);
  if (migrations.toBeCreated.length > 0 || migrations.toBeAdded.length > 0) {
    await migrations.runMigrations();
    console.log(
      '[auth] Migraciones aplicadas:',
      [
        ...migrations.toBeCreated.map((t) => t.table),
        ...migrations.toBeAdded.map((t) => t.table),
      ].join(', '),
    );
  }
}

export async function seedAdminUser(): Promise<void> {
  if (!config.adminEmail || !config.adminPassword) return;
  if (config.adminPassword.length < 8) {
    console.warn('[auth] ADMIN_PASSWORD debe tener al menos 8 caracteres. Seed omitido.');
    return;
  }

  const existing = db
    .prepare('SELECT id FROM user WHERE lower(email) = ?')
    .get(config.adminEmail) as { id: string } | undefined;

  if (existing) {
    console.log(`[auth] Admin seed: '${config.adminEmail}' ya existe (omitido).`);
    return;
  }

  const ctx = await auth.$context;
  const hashedPassword = await ctx.password.hash(config.adminPassword);
  const user = await ctx.internalAdapter.createUser(
    {
      email: config.adminEmail,
      name: config.adminName,
      emailVerified: true,
    },
    { method: 'admin' },
  );
  await ctx.internalAdapter.linkAccount({
    userId: user.id,
    providerId: 'credential',
    accountId: user.id,
    password: hashedPassword,
  });
  console.log(`[auth] Admin seed creado: '${config.adminEmail}'`);
}
