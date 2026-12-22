import crypto from 'node:crypto';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import dotenv from 'dotenv';
import express, { type Request, type Response, type NextFunction } from 'express';
import { z } from 'zod';

dotenv.config();

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

const PORT = Number(process.env.PORT) || 3000;
const isProd = process.env.NODE_ENV === 'production';

// Admin credential state (in-memory claimed hash if env vars are not configured yet)
interface StoredCredential {
  username: string;
  salt: string;
  hash: string;
}

let claimedCredential: StoredCredential | null = null;

interface SessionInfo {
  username: string;
  expiresAt: number;
}

const sessions = new Map<string, SessionInfo>();
const SESSION_TTL_MS = 8 * 60 * 60 * 1000; // 8 hours

// Simple IP rate-limit bucket for auth routes
const authAttempts = new Map<string, { count: number; resetAt: number }>();
const MAX_ATTEMPTS = 10;
const WINDOW_MS = 60 * 1000;

function checkRateLimit(ip: string): boolean {
  const now = Date.now();
  const entry = authAttempts.get(ip);
  if (!entry || entry.resetAt <= now) {
    authAttempts.set(ip, { count: 1, resetAt: now + WINDOW_MS });
    return true;
  }
  if (entry.count >= MAX_ATTEMPTS) return false;
  entry.count += 1;
  return true;
}

function hashSecret(password: string, saltHex?: string): { salt: string; hash: string } {
  const salt = saltHex ? Buffer.from(saltHex, 'hex') : crypto.randomBytes(16);
  const derived = crypto.scryptSync(password, salt, 64);
  return { salt: salt.toString('hex'), hash: derived.toString('hex') };
}

function timingSafeEqualHex(a: string, b: string): boolean {
  const bufA = Buffer.from(a, 'hex');
  const bufB = Buffer.from(b, 'hex');
  if (bufA.length !== bufB.length) return false;
  return crypto.timingSafeEqual(bufA, bufB);
}

function timingSafeEqualText(a: string, b: string): boolean {
  const bufA = Buffer.from(a, 'utf8');
  const bufB = Buffer.from(b, 'utf8');
  if (bufA.length !== bufB.length) {
    // Compare against dummy buffer to keep timing uniform
    crypto.timingSafeEqual(bufA, bufA);
    return false;
  }
  return crypto.timingSafeEqual(bufA, bufB);
}

function getEnvCredential(): { username: string; password: string } | null {
  const envUser = (process.env.ADMIN_USERNAME ?? '').trim();
  const envPass = process.env.ADMIN_PASSWORD ?? '';
  if (envPass.length > 0) {
    return { username: envUser || 'Yasemin', password: envPass };
  }
  return null;
}

function extractBearerToken(req: Request): string | null {
  const header = req.headers.authorization;
  if (!header || !header.startsWith('Bearer ')) return null;
  const token = header.slice(7).trim();
  return token.length > 0 ? token : null;
}

function getActiveSession(req: Request): SessionInfo | null {
  const token = extractBearerToken(req);
  if (!token) return null;
  const info = sessions.get(token);
  if (!info) return null;
  if (info.expiresAt <= Date.now()) {
    sessions.delete(token);
    return null;
  }
  return info;
}

function issueSession(username: string): { token: string; expiresAt: number } {
  // Prune expired sessions opportunistically
  const now = Date.now();
  for (const [key, val] of sessions.entries()) {
    if (val.expiresAt <= now) sessions.delete(key);
  }
  const token = crypto.randomBytes(32).toString('hex');
  const expiresAt = now + SESSION_TTL_MS;
  sessions.set(token, { username, expiresAt });
  return { token, expiresAt };
}

const setupSchema = z.object({
  username: z.string().trim().min(2).max(40),
  password: z.string().min(6).max(128),
});

const loginSchema = z.object({
  username: z.string().trim().min(1).max(40),
  password: z.string().min(1).max(128),
});

