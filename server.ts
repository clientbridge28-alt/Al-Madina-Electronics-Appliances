import 'dotenv/config';
import crypto from 'node:crypto';
import dns from 'node:dns/promises';
import fs from 'node:fs';
import net from 'node:net';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import express, { type Request, type Response, type NextFunction } from 'express';
import nodemailer from 'nodemailer';
import { GoogleGenAI } from '@google/genai';
import { initializeApp, getApps, type App } from 'firebase-admin/app';
import { getAuth, type DecodedIdToken } from 'firebase-admin/auth';
import { getFirestore } from 'firebase-admin/firestore';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

function resolveServerPort(): number {
  const args = process.argv.slice(2);
  for (let i = 0; i < args.length; i++) {
    const arg = args[i];
    if ((arg === '--port' || arg === '-p') && args[i + 1]) {
      const parsed = Number(args[i + 1]);
      if (Number.isInteger(parsed) && parsed > 0) return parsed;
    } else if (arg.startsWith('--port=')) {
      const parsed = Number(arg.slice('--port='.length));
      if (Number.isInteger(parsed) && parsed > 0) return parsed;
    }
  }
  const envPort = process.env.PORT ? Number(process.env.PORT) : NaN;
  const nginxPort = process.env.NGINX_PORT ? Number(process.env.NGINX_PORT) : NaN;
  const defaultAppPort = process.env.DEFAULT_APP_PORT ? Number(process.env.DEFAULT_APP_PORT) : 3000;
  if (
    process.env.NODE_ENV !== 'production' &&
    Number.isInteger(nginxPort) &&
    envPort === nginxPort
  ) {
    return Number.isInteger(defaultAppPort) && defaultAppPort > 0 ? defaultAppPort : 3000;
  }
  if (Number.isInteger(envPort) && envPort > 0) return envPort;
  return Number.isInteger(defaultAppPort) && defaultAppPort > 0 ? defaultAppPort : 3000;
}

const PORT = resolveServerPort();
const CANONICAL_OWNER_EMAIL = 'wr.electronic.official@gmail.com';
const CANONICAL_OWNER_EMAILS: readonly string[] = [
  CANONICAL_OWNER_EMAIL,
  'wrelectronicsofficial@gmail.com',
  'wr.electronicsofficial@gmail.com',
];
const OWNER_ALERT_EMAIL = (process.env.OWNER_ALERT_EMAIL || CANONICAL_OWNER_EMAIL).trim().toLowerCase();
const ORG_ID = 'al-madina-main';
const GH_PAGES_BASE = '/Al-Madina-Electronics-Appliances';

function isCanonicalOwnerEmail(email?: string | null): boolean {
  const raw = String(email || '').trim().toLowerCase();
  if (!raw) return false;
  if (CANONICAL_OWNER_EMAILS.includes(raw)) return true;
  if (raw.endsWith('@gmail.com')) {
    const stripped = `${raw.split('@')[0].replace(/\./g, '')}@gmail.com`;
    return stripped === 'wrelectronicsofficial@gmail.com' || stripped === 'wrelectronicofficial@gmail.com';
  }
  return false;
}

interface FirebaseAppletConfig {
  projectId: string;
  firestoreDatabaseId?: string;
  authDomain?: string;
}

function cleanServerEnv(val?: string): string {
  if (!val) return '';
  return val.trim().replace(/^"+|"+$/g, '').replace(/,+$/, '').replace(/^"+|"+$/g, '').trim();
}

function isMalformedServerEnv(val?: string): boolean {
  if (!val) return false;
  const t = val.trim();
  return t.startsWith('"') || t.endsWith(',');
}

function loadFirebaseAppletConfig(): FirebaseAppletConfig | null {
  try {
    const configPath = path.join(__dirname, 'firebase-applet-config.json');
    if (fs.existsSync(configPath)) {
      return JSON.parse(fs.readFileSync(configPath, 'utf8')) as FirebaseAppletConfig;
    }
  } catch (err) {
    console.warn('Could not read firebase-applet-config.json:', err);
  }
  return null;
}

const appletConfig = loadFirebaseAppletConfig();
const envFirebaseProject = !isMalformedServerEnv(process.env.FIREBASE_PROJECT_ID)
  ? cleanServerEnv(process.env.FIREBASE_PROJECT_ID)
  : !isMalformedServerEnv(process.env.VITE_FIREBASE_PROJECT_ID)
  ? cleanServerEnv(process.env.VITE_FIREBASE_PROJECT_ID)
  : '';
const resolvedProjectId = envFirebaseProject || appletConfig?.projectId || '';
const envDatabaseId = !isMalformedServerEnv(process.env.FIREBASE_DATABASE_ID)
  ? cleanServerEnv(process.env.FIREBASE_DATABASE_ID)
  : !isMalformedServerEnv(process.env.VITE_FIREBASE_DATABASE_ID)
  ? cleanServerEnv(process.env.VITE_FIREBASE_DATABASE_ID)
  : '';
const resolvedDatabaseId =
  envDatabaseId ||
  (resolvedProjectId && resolvedProjectId === appletConfig?.projectId ? appletConfig?.firestoreDatabaseId || '' : '');

let adminApp: App | null = null;
let adminInitError: string | null = null;

try {
  const existing = getApps();
  if (existing.length > 0) {
    adminApp = existing[0];
  } else if (resolvedProjectId) {
    adminApp = initializeApp({ projectId: resolvedProjectId });
  }
} catch (err: any) {
  adminInitError = err?.message || 'Firebase Admin initialization failed';
}

const adminAuth = adminApp ? getAuth(adminApp) : null;
const adminDb = adminApp
  ? resolvedDatabaseId
    ? getFirestore(adminApp, resolvedDatabaseId)
    : getFirestore(adminApp)
  : null;

// In-memory runtime configuration for WordPress when configured dynamically by Owner in current server session
// (Never sent back in plaintext to the browser)
interface ServerWpConfig {
  siteUrl: string;
  restUsername: string;
  appPassword: string;
  wcKey: string;
  wcSecret: string;
  syncProductsAuto: boolean;
  syncStockAuto: boolean;
  syncOrdersAuto: boolean;
  lastBackupAt?: string;
  lastBackupStatus?: string;
  lastBackupRef?: string;
  lastError?: string;
}

function isPrivateOrDisallowedIp(ip: string): boolean {
  const lower = ip.toLowerCase();
  if (lower.startsWith('::ffff:')) {
    return isPrivateOrDisallowedIp(lower.slice(7));
  }
  if (net.isIPv4(lower)) {
    const parts = lower.split('.').map(Number);
    if (parts.length !== 4 || parts.some(n => Number.isNaN(n))) return true;
    const [a, b] = parts;
    if (a === 0 || a === 10 || a === 127) return true;
    if (a === 169 && b === 254) return true;
    if (a === 172 && b >= 16 && b <= 31) return true;
    if (a === 192 && b === 168) return true;
    if (a === 100 && b >= 64 && b <= 127) return true;
    return false;
  }
  if (net.isIPv6(lower)) {
    if (lower === '::' || lower === '::1') return true;
    if (lower.startsWith('fc') || lower.startsWith('fd')) return true; // ULA fc00::/7
    if (lower.startsWith('fe8') || lower.startsWith('fe9') || lower.startsWith('fea') || lower.startsWith('feb')) return true; // link-local fe80::/10
    return false;
  }
  return true;
}

async function validateExternalHttpUrl(rawUrl: string): Promise<{ valid: boolean; normalizedUrl?: string; reason?: string }> {
  const trimmed = String(rawUrl || '').trim().replace(/\/+$/, '');
  if (!trimmed) {
    return { valid: false, reason: 'External URL is empty.' };
  }
  let parsed: URL;
  try {
    parsed = new URL(trimmed);
  } catch {
    return { valid: false, reason: 'Invalid URL format.' };
  }
  if (parsed.protocol !== 'https:' && parsed.protocol !== 'http:') {
    return { valid: false, reason: 'Only http:// and https:// URLs are permitted.' };
  }
  if (parsed.username || parsed.password) {
    return { valid: false, reason: 'Embedded URL credentials are not allowed.' };
  }
  const hostname = parsed.hostname.toLowerCase();
  if (
    !hostname ||
    hostname === 'localhost' ||
    hostname.endsWith('.localhost') ||
    hostname.endsWith('.local') ||
    hostname.endsWith('.internal')
  ) {
    return { valid: false, reason: `Disallowed internal hostname "${hostname}".` };
  }
  if (net.isIP(hostname) && isPrivateOrDisallowedIp(hostname)) {
    return { valid: false, reason: `Private or loopback IP address "${hostname}" is blocked.` };
  }
  try {
    const resolved = await dns.lookup(hostname, { all: true });
    if (resolved.some(rec => isPrivateOrDisallowedIp(rec.address))) {
      return { valid: false, reason: `Hostname "${hostname}" resolves to a private network address.` };
    }
  } catch {
    // Allow DNS lookup to fail gracefully later on fetch() if offline sandbox, unless hostname is already literal private IP
  }
  return { valid: true, normalizedUrl: parsed.origin + (parsed.pathname === '/' ? '' : parsed.pathname) };
}

const wpRuntimeConfig: ServerWpConfig = {
  siteUrl: (process.env.WP_SITE_URL || '').trim().replace(/\/+$/, ''),
  restUsername: process.env.WP_REST_USERNAME || '',
  appPassword: process.env.WP_APP_PASSWORD || '',
  wcKey: process.env.WP_WC_KEY || '',
  wcSecret: process.env.WP_WC_SECRET || '',
  syncProductsAuto: false,
  syncStockAuto: true,
  syncOrdersAuto: false,
};

// MFA OTP store & Admin passcode claim state (persists to Firestore when adminDb IAM is available, falls back cleanly in sandbox)
interface OtpChallenge {
  codeHash: string;
  expiresAt: number;
  lastSentAt?: number;
  attempts: number;
  used: boolean;
}
interface ClaimedAdminPasscodeRecord {
  salt: string;
  hash: string;
  createdAt: string;
  updatedAt: string;
}
let claimedAdminPasscodeMemory: ClaimedAdminPasscodeRecord | null = null;
const otpStore = new Map<string, OtpChallenge>();
const otpRateLimiter = new Map<string, number[]>();
const aiRateLimiter = new Map<string, number[]>();
const resetAuditRateLimiter = new Map<string, number[]>();
const adminAuthRateLimiter = new Map<string, number[]>();

function getConfiguredEnvAdminPasscode(): string {
  return String(process.env.ADMIN_PASSCODE || '').trim();
}

function hashPasscodeWithSalt(passcode: string, salt: string): string {
  return crypto.scryptSync(passcode, salt, 64).toString('hex');
}

function timingSafeTextMatch(a: string, b: string): boolean {
  const hashA = crypto.createHash('sha256').update(a).digest();
  const hashB = crypto.createHash('sha256').update(b).digest();
  return crypto.timingSafeEqual(hashA, hashB);
}

async function loadClaimedAdminPasscode(): Promise<ClaimedAdminPasscodeRecord | null> {
  if (claimedAdminPasscodeMemory) return claimedAdminPasscodeMemory;
  if (adminDb) {
    try {
      const snap = await adminDb.collection('adminConfig').doc('ownerPasscode').get();
      if (snap.exists) {
        const data = snap.data() as ClaimedAdminPasscodeRecord;
        if (data?.salt && data?.hash) {
          claimedAdminPasscodeMemory = data;
          return data;
        }
      }
    } catch {
      // Ignore if Admin ADC IAM is unavailable in local sandbox
    }
  }
  return null;
}

async function saveClaimedAdminPasscode(record: ClaimedAdminPasscodeRecord): Promise<void> {
  claimedAdminPasscodeMemory = record;
  if (adminDb) {
    try {
      await adminDb.collection('adminConfig').doc('ownerPasscode').set(record);
    } catch {
      // In-memory store remains active for current server process
    }
  }
}

async function saveOtpChallenge(uid: string, challenge: OtpChallenge): Promise<void> {
  otpStore.set(uid, challenge);
  if (adminDb) {
    try {
      await adminDb.collection('mfaChallenges').doc(uid).set(challenge);
    } catch {
      // In-memory fallback already populated
    }
  }
}

async function loadOtpChallenge(uid: string): Promise<OtpChallenge | null> {
  if (adminDb) {
    try {
      const snap = await adminDb.collection('mfaChallenges').doc(uid).get();
      if (snap.exists) {
        return snap.data() as OtpChallenge;
      }
    } catch {
      // Fall through to in-memory store
    }
  }
  return otpStore.get(uid) || null;
}

async function clearOtpChallenge(uid: string): Promise<void> {
  otpStore.delete(uid);
  if (adminDb) {
    try {
      await adminDb.collection('mfaChallenges').doc(uid).delete();
    } catch {
      // Ignore
    }
  }
}

async function checkAndRecordOtpRateLimit(uid: string): Promise<boolean> {
  const now = Date.now();
  const windowMs = 10 * 60 * 1000;
  if (adminDb) {
    try {
      const ref = adminDb.collection('otpRateLimits').doc(uid);
      const snap = await ref.get();
      const prev: number[] = snap.exists && Array.isArray(snap.data()?.timestamps) ? snap.data()!.timestamps : [];
      const recent = prev.filter(t => now - t < windowMs);
      if (recent.length >= 5) return false;
      recent.push(now);
      await ref.set({ timestamps: recent, updatedAt: new Date(now).toISOString() });
      return true;
    } catch {
      // Fall back to in-memory
    }
  }
  const recent = (otpRateLimiter.get(uid) || []).filter(t => now - t < windowMs);
  if (recent.length >= 5) return false;
  recent.push(now);
  otpRateLimiter.set(uid, recent);
  return true;
}

function getGeminiApiKey(): string {
  const key = String(process.env.GEMINI_API_KEY || '').trim();
  if (!key || key === 'MY_GEMINI_API_KEY' || key.startsWith('YOUR_')) return '';
  return key;
}

function isSmsConfigured(): boolean {
  const hasWebhook = Boolean(process.env.SMS_GATEWAY_URL && process.env.SMS_GATEWAY_URL.trim());
  const hasTwilio = Boolean(
    process.env.TWILIO_ACCOUNT_SID && process.env.TWILIO_AUTH_TOKEN && process.env.TWILIO_FROM_NUMBER
  );
  return hasWebhook || hasTwilio;
}

// Helper: Check SMTP readiness
function isSmtpConfigured(): boolean {
  return Boolean(process.env.SMTP_HOST && process.env.SMTP_USER && process.env.SMTP_PASS);
}

async function sendSecurityEmail(subject: string, html: string, toEmail: string = OWNER_ALERT_EMAIL): Promise<{ sent: boolean; reason?: string }> {
  if (!isSmtpConfigured()) {
    return {
      sent: false,
      reason: 'SMTP_HOST / SMTP_USER / SMTP_PASS not configured on server. Event recorded in Firestore audit log only.',
    };
  }
  try {
    const transporter = nodemailer.createTransport({
      host: process.env.SMTP_HOST,
      port: Number(process.env.SMTP_PORT || 587),
      secure: process.env.SMTP_SECURE === 'true',
      auth: {
        user: process.env.SMTP_USER,
        pass: process.env.SMTP_PASS,
      },
    });

    await transporter.sendMail({
      from: process.env.SMTP_FROM || process.env.SMTP_USER,
      to: toEmail,
      subject,
      html,
    });
    return { sent: true };
  } catch (err: any) {
    return { sent: false, reason: err?.message || 'SMTP dispatch failed' };
  }
}

interface AuthedRequest extends Request {
  firebaseUser?: DecodedIdToken;
  staffProfile?: Record<string, any> | null;
  isOwnerUser?: boolean;
}

async function requireFirebaseAuth(req: AuthedRequest, res: Response, next: NextFunction): Promise<void> {
  if (!adminAuth) {
    res.status(503).json({ error: 'Firebase Admin SDK is not initialized on this server.' });
    return;
  }
  const authHeader = req.headers.authorization || '';
  const match = authHeader.match(/^Bearer\s+(.+)$/i);
  if (!match) {
    res.status(401).json({ error: 'Missing Authorization Bearer token.' });
    return;
  }
  try {
    let decoded: DecodedIdToken;
    try {
      decoded = await adminAuth.verifyIdToken(match[1], true);
    } catch (revokeErr: any) {
      const errMsg = String(revokeErr?.message || revokeErr?.code || '');
      if (
        errMsg.includes('internal-error') ||
        errMsg.includes('Identity Toolkit') ||
        errMsg.includes('PERMISSION_DENIED') ||
        errMsg.includes('SERVICE_DISABLED') ||
        errMsg.includes('accessNotConfigured')
      ) {
        // Fallback to stateless JWT cryptographic verification when project IAM disables Identity Toolkit admin lookup
        decoded = await adminAuth.verifyIdToken(match[1]);
      } else {
        throw revokeErr;
      }
    }
    if (!decoded.email_verified) {
      res.status(403).json({ error: 'Email verification is required.' });
      return;
    }
    req.firebaseUser = decoded;

    let profile: Record<string, any> | null = null;
    let profileFetchSucceeded = false;
    if (adminDb) {
      try {
        const snap = await adminDb.collection('users').doc(decoded.uid).get();
        profileFetchSucceeded = true;
        if (snap.exists) {
          profile = snap.data() || null;
        }
      } catch {
        // Ignore if Admin ADC is unavailable in local dev sandbox
      }
    }
    req.staffProfile = profile;
    const decodedEmail = (decoded.email || '').toLowerCase();
    const isOwnerEmail = isCanonicalOwnerEmail(decodedEmail);
    const isOwnerRole = profile?.role === 'Owner' && profile?.active === true && profile?.suspended === false;
    req.isOwnerUser = Boolean(isOwnerEmail || isOwnerRole);

    if (profileFetchSucceeded && !profile && !isOwnerEmail) {
      res.status(403).json({ error: 'Account is not provisioned in showroom staff directory.' });
      return;
    }

    if (profile && (profile.suspended === true || profile.active === false) && !isOwnerEmail) {
      res.status(403).json({ error: 'Account is suspended or inactive.' });
      return;
    }

    next();
  } catch (err: any) {
    res.status(401).json({ error: err?.message || 'Invalid or expired Firebase ID token.' });
  }
}

