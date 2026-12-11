# AGENTS.md — Interactive Lab / Tutorial Web App Template

This file is the operating manual for this codebase. It is written so a human
or an AI agent can (a) understand the core architecture quickly, and
(b) reuse this app as a template to build **new** interactive tutorial/lab
web applications (different subject, different lessons, different projects)
by following the checklists in §10–§11.

**How to use this file**

1. Read §1–§9 to understand what exists and why.
2. To add teaching content, follow **§10 (Adding a Lesson)**.
3. To add a graded lab/project exercise, follow **§11 (Adding a Lab Exercise)**.
4. Before finishing any change, run the verification checklist in §13.

---

## 1. Core architecture

### Stack

| Layer | Technology |
|---|---|
| Framework | Astro 4 (hybrid output: static lesson pages + server API routes), `@astrojs/node` adapter |
| Tutorial engine | TutorialKit (`@tutorialkit/astro`, `@tutorialkit/runtime`, `@tutorialkit/react`) — renders lessons, sidebar, editor, terminal, preview |
| Code execution | WebContainer (in-browser Node.js) via TutorialKit — student code runs client-side in a sandboxed container |
| UI islands | React components hydrated with `client:load` inside MDX lessons |
| Styling | UnoCSS (`uno.config.ts`) + Tailwind-style utility classes |
| Auth | Google Identity Services (real) or a dummy email-only flow (demo); HMAC-signed session tokens (`src/lib/server-crypto.ts`) |
| Server grading | Playwright (headless Chromium) for project grading; `pdf-lib` for watermarked PDF reports |
| Deploy | Vercel (see `vercel.json`); env vars in `.env` locally / Vercel dashboard in production |

### Runtime flow

1. Student opens the site → **login screen** (full-screen overlay) blocks the app until sign-in succeeds.
2. Sign-in (real Google or dummy) → server issues a signed session token → client stores it in `localStorage` → app requests **fullscreen**. The student’s **name and roll number** are collected at login (dummy flow) or in a one-time profile step (real Google flow) and baked into the signed session — they are printed on the PDF report.
3. Student works through lessons in order. Each lesson page is a TutorialKit page: MDX content on the left, WebContainer editor/terminal/preview on the right.
4. Each lesson ends with an **ExerciseGate**: the student clicks “Run & Evaluate”, their editor files are snapshotted and checked in the browser (`src/lib/exercise-tests.ts`). Passing marks the lesson complete and unlocks the next one. Every evaluation counts as an **attempt (“turn”)**: 3 free attempts per exercise, then **−0.1 marks per extra attempt** (summed over all exercises, deducted from the final project score; the student is notified immediately — see §7).
5. Project lessons use a **server-side grader** (Playwright) that returns a signed grade token (raw score, attempts penalty, final score); the student then downloads a **watermarked, non-editable PDF report** containing identity (name, roll number, email), timestamps, grading breakdown, attempts/penalty breakdown, file structure, and the full submitted source code.
6. Downloading the PDF = **final submission**: all local state for that student is wiped from the device.

### Directory map

```
src/
  content/tutorial/        Lesson content (parts → chapters → lessons), see §3
  components/
    GoogleAuthBar.tsx      Login screen, top-bar auth UI, dummy login, Exit button
    AntiCheatGuard.tsx     Blocks Esc/copy/paste/right-click/PrintScreen while logged in
    ExerciseGate.tsx       Per-lesson exercise evaluation UI + draft autosave/restore
    CalculatorGrader.tsx   Project grader UI + PDF download + clear-on-submit
    CustomTopBar.astro     Top bar shell (hosts GoogleAuthBar)
    CustomHeadTags.astro   Redirects locked lessons to the furthest unlocked lesson
  lib/
    curriculum.ts          SINGLE SOURCE OF TRUTH for lesson order/gating (§4)
    exercise-tests.ts      In-browser exercise checks, one case per lessonId (§7)
    client-auth.ts         Session + progress + draft storage in localStorage (§5, §8)
    server-crypto.ts       HMAC sign/verify for session tokens, grade tokens, PDF hashes
    fullscreen.ts          Fullscreen helpers + intentional-exit flag
    playwright-grader.ts   Server-side project grading (headless Chromium)
    pdf-report.ts          Watermarked PDF generation
  pages/api/
    auth/google.ts         Google ID-token verification + dummy login endpoint
    auth/profile.ts        Attach roll number/name to a signed session (re-issues token)
    grade-calculator.ts    Authenticated project grading endpoint (+ attempts penalty)
    generate-report.ts     Authenticated PDF report endpoint (grade token + source files)
  templates/default/       Default WebContainer template files
```

