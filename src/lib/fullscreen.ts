/**
 * Fullscreen helpers.
 *
 * Browsers only allow entering fullscreen from a user gesture (click/keypress)
 * and reserve the Esc key for exiting fullscreen — a page cannot intercept
 * Esc to *stay* in fullscreen. `enterAppFullscreen()` therefore best-effort
 * requests fullscreen and callers handle rejection (e.g. retry on the next
 * click). Exiting fullscreen is detected via `fullscreenchange` by
 * AntiCheatGuard.
 */
export function isFullscreen(): boolean {
  if (typeof document === 'undefined') return false;
  const doc = document as Document & { webkitFullscreenElement?: Element | null };
  return Boolean(document.fullscreenElement || doc.webkitFullscreenElement);
}

export async function enterAppFullscreen(): Promise<boolean> {
  if (typeof document === 'undefined' || isFullscreen()) return isFullscreen();
  try {
    const el = document.documentElement as HTMLElement & {
      webkitRequestFullscreen?: () => Promise<void> | void;
    };
    if (el.requestFullscreen) {
      await el.requestFullscreen();
    } else if (el.webkitRequestFullscreen) {
      await el.webkitRequestFullscreen();
    }
    return isFullscreen();
  } catch {
    // Not allowed (no user gesture / iframe permissions) — caller can retry
    // on the next genuine click, e.g. the "Continue" button after a warning.
    return false;
  }
}

export async function exitAppFullscreen(): Promise<void> {
  try {
    if (document.fullscreenElement) await document.exitFullscreen();
  } catch {
    // ignore
  }
}

const INTENTIONAL_EXIT_KEY = 'tk_intentional_exit';

/**
 * Marks the next fullscreen exit as deliberate (the Exit button), so
 * AntiCheatGuard does not treat it as a violation. Set this BEFORE calling
 * exitAppFullscreen(); consumed once by the guard's fullscreenchange handler.
 */
export function markIntentionalExit(): void {
  try {
    sessionStorage.setItem(INTENTIONAL_EXIT_KEY, '1');
  } catch {
    // ignore
  }
}

export function consumeIntentionalExit(): boolean {
  try {
    const value = sessionStorage.getItem(INTENTIONAL_EXIT_KEY);
    if (value) {
      sessionStorage.removeItem(INTENTIONAL_EXIT_KEY);
      return true;
    }
  } catch {
    // ignore
  }
  return false;
}
