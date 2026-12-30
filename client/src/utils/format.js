export const timeAgo = (date) => {
  const mins = Math.floor((Date.now() - new Date(date).getTime()) / 60000);
  if (mins < 1) return 'just now';
  if (mins < 60) return `${mins}m ago`;
  const hrs = Math.floor(mins / 60);
  if (hrs < 24) return `${hrs}h ago`;
  return `${Math.floor(hrs / 24)}d ago`;
};

const SYMBOLS = {
  times: '×', cdot: '·', div: '÷', pm: '±', leq: '≤', le: '≤', geq: '≥', ge: '≥', neq: '≠', ne: '≠',
  approx: '≈', to: '→', rightarrow: '→', Rightarrow: '⇒', implies: '⇒', infty: '∞', int: '∫', sum: '∑',
  partial: '∂', pi: 'π', theta: 'θ', alpha: 'α', beta: 'β', lambda: 'λ', mu: 'μ', omega: 'ω', Delta: 'Δ',
};
const FUNCTIONS = /^(sin|cos|tan|cot|sec|csc|log|ln|exp|lim|max|min|det)$/;

const plainFormula = (tex) => tex
  .replace(/\\[dt]?frac\s*\{([^{}]*)\}\s*\{([^{}]*)\}/g, '$1/$2')
  .replace(/\\sqrt\s*\{([^{}]*)\}/g, '√($1)')
  .replace(/\\(?:begin|end)\{[^}]*\}?/g, ' ')
  .replace(/\\([a-zA-Z]+)/g, (_, name) => SYMBOLS[name] || (FUNCTIONS.test(name) ? name : ' '))
  .replace(/\\./g, ' ')
  .replace(/[{}&\\]/g, '');

// One-line preview of a markdown answer. The preview may end inside a formula.
export const plainText = (markdown = '') =>
  markdown
    .replace(/\$\$([\s\S]*?)(?:\$\$|$)|\\\[([\s\S]*?)(?:\\\]|$)|\\\(([\s\S]*?)(?:\\\)|$)|(?<!\\)\$(?=\S)([^$\n]*?\S)(?:\$(?!\d)|$)/g,
      (match, ...bodies) => {
        const tex = bodies.slice(0, 4).find(body => body !== undefined) || '';
        return /^\$\d[\d,.]*(\s|$)/.test(match) ? match : plainFormula(tex);
      })
    .replace(/\\\$/g, '$')
    .replace(/[#*_`>|]+/g, ' ').replace(/\s+/g, ' ').trim();