---

## 2. Rendering model (important)

- Lesson pages are **prerendered static HTML**; API routes are **server** (`export const prerender = false`).
- Interactive pieces are React islands (`client:load`) embedded in MDX or Astro layouts.
- Student code never runs on the server for normal lessons — it runs in the browser WebContainer. Only project grading runs student code server-side, inside Playwright’s headless Chromium, from files the client sends.
- Because pages are static, **any secret or answer placed in client code or static assets is public**. This drives the “no solutions” rule in §3.

---

## 3. Content system: parts, chapters, lessons

Content lives in `src/content/tutorial/` with a strict three-level hierarchy:

```
tutorial/
  meta.md                                  (site meta)
  1-<part-slug>/
    meta.md                                type: part
    1-<chapter-slug>/
      meta.md                              type: chapter
      1-<lesson-slug>/
        content.mdx                        type: lesson (frontmatter, see below)
        _files/                            STARTER files shown in the editor
        _solution/                         reference solution — NEVER shipped (see below)
```

Rules:

- **Directory numeric prefixes define sidebar order** (`1-…`, `2-…`, `3-…`). Renaming/moving a directory changes its URL and sidebar position.
- **Lesson frontmatter** (`content.mdx`):
  ```mdx
  ---
  type: lesson
  title: My Lesson Title
  focus: /main.js        # file opened in the editor first
  ---
  import { ExerciseGate } from '../../../../../components/ExerciseGate';
  ```
- **ExerciseGate import depth matters.** The relative import must climb from the lesson folder to `src/components/`. Count the levels: a lesson at `tutorial/<part>/<chapter>/<lesson>/content.mdx` needs **five** `../` (`../../../../../components/ExerciseGate`). If you change nesting depth, recount — a wrong depth breaks the build.
- **`_files/` = starter code.** This is what the student starts from. Keep it incomplete but runnable; put TODOs where the work goes.
- **`_solution/` = reference answers. NEVER ship them.** TutorialKit would otherwise expose solution files to students (there is no per-user hiding). This template deliberately does **not** create `_solution/` folders for lessons, and the build must contain zero `*solution*` files in `dist/`. If you keep solutions for instructors, store them **outside** `src/content/` (e.g. a private repo/folder) — never inside the tutorial tree.
- The MDX body teaches first, then ends with the exercise instructions and `<ExerciseGate client:load lessonId="<lesson-id>" />`. The `lessonId` must match `curriculum.ts` and `exercise-tests.ts` exactly.

### Beginner-first, informative lessons (mandatory standard)

**Audience: students with no prior knowledge of the topic.** Assume the reader has never programmed (or never seen HTML/CSS/JavaScript) before. Every lesson must be followable standalone, without outside help, videos, or prior lessons’ jargon. Terse “definition + one snippet + exercise” lessons (the original 24–41-line lessons) are **below standard** — when creating or touching a lesson, bring it up to this standard in the same change.

Required lesson structure, in order:

