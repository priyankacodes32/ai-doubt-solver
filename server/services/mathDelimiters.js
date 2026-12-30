// The model often writes \( \) and \[ \] even when told to use dollars. This turns
// them into $ and $$ as the answer streams, wherever the pieces are cut.
// Code is left alone: \( is common in regular expressions.
const DELIMITERS = { '\\(': '$', '\\)': '$', '\\[': '$$', '\\]': '$$' };

const createDelimiterConverter = () => {
  let buffer = '';
  let codeTicks = 0; // length of the backtick run that opened the current code
  let trimNext = false; // "\( x \)" becomes "$x$"

  const convert = (token) => {
    if (token[0] === '`') {
      if (codeTicks === 0) codeTicks = token.length;
      else if (token.length === codeTicks || (codeTicks >= 3 && token.length > codeTicks)) codeTicks = 0;
      return token;
    }
    // A stray backtick must not switch conversion off for the rest of the answer
    if (codeTicks > 0 && codeTicks < 3 && /^\s*\n\s*\n/.test(token)) codeTicks = 0;
    if (codeTicks > 0) return token;

    const command = token.trimStart();
    const space = token.slice(0, token.length - command.length);
    const before = trimNext ? '' : space;
    trimNext = false;
    if (!(command in DELIMITERS)) return before + command;
    trimNext = command === '\\(';
    return (command === '\\)' ? '' : before) + DELIMITERS[command];
  };

  const run = (isEnd) => {
    const pattern = /`+|[^`\\\s]+|\s*\\[^\s]|\s*\\|\s+/y;
    let out = '';
    let done = 0;
    for (let match = pattern.exec(buffer); match; match = pattern.exec(buffer)) {
      const token = match[0];
      const mayGrow = /^`+$|^\s*\\?$/.test(token) && pattern.lastIndex === buffer.length;
      if (mayGrow && !isEnd) break;
      out += convert(token);
      done = pattern.lastIndex;
    }
    buffer = buffer.slice(done);
    return out;
  };

  return {
    push(text) {
      buffer += text;
      return run(false);
    },
    flush: () => run(true),
  };
};

module.exports = { createDelimiterConverter };
