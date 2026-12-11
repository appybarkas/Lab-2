const calculatorState = {
  currentValue: 0,
  add(n) {
    this.currentValue += n;
    return this.currentValue;
  },
  reset() {
    this.currentValue = 0;
    return 0;
  },
};
