// Prepares an answer for remark-math. Models mix delimiters (\( \), \[ \], $$x$$ on
// one line, prices in dollars), and while streaming the last formula is often cut
// in half. The result only has $...$ inline and $$ fences on their own lines.

// A fence may sit inside a list item or a quote. Unclosed, it runs to the end.
const FENCE = /^((?:[ \t]|>|[-*+][ \t]|\d+[.)][ \t])*)(`{3,}|~{3,})[^\n]*(?:\n[\s\S]*?(?:\n[ \t>]*\2[`~]*[ \t]*(?=\n|$)|$)|$)/;
const INLINE_CODE = /^(`+)(?!`)[\s\S]*?[^`]\1(?!`)/;
const ENVIRONMENT = /^\\begin\{([a-zA-Z]+\*?)\}[\s\S]*?\\end\{\1\}/;
const CONTAINER = /^(?:[ \t]|>|[-*+][ \t]|\d+[.)][ \t])*/;

// "$5 per kg": an amount followed by a word or the end of a phrase
const PRICE = /^\d[\d,.]*(?:[kKmMbB]n?)?(?:[.,;:!?)]?\s+[A-Za-z(]{2}|[.,;:!?)]+\s)/;

const isEscaped = (text, index) => {
  let slashes = 0;
  while (text[index - 1 - slashes] === '\\') slashes += 1;
  return slashes % 2 === 1;
};

const findUnescaped = (text, token, from) => {
  let index = text.indexOf(token, from);
  while (index !== -1 && isEscaped(text, index)) index = text.indexOf(token, index + 1);
  return index;
};

const paragraphEnd = (text, from) => {
  const blank = text.slice(from).search(/\n[ \t>]*\n/);
  return blank === -1 ? text.length : from + blank;
};

// Closing index of a $...$ opened just before `from`, or -1 when it is not math
const findInlineClose = (text, from) => {
  const close = findUnescaped(text, '$', from);
  if (close === -1 || close > paragraphEnd(text, from)) return -1;
  const body = text.slice(from, close);
  if (!body.trim() || /\d/.test(text[close + 1] || '')) return -1;
  const spaced = [/^\s/.test(body), /\s$/.test(body)];
  if (!spaced[0] && !spaced[1]) return close;
  // "$ x^2 $" is sloppy math; "$5 and $x$" is a price followed by math
  return spaced[0] && spaced[1] && /[\\^_=]/.test(body) ? close : -1;
};

// remark-math ends a formula at any dollar, even an escaped one
const cleanBody = (body) => body.trim().replace(/\\\$/g, '\\text{\\textdollar}');

const inlineMath = (body, inTable) => {
  let tex = cleanBody(body).replace(/\s*\n[\s>]*/g, ' ');
  // A bare pipe would start a new table cell
  if (inTable) tex = tex.replace(/\\\|/g, '\\Vert ').replace(/\|/g, '\\vert ');
  return tex ? `$${tex}$` : '';
};

export const prepareMath = (text = '', { streaming = false } = {}) => {
  let out = '';
  let i = 0;

  const currentLine = () => out.slice(out.lastIndexOf('\n') + 1);
  const isTableLine = () => /^[\s>]*\|/.test(currentLine());

  const pushDisplay = (body) => {
    const line = currentLine();
    // Headings, table rows and bold text can't hold a block
    if (/^[\s>]*#/.test(line) || isTableLine() || /[*_]$/.test(line)) {
      out += inlineMath(body, isTableLine());
      return;
    }
    // Keep the formula inside the list item or quote it belongs to
    const container = line.match(CONTAINER)[0];
    const indent = container.replace(/[^>\s]/g, ' ');
    const punctuation = /^[ \t]*([.,;])(?=\s|$)/.exec(text.slice(i));
    if (punctuation) i += punctuation[0].length;
    const lines = `${cleanBody(body)}${punctuation?.[1] || ''}`
      .split('\n').map(l => l.replace(/^[\s>]+/, '')).filter(Boolean);

    if (line.trim() && line !== container) out = `${out.trimEnd()}\n${indent}`;
    out += `$$\n${lines.map(l => indent + l).join('\n')}\n${indent}$$`;
    // Whatever follows on the same line continues below the formula
    const rest = /^[ \t]*/.exec(text.slice(i))[0].length;
    if (i + rest < text.length && text[i + rest] !== '\n') {
      i += rest;
      out += `\n${indent}`;
    }
  };

  // An opener with no closer: wait for the rest, or show what there is
  const pushUnclosed = (openLength, isDisplay) => {
    if (streaming) {
      i = text.length;
      return;
    }
    const end = paragraphEnd(text, i + openLength);
    const body = text.slice(i + openLength, end);
    i = end;
    if (!body.trim()) return;
    if (isDisplay) pushDisplay(body);
    else out += inlineMath(body, isTableLine());
  };

  while (i < text.length) {
    const atLineStart = i === 0 || text[i - 1] === '\n';
    const rest = text.slice(i);
    const code = (atLineStart && FENCE.exec(rest)) || (text[i] === '`' && INLINE_CODE.exec(rest));

    if (code) {
      out += code[0];
      i += code[0].length;
    } else if (text[i] === '`') {
      const run = /^`+/.exec(rest)[0];
      out += run;
      i += run.length;
    } else if (rest.startsWith('$$') || rest.startsWith('\\[')) {
      const close = findUnescaped(text, text[i] === '$' ? '$$' : '\\]', i + 2);
      if (close === -1) {
        pushUnclosed(2, true);
      } else {
        const body = text.slice(i + 2, close);
        i = close + 2;
        if (body.trim()) pushDisplay(body);
      }
    } else if (rest.startsWith('\\(')) {
      const close = findUnescaped(text, '\\)', i + 2);
      if (close === -1 || close > paragraphEnd(text, i)) {
        pushUnclosed(2, false);
      } else {
        out += inlineMath(text.slice(i + 2, close), isTableLine());
        i = close + 2;
      }
    } else if (rest.startsWith('\\begin{')) {
      const environment = ENVIRONMENT.exec(rest);
      if (environment) {
        i += environment[0].length;
        pushDisplay(environment[0]);
      } else {
        pushUnclosed(0, true);
      }
    } else if (text[i] === '$') {
      const close = findInlineClose(text, i + 1);
      const isOpen = findUnescaped(text, '$', i + 1) === -1
        && paragraphEnd(text, i) === text.length && !PRICE.test(rest.slice(1));
      if (close !== -1) {
        out += inlineMath(text.slice(i + 1, close), isTableLine());
        i = close + 1;
      } else if (streaming && isOpen) {
        i = text.length;
      } else {
        out += '\\$';
        i += 1;
      }
    } else if (text[i] === '\\') {
      // Half a delimiter at the very end is not shown yet
      if (streaming && rest.length === 1) break;
      out += rest.slice(0, 2);
      i += 2;
    } else {
      // Jump to the next character that could matter
      const next = rest.slice(1).search(/[`$\\\n]/);
      const length = next === -1 ? rest.length : next + 1 + (rest[next + 1] === '\n' ? 1 : 0);
      out += rest.slice(0, length);
      i += length;
    }
  }

  return out;
};
