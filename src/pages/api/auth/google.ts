import type { APIRoute } from 'astro';
import { OAuth2Client } from 'google-auth-library';
import crypto from 'node:crypto';
import { signPayload, type AuthUser } from '../../../lib/server-crypto';

export const prerender = false;

export const POST: APIRoute = async ({ request }) => {
  try {
    const body = await request.json();
    const clientId = process.env.PUBLIC_GOOGLE_CLIENT_ID || import.meta.env.PUBLIC_GOOGLE_CLIENT_ID || '';
    // Demo login accepts any typed email with no password/verification, so it
    // is development-only. In production it must stay off regardless of .env.
    const allowDemo =
      import.meta.env.DEV &&
      (process.env.PUBLIC_ALLOW_DEMO_GOOGLE_AUTH || import.meta.env.PUBLIC_ALLOW_DEMO_GOOGLE_AUTH) === 'true';

    let userPayload: AuthUser | null = null;

    if (body?.credential && clientId) {
      const client = new OAuth2Client(clientId);
      const ticket = await client.verifyIdToken({
        idToken: String(body.credential),
        audience: clientId,
      });
      const payload = ticket.getPayload();
      if (!payload || !payload.email || !payload.sub || payload.email_verified !== true) {
        return new Response(JSON.stringify({ error: 'Invalid or unverified Google ID token payload' }), {
          status: 401,
          headers: { 'Content-Type': 'application/json' },
        });
      }

      const now = Date.now();
      userPayload = {
        sub: payload.sub,
        email: payload.email,
        name: payload.name || payload.email.split('@')[0],
        picture: payload.picture,
        provider: 'google',
        iat: now,
        exp: now + 24 * 60 * 60 * 1000,
      };
    } else if (body?.demoMode && !clientId && allowDemo) {
      const email = String(body.email || '').trim().toLowerCase();
      const name = String(body.name || '').trim();
      if (!email || !email.includes('@') || !name) {
        return new Response(JSON.stringify({ error: 'Valid Google email and name are required' }), {
          status: 400,
          headers: { 'Content-Type': 'application/json' },
        });
      }
      const now = Date.now();
      const sub = 'demo-' + crypto.createHash('sha256').update(email).digest('hex').slice(0, 16);
      userPayload = {
        sub,
        email,
        name,
        provider: 'google-demo',
        iat: now,
        exp: now + 24 * 60 * 60 * 1000,
      };
    } else {
      return new Response(
        JSON.stringify({
          error: clientId
            ? 'Missing Google credential token'
            : 'Google OAuth Client ID is not configured on the server',
        }),
        { status: 400, headers: { 'Content-Type': 'application/json' } }
      );
    }

    const sessionToken = signPayload(userPayload);
    return new Response(JSON.stringify({ user: userPayload, sessionToken }), {
      status: 200,
      headers: { 'Content-Type': 'application/json' },
    });
  } catch (error) {
    const message = error instanceof Error ? error.message : 'Authentication failed';
    return new Response(JSON.stringify({ error: message }), {
      status: 401,
      headers: { 'Content-Type': 'application/json' },
    });
  }
};
