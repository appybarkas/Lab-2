import http from 'node:http';
import { chromium } from 'playwright';
import type { GradeCriterionResult } from './server-crypto';

export interface CalculatorFiles {
  html: string;
  css: string;
  js: string;
}

export interface PlaywrightGradeReport {
  score: number;
  maxScore: 5;
  criteria: GradeCriterionResult[];
  pageErrors: string[];
  gradedAt: string;
}

function startTempServer(files: CalculatorFiles): Promise<{ server: http.Server; url: string }> {
  return new Promise((resolve, reject) => {
    const server = http.createServer((req, res) => {
      const urlPath = (req.url || '/').split('?')[0];
      if (urlPath === '/' || urlPath === '/index.html') {
        res.writeHead(200, { 'Content-Type': 'text/html; charset=utf-8' });
        res.end(files.html);
      } else if (urlPath === '/style.css' || urlPath === '/styles.css') {
        res.writeHead(200, { 'Content-Type': 'text/css; charset=utf-8' });
        res.end(files.css);
      } else if (urlPath === '/main.js' || urlPath === '/script.js' || urlPath === '/app.js') {
        res.writeHead(200, { 'Content-Type': 'application/javascript; charset=utf-8' });
        res.end(files.js);
      } else {
        res.writeHead(404);
        res.end('Not found');
      }
    });

    server.on('error', reject);
    server.listen(0, '127.0.0.1', () => {
      const addr = server.address();
      if (!addr || typeof addr === 'string') {
        reject(new Error('Failed to bind temporary grading server'));
        return;
      }
      resolve({ server, url: `http://127.0.0.1:${addr.port}` });
    });
  });
}

