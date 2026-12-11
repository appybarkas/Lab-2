import { useEffect, useRef, useState } from 'react';
import {
  getAuthState,
  getCompletedLessonIds,
  setAuthState,
  signOut,
  type ClientUser,
} from '../lib/client-auth';
import { CURRICULUM_LESSONS } from '../lib/curriculum';

declare global {
  interface Window {
    google?: {
      accounts: {
        id: {
          initialize: (config: {
            client_id: string;
            auto_select?: boolean;
            callback: (response: { credential: string }) => void;
            prompt_listener?: (notification: { isNotDisplayed: () => boolean; isSkippedMoment: () => boolean }) => void;
          }) => void;
          renderButton: (
            parent: HTMLElement,
            options: { theme?: string; size?: string; text?: string; shape?: string }
          ) => void;
          prompt: () => void;
          disableAutoSelect: () => void;
        };
      };
    };
  }
}

export function GoogleAuthBar() {
  const [user, setUser] = useState<ClientUser | null>(null);
  const [completedCount, setCompletedCount] = useState(0);
  const [showDemoModal, setShowDemoModal] = useState(false);
  const [demoName, setDemoName] = useState('');
  const [demoEmail, setDemoEmail] = useState('');
  const [error, setError] = useState('');
  const [loading, setLoading] = useState(false);
  const gsiBtnRef = useRef<HTMLDivElement>(null);
  const gsiReadyRef = useRef(false);

  const clientId = import.meta.env.PUBLIC_GOOGLE_CLIENT_ID || '';
  // The fake "demo" login (any email, no password) must NEVER be available in a
  // production build — it would let anyone impersonate any student email.
  // It only exists so local development works before a real OAuth client ID is set.
  const allowDemo = import.meta.env.DEV && import.meta.env.PUBLIC_ALLOW_DEMO_GOOGLE_AUTH === 'true';

  const syncState = () => {
    const auth = getAuthState();
    setUser(auth.user);
    setCompletedCount(auth.user ? getCompletedLessonIds(auth.user.sub).length : 0);
  };

  useEffect(() => {
    syncState();
    const onAuth = () => syncState();
    const onProg = () => syncState();
    const onOpenModal = () => {
      if (clientId) {
        // Real Google mode: bring the user to the Sign-in button and show the
        // Google One Tap prompt. (Previously this did nothing when a real
        // client ID was configured, so the "Sign in with Google" buttons in
        // ExerciseGate / CalculatorGrader appeared broken.)
        gsiBtnRef.current?.scrollIntoView({ behavior: 'smooth', block: 'center' });
        if (gsiReadyRef.current && window.google?.accounts?.id?.prompt) {
          window.google.accounts.id.prompt();
        }
      } else if (allowDemo) {
        setShowDemoModal(true);
      } else {
        setError('Google Sign-In is not configured. Set PUBLIC_GOOGLE_CLIENT_ID in .env (see README).');
      }
    };
    window.addEventListener('tk-auth-changed', onAuth);
    window.addEventListener('tk-progress-changed', onProg);
    window.addEventListener('tk-open-google-login', onOpenModal);
    return () => {
      window.removeEventListener('tk-auth-changed', onAuth);
      window.removeEventListener('tk-progress-changed', onProg);
      window.removeEventListener('tk-open-google-login', onOpenModal);
    };
  }, [clientId, allowDemo]);

  useEffect(() => {
    if (user || !clientId || !gsiBtnRef.current) return;

    const initGsi = () => {
      if (!window.google?.accounts?.id || !gsiBtnRef.current) return false;
      window.google.accounts.id.initialize({
        client_id: clientId,
        auto_select: false,
        callback: async ({ credential }) => {
          setLoading(true);
          setError('');
          try {
            const res = await fetch('/api/auth/google', {
              method: 'POST',
              headers: { 'Content-Type': 'application/json' },
              body: JSON.stringify({ credential }),
            });
            const data = await res.json();
            if (!res.ok) throw new Error(data.error || 'Google sign-in failed');
            setAuthState({ user: data.user, sessionToken: data.sessionToken });
          } catch (e) {
            setError(e instanceof Error ? e.message : 'Sign-in error');
          } finally {
            setLoading(false);
          }
        },
      });
      gsiReadyRef.current = true;
      gsiBtnRef.current.innerHTML = '';
      window.google.accounts.id.renderButton(gsiBtnRef.current, {
        theme: 'outline',
        size: 'medium',
        text: 'signin_with',
        shape: 'pill',
      });
      return true;
    };

    if (!initGsi()) {
      let attempts = 0;
      const timer = setInterval(() => {
        attempts += 1;
        if (initGsi()) {
          clearInterval(timer);
        } else if (attempts >= 20) {
          // ~6s: GSI script blocked/offline — tell the user instead of an empty gap.
          clearInterval(timer);
          setError('Google Sign-In failed to load. Check your connection and reload.');
        }
      }, 300);
      return () => clearInterval(timer);
    }
  }, [user, clientId]);

  const handleSignOut = () => {
    // Stop Google from silently re-selecting the account on the next prompt.
    try {
      window.google?.accounts?.id?.disableAutoSelect?.();
    } catch {
      // GSI script may not be loaded; local sign-out still applies.
    }
    signOut();
  };

  const handleDemoSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError('');
    setLoading(true);
    try {
      const res = await fetch('/api/auth/google', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          demoMode: true,
          name: demoName,
          email: demoEmail,
        }),
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error || 'Sign-in failed');
      setAuthState({ user: data.user, sessionToken: data.sessionToken });
      setShowDemoModal(false);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Sign-in failed');
    } finally {
      setLoading(false);
    }
  };

  if (user) {
    return (
      <div className="flex items-center gap-3 text-sm">
        <span className="hidden md:inline-flex items-center px-2.5 py-1 rounded-full text-xs font-semibold bg-emerald-500/15 text-emerald-600 dark:text-emerald-400 border border-emerald-500/30">
          Progress: {completedCount}/{CURRICULUM_LESSONS.length}
        </span>
        <div className="flex items-center gap-2 px-2.5 py-1 rounded-full border border-tk-elements-app-borderColor bg-tk-elements-app-backgroundColor">
          {user.picture ? (
            <img src={user.picture} alt={user.name} className="w-5 h-5 rounded-full" />
          ) : (
            <span className="w-5 h-5 rounded-full bg-blue-600 text-white text-xs font-bold flex items-center justify-center">
              {user.name.charAt(0).toUpperCase()}
            </span>
          )}
          <span className="font-medium max-w-[160px] truncate" title={user.email}>
            {user.email}
          </span>
        </div>
        <button
          type="button"
          onClick={handleSignOut}
          className="px-2.5 py-1 rounded-md text-xs font-medium border border-tk-elements-app-borderColor hover:bg-red-500/10 hover:text-red-500 transition-colors cursor-pointer"
        >
          Sign out
        </button>
      </div>
    );
  }

  return (
    <div className="flex items-center gap-2">
      {error && <span className="text-xs text-red-500">{error}</span>}
      {clientId ? (
        <div ref={gsiBtnRef} />
      ) : allowDemo ? (
        <button
          type="button"
          onClick={() => setShowDemoModal(true)}
          className="inline-flex items-center gap-2 px-3 py-1.5 rounded-full text-xs font-semibold bg-white text-slate-800 border border-slate-300 shadow-sm hover:bg-slate-50 cursor-pointer"
        >
          <svg className="w-4 h-4" viewBox="0 0 24 24">
            <path
              fill="#4285F4"
              d="M23.745 12.27c0-.7-.06-1.4-.19-2.07H12v4.51h6.6c-.29 1.52-1.14 2.82-2.4 3.68v3.05h3.88c2.27-2.09 3.665-5.17 3.665-9.17Z"
            />
            <path
              fill="#34A853"
              d="M12 24c3.24 0 5.95-1.08 7.93-2.91l-3.88-3.05c-1.08.72-2.45 1.16-4.05 1.16-3.12 0-5.77-2.11-6.72-4.96H1.29v3.14C3.26 21.3 7.31 24 12 24Z"
            />
            <path
              fill="#FBBC05"
              d="M5.28 14.24c-.24-.72-.38-1.49-.38-2.24s.14-1.52.38-2.24V6.62H1.29C.47 8.24 0 10.06 0 12s.47 3.76 1.29 5.38l3.99-3.14Z"
            />
            <path
              fill="#EA4335"
              d="M12 4.75c1.77 0 3.35.61 4.6 1.8l3.42-3.42C17.95 1.19 15.24 0 12 0 7.31 0 3.26 2.7 1.29 6.62l3.99 3.14c.95-2.85 3.6-4.96 6.72-4.96Z"
            />
          </svg>
          Sign in with Google
        </button>
      ) : (
        <span className="text-xs text-amber-500 font-medium">Set PUBLIC_GOOGLE_CLIENT_ID</span>
      )}

      {showDemoModal && (
        <div className="fixed inset-0 z-[9999] flex items-center justify-center bg-black/60 backdrop-blur-sm p-4">
          <div className="w-full max-w-md rounded-xl bg-white dark:bg-slate-900 text-slate-900 dark:text-slate-100 border border-slate-200 dark:border-slate-700 shadow-2xl p-6">
            <div className="flex items-center justify-between mb-3">
              <h2 className="text-lg font-bold">Sign in with Google Account</h2>
              <button
                type="button"
                onClick={() => setShowDemoModal(false)}
                className="text-slate-400 hover:text-slate-600 text-lg font-bold cursor-pointer"
              >
                ×
              </button>
            </div>
            <p className="text-xs text-slate-500 dark:text-slate-400 mb-4">
              Local dev Google Auth mode (set <code className="px-1 py-0.5 bg-slate-100 dark:bg-slate-800 rounded">PUBLIC_GOOGLE_CLIENT_ID</code> in <code className="px-1 py-0.5 bg-slate-100 dark:bg-slate-800 rounded">.env</code> for live Google OAuth). Your Google email will be used to track progress and watermark your final PDF report.
            </p>
            <form onSubmit={handleDemoSubmit} className="space-y-3">
              <div>
                <label className="block text-xs font-semibold mb-1">Full Name</label>
                <input
                  type="text"
                  required
                  placeholder="e.g. Alex Student"
                  value={demoName}
                  onChange={(e) => setDemoName(e.target.value)}
                  className="w-full px-3 py-2 rounded-lg border border-slate-300 dark:border-slate-700 bg-transparent text-sm"
                />
              </div>
              <div>
                <label className="block text-xs font-semibold mb-1">Google Email</label>
                <input
                  type="email"
                  required
                  placeholder="e.g. alex.student@gmail.com"
                  value={demoEmail}
                  onChange={(e) => setDemoEmail(e.target.value)}
                  className="w-full px-3 py-2 rounded-lg border border-slate-300 dark:border-slate-700 bg-transparent text-sm"
                />
              </div>
              {error && <p className="text-xs text-red-500">{error}</p>}
              <div className="flex justify-end gap-2 pt-2">
                <button
                  type="button"
                  onClick={() => setShowDemoModal(false)}
                  className="px-3 py-1.5 rounded-lg text-xs font-medium border border-slate-300 dark:border-slate-700 cursor-pointer"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  disabled={loading}
                  className="px-4 py-1.5 rounded-lg text-xs font-semibold bg-blue-600 text-white hover:bg-blue-700 disabled:opacity-50 cursor-pointer"
                >
                  {loading ? 'Signing in...' : 'Continue with Google'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
}
