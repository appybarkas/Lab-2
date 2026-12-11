export interface LessonMeta {
  id: string;
  path: string;
  title: string;
  part: string;
}

export const CURRICULUM_LESSONS: LessonMeta[] = [
  {
    id: 'script-tag-inline',
    path: '/1-javascript-basics/0-adding-javascript-to-html/1-script-tag-inline',
    title: '1. Adding JavaScript with <script> Tag',
    part: 'Adding JavaScript to HTML',
  },
  {
    id: 'external-script-file',
    path: '/1-javascript-basics/0-adding-javascript-to-html/2-external-script-file',
    title: '2. Linking an External JavaScript File',
    part: 'Adding JavaScript to HTML',
  },
  {
    id: 'variables-and-types',
    path: '/1-javascript-basics/1-core-syntax/1-variables-and-types',
    title: '3. Variables & Data Types',
    part: 'JavaScript Fundamentals',
  },
  {
    id: 'operators-and-expressions',
    path: '/1-javascript-basics/1-core-syntax/2-operators-and-expressions',
    title: '4. Operators & Expressions',
    part: 'JavaScript Fundamentals',
  },
  {
    id: 'conditionals',
    path: '/1-javascript-basics/1-core-syntax/3-conditionals',
    title: '5. Conditionals & Branching',
    part: 'JavaScript Fundamentals',
  },
  {
    id: 'loops',
    path: '/1-javascript-basics/2-control-and-functions/1-loops',
    title: '6. Loops & Iteration',
    part: 'JavaScript Fundamentals',
  },
  {
    id: 'functions',
    path: '/1-javascript-basics/2-control-and-functions/2-functions',
    title: '7. Functions & Scope',
    part: 'JavaScript Fundamentals',
  },
  {
    id: 'arrays',
    path: '/1-javascript-basics/3-data-and-dom/1-arrays',
    title: '8. Arrays & Array Methods',
    part: 'JavaScript Fundamentals',
  },
  {
    id: 'objects',
    path: '/1-javascript-basics/3-data-and-dom/2-objects',
    title: '9. Objects & Destructuring',
    part: 'JavaScript Fundamentals',
  },
  {
    id: 'dom-and-events',
    path: '/1-javascript-basics/3-data-and-dom/3-dom-and-events',
    title: '10. DOM & Event Listeners',
    part: 'JavaScript Fundamentals',
  },
  {
    id: 'calculator-html',
    path: '/2-calculator-project/1-guided-calculator/1-html-structure',
    title: '11. Calculator HTML Structure',
    part: 'Calculator App Project',
  },
  {
    id: 'calculator-css',
    path: '/2-calculator-project/1-guided-calculator/2-css-styling',
    title: '12. Calculator CSS Styling',
    part: 'Calculator App Project',
  },
  {
    id: 'calculator-js',
    path: '/2-calculator-project/1-guided-calculator/3-js-logic-and-evaluation',
    title: '13. Calculator JS, Playwright Grade & PDF',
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
