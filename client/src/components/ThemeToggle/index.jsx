import { BsMoonStarsFill, BsSunFill } from 'react-icons/bs';
import { useTheme } from '../../context/ThemeContext.jsx';

function ThemeToggle({ className = '' }) {
  const { theme, toggleTheme } = useTheme();
  const isDark = theme === 'dark';

  return (
    <button
      type="button"
      className={`theme-toggle ${className}`.trim()}
      onClick={toggleTheme}
      aria-label={`Switch to ${isDark ? 'light' : 'dark'} theme`}
      aria-pressed={isDark}
    >
      <span className="theme-toggle-icon" aria-hidden="true">
        {isDark ? <BsMoonStarsFill /> : <BsSunFill />}
      </span>
      <span className="theme-toggle-label">{isDark ? 'Dark theme' : 'Light theme'}</span>
      <span className={`theme-toggle-switch ${isDark ? 'theme-toggle-switch-on' : ''}`} aria-hidden="true">
        <span />
      </span>
    </button>
  );
}

export default ThemeToggle;
