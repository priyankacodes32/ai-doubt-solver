import { useContext, useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { FileText, Image, Mic } from 'lucide-react';
import { AuthContext } from '../context/contexts';
import { createRevealer } from '../utils/revealer';
import Brand from '../components/common/Brand';
import Orb from '../components/common/Orb';
import ThemeToggle from '../components/common/ThemeToggle';

const INPUT_METHODS = [
  { icon: FileText, title: 'Type it', text: 'Write your question and get a step-by-step explanation.' },
  { icon: Image, title: 'Snap it', text: 'Upload a photo of a textbook problem or your notes.' },
  { icon: Mic, title: 'Say it', text: 'Record your doubt and have it transcribed and answered.' },
];

const EXAMPLE_QUESTION = 'Why does x² − 5x + 6 = 0 have two answers?';
const EXAMPLE_ANSWER = `Factor the left side first.
x² − 5x + 6 = (x − 2)(x − 3)

A product is zero when either part is zero, so you get two separate conditions.
x − 2 = 0 gives x = 2
x − 3 = 0 gives x = 3

Check one: 2² − 5(2) + 6 = 4 − 10 + 6 = 0. It works.`;

// Plays a worked example the same way real answers appear in the app
function ExampleAnswer() {
  const [answer, setAnswer] = useState('');
  const isDone = answer.length === EXAMPLE_ANSWER.length;

  useEffect(() => {
    const revealer = createRevealer(setAnswer);
    const timer = setTimeout(() => revealer.push(EXAMPLE_ANSWER), 900);
    return () => {
      clearTimeout(timer);
      revealer.stop();
    };
  }, []);

  return (
    <figure className="bg-mint-50 rounded-3xl p-5 sm:p-8">
      <figcaption className="text-sm text-ink-600 mb-5">Example doubt</figcaption>
      <p className="ml-auto w-fit max-w-[90%] bg-ink-900 text-mint-100 rounded-3xl rounded-br-md px-5 py-3">
        {EXAMPLE_QUESTION}
      </p>
      <div className="flex gap-4 mt-6">
        <Orb className="w-9 h-9" active={!isDone} />
        {/* The full text reserves its space, so the page doesn't jump while it plays */}
        <div className="relative flex-1 whitespace-pre-line leading-7">
          <p className="invisible" aria-hidden="true">{EXAMPLE_ANSWER}</p>
          <p className="absolute inset-0" aria-hidden="true">{answer}</p>
          <p className="sr-only">{EXAMPLE_ANSWER}</p>
        </div>
      </div>
    </figure>
  );
}

export default function Landing() {
  const { user } = useContext(AuthContext);

  return (
    <div className="min-h-dvh bg-mint-200 flex flex-col px-4 sm:px-10 xl:px-16">
      <header className="flex items-center justify-between py-4">
        <Brand />
        <div className="flex items-center gap-1">
          <ThemeToggle />
          {!user && <Link to="/login" className="btn-secondary !border-transparent hover:!bg-mint-50">Sign in</Link>}
        </div>
      </header>

      <main className="flex-1 flex flex-col justify-center gap-14 py-10">
        <div className="grid lg:grid-cols-2 gap-12 xl:gap-20 items-center">
          <div>
            <h1 className="text-4xl sm:text-5xl xl:text-6xl font-normal tracking-tight leading-[1.08]">
              Stuck on a problem? Watch it get worked through.
            </h1>
            <p className="mt-6 text-lg leading-relaxed text-ink-600 max-w-xl">
              An AI tutor for school and college students that explains each step, not just the answer.
            </p>
            <div className="mt-8">
              {user
                ? <Link to="/dashboard" className="btn-primary !min-h-[52px] !px-8 !text-base">Go to dashboard</Link>
                : <Link to="/register" className="btn-primary !min-h-[52px] !px-8 !text-base">Create account</Link>}
            </div>
          </div>
          <ExampleAnswer />
        </div>

        <ul className="grid gap-8 sm:grid-cols-3 border-t border-mint-400 pt-8">
          {INPUT_METHODS.map(({ icon: Icon, title, text }) => (
            <li key={title} className="flex gap-4">
              <Icon className="w-6 h-6 mt-0.5 flex-shrink-0 text-mint-700" aria-hidden="true" />
              <div>
                <h2 className="font-medium">{title}</h2>
                <p className="mt-1 text-ink-600">{text}</p>
              </div>
            </li>
          ))}
        </ul>
      </main>
    </div>
  );
}
