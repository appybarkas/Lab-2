/**
 * Per-student exercise variants.
 *
 * Every student's exercises are seeded deterministically from their account
 * id (`sub` from the signed session). The same student always gets the same
 * variant (stable across reloads, retries, and devices), while different
 * students get different values, names, phrases, and test inputs — so a
 * copied answer or hard-coded result fails for everyone else.
 *
 * This module is shared by:
 *  - src/lib/exercise-tests.ts  (client-side lesson checks)
 *  - src/components/ExerciseGate.tsx / CalculatorGrader.tsx (your-values banner)
 *  - src/pages/api/grade-calculator.ts + playwright-grader (project grading;
 *    the server derives the variant from the verified session, never from
 *    client-sent data)
 *
 * It contains NO solutions — only the randomized parameters each student is
 * asked to work with.
 */

function hashSeed(input: string): number {
  // FNV-1a 32-bit — small, deterministic, dependency-free.
  let h = 0x811c9dc5;
  for (let i = 0; i < input.length; i++) {
    h ^= input.charCodeAt(i);
    h = Math.imul(h, 0x01000193);
  }
  return h >>> 0;
}

class VariantRng {
  private state: number;
  constructor(seedInput: string) {
    this.state = hashSeed(seedInput) || 1;
  }
  private nextUint(): number {
    // mulberry32
    this.state = (this.state + 0x6d2b79f5) | 0;
    let t = this.state;
    t = Math.imul(t ^ (t >>> 15), t | 1);
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
    return (t ^ (t >>> 14)) >>> 0;
  }
  /** Integer in [min, max] inclusive. */
  int(min: number, max: number): number {
    return min + (this.nextUint() % (max - min + 1));
  }
  pick<T>(arr: readonly T[]): T {
    return arr[this.nextUint() % arr.length];
  }
}

function rngFor(sub: string | undefined, lessonId: string): VariantRng {
  return new VariantRng(`${sub || 'anonymous-student'}::${lessonId}`);
}

const FULL_NAMES = [
  'Asha Verma', 'Rahul Mehta', 'Priya Nair', 'Kiran Patel', 'Sneha Reddy',
  'Arjun Singh', 'Divya Iyer', 'Rohan Gupta', 'Meera Joshi', 'Vikram Rao',
  'Ananya Das', 'Kabir Malhotra', 'Lakshmi Menon', 'Aditya Kulkarni',
  'Sara Thomas', 'Nikhil Bose', 'Pooja Sharma', 'Ravi Chandran',
] as const;

const FIRST_NAMES = [
  'Asha', 'Rahul', 'Priya', 'Kiran', 'Sneha', 'Arjun', 'Divya', 'Rohan',
  'Meera', 'Vikram', 'Ananya', 'Kabir', 'Sara', 'Nikhil', 'Pooja', 'Ravi',
] as const;

// ---------- Lesson variants (literal values shown to the student) ----------

export function getVariablesVariant(sub?: string) {
  const rng = rngFor(sub, 'variables-and-types');
  return { studentName: rng.pick(FULL_NAMES), age: rng.int(17, 60) };
}

export function getOperatorsVariant(sub?: string) {
  const rng = rngFor(sub, 'operators-and-expressions');
  return {
    a: rng.int(11, 99),
    b: rng.int(11, 99),
    c: rng.int(3, 15),
    d: rng.int(3, 15),
    age: rng.int(16, 30),
  };
}

export function getModulesVariant(sub?: string) {
  const rng = rngFor(sub, 'modules');
  return { a: rng.int(2, 20), b: rng.int(2, 20), c: rng.int(2, 9), d: rng.int(2, 9) };
}

export function getPromisesVariant(sub?: string) {
  const rng = rngFor(sub, 'promises');
  return {
    codeWord: rng.pick(['ready', 'done', 'great', 'super', 'happy', 'bright', 'calm', 'swift'] as const),
    delayMs: rng.int(5, 50),
  };
}

export function getAsyncVariant(sub?: string) {
  const rng = rngFor(sub, 'async-await');
  return {
    magic: rng.int(11, 99),
    fallbackWord: rng.pick(['fallback', 'backup', 'default', 'standby', 'safety'] as const),
    name: rng.pick(FIRST_NAMES),
  };
}

