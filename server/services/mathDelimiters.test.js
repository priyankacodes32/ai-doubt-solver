const test = require('node:test');
const assert = require('node:assert/strict');
const { createDelimiterConverter } = require('./mathDelimiters');

const convert = (pieces) => {
  const converter = createDelimiterConverter();
  return pieces.map(converter.push).join('') + converter.flush();
};

const cases = [
  ['inline', 'Let \\(x^2\\) be', 'Let $x^2$ be'],
  ['inline with spaces', 'Let \\( x \\) be', 'Let $x$ be'],
  ['display', 'So\n\\[\n  \\frac{a}{b}\n\\]\nend', 'So\n$$\n  \\frac{a}{b}\n$$\nend'],
  ['row spacing', '\\[a\\\\[4pt]b\\]', '$$a\\\\[4pt]b$$'],
  ['sized brackets', '\\(\\left( x \\right)\\)', '$\\left( x \\right)$'],
  ['dollars and prices', '$x$ costs \\$5', '$x$ costs \\$5'],
  ['fenced code', '```js\n/\\(a\\)/\n```\n\\(x\\)', '```js\n/\\(a\\)/\n```\n$x$'],
  ['inline code', 'Use `\\(` for \\(x\\)', 'Use `\\(` for $x$'],
  ['a stray backtick', 'A ` tick\n\n\\(x\\)', 'A ` tick\n\n$x$'],
  ['whitespace and plain text', ' a  b\n\n- c\n', ' a  b\n\n- c\n'],
  ['a trailing backslash', 'a \\', 'a \\'],
];

for (const [name, input, expected] of cases) {
  test(`converts ${name}, however it is cut`, () => {
    assert.equal(convert([input]), expected);
    assert.equal(convert([...input]), expected);
    for (let cut = 1; cut < input.length; cut += 1) {
      assert.equal(convert([input.slice(0, cut), input.slice(cut)]), expected);
    }
  });
}
