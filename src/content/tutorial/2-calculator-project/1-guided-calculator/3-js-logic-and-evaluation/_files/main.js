const display = document.querySelector('#display');
const buttons = document.querySelectorAll('.buttons button');

let currentInput = '0';
let previousInput = '';
let operator = null;
let shouldReset = false;

function updateDisplay(val) {
  display.textContent = val;
}

// TODO: Add click event listeners to all buttons to handle digits, '.', '+', '-', '*', '/', '=', and 'C'
buttons.forEach((btn) => {
  btn.addEventListener('click', () => {
    const value = btn.dataset.value || btn.textContent.trim();
    // Implement calculator logic here
    updateDisplay(value);
  });
});
