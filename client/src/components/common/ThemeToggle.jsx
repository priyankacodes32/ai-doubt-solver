import { Moon, Sun } from 'lucide-react';
import { useTheme } from '../../utils/theme';

// Names the theme it switches to. Icon only, unless showLabel is set.
export default function ThemeToggle({ showLabel = false, className = 'btn-icon hover:bg-mint-50' }) {
  const { theme, toggleTheme } = useTheme();
  const Icon = theme === 'dark' ? Sun : Moon;
  const label = theme === 'dark' ? 'Light mode' : 'Dark mode';

  return (
    <button type="button" onClick={toggleTheme} className={className}
      aria-label={showLabel ? undefined : label} title={showLabel ? undefined : label}>
      <Icon className="w-5 h-5" aria-hidden="true" />
      {showLabel && label}
    </button>
  );
}