function requireOwner(req: AuthedRequest, res: Response, next: NextFunction): void {
  if (!req.isOwnerUser) {
    res.status(403).json({ error: 'Owner Super Admin privileges required.' });
    return;
  }
  next();
}

function hasBackendPermission(req: AuthedRequest, moduleKey: string, action: string): boolean {
  if (req.isOwnerUser) return true;
  const perms = req.staffProfile?.permissions;
  if (!perms || typeof perms !== 'object') return false;
  const actions = perms[moduleKey];
  return Array.isArray(actions) && actions.includes(action);
}

async function recordServerSecurityEvent(payload: {
  type: string;
  severity: 'INFO' | 'WARNING' | 'CRITICAL';
  actorUid: string;
  actorEmail?: string;
  title: string;
  details: string;
  notifiedOwner: boolean;
  emailStatus: string;
}): Promise<void> {
  if (!adminDb) return;
  try {
    const id = `SEC-${Date.now()}-${crypto.randomBytes(3).toString('hex')}`;
    await adminDb.collection('securityEvents').doc(id).set({
      id,
      orgId: ORG_ID,
      type: payload.type,
      severity: payload.severity,
      actorUid: payload.actorUid,
      actorEmail: payload.actorEmail || '',
      title: payload.title,
      details: payload.details,
      notifiedOwner: payload.notifiedOwner,
      emailStatus: payload.emailStatus,
      createdAt: new Date().toISOString(),
    });
  } catch (err) {
    console.warn('Could not persist server security event to Firestore:', err);
  }
}

function extractClientIp(req: Request): string {
  const fwd = req.headers['x-forwarded-for'];
  const raw = Array.isArray(fwd)
    ? fwd[0]
    : typeof fwd === 'string'
    ? fwd.split(',')[0]
    : (req.headers['x-real-ip'] as string) || req.ip || req.socket?.remoteAddress || 'unknown';
  const cleaned = String(raw || 'unknown').trim().replace(/^::ffff:/i, '');
  return cleaned.slice(0, 120) || 'unknown';
}

async function syncUserCustomClaims(
  uid: string,
  params: {
    role: string;
    isOwner: boolean;
    active: boolean;
    suspended: boolean;
    sessionVersion: number;
  }
): Promise<{ synced: boolean; warning?: string }> {
  if (!adminAuth) {
    return { synced: false, warning: 'Firebase Admin Auth unavailable.' };
  }
  try {
    await adminAuth.setCustomUserClaims(uid, {
      role: params.role,
      isOwner: Boolean(params.isOwner),
      orgId: ORG_ID,
      active: Boolean(params.active),
      suspended: Boolean(params.suspended),
      sessionVersion: Math.max(1, Math.floor(Number(params.sessionVersion) || 1)),
    });
    return { synced: true };
  } catch (err: any) {
    return {
      synced: false,
      warning: err?.message || 'Could not update custom claims (requires roles/firebaseauth.admin on server IAM).',
    };
  }
}