1. **The big picture (why it matters)** — one short plain-English paragraph: what this topic is, what problem it solves, and an everyday analogy (e.g. a variable is a labelled box; a function is a recipe/machine). Never open with syntax.
2. **Words to know first** — define *every* new term in plain English on first use (variable, value, expression, boolean, parameter, argument, return, array, index, object, property, DOM, element, selector, event, callback, asynchronous, promise, …). No unexplained jargon or acronyms; if a term is needed later, define it here or at first use.
3. **Step-by-step worked example(s)** — small, runnable examples *before* abstract rules, each with its expected output shown, walked through line by line (“this line does X, so now Y”). Examples must use different names/values from the exercise — teaching examples are fine, exercise solutions are not (§3 “no solutions” rule still applies in full).
4. **How to run and check your work** — where the code goes (editor file/preview/terminal), how to run it, how to read `console.log` output, and how the ExerciseGate works (Run & Evaluate, checks list, 3 free attempts then −0.1 per extra attempt, §7).
5. **Common beginner mistakes** — the 3–5 errors beginners actually hit on this topic (e.g. `=` vs `===`, forgetting `return`, off-by-one, wrong id, script running before the element exists) and how to fix each.
6. **Quick recap** — a short “you can now …” checklist of what was learned.
7. **Coding Exercise** — exact requirements (aligned with `_files/` starter and `exercise-tests.ts`), ending with `<ExerciseGate client:load lessonId="<lesson-id>" />`.

Style rules:

- Short sentences, one idea at a time; examples before rules; define before use; build up gradually within the lesson.
- Wrap all code, tags, and symbols in backticks or fenced blocks (MDX-safe: no raw `<tag>` or `{` in prose).
- Length: substantially expanded vs. the original terse lessons (typically 100+ lines) — but no padding/fluff; every paragraph must teach something. Project lessons follow the same structure, plus what the finished piece should look/sound like and how each part connects to the next step.
- Keep frontmatter, ExerciseGate import depth, `lessonId`, and exercise requirements exactly aligned with `curriculum.ts`, `_files/`, and `exercise-tests.ts` when enriching a lesson — enrich the *teaching*, never silently change what is asked.

**Beginner test (apply before finishing):** could a student with zero knowledge of this topic read only this lesson, explain the idea back in their own words, and start the exercise without searching the web? If not, the lesson is not done.

Current curriculum (16 lessons): JavaScript Fundamentals (Variables → Operators → Conditionals → Loops → Functions → Arrow Functions → Arrays → Objects → DOM → **Adding JavaScript to HTML** (script tag → external file, taught right after the DOM lesson) → Promises → Async/Await), then Calculator App Project (HTML → CSS → JS+Grade+PDF).

---

## 4. Curriculum, gating, and progress

- **`src/lib/curriculum.ts` is the single source of truth** for lesson order. `CURRICULUM_LESSONS` is an ordered array of `{ id, path, title, part }`.
  - Array order = unlock order: lesson *N* is unlocked only when all previous lessons are completed (`isLessonUnlocked` in `client-auth.ts`).
  - `title` strings are manually numbered (`'1. …'`, `'2. …'`). **When inserting/moving lessons, renumber all titles.**
  - `path` must exactly match the content directory URL.
- **Gating enforcement:** `CustomHeadTags.astro` redirects a student who opens a locked lesson URL to their furthest unlocked lesson. `ExerciseGate` shows the “Next Lesson” button only after passing.
- **Progress storage:** completed lesson ids per student in `localStorage` under `tk_lesson_progress_v1_<sub>` (see §8). Progress is per-browser/per-device — there is no server-side progress database in this template.

---

## 5. Authentication

Two modes, selected by environment (see §9 for variables):

### Real Google sign-in (preferred)

- `PUBLIC_GOOGLE_CLIENT_ID` set → Google Identity Services button/prompt (`GoogleAuthBar.tsx`) → Google ID token → `POST /api/auth/google` verifies it server-side with `google-auth-library` (audience = Client ID, `email_verified === true`) → server signs a 24h session token (HMAC, `server-crypto.ts`) → client stores `{ user, sessionToken }`.
- The app **never sees or stores a Google password** — authentication happens entirely on Google’s domain; the app only receives the verified ID token.
- **Roll number:** Google provides name/email but no roll number, so after real-Google sign-in a blocking profile step (`GoogleAuthBar`, shown whenever the signed-in user has no `rollNo`) asks for full name + roll number → `POST /api/auth/profile` (session required) re-issues the token with `rollNo` baked in. The roll number is printed in the PDF report and watermark.

