import type { APIRoute } from 'astro';
import { generateNonEditableReportPdf } from '../../lib/pdf-report';
import { verifySignedPayload, type AuthUser, type SignedGradePayload } from '../../lib/server-crypto';

export const prerender = false;

export const POST: APIRoute = async ({ request }) => {
  try {
    const authHeader = request.headers.get('authorization') || '';
    const token = authHeader.startsWith('Bearer ') ? authHeader.slice(7).trim() : '';
    const user = verifySignedPayload<AuthUser>(token);

    if (!user) {
      return new Response(JSON.stringify({ error: 'Google authentication required.' }), {
        status: 401,
        headers: { 'Content-Type': 'application/json' },
      });
    }

    const body = await request.json();
    const gradeToken = String(body?.gradeToken || '');
    const grade = verifySignedPayload<SignedGradePayload>(gradeToken);

    if (!grade || grade.sub !== user.sub) {
      return new Response(
        JSON.stringify({ error: 'Valid Playwright grade token for the signed-in user is required.' }),
        { status: 403, headers: { 'Content-Type': 'application/json' } }
      );
    }

    const completedLessons = Array.isArray(body?.completedLessons)
      ? body.completedLessons.map((x: unknown) => String(x))
      : [];

    const pdfBuffer = await generateNonEditableReportPdf({
      user,
      grade,
      completedLessons,
    });

    return new Response(new Uint8Array(pdfBuffer), {
      status: 200,
      headers: {
        'Content-Type': 'application/pdf',
        'Content-Disposition': 'attachment; filename="calculator-project-report.pdf"',
        'Cache-Control': 'no-store',
      },
    });
  } catch (error) {
    const message = error instanceof Error ? error.message : 'PDF generation failed';
    return new Response(JSON.stringify({ error: message }), {
      status: 500,
      headers: { 'Content-Type': 'application/json' },
    });
  }
};
