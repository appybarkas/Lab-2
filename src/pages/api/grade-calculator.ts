import type { APIRoute } from 'astro';
import { gradeCalculatorWithPlaywright } from '../../lib/playwright-grader';
import { signPayload, verifySignedPayload, type AuthUser, type SignedGradePayload } from '../../lib/server-crypto';

export const prerender = false;

export const POST: APIRoute = async ({ request }) => {
  try {
    const authHeader = request.headers.get('authorization') || '';
    const token = authHeader.startsWith('Bearer ') ? authHeader.slice(7).trim() : '';
    const user = verifySignedPayload<AuthUser>(token);

    if (!user) {
      return new Response(JSON.stringify({ error: 'Google authentication required to grade the project.' }), {
        status: 401,
        headers: { 'Content-Type': 'application/json' },
      });
    }

    const body = await request.json();
    const html = String(body?.html || '');
    const css = String(body?.css || '');
    const js = String(body?.js || '');

    // Attempt counts ("turns") per lesson, tracked client-side. Sanitize:
    // keep only string keys with positive integer counts (cap each at 999).
    // Penalty rule: 3 free attempts per exercise; 0.1 deducted per extra
    // attempt, summed over all exercises. Counts are client-reported (see
    // AGENTS.md §7 limitation) — the raw project score stays server-trusted.
    const attempts: Record<string, number> = {};
    if (body?.attempts && typeof body.attempts === 'object') {
      for (const [lessonId, raw] of Object.entries(body.attempts as Record<string, unknown>)) {
        const n = Math.floor(Number(raw));
        if (lessonId && Number.isFinite(n) && n > 0) {
          attempts[String(lessonId).slice(0, 64)] = Math.min(n, 999);
        }
      }
    }
    const penaltyTenths = Object.values(attempts).reduce(
      (sum, n) => sum + Math.max(0, n - 3),
      0
    );
    const penalty = penaltyTenths / 10;

    if (!html.trim() || !js.trim()) {
      return new Response(JSON.stringify({ error: 'Both index.html and main.js are required for grading.' }), {
        status: 400,
        headers: { 'Content-Type': 'application/json' },
      });
    }

    const graded = await gradeCalculatorWithPlaywright({ html, css, js });
    const finalScore = Math.max(0, Math.round((graded.score - penalty) * 10) / 10);
    const report = { ...graded, penalty, finalScore, attempts };

    const gradePayload: SignedGradePayload = {
      sub: user.sub,
      email: user.email,
      score: graded.score,
      maxScore: graded.maxScore,
      criteria: graded.criteria,
      penalty,
      finalScore,
      attempts,
      gradedAt: graded.gradedAt,
      exp: Date.now() + 2 * 60 * 60 * 1000,
    };

    const gradeToken = signPayload(gradePayload);

    return new Response(JSON.stringify({ report, gradeToken }), {
      status: 200,
      headers: { 'Content-Type': 'application/json' },
    });
  } catch (error) {
    const message = error instanceof Error ? error.message : 'Playwright grading failed';
    return new Response(JSON.stringify({ error: message }), {
      status: 500,
      headers: { 'Content-Type': 'application/json' },
    });
  }
};
