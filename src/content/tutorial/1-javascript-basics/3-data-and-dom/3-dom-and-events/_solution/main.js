function setupClickCounter(root) {
  let count = 0;
  const btn = root.querySelector('#inc-btn');
  const display = root.querySelector('#count-display');

  btn?.addEventListener('click', () => {
    count += 1;
    if (display) {
      display.textContent = String(count);
    }
  });
}
