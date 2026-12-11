const display = document.querySelector('#display');
const buttons = document.querySelectorAll('.buttons button');

let currentInput = '0';
let previousInput = '';
let operator = null;
let shouldReset = false;

function updateDisplay(val) {
  display.textContent = val;
}

function compute(aStr, bStr, op) {
  const a = parseFloat(aStr);
  const b = parseFloat(bStr);
  if (Number.isNaN(a) || Number.isNaN(b)) return 'Error';
  switch (op) {
    case '+':
      return String(Number((a + b).toFixed(10)));
    case '-':
      return String(Number((a - b).toFixed(10)));
    case '*':
      return String(Number((a * b).toFixed(10)));
    case '/':
      if (b === 0) return 'Error';
      return String(Number((a / b).toFixed(10)));
    default:
      return bStr;
  }
}

buttons.forEach((btn) => {
  btn.addEventListener('click', () => {
    const value = btn.dataset.value || btn.textContent.trim();

    if (value === 'C') {
      currentInput = '0';
      previousInput = '';
      operator = null;
      shouldReset = false;
      updateDisplay(currentInput);
      return;
    }

    if (['+', '-', '*', '/'].includes(value)) {
      if (operator && previousInput !== '' && !shouldReset) {
        currentInput = compute(previousInput, currentInput, operator);
        updateDisplay(currentInput);
      }
      previousInput = currentInput;
      operator = value;
      shouldReset = true;
      return;
    }

    if (value === '=') {
      if (operator && previousInput !== '') {
        currentInput = compute(previousInput, currentInput, operator);
        previousInput = '';
        operator = null;
        shouldReset = true;
        updateDisplay(currentInput);
      }
      return;
    }

    if (value === '.') {
      if (shouldReset) {
        currentInput = '0.';
        shouldReset = false;
      } else if (!currentInput.includes('.')) {
        currentInput += '.';
      }
      updateDisplay(currentInput);
      return;
    }

    if (/^[0-9]$/.test(value)) {
      if (currentInput === '0' || currentInput === 'Error' || shouldReset) {
        currentInput = value;
        shouldReset = false;
      } else {
        currentInput += value;
      }
      updateDisplay(currentInput);
    }
  });
});
