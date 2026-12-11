import { CURRICULUM_LESSONS } from './curriculum';

export interface ClientUser {
  sub: string;
  email: string;
  name: string;
  /** Student roll number (collected at login / profile step; printed in PDF). */
  rollNo?: string;
  picture?: string;
  provider: 'google' | 'google-demo';
  iat?: number;
  exp?: number;
}

export interface AuthState {
  user: ClientUser | null;
  sessionToken: string | null;
}

const AUTH_STORAGE_KEY = 'tk_google_auth_v1';
const PROGRESS_PREFIX = 'tk_lesson_progress_v1_';
const DRAFT_PREFIX = 'tk_draft_v1_';
const ATTEMPTS_PREFIX = 'tk_attempts_v1_';

/** Free attempts ("turns") per exercise before the penalty kicks in. */
export const FREE_ATTEMPTS = 3;
/** Marks deducted per attempt beyond FREE_ATTEMPTS, per exercise. */
export const PENALTY_PER_EXTRA_ATTEMPT = 0.1;

export function getAuthState(): AuthState {
  if (typeof window === 'undefined') return { user: null, sessionToken: null };
  try {
    const raw = localStorage.getItem(AUTH_STORAGE_KEY);
    if (!raw) return { user: null, sessionToken: null };
    const parsed = JSON.parse(raw) as AuthState;
    if (parsed?.user?.sub && parsed?.sessionToken) {
      // Server sessions expire after 24h; drop stale ones locally too.
      if (typeof parsed.user.exp === 'number' && Date.now() > parsed.user.exp) {
        localStorage.removeItem(AUTH_STORAGE_KEY);
        return { user: null, sessionToken: null };
      }
      return parsed;
    }
    return { user: null, sessionToken: null };
  } catch {
    return { user: null, sessionToken: null };
  }
}

export function setAuthState(state: AuthState): void {
  if (typeof window === 'undefined') return;
  if (!state.user || !state.sessionToken) {
    localStorage.removeItem(AUTH_STORAGE_KEY);
  } else {
    localStorage.setItem(AUTH_STORAGE_KEY, JSON.stringify(state));
  }
  window.dispatchEvent(new CustomEvent('tk-auth-changed', { detail: state }));
}

export function signOut(): void {
  setAuthState({ user: null, sessionToken: null });
}

export function getCompletedLessonIds(sub?: string): string[] {
  if (typeof window === 'undefined') return [];
  const userSub = sub || getAuthState().user?.sub;
  if (!userSub) return [];
  try {
    const raw = localStorage.getItem(`${PROGRESS_PREFIX}${userSub}`);
    if (!raw) return [];
    const parsed = JSON.parse(raw);
    return Array.isArray(parsed) ? parsed : [];
  } catch {
    return [];
  }
}

export function markLessonCompleted(lessonId: string): string[] {
  const { user } = getAuthState();
  if (!user?.sub || typeof window === 'undefined') return [];
  const current = new Set(getCompletedLessonIds(user.sub));
  current.add(lessonId);
  const next = Array.from(current);
  localStorage.setItem(`${PROGRESS_PREFIX}${user.sub}`, JSON.stringify(next));
  window.dispatchEvent(new CustomEvent('tk-progress-changed', { detail: next }));
  return next;
}

/**
 * Half-written exercise code ("draft"), preserved locally per student+lesson
 * so exiting and rejoining resumes where the student stopped. Drafts live
 * only in this browser's localStorage and are cleared when the exercise
 * passes or when the full assignment is submitted.
 */
export function saveDraft(sub: string, lessonId: string, files: Record<string, string>): void {
  if (typeof window === 'undefined' || !sub) return;
  try {
    localStorage.setItem(`${DRAFT_PREFIX}${sub}_${lessonId}`, JSON.stringify(files));
  } catch {
    // Storage full/unavailable — draft saving is best-effort.
  }
}

export function getDraft(sub: string, lessonId: string): Record<string, string> | null {
  if (typeof window === 'undefined' || !sub) return null;
  try {
    const raw = localStorage.getItem(`${DRAFT_PREFIX}${sub}_${lessonId}`);
    if (!raw) return null;
    const parsed = JSON.parse(raw);
    return parsed && typeof parsed === 'object' ? (parsed as Record<string, string>) : null;
  } catch {
    return null;
  }
}

export function clearDraft(sub: string, lessonId: string): void {
  if (typeof window === 'undefined' || !sub) return;
  try {
    localStorage.removeItem(`${DRAFT_PREFIX}${sub}_${lessonId}`);
  } catch {
    // ignore
  }
}