### Dummy login (demo/lab practice only)

- No Client ID + `PUBLIC_ALLOW_DUMMY_LOGIN=true` → a Google-style two-step flow: **email + full name + roll number entry → confirmation screen** (“Continue to Lab 2 with this account?”, showing name/email/roll no). **No password is collected, ever** — there is no password field anywhere in this flow. Name and roll number are **required** (roll number missing → server 400) and are signed into the session token for the PDF report.
- The card footer shows a very small disclaimer: “Demo login for lab practice — not a verified Google sign-in. No password is collected.”
- Anyone who types an email is signed in as that email (`sub` = `demo-<sha256(email)[:16]>`; display name = typed full name, falling back to the email prefix). This is **not** an identity check — use it only for practice/demo deployments. The legacy `PUBLIC_ALLOW_DEMO_GOOGLE_AUTH=true` flag enables the same flow in `npm run dev` only.
- If a real Client ID is configured later, real Google sign-in automatically takes precedence and the dummy flow hides.

### Session handling

- Client: `getAuthState()/setAuthState()/signOut()` in `client-auth.ts`; stored under `tk_google_auth_v1`; expired sessions (24h) are dropped client-side too.
- Server: API routes require `Authorization: Bearer <sessionToken>` and verify with `verifyPayload()`; invalid/expired → `401`.
- Cross-component sync uses window events: `tk-auth-changed`, `tk-progress-changed`, `tk-open-google-login`.

---

## 6. Lab experience: login screen, fullscreen, anti-cheat, Exit

- **Login screen first:** unauthenticated visitors see a full-screen login overlay (`GoogleAuthBar`) covering the whole app; there is no close button.
- **Fullscreen after login:** sign-in best-effort requests fullscreen (`src/lib/fullscreen.ts`). Browsers require a user gesture and reserve **Esc** for exiting fullscreen — a page cannot intercept Esc to *stay* in fullscreen, so exit is detected via `fullscreenchange`.
- **Anti-cheat guard** (`AntiCheatGuard.tsx`, active only while logged in): blocks Esc, Ctrl/Cmd+C, Ctrl/Cmd+V, PrintScreen, right-click, and copy/paste/cut events; shows a blurred warning overlay with a “Continue” button (the click re-enters fullscreen). Honest limit: a web page cannot block OS screenshots (Win+Shift+S, phone cameras) — this is a deterrent, not DRM.
- **Exit button** (top bar, signed-in state): confirm dialog → sets the intentional-exit flag (`markIntentionalExit`) → exits fullscreen → signs out. `AntiCheatGuard` consumes that flag so a deliberate Exit does **not** trigger the warning. Progress/drafts are preserved (see §8).

---

## 7. Exercises and grading

### Per-lesson exercises (in-browser)

- UI: `ExerciseGate.tsx`. On “Run & Evaluate” it snapshots the editor files (`tutorialStore.takeSnapshot().files`) and calls `evaluateExercise(lessonId, files)` from `src/lib/exercise-tests.ts`.
- `evaluateExercise` is a **synchronous** switch on `lessonId`. Each case returns `{ passed, checks: [{ name, ok, message }] }`; `passed` = all checks ok. Passing calls `markLessonCompleted(lessonId)` and clears the lesson draft.
- Checking patterns used in this template:
  - **Behavioral:** execute student JS with `runJsModule(code, returnExpr)` (strips `import`/`export`, wraps in `new Function`) and assert return values, e.g. `calculate(6, 3, '+') === 9`.
  - **DOM:** build a fixture element, run the student’s setup function, simulate clicks, assert text content.
  - **Static source checks:** regex/includes on HTML/CSS/JS (e.g. `<script>` placement, `display: grid`). **Strip comments first** (`codeOnly`) so TODO comments in starter files can’t satisfy checks.
  - **Async topics (sync evaluator):** don’t await student promises. Assert thenables (`typeof result?.then === 'function'`), `AsyncFunction` constructor name for `async` functions, and source patterns (`new Promise`, `Promise.resolve`, `.then(` count, `\bawait\b` count, `try/catch`). Attach a no-op `.catch(() => {})` to any promise you create in tests to avoid unhandled rejections.
