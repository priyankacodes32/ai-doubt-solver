import { Link } from 'react-router-dom';
import Orb from './Orb';

export default function Brand({ to = '/', className = '' }) {
  return (
    <Link to={to} className={`inline-flex items-center gap-3 rounded-xl ${className}`}>
      <span className="w-10 h-10 rounded-xl bg-deep flex items-center justify-center flex-shrink-0">
        <Orb className="w-5 h-5" />
      </span>
      <span className="font-medium text-lg text-ink-900 whitespace-nowrap">AI Doubt Solver</span>
    </Link>
  );
}
