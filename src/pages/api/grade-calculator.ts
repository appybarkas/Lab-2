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

    if (!html.trim() || !js.trim()) {
      return new Response(JSON.stringify({ error: 'Both index.html and main.js are required for grading.' }), {
        status: 400,
        headers: { 'Content-Type': 'application/json' },
      });
    }

    const report = await gradeCalculatorWithPlaywright({ html, css, js });

    const gradePayload: SignedGradePayload = {
      sub: user.sub,
      email: user.email,
      score: report.score,
      maxScore: report.maxScore,
      criteria: report.criteria,
      gradedAt: report.gradedAt,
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