- Keep checks forgiving about formatting, strict about behavior. Every check needs a student-readable `message` explaining how to fix it.

### Attempts penalty (>3 turns ⇒ −0.1 per extra attempt)

- **Rule:** every coding exercise (lesson, assignment, project) allows **3 free attempts (“turns”)**. Each attempt beyond 3 deducts **0.1 marks**, per exercise, summed over all exercises and deducted from the final project score (`finalScore = max(0, rawScore − penalty)`, 1-decimal rounding). Constants: `FREE_ATTEMPTS = 3`, `PENALTY_PER_EXTRA_ATTEMPT = 0.1` in `src/lib/client-auth.ts` (mirrored server-side in `grade-calculator.ts` — keep in sync).
- **What counts as a turn:** each “Run & Evaluate” click in `ExerciseGate` **before the exercise passes** (re-running after passing does not count), and each “Grade” submission in `CalculatorGrader` (lessonId `calculator-js`).
- **Storage:** per-student/per-lesson counts in `localStorage` under `tk_attempts_v1_<sub>_<lessonId>` (`recordAttempt/getAttemptCount/getAllAttempts/penaltyForAttempts/getTotalPenalty` in `client-auth.ts`). Cleared on final submission with all other state (§8).
- **Student notification (immediate):** `ExerciseGate` shows “Attempts used: N (X free left)” and, once over the limit, an amber banner: *“Excess attempts: you have used N attempts (X over the 3 free attempts). Y.Y marks will be deducted…”*. `CalculatorGrader` shows the grading-attempt count, an excess-penalty banner after grading, and “Attempts penalty: −Y.Y → Final: Z / max” under the raw score.
- **Server application:** `CalculatorGrader` sends the attempts map with the grade request; `grade-calculator.ts` sanitizes it (positive ints, capped), computes `penalty`/`finalScore`, and signs all three (plus the attempts map) into the grade token. The raw Playwright score remains server-trusted; **attempt counts are client-reported by design** (like drafts/progress, they live in `localStorage`) — a determined student could tamper with them, so treat the penalty as a deterrent, not a security boundary. Never let the client send the score itself.
- Lesson completion is unaffected: passing an exercise still unlocks the next lesson regardless of attempts; the penalty only reduces the final project score in the PDF.

### Project exercises (server-side)

- UI pattern: `CalculatorGrader.tsx` — collect editor files, `POST` them to a grading endpoint with the session token (plus the attempts map, above).
- Server: `src/pages/api/grade-calculator.ts` verifies the session, then `playwright-grader.ts` loads the student’s HTML/CSS/JS in headless Chromium and scores criteria (points per criterion, total score).
- The grader returns a **signed grade token** (`signPayload` with a short-lived expiry) containing raw `score`, `penalty`, `finalScore`, `attempts`, criteria and `gradedAt`. The PDF endpoint (`generate-report.ts`) verifies that token — students cannot forge a grade or edit the report contents.
- PDF (`pdf-report.ts`, HTML → Playwright screenshot → permission-locked PDFKit document, every page watermarked with name/roll/email/final grade):
  - **Page 1 — report:** student name, **roll number**, Google email + subject ID, **graded timestamp** and **report-issued timestamp** (UTC), final-grade box (final score, with raw score − penalty when penalized), Playwright criteria table, **attempts & penalty breakdown table** (per exercise: attempts, excess, penalty; then project score − penalty = final score), completed-lessons badges, verification hash (covers roll number, raw score, penalty, final score, timestamps).
  - **Appendix pages:** a **file-structure page** (each submitted file with line/byte counts) followed by the **full submitted source code** of every file (line numbers, 50 lines/page, long lines hard-wrapped at 95 chars). `CalculatorGrader` sends the editor snapshot (`{path, content}` for .html/.css/.js) with the PDF request; `generate-report.ts` sanitizes it (≤20 files, ≤100k chars each) before rendering.
  - Downloading it is the submission event (see §8).

---

