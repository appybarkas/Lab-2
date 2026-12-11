export interface LessonMeta {
  id: string;
  path: string;
  title: string;
  part: string;
}

export const CURRICULUM_LESSONS: LessonMeta[] = [
  {
    id: 'variables-and-types',
    path: '/1-javascript-basics/1-core-syntax/1-variables-and-types',
    title: '1. Variables & Data Types',
    part: 'JavaScript Fundamentals',
  },
  {
    id: 'operators-and-expressions',
    path: '/1-javascript-basics/1-core-syntax/2-operators-and-expressions',
    title: '2. Operators & Expressions',
    part: 'JavaScript Fundamentals',
  },
  {
    id: 'conditionals',
    path: '/1-javascript-basics/1-core-syntax/3-conditionals',
    title: '3. Conditionals & Branching',
    part: 'JavaScript Fundamentals',
  },
  {
    id: 'loops',
    path: '/1-javascript-basics/2-control-and-functions/1-loops',
    title: '4. Loops & Iteration',
    part: 'JavaScript Fundamentals',
  },
  {
    id: 'functions',
    path: '/1-javascript-basics/2-control-and-functions/2-functions',
    title: '5. Functions & Scope',
    part: 'JavaScript Fundamentals',
  },
  {
    id: 'arrays',
    path: '/1-javascript-basics/3-data-and-dom/1-arrays',
    title: '6. Arrays & Array Methods',
    part: 'JavaScript Fundamentals',
  },
  {
    id: 'objects',
    path: '/1-javascript-basics/3-data-and-dom/2-objects',
    title: '7. Objects & Destructuring',
    part: 'JavaScript Fundamentals',
  },
  {
    id: 'dom-and-events',
    path: '/1-javascript-basics/3-data-and-dom/3-dom-and-events',
    title: '8. DOM & Event Listeners',
    part: 'JavaScript Fundamentals',
  },
  {
    id: 'calculator-html',
    path: '/2-calculator-project/1-guided-calculator/1-html-structure',
    title: '9. Calculator HTML Structure',
    part: 'Calculator App Project',
  },
  {
    id: 'calculator-css',
    path: '/2-calculator-project/1-guided-calculator/2-css-styling',
    title: '10. Calculator CSS Styling',
    part: 'Calculator App Project',
  },
  {
    id: 'calculator-js',
    path: '/2-calculator-project/1-guided-calculator/3-js-logic-and-evaluation',
    title: '11. Calculator JS, Playwright Grade & PDF',
    part: 'Calculator App Project',
  },
];

export function normalizeLessonPath(pathname: string): string {
  const clean = pathname.replace(/\/+$/, '') || '/';
  if (clean === '/') {
    return CURRICULUM_LESSONS[0].path;
  }
  return clean;
}

export function getLessonIndexByPath(pathname: string): number {
  const norm = normalizeLessonPath(pathname);
  return CURRICULUM_LESSONS.findIndex((l) => l.path === norm);
}

export function getLessonIndexById(id: string): number {
  return CURRICULUM_LESSONS.findIndex((l) => l.id === id);
}
