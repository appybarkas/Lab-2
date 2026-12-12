export interface LessonMeta {
  id: string;
  path: string;
  title: string;
  part: string;
}

/**
 * Single source of truth for lesson order, gating, and progress.
 * Array order = unlock order (lesson N requires all previous completed).
 * Titles are numbered to match this order — renumber when inserting/moving.
 * "Adding JavaScript to HTML" is taught right after the DOM lesson
 * (lessons 11-12), inside the Data & DOM chapter, followed by Modules.
 * Classes sit after Arrow Functions; Fetch API closes the Async chapter.
 */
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
    id: 'arrow-functions',
    path: '/1-javascript-basics/2-control-and-functions/3-arrow-functions',
    title: '6. Arrow Functions',
    part: 'JavaScript Fundamentals',
  },
  {
    id: 'classes',
    path: '/1-javascript-basics/2-control-and-functions/4-classes',
    title: '7. Classes & Objects with class',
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
    id: 'script-tag-inline',
    path: '/1-javascript-basics/3-data-and-dom/4-script-tag-inline',
    title: '11. Adding JavaScript with <script> Tag',
    part: 'JavaScript Fundamentals',
  },
  {
    id: 'external-script-file',
    path: '/1-javascript-basics/3-data-and-dom/5-external-script-file',
    title: '12. Linking an External JavaScript File',
    part: 'JavaScript Fundamentals',
  },
  {
    id: 'modules',
    path: '/1-javascript-basics/3-data-and-dom/6-modules',
    title: '13. Modules: import & export',
    part: 'JavaScript Fundamentals',
  },
  {
    id: 'promises',
    path: '/1-javascript-basics/4-async-javascript/1-promises',
    title: '14. Promises',
    part: 'JavaScript Fundamentals',
  },
  {
    id: 'async-await',
    path: '/1-javascript-basics/4-async-javascript/2-async-await',
    title: '15. Async/Await',
    part: 'JavaScript Fundamentals',
  },
  {
    id: 'fetch-api',
    path: '/1-javascript-basics/4-async-javascript/3-fetch-api',
    title: '16. Fetch API: Loading Data from the Web',
    part: 'JavaScript Fundamentals',
  },
  {
    id: 'calculator-html',
    path: '/2-calculator-project/1-guided-calculator/1-html-structure',
    title: '17. Calculator HTML Structure',
    part: 'Calculator App Project',
  },
  {
    id: 'calculator-css',
    path: '/2-calculator-project/1-guided-calculator/2-css-styling',
    title: '18. Calculator CSS Styling',
    part: 'Calculator App Project',
  },
  {
    id: 'calculator-js',
    path: '/2-calculator-project/1-guided-calculator/3-js-logic-and-evaluation',
    title: '19. Calculator JS, Playwright Grade & PDF',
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