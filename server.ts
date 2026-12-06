import crypto from 'node:crypto';
import fs from 'node:fs';
import http from 'node:http';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { GoogleGenAI, ThinkingLevel } from '@google/genai';
import dotenv from 'dotenv';
import express from 'express';
import { createServer as createViteServer } from 'vite';

dotenv.config();

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const PORT = 3000;
const OTP_SECRET = process.env.OTP_SIGNING_SECRET || crypto.randomBytes(32).toString('hex');
const AUTH_SECRET = process.env.AUTH_TOKEN_SECRET || OTP_SECRET;
const DATA_DIR = path.resolve(__dirname, '.amu-data');
const STUDENTS_FILE = path.resolve(DATA_DIR, 'students.json');

const ALLOWED_CAMPUSES = ['Main Campus', 'Abaya Campus', 'Kuflo Campus'] as const;
type AllowedCampus = (typeof ALLOWED_CAMPUSES)[number];

interface StoredStudentRecord {
  id: string;
  firstName: string;
  secondName: string;
  studentId: string;
  phone: string;
  normalizedPhone: string;
  campus: AllowedCampus;
  passwordSalt: string;
  passwordHash: string;
  createdAt: string;
}

const loginFailures = new Map<string, { count: number; lockedUntil: number }>();

function normalizePhone(raw: string): string {
  return raw.replace(/[\s\-()]/g, '');
}

function readStudentsStore(): StoredStudentRecord[] {
  if (!STUDENTS_FILE.startsWith(DATA_DIR + path.sep)) {
    throw new Error('Invalid student store path.');
  }
  try {
    if (!fs.existsSync(STUDENTS_FILE)) return [];
    const raw = fs.readFileSync(STUDENTS_FILE, 'utf8');
    const parsed = JSON.parse(raw);
    return Array.isArray(parsed) ? (parsed as StoredStudentRecord[]) : [];
  } catch {
    return [];
  }
}

function writeStudentsStore(records: StoredStudentRecord[]): void {
  if (!STUDENTS_FILE.startsWith(DATA_DIR + path.sep)) {
    throw new Error('Invalid student store path.');
  }
  fs.mkdirSync(DATA_DIR, { recursive: true });
  fs.writeFileSync(STUDENTS_FILE, JSON.stringify(records, null, 2), { mode: 0o600 });
}

function hashPassword(password: string, saltHex: string): Buffer {
  return crypto.scryptSync(password, saltHex, 64);
}

function signAuthToken(student: StoredStudentRecord): string {
  const payload = Buffer.from(
    JSON.stringify({
      sub: student.id,
      phone: student.normalizedPhone,
      exp: Date.now() + 24 * 60 * 60 * 1000,
    }),
  ).toString('base64url');
  const sig = crypto.createHmac('sha256', AUTH_SECRET).update(payload).digest('base64url');
  return `${payload}.${sig}`;
}

function verifyBearerToken(authHeader: string | undefined): { sub: string; phone: string } | null {
  if (!authHeader || !authHeader.startsWith('Bearer ')) return null;
  const token = authHeader.slice(7).trim();
  const parts = token.split('.');
  if (parts.length !== 2) return null;
  const [payloadB64, sigB64] = parts;
  const expectedSig = crypto.createHmac('sha256', AUTH_SECRET).update(payloadB64).digest();
  let providedSig: Buffer;
  try {
    providedSig = Buffer.from(sigB64, 'base64url');
  } catch {
    return null;
  }
  if (expectedSig.length !== providedSig.length || !crypto.timingSafeEqual(expectedSig, providedSig)) {
    return null;
  }
  try {
    const parsed = JSON.parse(Buffer.from(payloadB64, 'base64url').toString('utf8')) as {
      sub?: string;
      phone?: string;
      exp?: number;
    };
    if (!parsed.sub || !parsed.phone || typeof parsed.exp !== 'number' || parsed.exp < Date.now()) {
      return null;
    }
    return { sub: parsed.sub, phone: parsed.phone };
  } catch {
    return null;
  }
}

