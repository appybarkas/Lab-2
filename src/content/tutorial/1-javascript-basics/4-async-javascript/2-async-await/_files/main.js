// Provided helper: resolves with `Waited ${ms}ms` after ms milliseconds.
function delay(ms) {
  return new Promise((resolve) => setTimeout(() => resolve(`Waited ${ms}ms`), ms));
}

// TODO: Implement waitAndGreet(name) as an async function.
//       Await delay(10), then return `Hello, ${name}!`.
function waitAndGreet(name) {
  // TODO
}

// TODO: Implement getValue() as an async function.
//       Await Promise.resolve(<your-number>) and return the value.
//       (your number is in the blue box above the Exercise Gate)
function getValue() {
  // TODO
}

// TODO: Implement safeFetch() as an async function using try/catch:
//       try to await Promise.reject(new Error('Network error')),
//       and return '<your-fallback-word>' from the catch block (blue box above).
function safeFetch() {
  // TODO
}