## 8. State persistence and submission clearing

All student state is **local to the browser** (`localStorage`), keyed by the user’s `sub`:

| Key pattern | Contents |
|---|---|
| `tk_google_auth_v1` | `{ user, sessionToken }` session (user includes name + `rollNo`) |
| `tk_lesson_progress_v1_<sub>` | array of completed lesson ids |
| `tk_draft_v1_<sub>_<lessonId>` | half-written editor files for a lesson (JSON) |
| `tk_attempts_v1_<sub>_<lessonId>` | attempt (“turn”) count for a lesson (integer string, §7 penalty) |

- **Drafts:** `ExerciseGate` autosaves the snapshot every 4s, on `pagehide`, and on unmount; on lesson load it restores the draft once `tutorialStore.lessonFullyLoaded` fires, via `tutorialStore.updateFile(path, content)` per file. Drafts clear when the exercise passes.
- **Exit/rejoin:** signing out (Exit button or Sign out) keeps progress + drafts, so the same student on the same browser resumes at the furthest unlocked lesson with their draft restored.
- **Final submission:** after a successful PDF download, `CalculatorGrader` calls `clearAllLocalState(sub)` — removes session, progress, all drafts, and all attempt counts for that student — so the next student on the device starts fresh. A “submitted” banner is shown.
- Limitation to document for instructors: state does **not** follow a student across devices/browsers, and clearing browser storage loses progress/drafts.

---

## 9. API routes and environment variables

### API routes (all `POST`, all require a valid session except auth)

| Route | Purpose |
|---|---|
| `/api/auth/google` | Verify Google ID token **or** dummy-login (email + name + roll number) → `{ user, sessionToken }` |
| `/api/auth/profile` | Session required; attach/update `rollNo` (+ name) and re-issue the session token |
| `/api/grade-calculator` | Grade project files in Playwright (+ attempts penalty) → `{ report, gradeToken }` |
| `/api/generate-report` | Verify grade token → watermarked PDF blob (report + file structure + source code) |

### Environment variables (see `.env.example`)

| Variable | Required | Notes |
|---|---|---|
| `PUBLIC_GOOGLE_CLIENT_ID` | For real Google login | OAuth Web client ID; add dev + production origins in Google Console |
| `PUBLIC_ALLOW_DUMMY_LOGIN` | For demo deployments | `true` enables email-only dummy login when no Client ID is set |
| `PUBLIC_ALLOW_DEMO_GOOGLE_AUTH` | Dev only (legacy) | Enables dummy login under `npm run dev` |
| `AUTH_SECRET` | **Required in production** | HMAC secret for sessions/grade tokens/PDF hashes; generate with `openssl rand -hex 32`. The app fails closed without it. |

`PUBLIC_*` variables are exposed to the client bundle at **build time** — changing them requires a rebuild/redeploy.

---

## 10. Instructions: Adding a Lesson

Use this for a new teaching unit with an in-browser exercise. Worked examples in this repo: `arrow-functions`, `promises`, `async-await`, `objects`.

1. **Create the content directory** under the right part/chapter, with the next numeric prefix:
   `src/content/tutorial/<part>/<chapter>/<n>-<lesson-slug>/`
   - New chapter? Add its `meta.md` (`type: chapter`, `title`) and renumber sibling chapter prefixes if inserting in the middle.
   - New part? Add `<part>/meta.md` (`type: part`, `title`) at the `tutorial/` root level.
2. **Write `content.mdx`:**
   - Frontmatter: `type: lesson`, `title`, `focus: /<main-file>`.
   - Import ExerciseGate with the correct relative depth (five `../` for part/chapter/lesson nesting): `import { ExerciseGate } from '../../../../../components/ExerciseGate';`
   - Teach to the **beginner-first standard in §3** (mandatory): big picture with analogy → words defined in plain English → step-by-step worked examples with expected output → how to run/check → common beginner mistakes → quick recap → “Coding Exercise” section listing exactly what to implement, ending with `<ExerciseGate client:load lessonId="<lesson-id>" />`. Assume zero prior knowledge; a terse definition-plus-snippet lesson is not acceptable.
