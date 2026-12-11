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
//       Await Promise.resolve(42) and return the value.
function getValue() {
  // TODO
}

// TODO: Implement safeFetch() as an async function using try/catch:
//       try to await Promise.reject(new Error('Network error')),
//       and return 'fallback' from the catch block.
function safeFetch() {
  // TODO
}