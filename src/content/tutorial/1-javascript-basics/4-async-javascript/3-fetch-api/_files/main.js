// Load a user from the free practice API:
//   https://jsonplaceholder.typicode.com/users/<id>
// TODO: fetch the URL, throw an Error if res.ok is false,
//       then return the awaited res.json() result.
async function loadUser(id) {
  // TODO: const res = await fetch(`https://jsonplaceholder.typicode.com/users/${id}`);
  // TODO: if (!res.ok) throw new Error(...);
  // TODO: return await res.json();
  return null;
}

// TODO: inside try, await loadUser(id) and return user.name.
//       In catch, return '<your-word>' (your personal word is in the blue box above the Exercise Gate).
async function loadUserName(id) {
  // TODO: try { const user = await loadUser(id); return user.name; }
  // TODO: catch { return '<your-word>'; }
  return '';
}