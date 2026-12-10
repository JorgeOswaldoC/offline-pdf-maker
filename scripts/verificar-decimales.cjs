/* Run with node scripts/verificar-decimales.cjs. No app dependencies required. */
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const vm = require('node:vm');

const context = vm.createContext({});
vm.runInContext(fs.readFileSync(path.join(__dirname, '../js/decimal-input.js'), 'utf8'), context);
const normalize = value => vm.runInContext(`DecimalInput.normalize(${JSON.stringify(value)})`, context);

// Measurements must survive saving without losing their entered precision.
for (const [entered, saved] of [
  ['0.130', '0.130'], ['0,130', '0.130'], ['0.000', '0.000'],
  ['12.345', '12.345'], ['-1,230', '-1.230'], ['2800.000', '2800.000'],
  ['123.456789', '123.456789'], ['12345678901234567890.123', '12345678901234567890.123'],
  [' 7.120 ', '7.120'], ['', ''], ['-', '-'], ['0.', '0.'],
]) {
  assert.equal(normalize(entered), saved, `Conservar la lectura: ${entered}`);
}
console.log('12 comprobaciones correctas: precisión decimal y ediciones parciales.');
