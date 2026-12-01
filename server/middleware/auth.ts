import crypto from 'node:crypto';
import type { NextFunction, Request, Response } from 'express';
import { getSupabaseAdminClient } from '../lib/supabaseAdmin.js';
import { KoraStore } from '../services/store.js';

// Ephemeral fallback session secret when ADMIN_SESSION_SECRET env var is unset
const EPHEMERAL_SESSION_SECRET = crypto.randomBytes(32).toString('hex');

function getSessionSecret(): string {
  return process.env.ADMIN_SESSION_SECRET || EPHEMERAL_SESSION_SECRET;
}

export function hashPasscode(passcode: string): string {
  const salt = crypto.randomBytes(16).toString('hex');
  const derived = crypto.scryptSync(passcode, salt, 64).toString('hex');
  return `${salt}:${derived}`;
}

export function verifyPasscodeHash(passcode: string, storedHash: string): boolean {
  const parts = storedHash.split(':');
  if (parts.length !== 2) return false;
  const [salt, keyHex] = parts;
  const derived = crypto.scryptSync(passcode, salt, 64);
  const keyBuf = Buffer.from(keyHex, 'hex');
  if (derived.length !== keyBuf.length) return false;
  return crypto.timingSafeEqual(derived, keyBuf);
}

export function signAdminToken(payload: { role: 'admin'; sub: string }): string {
  const exp = Date.now() + 1000 * 60 * 60 * 12; // 12 hours
  const body = Buffer.from(JSON.stringify({ ...payload, exp })).toString('base64url');
  const sig = crypto.createHmac('sha256', getSessionSecret()).update(body).digest('base64url');
  return `${body}.${sig}`;
}

export function verifyAdminToken(token: string): { role: 'admin'; sub: string } | null {
  const parts = token.split('.');
  if (parts.length !== 2) return null;
  const [body, sig] = parts;
  const expectedSig = crypto.createHmac('sha256', getSessionSecret()).update(body).digest('base64url');
  const sigBuf = Buffer.from(sig);
  const expectedBuf = Buffer.from(expectedSig);
  if (sigBuf.length !== expectedBuf.length || !crypto.timingSafeEqual(sigBuf, expectedBuf)) {
    return null;
  }
  try {
    const parsed = JSON.parse(Buffer.from(body, 'base64url').toString('utf8')) as {
      role: string;
      sub: string;
      exp: number;
    };
    if (parsed.role !== 'admin' || Date.now() > parsed.exp) return null;
    return { role: 'admin', sub: parsed.sub };
  } catch {
    return null;
  }
}

export function isEnvPasscodeConfigured(): boolean {
  return Boolean(process.env.ADMIN_PASSCODE && process.env.ADMIN_PASSCODE.trim().length > 0);
}

export function isEnvRecoveryConfigured(): boolean {
  return Boolean(
    process.env.ADMIN_RECOVERY_CODE && process.env.ADMIN_RECOVERY_CODE.trim().length > 0
  );
}

export function generateRecoveryCode(): string {
  const bytes = crypto.randomBytes(6).toString('hex').toUpperCase();
  return `KORA-${bytes.slice(0, 4)}-${bytes.slice(4, 8)}-${bytes.slice(8, 12)}`;
}

export function verifyAdminPasscode(passcode: string): boolean {
  const envPasscode = process.env.ADMIN_PASSCODE?.trim();
  const storedHash = KoraStore.getAdminCredentialHash();
  if (storedHash) {
    return verifyPasscodeHash(passcode, storedHash);
  }
  if (envPasscode) {
    const a = Buffer.from(passcode);
    const b = Buffer.from(envPasscode);
    return a.length === b.length && crypto.timingSafeEqual(a, b);
  }
  return false;
}

export function verifyAdminRecoveryCode(recoveryCode: string): boolean {
  const normalized = recoveryCode.trim();
  const storedRecovery = KoraStore.getAdminRecoveryHash();
  if (storedRecovery && verifyPasscodeHash(normalized, storedRecovery)) {
    return true;
  }
  const envRecovery = process.env.ADMIN_RECOVERY_CODE?.trim();
  if (envRecovery) {
    const a = Buffer.from(normalized);
    const b = Buffer.from(envRecovery);
    return a.length === b.length && crypto.timingSafeEqual(a, b);
  }
  return false;
}

export interface AuthenticatedRequest extends Request {
  adminUser?: { sub: string; role: 'admin' };
}

export async function requireAdmin(
  req: AuthenticatedRequest,
  res: Response,
  next: NextFunction
): Promise<void> {
  const authHeader = req.headers.authorization;
  if (!authHeader || !authHeader.startsWith('Bearer ')) {
    res.status(401).json({ error: 'Administrator authentication required.' });
    return;
  }

  const token = authHeader.slice(7).trim();
  const localClaims = verifyAdminToken(token);
  if (localClaims) {
    req.adminUser = localClaims;
    next();
    return;
  }

  // Also support Supabase Auth JWTs when Supabase is configured
  const supabase = getSupabaseAdminClient();
  if (supabase) {
    try {
      const { data, error } = await supabase.auth.getUser(token);
      if (!error && data.user) {
        const { data: profile } = await supabase
          .from('profiles')
          .select('role')
          .eq('id', data.user.id)
          .single();
        if (profile?.role === 'admin') {
          req.adminUser = { sub: data.user.id, role: 'admin' };
          next();
          return;
        }
      }
    } catch {
      // Fall through to 401
    }
  }

  res.status(401).json({ error: 'Invalid or expired administrator session.' });
}