/**
 * Attempt ("turn") tracking: every Run & Evaluate (ExerciseGate) and every
 * project Grade submission (CalculatorGrader) counts as one turn for that
 * lesson. More than FREE_ATTEMPTS turns on an exercise deducts
 * PENALTY_PER_EXTRA_ATTEMPT (0.1) per extra turn from the final score.
 * Counts are client-side localStorage (a deterrent, like the anti-cheat
 * guard — a determined student could tamper with them; see AGENTS.md §7).
 */
export function recordAttempt(sub: string, lessonId: string): number {
  if (typeof window === 'undefined' || !sub) return 0;
  const next = getAttemptCount(sub, lessonId) + 1;
  try {
    localStorage.setItem(`${ATTEMPTS_PREFIX}${sub}_${lessonId}`, String(next));
  } catch {
    // ignore
  }
  return next;
}

export function getAttemptCount(sub: string, lessonId: string): number {
  if (typeof window === 'undefined' || !sub) return 0;
  try {
    const raw = localStorage.getItem(`${ATTEMPTS_PREFIX}${sub}_${lessonId}`);
    const n = raw ? parseInt(raw, 10) : 0;
    return Number.isFinite(n) && n > 0 ? n : 0;
  } catch {
    return 0;
  }
}

export function getAllAttempts(sub: string): Record<string, number> {
  const out: Record<string, number> = {};
  if (typeof window === 'undefined' || !sub) return out;
  try {
    const prefix = `${ATTEMPTS_PREFIX}${sub}_`;
    for (let i = 0; i < localStorage.length; i++) {
      const key = localStorage.key(i);
      if (key?.startsWith(prefix)) {
        const lessonId = key.slice(prefix.length);
        const n = parseInt(localStorage.getItem(key) || '0', 10);
        if (lessonId && Number.isFinite(n) && n > 0) out[lessonId] = n;
      }
    }
  } catch {
    // ignore
  }
  return out;
}

/** Penalty for one exercise: 0.1 per attempt beyond the first 3. */
export function penaltyForAttempts(attempts: number): number {
  const extra = Math.max(0, attempts - FREE_ATTEMPTS);
  return Math.round(extra * PENALTY_PER_EXTRA_ATTEMPT * 10) / 10;
}

/** Total penalty across all exercises, in integer tenths to avoid float drift. */
export function getTotalPenaltyTenths(attempts: Record<string, number>): number {
  return Object.values(attempts).reduce(
    (sum, n) => sum + Math.max(0, n - FREE_ATTEMPTS),
    0
  );
}

export function getTotalPenalty(attempts: Record<string, number>): number {
  return getTotalPenaltyTenths(attempts) / 10;
}

/**
 * Wipe ALL local state for a student (session, completed lessons, drafts,
 * attempt counts). Called after the full assignment is submitted so the next
 * student on this device starts fresh.
 */
export function clearAllLocalState(sub?: string): void {
  if (typeof window === 'undefined') return;
  const userSub = sub || getAuthState().user?.sub;
  try {
    localStorage.removeItem(AUTH_STORAGE_KEY);
    if (userSub) {
      localStorage.removeItem(`${PROGRESS_PREFIX}${userSub}`);
      const prefixes = [`${DRAFT_PREFIX}${userSub}_`, `${ATTEMPTS_PREFIX}${userSub}_`];
      const keys: string[] = [];
      for (let i = 0; i < localStorage.length; i++) {
        const key = localStorage.key(i);
        if (key && prefixes.some((p) => key.startsWith(p))) keys.push(key);
      }
      keys.forEach((k) => localStorage.removeItem(k));
    }
  } catch {
    // ignore
  }
  window.dispatchEvent(new CustomEvent('tk-auth-changed', { detail: { user: null, sessionToken: null } }));
  window.dispatchEvent(new CustomEvent('tk-progress-changed', { detail: [] }));
}

export function isLessonUnlocked(lessonIndex: number, completedIds: string[]): boolean {
  if (lessonIndex <= 0) return true;
  for (let i = 0; i < lessonIndex; i++) {
    if (!completedIds.includes(CURRICULUM_LESSONS[i].id)) {
      return false;
    }
  }
  return true;
}

export function getFurthestUnlockedLessonPath(completedIds: string[]): string {
  for (let i = 0; i < CURRICULUM_LESSONS.length; i++) {
    if (!completedIds.includes(CURRICULUM_LESSONS[i].id)) {
      return CURRICULUM_LESSONS[i].path;
    }
  }
  return CURRICULUM_LESSONS[CURRICULUM_LESSONS.length - 1].path;
}
