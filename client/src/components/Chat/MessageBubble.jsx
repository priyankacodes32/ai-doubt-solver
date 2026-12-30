import { memo, useState } from 'react';
import { Check, Copy, Image, Mic } from 'lucide-react';
import ReactMarkdown from 'react-markdown';
import remarkGfm from 'remark-gfm';
import remarkMath from 'remark-math';
import { Prism as SyntaxHighlighter } from 'react-syntax-highlighter';
import { oneDark } from 'react-syntax-highlighter/dist/esm/styles/prism';
import toast from 'react-hot-toast';
import Orb from '../common/Orb';
import Formula from './Formula';
import { prepareMath } from '../../utils/math';

// oneDark's comments are too dim on this background
const CODE_THEME = { ...oneDark, comment: { ...oneDark.comment, color: '#8FB5B1' } };
const CODE_BLOCK_STYLE = { margin: 0, padding: '1rem 1.25rem', background: 'rgb(var(--code))', borderRadius: '0.75rem' };

// remark-math hands formulas over as code with these classes
const isMath = (className) => /\blanguage-math\b/.test(className || '');

const renderMath = (className, children) => (
  <Formula tex={String(children).trim()} display={!className.includes('math-inline')} />
);

// Display formulas arrive inside a <pre>, which is only wanted around code
const pre = ({ node, children }) =>
  (isMath(String(node.children[0]?.properties?.className)) ? children : <pre>{children}</pre>);

const MARKDOWN_COMPONENTS = {
  pre,
  code({ className, children }) {
    if (isMath(className)) return renderMath(className, children);
    const match = /language-(\w+)/.exec(className || '');
    // Fenced blocks without a language still span lines; inline code never does
    const isBlock = match || String(children).includes('\n');
    return isBlock ? (
      <SyntaxHighlighter style={CODE_THEME} language={match?.[1] || 'text'} PreTag="div" customStyle={CODE_BLOCK_STYLE}
        codeTagProps={{ style: { background: 'none' } }}>
        {String(children).replace(/\n$/, '')}
      </SyntaxHighlighter>
    ) : (
      <code className="bg-mint-200 text-ink-900 px-1.5 py-0.5 rounded text-sm font-mono">
        {children}
      </code>
    );
  },
};

// Highlighting is too slow to redo for every new word, so code stays plain
// until the answer is complete
const STREAMING_COMPONENTS = {
  pre,
  code({ className, children }) {
    if (isMath(className)) return renderMath(className, children);
    return className || String(children).includes('\n') ? (
      <code className="block overflow-x-auto font-mono" style={{ ...CODE_BLOCK_STYLE, color: '#E8F6F4', lineHeight: 1.5 }}>
        {String(children).replace(/\n$/, '')}
      </code>
    ) : (
      <code className="bg-mint-200 text-ink-900 px-1.5 py-0.5 rounded text-sm font-mono">{children}</code>
    );
  },
};

const REMARK_PLUGINS = [remarkGfm, remarkMath];

const InputTypeTag = ({ type }) => {
  if (type === 'image') return <span className="tag"><Image className="w-3 h-3" /> Image</span>;
  if (type === 'voice') return <span className="tag"><Mic className="w-3 h-3" /> Voice</span>;
  return null;
};

// Memoised: while one answer streams in, the other messages don't re-render
export default memo(function MessageBubble({ message }) {
  const [copied, setCopied] = useState(false);

  const copyContent = async () => {
    try {
      await navigator.clipboard.writeText(message.content);
      setCopied(true);
      toast.success('Copied!');
      setTimeout(() => setCopied(false), 2000);
    } catch {
      toast.error('Could not copy the answer');
    }
  };

  const timestamp = message.timestamp
    ? new Date(message.timestamp).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })
    : '';

  if (message.role === 'user') {
    return (
      <div className="flex flex-col items-end gap-1.5">
        {message.imageUrl && (
          <img src={message.imageUrl} alt="Uploaded"
            className="rounded-2xl max-w-full sm:max-w-sm max-h-72 object-contain border border-mint-300 bg-paper" />
        )}
        <div className="max-w-[88%] lg:max-w-[70%] bg-ink-900 text-mint-100 rounded-3xl rounded-br-md px-5 py-3">
          <p className="leading-relaxed whitespace-pre-wrap break-words">{message.content}</p>
        </div>
        <div className="flex items-center gap-2 px-1">
          <InputTypeTag type={message.inputType} />
          <span className="text-xs text-ink-600">{timestamp}</span>
        </div>
      </div>
    );
  }

  return (
    <div className="flex items-start gap-3 sm:gap-4">
      <Orb className="w-8 h-8 sm:w-9 sm:h-9" active={message.isStreaming} />
      <div className="flex-1 min-w-0 pt-0.5">
        <div className={`markdown-content ${message.isStreaming ? 'is-streaming' : ''}`} aria-busy={!!message.isStreaming}>
          <ReactMarkdown remarkPlugins={REMARK_PLUGINS} components={message.isStreaming ? STREAMING_COMPONENTS : MARKDOWN_COMPONENTS}>
            {prepareMath(message.content, { streaming: !!message.isStreaming })}
          </ReactMarkdown>
        </div>
        {!message.isStreaming && (
          <div className="flex items-center gap-1 mt-2 -ml-3 text-ink-600">
            <button onClick={copyContent}
              className="inline-flex items-center gap-1.5 min-h-[40px] px-3 rounded-full text-sm hover:bg-mint-200 hover:text-ink-900 transition-colors">
              {copied ? <Check className="w-4 h-4" /> : <Copy className="w-4 h-4" />}
              {copied ? 'Copied' : 'Copy'}
            </button>
            <span className="text-xs">{timestamp}</span>
          </div>
        )}
      </div>
    </div>
  );
});
