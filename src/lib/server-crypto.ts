import crypto from 'node:crypto';

function getSecret(): string {
  return process.env.AUTH_SECRET || import.meta.env.AUTH_SECRET || 'lab2-tutorialkit-dev-secret-2026';
}

export interface AuthUser {
  sub: string;
  email: string;
  name: string;
  picture?: string;
  provider: 'google' | 'google-demo';
  iat: number;
  exp: number;
}

export interface GradeCriterionResult {
  id: string;
  name: string;
  passed: boolean;
  points: number;
  maxPoints: number;
  details: string;
}

export interface SignedGradePayload {
  sub: string;
  email: string;
  score: number;
  maxScore: number;
  criteria: GradeCriterionResult[];
  gradedAt: string;
  exp: number;
}

export function signPayload(payload: object): string {
  const encoded = Buffer.from(JSON.stringify(payload), 'utf8').toString('base64url');
  const sig = crypto.createHmac('sha256', getSecret()).update(encoded).digest('base64url');
  return `${encoded}.${sig}`;
}

export function verifySignedPayload<T extends { exp?: number }>(token: string): T | null {
  if (!token || typeof token !== 'string' || !token.includes('.')) {
    return null;
  }
  const [encoded, sig] = token.split('.');
  if (!encoded || !sig) {
    return null;
  }

  const expectedSig = crypto.createHmac('sha256', getSecret()).update(encoded).digest('base64url');
  const sigBuf = Buffer.from(sig);
  const expectedBuf = Buffer.from(expectedSig);

  if (sigBuf.length !== expectedBuf.length || !crypto.timingSafeEqual(sigBuf, expectedBuf)) {
    return null;
  }

  try {
    const parsed = JSON.parse(Buffer.from(encoded, 'base64url').toString('utf8')) as T;
    if (typeof parsed.exp === 'number' && Date.now() > parsed.exp) {
      return null;
    }
    return parsed;
  } catch {
    return null;
  }
}

export function computeVerificationHash(data: object): string {
  return crypto
    .createHmac('sha256', getSecret())
    .update(JSON.stringify(data))
    .digest('hex')
    .slice(0, 24)
    .toUpperCase();
}
