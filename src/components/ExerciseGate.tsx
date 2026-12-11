import { useEffect, useRef, useState } from 'react';
import tutorialStore from 'tutorialkit:store';
import {
  clearDraft,
  FREE_ATTEMPTS,
  getAttemptCount,
  getAuthState,
  getCompletedLessonIds,
  getDraft,
  markLessonCompleted,
  penaltyForAttempts,
  recordAttempt,
  saveDraft,
  type ClientUser,
} from '../lib/client-auth';
import { CURRICULUM_LESSONS, getLessonIndexById } from '../lib/curriculum';
import { evaluateExercise, type TestResult } from '../lib/exercise-tests';

interface Props {
  lessonId: string;
}

export function ExerciseGate({ lessonId }: Props) {
  const [user, setUser] = useState<ClientUser | null>(null);
  const [completed, setCompleted] = useState(false);
  const [attempts, setAttempts] = useState(0);
  const [result, setResult] = useState<TestResult | null>(null);
  const restoredRef = useRef<string | null>(null);

  const lessonIdx = getLessonIndexById(lessonId);
  const nextLesson = lessonIdx >= 0 && lessonIdx < CURRICULUM_LESSONS.length - 1
    ? CURRICULUM_LESSONS[lessonIdx + 1]
    : null;

  const sync = () => {
    const auth = getAuthState();
    setUser(auth.user);
    if (auth.user) {
      const done = getCompletedLessonIds(auth.user.sub).includes(lessonId);
      setCompleted(done);
      setAttempts(getAttemptCount(auth.user.sub, lessonId));
    } else {
      setCompleted(false);
      setAttempts(0);
    }
  };

  useEffect(() => {
    sync();
    window.addEventListener('tk-auth-changed', sync);
    window.addEventListener('tk-progress-changed', sync);
    return () => {
      window.removeEventListener('tk-auth-changed', sync);
      window.removeEventListener('tk-progress-changed', sync);
    };
  }, [lessonId]);

  // Restore this student's saved draft for this lesson once the lesson files
  // have loaded into the editor (so exiting/rejoining resumes half-written code).
  useEffect(() => {
    if (!user) return;
    const key = `${user.sub}:${lessonId}`;
    if (restoredRef.current === key) return;
    const unsubscribe = tutorialStore.lessonFullyLoaded.subscribe((loaded) => {
      if (!loaded || restoredRef.current === key) return;
      restoredRef.current = key;
      const draft = getDraft(user.sub, lessonId);
      if (draft) {
        for (const [path, content] of Object.entries(draft)) {
          try {
            tutorialStore.updateFile(path, content);
          } catch {
            // File may not exist in this lesson anymore; skip it.
          }
        }
      }
    });
    return () => {
      if (typeof unsubscribe === 'function') unsubscribe();
    };
  }, [user, lessonId]);

  // Autosave the draft locally every few seconds, on page hide, and on unmount
  // (lesson switch / exit), so unfinished code survives leaving the lab.
  useEffect(() => {
    if (!user) return;
    const save = () => {
      try {
        saveDraft(user.sub, lessonId, tutorialStore.takeSnapshot().files);
      } catch {
        // Editor not ready yet; next tick will save.
      }
    };
    const interval = setInterval(save, 4000);
    window.addEventListener('pagehide', save);
    return () => {
      clearInterval(interval);
      window.removeEventListener('pagehide', save);
      save();
    };
  }, [user, lessonId]);

  const handleEvaluate = () => {
    if (!user) return;
    // Each Run & Evaluate before passing counts as one turn ("attempt").
    // More than FREE_ATTEMPTS (3) turns deducts 0.1 marks per extra turn
    // from the final score — the student is notified below immediately.
    if (!completed) {
      setAttempts(recordAttempt(user.sub, lessonId));
    }
    const snapshot = tutorialStore.takeSnapshot();
    const res = evaluateExercise(lessonId, snapshot.files);
    setResult(res);
    if (res.passed) {
      markLessonCompleted(lessonId);
      clearDraft(user.sub, lessonId);
      setCompleted(true);
    }
  };

  const excessAttempts = Math.max(0, attempts - FREE_ATTEMPTS);
  const attemptPenalty = penaltyForAttempts(attempts);

  return (
    <div className="my-6 rounded-xl border border-slate-300 dark:border-slate-700 bg-slate-50 dark:bg-slate-900/70 p-4 shadow-sm">
      <div className="flex flex-wrap items-center justify-between gap-3 mb-3">
        <div>
          <h3 className="text-sm font-bold text-slate-900 dark:text-slate-100 m-0">
            Exercise Evaluation Gate
          </h3>
          <p className="text-xs text-slate-500 dark:text-slate-400 m-0 mt-0.5">
            Pass all checks below to unlock the next lesson. You get {FREE_ATTEMPTS} free
            attempts per exercise — every extra attempt deducts 0.1 marks from your final score.
          </p>
        </div>
        {completed && (
          <span className="inline-flex items-center px-2.5 py-1 rounded-full text-xs font-bold bg-emerald-500/15 text-emerald-600 dark:text-emerald-400 border border-emerald-500/30">
            ✓ Completed
          </span>
        )}
      </div>

      {!user ? (
        <div className="rounded-lg border border-amber-400/50 bg-amber-500/10 p-3 flex flex-wrap items-center justify-between gap-3">
          <div className="text-xs text-amber-800 dark:text-amber-200 font-medium">
            Google Sign-In is required to run and submit coding exercises.
          </div>
          <button
            type="button"
            onClick={() => window.dispatchEvent(new CustomEvent('tk-open-google-login'))}
            className="px-3 py-1.5 rounded-lg text-xs font-semibold bg-blue-600 text-white hover:bg-blue-700 cursor-pointer"
          >
            Sign in with Google
          </button>
        </div>
      ) : (
        <div className="space-y-3">
          <div className="flex flex-wrap items-center gap-2">
            <button
              type="button"
              onClick={handleEvaluate}
              className="px-4 py-2 rounded-lg text-xs font-bold bg-blue-600 text-white hover:bg-blue-700 transition-colors cursor-pointer"
            >
              Run &amp; Evaluate Exercise
            </button>
            {completed && nextLesson && (
              <a
                href={nextLesson.path}
                className="px-4 py-2 rounded-lg text-xs font-bold bg-emerald-600 text-white hover:bg-emerald-700 transition-colors no-underline"
              >
                Next Lesson: {nextLesson.title} →
              </a>
            )}
            <span className="text-xs text-slate-500 dark:text-slate-400">
              Attempts used: <strong>{attempts}</strong>
              {attempts > 0 && attempts <= FREE_ATTEMPTS && ` (${FREE_ATTEMPTS - attempts} free left)`}
            </span>
          </div>

          {excessAttempts > 0 && (
            <div className="rounded-lg border border-amber-400/60 bg-amber-500/15 text-amber-800 dark:text-amber-200 p-3 text-xs font-semibold">
              ⚠ Excess attempts: you have used {attempts} attempts on this exercise (
              {excessAttempts} over the {FREE_ATTEMPTS} free attempts).{' '}
              {attemptPenalty.toFixed(1)} marks will be deducted from your final score for this
              exercise. Every further attempt deducts another 0.1 marks.
            </div>
          )}

          {result && (
            <div className="space-y-1.5 pt-2 border-t border-slate-200 dark:border-slate-800">
              {result.checks.map((c, idx) => (
                <div
                  key={idx}
                  className={`flex items-start justify-between gap-2 text-xs px-2.5 py-1.5 rounded-md ${
                    c.ok
                      ? 'bg-emerald-500/10 text-emerald-700 dark:text-emerald-300'
                      : 'bg-red-500/10 text-red-700 dark:text-red-300'
                  }`}
                >
                  <span className="font-semibold">
                    {c.ok ? '✓' : '✗'} {c.name}
                  </span>
                  <span className="opacity-85 font-mono text-[11px]">{c.message}</span>
                </div>
              ))}
            </div>
          )}
        </div>
      )}
    </div>
  );
}