export function getFetchVariant(sub?: string) {
  const rng = rngFor(sub, 'fetch-api');
  return {
    fallbackWord: rng.pick(['Unknown', 'Not found', 'Anonymous'] as const),
    userId: rng.int(1, 10),
  };
}

export function getScriptInlineVariant(sub?: string) {
  const rng = rngFor(sub, 'script-tag-inline');
  const name = rng.pick(FIRST_NAMES);
  const phrase = rng.pick([
    `Welcome, ${name}! JavaScript works!`,
    `Hello, ${name}! This text was changed by JavaScript!`,
    `Hi ${name}! Your inline script ran!`,
    `${name}, JavaScript just changed this text!`,
  ] as const);
  return { phrase };
}

export function getExternalScriptVariant(sub?: string) {
  const rng = rngFor(sub, 'external-script-file');
  const name = rng.pick(FIRST_NAMES);
  const phrase = rng.pick([
    `Hello from your external file, ${name}!`,
    `${name}, an external JavaScript file changed this text!`,
    `Welcome, ${name}! Loaded from main.js!`,
    `Hi ${name}! Your external script ran!`,
  ] as const);
  return { phrase };
}

// ---------- Lesson variants (private test inputs; general code required) ----------

export function getConditionalsVariant(sub?: string) {
  const rng = rngFor(sub, 'conditionals');
  return { positive: rng.int(1, 99), negative: -rng.int(1, 99) };
}

export function getLoopsVariant(sub?: string) {
  const rng = rngFor(sub, 'loops');
  const n1 = rng.int(3, 12);
  const n2 = n1 + rng.int(5, 15);
  return { n1, n2 };
}

export function getFunctionsVariant(sub?: string) {
  const rng = rngFor(sub, 'functions');
  return { a: rng.int(2, 20), b: rng.int(2, 9) };
}

export function getArraysVariant(sub?: string) {
  const rng = rngFor(sub, 'arrays');
  const arr1: number[] = [];
  for (let i = 0; i < 6; i++) arr1.push(rng.int(1, 12));
  if (!arr1.some((n) => n % 2 === 0)) arr1[1] = arr1[1] + 1;
  const arr2: number[] = [];
  for (let i = 0; i < 3; i++) arr2.push(rng.int(1, 9) * 2 - 1); // always odd
  return { arr1, arr2 };
}

export function getObjectsVariant(sub?: string) {
  const rng = rngFor(sub, 'objects');
  return { x: rng.int(2, 9), y: rng.int(2, 9) };
}

export function getDomVariant(sub?: string) {
  const rng = rngFor(sub, 'dom-and-events');
  return { clicks: rng.int(2, 6) };
}

export function getArrowVariant(sub?: string) {
  const rng = rngFor(sub, 'arrow-functions');
  return {
    name: rng.pick(FIRST_NAMES),
    arr: [rng.int(1, 9), rng.int(1, 9), rng.int(1, 9)],
  };
}

export function getClassesVariant(sub?: string) {
  const rng = rngFor(sub, 'classes');
  const rollNo = `${rng.int(2019, 2025)}${rng.pick(['CS', 'IT', 'EC', 'ME', 'EE', 'AI'] as const)}${rng.int(100, 999)}`;
  return { name: rng.pick(FULL_NAMES), rollNo };
}

// ---------- Calculator project variants ----------

/** Personal code every student must show as their calculator heading. */
export function getCalculatorCode(sub?: string): string {
  const rng = rngFor(sub, 'calculator');
  return `CALC-${rng.int(1000, 9999)}`;
}

const CSS_COLORS = [
  { name: 'Ocean Blue', hex: '#1d4ed8' },
  { name: 'Forest Green', hex: '#15803d' },
  { name: 'Sunset Orange', hex: '#c2410c' },
  { name: 'Royal Purple', hex: '#6d28d9' },
  { name: 'Crimson Red', hex: '#b91c1c' },
  { name: 'Teal Splash', hex: '#0f766e' },
  { name: 'Golden Amber', hex: '#b45309' },
  { name: 'Slate Grey', hex: '#475569' },
] as const;

