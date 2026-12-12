import {
  getArrowVariant,
  getArraysVariant,
  getAsyncVariant,
  getCalculatorCode,
  getCalculatorCssVariant,
  getClassesVariant,
  getConditionalsVariant,
  getDomVariant,
  getExternalScriptVariant,
  getFetchVariant,
  getFunctionsVariant,
  getLoopsVariant,
  getModulesVariant,
  getObjectsVariant,
  getOperatorsVariant,
  getPromisesVariant,
  getScriptInlineVariant,
  getVariablesVariant,
} from './variants';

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

export function evaluateExercise(lessonId: string, files: Record<string, string>, studentSub?: string): TestResult {
  // Per-student variant seed: stable for this student account, different for
  // every other student (see src/lib/variants.ts).
  const sub = studentSub || 'anonymous-student';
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
        const v = getVariablesVariant(sub);
        const checks = [
          {
            name: `studentName equals your personal value "${v.studentName}"`,
            ok: res.studentName === v.studentName,
            message: `Got ${JSON.stringify(res.studentName)} — use your exact values from the blue box above`,
          },
          {
            name: `age equals your personal value ${v.age}`,
            ok: res.age === v.age,
            message: `Got ${JSON.stringify(res.age)} — use your exact values from the blue box above`,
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
        const v = getOperatorsVariant(sub);
        const expectedSum = v.a + v.b;
        const expectedProduct = v.c * v.d;
        const expectedAdult = v.age >= 18;
        const checks = [
          {
            name: `sum equals ${v.a} + ${v.b} (${expectedSum})`,
            ok: res.sum === expectedSum,
            message: `Expected ${expectedSum}, got ${JSON.stringify(res.sum)} — use your numbers from the blue box`,
          },
          {
            name: `product equals ${v.c} * ${v.d} (${expectedProduct})`,
            ok: res.product === expectedProduct,
            message: `Expected ${expectedProduct}, got ${JSON.stringify(res.product)} — use your numbers from the blue box`,
          },
          {
            name: `isAdult is ${expectedAdult} (your age ${v.age} >= 18)`,
            ok: res.isAdult === expectedAdult,
            message: `Expected ${expectedAdult}, got ${JSON.stringify(res.isAdult)}`,
          },
          {
            name: `summary includes "${expectedSum}" and "${expectedProduct}"`,
            ok:
              typeof res.summary === 'string' &&
              res.summary.includes(String(expectedSum)) &&
              res.summary.includes(String(expectedProduct)),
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
        const v = getConditionalsVariant(sub);
        const posRes = classify(v.positive);
        const negRes = classify(v.negative);
        const zeroRes = classify(0);
        const checks = [
          {
            name: `classifyNumber(${v.positive}) === "positive"`,
            ok: posRes === 'positive',
            message: `Got ${JSON.stringify(posRes)}`,
          },
          {
            name: `classifyNumber(${v.negative}) === "negative"`,
            ok: negRes === 'negative',
            message: `Got ${JSON.stringify(negRes)}`,
          },
          {
            name: 'classifyNumber(0) === "zero"',
            ok: zeroRes === 'zero',
            message: `Got ${JSON.stringify(zeroRes)}`,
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
        const v = getLoopsVariant(sub);
        const expected = (n: number) => (n <= 0 ? 0 : (n * (n + 1)) / 2);
        const r1 = sumToN(v.n1);
        const r2 = sumToN(v.n2);
        const r0 = sumToN(0);
        const checks = [
          { name: `sumToN(${v.n1}) === ${expected(v.n1)}`, ok: r1 === expected(v.n1), message: `Got ${JSON.stringify(r1)}` },
          { name: `sumToN(${v.n2}) === ${expected(v.n2)}`, ok: r2 === expected(v.n2), message: `Got ${JSON.stringify(r2)}` },
          { name: 'sumToN(0) === 0', ok: r0 === 0, message: `Got ${JSON.stringify(r0)}` },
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
        const v = getFunctionsVariant(sub);
        const expAdd = calculate(v.a, v.b, '+');
        const expSub = calculate(v.a, v.b, '-');
        const expMul = calculate(v.a, v.b, '*');
        const expDiv = calculate(v.a, v.b, '/');
        const checks = [
          { name: `calculate(${v.a}, ${v.b}, "+") === ${v.a + v.b}`, ok: expAdd === v.a + v.b, message: `Got ${expAdd}` },
          { name: `calculate(${v.a}, ${v.b}, "-") === ${v.a - v.b}`, ok: expSub === v.a - v.b, message: `Got ${expSub}` },
          { name: `calculate(${v.a}, ${v.b}, "*") === ${v.a * v.b}`, ok: expMul === v.a * v.b, message: `Got ${expMul}` },
          { name: `calculate(${v.a}, ${v.b}, "/") === ${v.a / v.b}`, ok: expDiv === v.a / v.b, message: `Got ${expDiv}` },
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
        const v = getArraysVariant(sub);
        const expectedFor = (nums: number[]) => nums.filter((n) => n % 2 === 0).map((n) => n * 2);
        const r1 = doubleEvens(v.arr1);
        const r2 = doubleEvens(v.arr2);
        const checks = [
          {
            name: `doubleEvens(${JSON.stringify(v.arr1)}) returns ${JSON.stringify(expectedFor(v.arr1))}`,
            ok: JSON.stringify(r1) === JSON.stringify(expectedFor(v.arr1)),
            message: `Got ${JSON.stringify(r1)}`,
          },
          {
            name: `doubleEvens(${JSON.stringify(v.arr2)}) returns ${JSON.stringify(expectedFor(v.arr2))}`,
            ok: JSON.stringify(r2) === JSON.stringify(expectedFor(v.arr2)),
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
        const v = getObjectsVariant(sub);
        const hasMethods = typeof calcObj.add === 'function' && typeof calcObj.reset === 'function';
        let addRes: unknown = null;
        let resetRes: unknown = null;
        if (hasMethods) {
          calcObj.reset!();
          calcObj.add!(v.x);
          addRes = calcObj.add!(v.y);
          resetRes = calcObj.reset!();
        }
        const checks = [
          { name: 'calculatorState has add() and reset() methods', ok: hasMethods, message: hasMethods ? 'OK' : 'Missing methods' },
          { name: `reset() -> add(${v.x}) -> add(${v.y}) results in ${v.x + v.y}`, ok: addRes === v.x + v.y, message: `Got ${JSON.stringify(addRes)}` },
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
        const v = getDomVariant(sub);
        for (let i = 0; i < v.clicks; i++) btn?.click();
        const afterClicks = disp?.textContent?.trim();
        const checks = [
          {
            name: `Clicking #inc-btn ${v.clicks} time(s) updates #count-display to "${v.clicks}"`,
            ok: afterClicks === String(v.clicks),
            message: `Got ${JSON.stringify(afterClicks)}`,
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
        const code = getCalculatorCode(sub);
        const hasCode = (doc.body?.textContent || '').includes(code);
        const checks = [
          { name: 'Has #display element', ok: Boolean(display), message: display ? 'Found #display' : 'Missing #display' },
          { name: 'Has all digit buttons 0-9', ok: hasDigits, message: hasDigits ? 'All 0-9 present' : 'Missing one or more digits' },
          { name: 'Has +, -, *, /, =, C, . buttons', ok: hasOps, message: hasOps ? 'All operator/control buttons present' : 'Missing one or more operator/control buttons' },
          { name: `Shows your personal calculator code ${code} in a heading`, ok: hasCode, message: hasCode ? 'Personal code found' : `Add a heading containing ${code} (see the blue box above)` },
        ];
        return { passed: checks.every((c) => c.ok), checks };
      }

      case 'calculator-css': {
        const cssCodeOnly = css.replace(/\/\*[\s\S]*?\*\//g, '');
        const hasGrid = /display\s*:\s*grid/i.test(cssCodeOnly);
        const hasDisplayStyle = /#display|\.display/i.test(cssCodeOnly);
        const hasButtonStyle = /button/i.test(cssCodeOnly);
        const assigned = getCalculatorCssVariant(sub);
        const hasAssignedColor = cssCodeOnly.toLowerCase().includes(assigned.hex.toLowerCase());
        const checks = [
          { name: 'Uses CSS Grid (display: grid) for button layout', ok: hasGrid, message: hasGrid ? 'Found display: grid' : 'Add display: grid to your button container' },
          { name: 'Styles #display', ok: hasDisplayStyle, message: hasDisplayStyle ? 'Found #display styles' : 'Add styles for #display' },
          { name: 'Styles button elements', ok: hasButtonStyle, message: hasButtonStyle ? 'Found button styles' : 'Add styles for button' },
          { name: `Uses your assigned color ${assigned.hex} (${assigned.name})`, ok: hasAssignedColor, message: hasAssignedColor ? 'Assigned color found' : `Add ${assigned.hex} somewhere in style.css (see the blue box above)` },
        ];
        return { passed: checks.every((c) => c.ok), checks };
      }

      case 'script-tag-inline': {
        const scriptMatch = html.match(/<script[^>]*>([\s\S]*?)<\/script>/i);
        const scriptCode = (scriptMatch ? scriptMatch[1] : '').replace(/\/\/.*$/gm, '').replace(/\/\*[\s\S]*?\*\//g, '');
        const phrase = getScriptInlineVariant(sub).phrase;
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
          {
            name: `Script sets the text to your personal phrase "${phrase}"`,
            ok: scriptCode.includes(phrase),
            message: `Set textContent to exactly "${phrase}" (see the blue box above)`,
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
          {
            name: `main.js sets the text to your personal phrase "${getExternalScriptVariant(sub).phrase}"`,
            ok: js
              .replace(/\/\/.*$/gm, '')
              .replace(/\/\*[\s\S]*?\*\//g, '')
              .includes(getExternalScriptVariant(sub).phrase),
            message: `Set textContent to exactly "${getExternalScriptVariant(sub).phrase}" (see the blue box above)`,
          },
        ];
        return { passed: checks.every((c) => c.ok), checks };
      }

      case 'arrow-functions': {
        const codeOnly = js.replace(/\/\/.*$/gm, '').replace(/\/\*[\s\S]*?\*\//g, '');
        const greet = runJsModule(js, 'typeof greet === "function" ? greet : null') as ((name: string) => string) | null;
        const doubleAll = runJsModule(js, 'typeof doubleAll === "function" ? doubleAll : null') as ((nums: number[]) => number[]) | null;
        const arrowCount = (codeOnly.match(/=>/g) || []).length;
        const v = getArrowVariant(sub);
        const greetOut = greet ? greet(v.name) : null;
        const doubleOut = doubleAll ? doubleAll(v.arr) : null;
        const checks = [
          {
            name: `greet("${v.name}") returns "Hello, ${v.name}!"`,
            ok: greetOut === `Hello, ${v.name}!`,
            message: greet ? `greet("${v.name}") returned ${JSON.stringify(greetOut)}` : 'greet is not defined as a function',
          },
          {
            name: `doubleAll(${JSON.stringify(v.arr)}) returns ${JSON.stringify(v.arr.map((n) => n * 2))}`,
            ok: JSON.stringify(doubleOut) === JSON.stringify(v.arr.map((n) => n * 2)),
            message: doubleAll ? `doubleAll(${JSON.stringify(v.arr)}) returned ${JSON.stringify(doubleOut)}` : 'doubleAll is not defined as a function',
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
        const pv = getPromisesVariant(sub);
        const delayP = call(fns.delay, pv.delayMs);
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
            name: `fetchStatus() returns a Promise via Promise.resolve('${pv.codeWord}')`,
            ok:
              isThenable(statusP) &&
              codeOnly.includes('Promise.resolve') &&
              (codeOnly.includes(`'${pv.codeWord}'`) || codeOnly.includes(`"${pv.codeWord}"`) || codeOnly.includes('`' + pv.codeWord + '`')),
            message: `Return Promise.resolve('${pv.codeWord}') — your code word is in the blue box above`,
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
        const av = getAsyncVariant(sub);
        const greetP = call(fns.waitAndGreet, av.name);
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
            name: `waitAndGreet("${av.name}") returns a Promise`,
            ok: isThenable(greetP),
            message: 'An async function always returns a promise',
          },
          {
            name: 'getValue is an async function returning a Promise',
            ok:
              isAsyncFn(fns.getValue) &&
              isThenable(valueP) &&
              new RegExp(`Promise\\.resolve\\(\\s*${av.magic}\\s*\\)`).test(codeOnly),
            message: `Declare async function getValue() and await Promise.resolve(${av.magic}) — your number is in the blue box above`,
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
            name: 'safeFetch uses try/catch and returns your fallback word',
            ok:
              /\btry\b/.test(codeOnly) &&
              /\bcatch\b/.test(codeOnly) &&
              (codeOnly.includes(`'${av.fallbackWord}'`) || codeOnly.includes(`"${av.fallbackWord}"`)),
            message: `Wrap the awaited rejection in try { ... } catch { return '${av.fallbackWord}'; }`,
          },
        ];
        return { passed: checks.every((c) => c.ok), checks };
      }

      case 'classes': {
        const codeOnly = js.replace(/\/\/.*$/gm, '').replace(/\/\*[\s\S]*?\*\//g, '');
        const Student = runJsModule(
          js,
          'typeof Student !== "undefined" ? Student : null'
        ) as
          | (new (
              name: string,
              rollNo: string
            ) => { name?: string; rollNo?: string; getDetails?: () => string; isPassing?: (m: number) => boolean })
          | null;
        const cv = getClassesVariant(sub);
        let inst: { name?: string; rollNo?: string; getDetails?: () => string; isPassing?: (m: number) => boolean } | null = null;
        try {
          inst = Student ? new Student(cv.name, cv.rollNo) : null;
        } catch {
          inst = null;
        }
        const checks = [
          {
            name: 'Student is declared as a class',
            ok: /\bclass\s+Student\b/.test(codeOnly) && typeof Student === 'function',
            message: 'Declare it with: class Student { constructor(name, rollNo) { ... } }',
          },
          {
            name: 'constructor stores name and rollNo on the instance',
            ok: !!inst && inst.name === cv.name && inst.rollNo === cv.rollNo,
            message: `Got name=${JSON.stringify(inst?.name)}, rollNo=${JSON.stringify(inst?.rollNo)} — use this.name = name and this.rollNo = rollNo in the constructor`,
          },
          {
            name: 'getDetails() returns "Name (RollNo)"',
            ok: !!inst && typeof inst.getDetails === 'function' && inst.getDetails() === `${cv.name} (${cv.rollNo})`,
            message: `Got ${JSON.stringify(inst?.getDetails?.())} — expected "${cv.name} (${cv.rollNo})"`,
          },
          {
            name: 'isPassing(40) is true and isPassing(39) is false',
            ok: !!inst && typeof inst.isPassing === 'function' && inst.isPassing(40) === true && inst.isPassing(39) === false,
            message: 'Return marks >= 40 from isPassing(marks)',
          },
        ];
        return { passed: checks.every((c) => c.ok), checks };
      }

      case 'modules': {
        const helper = getFile(files, 'helper.js');
        const html = getFile(files, 'index.html');
        const strip = (s: string) => s.replace(/\/\/.*$/gm, '').replace(/\/\*[\s\S]*?\*\//g, '');
        const helperCode = strip(helper);
        const mainCode = strip(js);
        const total = runJsModule(
          `${helper}\n${js}`,
          'typeof getTotal === "function" ? getTotal() : null'
        );
        const checks = [
          {
            name: 'helper.js exports add()',
            ok: /export\s+function\s+add\s*\(/.test(helperCode),
            message: 'In helper.js write: export function add(a, b) { return a + b; }',
          },
          {
            name: 'helper.js exports multiply()',
            ok: /export\s+function\s+multiply\s*\(/.test(helperCode),
            message: 'In helper.js write: export function multiply(a, b) { return a * b; }',
          },
          {
            name: "main.js imports add and multiply from './helper.js'",
            ok:
              /import\s*\{[^}]*\badd\b[^}]*\}\s*from\s*['"]\.\/helper\.js['"]/.test(mainCode) &&
              /import\s*\{[^}]*\bmultiply\b[^}]*\}\s*from\s*['"]\.\/helper\.js['"]/.test(mainCode),
            message: "At the top of main.js write: import { add, multiply } from './helper.js';",
          },
          {
            name: 'index.html loads main.js with type="module"',
            ok: /type\s*=\s*["']module["']/.test(html),
            message: 'Change the script tag to: <script type="module" src="main.js"></script>',
          },
          {
            name: `getTotal() returns add(${getModulesVariant(sub).a}, ${getModulesVariant(sub).b}) + multiply(${getModulesVariant(sub).c}, ${getModulesVariant(sub).d})`,
            ok: total === getModulesVariant(sub).a + getModulesVariant(sub).b + getModulesVariant(sub).c * getModulesVariant(sub).d,
            message: `Got ${JSON.stringify(total)} — getTotal() must use YOUR numbers from the blue box with the imported helpers`,
          },
        ];
        return { passed: checks.every((c) => c.ok), checks };
      }

      case 'fetch-api': {
        // Strip comments but preserve https:// URLs (a naive // strip would eat them).
        const codeOnly = js.replace(/\/\*[\s\S]*?\*\//g, '').replace(/(^|[^:])\/\/.*$/gm, '$1');
        const fns = runJsModule(
          js,
          '{ loadUser: typeof loadUser === "function" ? loadUser : null, loadUserName: typeof loadUserName === "function" ? loadUserName : null }'
        ) as Record<string, ((...args: any[]) => unknown) | null>;
        const isAsyncFn = (f: unknown): boolean =>
          typeof f === 'function' && (f as { constructor?: { name?: string } }).constructor?.name === 'AsyncFunction';
        const checks = [
          {
            name: 'loadUser is an async function',
            ok: isAsyncFn(fns.loadUser),
            message: 'Declare it with: async function loadUser(id) { ... }',
          },
          {
            name: 'loadUserName is an async function',
            ok: isAsyncFn(fns.loadUserName),
            message: 'Declare it with: async function loadUserName(id) { ... }',
          },
          {
            name: 'loadUser awaits fetch() to the users endpoint',
            ok: /await\s+fetch\s*\(/.test(codeOnly) && /jsonplaceholder\.typicode\.com\/users\//.test(codeOnly),
            message: 'Use: const res = await fetch(`https://jsonplaceholder.typicode.com/users/${id}`);',
          },
          {
            name: 'loadUser checks res.ok before trusting the response',
            ok: /\.ok\b/.test(codeOnly),
            message: 'Add: if (!res.ok) { throw new Error(...); }',
          },
          {
            name: 'loadUser returns the awaited res.json() result',
            ok: /await\s+[\w$]+\.json\(\)/.test(codeOnly),
            message: 'Return the parsed data with: return await res.json();',
          },
          {
            name: `loadUserName uses try/catch and returns '${getFetchVariant(sub).fallbackWord}' on failure`,
            ok:
              /\btry\b/.test(codeOnly) &&
              /\bcatch\b/.test(codeOnly) &&
              (codeOnly.includes(`'${getFetchVariant(sub).fallbackWord}'`) || codeOnly.includes(`"${getFetchVariant(sub).fallbackWord}"`)),
            message: `Wrap await loadUser(id) in try { ... } catch { return '${getFetchVariant(sub).fallbackWord}'; } — your word is in the blue box above`,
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