3. **Write starter files in `_files/`** (e.g. `_files/main.js`): runnable skeleton with TODO comments and stub functions. The starter must fail the checks gracefully (no syntax errors). Do **not** put a completed solution here — and do not create `_solution/` in the tutorial tree (§3).
4. **Add the lesson to `src/lib/curriculum.ts`:** insert `{ id, path, title, part }` at the correct position in `CURRICULUM_LESSONS` and **renumber every title** to match the new order. `id` = the slug used by ExerciseGate/tests; `path` = the URL from the directory structure.
5. **Add tests in `src/lib/exercise-tests.ts`:** add `case '<lesson-id>': { … }` before `default`. Prefer behavioral checks via `runJsModule`; add source-pattern checks (on comment-stripped code) only for syntax the lesson is teaching (e.g. arrow `=>` count, `await` count). For async topics use the thenable/`AsyncFunction` patterns from §7.
6. **Verify:** `npm run build` passes; the new page returns HTTP 200; the sidebar shows it in the right position; completing the previous lesson unlocks it; the starter code fails checks with helpful messages and a correct implementation passes (test by temporarily pasting a solution into the editor locally — never commit it into `_files/`).

---

## 11. Instructions: Adding a Lab Exercise / Project

Use this for a multi-step graded project (like the Calculator) with server-side grading and a PDF report. A lab exercise is usually a sequence of lessons (§10) whose final lesson hosts the grader.

1. **Structure the project as lessons** under a new part (e.g. `2-<project-slug>/1-guided-<project>/…`), each lesson teaching/building one layer (HTML → CSS → JS logic), each with its own ExerciseGate where useful. The final lesson gets the grader UI.
2. **Build the grader UI component** (model: `CalculatorGrader.tsx`):
   - Sync auth state (`getAuthState`, `tk-auth-changed` listener); show a sign-in prompt when logged out (dispatch `tk-open-google-login`).
   - On “Grade”: `recordAttempt(user.sub, '<project-lesson-id>')` (one turn), snapshot editor files, send files **plus the attempts map** (`getAllAttempts`) with `Authorization: Bearer <sessionToken>`; render criteria, raw score, penalty and final score.
   - On “Download PDF”: `POST` the returned `gradeToken` **plus the source snapshot** (`files: [{path, content}]` for .html/.css/.js) to the report endpoint, download the blob, then call `clearAllLocalState(user.sub)` and show the submitted banner (submission = state wipe, §8).
3. **Write the server grader** (model: `playwright-grader.ts` + `grade-calculator.ts`):
   - Verify the session token first (`verifyPayload`); reject with 401 otherwise.
   - Load student files into headless Chromium (Playwright), run assertions per criterion, return `{ score, maxScore, criteria[], pageErrors }`.
   - Apply the attempts penalty (§7): sanitize the client-sent attempts map, `penalty = Σ max(0, attempts−3) × 0.1`, `finalScore = max(0, score − penalty)`.
   - Sign the result: `gradeToken = signPayload({ sub, email, score, maxScore, criteria, penalty, finalScore, attempts, gradedAt, exp })` with a short expiry. Never accept a client-sent score.
4. **Wire the PDF report** (model: `pdf-report.ts` + `generate-report.ts`):
   - Verify session **and** grade token; never trust client-sent scores/names (identity + roll number come from the verified session payload).
   - Render the PDF (HTML → screenshot → permission-locked PDFKit): page 1 with student name/roll number/email, graded + issued timestamps, criteria table, attempts/penalty breakdown and verification hash; appendix pages with the file structure and the full submitted source code. Every page watermarked with the student identity.
   - Return it as a downloadable blob with a sanitized filename.
5. **Register lessons** in `curriculum.ts` (§10 step 4) — the final project lesson’s completion should require a passing grade where appropriate (e.g. `markLessonCompleted` only on full score, as `CalculatorGrader` does).
6. **Verify end-to-end:** sign in (dummy login is fine), grade with intentionally broken code (score < max, helpful details), fix to full marks, download PDF (watermark + correct identity), confirm local state is cleared and the login screen returns.