export async function gradeCalculatorWithPlaywright(files: CalculatorFiles): Promise<PlaywrightGradeReport> {
  const { server, url } = await startTempServer(files);
  const browser = await chromium.launch({ headless: true });
  const pageErrors: string[] = [];

  try {
    const context = await browser.newContext({ viewport: { width: 800, height: 700 } });
    const page = await context.newPage();

    page.on('pageerror', (err) => {
      pageErrors.push(err.message);
    });

    await page.goto(url, { waitUntil: 'networkidle', timeout: 10000 });

    const getDisplayValue = async (): Promise<string> => {
      return page.evaluate(() => {
        const el =
          document.querySelector('#display') ||
          document.querySelector('[data-display]') ||
          document.querySelector('.display') ||
          document.querySelector('.calculator-screen') ||
          document.querySelector('input[type="text"]');
        if (!el) return '';
        if (el instanceof HTMLInputElement || el instanceof HTMLTextAreaElement) {
          return el.value.trim();
        }
        return (el.textContent || '').trim();
      });
    };

    const clickButton = async (candidates: string[]): Promise<boolean> => {
      for (const val of candidates) {
        const byData = page.locator(`button[data-value="${val}"], button[data-key="${val}"], [role="button"][data-value="${val}"]`).first();
        if ((await byData.count()) > 0) {
          await byData.click({ timeout: 2000 });
          return true;
        }
      }
      const clicked = await page.evaluate((cands) => {
        const buttons = Array.from(document.querySelectorAll('button, [role="button"], input[type="button"]'));
        for (const cand of cands) {
          const match = buttons.find((b) => {
            const txt = (b instanceof HTMLInputElement ? b.value : b.textContent || '').trim();
            return txt === cand;
          });
          if (match instanceof HTMLElement) {
            match.click();
            return true;
          }
        }
        return false;
      }, candidates);
      return clicked;
    };

    const clickSequence = async (seq: string[][]): Promise<boolean> => {
      for (const candidates of seq) {
        const ok = await clickButton(candidates);
        if (!ok) return false;
      }
      return true;
    };

    const clearCalc = async () => {
      await clickButton(['C', 'AC', 'Clear', 'CE']);
    };

    const criteria: GradeCriterionResult[] = [];

    // Criterion 1: UI Structure & Buttons
    const uiCheck = await page.evaluate(() => {
      const display =
        document.querySelector('#display') ||
        document.querySelector('[data-display]') ||
        document.querySelector('.display') ||
        document.querySelector('.calculator-screen') ||
        document.querySelector('input[type="text"]');

      const buttons = Array.from(document.querySelectorAll('button, [role="button"], input[type="button"]')).map((b) => {
        const txt = (b instanceof HTMLInputElement ? b.value : b.textContent || '').trim();
        const dataVal = b.getAttribute('data-value') || '';
        return { txt, dataVal };
      });

      const hasToken = (tokens: string[]) =>
        buttons.some((b) => tokens.includes(b.txt) || tokens.includes(b.dataVal));

      const digits = ['0', '1', '2', '3', '4', '5', '6', '7', '8', '9'].every((d) => hasToken([d]));
      const ops =
        hasToken(['+']) &&
        hasToken(['-', '−']) &&
        hasToken(['*', '×', 'x']) &&
        hasToken(['/', '÷']) &&
        hasToken(['=']) &&
        hasToken(['C', 'AC', 'Clear']);

      return { hasDisplay: Boolean(display), digits, ops, buttonCount: buttons.length };
    });

    const c1Pass = uiCheck.hasDisplay && uiCheck.digits && uiCheck.ops;
    criteria.push({
      id: 'ui-structure',
      name: 'Calculator UI & Controls',
      passed: c1Pass,
      points: c1Pass ? 1 : 0,
      maxPoints: 1,
      details: c1Pass
        ? `Display and all required buttons detected (${uiCheck.buttonCount} buttons).`
        : `Missing elements — display: ${uiCheck.hasDisplay}, digits: ${uiCheck.digits}, operators/clear/equals: ${uiCheck.ops}.`,
    });

    // Criterion 2: Digit Entry & Display Update
    await clearCalc();
    const c2Clicked = await clickSequence([['7'], ['3']]);
    const c2Display = await getDisplayValue();
    const c2Pass = c2Clicked && c2Display === '73';
    criteria.push({
      id: 'digit-input',
      name: 'Digit Entry & Display Update',
      passed: c2Pass,
      points: c2Pass ? 1 : 0,
      maxPoints: 1,
      details: c2Pass ? 'Entering 7 then 3 displayed "73".' : `Expected "73", got "${c2Display}".`,
    });

    // Criterion 3: Addition & Multiplication
    await clearCalc();
    const addOk = await clickSequence([['1'], ['2'], ['+'], ['8'], ['=']]);
    const addVal = await getDisplayValue();
    await clearCalc();
    const mulOk = await clickSequence([['9'], ['*', '×', 'x'], ['6'], ['=']]);
    const mulVal = await getDisplayValue();
    const c3Pass = addOk && mulOk && addVal === '20' && mulVal === '54';
    criteria.push({
      id: 'add-mul',
      name: 'Addition & Multiplication',
      passed: c3Pass,
      points: c3Pass ? 1 : 0,
      maxPoints: 1,
      details: c3Pass
        ? '12 + 8 = 20 and 9 * 6 = 54 passed.'
        : `12+8="${addVal}" (expected 20), 9*6="${mulVal}" (expected 54).`,
    });

    // Criterion 4: Subtraction, Division & Clear
    await clearCalc();
    const subOk = await clickSequence([['1'], ['5'], ['-', '−'], ['4'], ['=']]);
    const subVal = await getDisplayValue();
    await clearCalc();
    const divOk = await clickSequence([['2'], ['0'], ['/', '÷'], ['4'], ['=']]);
    const divVal = await getDisplayValue();
    await clearCalc();
    const clearedVal = await getDisplayValue();
    const clearWorks = clearedVal === '0' || clearedVal === '';
    const c4Pass = subOk && divOk && subVal === '11' && divVal === '5' && clearWorks;
    criteria.push({
      id: 'sub-div-clear',
      name: 'Subtraction, Division & Clear',
      passed: c4Pass,
      points: c4Pass ? 1 : 0,
      maxPoints: 1,
      details: c4Pass
        ? '15 - 4 = 11, 20 / 4 = 5, and Clear reset passed.'
        : `15-4="${subVal}", 20/4="${divVal}", after Clear="${clearedVal}".`,
    });

    // Criterion 5: Decimals & Division by Zero Safety
    await clearCalc();
    const decOk = await clickSequence([['1'], ['.'], ['5'], ['+'], ['2'], ['.'], ['5'], ['=']]);
    const decVal = await getDisplayValue();
    await clearCalc();
    const divZeroOk = await clickSequence([['5'], ['/', '÷'], ['0'], ['=']]);
    const divZeroVal = await getDisplayValue();
    const decPassed = decOk && (decVal === '4' || decVal === '4.0');
    const divZeroSafe =
      divZeroOk &&
      divZeroVal.length > 0 &&
      !divZeroVal.toLowerCase().includes('nan') &&
      (divZeroVal.toLowerCase().includes('err') ||
        divZeroVal.toLowerCase().includes('inf') ||
        divZeroVal.toLowerCase().includes('zero'));
    const c5Pass = decPassed && divZeroSafe && pageErrors.length === 0;
    criteria.push({
      id: 'edge-cases',
      name: 'Decimals & Division-by-Zero Handling',
      passed: c5Pass,
      points: c5Pass ? 1 : 0,
      maxPoints: 1,
      details: c5Pass
        ? '1.5 + 2.5 = 4 and safe division-by-zero handling passed.'
        : `1.5+2.5="${decVal}", 5/0="${divZeroVal}", pageErrors=${pageErrors.length}.`,
    });

    const score = criteria.reduce((sum, c) => sum + c.points, 0);

    return {
      score,
      maxScore: 5,
      criteria,
      pageErrors,
      gradedAt: new Date().toISOString(),
    };
  } finally {
    await browser.close();
    await new Promise<void>((res) => server.close(() => res()));
  }
}
