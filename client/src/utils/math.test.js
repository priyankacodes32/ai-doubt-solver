import test from 'node:test';
import assert from 'node:assert/strict';
import { prepareMath } from './math.js';
import { plainText } from './format.js';

const cases = [
  ['keeps inline math', 'Let $x^2$ be', 'Let $x^2$ be'],
  ['converts \\( \\)', 'Let \\(x_1\\) be', 'Let $x_1$ be'],
  ['trims loose inline math', '$ x = 1 $', '$x = 1$'],
  ['fences one-line display math', 'So\n\n$$x=1$$\n\nDone', 'So\n\n$$\nx=1\n$$\n\nDone'],
  ['converts \\[ \\]', '\\[\nx=1\n\\]', '$$\nx=1\n$$'],
  ['leaves fenced display math alone', '$$\nx\n$$\n\nHi', '$$\nx\n$$\n\nHi'],
  ['splits display math out of a sentence', 'So $$x$$ holds', 'So\n$$\nx\n$$\nholds'],
  ['pulls punctuation into display math', '$$x$$.\nHi', '$$\nx.\n$$\nHi'],
  ['keeps display math in its list item', '1. $$x$$\n2. b', '1. $$\n   x\n   $$\n2. b'],
  ['keeps indented display math in its list item', '- a\n  \\[x\\]\n- b', '- a\n  $$\n  x\n  $$\n- b'],
  ['keeps display math in a quote', '> \\[\n> x\n> \\]', '> $$\n> x\n> $$'],
  ['wraps a bare environment', '\\begin{pmatrix}1\\\\2\\end{pmatrix}', '$$\n\\begin{pmatrix}1\\\\2\\end{pmatrix}\n$$'],
  ['keeps row spacing inside display math', '$$a\\\\[4pt]b$$', '$$\na\\\\[4pt]b\n$$'],
  ['uses inline math in headings', '## Area $$x$$', '## Area $x$'],
  ['protects pipes in tables', '| $|x|$ | b |', '| $\\vert x\\vert $ | b |'],
  ['escapes prices', 'From $5 to $10', 'From \\$5 to \\$10'],
  ['tells a price from math', 'Pay $5 for $x$ items', 'Pay \\$5 for $x$ items'],
  ['keeps escaped dollars', 'Pay \\$5', 'Pay \\$5'],
  ['keeps dollars inside math', '$c = \\$5$', '$c = \\text{\\textdollar}5$'],
  ['ignores inline code', 'Use `$x$` and `\\(`', 'Use `$x$` and `\\(`'],
  ['ignores fenced code', '```bash\necho $A $B\n```\n$x$', '```bash\necho $A $B\n```\n$x$'],
  ['ignores fenced code in lists', '- a\n  ```\n  $$x$$\n  ```\n- $x$', '- a\n  ```\n  $$x$$\n  ```\n- $x$'],
  ['ignores unclosed code', '```js\nconst a = `$${b}`', '```js\nconst a = `$${b}`'],
  ['closes a truncated formula', 'So $$\\frac{1}{2', 'So\n$$\n\\frac{1}{2\n$$'],
  ['limits a truncated formula to its paragraph', '\\[x\n\nText', '$$\nx\n$$\n\nText'],
  ['handles empty text', '', ''],
];

for (const [name, input, expected] of cases) {
  test(name, () => assert.equal(prepareMath(input), expected));
}

const partial = [
  ['holds open inline math', 'Let $\\frac{a + b', 'Let '],
  ['holds open display math', 'So\n$$\n\\int_0^1 x', 'So\n'],
  ['holds open \\[', 'So \\[ x', 'So '],
  ['holds an open environment', 'So \\begin{pmat', 'So '],
  ['holds half a delimiter', 'So \\', 'So '],
  ['holds a lone dollar', 'So $', 'So '],
  ['holds a half-closed display', 'So $$x$', 'So '],
  ['does not hold prices', 'It costs $5 per kg and', 'It costs \\$5 per kg and'],
  ['shows closed math', 'Let $x$ be $y', 'Let $x$ be '],
];

for (const [name, input, expected] of partial) {
  test(`streaming: ${name}`, () => assert.equal(prepareMath(input, { streaming: true }), expected));
}

test('streaming never shows a raw command, at any cut', () => {
  const answer = 'Take \\(\\frac{a}{b}\\) and $\\sqrt{x + 1}$.\n\n1. So\n   \\[\n   \\begin{pmatrix} 1 & 2 \\\\ 3 & 4 \\end{pmatrix}\n   \\]\n2. $$\\int_0^1 x \\, dx$$ done';
  for (let cut = 0; cut <= answer.length; cut += 1) {
    const shown = prepareMath(answer.slice(0, cut), { streaming: true });
    const prose = shown.replace(/\$\$[\s\S]*?\$\$|\$[^$]*\$/g, '');
    assert.doesNotMatch(prose, /[\\$]/, `cut at ${cut}: ${shown}`);
  }
});

test('plainText turns formulas into readable text', () => {
  assert.equal(plainText('**Area:** $\\frac{a}{b} \\times \\sqrt{x^2}$'), 'Area: a/b × √(x^2)');
  assert.equal(plainText('Costs \\$5'), 'Costs $5');
  assert.equal(plainText('So $$\\frac{a}{'), 'So a');
  assert.equal(plainText('C:\\temp and a_b'), 'C:\\temp and a b');
});