---

## 12. Conventions and do-not-break rules

- **Never ship solutions:** no `_solution/` folders in `src/content/`, no answer code in `_files/`, no solution strings in client bundles. Verify with `ls dist/client | grep -i solution` → must be empty.
- **Never collect passwords.** Real auth happens on Google’s domain; dummy login collects email + name + roll number only. No password fields, no credential storage.
- **Roll number is required identity data.** It is collected at login (dummy) or via the profile step (real Google, `POST /api/auth/profile`), stored in the signed session (`rollNo`), and printed in the PDF + watermark. Never trust a client-sent roll number for the PDF — read it from the verified session payload.
- **Attempts penalty constants must stay in sync:** `FREE_ATTEMPTS`/`PENALTY_PER_EXTRA_ATTEMPT` in `client-auth.ts` and the mirrored `3`/`0.1` logic in `grade-calculator.ts`. Attempt counts are client-tracked (deterrent, not a security boundary — §7); the raw score must always be computed server-side.
- **`curriculum.ts` is the order authority.** Content directory prefixes control sidebar order — keep the two consistent, and renumber titles on any insert/move.
- **ExerciseGate import depth** must match the lesson’s nesting depth (§3).
- **Lesson ids must match** across `content.mdx` (`lessonId`), `curriculum.ts` (`id`), and `exercise-tests.ts` (`case`).
- **Server endpoints must verify tokens** (`verifyPayload`) and grade tokens; never trust client-sent identity/score data.
- **`AUTH_SECRET` is mandatory in production**; `PUBLIC_*` changes need a rebuild.
- Keep student-facing check messages actionable (“Use X”, “Expected Y, got Z”).
- Prefer behavioral tests over source-pattern tests; when using source patterns, strip comments first.
- **Lessons are beginner-first and informative (mandatory).** Every lesson targets students with no prior knowledge of the topic and must pass the §3 beginner test: big picture, every term defined in plain English, worked examples with expected output, how to run/check, common beginner mistakes, and a recap — before the exercise. Enriching a lesson must never change its frontmatter, `lessonId`, or exercise requirements away from `_files/`/`exercise-tests.ts` alignment, and must never include exercise solutions.

---

## 13. Build, deploy, and verification checklist

```bash
npm run dev        # local dev (http://localhost:4321)
npm run build      # astro check + production build → dist/
```

Before declaring any change done:

- [ ] `npm run build` exits 0 (type-check clean).
- [ ] New/moved lesson URLs return HTTP 200; old URLs (if moved) return 404.
- [ ] `ls dist/client | grep -i solution` is empty.
- [ ] Dummy login works end-to-end when enabled: email + name + roll number → confirmation (shows roll no) → signed in with `rollNo` in the session, fullscreen requested, progress/draft survive Exit + re-login. Real-Google flow: profile step appears until a roll number is saved.
- [ ] ExerciseGate: starter fails with clear messages; a correct solution passes and unlocks the next lesson; attempts counter increments per evaluation and the excess-attempts banner appears after the 3rd attempt.
- [ ] Lesson quality (new/edited lessons): passes the §3 beginner test — a zero-knowledge student can follow it standalone (big picture, defined terms, worked example with output, run/check guidance, common mistakes, recap) and start the exercise without outside help; no exercise solutions included.
- [ ] Project flow (if touched): grading applies the attempts penalty (final = raw − penalty), PDF download shows name/roll number/timestamps/criteria/attempts breakdown + file-structure and source-code appendix pages with watermark, and clear-on-submit wipes session/progress/drafts/attempts.
- [ ] `.env.example` updated for any new env var; README updated for user-visible behavior changes.

Deploy: push to the connected Git repo; Vercel builds with `npm run build` and serves `dist/server/entry.mjs`. Set `AUTH_SECRET` (required), `PUBLIC_GOOGLE_CLIENT_ID` (real login) or `PUBLIC_ALLOW_DUMMY_LOGIN=true` (demo), and add the production origin to the Google OAuth client if using real login.