export function getCalculatorCssVariant(sub?: string) {
  const rng = rngFor(sub, 'calculator-css');
  return rng.pick(CSS_COLORS);
}

export interface CalculatorGradingData {
  code: string;
  /** Two-digit string typed digit-by-digit (first digit never 0). */
  digitEntry: string;
  add: [number, number];
  mul: [number, number];
  sub: [number, number];
  /** [dividend, divisor] with an exact integer quotient. */
  div: [number, number];
  /** Decimal halves like "2.5" + "7.5" (exact binary-safe sum). */
  dec: [string, string];
  divZeroDividend: number;
}

/**
 * Project grading operands, derived server-side from the verified session
 * `sub`. The calculator itself is identical for everyone — only the numbers
 * that get typed during grading differ per student.
 */
export function getCalculatorProjectVariant(sub?: string): CalculatorGradingData {
  const rng = rngFor(sub, 'calculator-js');
  const subA = rng.int(15, 40);
  const divisor = rng.int(2, 9);
  const quotient = rng.int(2, 9);
  return {
    code: getCalculatorCode(sub),
    digitEntry: `${rng.int(1, 9)}${rng.int(0, 9)}`,
    add: [rng.int(11, 29), rng.int(3, 15)],
    mul: [rng.int(3, 12), rng.int(3, 9)],
    sub: [subA, rng.int(2, subA - 2)],
    div: [divisor * quotient, divisor],
    dec: [`${rng.int(0, 9)}.5`, `${rng.int(1, 9)}.5`],
    divZeroDividend: rng.int(2, 9),
  };
}

// ---------- Banner text shown to the student ----------

const PRIVATE_INPUTS_NOTE =
  'Your code will be tested with private values generated from your account — write general code that works for any similar input. Hard-coded answers will fail.';

/**
 * Lines for the "your personal exercise" banner in ExerciseGate.
 * Literal-value lessons list the student's exact targets; function lessons
 * explain that test inputs are private (generated from their account).
 */
export function describeVariant(lessonId: string, sub?: string): string[] {
  switch (lessonId) {
    case 'variables-and-types': {
      const v = getVariablesVariant(sub);
      return [`studentName = "${v.studentName}"`, `age = ${v.age}`, 'isEnrolled = true'];
    }
    case 'operators-and-expressions': {
      const v = getOperatorsVariant(sub);
      return [
        `sum = ${v.a} + ${v.b}   ·   product = ${v.c} * ${v.d}`,
        `age = ${v.age}  →  isAdult = (age >= 18)`,
        'summary must contain both the sum and product values',
      ];
    }
    case 'script-tag-inline':
      return [`Set the #message text to exactly: "${getScriptInlineVariant(sub).phrase}"`];
    case 'external-script-file':
      return [`Set the #message text to exactly: "${getExternalScriptVariant(sub).phrase}"`];
    case 'modules': {
      const v = getModulesVariant(sub);
      return [`getTotal() must return add(${v.a}, ${v.b}) + multiply(${v.c}, ${v.d}) using the imported helpers`];
    }
    case 'promises':
      return [`fetchStatus() must resolve with '${getPromisesVariant(sub).codeWord}'`];
    case 'async-await': {
      const v = getAsyncVariant(sub);
      return [
        `getValue() must await Promise.resolve(${v.magic}) and return it`,
        `safeFetch() catch block must return '${v.fallbackWord}'`,
      ];
    }
    case 'fetch-api':
      return [`loadUserName() catch block must return '${getFetchVariant(sub).fallbackWord}'`];
    case 'calculator-html':
      return [`Add a heading to your page containing your personal code: ${getCalculatorCode(sub)}`];
    case 'calculator-css': {
      const c = getCalculatorCssVariant(sub);
      return [`Use your assigned color ${c.hex} (${c.name}) somewhere in style.css — e.g. as a button background`];
    }
    case 'conditionals':
    case 'loops':
    case 'functions':
    case 'arrow-functions':
    case 'classes':
    case 'arrays':
    case 'objects':
    case 'dom-and-events':
      return [PRIVATE_INPUTS_NOTE];
    default:
      return [];
  }
}