async function startServer() {
  const app = express();
  app.set('trust proxy', 1);
  app.disable('x-powered-by');
  app.use(express.json({ limit: '64kb' }));

  // Minimal security headers without breaking AI Studio iframe embedding
  app.use((_req: Request, res: Response, next: NextFunction) => {
    res.setHeader('X-Content-Type-Options', 'nosniff');
    res.setHeader('Referrer-Policy', 'strict-origin-when-cross-origin');
    next();
  });

  app.get('/api/admin/status', (req: Request, res: Response) => {
    const envCred = getEnvCredential();
    const configured = envCred !== null || claimedCredential !== null;
    const session = getActiveSession(req);
    res.json({
      configured,
      needsSetup: !configured,
      authenticated: session !== null,
      username: session?.username ?? null,
    });
  });

  app.post('/api/admin/setup', (req: Request, res: Response) => {
    const ip = req.ip || 'unknown';
    if (!checkRateLimit(ip)) {
      res.status(429).json({ error: 'Çok fazla deneme yapıldı. Lütfen biraz bekleyin.' });
      return;
    }

    const envCred = getEnvCredential();
    if (envCred !== null || claimedCredential !== null) {
      res.status(409).json({ error: 'Yönetici hesabı zaten tanımlanmış.' });
      return;
    }

    const parsed = setupSchema.safeParse(req.body);
    if (!parsed.success) {
      res.status(400).json({ error: 'Kullanıcı adı en az 2, şifre en az 6 karakter olmalıdır.' });
      return;
    }

    const { salt, hash } = hashSecret(parsed.data.password);
    claimedCredential = {
      username: parsed.data.username,
      salt,
      hash,
    };

    const { token, expiresAt } = issueSession(parsed.data.username);
    res.status(201).json({
      token,
      username: parsed.data.username,
      expiresAt,
    });
  });

  app.post('/api/admin/login', (req: Request, res: Response) => {
    const ip = req.ip || 'unknown';
    if (!checkRateLimit(ip)) {
      res.status(429).json({ error: 'Çok fazla deneme yapıldı. Lütfen biraz bekleyin.' });
      return;
    }

    const parsed = loginSchema.safeParse(req.body);
    if (!parsed.success) {
      res.status(400).json({ error: 'Lütfen kullanıcı adı ve şifre girin.' });
      return;
    }

    const envCred = getEnvCredential();
    let valid = false;
    let verifiedUsername = parsed.data.username;

    if (envCred !== null) {
      const userMatch = timingSafeEqualText(
        parsed.data.username.toLocaleLowerCase('tr-TR'),
        envCred.username.toLocaleLowerCase('tr-TR')
      );
      const { salt, hash } = hashSecret(envCred.password);
      const candidate = hashSecret(parsed.data.password, salt);
      const passMatch = timingSafeEqualHex(candidate.hash, hash);
      valid = userMatch && passMatch;
      verifiedUsername = envCred.username;
    } else if (claimedCredential !== null) {
      const userMatch = timingSafeEqualText(
        parsed.data.username.toLocaleLowerCase('tr-TR'),
        claimedCredential.username.toLocaleLowerCase('tr-TR')
      );
      const candidate = hashSecret(parsed.data.password, claimedCredential.salt);
      const passMatch = timingSafeEqualHex(candidate.hash, claimedCredential.hash);
      valid = userMatch && passMatch;
      verifiedUsername = claimedCredential.username;
    } else {
      res.status(409).json({
        error: 'Henüz yönetici şifresi tanımlanmadı. Önce kurulum adımını tamamlayın.',
        needsSetup: true,
      });
      return;
    }

    if (!valid) {
      res.status(401).json({ error: 'Kullanıcı adı veya şifre hatalı.' });
      return;
    }

    const { token, expiresAt } = issueSession(verifiedUsername);
    res.json({ token, username: verifiedUsername, expiresAt });
  });

  app.post('/api/admin/logout', (req: Request, res: Response) => {
    const token = extractBearerToken(req);
    if (token) sessions.delete(token);
    res.json({ ok: true });
  });

  if (!isProd) {
    const { createServer: createViteServer } = await import('vite');
    const vite = await createViteServer({
      server: { middlewareMode: true },
      appType: 'spa',
    });
    app.use(vite.middlewares);
  } else {
    const distDir = path.resolve(__dirname, 'dist');
    app.use(express.static(distDir));
    app.use((_req: Request, res: Response) => {
      res.sendFile(path.join(distDir, 'index.html'));
    });
  }

  app.listen(PORT, '0.0.0.0', () => {
    console.log(`Server listening on http://localhost:${PORT}`);
  });
}

startServer().catch((err) => {
  console.error('Failed to start server:', err);
  process.exit(1);
});
