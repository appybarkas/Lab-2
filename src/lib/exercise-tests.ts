export interface TestResult {
  passed: boolean;
  checks: { name: string; ok: boolean; message: string }[];
}

function getFile(files: Record<string, string>, name: string): string {
  return files[`/${name}`] ?? files[name] ?? '';
}

function runJsModule(code: string, returnExpr: string): unknown {
  const cleaned = code
    .replace(/^\s*import\s+.*?from\s+['"].*?['"];?\s*$/gm, '')
    .replace(/export\s+default\s+/g, '')
    .replace(/export\s+(?=(const|let|var|function|class)\b)/g, '');
  const fn = new Function(`${cleaned}\n;return (${returnExpr});`);
  return fn();
}

export function evaluateExercise(lessonId: string, files: Record<string, string>): TestResult {
  const js = getFile(files, 'main.js');
  const html = getFile(files, 'index.html');
  const css = getFile(files, 'style.css');

  try {
    switch (lessonId) {
      case 'variables-and-types': {
        const res = runJsModule(
          js,
          '{ studentName: typeof studentName !== "undefined" ? studentName : undefined, age: typeof age !== "undefined" ? age : undefined, isEnrolled: typeof isEnrolled !== "undefined" ? isEnrolled : undefined }'
        ) as Record<string, unknown>;
        const checks = [
          {
            name: 'studentName is a non-empty string',
            ok: typeof res.studentName === 'string' && res.studentName.trim().length > 0,
            message: `Got ${JSON.stringify(res.studentName)}`,
          },
          {
            name: 'age is a positive number',
            ok: typeof res.age === 'number' && res.age > 0,
            message: `Got ${JSON.stringify(res.age)}`,
          },
          {
            name: 'isEnrolled is a boolean (true)',
            ok: res.isEnrolled === true,
            message: `Got ${JSON.stringify(res.isEnrolled)}`,
          },
        ];
        return { passed: checks.every((c) => c.ok), checks };
      }

      case 'operators-and-expressions': {
        const res = runJsModule(
          js,
          '{ sum: typeof sum !== "undefined" ? sum : undefined, product: typeof product !== "undefined" ? product : undefined, isAdult: typeof isAdult !== "undefined" ? isAdult : undefined, summary: typeof summary !== "undefined" ? summary : undefined }'
        ) as Record<string, unknown>;
        const checks = [
          {
            name: 'sum equals 15 + 27 (42)',
            ok: res.sum === 42,
            message: `Expected 42, got ${JSON.stringify(res.sum)}`,
          },
          {
            name: 'product equals 8 * 6 (48)',
            ok: res.product === 48,
            message: `Expected 48, got ${JSON.stringify(res.product)}`,
          },
          {
            name: 'isAdult is boolean true',
            ok: res.isAdult === true,
            message: `Expected true, got ${JSON.stringify(res.isAdult)}`,
          },
          {
            name: 'summary includes "42" and "48"',
            ok: typeof res.summary === 'string' && res.summary.includes('42') && res.summary.includes('48'),
            message: `Got ${JSON.stringify(res.summary)}`,
          },
        ];
        return { passed: checks.every((c) => c.ok), checks };
      }

      case 'conditionals': {
        const classify = runJsModule(
          js,
          'typeof classifyNumber === "function" ? classifyNumber : null'
        ) as ((n: number) => string) | null;
        if (!classify) {
          return {
            passed: false,
            checks: [{ name: 'classifyNumber function exists', ok: false, message: 'Define function classifyNumber(n)' }],
          };
        }
        const checks = [
          {
            name: 'classifyNumber(10) === "positive"',
            ok: classify(10) === 'positive',
            message: `Got ${JSON.stringify(classify(10))}`,
          },
          {
            name: 'classifyNumber(-5) === "negative"',
            ok: classify(-5) === 'negative',
            message: `Got ${JSON.stringify(classify(-5))}`,
          },
          {
            name: 'classifyNumber(0) === "zero"',
            ok: classify(0) === 'zero',
            message: `Got ${JSON.stringify(classify(0))}`,
          },
        ];
        return { passed: checks.every((c) => c.ok), checks };
      }

      case 'loops': {
        const sumToN = runJsModule(js, 'typeof sumToN === "function" ? sumToN : null') as ((n: number) => number) | null;
        if (!sumToN) {
          return {
            passed: false,
            checks: [{ name: 'sumToN function exists', ok: false, message: 'Define function sumToN(n)' }],
          };
        }
        const checks = [
          { name: 'sumToN(5) === 15', ok: sumToN(5) === 15, message: `Got ${JSON.stringify(sumToN(5))}` },
          { name: 'sumToN(10) === 55', ok: sumToN(10) === 55, message: `Got ${JSON.stringify(sumToN(10))}` },
          { name: 'sumToN(0) === 0', ok: sumToN(0) === 0, message: `Got ${JSON.stringify(sumToN(0))}` },
        ];
        return { passed: checks.every((c) => c.ok), checks };
      }

      case 'functions': {
        const calculate = runJsModule(
          js,
          'typeof calculate === "function" ? calculate : null'
        ) as ((a: number, b: number, op: string) => number | string) | null;
        if (!calculate) {
          return {
            passed: false,
            checks: [{ name: 'calculate function exists', ok: false, message: 'Define function calculate(a, b, op)' }],
          };
        }
        const checks = [
          { name: 'calculate(6, 3, "+") === 9', ok: calculate(6, 3, '+') === 9, message: `Got ${calculate(6, 3, '+')}` },
          { name: 'calculate(6, 3, "-") === 3', ok: calculate(6, 3, '-') === 3, message: `Got ${calculate(6, 3, '-')}` },
          { name: 'calculate(6, 3, "*") === 18', ok: calculate(6, 3, '*') === 18, message: `Got ${calculate(6, 3, '*')}` },
          { name: 'calculate(6, 3, "/") === 2', ok: calculate(6, 3, '/') === 2, message: `Got ${calculate(6, 3, '/')}` },
        ];
        return { passed: checks.every((c) => c.ok), checks };
      }

      case 'arrays': {
        const doubleEvens = runJsModule(
          js,
          'typeof doubleEvens === "function" ? doubleEvens : null'
        ) as ((nums: number[]) => number[]) | null;
        if (!doubleEvens) {
          return {
            passed: false,
            checks: [{ name: 'doubleEvens function exists', ok: false, message: 'Define function doubleEvens(nums)' }],
          };
        }
        const r1 = doubleEvens([1, 2, 3, 4, 5, 6]);
        const r2 = doubleEvens([1, 3, 5]);
        const checks = [
          {
            name: 'doubleEvens([1,2,3,4,5,6]) returns [4, 8, 12]',
            ok: JSON.stringify(r1) === JSON.stringify([4, 8, 12]),
            message: `Got ${JSON.stringify(r1)}`,
          },
          {
            name: 'doubleEvens([1,3,5]) returns []',
            ok: JSON.stringify(r2) === JSON.stringify([]),
            message: `Got ${JSON.stringify(r2)}`,
          },
        ];
        return { passed: checks.every((c) => c.ok), checks };
      }

      case 'objects': {
        const calcObj = runJsModule(
          js,
          'typeof calculatorState !== "undefined" ? calculatorState : null'
        ) as { currentValue?: number; add?: (n: number) => number; reset?: () => number } | null;
        if (!calcObj || typeof calcObj !== 'object') {
          return {
            passed: false,
            checks: [{ name: 'calculatorState object exists', ok: false, message: 'Define calculatorState object' }],
          };
        }
        const hasMethods = typeof calcObj.add === 'function' && typeof calcObj.reset === 'function';
        let addRes: unknown = null;
        let resetRes: unknown = null;
        if (hasMethods) {
          calcObj.reset!();
          calcObj.add!(5);
          addRes = calcObj.add!(3);
          resetRes = calcObj.reset!();
        }
        const checks = [
          { name: 'calculatorState has add() and reset() methods', ok: hasMethods, message: hasMethods ? 'OK' : 'Missing methods' },
          { name: 'reset() -> add(5) -> add(3) results in 8', ok: addRes === 8, message: `Got ${JSON.stringify(addRes)}` },
          { name: 'reset() resets currentValue to 0', ok: resetRes === 0 && calcObj.currentValue === 0, message: `Got ${JSON.stringify(calcObj.currentValue)}` },
        ];
        return { passed: checks.every((c) => c.ok), checks };
      }

      case 'dom-and-events': {
        const container = document.createElement('div');
        container.innerHTML = `<button id="inc-btn">+1</button><span id="count-display">0</span>`;
        const setupCounter = runJsModule(
          js,
          'typeof setupClickCounter === "function" ? setupClickCounter : null'
        ) as ((root: HTMLElement) => void) | null;
        if (!setupCounter) {
          return {
            passed: false,
            checks: [{ name: 'setupClickCounter(root) exists', ok: false, message: 'Define setupClickCounter(root)' }],
          };
        }
        setupCounter(container);
        const btn = container.querySelector('#inc-btn') as HTMLButtonElement | null;
        const disp = container.querySelector('#count-display');
        btn?.click();
        btn?.click();
        const afterTwo = disp?.textContent?.trim();
        const checks = [
          {
            name: 'Clicking #inc-btn twice updates #count-display to "2"',
            ok: afterTwo === '2',
            message: `Got ${JSON.stringify(afterTwo)}`,
          },
        ];
        return { passed: checks.every((c) => c.ok), checks };
      }

      case 'calculator-html': {
        const doc = new DOMParser().parseFromString(html, 'text/html');
        const display = doc.querySelector('#display');
        const buttons = Array.from(doc.querySelectorAll('button')).map((b) => b.textContent?.trim() || '');
        const hasDigits = ['0', '1', '2', '3', '4', '5', '6', '7', '8', '9'].every((d) => buttons.includes(d));
        const hasOps = ['+', '-', '*', '/', '=', 'C', '.'].every((op) => buttons.includes(op));
        const checks = [
          { name: 'Has #display element', ok: Boolean(display), message: display ? 'Found #display' : 'Missing #display' },
          { name: 'Has all digit buttons 0-9', ok: hasDigits, message: hasDigits ? 'All 0-9 present' : 'Missing one or more digits' },
          { name: 'Has +, -, *, /, =, C, . buttons', ok: hasOps, message: hasOps ? 'All operator/control buttons present' : 'Missing one or more operator/control buttons' },
        ];
        return { passed: checks.every((c) => c.ok), checks };
      }

      case 'calculator-css': {
        const hasGrid = /display\s*:\s*grid/i.test(css);
        const hasDisplayStyle = /#display|\.display/i.test(css);
        const hasButtonStyle = /button/i.test(css);
        const checks = [
          { name: 'Uses CSS Grid (display: grid) for button layout', ok: hasGrid, message: hasGrid ? 'Found display: grid' : 'Add display: grid to your button container' },
          { name: 'Styles #display', ok: hasDisplayStyle, message: hasDisplayStyle ? 'Found #display styles' : 'Add styles for #display' },
          { name: 'Styles button elements', ok: hasButtonStyle, message: hasButtonStyle ? 'Found button styles' : 'Add styles for button' },
        ];
        return { passed: checks.every((c) => c.ok), checks };
      }

      case 'script-tag-inline': {
        const scriptMatch = html.match(/<script[^>]*>([\s\S]*?)<\/script>/i);
        const scriptCode = scriptMatch ? scriptMatch[1] : '';
        const scriptIdx = html.toLowerCase().indexOf('<script');
        const bodyCloseIdx = html.toLowerCase().indexOf('</body>');
        const checks = [
          {
            name: 'Has a <script> tag with JavaScript inside',
            ok: Boolean(scriptMatch) && scriptCode.trim().length > 0,
            message: scriptMatch ? 'Found inline script' : 'No inline <script> block found',
          },
          {
            name: 'Script is placed just before </body>',
            ok: scriptIdx >= 0 && bodyCloseIdx > scriptIdx,
            message: scriptIdx >= 0 && bodyCloseIdx > scriptIdx ? 'Script before </body>' : 'Move the <script> tag before </body>',
          },
          {
            name: 'Script finds #message, changes its text, and logs to console',
            ok:
              scriptCode.includes('message') &&
              /(textContent|innerText|innerHTML)/.test(scriptCode) &&
              scriptCode.includes('console.log'),
            message: 'Use getElementById(\'message\'), textContent, and console.log(...)',
          },
        ];
        return { passed: checks.every((c) => c.ok), checks };
      }

      case 'external-script-file': {
        const scriptTag = html.match(/<script[^>]*\bsrc\s*=\s*["']main\.js["'][^>]*>/i)?.[0] || '';
        const hasDefer = /\bdefer\b/i.test(scriptTag);
        const scriptIdx = html.toLowerCase().indexOf('<script');
        const messageIdx = html.toLowerCase().indexOf('id="message"');
        const checks = [
          {
            name: 'Links main.js with <script src="main.js">',
            ok: Boolean(scriptTag),
            message: scriptTag ? 'Found script tag for main.js' : 'Add <script src="main.js" ...>',
          },
          {
            name: 'Script loads safely (defer attribute, or placed after #message)',
            ok: hasDefer || (scriptIdx >= 0 && messageIdx >= 0 && scriptIdx > messageIdx),
            message: hasDefer ? 'defer present' : 'Add defer, or move the script tag after the #message element',
          },
          {
            name: 'main.js finds #message, changes its text, and logs to console',
            ok:
              js.includes('message') &&
              /(textContent|innerText|innerHTML)/.test(js) &&
              js.includes('console.log'),
            message: 'In main.js use getElementById(\'message\'), textContent, and console.log(...)',
          },
        ];
        return { passed: checks.every((c) => c.ok), checks };
      }

      case 'arrow-functions': {
        const codeOnly = js.replace(/\/\/.*$/gm, '').replace(/\/\*[\s\S]*?\*\//g, '');
        const greet = runJsModule(js, 'typeof greet === "function" ? greet : null') as ((name: string) => string) | null;
        const doubleAll = runJsModule(js, 'typeof doubleAll === "function" ? doubleAll : null') as ((nums: number[]) => number[]) | null;
        const arrowCount = (codeOnly.match(/=>/g) || []).length;
        const checks = [
          {
            name: 'greet("Sam") returns "Hello, Sam!"',
            ok: greet?.('Sam') === 'Hello, Sam!',
            message: greet ? `greet("Sam") returned ${JSON.stringify(greet('Sam'))}` : 'greet is not defined as a function',
          },
          {
            name: 'doubleAll([1, 2, 3]) returns [2, 4, 6]',
            ok: JSON.stringify(doubleAll?.([1, 2, 3])) === JSON.stringify([2, 4, 6]),
            message: doubleAll ? `doubleAll([1,2,3]) returned ${JSON.stringify(doubleAll([1, 2, 3]))}` : 'doubleAll is not defined as a function',
          },
          {
            name: 'Uses arrow function syntax (at least 2 arrows)',
            ok: arrowCount >= 2,
            message: `Found ${arrowCount} arrow function(s); expected at least 2 (greet + map callback)`,
          },
        ];
        return { passed: checks.every((c) => c.ok), checks };
      }

      case 'promises': {
        const codeOnly = js.replace(/\/\/.*$/gm, '').replace(/\/\*[\s\S]*?\*\//g, '');
        const fns = runJsModule(
          js,
          '{ delay: typeof delay === "function" ? delay : null, fetchStatus: typeof fetchStatus === "function" ? fetchStatus : null, failWithError: typeof failWithError === "function" ? failWithError : null, chainExample: typeof chainExample === "function" ? chainExample : null }'
        ) as Record<string, ((...args: any[]) => unknown) | null>;
        const isThenable = (v: unknown): boolean => !!v && typeof (v as { then?: unknown }).then === 'function';
        const call = (fn: ((...args: any[]) => unknown) | null | undefined, ...args: any[]) => {
          try {
            const out = fn?.(...args);
            if (isThenable(out)) (out as Promise<unknown>).catch(() => {});
            return out;
          } catch {
            return undefined;
          }
        };
        const delayP = call(fns.delay, 10);
        const statusP = call(fns.fetchStatus);
        const failP = call(fns.failWithError);
        const chainP = call(fns.chainExample);
        const thenCount = (codeOnly.match(/\.then\(/g) || []).length;
        const checks = [
          {
            name: 'delay(ms) returns a Promise',
            ok: isThenable(delayP),
            message: fns.delay ? 'delay did not return a thenable (Promise)' : 'delay is not defined',
          },
          {
            name: 'delay uses new Promise with setTimeout',
            ok: codeOnly.includes('new Promise') && codeOnly.includes('setTimeout'),
            message: 'Use new Promise((resolve) => setTimeout(...))',
          },
          {
            name: 'fetchStatus() returns a Promise via Promise.resolve',
            ok: isThenable(statusP) && codeOnly.includes('Promise.resolve'),
            message: 'Return Promise.resolve("ok")',
          },
          {
            name: 'failWithError() returns a Promise via Promise.reject',
            ok: isThenable(failP) && codeOnly.includes('Promise.reject'),
            message: 'Return Promise.reject(new Error("Something went wrong"))',
          },
          {
            name: 'chainExample() chains two .then(...) calls',
            ok: isThenable(chainP) && thenCount >= 2,
            message: `Found ${thenCount} .then(...) call(s); expected at least 2`,
          },
        ];
        return { passed: checks.every((c) => c.ok), checks };
      }

      case 'async-await': {
        const codeOnly = js.replace(/\/\/.*$/gm, '').replace(/\/\*[\s\S]*?\*\//g, '');
        const fns = runJsModule(
          js,
          '{ waitAndGreet: typeof waitAndGreet === "function" ? waitAndGreet : null, getValue: typeof getValue === "function" ? getValue : null, safeFetch: typeof safeFetch === "function" ? safeFetch : null }'
        ) as Record<string, ((...args: any[]) => unknown) | null>;
        const isAsyncFn = (f: unknown): boolean =>
          typeof f === 'function' && (f as { constructor?: { name?: string } }).constructor?.name === 'AsyncFunction';
        const isThenable = (v: unknown): boolean => !!v && typeof (v as { then?: unknown }).then === 'function';
        const call = (fn: ((...args: any[]) => unknown) | null | undefined, ...args: any[]) => {
          try {
            const out = fn?.(...args);
            if (isThenable(out)) (out as Promise<unknown>).catch(() => {});
            return out;
          } catch {
            return undefined;
          }
        };
        const greetP = call(fns.waitAndGreet, 'Sam');
        const valueP = call(fns.getValue);
        const safeP = call(fns.safeFetch);
        const awaitCount = (codeOnly.match(/\bawait\b/g) || []).length;
        const checks = [
          {
            name: 'waitAndGreet is an async function',
            ok: isAsyncFn(fns.waitAndGreet),
            message: 'Declare it with async: async function waitAndGreet(...)',
          },
          {
            name: 'waitAndGreet("Sam") returns a Promise',
            ok: isThenable(greetP),
            message: 'An async function always returns a promise',
          },
          {
            name: 'getValue is an async function returning a Promise',
            ok: isAsyncFn(fns.getValue) && isThenable(valueP),
            message: 'Declare async function getValue() and await Promise.resolve(42)',
          },
          {
            name: 'safeFetch is an async function returning a Promise',
            ok: isAsyncFn(fns.safeFetch) && isThenable(safeP),
            message: 'Declare async function safeFetch()',
          },
          {
            name: 'Uses await at least twice',
            ok: awaitCount >= 2,
            message: `Found ${awaitCount} await(s); expected at least 2`,
          },
          {
            name: 'safeFetch uses try/catch',
            ok: /\btry\b/.test(codeOnly) && /\bcatch\b/.test(codeOnly),
            message: 'Wrap the awaited rejection in try { ... } catch { return "fallback"; }',
          },
        ];
        return { passed: checks.every((c) => c.ok), checks };
      }

      default:
        return { passed: false, checks: [{ name: 'Unknown lesson', ok: false, message: lessonId }] };
    }
  } catch (err) {
    return {
      passed: false,
      checks: [
        {
          name: 'Code execution without syntax/runtime errors',
          ok: false,
          message: err instanceof Error ? err.message : String(err),
        },
      ],
    };
  }
}