function toPublicStudent(s: StoredStudentRecord) {
  return {
    id: s.id,
    firstName: s.firstName,
    secondName: s.secondName,
    studentId: s.studentId,
    phone: s.phone,
    campus: s.campus,
    createdAt: s.createdAt,
  };
}

function getGeminiClient(): GoogleGenAI | null {
  const apiKey = process.env.GEMINI_API_KEY?.trim();
  if (!apiKey || apiKey === 'MY_GEMINI_API_KEY') {
    return null;
  }
  return new GoogleGenAI({
    apiKey,
    httpOptions: {
      headers: {
        'User-Agent': 'aistudio-build',
      },
    },
  });
}

interface OtpChallenge {
  codeHash: string;
  target: string;
  channel: 'phone' | 'email';
  expiresAt: number;
  attempts: number;
}

const otpChallenges = new Map<string, OtpChallenge>();

function hashCode(code: string, target: string): string {
  return crypto.createHmac('sha256', OTP_SECRET).update(`${target}:${code}`).digest('hex');
}

function cleanupExpiredOtps(): void {
  const now = Date.now();
  for (const [id, entry] of otpChallenges.entries()) {
    if (entry.expiresAt < now) {
      otpChallenges.delete(id);
    }
  }
}

async function startServer() {
  const app = express();
  app.use(express.json({ limit: '2mb' }));

  app.get('/api/health', (_req, res) => {
    res.json({ ok: true, service: 'amu-portal', timestamp: new Date().toISOString() });
  });

  app.post('/api/auth/register', (req, res) => {
    const { firstName, secondName, studentId, phone, password, campus } = req.body as {
      firstName?: unknown;
      secondName?: unknown;
      studentId?: unknown;
      phone?: unknown;
      password?: unknown;
      campus?: unknown;
    };

    const cleanFirst = typeof firstName === 'string' ? firstName.trim() : '';
    const cleanSecond = typeof secondName === 'string' ? secondName.trim() : '';
    const cleanId = typeof studentId === 'string' ? studentId.trim() : '';
    const cleanPhone = typeof phone === 'string' ? phone.trim() : '';
    const rawPassword = typeof password === 'string' ? password : '';

    if (cleanFirst.length < 1 || cleanFirst.length > 50) {
      res.status(400).json({ error: 'Please enter your first name.' });
      return;
    }
    if (cleanSecond.length < 1 || cleanSecond.length > 50) {
      res.status(400).json({ error: 'Please enter your second name.' });
      return;
    }
    if (cleanId.length < 3 || cleanId.length > 40 || !/^[a-zA-Z0-9/\-]+$/.test(cleanId)) {
      res.status(400).json({ error: 'Please enter a valid student ID number (letters, numbers, / or -).' });
      return;
    }
    if (!/^\+?[0-9\-\s()]{7,24}$/.test(cleanPhone) || normalizePhone(cleanPhone).replace(/^\+/, '').length < 7) {
      res.status(400).json({ error: 'Please enter a valid phone number.' });
      return;
    }
    if (rawPassword.length < 6 || rawPassword.length > 128) {
      res.status(400).json({ error: 'Password must be at least 6 characters long.' });
      return;
    }
    if (!ALLOWED_CAMPUSES.includes(campus as AllowedCampus)) {
      res.status(400).json({ error: 'Please select Main Campus, Abaya Campus, or Kuflo Campus.' });
      return;
    }

    const normPhone = normalizePhone(cleanPhone);
    const students = readStudentsStore();
    if (students.some((s) => s.normalizedPhone === normPhone)) {
      res.status(409).json({
        error: 'This phone number is already registered. Switch to Log In and enter your password.',
      });
      return;
    }

    const salt = crypto.randomBytes(16).toString('hex');
    const passwordHash = hashPassword(rawPassword, salt).toString('hex');
    const newStudent: StoredStudentRecord = {
      id: `stu_${crypto.randomBytes(12).toString('hex')}`,
      firstName: cleanFirst,
      secondName: cleanSecond,
      studentId: cleanId,
      phone: cleanPhone,
      normalizedPhone: normPhone,
      campus: campus as AllowedCampus,
      passwordSalt: salt,
      passwordHash,
      createdAt: new Date().toISOString(),
    };

    students.push(newStudent);
    writeStudentsStore(students);

    res.status(201).json({
      ok: true,
      student: toPublicStudent(newStudent),
    });
  });

  app.post('/api/auth/login', (req, res) => {
    const { phone, password } = req.body as { phone?: unknown; password?: unknown };
    const cleanPhone = typeof phone === 'string' ? phone.trim() : '';
    const rawPassword = typeof password === 'string' ? password : '';

    if (!cleanPhone || !rawPassword) {
      res.status(400).json({ error: 'Please enter both your phone number and password.' });
      return;
    }

    const normPhone = normalizePhone(cleanPhone);
    const now = Date.now();
    const failRecord = loginFailures.get(normPhone);
    if (failRecord && failRecord.lockedUntil > now) {
      res.status(429).json({ error: 'Too many failed login attempts. Please wait a few minutes and try again.' });
      return;
    }

    const students = readStudentsStore();
    const student = students.find((s) => s.normalizedPhone === normPhone);
    if (!student) {
      res.status(401).json({ error: 'No registered student matches that phone number. Please register first.' });
      return;
    }

    const expectedBuf = Buffer.from(student.passwordHash, 'hex');
    const actualBuf = hashPassword(rawPassword, student.passwordSalt);
    if (expectedBuf.length !== actualBuf.length || !crypto.timingSafeEqual(expectedBuf, actualBuf)) {
      const nextCount = (failRecord?.count ?? 0) + 1;
      loginFailures.set(normPhone, {
        count: nextCount,
        lockedUntil: nextCount >= 5 ? now + 10 * 60 * 1000 : 0,
      });
      res.status(401).json({ error: 'Incorrect password. Please check your password and try again.' });
      return;
    }

    loginFailures.delete(normPhone);
    const token = signAuthToken(student);
    res.json({
      ok: true,
      token,
      student: toPublicStudent(student),
    });
  });

  app.get('/api/auth/me', (req, res) => {
    const claims = verifyBearerToken(req.headers.authorization);
    if (!claims) {
      res.status(401).json({ error: 'Authentication required.' });
      return;
    }
    const students = readStudentsStore();
    const student = students.find((s) => s.id === claims.sub);
    if (!student) {
      res.status(401).json({ error: 'Student account not found.' });
      return;
    }
    res.json({ ok: true, student: toPublicStudent(student) });
  });

  app.post('/api/verify/send-otp', (req, res) => {
    cleanupExpiredOtps();
    const { target, channel } = req.body as { target?: unknown; channel?: unknown };
    if (channel !== 'phone' && channel !== 'email') {
      res.status(400).json({ error: 'Invalid verification channel.' });
      return;
    }
    if (typeof target !== 'string' || target.trim().length < 5 || target.trim().length > 160) {
      res.status(400).json({ error: 'Please provide a valid email address or mobile number.' });
      return;
    }

    const normalized = target.trim();
    if (channel === 'phone' && !/^\+?[0-9\-\s]{7,24}$/.test(normalized)) {
      res.status(400).json({ error: 'Invalid mobile number format. Example: +251 91 234 5678' });
      return;
    }
    if (channel === 'email' && !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(normalized)) {
      res.status(400).json({ error: 'Invalid email address format.' });
      return;
    }

    const code = String(crypto.randomInt(100000, 999999));
    const challengeId = crypto.randomBytes(16).toString('hex');
    otpChallenges.set(challengeId, {
      codeHash: hashCode(code, normalized),
      target: normalized,
      channel,
      expiresAt: Date.now() + 10 * 60 * 1000,
      attempts: 0,
    });

    res.json({
      challengeId,
      channel,
      maskedTarget:
        channel === 'phone'
          ? `${normalized.slice(0, 4)}••••${normalized.slice(-2)}`
          : `${normalized.slice(0, 2)}•••@${normalized.split('@')[1]}`,
      expiresInSeconds: 600,
      previewVerificationCode: code,
    });
  });

  app.post('/api/verify/confirm-otp', (req, res) => {
    cleanupExpiredOtps();
    const { challengeId, code, target } = req.body as {
      challengeId?: unknown;
      code?: unknown;
      target?: unknown;
    };

    if (typeof challengeId !== 'string' || typeof code !== 'string' || typeof target !== 'string') {
      res.status(400).json({ error: 'Missing verification parameters.' });
      return;
    }

    const challenge = otpChallenges.get(challengeId);
    if (!challenge) {
      res.status(404).json({ error: 'Verification code expired or not found. Please request a new code.' });
      return;
    }

    if (challenge.target !== target.trim()) {
      res.status(403).json({ error: 'Target mismatch for verification challenge.' });
      return;
    }

    if (challenge.attempts >= 5) {
      otpChallenges.delete(challengeId);
      res.status(429).json({ error: 'Too many incorrect attempts. Please request a new verification code.' });
      return;
    }

    challenge.attempts += 1;
    const expectedHash = Buffer.from(challenge.codeHash, 'hex');
    const actualHash = Buffer.from(hashCode(code.trim(), target.trim()), 'hex');

    if (expectedHash.length !== actualHash.length || !crypto.timingSafeEqual(expectedHash, actualHash)) {
      res.status(401).json({ error: 'Incorrect verification code. Please double-check and try again.' });
      return;
    }

    otpChallenges.delete(challengeId);
    const deviceRecoveryId = `amu_dev_${crypto.randomBytes(12).toString('hex')}`;
    const recoveryProof = crypto
      .createHmac('sha256', OTP_SECRET)
      .update(`${challenge.target}:${deviceRecoveryId}`)
      .digest('hex');

    res.json({
      verified: true,
      channel: challenge.channel,
      target: challenge.target,
      deviceRecoveryId,
      recoveryProof,
      verifiedAt: new Date().toISOString(),
    });
  });

  app.post('/api/assistant/chat', async (req, res) => {
    const claims = verifyBearerToken(req.headers.authorization);
    if (!claims) {
      res.status(401).json({ error: 'Please log in to use the Academic Assistant.' });
      return;
    }

    const { message, history, context } = req.body as {
      message?: unknown;
      history?: unknown;
      context?: unknown;
    };

    if (typeof message !== 'string' || message.trim().length === 0 || message.trim().length > 1000) {
      res.status(400).json({ error: 'Please enter a valid question (up to 1000 characters).' });
      return;
    }

    const ai = getGeminiClient();
    if (!ai) {
      res.status(503).json({
        error: 'Gemini API key is not configured yet. Please add GEMINI_API_KEY in Settings > Secrets.',
      });
      return;
    }

    const safeContext =
      context && typeof context === 'object' ? JSON.stringify(context).slice(0, 28000) : '{}';

    const safeHistory = Array.isArray(history)
      ? history
          .slice(-8)
          .filter(
            (item): item is { role: 'user' | 'assistant'; text: string } =>
              Boolean(item) &&
              typeof item === 'object' &&
              (item.role === 'user' || item.role === 'assistant') &&
              typeof item.text === 'string' &&
              item.text.trim().length > 0,
          )
          .map((item) => `${item.role === 'user' ? 'Student' : 'Assistant'}: ${item.text.slice(0, 1200)}`)
          .join('\n')
      : '';

    const systemInstruction = [
      'You are the Arba Minch University (AMU) Academic Portal Assistant.',
      'Your job is to answer student questions quickly and accurately by parsing the provided cached university schedule, instructor office hours, course folders & study materials, assignment deadlines, submission records, and department-specific campus announcements.',
      'Rules:',
      '1. Ground every answer strictly in the provided Cached Academic Context JSON. Cite exact course codes, room numbers, instructor office hours, due dates, file/folder names, and campus/department names.',
      '2. If the student asks about something not present in the cached records, state clearly what is missing rather than inventing schedules, office hours, or deadlines.',
      '3. Keep responses concise, structured, and easy to scan on mobile and desktop (under 180 words unless summarizing multiple courses). Use plain text and simple bullet lines starting with "- ". Do not output raw JSON or HTML.',
    ].join('\n');

    const promptPayload = [
      'CACHED ACADEMIC CONTEXT (from student IndexedDB & synced portal):',
      safeContext,
      safeHistory ? `\nRECENT CONVERSATION:\n${safeHistory}` : '',
      `\nSTUDENT QUESTION:\n${message.trim()}`,
    ]
      .filter(Boolean)
      .join('\n');

    let lastError: unknown = null;
    for (let attempt = 0; attempt < 2; attempt += 1) {
      try {
        const response = await ai.models.generateContent({
          model: 'gemini-4-hydrogen',
          contents: promptPayload,
          config: {
            systemInstruction,
            thinkingConfig: { thinkingLevel: ThinkingLevel.LOW },
          },
        });
        const reply = (response.text ?? '').trim();
        if (!reply) {
          res.status(502).json({ error: 'The assistant returned an empty response. Please try again.' });
          return;
        }
        res.json({
          reply,
          model: 'gemini-4-hydrogen',
          answeredAt: new Date().toISOString(),
        });
        return;
      } catch (err) {
        lastError = err;
        if (attempt === 0) {
          await new Promise((r) => setTimeout(r, 450));
        }
      }
    }

    const errMsg = lastError instanceof Error ? lastError.message : 'Unable to reach Gemini API.';
    const lower = errMsg.toLowerCase();
    if (lower.includes('api_key_invalid') || lower.includes('permission_denied') || lower.includes('403')) {
      res.status(403).json({
        error: 'Gemini API access was denied. Please check your GEMINI_API_KEY in Settings > Secrets.',
      });
      return;
    }
    if (lower.includes('resource_exhausted') || lower.includes('429')) {
      res.status(429).json({
        error: 'AI assistant quota limit reached. Please wait a moment and try again.',
      });
      return;
    }
    res.status(502).json({ error: `Assistant request failed: ${errMsg}` });
  });

  const httpServer = http.createServer(app);
  const isProd = process.env.NODE_ENV === 'production';
  if (!isProd) {
    const disableHmr = process.env.DISABLE_HMR === 'true';
    const vite = await createViteServer({
      server: {
        middlewareMode: true,
        port: PORT,
        hmr: disableHmr ? false : { server: httpServer },
      },
      appType: 'spa',
    });

    app.get('/@vite/client', async (_req, res, next) => {
      try {
        const result = await vite.transformRequest('/@vite/client');
        if (!result) return next();
        let code = result.code;
        if (disableHmr) {
          code = code.replace(
            /let wsTransport = createWebSocketModuleRunnerTransport\(\{[\s\S]*?\}\);/,
            'let wsTransport = { async connect() {}, async disconnect() {}, send() {} };',
          );
        } else {
          code = code
            .replace('reject(/* @__PURE__ */ new Error("WebSocket closed without opened."));', 'resolve();')
            .replace('console.error(`[vite] failed to connect to websocket (${e}). `);', 'wsTransport = { async connect() {}, async disconnect() {}, send() {} };')
            .replace('throw e;', 'return;');
        }
        res.type('application/javascript').send(code);
      } catch {
        next();
      }
    });

    app.use(vite.middlewares);
  } else {
    const distPath = path.resolve(__dirname, 'dist');
    app.use(express.static(distPath));
    app.get('*', (_req, res) => {
      const indexFile = path.join(distPath, 'index.html');
      if (fs.existsSync(indexFile)) {
        res.sendFile(indexFile);
      } else {
        res.status(404).send('Build output not found.');
      }
    });
  }

  httpServer.listen(PORT, '0.0.0.0', () => {
    console.log(`Arba Minch University Portal running on http://0.0.0.0:${PORT}`);
  });
}

startServer().catch((err) => {
  console.error('Failed to start server:', err);
  process.exit(1);
});
