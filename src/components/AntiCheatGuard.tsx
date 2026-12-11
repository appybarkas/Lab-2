import { useEffect, useRef, useState } from 'react';
import { getAuthState, type ClientUser } from '../lib/client-auth';
import { consumeIntentionalExit, enterAppFullscreen, isFullscreen } from '../lib/fullscreen';

/**
 * Anti-cheat guard, active only while a student is logged in.
 *
 * Blocks (preventDefault + blur/warning overlay):
 *  - Esc key, and exiting fullscreen (browsers reserve Esc to leave
 *    fullscreen, so that case is detected via `fullscreenchange`)
 *  - Ctrl/Cmd+C (copy) and Ctrl/Cmd+V (paste), plus copy/paste/cut events
 *  - PrintScreen key (where the browser/OS delivers it to the page)
 *  - Right-click context menu
 *
 * Honest limits: a web page cannot stop OS-level screenshots (e.g. Win+Shift+S,
 * phone cameras) or keys the browser never delivers to the page. This is a
 * deterrent for in-page cheating, not DRM.
 */
export function AntiCheatGuard() {
  const [user, setUser] = useState<ClientUser | null>(null);
  const [violation, setViolation] = useState<string | null>(null);
  const wasFullscreenRef = useRef(false);

  useEffect(() => {
    const sync = () => setUser(getAuthState().user);
    sync();
    window.addEventListener('tk-auth-changed', sync);
    return () => window.removeEventListener('tk-auth-changed', sync);
  }, []);

  useEffect(() => {
    if (!user) return;

    const trigger = (message: string) => {
      setViolation((prev) => prev ?? message);
    };

    const onKeyDown = (e: KeyboardEvent) => {
      const mod = e.ctrlKey || e.metaKey;
      if (e.key === 'Escape' || e.code === 'Escape') {
        e.preventDefault();
        trigger('The Esc key is disabled during the lab. Press "Continue" to return to full screen.');
      } else if (e.key === 'PrintScreen' || e.code === 'PrintScreen') {
        e.preventDefault();
        trigger('Screenshots (PrintScreen) are not allowed during the lab.');
      } else if (mod && (e.code === 'KeyC' || e.key.toLowerCase() === 'c')) {
        e.preventDefault();
        trigger('Copying (Ctrl+C) is disabled during the lab.');
      } else if (mod && (e.code === 'KeyV' || e.key.toLowerCase() === 'v')) {
        e.preventDefault();
        trigger('Pasting (Ctrl+V) is disabled during the lab. Please type your code yourself.');
      }
    };

    const onContextMenu = (e: MouseEvent) => {
      e.preventDefault();
      trigger('Right-click is disabled during the lab.');
    };

    const onCopyPaste = (e: ClipboardEvent) => {
      e.preventDefault();
      trigger(
        e.type === 'paste'
          ? 'Pasting is disabled during the lab. Please type your code yourself.'
          : 'Copying is disabled during the lab.'
      );
    };

    const onFullscreenChange = () => {
      const nowFullscreen = isFullscreen();
      if (wasFullscreenRef.current && !nowFullscreen) {
        // Deliberate exit via the Exit button: not a violation.
        if (consumeIntentionalExit()) {
          wasFullscreenRef.current = nowFullscreen;
          return;
        }
        trigger('You exited full-screen mode. Full screen is required during the lab — press "Continue" to return.');
      }
      wasFullscreenRef.current = nowFullscreen;
    };

    wasFullscreenRef.current = isFullscreen();
    window.addEventListener('keydown', onKeyDown, true);
    window.addEventListener('contextmenu', onContextMenu, true);
    window.addEventListener('copy', onCopyPaste, true);
    window.addEventListener('paste', onCopyPaste, true);
    window.addEventListener('cut', onCopyPaste, true);
    document.addEventListener('fullscreenchange', onFullscreenChange);
    return () => {
      window.removeEventListener('keydown', onKeyDown, true);
      window.removeEventListener('contextmenu', onContextMenu, true);
      window.removeEventListener('copy', onCopyPaste, true);
      window.removeEventListener('paste', onCopyPaste, true);
      window.removeEventListener('cut', onCopyPaste, true);
      document.removeEventListener('fullscreenchange', onFullscreenChange);
    };
  }, [user]);

  if (!user || !violation) return null;

  const handleContinue = async () => {
    setViolation(null);
    // This click is a genuine user gesture, so fullscreen re-entry is allowed.
    await enterAppFullscreen();
  };

  return (
    <div
      className="fixed inset-0 z-[9997] flex items-center justify-center bg-black/70 p-4"
      style={{ backdropFilter: 'blur(16px)', WebkitBackdropFilter: 'blur(16px)' }}
      role="alertdialog"
      aria-modal="true"
      aria-label="Warning"
    >
      <div className="w-full max-w-md rounded-2xl bg-white dark:bg-slate-900 text-slate-900 dark:text-slate-100 border-2 border-red-500 shadow-2xl p-6 text-center">
        <div className="text-4xl mb-2" aria-hidden="true">
          ⚠️
        </div>
        <h2 className="text-lg font-bold text-red-600 dark:text-red-400 m-0">Warning</h2>
        <p className="text-sm mt-3 mb-1">{violation}</p>
        <p className="text-xs text-slate-500 dark:text-slate-400 mt-1">
          Your screen has been blurred. Repeated violations may be reported to your instructor.
        </p>
        <button
          type="button"
          onClick={handleContinue}
          className="mt-4 px-5 py-2 rounded-lg text-sm font-semibold bg-red-600 text-white hover:bg-red-700 cursor-pointer"
        >
          I Understand — Continue
        </button>
      </div>
    </div>
  );
}