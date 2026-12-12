import crypto from 'node:crypto';

function getSecret(): string {
  const secret = process.env.AUTH_SECRET || import.meta.env.AUTH_SECRET;
  if (secret) return secret;
  // Never fall back to a hard-coded secret in production: anyone who has seen
  // this repo could forge session/grade tokens with it. Fail closed instead.
  if (import.meta.env.PROD) {
    throw new Error('AUTH_SECRET environment variable is not configured');
  }
  return 'dev-only-insecure-secret-do-not-use-in-production';
}

export interface AuthUser {
  sub: string;
  email: string;
  name: string;
  /** Student roll number, collected at login (dummy flow) or via the profile
   *  step (real Google flow, which has no roll number). Printed in the PDF. */
  rollNo?: string;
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
  /** Raw Playwright project score (server-computed, trusted). */
  score: number;
  maxScore: number;
  criteria: GradeCriterionResult[];
  /** Attempts penalty: 0.1 deducted per attempt beyond 3 per exercise,
   *  summed over all lessons (client-tracked counts, see AGENTS.md §7). */
  penalty?: number;
  /** Skip penalty: 0.2 deducted per skipped exercise (client-tracked). */
  skipPenalty?: number;
  /** Skipped exercise lesson ids at grading time. */
  skipped?: string[];
  /** penalty + skipPenalty (total deduction), 1-decimal. */
  totalPenalty?: number;
  /** score - totalPenalty, floored at 0, rounded to 1 decimal. */
  finalScore?: number;
  /** Per-lesson attempt counts ("turns") at grading time. */
  attempts?: Record<string, number>;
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
  try {
    getSecret();
  } catch {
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
