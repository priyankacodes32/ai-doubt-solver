import { useContext } from 'react';
import { Link } from 'react-router-dom';
import { Brain, FileText, Image, Mic } from 'lucide-react';
import { AuthContext } from '../context/contexts';

const INPUT_METHODS = [
  { icon: FileText, title: 'Type it', text: 'Write your question and get a step-by-step explanation.' },
  { icon: Image, title: 'Snap it', text: 'Upload a photo of a textbook problem or your notes.' },
  { icon: Mic, title: 'Say it', text: 'Record your doubt and have it transcribed and answered.' },
];

export default function Landing() {
  const { user } = useContext(AuthContext);

  return (
    <div className="min-h-screen bg-gradient-to-br from-blue-50 to-purple-50">
      <header className="max-w-6xl mx-auto px-4 sm:px-6 h-16 flex items-center gap-2">
        <div className="w-8 h-8 bg-blue-600 rounded-lg flex items-center justify-center">
          <Brain className="w-5 h-5 text-white" aria-hidden="true" />
        </div>
        <span className="font-bold text-gray-900">AI Doubt Solver</span>
      </header>

      <main className="max-w-6xl mx-auto px-4 sm:px-6 py-16 sm:py-24">
        <h1 className="text-4xl sm:text-5xl font-bold text-gray-900 max-w-2xl">
          Stuck on a problem? Ask, and see it worked through.
        </h1>
        <p className="mt-5 text-lg text-gray-600 max-w-xl">
          An AI tutor for school and college students that explains each step, not just the answer.
        </p>

        <div className="mt-8 flex flex-wrap gap-3">
          {user ? (
            <Link to="/dashboard" className="btn-primary min-h-[44px] px-6">Go to Dashboard</Link>
          ) : (
            <>
              <Link to="/register" className="btn-primary min-h-[44px] px-6">Create Account</Link>
              <Link to="/login" className="btn-secondary min-h-[44px] px-6">Sign In</Link>
            </>
          )}
        </div>

        <ul className="mt-16 grid gap-8 sm:grid-cols-3">
          {INPUT_METHODS.map(({ icon: Icon, title, text }) => (
            <li key={title}>
              <Icon className="w-6 h-6 text-blue-600" aria-hidden="true" />
              <h2 className="mt-3 font-semibold text-gray-900">{title}</h2>
              <p className="mt-1 text-sm text-gray-600">{text}</p>
            </li>
          ))}
        </ul>
      </main>
    </div>
  );
}