async function startServer() {
  const app = express();
  app.set('trust proxy', true);
  app.use(express.json({ limit: '15mb' }));

  // CORS for GitHub Pages static deployment calling Cloud Run API (if VITE_API_BASE_URL is configured)
  app.use((req, res, next) => {
    const origin = req.headers.origin;
    const extraOrigins = (process.env.ALLOWED_ORIGINS || '')
      .split(',')
      .map(s => s.trim())
      .filter(Boolean);
    const allowedOrigins = [
      'https://clientbridge28-alt.github.io',
      process.env.APP_URL || '',
      'http://localhost:3000',
      ...extraOrigins,
    ].filter(Boolean);

    if (origin && (allowedOrigins.some(o => origin.startsWith(o)) || origin.endsWith('.run.app'))) {
      res.setHeader('Access-Control-Allow-Origin', origin);
      res.setHeader('Access-Control-Allow-Headers', 'Authorization, Content-Type');
      res.setHeader('Access-Control-Allow-Methods', 'GET, POST, PATCH, PUT, DELETE, OPTIONS');
    }
    if (req.method === 'OPTIONS') {
      res.status(204).end();
      return;
    }
    next();
  });

  // ---------------- HEALTH & CAPABILITY STATUS ----------------
  app.get('/api/health', async (_req, res) => {
    const envPasscode = getConfiguredEnvAdminPasscode();
    const claimedPasscode = await loadClaimedAdminPasscode();
    res.json({
      status: 'ok',
      cloudRunReady: true,
      port: PORT,
      timestamp: new Date().toISOString(),
      projectId: resolvedProjectId || null,
      firestoreDatabaseId: resolvedDatabaseId || null,
      firebaseAdminReady: Boolean(adminAuth && adminDb),
      adminInitError,
      smtpConfigured: isSmtpConfigured(),
      smsConfigured: isSmsConfigured(),
      geminiConfigured: Boolean(getGeminiApiKey()),
      ownerEmail: CANONICAL_OWNER_EMAIL,
      ownerEmails: CANONICAL_OWNER_EMAILS,
      ownerAlertEmail: OWNER_ALERT_EMAIL,
      adminPasscodeConfigured: Boolean(envPasscode || claimedPasscode),
      wordpressConfigured: Boolean(wpRuntimeConfig.siteUrl && (wpRuntimeConfig.wcKey || wpRuntimeConfig.appPassword)),
    });
  });

  // ---------------- ADMIN CREDENTIAL VERIFICATION & FIRST-RUN CLAIM ----------------
  app.get('/api/auth/admin-status', async (_req: Request, res: Response) => {
    const envPasscode = getConfiguredEnvAdminPasscode();
    const claimedPasscode = await loadClaimedAdminPasscode();
    res.json({
      ownerEmail: CANONICAL_OWNER_EMAIL,
      configured: Boolean(envPasscode || claimedPasscode),
      viaEnv: Boolean(envPasscode),
      claimed: Boolean(claimedPasscode),
    });
  });

  app.post('/api/auth/admin-setup', async (req: Request, res: Response) => {
    const ipAddress = extractClientIp(req);
    const now = Date.now();
    const recent = (adminAuthRateLimiter.get(ipAddress) || []).filter(t => now - t < 10 * 60 * 1000);
    if (recent.length >= 15) {
      res.status(429).json({ error: 'Too many authentication setup attempts. Please wait a few minutes.' });
      return;
    }
    recent.push(now);
    adminAuthRateLimiter.set(ipAddress, recent);

    const email = String(req.body?.email || '').trim().toLowerCase();
    const passcode = String(req.body?.passcode || '');
    if (!isCanonicalOwnerEmail(email)) {
      res.status(403).json({ error: `Only canonical Admin email (${CANONICAL_OWNER_EMAIL}) can claim Admin credentials.` });
      return;
    }
    if (passcode.length < 6 || passcode.length > 256) {
      res.status(400).json({ error: 'Admin password must be between 6 and 256 characters.' });
      return;
    }

    const envPasscode = getConfiguredEnvAdminPasscode();
    const existingClaim = await loadClaimedAdminPasscode();
    if (envPasscode || existingClaim) {
      res.status(409).json({
        claimed: false,
        alreadyConfigured: true,
        error: 'Admin passcode is already locked on this server.',
      });
      return;
    }

    const salt = crypto.randomBytes(16).toString('hex');
    const hash = hashPasscodeWithSalt(passcode, salt);
    const nowIso = new Date().toISOString();
    await saveClaimedAdminPasscode({
      salt,
      hash,
      createdAt: nowIso,
      updatedAt: nowIso,
    });

    await recordServerSecurityEvent({
      type: 'ADMIN_PASSCODE_CLAIMED',
      severity: 'INFO',
      actorUid: 'first-run-setup',
      actorEmail: email,
      title: `Admin Passcode Claimed: ${email}`,
      details: `First-run server Admin passcode claimed for ${email} from IP ${ipAddress}.`,
      notifiedOwner: false,
      emailStatus: 'N/A',
    });

    res.status(201).json({ claimed: true, ownerEmail: CANONICAL_OWNER_EMAIL });
  });

  app.post('/api/auth/admin-verify', async (req: Request, res: Response) => {
    const ipAddress = extractClientIp(req);
    const now = Date.now();
    const recent = (adminAuthRateLimiter.get(ipAddress) || []).filter(t => now - t < 10 * 60 * 1000);
    if (recent.length >= 15) {
      res.status(429).json({ verified: false, error: 'Too many Admin password attempts. Please wait 10 minutes.' });
      return;
    }
    recent.push(now);
    adminAuthRateLimiter.set(ipAddress, recent);

    const email = String(req.body?.email || '').trim().toLowerCase();
    const passcode = String(req.body?.passcode || '');
    if (!isCanonicalOwnerEmail(email)) {
      res.status(403).json({
        verified: false,
        configured: true,
        error: `Admin access is strictly restricted to ${CANONICAL_OWNER_EMAIL}.`,
      });
      return;
    }
    if (!passcode) {
      res.status(400).json({ verified: false, configured: true, error: 'Password is required.' });
      return;
    }

    const envPasscode = getConfiguredEnvAdminPasscode();
    const claimed = await loadClaimedAdminPasscode();
    if (!envPasscode && !claimed) {
      res.json({
        verified: false,
        configured: false,
        requiresClaim: true,
        ownerEmail: CANONICAL_OWNER_EMAIL,
      });
      return;
    }

    let matched = false;
    if (envPasscode) {
      matched = timingSafeTextMatch(passcode, envPasscode);
    } else if (claimed) {
      const candidateHash = hashPasscodeWithSalt(passcode, claimed.salt);
      matched = timingSafeTextMatch(candidateHash, claimed.hash);
    }

    if (!matched) {
      await recordServerSecurityEvent({
        type: 'ADMIN_LOGIN_BLOCKED',
        severity: 'WARNING',
        actorUid: 'password-gate',
        actorEmail: email,
        title: `Blocked Admin Login Attempt: ${email}`,
        details: `Incorrect Admin password submitted for ${email} from IP ${ipAddress}.`,
        notifiedOwner: false,
        emailStatus: 'N/A',
      });
      res.status(401).json({
        verified: false,
        configured: true,
        error: `Wrong Password: Only the designated Admin password is accepted for ${CANONICAL_OWNER_EMAIL}.`,
      });
      return;
    }

    res.json({
      verified: true,
      configured: true,
      ownerEmail: CANONICAL_OWNER_EMAIL,
    });
  });

  app.post('/api/auth/admin-passcode-rotate', requireFirebaseAuth, requireOwner, async (req: AuthedRequest, res: Response) => {
    const newPasscode = String(req.body?.passcode || '');
    if (newPasscode.length < 6 || newPasscode.length > 256) {
      res.status(400).json({ error: 'New Admin password must be between 6 and 256 characters.' });
      return;
    }
    const salt = crypto.randomBytes(16).toString('hex');
    const hash = hashPasscodeWithSalt(newPasscode, salt);
    const nowIso = new Date().toISOString();
    await saveClaimedAdminPasscode({
      salt,
      hash,
      createdAt: (await loadClaimedAdminPasscode())?.createdAt || nowIso,
      updatedAt: nowIso,
    });
    res.json({ updated: true, ownerEmail: CANONICAL_OWNER_EMAIL });
  });

  // ---------------- OWNER SECURITY NOTIFICATIONS ----------------
  app.post('/api/notifications/owner', requireFirebaseAuth, async (req: AuthedRequest, res: Response) => {
    const { type, severity = 'INFO', title, details } = req.body || {};
    if (!type || !title || !details) {
      res.status(400).json({ error: 'type, title, and details are required.' });
      return;
    }

    const actorEmail = req.firebaseUser?.email || 'unknown';
    const html = `
      <div style="font-family: sans-serif; padding: 20px; border: 1px solid #e2e8f0; border-radius: 12px;">
        <h2 style="margin:0 0 8px; color: #0f172a;">Al-Madina ERP Security Alert (${severity})</h2>
        <p style="margin:0 0 12px; color:#334155;"><strong>${String(title)}</strong></p>
        <p style="margin:0 0 8px; font-size: 13px; color:#475569;">Event Type: <code>${String(type)}</code></p>
        <p style="margin:0 0 8px; font-size: 13px; color:#475569;">Actor: <code>${actorEmail}</code> (${req.firebaseUser?.uid})</p>
        <p style="margin:0 0 8px; font-size: 13px; color:#475569;">Details: ${String(details)}</p>
        <p style="margin:16px 0 0; font-size: 11px; color:#94a3b8;">Timestamp: ${new Date().toISOString()}</p>
      </div>
    `;

    const mailRes = await sendSecurityEmail(`[Al-Madina ERP] ${severity}: ${String(title)}`, html);
    await recordServerSecurityEvent({
      type: String(type),
      severity: severity === 'CRITICAL' || severity === 'WARNING' ? severity : 'INFO',
      actorUid: req.firebaseUser!.uid,
      actorEmail,
      title: String(title),
      details: String(details),
      notifiedOwner: mailRes.sent,
      emailStatus: mailRes.sent ? 'Sent' : mailRes.reason || 'Not sent',
    });

    res.json({
      recorded: true,
      sent: mailRes.sent,
      reason: mailRes.reason,
    });
  });

  // ---------------- CUSTOMER & RECOVERY SMS NOTIFICATIONS ----------------
  app.post('/api/notifications/sms', requireFirebaseAuth, async (req: AuthedRequest, res: Response) => {
    if (!hasBackendPermission(req, 'customers', 'EDIT') && !hasBackendPermission(req, 'installments', 'EDIT')) {
      res.status(403).json({ error: 'Customer or Installment notification permission required.' });
      return;
    }

    const { recipients, message, campaignType = 'General' } = req.body || {};
    if (!Array.isArray(recipients) || recipients.length === 0 || recipients.length > 100) {
      res.status(400).json({ error: 'Provide between 1 and 100 SMS recipients.' });
      return;
    }
    const cleanMessage = String(message || '').trim();
    if (!cleanMessage || cleanMessage.length > 600) {
      res.status(400).json({ error: 'Message text is required (max 600 characters).' });
      return;
    }

    if (!isSmsConfigured()) {
      res.status(503).json({
        sent: false,
        configured: false,
        error: 'SMS gateway is not configured on the backend server (set SMS_GATEWAY_URL or TWILIO_ACCOUNT_SID/TWILIO_AUTH_TOKEN/TWILIO_FROM_NUMBER).',
      });
      return;
    }

    const normalizedRecipients = recipients
      .map((r: any) => ({
        name: String(r?.name || 'Customer').slice(0, 120),
        phone: String(r?.phone || '').replace(/[^\d+]/g, '').slice(0, 24),
      }))
      .filter((r: { phone: string }) => r.phone.length >= 7);

    if (normalizedRecipients.length === 0) {
      res.status(400).json({ error: 'No valid recipient phone numbers provided.' });
      return;
    }

    const gatewayUrl = String(process.env.SMS_GATEWAY_URL || '').trim();
    const results: { phone: string; ok: boolean; error?: string }[] = [];

    if (gatewayUrl) {
      const check = await validateExternalHttpUrl(gatewayUrl);
      if (!check.valid || !check.normalizedUrl) {
        res.status(500).json({ sent: false, error: `Configured SMS_GATEWAY_URL is unsafe: ${check.reason}` });
        return;
      }
      for (const rec of normalizedRecipients) {
        try {
          const gwRes = await fetch(check.normalizedUrl, {
            method: 'POST',
            headers: {
              'Content-Type': 'application/json',
              ...(process.env.SMS_GATEWAY_TOKEN ? { Authorization: `Bearer ${process.env.SMS_GATEWAY_TOKEN}` } : {}),
            },
            body: JSON.stringify({
              to: rec.phone,
              recipientName: rec.name,
              senderId: process.env.SMS_SENDER_ID || 'AlMadinaERP',
              message: cleanMessage,
              campaignType,
            }),
          });
          results.push({ phone: rec.phone, ok: gwRes.ok, error: gwRes.ok ? undefined : `HTTP ${gwRes.status}` });
        } catch (err: any) {
          results.push({ phone: rec.phone, ok: false, error: err?.message || 'Gateway request failed' });
        }
      }
    } else {
      const sid = process.env.TWILIO_ACCOUNT_SID!;
      const token = process.env.TWILIO_AUTH_TOKEN!;
      const from = process.env.TWILIO_FROM_NUMBER!;
      const authHeader = 'Basic ' + Buffer.from(`${sid}:${token}`).toString('base64');
      for (const rec of normalizedRecipients) {
        try {
          const form = new URLSearchParams({ To: rec.phone, From: from, Body: cleanMessage });
          const twRes = await fetch(`https://api.twilio.com/2010-04-01/Accounts/${encodeURIComponent(sid)}/Messages.json`, {
            method: 'POST',
            headers: {
              Authorization: authHeader,
              'Content-Type': 'application/x-www-form-urlencoded',
            },
            body: form.toString(),
          });
          results.push({ phone: rec.phone, ok: twRes.ok, error: twRes.ok ? undefined : `Twilio HTTP ${twRes.status}` });
        } catch (err: any) {
          results.push({ phone: rec.phone, ok: false, error: err?.message || 'Twilio dispatch failed' });
        }
      }
    }

    const sentCount = results.filter(r => r.ok).length;
    const failedCount = results.length - sentCount;
    await recordServerSecurityEvent({
      type: 'SMS_DISPATCH',
      severity: 'INFO',
      actorUid: req.firebaseUser!.uid,
      actorEmail: req.firebaseUser!.email,
      title: `SMS Dispatch (${campaignType})`,
      details: `Dispatched SMS to ${sentCount}/${results.length} recipients.`,
      notifiedOwner: false,
      emailStatus: 'N/A',
    });

    res.json({ sent: sentCount > 0, configured: true, sentCount, failedCount, results });
  });

  // ---------------- SERVER-SIDE GEMINI AI ASSISTANT ----------------
  app.post('/api/ai/assistant', requireFirebaseAuth, async (req: AuthedRequest, res: Response) => {
    const apiKey = getGeminiApiKey();
    if (!apiKey) {
      res.status(503).json({
        configured: false,
        error: 'GEMINI_API_KEY is not configured on the backend server.',
      });
      return;
    }

    const uid = req.firebaseUser!.uid;
    const now = Date.now();
    const recentCalls = (aiRateLimiter.get(uid) || []).filter(t => now - t < 10 * 60 * 1000);
    if (recentCalls.length >= 25) {
      res.status(429).json({ error: 'AI Assistant rate limit reached. Please wait a few minutes.' });
      return;
    }
    recentCalls.push(now);
    aiRateLimiter.set(uid, recentCalls);

    const promptText = String(req.body?.prompt || '').trim();
    if (!promptText || promptText.length > 2000) {
      res.status(400).json({ error: 'A prompt between 1 and 2000 characters is required.' });
      return;
    }

    const rawContext = (req.body?.context && typeof req.body.context === 'object') ? req.body.context : {};
    const scopedContext: Record<string, any> = {
      userRole: req.staffProfile?.role || (req.isOwnerUser ? 'Owner' : 'Staff'),
      permittedModules: req.isOwnerUser
        ? ['ALL']
        : Object.entries(req.staffProfile?.permissions || {})
            .filter(([, acts]) => Array.isArray(acts) && acts.includes('VIEW'))
            .map(([mod]) => mod),
    };

    if (hasBackendPermission(req, 'dashboard', 'VIEW') && rawContext.kpis) {
      scopedContext.kpis = rawContext.kpis;
    }
    if ((hasBackendPermission(req, 'inventory', 'VIEW') || hasBackendPermission(req, 'pos', 'VIEW')) && rawContext.inventory) {
      scopedContext.inventory = rawContext.inventory;
    }
    if ((hasBackendPermission(req, 'inventory', 'VIEW') || hasBackendPermission(req, 'pos', 'VIEW')) && rawContext.catalog) {
      scopedContext.catalog = rawContext.catalog;
    }
    if ((hasBackendPermission(req, 'pos', 'VIEW') || hasBackendPermission(req, 'reports', 'VIEW')) && rawContext.recentSales) {
      scopedContext.recentSales = rawContext.recentSales;
    }
    if (hasBackendPermission(req, 'installments', 'VIEW') && rawContext.installments) {
      scopedContext.installments = rawContext.installments;
    }
    if ((hasBackendPermission(req, 'accounting', 'VIEW') || hasBackendPermission(req, 'reports', 'VIEW')) && rawContext.financials) {
      scopedContext.financials = rawContext.financials;
    }
    if (hasBackendPermission(req, 'cheques', 'VIEW') && rawContext.cheques) {
      scopedContext.cheques = rawContext.cheques;
    }
    if (hasBackendPermission(req, 'customers', 'VIEW') && rawContext.customers) {
      scopedContext.customers = rawContext.customers;
    }
    if (hasBackendPermission(req, 'suppliers', 'VIEW') && rawContext.suppliers) {
      scopedContext.suppliers = rawContext.suppliers;
    }

    const modelName = String(process.env.GEMINI_MODEL || 'gemini-4-hydrogen').trim();
    try {
      const ai = new GoogleGenAI({
        apiKey,
        httpOptions: { headers: { 'User-Agent': 'aistudio-build' } },
      });

      const systemPrompt = [
        'You are the Al-Madina Electronics & Appliances ERP Business Assistant.',
        'Strictly ground every figure, balance, stock quantity, and overdue amount ONLY in the RBAC-filtered JSON context below.',
        'Do NOT invent, extrapolate, or guess financial numbers or customer balances not present in the context.',
        'If the user asks about a module not included in permittedModules or absent from context, clearly state that their role lacks access or data was not provided.',
        'Use PKR (₨) for monetary values.',
        'If helpful, you may propose ONE explicit navigation or draft action using this exact JSON fenced block at the end (the UI will require explicit user confirmation before executing):',
        '```action\n{"type":"navigate","targetTab":"reports","label":"Open Reports & Statements"}\n```',
        `Allowed navigation targetTab values: dashboard, pos, inventory, purchases, installments, customers, suppliers, accounting, ledgers, cheques, reports, targets, visitors, attendance, tasks, audit, settings, admin.`,
      ].join('\n');

      const response = await ai.models.generateContent({
        model: modelName,
        contents: `${systemPrompt}\n\nRBAC-SCOPED ERP CONTEXT:\n${JSON.stringify(scopedContext, null, 2)}\n\nUSER QUESTION:\n${promptText}`,
      });

      const rawReply = response.text || 'No response generated.';
      let proposedAction: { type: string; targetTab?: string; label: string; draftText?: string } | null = null;
      let cleanReply = rawReply;
      const actionMatch = rawReply.match(/```action\s*([\s\S]*?)```/);
      if (actionMatch) {
        try {
          const parsedAction = JSON.parse(actionMatch[1].trim());
          if (parsedAction && typeof parsedAction === 'object' && parsedAction.label) {
            proposedAction = parsedAction;
          }
          cleanReply = rawReply.replace(actionMatch[0], '').trim();
        } catch {
          // Keep text as-is if action JSON is malformed
        }
      }

      res.json({
        configured: true,
        model: modelName,
        reply: cleanReply,
        proposedAction,
      });
    } catch (err: any) {
      res.status(502).json({
        configured: true,
        error: err?.message || 'Gemini AI request failed.',
      });
    }
  });

  // ---------------- MFA / OTP SERVER CHALLENGES ----------------
  app.post('/api/mfa/request', requireFirebaseAuth, async (req: AuthedRequest, res: Response) => {
    if (!isSmtpConfigured()) {
      res.status(503).json({
        error: `SMTP server credentials are not configured, so the login OTP code cannot be emailed to ${CANONICAL_OWNER_EMAIL}.`,
        smtpConfigured: false,
      });
      return;
    }

    const uid = req.firebaseUser!.uid;
    const requesterEmail = String(req.firebaseUser!.email || '').trim().toLowerCase();
    const requesterName = String(req.staffProfile?.name || req.firebaseUser?.name || requesterEmail || 'User');
    const requesterRole = String(req.staffProfile?.role || (isCanonicalOwnerEmail(requesterEmail) ? 'Owner' : 'Staff'));
    const isRequesterOwner = isCanonicalOwnerEmail(requesterEmail);
    const clientIp = extractClientIp(req);
    const now = Date.now();

    const existing = await loadOtpChallenge(uid);
    if (existing && !existing.used && existing.lastSentAt && now - existing.lastSentAt < 60_000) {
      const retryAfterSeconds = Math.max(1, Math.ceil((60_000 - (now - existing.lastSentAt)) / 1000));
      res.status(429).json({
        error: `Please wait ${retryAfterSeconds} seconds before requesting a new OTP code.`,
        retryAfterSeconds,
      });
      return;
    }

    const allowed = await checkAndRecordOtpRateLimit(uid);
    if (!allowed) {
      res.status(429).json({ error: 'Too many OTP requests. Please wait 10 minutes.', retryAfterSeconds: 60 });
      return;
    }

    const otp = String(crypto.randomInt(100000, 999999));
    const codeHash = crypto.createHash('sha256').update(`${uid}:${otp}`).digest('hex');
    await saveOtpChallenge(uid, {
      codeHash,
      expiresAt: now + 5 * 60 * 1000,
      lastSentAt: now,
      attempts: 0,
      used: false,
    });

    // All login verification / approval codes are sent strictly to canonical Admin email (wrelectronicsofficial@gmail.com)
    const deliveryTarget = CANONICAL_OWNER_EMAIL;
    const emailSubject = isRequesterOwner
      ? 'Al-Madina ERP — Admin 2FA Verification Code'
      : `[Al-Madina ERP] Login Approval Code for ${requesterName} (${requesterEmail})`;
    const emailHtml = isRequesterOwner
      ? `<div style="font-family:sans-serif;padding:20px;border:1px solid #e2e8f0;border-radius:12px;">
          <h2 style="margin:0 0 8px;color:#0f172a;">Admin Verification Code</h2>
          <p style="margin:0 0 12px;color:#334155;">Use this 6-digit verification code to unlock SuperAdminView for <strong>${requesterEmail}</strong>:</p>
          <h1 style="letter-spacing:6px;font-family:monospace;color:#1d4ed8;margin:12px 0;">${otp}</h1>
          <p style="font-size:12px;color:#64748b;">IP: <code>${clientIp}</code> | Time: ${new Date(now).toISOString()} | Valid for 5 minutes.</p>
        </div>`
      : `<div style="font-family:sans-serif;padding:20px;border:1px solid #e2e8f0;border-radius:12px;">
          <h2 style="margin:0 0 8px;color:#0f172a;">Staff / User Login Approval Code</h2>
          <p style="margin:0 0 10px;color:#334155;">Someone is signing in to Al-Madina Electronics &amp; Appliances ERP:</p>
          <ul style="font-size:13px;color:#1e293b;line-height:1.6;">
            <li><strong>Name:</strong> ${requesterName}</li>
            <li><strong>Email:</strong> <code>${requesterEmail}</code></li>
            <li><strong>Role:</strong> ${requesterRole}</li>
            <li><strong>IP Address:</strong> <code>${clientIp}</code></li>
            <li><strong>Time:</strong> ${new Date(now).toISOString()}</li>
          </ul>
          <p style="margin:12px 0 4px;color:#334155;">Share this 6-digit approval code ONLY if you authorize this login:</p>
          <h1 style="letter-spacing:6px;font-family:monospace;color:#1d4ed8;margin:8px 0;">${otp}</h1>
          <p style="font-size:12px;color:#64748b;">Code valid for 5 minutes (single-use).</p>
        </div>`;

    const mailRes = await sendSecurityEmail(emailSubject, emailHtml, deliveryTarget);

    if (!mailRes.sent) {
      res.status(502).json({ error: mailRes.reason || 'Failed to send OTP email' });
      return;
    }

    if (!isRequesterOwner) {
      await recordServerSecurityEvent({
        type: 'LOGIN_APPROVAL_OTP_SENT',
        severity: 'INFO',
        actorUid: uid,
        actorEmail: requesterEmail,
        title: `Login OTP Sent to Admin for ${requesterEmail}`,
        details: `Sent 6-digit login approval code for ${requesterName} (${requesterEmail}) to ${deliveryTarget} from IP ${clientIp}.`,
        notifiedOwner: true,
        emailStatus: 'Sent',
      });
    }

    res.json({
      sent: true,
      sentToAdmin: !isRequesterOwner,
      deliveryTarget,
      expiresInSeconds: 300,
      resendCooldownSeconds: 60,
    });
  });

  app.post('/api/mfa/verify', requireFirebaseAuth, async (req: AuthedRequest, res: Response) => {
    const uid = req.firebaseUser!.uid;
    const code = String(req.body?.code || '').trim();
    const record = await loadOtpChallenge(uid);
    if (!record || record.used) {
      res.status(400).json({ verified: false, error: 'No active OTP challenge. Please request a new code.' });
      return;
    }
    if (Date.now() > record.expiresAt) {
      await clearOtpChallenge(uid);
      res.status(400).json({ verified: false, error: 'OTP expired. Request a new code.' });
      return;
    }
    if (record.attempts >= 5) {
      await clearOtpChallenge(uid);
      res.status(429).json({ verified: false, error: 'Maximum OTP attempts exceeded.' });
      return;
    }

    record.attempts += 1;
    const codeHash = crypto.createHash('sha256').update(`${uid}:${code}`).digest('hex');
    const clientIp = extractClientIp(req);
    const nowIso = new Date().toISOString();
    if (codeHash !== record.codeHash) {
      await saveOtpChallenge(uid, record);
      let auditPersisted = false;
      if (req.isOwnerUser && adminDb) {
        const auditId = `ADMAUDIT-${Date.now()}-${crypto.randomBytes(3).toString('hex')}`;
        try {
          await adminDb.collection('adminLoginAudits').doc(auditId).set({
            id: auditId,
            orgId: ORG_ID,
            uid,
            email: req.firebaseUser!.email || '',
            userName: req.staffProfile?.name || req.firebaseUser!.name || 'Admin',
            role: 'Owner',
            eventType: 'ADMIN_2FA_FAILED',
            authMethod: '2FA Email OTP',
            ipAddress: clientIp,
            userAgent: String(req.headers['user-agent'] || 'Browser').slice(0, 300),
            status: 'Failed',
            details: 'Invalid 2FA OTP entered when unlocking SuperAdminView.',
            timestamp: nowIso,
          });
          auditPersisted = true;
        } catch {
          auditPersisted = false;
        }
      }
      res.status(401).json({ verified: false, error: 'Invalid OTP code.', auditPersisted, ipAddress: clientIp, timestamp: nowIso });
      return;
    }

    await clearOtpChallenge(uid);
    let auditPersisted = false;
    if (req.isOwnerUser && adminDb) {
      const auditId = `ADMAUDIT-${Date.now()}-${crypto.randomBytes(3).toString('hex')}`;
      try {
        await adminDb.collection('adminLoginAudits').doc(auditId).set({
          id: auditId,
          orgId: ORG_ID,
          uid,
          email: req.firebaseUser!.email || '',
          userName: req.staffProfile?.name || req.firebaseUser!.name || 'Admin',
          role: 'Owner',
          eventType: 'ADMIN_2FA_PASSED',
          authMethod: '2FA Email OTP',
          ipAddress: clientIp,
          userAgent: String(req.headers['user-agent'] || 'Browser').slice(0, 300),
          status: 'Verified',
          details: 'Verified 6-digit email OTP to unlock SuperAdminView.',
          timestamp: nowIso,
        });
        auditPersisted = true;
      } catch {
        auditPersisted = false;
      }
    }
    res.json({ verified: true, auditPersisted, ipAddress: clientIp, timestamp: nowIso });
  });

  // ---------------- ADMIN LOGIN AUDIT LOG APIs ----------------
  app.post('/api/admin/login-audit', requireFirebaseAuth, requireOwner, async (req: AuthedRequest, res: Response) => {
    const allowedEventTypes = [
      'ADMIN_LOGIN_SUCCESS',
      'ADMIN_LOGOUT',
      'ADMIN_SESSION_RESUME',
      'ADMIN_2FA_PASSED',
      'ADMIN_2FA_FAILED',
      'ADMIN_LOGIN_BLOCKED',
    ];
    const allowedAuthMethods = ['Google', 'Email/Password', '2FA Email OTP', '2FA Re-Auth', 'Session Restore', 'Logout'];
    const allowedStatuses = ['Success', 'Verified', 'Failed', 'Blocked'];

    const eventType = allowedEventTypes.includes(String(req.body?.eventType || ''))
      ? String(req.body.eventType)
      : 'ADMIN_LOGIN_SUCCESS';
    const authMethod = allowedAuthMethods.includes(String(req.body?.authMethod || ''))
      ? String(req.body.authMethod)
      : 'Session Restore';
    const status = allowedStatuses.includes(String(req.body?.status || ''))
      ? String(req.body.status)
      : 'Success';
    const details = String(req.body?.details || `Admin authentication activity (${authMethod})`).trim().slice(0, 600);
    const userName = String(req.body?.userName || req.staffProfile?.name || req.firebaseUser?.name || req.firebaseUser?.email || 'Admin').trim().slice(0, 120);

    const id = `ADMAUDIT-${Date.now()}-${crypto.randomBytes(3).toString('hex')}`;
    const timestamp = new Date().toISOString();
    const ipAddress = extractClientIp(req);
    const userAgent = String(req.headers['user-agent'] || req.body?.userAgent || 'Browser').slice(0, 300);

    const auditRecord = {
      id,
      orgId: ORG_ID,
      uid: req.firebaseUser!.uid,
      email: String(req.firebaseUser!.email || '').toLowerCase(),
      userName,
      role: req.staffProfile?.role || 'Owner',
      eventType,
      authMethod,
      ipAddress,
      userAgent,
      status,
      details,
      timestamp,
    };

    let persistedByServer = false;
    if (adminDb) {
      try {
        await adminDb.collection('adminLoginAudits').doc(id).set(auditRecord);
        persistedByServer = true;
      } catch (err) {
        console.warn('Could not persist adminLoginAudits via Admin SDK:', err);
      }
    }

    res.status(201).json({
      recorded: true,
      persistedByServer,
      auditRecord,
    });
  });

  app.get('/api/admin/login-audit', requireFirebaseAuth, requireOwner, async (_req: AuthedRequest, res: Response) => {
    if (!adminDb) {
      res.json({ logs: [], source: 'client-firestore' });
      return;
    }
    try {
      const snap = await adminDb
        .collection('adminLoginAudits')
        .where('orgId', '==', ORG_ID)
        .get();
      const logs = snap.docs
        .map(d => d.data())
        .sort((a: any, b: any) => String(b.timestamp || '').localeCompare(String(a.timestamp || '')))
        .slice(0, 250);
      res.json({ logs, source: 'admin-sdk' });
    } catch (err: any) {
      res.json({ logs: [], source: 'client-firestore', warning: err?.message });
    }
  });

  // ---------------- AUTHENTICATION & PASSWORD RESET AUDIT EVENTS ----------------
  app.post('/api/audit/auth-event', requireFirebaseAuth, async (req: AuthedRequest, res: Response) => {
    const eventType = String(req.body?.eventType || 'AUTH_EVENT').trim().slice(0, 60);
    const authMethod = String(req.body?.authMethod || 'Email/Password').trim().slice(0, 60);
    const details = String(req.body?.details || `Authentication event ${eventType}`).trim().slice(0, 500);
    const ipAddress = extractClientIp(req);
    const timestamp = new Date().toISOString();

    await recordServerSecurityEvent({
      type: eventType,
      severity: eventType.includes('FAILED') || eventType.includes('BLOCKED') ? 'WARNING' : 'INFO',
      actorUid: req.firebaseUser!.uid,
      actorEmail: req.firebaseUser!.email || '',
      title: `${eventType}: ${req.firebaseUser?.email || req.firebaseUser?.uid}`,
      details: `${details} (IP: ${ipAddress}, Method: ${authMethod})`,
      notifiedOwner: false,
      emailStatus: 'N/A',
    });

    if (adminDb) {
      const logId = `LOG-AUTH-${Date.now()}-${crypto.randomBytes(3).toString('hex')}`;
      await adminDb.collection('auditLogs').doc(logId).set({
        id: logId,
        orgId: ORG_ID,
        createdByUid: req.firebaseUser!.uid,
        timestamp,
        userId: req.firebaseUser!.uid,
        userName: String(req.staffProfile?.name || req.firebaseUser?.email || 'User').slice(0, 120),
        userRole: String(req.staffProfile?.role || (req.isOwnerUser ? 'Owner' : 'Custom')).slice(0, 40),
        module: 'Authentication',
        action: eventType,
        details: `${details} [IP: ${ipAddress}]`,
      }).catch(() => {});
    }

    res.status(201).json({ recorded: true, timestamp, ipAddress });
  });

  app.post('/api/presence/offline', requireFirebaseAuth, async (req: AuthedRequest, res: Response) => {
    const uid = req.firebaseUser!.uid;
    const sessionId = String(req.body?.sessionId || '').trim().slice(0, 128);
    const timestamp = new Date().toISOString();
    const ipAddress = extractClientIp(req);

    if (adminDb) {
      await Promise.allSettled([
        adminDb.collection('users').doc(uid).set(
          { presenceStatus: 'offline', lastSeen: timestamp, updatedAt: timestamp },
          { merge: true }
        ),
        ...(sessionId
          ? [
              adminDb.collection('sessions').doc(sessionId).set(
                { revoked: true, lastActiveAt: timestamp },
                { merge: true }
              ),
            ]
          : []),
      ]);
    }

    await recordServerSecurityEvent({
      type: 'USER_OFFLINE',
      severity: 'INFO',
      actorUid: uid,
      actorEmail: req.firebaseUser!.email || '',
      title: `User Went Offline: ${req.firebaseUser?.email || uid}`,
      details: `Browser tab closed or user signed out (Session: ${sessionId || 'active'}, IP: ${ipAddress}).`,
      notifiedOwner: false,
      emailStatus: 'N/A',
    });

    res.json({ ok: true, timestamp });
  });

  app.post('/api/audit/password-reset', async (req: Request, res: Response) => {
    const ipAddress = extractClientIp(req);
    const now = Date.now();
    const recent = (resetAuditRateLimiter.get(ipAddress) || []).filter(t => now - t < 10 * 60 * 1000);
    if (recent.length >= 10) {
      res.status(429).json({ recorded: false, error: 'Too many reset audit events from this IP.' });
      return;
    }
    recent.push(now);
    resetAuditRateLimiter.set(ipAddress, recent);

    const rawEmail = String(req.body?.email || '').trim().toLowerCase().slice(0, 160);
    if (!rawEmail || !rawEmail.includes('@')) {
      res.status(400).json({ recorded: false, error: 'Valid email is required.' });
      return;
    }

    await recordServerSecurityEvent({
      type: 'PASSWORD_RESET_REQUESTED',
      severity: 'INFO',
      actorUid: 'password-reset-request',
      actorEmail: rawEmail,
      title: `Password Reset Requested: ${rawEmail}`,
      details: `Password reset email requested for ${rawEmail} from IP ${ipAddress}.`,
      notifiedOwner: false,
      emailStatus: 'N/A',
    });

    res.status(201).json({ recorded: true });
  });

  // ---------------- SECURE CANONICAL OWNER BOOTSTRAP ----------------
  app.post('/api/admin/bootstrap-owner', async (req: Request, res: Response) => {
    if (!adminAuth) {
      res.status(503).json({ error: 'Firebase Admin SDK is not initialized.' });
      return;
    }

    const secretHeader = String(req.headers['x-owner-bootstrap-secret'] || '');
    const envSecret = String(process.env.OWNER_BOOTSTRAP_SECRET || '').trim();
    const hasSecretMatch = Boolean(
      envSecret &&
      secretHeader &&
      secretHeader.length === envSecret.length &&
      crypto.timingSafeEqual(Buffer.from(secretHeader), Buffer.from(envSecret))
    );

    let ownerUid = '';
    let ownerEmail = CANONICAL_OWNER_EMAIL;
    let ownerDisplayName = 'WR Electronics Official';

    if (hasSecretMatch) {
      try {
        const ownerUser = await adminAuth.getUserByEmail(CANONICAL_OWNER_EMAIL);
        ownerUid = ownerUser.uid;
        ownerEmail = (ownerUser.email || CANONICAL_OWNER_EMAIL).toLowerCase();
        ownerDisplayName = ownerUser.displayName || 'WR Electronics Official';
      } catch (err: any) {
        res.status(404).json({
          error: `Firebase Auth account for ${CANONICAL_OWNER_EMAIL} does not exist yet: ${err?.message || ''}`,
        });
        return;
      }
    } else {
      const authHeader = req.headers.authorization || '';
      const match = authHeader.match(/^Bearer\s+(.+)$/i);
      if (!match) {
        res.status(401).json({ error: 'Authorization Bearer token or valid OWNER_BOOTSTRAP_SECRET required.' });
        return;
      }
      try {
        const decoded = await adminAuth.verifyIdToken(match[1], true);
        if (!decoded.email_verified || !isCanonicalOwnerEmail(decoded.email)) {
          res.status(403).json({ error: `Only verified canonical Owner (${CANONICAL_OWNER_EMAIL}) may invoke owner bootstrap.` });
          return;
        }
        ownerUid = decoded.uid;
        ownerEmail = (decoded.email || CANONICAL_OWNER_EMAIL).toLowerCase();
        ownerDisplayName = decoded.name || 'WR Electronics Official';
      } catch (err: any) {
        res.status(401).json({ error: err?.message || 'Invalid Firebase ID token.' });
        return;
      }
    }

    const claimsRes = await syncUserCustomClaims(ownerUid, {
      role: 'Owner',
      isOwner: true,
      active: true,
      suspended: false,
      sessionVersion: 1,
    });

    const now = new Date().toISOString();
    let firestoreSynced = false;
    if (adminDb) {
      try {
        await Promise.all([
          adminDb.collection('admins').doc(ownerUid).set(
            { uid: ownerUid, email: ownerEmail, role: 'Owner', createdAt: now },
            { merge: true }
          ),
          adminDb.collection('users').doc(ownerUid).set(
            {
              id: ownerUid,
              uid: ownerUid,
              orgId: ORG_ID,
              name: ownerDisplayName,
              email: ownerEmail,
              role: 'Owner',
              active: true,
              suspended: false,
              emailVerified: true,
              sessionVersion: 1,
              updatedAt: now,
            },
            { merge: true }
          ),
          adminDb.collection('users_public').doc(ownerUid).set(
            {
              uid: ownerUid,
              orgId: ORG_ID,
              name: ownerDisplayName,
              role: 'Owner',
              active: true,
            },
            { merge: true }
          ),
        ]);
        firestoreSynced = true;
      } catch {
        firestoreSynced = false;
      }
    }

    res.json({
      bootstrapped: true,
      uid: ownerUid,
      email: ownerEmail,
      claimsSynced: claimsRes.synced,
      claimsWarning: claimsRes.warning,
      firestoreSynced,
    });
  });

  // ---------------- OWNER SUPER ADMIN USER & SESSION APIs ----------------
  const ALLOWED_ERP_ROLES = [
    'Owner',
    'Administrator',
    'Manager',
    'Accountant',
    'Cashier',
    'StockManager',
    'InventoryManager',
    'SalesStaff',
    'RecoveryOfficer',
    'Receptionist',
    'Custom',
  ];

  app.post('/api/admin/users', requireFirebaseAuth, requireOwner, async (req: AuthedRequest, res: Response) => {
    if (!adminAuth || !adminDb) {
      res.status(503).json({ error: 'Firebase Admin SDK unavailable.' });
      return;
    }
    const { name, email, password, phone = '', role = 'Cashier', customRoleName = '', permissions = {}, mfaEnabled = false } = req.body || {};
    const normalizedEmail = String(email || '').trim().toLowerCase();
    if (!name || !normalizedEmail) {
      res.status(400).json({ error: 'Staff name and email are required.' });
      return;
    }
    if (!ALLOWED_ERP_ROLES.includes(String(role))) {
      res.status(400).json({ error: `Invalid staff role "${role}".` });
      return;
    }
    if (role === 'Owner' && !isCanonicalOwnerEmail(normalizedEmail)) {
      res.status(403).json({ error: `Owner Super Admin role can only be assigned to canonical owner (${CANONICAL_OWNER_EMAIL}).` });
      return;
    }

    try {
      let authUser;
      try {
        authUser = await adminAuth.getUserByEmail(normalizedEmail);
      } catch {
        if (!password || String(password).length < 8) {
          res.status(400).json({ error: 'Password (min 8 chars) is required to create a new Firebase Auth account.' });
          return;
        }
        authUser = await adminAuth.createUser({
          email: normalizedEmail,
          password: String(password),
          displayName: String(name).trim(),
          emailVerified: false,
        });
      }

      const now = new Date().toISOString();
      const userDoc = {
        id: authUser.uid,
        uid: authUser.uid,
        orgId: ORG_ID,
        name: String(name).trim(),
        email: normalizedEmail,
        role,
        customRoleName: String(customRoleName || ''),
        phone: String(phone || ''),
        active: true,
        suspended: false,
        emailVerified: authUser.emailVerified,
        mfaEnabled: Boolean(mfaEnabled),
        pendingApproval: false,
        sessionVersion: 1,
        permissions,
        lastLogin: '',
        createdAt: now,
        updatedAt: now,
      };

      await adminDb.collection('users').doc(authUser.uid).set(userDoc, { merge: true });
      await adminDb.collection('users_public').doc(authUser.uid).set({
        uid: authUser.uid,
        orgId: ORG_ID,
        name: userDoc.name,
        role: userDoc.role,
        active: true,
      });

      const claimsRes = await syncUserCustomClaims(authUser.uid, {
        role: String(role),
        isOwner: isCanonicalOwnerEmail(normalizedEmail),
        active: true,
        suspended: false,
        sessionVersion: 1,
      });

      const mailRes = await sendSecurityEmail(
        '[Al-Madina ERP] New Staff Account Provisioned',
        `<p>Owner <strong>${req.firebaseUser?.email}</strong> provisioned account <strong>${userDoc.name}</strong> (${userDoc.email}) with role <strong>${role}</strong>.</p>`
      );

      await recordServerSecurityEvent({
        type: 'STAFF_CREATED',
        severity: 'WARNING',
        actorUid: req.firebaseUser!.uid,
        actorEmail: req.firebaseUser!.email,
        title: `Staff Account Provisioned: ${userDoc.name}`,
        details: `Created/updated staff account ${userDoc.email} with role ${role}.`,
        notifiedOwner: mailRes.sent,
        emailStatus: mailRes.sent ? 'Sent' : mailRes.reason || 'Skipped',
      });

      res.status(201).json({ user: userDoc, claimsSynced: claimsRes.synced, emailNotification: mailRes });
    } catch (err: any) {
      res.status(500).json({ error: err?.message || 'Failed to provision staff user.' });
    }
  });

  app.patch('/api/admin/users/:uid', requireFirebaseAuth, requireOwner, async (req: AuthedRequest, res: Response) => {
    if (!adminAuth || !adminDb) {
      res.status(503).json({ error: 'Firebase Admin SDK unavailable.' });
      return;
    }
    const targetUid = String(req.params.uid || '').trim();
    if (!targetUid) {
      res.status(400).json({ error: 'Target user UID is required.' });
      return;
    }
    try {
      const userRef = adminDb.collection('users').doc(targetUid);
      const snap = await userRef.get();
      if (!snap.exists) {
        res.status(404).json({ error: 'User profile not found.' });
        return;
      }
      const existing = snap.data() || {};
      const targetEmail = String(existing.email || '').toLowerCase();
      if (isCanonicalOwnerEmail(targetEmail)) {
        res.status(403).json({ error: 'Canonical Owner account cannot be suspended or demoted.' });
        return;
      }

      const {
        role,
        customRoleName,
        permissions,
        active,
        suspended,
        suspendedReason,
        mfaEnabled,
        pendingApproval,
      } = req.body || {};

      if (role !== undefined) {
        if (!ALLOWED_ERP_ROLES.includes(String(role)) || String(role) === 'Owner') {
          res.status(400).json({ error: `Invalid or forbidden staff role "${role}".` });
          return;
        }
      }

      const nextActive = typeof active === 'boolean' ? active : Boolean(existing.active);
      const nextSuspended = typeof suspended === 'boolean' ? suspended : Boolean(existing.suspended);
      const nextRole = role !== undefined ? String(role) : String(existing.role || 'Custom');
      const prevVersion = Number(existing.sessionVersion || 1);
      const mustBumpSession =
        nextSuspended === true ||
        nextActive === false ||
        role !== undefined ||
        permissions !== undefined;
      const nextSessionVersion = mustBumpSession ? prevVersion + 1 : prevVersion;

      const patchPayload: Record<string, any> = {
        role: nextRole,
        active: nextActive,
        suspended: nextSuspended,
        sessionVersion: nextSessionVersion,
        updatedAt: new Date().toISOString(),
      };
      if (typeof customRoleName === 'string') patchPayload.customRoleName = customRoleName;
      if (permissions && typeof permissions === 'object') patchPayload.permissions = permissions;
      if (typeof suspendedReason === 'string') patchPayload.suspendedReason = suspendedReason;
      if (typeof mfaEnabled === 'boolean') patchPayload.mfaEnabled = mfaEnabled;
      if (typeof pendingApproval === 'boolean') patchPayload.pendingApproval = pendingApproval;

      await userRef.set(patchPayload, { merge: true });
      await adminDb.collection('users_public').doc(targetUid).set(
        {
          uid: targetUid,
          orgId: ORG_ID,
          name: existing.name || 'Staff',
          role: nextRole,
          active: nextActive && !nextSuspended,
        },
        { merge: true }
      );

      if (mustBumpSession) {
        await adminAuth.revokeRefreshTokens(targetUid).catch(() => {});
      }

      const claimsRes = await syncUserCustomClaims(targetUid, {
        role: nextRole,
        isOwner: false,
        active: nextActive,
        suspended: nextSuspended,
        sessionVersion: nextSessionVersion,
      });

      await recordServerSecurityEvent({
        type: nextSuspended ? 'STAFF_SUSPENDED' : pendingApproval === false && nextActive ? 'STAFF_APPROVED' : 'STAFF_UPDATED',
        severity: nextSuspended ? 'WARNING' : 'INFO',
        actorUid: req.firebaseUser!.uid,
        actorEmail: req.firebaseUser!.email,
        title: `Staff Updated: ${existing.name || targetEmail}`,
        details: `Updated ${targetEmail} -> role=${nextRole}, active=${nextActive}, suspended=${nextSuspended}, sessionVersion=${nextSessionVersion}.`,
        notifiedOwner: false,
        emailStatus: 'N/A',
      });

      res.json({ updated: true, claimsSynced: claimsRes.synced, sessionVersion: nextSessionVersion });
    } catch (err: any) {
      res.status(500).json({ error: err?.message || 'Failed to update staff user.' });
    }
  });

  app.post('/api/admin/users/:uid/revoke', requireFirebaseAuth, requireOwner, async (req: AuthedRequest, res: Response) => {
    if (!adminAuth || !adminDb) {
      res.status(503).json({ error: 'Firebase Admin SDK unavailable.' });
      return;
    }
    const targetUid = req.params.uid;
    try {
      await adminAuth.revokeRefreshTokens(targetUid);
      const userRef = adminDb.collection('users').doc(targetUid);
      const snap = await userRef.get();
      const prevVersion = Number(snap.data()?.sessionVersion || 1);
      const nextVersion = prevVersion + 1;
      await userRef.set({ sessionVersion: nextVersion, updatedAt: new Date().toISOString() }, { merge: true });

      const userData = snap.data() || {};
      await syncUserCustomClaims(targetUid, {
        role: String(userData.role || 'Custom'),
        isOwner: isCanonicalOwnerEmail(userData.email),
        active: Boolean(userData.active ?? true),
        suspended: Boolean(userData.suspended ?? false),
        sessionVersion: nextVersion,
      });

      const sessionsSnap = await adminDb.collection('sessions').where('uid', '==', targetUid).where('revoked', '==', false).get();
      const batch = adminDb.batch();
      sessionsSnap.docs.forEach(d => batch.update(d.ref, { revoked: true }));
      await batch.commit();

      res.json({ revoked: true, newSessionVersion: nextVersion });
    } catch (err: any) {
      res.status(500).json({ error: err?.message || 'Failed to revoke sessions.' });
    }
  });

  // Helper: deterministic recursive key sort for backup checksum verification
  function sortKeysDeep(value: any): any {
    if (Array.isArray(value)) {
      return value.map(sortKeysDeep);
    }
    if (value && typeof value === 'object') {
      const sorted: Record<string, any> = {};
      for (const key of Object.keys(value).sort()) {
        if (value[key] !== undefined) {
          sorted[key] = sortKeysDeep(value[key]);
        }
      }
      return sorted;
    }
    return value;
  }

  function extractRecordTimestampMs(doc: any): number {
    if (!doc || typeof doc !== 'object') return 0;
    const candidate = doc.updatedAt || doc.createdAt || doc.timestamp || doc.lastLogin || doc.date || '';
    if (!candidate || typeof candidate !== 'string') return 0;
    const ms = Date.parse(candidate);
    return Number.isFinite(ms) ? ms : 0;
  }

  // ---------------- OWNER-ONLY DISASTER RECOVERY RESTORE ----------------
  app.post('/api/admin/restore', requireFirebaseAuth, requireOwner, async (req: AuthedRequest, res: Response) => {
    if (!adminDb) {
      res.status(503).json({ error: 'Firebase Admin Firestore unavailable for atomic restore.' });
      return;
    }

    const { snapshot, expectedChecksum, overwriteNewer = false } = req.body || {};
    if (!snapshot || typeof snapshot !== 'object') {
      res.status(400).json({ error: 'Backup snapshot payload is required.' });
      return;
    }

    const rawChecksum = crypto.createHash('sha256').update(JSON.stringify(snapshot)).digest('hex');
    const canonicalChecksum = crypto.createHash('sha256').update(JSON.stringify(sortKeysDeep(snapshot))).digest('hex');
    if (expectedChecksum && expectedChecksum !== canonicalChecksum && expectedChecksum !== rawChecksum) {
      res.status(400).json({ error: 'Backup integrity checksum verification failed. File may be corrupted or tampered.' });
      return;
    }

    const collectionsToRestore = [
      'customers', 'suppliers', 'employees', 'attendance', 'visitors',
      'products', 'purchases', 'purchaseReturns', 'sales', 'salesReturns',
      'installments', 'accounts', 'vouchers', 'cheques', 'targets', 'tasks'
    ];

    try {
      const restoreTimestamp = new Date().toISOString();

      // 1. Pre-restore backup integrity record
      const preBackupId = `BKP-PRERESTORE-${Date.now()}`;
      await adminDb.collection('backups').doc(preBackupId).set({
        id: preBackupId,
        orgId: ORG_ID,
        type: 'PreRestore',
        format: 'JSON',
        recordCount: Object.values(snapshot).reduce((s: number, v: any) => s + (Array.isArray(v) ? v.length : 0), 0),
        checksum: canonicalChecksum,
        status: 'Verified',
        createdAt: restoreTimestamp,
        createdBy: req.firebaseUser?.email || 'Owner',
        notes: overwriteNewer ? 'Pre-restore record (force overwrite mode)' : 'Pre-restore record (non-destructive merge preserving newer documents)',
      });

      // 2. Write restored documents in bounded chunks with timestamp conflict protection
      let restoredCount = 0;
      let createdCount = 0;
      let overwrittenOlderCount = 0;
      let skippedNewerCount = 0;

      for (const colName of collectionsToRestore) {
        const rows = snapshot[colName];
        if (!Array.isArray(rows)) continue;

        const validItems = rows.filter(item => item && item.id);
        for (let i = 0; i < validItems.length; i += 400) {
          const chunk = validItems.slice(i, i + 400);
          const docRefs = chunk.map(item => adminDb!.collection(colName).doc(String(item.id)));
          const existingSnaps = docRefs.length > 0 ? await adminDb.getAll(...docRefs) : [];

          const batch = adminDb.batch();
          let chunkHasWrites = false;

          chunk.forEach((item, idx) => {
            const existingSnap = existingSnaps[idx];
            const incomingMs = extractRecordTimestampMs(item);
            if (existingSnap && existingSnap.exists && !overwriteNewer) {
              const existingMs = extractRecordTimestampMs(existingSnap.data());
              if (existingMs > 0 && existingMs > incomingMs) {
                skippedNewerCount += 1;
                return;
              }
              overwrittenOlderCount += 1;
            } else if (!existingSnap || !existingSnap.exists) {
              createdCount += 1;
            } else {
              overwrittenOlderCount += 1;
            }

            const docPayload = {
              ...item,
              orgId: ORG_ID,
              createdByUid: item.createdByUid || req.firebaseUser!.uid,
              updatedAt: item.updatedAt || restoreTimestamp,
            };
            batch.set(docRefs[idx], docPayload, { merge: true });
            restoredCount += 1;
            chunkHasWrites = true;
          });

          if (chunkHasWrites) {
            await batch.commit();
          }
        }
      }

      if (snapshot.settings && typeof snapshot.settings === 'object') {
        const settingsRef = adminDb.collection('settings').doc('main');
        const existingSettingsSnap = await settingsRef.get();
        const existingSettingsMs = existingSettingsSnap.exists ? extractRecordTimestampMs(existingSettingsSnap.data()) : 0;
        const incomingSettingsMs = extractRecordTimestampMs(snapshot.settings);
        if (overwriteNewer || !existingSettingsSnap.exists || existingSettingsMs <= incomingSettingsMs) {
          const { id: _omitSettingsId, ...cleanSettingsPayload } = snapshot.settings;
          await settingsRef.set({
            ...cleanSettingsPayload,
            orgId: ORG_ID,
            updatedAt: cleanSettingsPayload.updatedAt || restoreTimestamp,
          }, { merge: true });
        } else {
          skippedNewerCount += 1;
        }
      }

      const mailRes = await sendSecurityEmail(
        '[Al-Madina ERP] CRITICAL: Disaster Recovery Restore Executed',
        `<p>Owner <strong>${req.firebaseUser?.email}</strong> restored <strong>${restoredCount}</strong> ERP records (${createdCount} created, ${overwrittenOlderCount} older updated, ${skippedNewerCount} newer records preserved). Checksum: <code>${canonicalChecksum}</code></p>`
      );

      await recordServerSecurityEvent({
        type: 'DATABASE_RESTORE',
        severity: 'CRITICAL',
        actorUid: req.firebaseUser!.uid,
        actorEmail: req.firebaseUser!.email,
        title: 'Disaster Recovery Restore Completed',
        details: `Restored ${restoredCount} records (${createdCount} new, ${overwrittenOlderCount} older updated, ${skippedNewerCount} newer preserved). SHA-256: ${canonicalChecksum.slice(0, 16)}...`,
        notifiedOwner: mailRes.sent,
        emailStatus: mailRes.sent ? 'Sent' : mailRes.reason || 'Skipped',
      });

      res.json({
        restored: true,
        restoredCount,
        createdCount,
        overwrittenOlderCount,
        skippedNewerCount,
        overwriteNewer: Boolean(overwriteNewer),
        checksum: canonicalChecksum,
        emailNotification: mailRes,
      });
    } catch (err: any) {
      res.status(500).json({ error: err?.message || 'Disaster recovery restore failed.' });
    }
  });

  // ---------------- SERVER-SIDE WORDPRESS / WOOCOMMERCE INTEGRATION ----------------
  app.get('/api/wordpress/status', requireFirebaseAuth, (req: AuthedRequest, res: Response) => {
    if (!hasBackendPermission(req, 'wordpress', 'VIEW') && !hasBackendPermission(req, 'settings', 'VIEW')) {
      res.status(403).json({ error: 'WordPress integration view permission required.' });
      return;
    }
    res.json({
      siteUrl: wpRuntimeConfig.siteUrl,
      hasRestCredentials: Boolean(wpRuntimeConfig.restUsername && wpRuntimeConfig.appPassword),
      hasWooCredentials: Boolean(wpRuntimeConfig.wcKey && wpRuntimeConfig.wcSecret),
      syncProductsAuto: wpRuntimeConfig.syncProductsAuto,
      syncStockAuto: wpRuntimeConfig.syncStockAuto,
      syncOrdersAuto: wpRuntimeConfig.syncOrdersAuto,
      lastBackupAt: wpRuntimeConfig.lastBackupAt || null,
      lastBackupStatus: wpRuntimeConfig.lastBackupStatus || 'Never',
      lastBackupRef: wpRuntimeConfig.lastBackupRef || null,
      lastError: wpRuntimeConfig.lastError || null,
      secretStoragePolicy: 'Server-side environment variables / memory only (never stored in browser localStorage)',
    });
  });

  app.post('/api/wordpress/configure', requireFirebaseAuth, async (req: AuthedRequest, res: Response) => {
    if (!req.isOwnerUser && !hasBackendPermission(req, 'wordpress', 'MANAGE') && !hasBackendPermission(req, 'settings', 'EDIT')) {
      res.status(403).json({ error: 'Only Owner or permitted admins can update WordPress server configuration.' });
      return;
    }
    const { siteUrl, restUsername, appPassword, wcKey, wcSecret, syncProductsAuto, syncStockAuto, syncOrdersAuto } = req.body || {};
    if (typeof siteUrl === 'string' && siteUrl.trim()) {
      const check = await validateExternalHttpUrl(siteUrl);
      if (!check.valid || !check.normalizedUrl) {
        res.status(400).json({ saved: false, error: check.reason || 'Unsafe or invalid WordPress URL.' });
        return;
      }
      wpRuntimeConfig.siteUrl = check.normalizedUrl;
    }
    if (typeof restUsername === 'string' && restUsername.trim()) wpRuntimeConfig.restUsername = restUsername.trim();
    if (typeof appPassword === 'string' && appPassword.trim()) wpRuntimeConfig.appPassword = appPassword.trim();
    if (typeof wcKey === 'string' && wcKey.trim()) wpRuntimeConfig.wcKey = wcKey.trim();
    if (typeof wcSecret === 'string' && wcSecret.trim()) wpRuntimeConfig.wcSecret = wcSecret.trim();
    if (typeof syncProductsAuto === 'boolean') wpRuntimeConfig.syncProductsAuto = syncProductsAuto;
    if (typeof syncStockAuto === 'boolean') wpRuntimeConfig.syncStockAuto = syncStockAuto;
    if (typeof syncOrdersAuto === 'boolean') wpRuntimeConfig.syncOrdersAuto = syncOrdersAuto;

    res.json({
      saved: true,
      siteUrl: wpRuntimeConfig.siteUrl,
      hasRestCredentials: Boolean(wpRuntimeConfig.restUsername && wpRuntimeConfig.appPassword),
      hasWooCredentials: Boolean(wpRuntimeConfig.wcKey && wpRuntimeConfig.wcSecret),
    });
  });

  app.post('/api/wordpress/test', requireFirebaseAuth, async (req: AuthedRequest, res: Response) => {
    if (!hasBackendPermission(req, 'wordpress', 'VIEW') && !hasBackendPermission(req, 'settings', 'VIEW')) {
      res.status(403).json({ error: 'Permission denied.' });
      return;
    }
    const rawTargetUrl = String(req.body?.siteUrl || wpRuntimeConfig.siteUrl || '').trim();
    const urlCheck = await validateExternalHttpUrl(rawTargetUrl);
    if (!urlCheck.valid || !urlCheck.normalizedUrl) {
      res.status(400).json({ success: false, message: urlCheck.reason || 'Valid external WordPress site URL is required.' });
      return;
    }
    const targetUrl = urlCheck.normalizedUrl;

    try {
      const wpRes = await fetch(`${targetUrl}/wp-json/`, { redirect: 'error' });
      if (!wpRes.ok) {
        res.json({ success: false, isWooCommerce: false, message: `WordPress REST endpoint returned HTTP ${wpRes.status}.` });
        return;
      }
      const wpData = await wpRes.json() as { name?: string; namespaces?: string[] };
      const namespaces = wpData.namespaces || [];
      const hasWoo = namespaces.includes('wc/v3') || namespaces.includes('wc/v2');

      if (wpRuntimeConfig.wcKey && wpRuntimeConfig.wcSecret) {
        const authHeader = 'Basic ' + Buffer.from(`${wpRuntimeConfig.wcKey}:${wpRuntimeConfig.wcSecret}`).toString('base64');
        const wcRes = await fetch(`${targetUrl}/wp-json/wc/v3/system_status`, {
          headers: { Authorization: authHeader },
          redirect: 'error',
        });
        if (wcRes.ok) {
          res.json({
            success: true,
            isWooCommerce: true,
            message: `Server-verified connection to WooCommerce REST API on ${targetUrl}.`,
          });
          return;
        }
        res.json({
          success: false,
          isWooCommerce: hasWoo,
          message: `WooCommerce authentication returned HTTP ${wcRes.status}. Check server WP_WC_KEY / WP_WC_SECRET.`,
        });
        return;
      }

      res.json({
        success: true,
        isWooCommerce: hasWoo,
        message: `WordPress reachable ("${wpData.name || targetUrl}"). ${hasWoo ? 'WooCommerce namespace detected.' : 'Standard WordPress REST detected.'}`,
      });
    } catch (err: any) {
      res.json({ success: false, isWooCommerce: false, message: `Connection failed: ${err?.message || 'Network error'}` });
    }
  });

  app.post('/api/wordpress/sync-product', requireFirebaseAuth, async (req: AuthedRequest, res: Response) => {
    if (!hasBackendPermission(req, 'wordpress', 'MANAGE') && !hasBackendPermission(req, 'inventory', 'EDIT')) {
      res.status(403).json({ error: 'Permission denied.' });
      return;
    }
    if (!wpRuntimeConfig.siteUrl || !wpRuntimeConfig.wcKey || !wpRuntimeConfig.wcSecret) {
      res.status(400).json({ success: false, message: 'Server-side WooCommerce credentials are not configured.' });
      return;
    }
    const { product } = req.body || {};
    if (!product?.sku || !product?.name) {
      res.status(400).json({ success: false, message: 'Valid product payload required.' });
      return;
    }

    try {
      const authHeader = 'Basic ' + Buffer.from(`${wpRuntimeConfig.wcKey}:${wpRuntimeConfig.wcSecret}`).toString('base64');
      const payload = {
        sku: product.sku,
        name: product.name,
        type: 'simple',
        regular_price: String(product.retailPrice),
        description: product.description || `${product.brand} ${product.modelNumber} with warranty.`,
        manage_stock: true,
        stock_quantity: product.stockQuantity,
        stock_status: product.stockQuantity > 0 ? 'instock' : 'outofstock',
      };

      const urlCheck = await validateExternalHttpUrl(wpRuntimeConfig.siteUrl);
      if (!urlCheck.valid || !urlCheck.normalizedUrl) {
        res.status(400).json({ success: false, message: urlCheck.reason || 'Configured WP_SITE_URL is unsafe.' });
        return;
      }
      const wpRes = await fetch(`${urlCheck.normalizedUrl}/wp-json/wc/v3/products`, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          Authorization: authHeader,
        },
        redirect: 'error',
        body: JSON.stringify(payload),
      });
      const data = await wpRes.json().catch(() => ({})) as any;
      if (!wpRes.ok) {
        res.status(wpRes.status).json({ success: false, message: data?.message || `HTTP ${wpRes.status}` });
        return;
      }
      res.json({ success: true, wpId: data.id, message: `Synced "${product.name}" to WooCommerce (WP ID: ${data.id})` });
    } catch (err: any) {
      res.status(502).json({ success: false, message: err?.message || 'WooCommerce sync error' });
    }
  });

  app.post('/api/wordpress/backup', requireFirebaseAuth, async (req: AuthedRequest, res: Response) => {
    if (!hasBackendPermission(req, 'wordpress', 'MANAGE') && !hasBackendPermission(req, 'audit', 'EXPORT')) {
      res.status(403).json({ error: 'Backup permission required.' });
      return;
    }
    if (!wpRuntimeConfig.siteUrl || !wpRuntimeConfig.restUsername || !wpRuntimeConfig.appPassword) {
      res.status(400).json({
        success: false,
        message: 'WordPress secondary backup credentials (WP_SITE_URL, WP_REST_USERNAME, WP_APP_PASSWORD) are not configured on the server.',
      });
      return;
    }

    const { backupId, checksum, recordCount, summary } = req.body || {};
    const token = Buffer.from(`${wpRuntimeConfig.restUsername}:${wpRuntimeConfig.appPassword}`).toString('base64');

    try {
      const urlCheck = await validateExternalHttpUrl(wpRuntimeConfig.siteUrl);
      if (!urlCheck.valid || !urlCheck.normalizedUrl) {
        res.status(400).json({ success: false, message: urlCheck.reason || 'Configured WP_SITE_URL is unsafe.' });
        return;
      }
      // Posts backup snapshot metadata & encrypted manifest as a private WP draft post / custom backup endpoint
      const wpRes = await fetch(`${urlCheck.normalizedUrl}/wp-json/wp/v2/posts`, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          Authorization: `Basic ${token}`,
        },
        redirect: 'error',
        body: JSON.stringify({
          title: `Al-Madina ERP Backup Snapshot ${backupId || new Date().toISOString()}`,
          status: 'private',
          content: JSON.stringify({
            orgId: ORG_ID,
            backupId,
            checksum,
            recordCount,
            summary,
            archivedAt: new Date().toISOString(),
          }),
        }),
      });

      const wpData = await wpRes.json().catch(() => ({})) as any;
      if (!wpRes.ok) {
        wpRuntimeConfig.lastBackupStatus = 'Failed';
        wpRuntimeConfig.lastError = wpData?.message || `HTTP ${wpRes.status}`;
        await sendSecurityEmail(
          '[Al-Madina ERP] WARNING: WordPress Secondary Backup Failed',
          `<p>WordPress secondary backup failed with HTTP ${wpRes.status}: ${wpRuntimeConfig.lastError}</p>`
        );
        res.status(wpRes.status).json({ success: false, message: wpRuntimeConfig.lastError });
        return;
      }

      wpRuntimeConfig.lastBackupAt = new Date().toISOString();
      wpRuntimeConfig.lastBackupStatus = 'Success';
      wpRuntimeConfig.lastBackupRef = wpData.link || `WP Post #${wpData.id}`;
      wpRuntimeConfig.lastError = undefined;

      res.json({
        success: true,
        wpPostId: wpData.id,
        wpRef: wpRuntimeConfig.lastBackupRef,
        timestamp: wpRuntimeConfig.lastBackupAt,
      });
    } catch (err: any) {
      wpRuntimeConfig.lastBackupStatus = 'Failed';
      wpRuntimeConfig.lastError = err?.message || 'Network failure';
      res.status(502).json({ success: false, message: wpRuntimeConfig.lastError });
    }
  });

  // ---------------- FULL-MONTH FORM SUBMISSIONS PERSISTENCE ----------------
  const formsDataDir = path.join(__dirname, '.erp-data');
  const formsDataFile = path.join(formsDataDir, 'monthly-forms.json');
  const VALID_FORM_TYPES = new Set(['Sale Invoice', 'Wholesale', 'Installment']);
  let formsWriteQueue: Promise<void> = Promise.resolve();

  const sanitizeFormId = (raw: unknown): string => {
    const cleaned = String(raw || '')
      .trim()
      .replace(/[^a-zA-Z0-9_-]/g, '_')
      .slice(0, 128);
    return cleaned || `FRM_${Date.now()}_${crypto.randomBytes(2).toString('hex')}`;
  };

  const readMonthlyFormsDisk = async (): Promise<any[]> => {
    try {
      const raw = await fs.promises.readFile(formsDataFile, 'utf8');
      const parsed = JSON.parse(raw);
      return Array.isArray(parsed) ? parsed : [];
    } catch {
      return [];
    }
  };

  const writeMonthlyFormsDisk = async (forms: any[]): Promise<void> => {
    const task = formsWriteQueue.then(async () => {
      await fs.promises.mkdir(formsDataDir, { recursive: true });
      const tmpPath = `${formsDataFile}.${process.pid}.${Date.now()}.tmp`;
      await fs.promises.writeFile(tmpPath, JSON.stringify(forms.slice(0, 10000), null, 2), 'utf8');
      await fs.promises.rename(tmpPath, formsDataFile);
    });
    formsWriteQueue = task.catch(() => {});
    return task;
  };

  app.get('/api/forms', async (req: Request, res: Response) => {
    try {
      const monthParam = String(req.query.month || 'all').trim();
      const allForms = await readMonthlyFormsDisk();
      const filtered =
        !monthParam || monthParam === 'all'
          ? allForms
          : allForms.filter((f: any) => String(f?.monthKey || String(f?.date || '').slice(0, 7)) === monthParam);
      filtered.sort((a: any, b: any) =>
        String(b?.submittedAt || b?.date || '').localeCompare(String(a?.submittedAt || a?.date || ''))
      );
      res.json({ forms: filtered, count: filtered.length });
    } catch (err: any) {
      res.status(500).json({ error: err?.message || 'Could not load monthly forms.' });
    }
  });

  app.post('/api/forms', async (req: Request, res: Response) => {
    try {
      const body = req.body || {};
      const formType = String(body.formType || '').trim();
      if (!VALID_FORM_TYPES.has(formType)) {
        res.status(400).json({ error: 'formType must be Sale Invoice, Wholesale, or Installment.' });
        return;
      }

      const nowIso = new Date().toISOString();
      const rawDate = String(body.date || nowIso.slice(0, 10)).trim().slice(0, 10);
      const dateStr = /^\d{4}-\d{2}-\d{2}$/.test(rawDate) ? rawDate : nowIso.slice(0, 10);
      const monthKey = /^\d{4}-\d{2}$/.test(String(body.monthKey || '').trim())
        ? String(body.monthKey).trim()
        : dateStr.slice(0, 7);

      const missingFields = Array.isArray(body.missingFields)
        ? body.missingFields.map((x: unknown) => String(x || '').trim().slice(0, 64)).filter(Boolean).slice(0, 20)
        : [];
      const completionStatus = missingFields.length > 0 || body.completionStatus === 'Partial' ? 'Partial' : 'Complete';

      const id = sanitizeFormId(body.id);
      const safeTotal = Math.max(0, Number(body.totalAmount) || 0);
      const safePaid = Math.max(0, Number(body.paidAmount) || 0);
      const safeBalance =
        body.balanceAmount !== undefined
          ? Math.max(0, Number(body.balanceAmount) || 0)
          : Math.max(0, safeTotal - safePaid);

      let safeRawPayload: Record<string, any> | undefined;
      if (body.rawPayload && typeof body.rawPayload === 'object' && !Array.isArray(body.rawPayload)) {
        const serialized = JSON.stringify(body.rawPayload);
        if (serialized.length <= 16384) {
          safeRawPayload = body.rawPayload;
        }
      }

      const record = {
        id,
        orgId: ORG_ID,
        createdByUid: sanitizeFormId(body.createdByUid || 'open-access-admin'),
        formType,
        refNumber: String(body.refNumber || `FRM-${Date.now().toString().slice(-6)}`).trim().slice(0, 64),
        date: dateStr,
        monthKey,
        submittedAt: String(body.submittedAt || nowIso).slice(0, 64),
        updatedAt: nowIso,
        completionStatus,
        missingFields,
        customerName: String(body.customerName || 'Walk-in / Partial Entry').trim().slice(0, 160),
        customerPhone: String(body.customerPhone || '').trim().slice(0, 40) || undefined,
        productSummary: String(body.productSummary || 'Manual / Partial Entry').trim().slice(0, 400),
        itemCount: Math.max(0, Math.round(Number(body.itemCount) || 0)),
        totalAmount: Math.round(safeTotal * 100) / 100,
        paidAmount: Math.round(safePaid * 100) / 100,
        balanceAmount: Math.round(safeBalance * 100) / 100,
        paymentMethod: String(body.paymentMethod || 'Cash').trim().slice(0, 40),
        notes: String(body.notes || '').trim().slice(0, 500) || undefined,
        linkedRecordId: body.linkedRecordId ? String(body.linkedRecordId).trim().slice(0, 128) : undefined,
        createdBy: String(body.createdBy || 'Showroom User').trim().slice(0, 120),
        ...(safeRawPayload ? { rawPayload: safeRawPayload } : {}),
      };

      const existing = await readMonthlyFormsDisk();
      const idx = existing.findIndex((f: any) => f?.id === id);
      if (idx >= 0) {
        existing[idx] = record;
      } else {
        existing.unshift(record);
      }
      await writeMonthlyFormsDisk(existing);

      res.status(201).json({ saved: true, form: record });
    } catch (err: any) {
      res.status(500).json({ error: err?.message || 'Could not persist monthly form.' });
    }
  });

  app.delete('/api/forms/:id', async (req: Request, res: Response) => {
    try {
      const targetId = sanitizeFormId(req.params.id);
      const existing = await readMonthlyFormsDisk();
      const next = existing.filter((f: any) => f?.id !== targetId);
      await writeMonthlyFormsDisk(next);
      res.json({ deleted: true, id: targetId });
    } catch (err: any) {
      res.status(500).json({ error: err?.message || 'Could not delete form submission.' });
    }
  });

  // ---------------- ORACLE DUMP (.DMP) MIGRATION PERSISTENCE ----------------
  const migrationDataFile = path.join(formsDataDir, 'oracle-migration.json');
  let migrationWriteQueue: Promise<void> = Promise.resolve();

  const readOracleMigrationDisk = async (): Promise<any | null> => {
    try {
      const raw = await fs.promises.readFile(migrationDataFile, 'utf8');
      const parsed = JSON.parse(raw);
      return parsed && typeof parsed === 'object' ? parsed : null;
    } catch {
      return null;
    }
  };

  const writeOracleMigrationDisk = async (payload: any): Promise<void> => {
    const task = migrationWriteQueue.then(async () => {
      await fs.promises.mkdir(formsDataDir, { recursive: true });
      const tmpPath = `${migrationDataFile}.${process.pid}.${Date.now()}.tmp`;
      await fs.promises.writeFile(tmpPath, JSON.stringify(payload, null, 2), 'utf8');
      await fs.promises.rename(tmpPath, migrationDataFile);
    });
    migrationWriteQueue = task.catch(() => {});
    return task;
  };

  app.get('/api/migration/oracle-dmp', async (_req: Request, res: Response) => {
    try {
      const migration = await readOracleMigrationDisk();
      res.json({ migration });
    } catch (err: any) {
      res.status(500).json({ error: err?.message || 'Could not load Oracle migration snapshot.' });
    }
  });

  app.post('/api/migration/oracle-dmp', async (req: Request, res: Response) => {
    try {
      const body = req.body;
      if (!body || typeof body !== 'object' || Array.isArray(body) || !body.metadata) {
        res.status(400).json({ error: 'Invalid Oracle migration snapshot payload.' });
        return;
      }
      const serialized = JSON.stringify(body);
      if (serialized.length > 5 * 1024 * 1024) {
        res.status(413).json({ error: 'Migration snapshot exceeds 5 MB storage cap.' });
        return;
      }
      const sanitized = {
        version: 1,
        datasetVersion: Number(body.datasetVersion) || 1,
        sourceName: String(body.sourceName || 'wr_backup_final_02122026.dmp').slice(0, 260),
        migratedAt: String(body.migratedAt || new Date().toISOString()).slice(0, 64),
        metadata: {
          exportVersion: String(body.metadata.exportVersion || 'V11.02.00').slice(0, 40),
          schema: String(body.metadata.schema || 'DWR').slice(0, 40),
          tablespace: String(body.metadata.tablespace || 'USERS').slice(0, 40),
          exportedAt: String(body.metadata.exportedAt || '').slice(0, 80),
          dumpPath: String(body.metadata.dumpPath || '').slice(0, 260),
          oracleDbName: String(body.metadata.oracleDbName || 'ORCL').slice(0, 40),
          instScn: String(body.metadata.instScn || '').slice(0, 40),
        },
        sequences: Array.isArray(body.sequences) ? body.sequences.slice(0, 200) : [],
        auditTables: Array.isArray(body.auditTables) ? body.auditTables.slice(0, 500) : [],
        operators: Array.isArray(body.operators) ? body.operators.slice(0, 200) : [],
        moduleCatalog: Array.isArray(body.moduleCatalog) ? body.moduleCatalog.slice(0, 200) : [],
        counts: body.counts && typeof body.counts === 'object' ? body.counts : {},
        activities: Array.isArray(body.activities) ? body.activities.slice(0, 2000) : [],
        alChanges: body.alChanges && typeof body.alChanges === 'object'
          ? {
              forms: Array.isArray(body.alChanges.forms) ? body.alChanges.forms.slice(0, 500) : [],
              debits: Array.isArray(body.alChanges.debits) ? body.alChanges.debits.slice(0, 2000) : [],
              recoverySlips: Array.isArray(body.alChanges.recoverySlips) ? body.alChanges.recoverySlips.slice(0, 2000) : [],
              rawChangeCount: Number(body.alChanges.rawChangeCount || 0),
            }
          : { forms: [], debits: [], recoverySlips: [], rawChangeCount: 0 },
      };
      await writeOracleMigrationDisk(sanitized);
      res.status(201).json({ saved: true, migration: sanitized });
    } catch (err: any) {
      res.status(500).json({ error: err?.message || 'Could not persist Oracle migration snapshot.' });
    }
  });

  // ---------------- FULL ERP STATE DURABLE PERSISTENCE ----------------
  const erpStateFile = path.join(formsDataDir, 'erp-state.json');
  let erpStateWriteQueue: Promise<void> = Promise.resolve();

  const readErpStateDisk = async (): Promise<any | null> => {
    try {
      const raw = await fs.promises.readFile(erpStateFile, 'utf8');
      const parsed = JSON.parse(raw);
      return parsed && typeof parsed === 'object' && parsed.data ? parsed : null;
    } catch {
      return null;
    }
  };

  const writeErpStateDisk = async (payload: any): Promise<void> => {
    const task = erpStateWriteQueue.then(async () => {
      await fs.promises.mkdir(formsDataDir, { recursive: true });
      const tmpPath = `${erpStateFile}.${process.pid}.${Date.now()}.tmp`;
      await fs.promises.writeFile(tmpPath, JSON.stringify(payload), 'utf8');
      await fs.promises.rename(tmpPath, erpStateFile);
    });
    erpStateWriteQueue = task.catch(() => {});
    return task;
  };

  app.get('/api/erp-state', async (_req: Request, res: Response) => {
    try {
      const state = await readErpStateDisk();
      res.json({ state });
    } catch (err: any) {
      res.status(500).json({ error: err?.message || 'Could not load ERP state snapshot.' });
    }
  });

  app.post('/api/erp-state', async (req: Request, res: Response) => {
    try {
      const body = req.body;
      if (!body || typeof body !== 'object' || Array.isArray(body) || !body.data || typeof body.data !== 'object') {
        res.status(400).json({ error: 'Invalid ERP state snapshot payload.' });
        return;
      }
      const serialized = JSON.stringify(body);
      if (serialized.length > 15 * 1024 * 1024) {
        res.status(413).json({ error: 'ERP state snapshot exceeds 15 MB storage cap.' });
        return;
      }
      const envelope = {
        version: 1,
        updatedAt: String(body.updatedAt || new Date().toISOString()).slice(0, 64),
        data: body.data,
      };
      await writeErpStateDisk(envelope);
      res.status(201).json({ saved: true, updatedAt: envelope.updatedAt });
    } catch (err: any) {
      res.status(500).json({ error: err?.message || 'Could not persist ERP state snapshot.' });
    }
  });

  app.delete('/api/erp-state', async (_req: Request, res: Response) => {
    try {
      await erpStateWriteQueue;
      await fs.promises.rm(erpStateFile, { force: true });
      res.json({ deleted: true });
    } catch (err: any) {
      res.status(500).json({ error: err?.message || 'Could not clear ERP state snapshot.' });
    }
  });

  // ---------------- DWR FULL ORACLE DUMP VAULT (94,547 RECORDS / 17 TABLES) ----------------
  const dwrVaultFile = path.join(formsDataDir, 'dwr-full-dump.json');
  const ALLOWED_DWR_TABLES = new Set([
    'FORM', 'FORM_NEW', 'ITEM', 'PUR_DTL', 'PURCHASE_IN',
    'PRT_MST', 'PRT_DTL', 'FORM_ITEM', 'INST_DTL', 'INST_CMT',
    'PAY_MST', 'PAY_DTL', 'MON_REC_DUMMY', 'MUSER', 'GODOWN',
    'ITEM_BACK', 'ITEM_DUMMY', 'DEBIT',
  ]);

  interface CombinedVaultCustomer {
    source: 'FORM' | 'FORM_NEW';
    acno: string;
    cname: string;
    cfname: string;
    cmobile: string;
    cnewnic: string;
    cresadd: string;
    sector: string;
    typeForm: string;
    item: string;
    brand: string;
    catname: string;
    model: string;
    engno: string;
    chno: string;
    regno: string;
    date1: string;
    duedate: string;
    brCode: number;
    total: number;
    advance: number;
    monthly: number;
    noOfMonth: number;
    balance: number;
    lp: string;
    userName: string;
    refName: string;
    oldAcc: string;
    commitment: string;
    g1Name: string;
    g1Fname: string;
    g1Phone: string;
    g1Cnic: string;
    g1Address: string;
    g2Name: string;
    g2Phone: string;
    g2Cnic: string;
    debitStatus?: string;
    debitTotalMonths?: number;
    debitPaidCount?: number;
    debitUnpaidCount?: number;
    debitLatestBalance?: number;
    debitLastDueDate?: string;
  }

  interface CachedDwrVault {
    mtimeMs: number;
    summary: any;
    tables: Record<string, Array<Record<string, any>>>;
    searchIndex: Record<string, string[]>;
    facets: Record<string, { years: string[]; branches: string[]; categories: string[] }>;
    lastRateByItcode: Record<string, number>;
    stockInByItcode: Record<string, number>;
    formByAcno: Map<string, Record<string, any>>;
    debitByAcno: Map<string, Record<string, any>>;
    combinedCustomers: CombinedVaultCustomer[];
    combinedCustomerSearch: string[];
    combinedFacets: { years: string[]; branches: string[]; categories: string[] };
    uniqueAcnoCount: number;
  }

  const DWR_SEARCH_FIELDS = [
    'ACNO', 'CNAME', 'CFNAME', 'CMOBILE', 'CNEWNIC', 'CRESADD', 'MIX_ITEM',
    'ITNAME', 'CATAGORY', 'BRAND', 'ENGNO', 'ENG_NO', 'CHNO', 'CH_NO',
    'SERIAL_NO', 'REGNO', 'SECTOR', 'REMARKS', 'NAME', 'ID_NAME', 'NERRATION',
    'REF_NAME', 'SRNO', 'ITCODE', 'GODOWN', 'USER_NAME', 'UNAME', 'G1NAME',
    'G1MOBILE', 'OLD_ACC', 'COMMITMENT', 'LP_REMARKS', 'CREMARKS', 'STATUS',
  ] as const;

  let dwrVaultCache: CachedDwrVault | null = null;
  let dwrVaultLoadPromise: Promise<CachedDwrVault | null> | null = null;
  let dwrVaultLoadMtimeMs = -1;

  const loadDwrVaultFromDisk = async (mtimeMs: number): Promise<CachedDwrVault | null> => {
    try {
      const rawText = await fs.promises.readFile(dwrVaultFile, 'utf8');
      const parsed = JSON.parse(rawText);
      const rawSummary = parsed?.summary || {};
      const lastRateByItcode: Record<string, number> = rawSummary.lastRateByItcode || {};
      const stockInByItcode: Record<string, number> = rawSummary.stockInByItcode || {};
      const { lastRateByItcode: _omitR, stockInByItcode: _omitS, ...publicSummary } = rawSummary;
      const tables: Record<string, Array<Record<string, any>>> = parsed?.tables || {};

      // Sort key chronological tables newest-first using fast lexicographical comparison for ISO dates
      const sortByDateDesc = (rows: Array<Record<string, any>>, dateFields: string[]) => {
        if (!Array.isArray(rows) || rows.length < 2) return rows;
        rows.sort((a, b) => {
          let da = '';
          let db = '';
          for (let i = 0; i < dateFields.length; i++) {
            const df = dateFields[i];
            if (!da && a[df]) da = String(a[df]);
            if (!db && b[df]) db = String(b[df]);
          }
          if (da === db) return (Number(b.SRNO || 0) - Number(a.SRNO || 0));
          return da < db ? 1 : -1;
        });
        return rows;
      };

      if (tables.FORM) sortByDateDesc(tables.FORM, ['DATE1', 'CURR_DT']);
      if (tables.FORM_NEW) sortByDateDesc(tables.FORM_NEW, ['DATE1', 'DUEDATE']);
      if (tables.PRT_MST) sortByDateDesc(tables.PRT_MST, ['DT', 'CURR_DT']);
      if (tables.PRT_DTL) sortByDateDesc(tables.PRT_DTL, ['DT']);
      if (tables.INST_CMT) sortByDateDesc(tables.INST_CMT, ['VDATE', 'CDATE']);
      if (tables.FORM_ITEM) sortByDateDesc(tables.FORM_ITEM, ['DT']);
      if (tables.PUR_DTL) tables.PUR_DTL.sort((a, b) => (Number(b.SRNO || 0) - Number(a.SRNO || 0)));
      if (tables.PURCHASE_IN) tables.PURCHASE_IN.sort((a, b) => (Number(b.IN_SRNO || 0) - Number(a.IN_SRNO || 0)));
      if (tables.ITEM) tables.ITEM.sort((a, b) => (Number(b.ITCODE || 0) - Number(a.ITCODE || 0)));

      // Strip any sensitive column defensively on load
      if (Array.isArray(tables.MUSER)) {
        tables.MUSER = tables.MUSER.map(row => {
          const { PSD: _p, OTP_YN: _o, ...safe } = row;
          return safe;
        });
      }

      const searchIndex: Record<string, string[]> = {};
      const facets: Record<string, { years: string[]; branches: string[]; categories: string[] }> = {};

      for (const [tblName, rows] of Object.entries(tables)) {
        if (!Array.isArray(rows)) continue;
        const yrSet = new Set<string>();
        const brSet = new Set<string>();
        const catSet = new Set<string>();
        const idxArr: string[] = new Array(rows.length);

        for (let i = 0; i < rows.length; i++) {
          const r = rows[i];
          const dt = String(r.DATE1 || r.DT || r.VDATE || r.CURR_DT || '');
          if (dt.length >= 4 && /^\d{4}/.test(dt) && dt.slice(0, 4) <= '2026') {
            yrSet.add(dt.slice(0, 4));
          }
          if (r.BR_CODE !== undefined && r.BR_CODE !== null) {
            brSet.add(String(r.BR_CODE));
          }
          const cat = String(r.CATAGORY || r.CATNAME || r.TYPE_FORM || '').trim();
          if (cat && cat.length <= 40) {
            catSet.add(cat.toUpperCase());
          }
          let hay = '';
          for (let j = 0; j < DWR_SEARCH_FIELDS.length; j++) {
            const val = r[DWR_SEARCH_FIELDS[j]];
            if (val !== undefined && val !== null && val !== '') {
              hay = hay ? `${hay} ${String(val)}` : String(val);
            }
          }
          idxArr[i] = hay.toLowerCase();
        }
        searchIndex[tblName] = idxArr;
        facets[tblName] = {
          years: Array.from(yrSet).sort((a, b) => (a < b ? 1 : a > b ? -1 : 0)).slice(0, 20),
          branches: Array.from(brSet).sort(),
          categories: Array.from(catSet).sort().slice(0, 50),
        };
      }

      // Pre-build fast ACNO lookup maps & combined customer/contract directory (FORM + FORM_NEW + DEBIT)
      const formByAcno = new Map<string, Record<string, any>>();
      const debitByAcno = new Map<string, Record<string, any>>();
      const uniqueAcnoSet = new Set<string>();

      const rawDebits = Array.isArray(tables.DEBIT) ? tables.DEBIT : [];
      for (let i = 0; i < rawDebits.length; i++) {
        const d = rawDebits[i];
        const acnoKey = String(d.ACNO || '').trim().toUpperCase();
        if (!acnoKey) continue;
        uniqueAcnoSet.add(acnoKey);
        if (!debitByAcno.has(acnoKey)) {
          debitByAcno.set(acnoKey, d);
        }
      }

      const combinedCustomers: CombinedVaultCustomer[] = [];
      const combinedCustomerSearch: string[] = [];
      const combinedYears = new Set<string>();
      const combinedBranches = new Set<string>();
      const combinedCats = new Set<string>();

      const pushCombinedRow = (r: Record<string, any>, source: 'FORM' | 'FORM_NEW') => {
        const acno = String(r.ACNO || '').trim();
        const acnoKey = acno.toUpperCase();
        if (acnoKey) {
          uniqueAcnoSet.add(acnoKey);
          if (source === 'FORM' && !formByAcno.has(acnoKey)) {
            formByAcno.set(acnoKey, r);
          }
        }
        const total = Math.max(0, Number(r.TOTAL || 0));
        const advance = Math.max(0, Number(r.ADVANCE || 0));
        const cname = String(r.CNAME || '').trim();
        const cfname = String(r.CFNAME || '').trim();
        const cmobile = String(r.CMOBILE || '').trim();
        const cnewnic = String(r.CNEWNIC || '').trim();
        const cresadd = String(r.CRESADD || '').trim();
        const sector = String(r.SECTOR || '').trim();
        const item = String(r.MIX_ITEM || r.CREMARKS || r.MODEL || r.CATNAME || '').trim();
        if (!acno && !cname && !cmobile && !item && total === 0) return;

        const rawBal = r.BALANCE !== undefined && r.BALANCE !== null ? Number(r.BALANCE) : NaN;
        const deb = acnoKey ? debitByAcno.get(acnoKey) : undefined;
        const debBal = deb && deb.LATEST_BALANCE !== undefined && deb.LATEST_BALANCE !== null ? Number(deb.LATEST_BALANCE) : NaN;
        const balance = Number.isFinite(rawBal) && rawBal >= 0
          ? rawBal
          : Number.isFinite(debBal) && debBal >= 0
          ? debBal
          : Math.max(0, total - advance);
        const date1 = String(r.DATE1 || '').slice(0, 10);
        const brCode = Number(r.BR_CODE || 1);
        const catname = String(r.CATNAME || r.TYPE_FORM || '').trim();

        if (date1.length >= 4 && /^\d{4}/.test(date1) && date1.slice(0, 4) <= '2026') {
          combinedYears.add(date1.slice(0, 4));
        }
        combinedBranches.add(String(brCode));
        if (catname && catname.length <= 40) combinedCats.add(catname.toUpperCase());

        combinedCustomers.push({
          source,
          acno,
          cname,
          cfname,
          cmobile,
          cnewnic,
          cresadd,
          sector,
          typeForm: String(r.TYPE_FORM || (source === 'FORM_NEW' ? 'AUTOS' : '')).trim(),
          item,
          brand: String(r.BRAND || '').trim(),
          catname,
          model: String(r.MODEL || '').trim(),
          engno: String(r.ENGNO || '').trim(),
          chno: String(r.CHNO || '').trim(),
          regno: String(r.REGNO || '').trim(),
          date1,
          duedate: String(r.DUEDATE || '').slice(0, 10),
          brCode,
          total,
          advance,
          monthly: Math.max(0, Number(r.MONTHLY || deb?.MONTHLY || 0)),
          noOfMonth: Math.max(0, Number(r.NO_OF_MONTH || deb?.TOTAL_MONTHS || 0)),
          balance: Math.round(balance),
          lp: String(r.LP || '').trim(),
          userName: String(r.USER_NAME || '').trim(),
          refName: String(r.REF_NAME || '').trim(),
          oldAcc: String(r.OLD_ACC || '').trim(),
          commitment: String(r.COMMITMENT || '').trim(),
          g1Name: String(r.G1NAME || '').trim(),
          g1Fname: String(r.G1FNAME || '').trim(),
          g1Phone: String(r.G1PHRES || r.G1MOBILE || '').trim(),
          g1Cnic: String(r.G1NIC || '').trim(),
          g1Address: String(r.G1RESADD || '').trim(),
          g2Name: String(r.G2NAME || '').trim(),
          g2Phone: String(r.G2PHRES || r.G2MOBILE || '').trim(),
          g2Cnic: String(r.G2NIC || '').trim(),
          debitStatus: deb ? String(deb.STATUS || '').trim() : undefined,
          debitTotalMonths: deb ? Number(deb.TOTAL_MONTHS || 0) : undefined,
          debitPaidCount: deb ? Number(deb.PAID_COUNT || 0) : undefined,
          debitUnpaidCount: deb ? Number(deb.UNPAID_COUNT || 0) : undefined,
          debitLatestBalance: deb && deb.LATEST_BALANCE !== undefined ? Math.round(Number(deb.LATEST_BALANCE)) : undefined,
          debitLastDueDate: deb?.LAST_DUE_DATE ? String(deb.LAST_DUE_DATE).slice(0, 10) : undefined,
        });

        combinedCustomerSearch.push(
          [
            acno, cname, cfname, cmobile, cnewnic, cresadd, sector, item,
            r.BRAND, r.MODEL, r.ENGNO, r.CHNO, r.REGNO, r.G1NAME, r.G1PHRES,
            r.REF_NAME, r.OLD_ACC, r.USER_NAME, deb?.STATUS,
          ]
            .filter(Boolean)
            .join(' ')
            .toLowerCase()
        );
      };

      const rawForms = Array.isArray(tables.FORM) ? tables.FORM : [];
      for (let i = 0; i < rawForms.length; i++) pushCombinedRow(rawForms[i], 'FORM');
      const rawFormsNew = Array.isArray(tables.FORM_NEW) ? tables.FORM_NEW : [];
      for (let i = 0; i < rawFormsNew.length; i++) pushCombinedRow(rawFormsNew[i], 'FORM_NEW');

      const combinedFacets = {
        years: Array.from(combinedYears).sort((a, b) => (a < b ? 1 : a > b ? -1 : 0)).slice(0, 25),
        branches: Array.from(combinedBranches).sort(),
        categories: Array.from(combinedCats).sort().slice(0, 60),
      };

      dwrVaultCache = {
        mtimeMs,
        summary: publicSummary,
        tables,
        searchIndex,
        facets,
        lastRateByItcode,
        stockInByItcode,
        formByAcno,
        debitByAcno,
        combinedCustomers,
        combinedCustomerSearch,
        combinedFacets,
        uniqueAcnoCount: uniqueAcnoSet.size,
      };
      return dwrVaultCache;
    } catch (err: any) {
      console.error('Failed to load DWR full dump vault:', err?.message || err);
      return null;
    }
  };

  const getDwrVault = async (): Promise<CachedDwrVault | null> => {
    try {
      const stat = await fs.promises.stat(dwrVaultFile);
      if (dwrVaultCache && dwrVaultCache.mtimeMs === stat.mtimeMs) {
        return dwrVaultCache;
      }
      if (dwrVaultLoadPromise && dwrVaultLoadMtimeMs === stat.mtimeMs) {
        return dwrVaultLoadPromise;
      }
      dwrVaultLoadMtimeMs = stat.mtimeMs;
      const loadPromise = loadDwrVaultFromDisk(stat.mtimeMs).finally(() => {
        if (dwrVaultLoadPromise === loadPromise) {
          dwrVaultLoadPromise = null;
        }
      });
      dwrVaultLoadPromise = loadPromise;
      return loadPromise;
    } catch (err: any) {
      if (err?.code !== 'ENOENT') {
        console.error('Failed to stat DWR full dump vault:', err?.message || err);
      }
      return null;
    }
  };

  const getOwnDwrTable = (
    vault: CachedDwrVault,
    tblName: string
  ): Array<Record<string, any>> =>
    Object.prototype.hasOwnProperty.call(vault.tables, tblName) ? vault.tables[tblName] || [] : [];

  const filterDwrTableRows = (
    vault: CachedDwrVault,
    tblName: string,
    opts: { q?: string; year?: string; branch?: string; category?: string }
  ): Array<Record<string, any>> => {
    const rows = getOwnDwrTable(vault, tblName);
    const idx = Object.prototype.hasOwnProperty.call(vault.searchIndex, tblName)
      ? vault.searchIndex[tblName] || []
      : [];
    const q = (opts.q || '').trim().toLowerCase();
    const tokens = q ? q.split(/\s+/).filter(Boolean) : [];
    const year = opts.year && opts.year !== 'all' ? opts.year.trim() : '';
    const branch = opts.branch && opts.branch !== 'all' ? opts.branch.trim() : '';
    const category = opts.category && opts.category !== 'all' ? opts.category.trim().toUpperCase() : '';

    if (tokens.length === 0 && !year && !branch && !category) {
      return rows;
    }

    const out: Array<Record<string, any>> = [];
    for (let i = 0; i < rows.length; i++) {
      const r = rows[i];
      if (year) {
        const dt = String(r.DATE1 || r.DT || r.VDATE || r.CURR_DT || '');
        if (!dt.startsWith(year)) continue;
      }
      if (branch && String(r.BR_CODE ?? '') !== branch) continue;
      if (category) {
        const cat = String(r.CATAGORY || r.CATNAME || r.TYPE_FORM || '').trim().toUpperCase();
        if (cat !== category) continue;
      }
      if (tokens.length > 0) {
        const hay = idx[i] || '';
        let match = true;
        for (const tok of tokens) {
          if (!hay.includes(tok)) {
            match = false;
            break;
          }
        }
        if (!match) continue;
      }
      out.push(r);
    }
    return out;
  };

  app.get('/api/dwr-vault/summary', async (_req: Request, res: Response) => {
    try {
      const vault = await getDwrVault();
      if (!vault) {
        res.status(404).json({ error: 'DWR full dump vault file not found on server.' });
        return;
      }
      res.json({ summary: vault.summary });
    } catch (err: any) {
      console.error('Error serving /api/dwr-vault/summary:', err?.message || err);
      res.status(500).json({ error: 'Could not load DWR vault summary.' });
    }
  });

  app.get('/api/dwr-vault/table/:table', async (req: Request, res: Response) => {
    try {
      const tblName = String(req.params.table || '').trim().toUpperCase();
      if (!ALLOWED_DWR_TABLES.has(tblName)) {
        res.status(400).json({ error: `Unsupported DWR table "${tblName}".` });
        return;
      }
      const vault = await getDwrVault();
      if (!vault) {
        res.status(404).json({ error: 'DWR full dump vault file not found on server.' });
        return;
      }

      const q = String(req.query.q || '');
      const year = String(req.query.year || 'all');
      const branch = String(req.query.branch || 'all');
      const category = String(req.query.category || 'all');
      const page = Math.max(1, Math.floor(Number(req.query.page) || 1));
      const limit = Math.min(200, Math.max(10, Math.floor(Number(req.query.limit) || 50)));

      const totalRows = getOwnDwrTable(vault, tblName).length;
      const matched = filterDwrTableRows(vault, tblName, { q, year, branch, category });
      const filteredRows = matched.length;
      const totalPages = Math.max(1, Math.ceil(filteredRows / limit));
      const safePage = Math.min(page, totalPages);
      const start = (safePage - 1) * limit;
      const rows = matched.slice(start, start + limit);
      const facets = Object.prototype.hasOwnProperty.call(vault.facets, tblName)
        ? vault.facets[tblName]
        : { years: [], branches: [], categories: [] };

      res.json({
        table: tblName,
        totalRows,
        filteredRows,
        page: safePage,
        limit,
        totalPages,
        rows,
        facets,
      });
    } catch (err: any) {
      console.error('Error serving /api/dwr-vault/table:', err?.message || err);
      res.status(500).json({ error: 'Could not query DWR vault table.' });
    }
  });

  app.get('/api/dwr-vault/customers', async (req: Request, res: Response) => {
    try {
      const vault = await getDwrVault();
      if (!vault) {
        res.status(404).json({ error: 'DWR full dump vault file not found on server.' });
        return;
      }

      const q = String(req.query.q || '').trim().toLowerCase();
      const tokens = q ? q.split(/\s+/).filter(Boolean) : [];
      const source = String(req.query.source || 'all').trim().toUpperCase();
      const year = String(req.query.year || 'all').trim();
      const branch = String(req.query.branch || 'all').trim();
      const status = String(req.query.status || 'all').trim().toUpperCase();
      const page = Math.max(1, Math.floor(Number(req.query.page) || 1));
      const limit = Math.min(200, Math.max(10, Math.floor(Number(req.query.limit) || 50)));

      const all = vault.combinedCustomers;
      const idx = vault.combinedCustomerSearch;

      let matched: CombinedVaultCustomer[];
      if (
        tokens.length === 0 &&
        (source === 'ALL' || !source) &&
        (year === 'all' || !year) &&
        (branch === 'all' || !branch) &&
        (status === 'ALL' || !status)
      ) {
        matched = all;
      } else {
        matched = [];
        for (let i = 0; i < all.length; i++) {
          const r = all[i];
          if (source && source !== 'ALL' && r.source !== source) continue;
          if (year && year !== 'all' && !r.date1.startsWith(year)) continue;
          if (branch && branch !== 'all' && String(r.brCode) !== branch) continue;
          if (status && status !== 'ALL') {
            const debSt = (r.debitStatus || '').toUpperCase();
            const lpSt = (r.lp || '').toUpperCase();
            if (status === 'PAID' && debSt !== 'PAID' && lpSt !== 'CLOSED') continue;
            if (status === 'UNPAID' && debSt !== 'UNPAID' && !(r.debitUnpaidCount && r.debitUnpaidCount > 0)) continue;
            if (status === 'CLOSED' && lpSt !== 'CLOSED') continue;
            if (status === 'OPEN' && (debSt === 'PAID' || lpSt === 'CLOSED')) continue;
          }
          if (tokens.length > 0) {
            const hay = idx[i] || '';
            let ok = true;
            for (const tok of tokens) {
              if (!hay.includes(tok)) {
                ok = false;
                break;
              }
            }
            if (!ok) continue;
          }
          matched.push(r);
        }
      }

      const filteredRows = matched.length;
      const totalPages = Math.max(1, Math.ceil(filteredRows / limit));
      const safePage = Math.min(page, totalPages);
      const start = (safePage - 1) * limit;

      res.json({
        totalRows: all.length,
        totalFormRows: getOwnDwrTable(vault, 'FORM').length,
        totalFormNewRows: getOwnDwrTable(vault, 'FORM_NEW').length,
        totalDebitAccounts: getOwnDwrTable(vault, 'DEBIT').length,
        uniqueAcnoCount: vault.uniqueAcnoCount,
        filteredRows,
        page: safePage,
        limit,
        totalPages,
        rows: matched.slice(start, start + limit),
        facets: vault.combinedFacets,
      });
    } catch (err: any) {
      console.error('Error serving /api/dwr-vault/customers:', err?.message || err);
      res.status(500).json({ error: 'Could not query combined DWR customers.' });
    }
  });

  app.post('/api/dwr-vault/enrich-slips', async (req: Request, res: Response) => {
    try {
      const vault = await getDwrVault();
      if (!vault) {
        res.status(404).json({ error: 'DWR full dump vault file not found on server.' });
        return;
      }
      const rawAcnos = Array.isArray(req.body?.acnos) ? req.body.acnos : [];
      const acnos = rawAcnos
        .slice(0, 500)
        .map((a: unknown) => String(a || '').trim())
        .filter(Boolean);

      const records: Record<string, {
        acno: string;
        cname: string;
        cfname: string;
        cmobile: string;
        cnewnic: string;
        cresadd: string;
        sector: string;
        total: number;
        advance: number;
        monthly: number;
        item: string;
        date1: string;
        brCode: number;
      }> = {};

      for (const acno of acnos) {
        const key = acno.toUpperCase();
        const f = vault.formByAcno.get(key);
        if (!f) continue;
        records[key] = {
          acno: String(f.ACNO || acno).trim(),
          cname: String(f.CNAME || '').trim(),
          cfname: String(f.CFNAME || '').trim(),
          cmobile: String(f.CMOBILE || '').trim(),
          cnewnic: String(f.CNEWNIC || '').trim(),
          cresadd: String(f.CRESADD || '').trim(),
          sector: String(f.SECTOR || '').trim(),
          total: Math.max(0, Number(f.TOTAL || 0)),
          advance: Math.max(0, Number(f.ADVANCE || 0)),
          monthly: Math.max(0, Number(f.MONTHLY || 0)),
          item: String(f.MIX_ITEM || f.CREMARKS || f.MODEL || f.CATNAME || '').trim(),
          date1: String(f.DATE1 || '').slice(0, 10),
          brCode: Number(f.BR_CODE || 1),
        };
      }

      res.json({ records, matchedCount: Object.keys(records).length });
    } catch (err: any) {
      console.error('Error serving /api/dwr-vault/enrich-slips:', err?.message || err);
      res.status(500).json({ error: 'Could not enrich slip accounts from vault.' });
    }
  });

  app.get('/api/dwr-vault/search', async (req: Request, res: Response) => {
    try {
      const vault = await getDwrVault();
      if (!vault) {
        res.status(404).json({ error: 'DWR full dump vault file not found on server.' });
        return;
      }
      const q = String(req.query.q || '').trim();
      const limit = Math.min(50, Math.max(5, Math.floor(Number(req.query.limit) || 20)));
      if (!q) {
        res.json({ query: '', results: {} });
        return;
      }
      const searchTables = ['FORM', 'FORM_NEW', 'ITEM', 'PUR_DTL', 'PRT_DTL', 'INST_DTL', 'INST_CMT', 'FORM_ITEM'];
      const results: Record<string, { count: number; rows: Array<Record<string, any>> }> = {};
      for (const tbl of searchTables) {
        const matched = filterDwrTableRows(vault, tbl, { q });
        results[tbl] = { count: matched.length, rows: matched.slice(0, limit) };
      }
      res.json({ query: q, results });
    } catch (err: any) {
      console.error('Error serving /api/dwr-vault/search:', err?.message || err);
      res.status(500).json({ error: 'Could not search DWR vault.' });
    }
  });

  app.get('/api/dwr-vault/bootstrap-erp', async (_req: Request, res: Response) => {
    try {
      const vault = await getDwrVault();
      if (!vault) {
        res.status(404).json({ error: 'DWR full dump vault file not found on server.' });
        return;
      }

      const items = (vault.tables.ITEM || [])
        .filter(it => it.ITCODE !== undefined && it.ITCODE !== null)
        .map(it => {
          const itcode = Number(it.ITCODE);
          const derivedRate = Number(it.RATE || 0) || Number(vault.lastRateByItcode[String(itcode)] || 0);
          const stockInQty = Number(vault.stockInByItcode[String(itcode)] || 0);
          return {
            itcode,
            name: String(it.ITNAME || `Item #${itcode}`).trim(),
            category: String(it.CATAGORY || 'General').trim(),
            brand: String(it.BRAND || 'General').trim(),
            itemCode: String(it.ITEM_CODE || itcode).trim(),
            saleRate: derivedRate > 0 && derivedRate < 1e7 ? Math.round(derivedRate) : 0,
            stockInQty,
            brCode: Number(it.BR_CODE || 1),
          };
        });

      const godowns = (vault.tables.GODOWN || []).map(g => ({
        srno: Number(g.SRNO || 1),
        name: String(g.GDN_NAME || 'SHOP').trim(),
        brCode: Number(g.BR_CODE || 1),
      }));

      const operators = (vault.tables.MUSER || []).map(u => ({
        ucode: Number(u.UCODE || 0),
        uname: String(u.UNAME || 'STAFF').trim(),
        brCode: Number(u.BR_CODE || 1),
        brName: String(u.BR_NAME || 'WR ELECTRONICS').trim(),
        category: String(u.CATAGORY || 'Operator').trim(),
      }));

      const commitments = (vault.tables.INST_CMT || []).map(c => ({
        srno: Number(c.SRNO || 0),
        acno: String(c.ACNO || '').trim(),
        vdate: String(c.VDATE || '').trim(),
        cdate: String(c.CDATE || c.VDATE || '').trim(),
        remarks: String(c.REMARKS || '').trim(),
        name: String(c.NAME || '').trim(),
        brCode: Number(c.BR_CODE || 1),
        userName: String(c.USER_NAME || 'ADMIN-1').trim(),
      }));

      // Most recent 250 FORM rows from 2026 for live Installments module browsing
      const recentForms = (vault.tables.FORM || [])
        .filter(f => f.ACNO && f.CNAME && String(f.DATE1 || '').startsWith('2026'))
        .slice(0, 250);

      // Group latest 60 unique purchase vouchers from PUR_DTL for Purchases module visibility
      const purMap = new Map<number, { srno: number; godown: string; items: any[]; totalValue: number }>();
      for (const r of vault.tables.PUR_DTL || []) {
        const srno = Number(r.SRNO || 0);
        if (!srno) continue;
        let grp = purMap.get(srno);
        if (!grp) {
          if (purMap.size >= 60) continue;
          grp = { srno, godown: String(r.GODOWN || 'SHOP'), items: [], totalValue: 0 };
          purMap.set(srno, grp);
        }
        const qty = Math.max(1, Number(r.DR_QTY || 1));
        const rate = Number(r.SALE_RATE || 0) || Number(vault.lastRateByItcode[String(r.ITCODE || '')] || 0);
        const safeRate = rate > 0 && rate < 1e7 ? Math.round(rate) : 0;
        grp.items.push({
          itcode: Number(r.ITCODE || 0),
          itname: String(r.ITNAME || `Item #${r.ITCODE || 0}`),
          brand: String(r.BRAND || 'General'),
          category: String(r.CATAGORY || 'General'),
          qty,
          saleRate: safeRate,
          engNo: r.ENG_NO ? String(r.ENG_NO) : undefined,
          chNo: r.CH_NO ? String(r.CH_NO) : undefined,
          serialNo: r.SERIAL_NO ? String(r.SERIAL_NO) : undefined,
        });
        grp.totalValue += safeRate * qty;
      }

      const recentReturns = (vault.tables.PRT_MST || []).slice(0, 80);

      res.json({
        items,
        godowns,
        operators,
        commitments,
        recentForms,
        recentReturns,
        recentPurchases: Array.from(purMap.values()),
      });
    } catch (err: any) {
      console.error('Error serving /api/dwr-vault/bootstrap-erp:', err?.message || err);
      res.status(500).json({ error: 'Could not bootstrap ERP vault payload.' });
    }
  });

  app.get('/api/dwr-vault/export/:table', async (req: Request, res: Response) => {
    try {
      const tblName = String(req.params.table || '').trim().toUpperCase();
      if (!ALLOWED_DWR_TABLES.has(tblName)) {
        res.status(400).json({ error: `Unsupported DWR table "${tblName}".` });
        return;
      }
      const vault = await getDwrVault();
      if (!vault) {
        res.status(404).json({ error: 'DWR full dump vault file not found on server.' });
        return;
      }
      const matched = filterDwrTableRows(vault, tblName, {
        q: String(req.query.q || ''),
        year: String(req.query.year || 'all'),
        branch: String(req.query.branch || 'all'),
        category: String(req.query.category || 'all'),
      });

      const colsSet = new Set<string>();
      for (const r of matched.slice(0, 500)) {
        Object.keys(r).forEach(k => {
          if (k !== 'PSD' && k !== 'OTP_YN') colsSet.add(k);
        });
      }
      const cols = Array.from(colsSet);
      const csvCell = (val: unknown): string => {
        let s = val === undefined || val === null ? '' : String(val);
        if (/^[=+\-@\t\r]/.test(s)) {
          s = `'${s}`;
        }
        if (/[",\n\r]/.test(s)) {
          return `"${s.replace(/"/g, '""')}"`;
        }
        return s;
      };

      const lines = [cols.map(csvCell).join(',')];
      for (const r of matched) {
        lines.push(cols.map(c => csvCell(r[c])).join(','));
      }

      res.setHeader('Content-Type', 'text/csv; charset=utf-8');
      res.setHeader('Content-Disposition', `attachment; filename="DWR_${tblName}_${new Date().toISOString().slice(0, 10)}.csv"`);
      res.send(lines.join('\n'));
    } catch (err: any) {
      console.error('Error serving /api/dwr-vault/export:', err?.message || err);
      res.status(500).json({ error: 'Could not export DWR vault table.' });
    }
  });

  app.all('/api/*', (_req, res) => {
    res.status(404).json({ error: 'API route not found.' });
  });

  // ---------------- VITE DEV MIDDLEWARE OR PRODUCTION STATIC ----------------
  if (process.env.NODE_ENV !== 'production') {
    const viteNoWsClientModule = `
const sheetsMap = new Map();
const linkSheetsMap = new Map();
if ("document" in globalThis) {
  document.querySelectorAll("style[data-vite-dev-id]").forEach((el) => {
    sheetsMap.set(el.getAttribute("data-vite-dev-id"), el);
  });
  document.querySelectorAll('link[rel="stylesheet"][data-vite-dev-id]').forEach((el) => {
    linkSheetsMap.set(el.getAttribute("data-vite-dev-id"), el);
  });
}
let lastInsertedStyle;
export function updateStyle(id, content) {
  if (linkSheetsMap.has(id)) return;
  let style = sheetsMap.get(id);
  if (!style) {
    style = document.createElement("style");
    style.setAttribute("type", "text/css");
    style.setAttribute("data-vite-dev-id", id);
    style.textContent = content;
    if (!lastInsertedStyle) {
      document.head.appendChild(style);
      setTimeout(() => { lastInsertedStyle = undefined; }, 0);
    } else {
      lastInsertedStyle.insertAdjacentElement("afterend", style);
    }
    lastInsertedStyle = style;
  } else if (style.textContent !== content) {
    style.textContent = content;
  }
  sheetsMap.set(id, style);
}
export function removeStyle(id) {
  if (linkSheetsMap.has(id)) {
    document.querySelectorAll(\`link[rel="stylesheet"][data-vite-dev-id="\${CSS.escape(id)}"]\`).forEach((el) => el.remove());
    linkSheetsMap.delete(id);
  }
  const style = sheetsMap.get(id);
  if (style) {
    document.head.removeChild(style);
    sheetsMap.delete(id);
  }
}
export function createHotContext() {
  return {
    data: {},
    accept() {},
    acceptExports() {},
    dispose() {},
    prune() {},
    decline() {},
    invalidate() {},
    on() {},
    off() {},
    send() {},
  };
}
export function injectQuery(url, queryToInject) {
  if (url[0] !== "." && url[0] !== "/") return url;
  const pathname = url.replace(/[?#].*$/, "");
  const { search, hash } = new URL(url, "http://vite.dev");
  return \`\${pathname}?\${queryToInject}\${search ? "&" + search.slice(1) : ""}\${hash || ""}\`;
}
export class ErrorOverlay extends HTMLElement {
  constructor(err) {
    super();
    this.err = err;
  }
  close() {
    this.remove();
  }
}
`;
    const vitePromise = import('vite').then(({ createServer: createViteServer }) =>
      createViteServer({
        mode: 'development',
        server: { middlewareMode: true, hmr: false, ws: false },
        appType: 'spa',
      })
    );
    vitePromise.catch(err => {
      console.error('Failed to initialize Vite dev middleware:', err);
    });
    app.use(async (req, res, next) => {
      try {
        if (req.path === '/@vite/client' || req.path === `${GH_PAGES_BASE}/@vite/client`) {
          res.status(200);
          res.setHeader('Content-Type', 'application/javascript; charset=utf-8');
          res.setHeader('Cache-Control', 'no-store');
          res.send(viteNoWsClientModule);
          return;
        }
        const vite = await vitePromise;
        vite.middlewares(req, res, next);
      } catch (err) {
        next(err);
      }
    });
  } else {
    const distDir = path.join(__dirname, 'dist');
    app.use(GH_PAGES_BASE, express.static(distDir));
    app.use('/', express.static(distDir));
    app.get('*', (_req, res) => {
      res.sendFile(path.join(distDir, 'index.html'));
    });
  }

  const httpServer = app.listen(PORT, '0.0.0.0', () => {
    console.log(`Al-Madina Electronics ERP Server running on http://0.0.0.0:${PORT}`);
  });
  httpServer.on('error', err => {
    console.error(`Express server failed to bind port ${PORT}:`, err);
    process.exit(1);
  });
}

startServer().catch(err => {
  console.error('Failed to start Express server:', err);
  process.exit(1);
});
