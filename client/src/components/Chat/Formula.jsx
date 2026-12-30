import { memo } from 'react';
import katex from 'katex';
import 'katex/dist/katex.min.css';

// A formula KaTeX can't read is shown as its source, in the text colour.
// trust: false keeps links and raw HTML out of the output.
const OPTIONS = { throwOnError: false, strict: 'ignore', trust: false, errorColor: 'currentColor' };

const render = (tex, displayMode) => {
  try {
    return katex.renderToString(tex, { ...OPTIONS, displayMode });
  } catch {
    return null;
  }
};

// Memoised: an answer re-renders for every streamed word, its finished formulas don't
export default memo(function Formula({ tex, display }) {
  const Tag = display ? 'div' : 'span';
  const html = render(tex, display);
  if (html === null) return <Tag className="katex-error">{tex}</Tag>;
  return <Tag dangerouslySetInnerHTML={{ __html: html }} />;
});
